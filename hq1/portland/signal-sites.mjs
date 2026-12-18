import {origin} from './residential-geography.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
import {PORTLAND_GIS_SOURCES} from '../roads/portland/source-registry.mjs';
import {fetchNativeCollection} from '../roads/portland/native-arcgis.mjs';
import {signalSource} from './signal-inventory.mjs';
export const reviewExtent=Object.freeze({xmin:-122.73,ymin:45.53,xmax:-122.55,ymax:45.63});
export const signalTypes=Object.freeze({2510:'intersection',2520:'fire-station',2530:'pedestrian-crossing'});
const types=[1200,1221,1222,1223,1300,1321,1400,1421,5301,5401,1450,1471,5450,5451,1500,5500,5501,1521];
const fields=['OBJECTID','FULL_NAME','STREETNAME','TYPE','PDX_F_NODE','PDX_T_NODE','F_ZLEV','T_ZLEV'];
const base=lonLatToUtm10N(...origin);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const project=p=>{const v=lonLatToUtm10N(...p);return [v.x-base.x,-(v.y-base.y)];};
const inExtent=p=>valid(p)&&p[0]>=reviewExtent.xmin&&p[0]<=reviewExtent.xmax&&p[1]>=reviewExtent.ymin&&p[1]<=reviewExtent.ymax;
const norm=s=>String(s??'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
function priority(name){
 const n=norm(name);
 if(/MARTIN LUTHER KING|\bMLK\b/.test(n))return 'MLK';
 if(/\b(ALBERTA|KILLINGSWORTH|LOMBARD)\b/.test(n))return n.match(/\b(ALBERTA|KILLINGSWORTH|LOMBARD)\b/)[0];
 if(/\b(DENVER|INTERSTATE|ARGYLE|KILPATRICK|SCHOFIELD)\b/.test(n))return 'Kenton corridor';
 if(/\b(AIRPORT|MARINE|COLUMBIA|82ND)\b/.test(n))return 'Airport approach corridor';
 return 'Other';
}
export function buildSignalSites(inventory,roads){
 if(inventory?.type!=='HQ1SignalInventoryReview'||inventory.source!==signalSource||inventory.projection!=='EPSG:32610'||inventory.reviewOnly!==true||!inventory.origin?.every((n,i)=>n===origin[i])||!Array.isArray(inventory.records)||roads?.metadata?.complete!==true||!Array.isArray(roads.features))throw Error('Compatible source inventories required');
 const nodes=new Map(),references=[],seen=new Set(),roadDiagnostics={unsupportedType:0,missingName:0,nonLine:0,nonZeroOrUnknownGrade:0,invalidCoordinates:0,invalidEndpointId:0,endpointOutsideExtent:0,shortEndpointSegment:0};
 for(const f of roads.features){
  const p=f.properties??{},name=norm(p.FULL_NAME??p.STREETNAME),id=p.OBJECTID;
  if(!Number.isInteger(id)||seen.has(id))throw Error('Invalid source road ID');seen.add(id);
  if(!types.includes(p.TYPE)){roadDiagnostics.unsupportedType++;continue;}
  if(!name){roadDiagnostics.missingName++;continue;}
  if(f.geometry?.type!=='LineString'){roadDiagnostics.nonLine++;continue;}
  // Portland metadata 52058: 1 = at grade, 0 = no data.
  if(p.F_ZLEV!==1||p.T_ZLEV!==1){roadDiagnostics.nonZeroOrUnknownGrade++;continue;}
  const coords=f.geometry.coordinates;if(!Array.isArray(coords)||coords.length<2||coords.some(q=>!valid(q))){roadDiagnostics.invalidCoordinates++;continue;}
  const path=coords.map(project);const r={id,name,priority:priority(name),path};references.push(r);
  for(const [nodeId,at] of [[p.PDX_F_NODE,0],[p.PDX_T_NODE,path.length-1]]){
   if(!Number.isInteger(nodeId)||nodeId<=0){roadDiagnostics.invalidEndpointId++;continue;}
   if(!inExtent(coords[at])){roadDiagnostics.endpointOutsideExtent++;continue;}
   const a=path[at],b=path[at===0?1:at-1];if(distance(a,b)<.1){roadDiagnostics.shortEndpointSegment++;continue;}
   const node=nodes.get(nodeId)??{id:nodeId,point:a,roads:[],conflict:false};
   if(distance(node.point,a)>.15)node.conflict=true;
   node.roads.push({id,name,priority:r.priority,heading:Math.atan2(b[0]-a[0],b[1]-a[1])});nodes.set(nodeId,node);
  }
 }
 const candidates=[...nodes.values()].filter(n=>!n.conflict&&n.roads.length>=3&&new Set(n.roads.map(r=>r.name)).size>=2);
 const sites=[],unresolved=[],categories={intersection:0,'fire-station':0,'pedestrian-crossing':0,unknown:0};
 for(const s of inventory.records){
  if(!inExtent(s.coordinates))continue;
  if(!valid(s.point)||s.controlEnabled!==false||distance(s.point,project(s.coordinates))>.2)throw Error('Invalid signal location');
  const category=signalTypes[s.signalType]??'unknown';categories[category]++;
  const base={id:s.id,assetId:s.assetId,category,sourcePoint:s.point,coordinates:s.coordinates,controlEnabled:false};
  if(category!=='intersection'){unresolved.push({...base,reason:'separate-signal-type'});continue;}
  const near=candidates.map(n=>({n,d:distance(s.point,n.point)})).filter(x=>x.d<=30).sort((a,b)=>a.d-b.d);
  if(near.length!==1){unresolved.push({...base,reason:near.length?'multiple-nearby-nodes':'no-unique-road-node',candidateCount:near.length});continue;}
  const {n,d}=near[0],nearRoads=references.filter(r=>r.path.some(p=>distance(p,n.point)<=80));
  sites.push({...base,nodeId:n.id,nodePoint:n.point,distanceMeters:d,streetNames:[...new Set(n.roads.map(r=>r.name))],priorities:[...new Set(n.roads.map(r=>r.priority))],approaches:n.roads,nearRoadIds:nearRoads.map(r=>r.id),status:'source-location-and-road-node-candidate',fixtureStatus:'illustrative-unmeasured',phaseStatus:'simulation-only'});
 }
 // Two assets near a single road node are ambiguous, not two verified intersections.
 const counts=new Map();for(const s of sites)counts.set(s.nodeId,(counts.get(s.nodeId)??0)+1);
 const accepted=sites.filter(s=>counts.get(s.nodeId)===1);
 for(const s of sites.filter(s=>counts.get(s.nodeId)>1))unresolved.push({...s,reason:'multiple-signal-assets-at-node'});
 const ids=new Set(accepted.flatMap(s=>s.nearRoadIds));
 return {type:'HQ1SignalSiteReview',version:1,reviewOnly:true,drivable:false,projection:'EPSG:32610',origin:[...origin],extent:reviewExtent,source:signalSource,roadSource:PORTLAND_GIS_SOURCES.centerlines.url,sites:accepted,unresolved,references:references.filter(r=>ids.has(r.id)),summary:{categories,roadDiagnostics,nodes:nodes.size,conflictedNodes:[...nodes.values()].filter(n=>n.conflict).length,candidateNodes:candidates.length,unresolvedReasons:Object.fromEntries([...new Set(unresolved.map(r=>r.reason))].map(k=>[k,unresolved.filter(r=>r.reason===k).length])),roadRecords:roads.features.length,eligibleRoadRecords:references.length,associatedSites:accepted.length,unresolved:unresolved.length,priorityCounts:Object.fromEntries(['MLK','ALBERTA','KILLINGSWORTH','LOMBARD','Kenton corridor','Airport approach corridor'].map(k=>[k,accepted.filter(s=>s.priorities.includes(k)).length])),controlledIntersections:0},limitations:['Study envelope and 30 m unique-node threshold are review choices, not surveyed placements','Point inventory plus road node association is evidence, not pole coordinates, verified signal phase or legal movement','No fixture for fire-station, pedestrian-only or unknown asset type; no inferred signal at unsignalized intersection','Road centerlines, flat datum; no pavement width inferred']};
}
export async function fetchSiteRoads(options={}){
 return fetchNativeCollection({url:PORTLAND_GIS_SOURCES.centerlines.queryUrl,where:'TYPE IN ('+types.join(',')+')',fields,envelope:reviewExtent,kind:'line',maxCount:25000,pageSize:500,...options});
}
