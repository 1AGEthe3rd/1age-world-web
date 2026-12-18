import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
export const source='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/48';
export const metadata='https://www.portlandmaps.com/metadata/index.cfm?LayerID=52413&action=DisplayLayer';
export const pilot=Object.freeze({xmin:-122.665,ymin:45.556,xmax:-122.658,ymax:45.563});
export const origin=Object.freeze([-122.66,45.55]); // same review origin as Road Network 002, not legacy HQ1 anchor
const projectedOrigin=lonLatToUtm10N(...origin);
export function classifyUse(use){
 const normalized=String(use??'').trim().toLowerCase();
 if(normalized==='single family residential')return 'single-family-category';
 if(normalized==='multi family residential')return 'multi-family-category';
 if(!normalized)return 'unclassified';
 return 'other-predominant-use';
}
export function sourceHeight(feet,provenance){
 if(typeof feet!=='number'||!Number.isFinite(feet)||feet<3||feet>500||typeof provenance!=='string'||!provenance.trim())return null;
 return feet*(1200/3937);
}
function polygonList(g){
 if(g?.type==='Polygon')return [g.coordinates];
 if(g?.type==='MultiPolygon')return g.coordinates;
 throw Error('Expected polygon or multipolygon');
}
export function projectFootprint(g){
 const polygons=polygonList(g);
 if(!Array.isArray(polygons)||!polygons.length)throw Error('Empty footprint');
 return polygons.map(poly=>{
  if(!Array.isArray(poly)||!poly.length)throw Error('Empty polygon');
  return poly.map(ring=>{
   if(!Array.isArray(ring)||ring.length<4)throw Error('Invalid ring');
   if(ring[0]?.[0]!==ring.at(-1)?.[0]||ring[0]?.[1]!==ring.at(-1)?.[1])throw Error('Unclosed ring');
   const projected=ring.map(p=>{
    if(!Array.isArray(p)||!p.slice(0,2).every(Number.isFinite)||p.length<2||p[0]<pilot.xmin-.003||p[0]>pilot.xmax+.003||p[1]<pilot.ymin-.003||p[1]>pilot.ymax+.003)throw Error('Coordinate outside pilot margin');
    const v=lonLatToUtm10N(p[0],p[1]);return [v.x-projectedOrigin.x,-(v.y-projectedOrigin.y)];
   });
   let area=0;const [x,z]=projected[0];for(let i=1;i<projected.length;i++){const a=projected[i-1],b=projected[i];area+=(a[0]-x)*(b[1]-z)-(b[0]-x)*(a[1]-z);}
   if(Math.abs(area)<.01)throw Error('Degenerate ring');
   return projected;
  });
 });
}
const fields='OBJECTID,BLDG_ID,BLDG_USE,BLDG_STAT,NUM_STORY,AVG_HEIGHT,HEIGHT_SRC';
function query(params){
 const q=new URL(source+'/query');
 for(const [k,v] of Object.entries({where:'1=1',geometry:[pilot.xmin,pilot.ymin,pilot.xmax,pilot.ymax].join(','),geometryType:'esriGeometryEnvelope',spatialRel:'esriSpatialRelIntersects',inSR:'4326',...params}))q.searchParams.set(k,v);
 return q;
}
async function read(fetchImpl,url){
 const r=await fetchImpl(url);if(!r.ok)throw Error('GIS HTTP '+r.status);
 const d=await r.json();if(d.error)throw Error('GIS error '+JSON.stringify(d.error));return d;
}
export async function fetchResidentialGeography({fetchImpl=globalThis.fetch}={}){
 const count=await read(fetchImpl,query({returnCountOnly:'true',f:'json'}));
 if(!Number.isInteger(count.count)||count.count<1||count.count>10000)throw Error('Invalid or excessive pilot count');
 const rows=[],seen=new Set();
 for(let offset=0;offset<count.count;){
  const d=await read(fetchImpl,query({outFields:fields,returnGeometry:'true',outSR:'4326',f:'geojson',orderByFields:'OBJECTID ASC',resultOffset:String(offset),resultRecordCount:'500'}));
  if(d.type!=='FeatureCollection'||!Array.isArray(d.features)||!d.features.length)throw Error('Missing page');
  for(const f of d.features){
   const id=f.properties?.OBJECTID??f.id;
   if(!Number.isInteger(id)||seen.has(id))throw Error('Invalid or duplicate OBJECTID');
   seen.add(id);rows.push(f);
  }
  offset+=d.features.length;
  if(offset>count.count)throw Error('Count changed during retrieval');
 }
 const buildings=[],unresolved=[];const ids=new Set();
 for(const f of rows){
  const p=f.properties??{},id=p.BLDG_ID;
  if(typeof id!=='string'||!id.trim()||ids.has(id))throw Error('Missing or duplicate building ID');
  ids.add(id);
  const rawStatus=String(p.BLDG_STAT??'').trim().toLowerCase();
  if(['proposed','demolished'].includes(rawStatus)){unresolved.push({id,reason:'explicit-'+rawStatus});continue;}
  const status=rawStatus==='existing'?'source-existing-or-under-construction':'status-unverified';
  try{
   const polygons=projectFootprint(f.geometry);
   buildings.push({id,sourceObjectId:p.OBJECTID??f.id,category:classifyUse(p.BLDG_USE),status,heightMeters:sourceHeight(p.AVG_HEIGHT,p.HEIGHT_SRC),heightSource:typeof p.HEIGHT_SRC==='string'?p.HEIGHT_SRC:null,stories:Number.isInteger(p.NUM_STORY)&&p.NUM_STORY>0?p.NUM_STORY:null,polygons});
  }catch(e){unresolved.push({id,reason:e.message});}
 }
 if(!buildings.length)throw Error('No usable building geometry; review source status and geometry');
 const counts={};for(const b of buildings)counts[b.category]=(counts[b.category]??0)+1;
 return {type:'HQ1ResidentialGeography',version:1,source,metadata,origin:[...origin],projection:'EPSG:32610',axes:'east-x north-negative-z',pilot:{...pilot},retrievedAt:new Date().toISOString(),sourceCount:count.count,buildings,unresolved,counts,reviewOnly:true};
}
