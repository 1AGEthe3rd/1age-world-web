import {pilot,projectFootprint,sourceHeight} from './residential-geography.mjs';
export const architectureSource='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/184';
export const architectureMetadata='https://www.portlandmaps.com/metadata/index.cfm?LayerID=52412&action=DisplayLayer';
const roofTypes=new Set(['flat','multi-level flat','pitched','complex']);
const heightSources=new Set(['aerial photos','field estimate','field measurement','inferred form asessor sq. ft','lidar dsm','lidar-derived','lur/building permit','oblique aerial photos','photogrammetrics','3d model']);
const normalized=v=>String(v??'').trim().toLowerCase();
export function architectureAttributes(p){
 const h=normalized(p.HEIGHT_SRC);
 const reviewed=normalized(p.REVIEW)==='t';
 return {heightMeters:reviewed||!heightSources.has(h)?null:sourceHeight(p.AVG_HEIGHT,p.HEIGHT_SRC),
  heightSource:heightSources.has(h)?p.HEIGHT_SRC:null,roofType:roofTypes.has(normalized(p.ROOF_TYPE))?normalized(p.ROOF_TYPE):null,
  stories:Number.isInteger(p.NUM_STORY)&&p.NUM_STORY>0&&typeof p.STORY_SRC==='string'&&p.STORY_SRC.trim()?p.NUM_STORY:null,
  storySource:typeof p.STORY_SRC==='string'&&p.STORY_SRC.trim()?p.STORY_SRC:null,sourceReviewFlag:reviewed};
}
const fields='OBJECTID,BLDG_ID,BLDG_STAT,AVG_HEIGHT,HEIGHT_SRC,ROOF_TYPE,NUM_STORY,STORY_SRC,REVIEW';
function query(params){
 const q=new URL(architectureSource+'/query');
 for(const [k,v] of Object.entries({where:'1=1',geometry:[pilot.xmin,pilot.ymin,pilot.xmax,pilot.ymax].join(','),geometryType:'esriGeometryEnvelope',spatialRel:'esriSpatialRelIntersects',inSR:'4326',...params}))q.searchParams.set(k,v);
 return q;
}
async function read(fetchImpl,url){
 const r=await fetchImpl(url);if(!r.ok)throw Error('Architecture GIS HTTP '+r.status);
 const d=await r.json();if(d.error)throw Error('Architecture GIS error '+JSON.stringify(d.error));return d;
}
export async function fetchArchitectureParts({fetchImpl=globalThis.fetch}={}){
 const count=await read(fetchImpl,query({returnCountOnly:'true',f:'json'}));
 if(!Number.isInteger(count.count)||count.count<1||count.count>15000)throw Error('Invalid architecture source count');
 const rows=[],seen=new Set();
 for(let offset=0;offset<count.count;){
  const d=await read(fetchImpl,query({outFields:fields,returnGeometry:'true',outSR:'4326',f:'geojson',orderByFields:'OBJECTID ASC',resultOffset:String(offset),resultRecordCount:'500'}));
  if(d.type!=='FeatureCollection'||!Array.isArray(d.features)||!d.features.length)throw Error('Missing architecture page');
  for(const f of d.features){const id=f.properties?.OBJECTID??f.id;if(!Number.isInteger(id)||seen.has(id))throw Error('Invalid or duplicate part OBJECTID');seen.add(id);rows.push(f);}
  offset+=d.features.length;if(offset>count.count)throw Error('Architecture count changed during retrieval');
 }
 return rows;
}
function box(polygons){
 const points=polygons.flat(2);if(!points.length)throw Error('Empty polygons');
 let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
 for(const p of points){if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw Error('Invalid coordinates');minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minZ=Math.min(minZ,p[1]);maxZ=Math.max(maxZ,p[1]);}
 return {minX,minZ,maxX,maxZ};
}
function compatible(part,parent){const a=box(part),b=box(parent),t=1;
 return a.minX>=b.minX-t&&a.maxX<=b.maxX+t&&a.minZ>=b.minZ-t&&a.maxZ<=b.maxZ+t;
}
export function applyArchitecture(data,rows){
 if(data?.type!=='HQ1NeighborhoodReview'||data.version!==2||data.reviewOnly!==true||data.drivable!==false||data.projection!=='EPSG:32610'||!data.buildings?.length)throw Error('Compatible neighborhood v2 required');
 const byId=new Map(data.buildings.map(b=>[b.id,b]));if(byId.size!==data.buildings.length)throw Error('Duplicate parent ID');
 const parts=[],unresolved=[],seen=new Set();
 for(const f of rows){
  const p=f.properties??{},sourceObjectId=p.OBJECTID??f.id;
  if(!Number.isInteger(sourceObjectId)||seen.has(sourceObjectId))throw Error('Invalid or duplicate architecture part ID');seen.add(sourceObjectId);
  const parent=byId.get(p.BLDG_ID);
  if(!parent){unresolved.push({sourceObjectId,reason:'no-parent-in-pilot'});continue;}
  if(['proposed','demolished'].includes(normalized(p.BLDG_STAT))){unresolved.push({sourceObjectId,reason:'non-existing-status'});continue;}
  try{
   const polygons=projectFootprint(f.geometry);
   if(!compatible(polygons,parent.polygons))throw Error('part-outside-parent-bounds');
   parts.push({buildingId:parent.id,sourceObjectId,polygons,...architectureAttributes(p),status:normalized(p.BLDG_STAT)==='existing'?'source-existing-or-under-construction':'status-unverified'});
  }catch(e){unresolved.push({sourceObjectId,reason:e.message});}
 }
 if(!parts.length)throw Error('No matched architecture geometry');
 const heightParts=parts.filter(p=>p.heightMeters!==null);
 const withHeight=new Set(heightParts.map(p=>p.buildingId));
 return {...data,version:3,architecture:{source:architectureSource,metadata:architectureMetadata,retrievedAt:new Date().toISOString(),parts,unresolved,sourceCount:rows.length},
  summary:{...data.summary,architectureParts:parts.length,architectureBuildings:new Set(parts.map(p=>p.buildingId)).size,architecturePartsWithHeight:heightParts.length,architectureBuildingsWithPartHeight:withHeight.size,architectureNewHeightBuildings:data.buildings.filter(b=>b.heightMeters===null&&withHeight.has(b.id)).length,architectureRoofTypes:parts.filter(p=>p.roofType!==null).length,architectureUnresolved:unresolved.length},
  limitations:[...data.limitations,'Architecture parts matched by stable building ID and bounding-box gate (not proof of exact polygon containment)','Average roof height is a source estimate; flat massing does not reproduce pitched roof shape','Detailed parts are a separate review layer, not full-coverage replacement of parent footprint','No facade, roof pitch, doors, interior or terrain inferred']};
}
