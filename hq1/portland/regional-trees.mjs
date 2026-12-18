import {origin,pilot} from './residential-geography.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
export const treeSource='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Environment/MapServer/1415';
const o=lonLatToUtm10N(...origin);
export function treeForm(species,functionalType){
 const s=String(species??'').toLowerCase(),f=String(functionalType??'').toLowerCase();
 if(/pseudotsuga|douglas.fir/.test(s))return 'douglas-fir';
 if(/thuja plicata|western redcedar|western red cedar/.test(s))return 'western-redcedar';
 if(/acer macrophyllum|bigleaf maple|big leaf maple/.test(s))return 'bigleaf-maple';
 if(/prunus|cherry|plum/.test(s))return 'prunus';
 if(/acer|maple/.test(s))return 'maple';
 if(/quercus|oak/.test(s))return 'oak';
 if(/conifer/.test(f))return 'conifer';
 if(/deciduous|broadleaf/.test(f))return 'broadleaf';
 return 'unclassified';
}
function query(params){
 const u=new URL(treeSource+'/query');
 for(const [k,v] of Object.entries({where:'1=1',geometry:[pilot.xmin,pilot.ymin,pilot.xmax,pilot.ymax].join(','),geometryType:'esriGeometryEnvelope',spatialRel:'esriSpatialRelIntersects',inSR:'4326',...params}))u.searchParams.set(k,v);
 return u;
}
async function read(fetchImpl,url){const r=await fetchImpl(url);if(!r.ok)throw Error('Tree GIS HTTP '+r.status);const data=await r.json();if(data.error)throw Error('Tree GIS error '+JSON.stringify(data.error));return data;}
export async function fetchRegionalTrees({fetchImpl=globalThis.fetch}={}){
 const {count}=await read(fetchImpl,query({returnCountOnly:'true',f:'json'}));
 if(!Number.isInteger(count)||count<1||count>10000)throw Error('Invalid tree inventory count');
 const trees=[],unresolved=[],seen=new Set();
 for(let offset=0;offset<count;){
  const d=await read(fetchImpl,query({outFields:'OBJECTID,SPECIES,FUNCTIONAL_TYPE,MATURE_SIZE,DIAMETER,Date_Inventoried,Condition,Site_Type',returnGeometry:'true',outSR:'4326',f:'geojson',orderByFields:'OBJECTID ASC',resultOffset:String(offset),resultRecordCount:'200'}));
  if(d.type!=='FeatureCollection'||!Array.isArray(d.features)||!d.features.length)throw Error('Incomplete tree page');
  for(const row of d.features){
   const p=row.properties??{},id=p.OBJECTID??row.id;
   if(!Number.isInteger(id)||seen.has(id))throw Error('Missing or duplicate tree source ID');seen.add(id);
   const c=row.geometry?.coordinates;
   if(row.geometry?.type!=='Point'||!Array.isArray(c)||c.length<2||!c.slice(0,2).every(Number.isFinite)||c[0]<pilot.xmin-.00001||c[0]>pilot.xmax+.00001||c[1]<pilot.ymin-.00001||c[1]>pilot.ymax+.00001){unresolved.push({id,reason:'outside-or-invalid-point'});continue;}
   const q=lonLatToUtm10N(c[0],c[1]);
   trees.push({id,point:[q.x-o.x,-(q.y-o.y)],species:typeof p.SPECIES==='string'?p.SPECIES:null,form:treeForm(p.SPECIES,p.FUNCTIONAL_TYPE),functionalType:p.FUNCTIONAL_TYPE??null,matureSize:p.MATURE_SIZE??null,diameterRaw:Number.isFinite(p.DIAMETER)?p.DIAMETER:null,condition:p.Condition??null,siteType:p.Site_Type??null,inventoriedAt:p.Date_Inventoried??null,heightMeters:null});
  }
  offset+=d.features.length;if(offset>count)throw Error('Tree count changed');
 }
 if(!trees.length)throw Error('No usable tree points');
 return {source:treeSource,retrievedAt:new Date().toISOString(),count,trees,unresolved};
}
export function addRegionalTrees(data,inventory){
 if(data?.type!=='HQ1NeighborhoodReview'||data.version!==3||data.reviewOnly!==true||data.drivable!==false||data.projection!=='EPSG:32610'||!Array.isArray(data.origin)||data.origin.length!==2||!data.origin.every((v,i)=>v===origin[i]))throw Error('Compatible neighborhood v3 required');
 if(inventory?.source!==treeSource||!inventory.trees?.length)throw Error('Official inventory required');
 return {...data,version:4,vegetation:inventory,summary:{...data.summary,streetTreeRecords:inventory.trees.length,classifiedTreeForms:inventory.trees.filter(t=>t.form!=='unclassified').length,treeUnresolved:inventory.unresolved.length},limitations:[...data.limitations,'Street tree inventory points are dated records, not live observations; private trees and missing inventory not inferred','Tree model forms and sizes are illustrative, not measured canopy or height','Animal habitat placement and terrain/visibility not yet established']};
}
