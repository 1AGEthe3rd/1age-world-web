// Regional route topology, independent of schedules and existing 3D Metro runtime.
// Source: WMATA rider tools six line pages, cross-checked with the supplied system map.
// Patterns represent mapped alternatives, not guarantees of live service.
const raw={
  "red": [
    "Shady Grove",
    "Rockville",
    "Twinbrook",
    "North Bethesda",
    "Grosvenor-Strathmore",
    "Medical Center",
    "Bethesda",
    "Friendship Heights",
    "Tenleytown-AU",
    "Van Ness-UDC",
    "Cleveland Park",
    "Woodley Park",
    "Dupont Circle",
    "Farragut North",
    "Metro Center",
    "Gallery Place",
    "Judiciary Square",
    "Union Station",
    "NoMa-Gallaudet U",
    "Rhode Island Ave-Brentwood",
    "Brookland-CUA",
    "Fort Totten",
    "Takoma",
    "Silver Spring",
    "Forest Glen",
    "Wheaton",
    "Glenmont"
  ],
  "green": [
    "Branch Avenue",
    "Suitland",
    "Naylor Road",
    "Southern Avenue",
    "Congress Heights",
    "Anacostia",
    "Navy Yard–Ballpark",
    "Waterfront",
    "L'Enfant Plaza",
    "Archives",
    "Gallery Place",
    "Mt Vernon Sq",
    "Shaw-Howard U",
    "U St",
    "Columbia Heights",
    "Georgia Ave-Petworth",
    "Fort Totten",
    "West Hyattsville",
    "Hyattsville Crossing",
    "College Park-U of Md",
    "Greenbelt"
  ],
  "yellow-greenbelt": [
    "Huntington",
    "Eisenhower Ave",
    "King St-Old Town",
    "Braddock Rd",
    "Potomac Yard",
    "Ronald Reagan Washington National Airport",
    "Crystal City",
    "Pentagon City",
    "Pentagon",
    "L'Enfant Plaza",
    "Archives",
    "Gallery Place",
    "Mt Vernon Sq",
    "Shaw-Howard U",
    "U St",
    "Columbia Heights",
    "Georgia Ave-Petworth",
    "Fort Totten",
    "West Hyattsville",
    "Hyattsville Crossing",
    "College Park-U of Md",
    "Greenbelt"
  ],
  "yellow-mt-vernon": [
    "Huntington",
    "Eisenhower Ave",
    "King St-Old Town",
    "Braddock Rd",
    "Potomac Yard",
    "Ronald Reagan Washington National Airport",
    "Crystal City",
    "Pentagon City",
    "Pentagon",
    "L'Enfant Plaza",
    "Archives",
    "Gallery Place",
    "Mt Vernon Sq"
  ],
  "blue": [
    "Franconia-Springfield",
    "Van Dorn St",
    "King St-Old Town",
    "Braddock Rd",
    "Potomac Yard",
    "Ronald Reagan Washington National Airport",
    "Crystal City",
    "Pentagon City",
    "Pentagon",
    "Arlington Cemetery",
    "Rosslyn",
    "Foggy Bottom-GWU",
    "Farragut West",
    "McPherson Sq",
    "Metro Center",
    "Federal Triangle",
    "Smithsonian",
    "L'Enfant Plaza",
    "Federal Center SW",
    "Capitol South",
    "Eastern Market",
    "Potomac Ave",
    "Stadium-Armory",
    "Benning Rd",
    "Capitol Heights",
    "Addison Rd-Seat Pleasant",
    "Morgan Blvd",
    "Downtown Largo"
  ],
  "orange": [
    "Vienna",
    "Dunn Loring",
    "West Falls Church",
    "East Falls Church",
    "Ballston-MU",
    "Virginia Sq-GMU",
    "Clarendon",
    "Court House",
    "Rosslyn",
    "Foggy Bottom-GWU",
    "Farragut West",
    "McPherson Sq",
    "Metro Center",
    "Federal Triangle",
    "Smithsonian",
    "L'Enfant Plaza",
    "Federal Center SW",
    "Capitol South",
    "Eastern Market",
    "Potomac Ave",
    "Stadium-Armory",
    "Minnesota Ave",
    "Deanwood",
    "Cheverly",
    "Landover",
    "New Carrollton"
  ],
  "silver-largo": [
    "Ashburn",
    "Loudoun Gateway",
    "Washington Dulles International Airport",
    "Innovation Center",
    "Herndon",
    "Reston Town Center",
    "Wiehle-Reston East",
    "Spring Hill",
    "Greensboro",
    "Tysons",
    "McLean",
    "East Falls Church",
    "Ballston-MU",
    "Virginia Sq-GMU",
    "Clarendon",
    "Court House",
    "Rosslyn",
    "Foggy Bottom-GWU",
    "Farragut West",
    "McPherson Sq",
    "Metro Center",
    "Federal Triangle",
    "Smithsonian",
    "L'Enfant Plaza",
    "Federal Center SW",
    "Capitol South",
    "Eastern Market",
    "Potomac Ave",
    "Stadium-Armory",
    "Benning Rd",
    "Capitol Heights",
    "Addison Rd-Seat Pleasant",
    "Morgan Blvd",
    "Downtown Largo"
  ],
  "silver-new-carrollton": [
    "Ashburn",
    "Loudoun Gateway",
    "Washington Dulles International Airport",
    "Innovation Center",
    "Herndon",
    "Reston Town Center",
    "Wiehle-Reston East",
    "Spring Hill",
    "Greensboro",
    "Tysons",
    "McLean",
    "East Falls Church",
    "Ballston-MU",
    "Virginia Sq-GMU",
    "Clarendon",
    "Court House",
    "Rosslyn",
    "Foggy Bottom-GWU",
    "Farragut West",
    "McPherson Sq",
    "Metro Center",
    "Federal Triangle",
    "Smithsonian",
    "L'Enfant Plaza",
    "Federal Center SW",
    "Capitol South",
    "Eastern Market",
    "Potomac Ave",
    "Stadium-Armory",
    "Minnesota Ave",
    "Deanwood",
    "Cheverly",
    "Landover",
    "New Carrollton"
  ]
};
export const patterns=Object.freeze(Object.fromEntries(Object.entries(raw).map(([id,stations])=>[id,Object.freeze(stations)])));
export const stationNames=Object.freeze([...new Set(Object.values(patterns).flat())].sort());
export const lineForPattern=id=>id.split('-')[0];
export function stationLines(station){
 return [...new Set(Object.entries(patterns).filter(([,stops])=>stops.includes(station)).map(([id])=>lineForPattern(id)))];
}
export function stationId(name){return name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
export const stationIndex=Object.freeze(stationNames.map(name=>Object.freeze({id:stationId(name),name,lines:Object.freeze(stationLines(name)),airportCode:name==='Ronald Reagan Washington National Airport'?'DCA':name==='Washington Dulles International Airport'?'IAD':null})));
export const sources=Object.freeze(['red','green','yellow','blue','orange','silver'].map(line=>'https://www.wmata.com/ridertools/line/'+line));
// Route on individual service patterns, so a branch change cannot silently become a through train.
// Minimize rail hops first, then transfers; this is not a time or fare planner.
export function findRegionalRoute(from,to){
 if(!stationNames.includes(from)||!stationNames.includes(to))return null;
 if(from===to)return {stations:[from],segments:[],transfers:0};
 const starts=Object.entries(patterns).filter(([,stops])=>stops.includes(from)).map(([pattern])=>({station:from,pattern,hops:0,transfers:0,path:[]}));
 const queue=[...starts],best=new Map();
 const key=(station,pattern)=>station+'|'+pattern;
 const cost=s=>s.hops*100+s.transfers;
 for(const s of starts)best.set(key(s.station,s.pattern),0);
 while(queue.length){
  queue.sort((a,b)=>cost(a)-cost(b));
  const state=queue.shift();
  if(cost(state)!==best.get(key(state.station,state.pattern)))continue;
  if(state.station===to){
   const segments=state.path.filter(x=>x.type==='ride');
   return {stations:[from,...segments.map(x=>x.to)],segments:state.path,transfers:state.transfers};
  }
  function add(next){const k=key(next.station,next.pattern),c=cost(next);if(c<(best.get(k)??Infinity)){best.set(k,c);queue.push(next);}}
  const stops=patterns[state.pattern],i=stops.indexOf(state.station);
  for(const j of [i-1,i+1])if(stops[j])add({...state,station:stops[j],hops:state.hops+1,path:[...state.path,{type:'ride',pattern:state.pattern,from:state.station,to:stops[j]}]});
  for(const [pattern,stops] of Object.entries(patterns))if(pattern!==state.pattern&&stops.includes(state.station))
   add({...state,pattern,transfers:state.transfers+1,path:[...state.path,{type:'transfer',station:state.station,fromPattern:state.pattern,toPattern:pattern}]});
 }
 return null;
}
