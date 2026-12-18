// WGS84 longitude/latitude to UTM Zone 10N (EPSG:32610), in metres.
// This projection is suitable for the Portland-area local metric road foundation.
const A = 6378137;
const ECC_SQ = 0.0066943799901413165;
const K0 = 0.9996;
const CENTRAL_MERIDIAN = -123 * Math.PI / 180;
const FALSE_EASTING = 500000;

export function lonLatToUtm10N(lon, lat) {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || lon < -180 || lon > 180 || lat < 0 || lat > 84) {
    throw new RangeError("Expected valid WGS84 longitude and northern-hemisphere latitude for UTM Zone 10N.");
  }
  const phi = lat * Math.PI / 180;
  const lambda = lon * Math.PI / 180;
  const ePrimeSq = ECC_SQ / (1 - ECC_SQ);
  const sinPhi = Math.sin(phi), cosPhi = Math.cos(phi), tanPhi = Math.tan(phi);
  const n = A / Math.sqrt(1 - ECC_SQ * sinPhi * sinPhi);
  const t = tanPhi * tanPhi;
  const c = ePrimeSq * cosPhi * cosPhi;
  const aa = cosPhi * (lambda - CENTRAL_MERIDIAN);
  const m = A * (
    (1 - ECC_SQ / 4 - 3 * ECC_SQ ** 2 / 64 - 5 * ECC_SQ ** 3 / 256) * phi
    - (3 * ECC_SQ / 8 + 3 * ECC_SQ ** 2 / 32 + 45 * ECC_SQ ** 3 / 1024) * Math.sin(2 * phi)
    + (15 * ECC_SQ ** 2 / 256 + 45 * ECC_SQ ** 3 / 1024) * Math.sin(4 * phi)
    - (35 * ECC_SQ ** 3 / 3072) * Math.sin(6 * phi)
  );
  const x = FALSE_EASTING + K0 * n * (
    aa + (1 - t + c) * aa ** 3 / 6
    + (5 - 18 * t + t ** 2 + 72 * c - 58 * ePrimeSq) * aa ** 5 / 120
  );
  const y = K0 * (
    m + n * tanPhi * (
      aa ** 2 / 2 + (5 - t + 9 * c + 4 * c ** 2) * aa ** 4 / 24
      + (61 - 58 * t + t ** 2 + 600 * c - 330 * ePrimeSq) * aa ** 6 / 720
    )
  );
  return Object.freeze({ x, y, crs: "EPSG:32610", units: "metres" });
}

export function geoJsonCoordinatesToUtm10N(coordinates) {
  if (!Array.isArray(coordinates)) throw new TypeError("GeoJSON coordinates must be an array.");
  if (coordinates.length >= 2 && Number.isFinite(coordinates[0]) && Number.isFinite(coordinates[1])) {
    const projected = lonLatToUtm10N(coordinates[0], coordinates[1]);
    return [projected.x, projected.y, ...coordinates.slice(2)];
  }
  return coordinates.map(geoJsonCoordinatesToUtm10N);
}
