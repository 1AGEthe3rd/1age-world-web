// Each entry is one directed source way from the existing review samples.
// Direction names describe the mapped travel direction; no regional joins.
export const drivingRoutes=Object.freeze([
  {
    "id": "woodbridge-a",
    "area": "woodbridge",
    "wayId": 870344425,
    "label": "Woodbridge · I-95 northbound",
    "exit": "158"
  },
  {
    "id": "woodbridge-b",
    "area": "woodbridge",
    "wayId": 1341991426,
    "label": "Woodbridge · I-95 southbound",
    "exit": "158"
  },
  {
    "id": "dumfries-a",
    "area": "dumfries",
    "wayId": 1156073483,
    "label": "Dumfries · I-95 northbound",
    "exit": "152"
  },
  {
    "id": "dumfries-b",
    "area": "dumfries",
    "wayId": 687108447,
    "label": "Dumfries · I-95 southbound",
    "exit": "152"
  },
  {
    "id": "college-park-a",
    "area": "college-park",
    "wayId": 26719988,
    "label": "College Park · I-95 / I-495 eastward",
    "exit": "25"
  },
  {
    "id": "college-park-b",
    "area": "college-park",
    "wayId": 121069283,
    "label": "College Park · I-95 / I-495 westward",
    "exit": "25"
  },
  {"id":"laurel-a","area":"laurel","wayId":699146606,"label":"Laurel · I-95 northbound","exit":"33"},
  {"id":"laurel-b","area":"laurel","wayId":874045376,"label":"Laurel · I-95 southbound","exit":"33"},
  {"id":"baltimore-a","area":"baltimore","wayId":952023910,"label":"Baltimore approach · I-95 northbound","exit":"50"},
  {"id":"baltimore-b","area":"baltimore","wayId":24665480,"label":"Baltimore approach · I-95 southbound","exit":"50"}
].map(Object.freeze));
export function drivingRoute(id){return drivingRoutes.find(r=>r.id===id)||drivingRoutes[0];}
export function drivingRouteForArea(area){return drivingRoutes.find(r=>r.area===area)||drivingRoutes[0];}
