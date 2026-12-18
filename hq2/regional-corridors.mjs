import {projectCoordinates} from './geographic-anchors.mjs';
// Community references identify expansion districts, never generate straight roads between them.
export const corridorPlaces=Object.freeze([
  {
    "id": "corridor-college-park",
    "name": "College Park / Greenbelt",
    "exit": "25",
    "route": "US 1",
    "latitude": 38.996,
    "longitude": -76.928,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-beltsville",
    "name": "Beltsville / Calverton",
    "exit": "29",
    "route": "MD 212",
    "latitude": 39.0348,
    "longitude": -76.916,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-laurel",
    "name": "Laurel / Burtonsville",
    "exit": "33",
    "route": "MD 198",
    "latitude": 39.0993,
    "longitude": -76.8483,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-north-laurel",
    "name": "North Laurel / Scaggsville",
    "exit": "35",
    "route": "MD 216",
    "latitude": 39.1343,
    "longitude": -76.868,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-savage",
    "name": "Savage / Columbia",
    "exit": "38",
    "route": "MD 32",
    "latitude": 39.139,
    "longitude": -76.824,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-jessup",
    "name": "Jessup / Columbia",
    "exit": "41",
    "route": "MD 175",
    "latitude": 39.1493,
    "longitude": -76.7753,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-elkridge",
    "name": "Elkridge / Ellicott City",
    "exit": "43",
    "route": "MD 100",
    "latitude": 39.2126,
    "longitude": -76.7136,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-bwi",
    "name": "BWI Airport / Catonsville",
    "exit": "47",
    "route": "I-195 / MD 166",
    "latitude": 39.1754,
    "longitude": -76.6683,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-baltimore",
    "name": "Baltimore / Downtown",
    "exit": "53",
    "route": "I-395",
    "latitude": 39.286,
    "longitude": -76.613,
    "state": "Maryland",
    "direction": "north",
    "source": "https://i95.exitexplorer.com/md/nb/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-springfield",
    "name": "Springfield / Franconia",
    "exit": "169",
    "route": "VA 644",
    "latitude": 38.789,
    "longitude": -77.185,
    "state": "Virginia",
    "direction": "south",
    "source": "https://www.vdot.virginia.gov/about/our-system/highways/exit-numbers/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-newington",
    "name": "Newington / Fort Belvoir",
    "exit": "166",
    "route": "Fairfax County Parkway",
    "latitude": 38.738,
    "longitude": -77.184,
    "state": "Virginia",
    "direction": "south",
    "source": "https://www.vdot.virginia.gov/about/our-system/highways/exit-numbers/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-lorton",
    "name": "Lorton",
    "exit": "163",
    "route": "VA 642",
    "latitude": 38.7043,
    "longitude": -77.2278,
    "state": "Virginia",
    "direction": "south",
    "source": "https://www.vdot.virginia.gov/about/our-system/highways/exit-numbers/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-woodbridge",
    "name": "Woodbridge / Occoquan",
    "exit": "160",
    "route": "VA 123",
    "latitude": 38.6582,
    "longitude": -77.2497,
    "state": "Virginia",
    "direction": "south",
    "source": "https://www.vdot.virginia.gov/about/our-system/highways/exit-numbers/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-prince-william-parkway",
    "name": "Prince William Parkway",
    "exit": "158",
    "route": "VA 294",
    "latitude": 38.647,
    "longitude": -77.293,
    "state": "Virginia",
    "direction": "south",
    "source": "https://www.vdot.virginia.gov/about/our-system/highways/exit-numbers/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-dale-city",
    "name": "Dale City / Rippon Landing",
    "exit": "156",
    "route": "VA 784",
    "latitude": 38.633,
    "longitude": -77.311,
    "state": "Virginia",
    "direction": "south",
    "source": "https://www.vdot.virginia.gov/about/our-system/highways/exit-numbers/",
    "quality": "approximate community reference, not interchange coordinates"
  },
  {
    "id": "corridor-dumfries",
    "name": "Dumfries / Manassas",
    "exit": "152",
    "route": "VA 234",
    "latitude": 38.567,
    "longitude": -77.328,
    "state": "Virginia",
    "direction": "south",
    "source": "https://www.vdot.virginia.gov/about/our-system/highways/exit-numbers/",
    "quality": "approximate community reference, not interchange coordinates"
  }
].map(Object.freeze));
export function corridorReference(id){const a=corridorPlaces.find(p=>p.id===id);return a?{...a,point:projectCoordinates(a.latitude,a.longitude)}:null;}
export function corridorLinks(id){const p=corridorPlaces.find(p=>p.id===id);if(!p)return [];const list=corridorPlaces.filter(x=>x.state===p.state);const i=list.indexOf(p);return [list[i-1],list[i+1]].filter(Boolean).map(x=>({from:id,to:x.id,mode:'I-95 corridor · planned',status:'planned'}));}
