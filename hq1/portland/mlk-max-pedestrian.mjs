import {treeForm,treeSource} from './regional-trees.mjs';
import {origin} from './residential-geography.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
// Author-selected review extent, not an official neighborhood boundary.
export const corridor=Object.freeze([-122.686,45.552,-122.658,45.565]);
const o=lonLatToUtm10N(...origin);
export const sources=Object.freeze({
 pedestrian:{url:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/1399',fields:'OBJECTID,StreetName,SidewalkCompleteness,CrossingGap',kind:'line',page:200},
 sidewalks:{url:'https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/145',fields:'OBJECTID',kind:'polygon',page:500},
 ramps:{url:'https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/130',fields:'OBJECTID',kind:'point',page:500},
 crossings:{url:'https://portlandmaps.com/arcgis/rest/services/Public/PBOT_Planning/MapServer/57',fields:'OBJECTID,TranPlanID',kind:'point',page:500},
 trees:{url:treeSource,fields:'OBJECTID,SPECIES,FUNCTIONAL_TYPE',kind:'point',page:200},
 buildings:{url:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/48',fields:'OBJECTID,BLDG_ID,BLDG_USE,BLDG_STAT',kind:'polygon',page:500}
});
export function project(p){
 if(!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite)||p[0]<corridor[0]-.01||p[0]>corridor[2]+.01||p[1]<corridor[1]-.01||p[1]>corridor[3]+.01)throw Error('Invalid corridor coordinate');
 const v=lonLatToUtm10N(p[0],p[1]);return [v.x-o.x,-(v.y-o.y)];
}
export function geometry(g,kind){
 if(kind==='point'&&g?.type==='Point')return {point:project(g.coordinates)};
 if(kind==='line'&&['LineString','MultiLineString'].includes(g?.type)){
  const paths=(g.type==='LineString'?[g.coordinates]:g.coordinates).map(p=>{if(!Array.isArray(p)||p.length<2)throw Error('Short line');return p.map(project);});return {paths};
 }
 if(kind==='polygon'&&['Polygon','MultiPolygon'].includes(g?.type)){
  const polygons=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(poly=>{
   if(!Array.isArray(poly)||!poly.length)throw Error('Empty polygon');
   return poly.map(r=>{if(!Array.isArray(r)||r.length<4||r[0][0]!==r.at(-1)[0]||r[0][1]!==r.at(-1)[1])throw Error('Invalid ring');return r.map(project);});
  });return {polygons};
 }
 throw Error('Unexpected geometry type');
}
async function get(fetchImpl,url,params){
 const q=new URL(url+'/query');
 for(const [k,v] of Object.entries({where:'1=1',geometry:corridor.join(','),geometryType:'esriGeometryEnvelope',spatialRel:'esriSpatialRelIntersects',inSR:'4326',...params}))q.searchParams.set(k,v);
 const r=await fetchImpl(q);if(!r.ok)throw Error('GIS HTTP '+r.status+' '+url);
 const d=await r.json();if(d.error)throw Error(JSON.stringify(d.error));return d;
}
export async function fetchLayer(key,{fetchImpl=globalThis.fetch}={}){
 const s=sources[key];if(!s)throw Error('Unknown source layer');
 const {count}=await get(fetchImpl,s.url,{returnCountOnly:'true',f:'json'});
 if(!Number.isInteger(count)||count<1||count>20000)throw Error('Invalid corridor count: '+key);
 const records=[],unresolved=[],seen=new Set();
 for(let offset=0;offset<count;){
  const d=await get(fetchImpl,s.url,{outFields:s.fields,returnGeometry:'true',outSR:'4326',f:'geojson',orderByFields:'OBJECTID ASC',resultOffset:String(offset),resultRecordCount:String(s.page)});
  if(d.type!=='FeatureCollection'||!Array.isArray(d.features)||!d.features.length)throw Error('Incomplete source page: '+key);
  for(const f of d.features){
   const p=f.properties??{},id=p.OBJECTID??f.id;
   if(!Number.isInteger(id)||seen.has(id))throw Error('Missing/duplicate source ID');seen.add(id);
   try{
    if(key==='buildings'&&['proposed','demolished'].includes(String(p.BLDG_STAT??'').trim().toLowerCase())){unresolved.push({id,reason:'non-existing-status'});continue;}
    records.push({id,...geometry(f.geometry,s.kind),...(key==='pedestrian'?{street:p.StreetName??null,sidewalkCompleteness:p.SidewalkCompleteness??null,crossingGap:p.CrossingGap??null}:key==='buildings'?{buildingId:p.BLDG_ID??null,predominantUse:p.BLDG_USE??null,sourceStatus:p.BLDG_STAT??null}:key==='crossings'?{planningId:p.TranPlanID??null}:key==='trees'?{species:p.SPECIES??null,form:treeForm(p.SPECIES,p.FUNCTIONAL_TYPE),heightMeters:null}:{})});
   }catch(e){unresolved.push({id,reason:e.message});}
  }
  offset+=d.features.length;if(offset>count)throw Error('Count changed: '+key);
 }
 if(!records.length)throw Error('No usable geometry: '+key);
 return {source:s.url,count,records,unresolved};
}
export function stationPoints(feed){
 if(feed?.source!=='https://developer.trimet.org/schedule/gtfs.zip'||!Array.isArray(feed.stops))throw Error('Official GTFS extraction required');
 const expected={'11503':['killingsworth','southbound'],'11512':['killingsworth','northbound'],'11504':['prescott','southbound'],'11511':['prescott','northbound']};
 return Object.entries(expected).map(([id,[station,direction]])=>{
  const rows=feed.stops.filter(s=>s.id===id);
  if(rows.length!==1)throw Error('Missing or duplicate station stop '+id);
  const s=rows[0];
  if(typeof s.name!=='string'||!s.name.toLowerCase().includes(station))throw Error('Unexpected station identity '+id);
  if(![s.lon,s.lat].every(Number.isFinite)||s.lon<corridor[0]||s.lon>corridor[2]||s.lat<corridor[1]||s.lat>corridor[3])throw Error('Stop outside corridor '+id);
  return {id,station,direction,name:s.name,point:project([s.lon,s.lat]),coordinates:[s.lon,s.lat],platformGeometry:'unverified',arrival:null};
 });
}
export async function buildPedestrianReview(feed,options={}){
 const stations=stationPoints(feed),layers={};
 for(const key of ['pedestrian','sidewalks','ramps','buildings'])layers[key]=await fetchLayer(key,options);
 return {type:'HQ1MLKMAXPedestrianReview',version:1,reviewOnly:true,walkable:false,projection:'EPSG:32610',origin:[...origin],corridor:[...corridor],retrievedAt:new Date().toISOString(),stations,layers,summary:{stationStopPoints:stations.length,...Object.fromEntries(Object.entries(layers).map(([k,v])=>[k,v.records.length]))},limitations:['Station stop points are not measured platform outlines','PedPDX attributes describe deficiencies, not continuous pedestrian routing','No inferred crossing access, terrain, station entrance, or private building interiors','Corridor features intersect the bounding box and may extend beyond it']};
}
