// Elevation-aware endpoint graph derived from Portland centerline node IDs.
// Node identity includes elevation so an overpass/rail crossing is never flattened into a false junction.
function endpointCoordinates(geometry) {
  if (geometry?.type === "LineString") {
    const coordinates = geometry.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
    return { from: coordinates[0], to: coordinates.at(-1) };
  }
  if (geometry?.type === "MultiLineString") {
    const parts = geometry.coordinates;
    if (!Array.isArray(parts) || !parts.length
      || parts.some(part => !Array.isArray(part) || part.length < 2)) return null;
    return { from: parts[0][0], to: parts.at(-1).at(-1) };
  }
  return null;
}

function levelValue(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function nodeKey(nodeId, level) {
  return `${String(nodeId)}@${level === null ? "unknown" : level}`;
}

function directionSemantics(value) {
  const code = Number(value);
  if (code === 1) return "bidirectional";
  if (code === 2) return "from-to-only";
  if (code === 3) return "to-from-only";
  return "unknown";
}

function isRailwayCandidate(properties) {
  return String(properties?.FTYPE ?? "").trim().toUpperCase() === "RR";
}

function coordinateMatches(a, b, toleranceDegrees) {
  return Array.isArray(a) && Array.isArray(b)
    && Math.abs(a[0] - b[0]) <= toleranceDegrees
    && Math.abs(a[1] - b[1]) <= toleranceDegrees;
}

export function buildPortlandRoadGraph(collection, { coordinateToleranceDegrees = 0.0000001 } = {}) {
  if (collection?.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
    throw new TypeError("Expected a GeoJSON FeatureCollection.");
  }
  if (collection.metadata?.complete === false) throw new Error("Cannot build a graph from incomplete centerline data.");
  if (!Number.isFinite(coordinateToleranceDegrees) || coordinateToleranceDegrees <= 0) {
    throw new RangeError("coordinateToleranceDegrees must be positive.");
  }

  const nodes = new Map();
  const edges = new Map();
  const coordinateConflicts = [];
  const invalidFeatures = [];
  const sourceNodeLevels = new Map();

  function addNode({ sourceNodeId, elevationLevel, coordinate, edgeId }) {
    const key = nodeKey(sourceNodeId, elevationLevel);
    const existing = nodes.get(key);
    if (!existing) {
      nodes.set(key, {
        key,
        sourceNodeId: String(sourceNodeId),
        elevationLevel,
        coordinate: [...coordinate],
        incidentEdgeIds: [edgeId]
      });
      return key;
    }
    if (!coordinateMatches(existing.coordinate, coordinate, coordinateToleranceDegrees)) {
      coordinateConflicts.push({
        nodeKey: key,
        sourceNodeId: String(sourceNodeId),
        edgeId,
        existingCoordinate: existing.coordinate,
        conflictingCoordinate: coordinate
      });
    }
    existing.incidentEdgeIds.push(edgeId);
    return key;
  }

  for (const feature of collection.features) {
    const properties = feature?.properties ?? {};
    const sourceObjectId = properties.OBJECTID ?? feature?.id;
    const sourceId = sourceObjectId === null || sourceObjectId === undefined ? "" : String(sourceObjectId);
    const endpoints = endpointCoordinates(feature?.geometry);
    const fromNodeId = properties.PDX_F_NODE;
    const toNodeId = properties.PDX_T_NODE;
    if (!sourceId || !endpoints || fromNodeId === null || fromNodeId === undefined
      || toNodeId === null || toNodeId === undefined) {
      invalidFeatures.push(sourceId || null);
      continue;
    }
    if (edges.has(sourceId)) throw new Error(`Duplicate centerline OBJECTID ${sourceId}.`);

    const fromLevel = levelValue(properties.F_ZLEV);
    const toLevel = levelValue(properties.T_ZLEV);
    const fromKey = addNode({
      sourceNodeId: fromNodeId,
      elevationLevel: fromLevel,
      coordinate: endpoints.from,
      edgeId: sourceId
    });
    const toKey = addNode({
      sourceNodeId: toNodeId,
      elevationLevel: toLevel,
      coordinate: endpoints.to,
      edgeId: sourceId
    });

    for (const [id, level] of [[String(fromNodeId), fromLevel], [String(toNodeId), toLevel]]) {
      const levels = sourceNodeLevels.get(id) ?? new Set();
      levels.add(level === null ? "unknown" : String(level));
      sourceNodeLevels.set(id, levels);
    }

    const directionCode = levelValue(properties.DIRECTION);
    edges.set(sourceId, {
      id: sourceId,
      sourceObjectId,
      localId: properties.LOCALID ?? null,
      streetName: properties.STREETNAME ?? null,
      prefix: properties.PREFIX ?? null,
      featureType: properties.FTYPE ?? null,
      cfcc: properties.CFCC ?? null,
      structureType: properties.STRUC_TYPE ?? null,
      directionCode,
      direction: directionSemantics(directionCode),
      transportClass: isRailwayCandidate(properties) ? "railway-candidate" : "street-centerline",
      fromNodeKey: fromKey,
      toNodeKey: toKey,
      fromSourceNodeId: String(fromNodeId),
      toSourceNodeId: String(toNodeId),
      fromElevationLevel: fromLevel,
      toElevationLevel: toLevel,
      gradeTransition: fromLevel !== null && toLevel !== null && fromLevel !== toLevel,
      shapeLengthSourceUnits: properties.Shape_Length ?? null,
      geometry: feature.geometry,
      sourceProperties: properties
    });
  }

  const components = [];
  const visited = new Set();
  for (const startKey of nodes.keys()) {
    if (visited.has(startKey)) continue;
    const stack = [startKey];
    const componentNodeKeys = [];
    const componentEdgeIds = new Set();
    visited.add(startKey);
    while (stack.length) {
      const current = stack.pop();
      componentNodeKeys.push(current);
      const node = nodes.get(current);
      for (const edgeId of node.incidentEdgeIds) {
        componentEdgeIds.add(edgeId);
        const edge = edges.get(edgeId);
        const next = edge.fromNodeKey === current ? edge.toNodeKey : edge.fromNodeKey;
        if (!visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }
    components.push({
      id: components.length + 1,
      nodeKeys: componentNodeKeys,
      edgeIds: [...componentEdgeIds]
    });
  }

  const directionCounts = {};
  let gradeTransitionEdgeCount = 0;
  let railwayCandidateEdgeCount = 0;
  for (const edge of edges.values()) {
    directionCounts[edge.direction] = (directionCounts[edge.direction] ?? 0) + 1;
    if (edge.gradeTransition) gradeTransitionEdgeCount += 1;
    if (edge.transportClass === "railway-candidate") railwayCandidateEdgeCount += 1;
  }
  const nodeList = [...nodes.values()].map(node => ({
    ...node,
    degree: node.incidentEdgeIds.length
  }));
  const sortedComponents = [...components].sort((a, b) => b.nodeKeys.length - a.nodeKeys.length);
  const summary = Object.freeze({
    sourceId: collection.metadata?.sourceId ?? null,
    edgeCount: edges.size,
    nodeCount: nodes.size,
    componentCount: components.length,
    largestComponentNodeCount: sortedComponents[0]?.nodeKeys.length ?? 0,
    largestComponentEdgeCount: sortedComponents[0]?.edgeIds.length ?? 0,
    disconnectedComponentCount: Math.max(0, components.length - 1),
    terminalNodeCount: nodeList.filter(node => node.degree === 1).length,
    gradeTransitionEdgeCount,
    railwayCandidateEdgeCount,
    sourceNodeIdsAtMultipleElevations: [...sourceNodeLevels.entries()]
      .filter(([, levels]) => levels.size > 1)
      .map(([sourceNodeId, levels]) => ({ sourceNodeId, elevationLevels: [...levels] })),
    coordinateConflictCount: coordinateConflicts.length,
    invalidFeatureCount: invalidFeatures.length,
    directionCounts: Object.freeze(directionCounts)
  });

  return Object.freeze({
    type: "PortlandCenterlineGraph",
    coordinateCrs: collection.metadata?.outputCrs ?? "unknown",
    nodeIdentity: "source-node-id plus endpoint elevation level",
    nodes: Object.freeze(nodeList),
    edges: Object.freeze([...edges.values()]),
    components: Object.freeze(components),
    summary,
    coordinateConflicts: Object.freeze(coordinateConflicts),
    invalidFeatureIds: Object.freeze(invalidFeatures)
  });
}
