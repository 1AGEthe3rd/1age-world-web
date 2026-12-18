// HQ1 Portland road-source registry. Source geometries remain independent of renderer geometry.
export const PORTLAND_GIS_SOURCES = Object.freeze({
  centerlines: Object.freeze({
    id: "portland-public-street-centerlines-0",
    name: "City of Portland Public Street Centerlines — Geocoding Streets",
    url: "https://www.portlandmaps.com/arcgis/rest/services/Public/Street_Centerlines/MapServer/0",
    queryUrl: "https://www.portlandmaps.com/arcgis/rest/services/Public/Street_Centerlines/MapServer/0/query",
    geometryType: "esriGeometryPolyline",
    sourceCrs: "EPSG:3857",
    outputCrs: "EPSG:4326",
    role: "road-centerline-geometry",
    limitations: [
      "Geocoding street centerlines; not a complete routing network.",
      "Does not define lane count, pavement width, sidewalks, medians, legal turns, or one-way routing rules."
    ],
    fields: [
      "OBJECTID", "LOCALID", "PREFIX", "STREETNAME", "FTYPE", "DIRECTION",
      "LEFTADD1", "LEFTADD2", "RGTADD1", "RGTADD2", "TYPE", "FULL_NAME",
      "SIDE", "SOURCE", "CFCC", "STRUC_TYPE", "PDX_F_NODE", "PDX_T_NODE",
      "F_ZLEV", "T_ZLEV", "UPD_DATE", "Shape_Length"
    ]
  }),
  pbot: Object.freeze({
    baseUrl: "https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer",
    layers: Object.freeze({
      lineMarkings: Object.freeze({
        id: 127, name: "Line Markings", role: "painted-road-markings",
        geometryType: "esriGeometryPolyline",
        fields: ["OBJECTID", "AssetID", "Owner", "MaintResp", "LocationID", "ImagePath", "LineType", "LineStyle", "Spacing", "Material", "LastMaintDate", "LastMaintWO", "ReStripe", "InspectDate", "Shape_Length"]
      }),
      curbRamps: Object.freeze({
        id: 130, name: "Curb Ramps", role: "pedestrian-curb-ramps",
        geometryType: "esriGeometryPoint",
        fields: ["OBJECTID", "NonAssetID", "Owner", "MaintResp", "ImagePath", "ADAWarnings", "InstallDate", "ProjectNumber", "InspectionGroup"]
      }),
      curbsShoulders: Object.freeze({
        id: 136, name: "Curbs & Shoulders", role: "curb-and-shoulder-geometry",
        geometryType: "esriGeometryPolyline",
        fields: ["OBJECTID", "AssetID", "Owner", "MaintResp", "LocationID", "ImagePath", "CurbType", "CurbStyle", "Width", "DrainTiles", "HistFeatures", "Shape_Length"]
      }),
      streetSurface: Object.freeze({
        id: 140, name: "Street Surface", role: "street-surface-and-curb-presence",
        geometryType: "esriGeometryPolyline",
        fields: ["OBJECTID", "AssetID", "Owner", "MaintResp", "LocationID", "ImagePath", "SectionID", "Length", "TownshipRange", "FunctionalClass", "JurisdictionFlag", "Warranty", "WarrantyEndDate", "Streetname", "BegLocation", "EndLocation", "Direction", "RoadWidth", "SqYards", "Equiv28ft", "Equiv12ft", "SealType", "PaveType", "SurfaceType", "SurfaceThickness", "BaseType", "BaseThickness", "LastInspectionDate", "InspectedBy", "PCI", "NumberOfLanes", "Curb", "CoreTaken", "BaseRepaired", "MaintenanceDate", "MaintenanceSealType", "RehabDate", "RehabType", "RehabThickness", "PaveWidth", "CurbHeight", "InspectionYear", "Shape_Length", "Comments"]
      }),
      sidewalks: Object.freeze({
        id: 145, name: "Sidewalks", role: "sidewalk-geometry",
        geometryType: "esriGeometryPolygon",
        fields: ["OBJECTID", "AssetID", "Owner", "MaintResp", "LocationID", "ImagePath", "SidewalkType", "Material", "HistFeatures", "DrainageStyle", "RampStyle", "WarningStyle", "Shape_Length", "Shape_Area"]
      })
    }),
    sourceCrs: "EPSG:3857",
    outputCrs: "EPSG:4326",
    limitations: [
      "Asset coverage and attribute semantics must be checked per layer.",
      "Asset geometry does not independently establish current lane-use rules or proposed project status."
    ]
  })
});

export const PORTLAND_ROAD_DATA_POLICY = Object.freeze({
  sourceGeometryCrs: "EPSG:4326",
  renderMetricCrs: "EPSG:32610",
  coordinateOrder: "longitude-latitude",
  corridorExtentStatus: "verified-junction-derived-query-window; final-district-boundary-unset",
  existingHq1LocalCoordinatesAreGeographicAnchors: false,
  requireSourceIds: true,
  requireCompletenessCheck: true
});
