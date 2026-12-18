// Completeness-checked ArcGIS Feature Service extraction for HQ1 Portland.
const DEFAULT_PAGE_SIZE = 2000;
const DEFAULT_MAX_PAGES = 100;

function assertEnvelope(envelope) {
  const values = [envelope?.xmin, envelope?.ymin, envelope?.xmax, envelope?.ymax];
  if (!values.every(Number.isFinite) || envelope.xmin >= envelope.xmax || envelope.ymin >= envelope.ymax) {
    throw new TypeError("A finite, ordered GIS envelope derived from verified corridor geometry is required.");
  }
  if (envelope.xmin < -180 || envelope.xmax > 180 || envelope.ymin < -90 || envelope.ymax > 90) {
    throw new RangeError("Extraction envelope must be longitude/latitude (EPSG:4326).");
  }
}

function geometryHasCoordinates(geometry) {
  if (!geometry || typeof geometry !== "object" || !geometry.type) return false;
  if (geometry.type === "GeometryCollection") {
    return Array.isArray(geometry.geometries) && geometry.geometries.length > 0
      && geometry.geometries.every(geometryHasCoordinates);
  }
  const coords = geometry.coordinates;
  if (!Array.isArray(coords) || coords.length === 0) return false;
  let positions = 0;
  const stack = [coords];
  while (stack.length) {
    const item = stack.pop();
    if (!Array.isArray(item)) return false;
    if (item.length >= 2 && Number.isFinite(item[0]) && Number.isFinite(item[1])) {
      if (item[0] < -180 || item[0] > 180 || item[1] < -90 || item[1] > 90) return false;
      positions += 1;
      continue;
    }
    if (item.length === 0) return false;
    for (const child of item) stack.push(child);
  }
  if (positions === 0) return false;
  if (geometry.type === "Point") return positions === 1;
  if (geometry.type === "LineString") return positions >= 2;
  if (geometry.type === "MultiPoint") return positions >= 1;
  if (geometry.type === "MultiLineString" || geometry.type === "Polygon") return positions >= 2;
  if (geometry.type === "MultiPolygon") return positions >= 3;
  return false;
}

function validateFeature(feature, sourceId, index) {
  if (!feature || feature.type !== "Feature" || !feature.properties || !feature.geometry) {
    throw new Error(`${sourceId}: malformed feature at result index ${index}.`);
  }
  const id = feature.properties.OBJECTID ?? feature.id;
  if (id === undefined || id === null || id === "") {
    throw new Error(`${sourceId}: feature at result index ${index} has no stable OBJECTID/feature id.`);
  }
  if (!geometryHasCoordinates(feature.geometry)) {
    throw new Error(`${sourceId}: feature ${id} has missing or invalid geometry.`);
  }
  return String(id);
}

export async function fetchArcGisFeatureCollection({
  queryUrl,
  sourceId,
  envelope = null,
  where = "1=1",
  fields,
  fetchImpl = globalThis.fetch,
  pageSize = DEFAULT_PAGE_SIZE,
  maxPages = DEFAULT_MAX_PAGES
}) {
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required.");
  if (!queryUrl || !sourceId || !Array.isArray(fields) || fields.length === 0) {
    throw new TypeError("queryUrl, sourceId, and an explicit non-empty fields array are required.");
  }
  if (envelope) assertEnvelope(envelope);
  if (typeof where !== "string" || !where.trim()) throw new TypeError("A non-empty ArcGIS where clause is required.");
  if (!envelope && where.trim() === "1=1") throw new TypeError("A verified envelope or a selective seed-road where clause is required.");
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > DEFAULT_PAGE_SIZE) {
    throw new RangeError(`pageSize must be between 1 and ${DEFAULT_PAGE_SIZE}.`);
  }
  if (!Number.isInteger(maxPages) || maxPages < 1) throw new RangeError("maxPages must be a positive integer.");

  const features = [];
  const seenIds = new Set();
  let offset = 0;
  let pages = 0;
  let exceededTransferLimit = false;

  while (pages < maxPages) {
    const params = new URLSearchParams({
      f: "geojson",
      where,
      outFields: fields.join(","),
      returnGeometry: "true",
      outSR: "4326",
      orderByFields: "OBJECTID ASC",
      resultOffset: String(offset),
      resultRecordCount: String(pageSize)
    });
    if (envelope) {
      params.set("geometryType", "esriGeometryEnvelope");
      params.set("inSR", "4326");
      params.set("spatialRel", "esriSpatialRelIntersects");
      params.set("geometry", JSON.stringify(envelope));
    }
    const response = await fetchImpl(`${queryUrl}?${params}`);
    if (!response?.ok) throw new Error(`${sourceId}: GIS request failed with HTTP ${response?.status ?? "unknown"}.`);
    const payload = await response.json();
    if (payload?.error) throw new Error(`${sourceId}: ArcGIS error ${payload.error.code ?? ""}: ${payload.error.message ?? "unknown error"}`);
    if (!Array.isArray(payload?.features)) throw new Error(`${sourceId}: response did not contain a GeoJSON features array.`);

    pages += 1;
    for (let i = 0; i < payload.features.length; i += 1) {
      const feature = payload.features[i];
      const id = validateFeature(feature, sourceId, i);
      if (seenIds.has(id)) throw new Error(`${sourceId}: duplicate feature id ${id} across pages.`);
      seenIds.add(id);
      features.push(feature);
    }

    exceededTransferLimit = payload.exceededTransferLimit === true;
    if (!exceededTransferLimit && payload.features.length < pageSize) break;
    if (payload.features.length === 0) {
      if (exceededTransferLimit) throw new Error(`${sourceId}: empty page reported exceededTransferLimit.`);
      break;
    }
    offset += payload.features.length;
    if (pages === maxPages && (exceededTransferLimit || payload.features.length === pageSize)) {
      throw new Error(`${sourceId}: extraction incomplete; pagination may continue after maxPages=${maxPages}.`);
    }
  }

  return Object.freeze({
    type: "FeatureCollection",
    features,
    metadata: Object.freeze({
      sourceId,
      queryUrl,
      outputCrs: "EPSG:4326",
      envelope: envelope ? Object.freeze({ ...envelope }) : null,
      where,
      fields: Object.freeze([...fields]),
      pageSize,
      pagesFetched: pages,
      featureCount: features.length,
      complete: !exceededTransferLimit,
      fetchedAt: new Date().toISOString()
    })
  });
}

export function validateFeatureCollection(collection, { requireUniqueIds = true } = {}) {
  if (collection?.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
    throw new TypeError("Expected a GeoJSON FeatureCollection.");
  }
  const ids = new Set();
  for (let i = 0; i < collection.features.length; i += 1) {
    const id = validateFeature(collection.features[i], collection.metadata?.sourceId ?? "collection", i);
    if (requireUniqueIds && ids.has(id)) throw new Error(`Duplicate feature id ${id}.`);
    ids.add(id);
  }
  if (collection.metadata?.complete === false) throw new Error("FeatureCollection is marked incomplete.");
  return Object.freeze({ valid: true, featureCount: collection.features.length, uniqueIds: ids.size });
}
