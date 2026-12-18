import {origin} from './residential-geography.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
import {peaks} from '../../world/geography/cascade-peaks.mjs';
export const elevationSource='https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples';
export const terrainAreas=Object.freeze([
 {id:'mlk-max',bounds:[-122.686,45.552,-122.658,45.565],columns:9,rows:9},
 {id:'portland-vancouver',bounds:[-122.71,45.51,-122.53,45.66],columns:13,rows:13},
 ...peaks.map(p=>({id:p.id,bounds:[p.lon-.055,p.lat-.045,p.lon+.055,p.lat+.045],columns:13,rows:13}))
]);
const R=6378137,rad=Math.PI/180;
const merc=([lon,lat])=>[R*lon*rad,R*Math.log(Math.tan(Math.PI/4+lat*rad/2))];
const o=lonLatToUtm10N(...origin);
export function sampleGrid(area){
 const {bounds:[west,south,east,north],columns,rows}=area;
 if(![west,south,east,north].every(Number.isFinite)||west>=east||south>=north||west<-126||east>-120||south<44||north>48||![columns,rows].every(n=>Number.isInteger(n)&&n>=2&&n<=31))throw Error('Invalid terrain grid');
 const points=[];for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)points.push([west+(east-west)*i/(columns-1),north-(north-south)*j/(rows-1)]);
 return points;
}
async function getSamples(fetchImpl,part){
 const params=new URLSearchParams({f:'json',geometryType:'esriGeometryMultipoint',geometry:JSON.stringify({points:part,spatialReference:{wkid:3857}}),returnFirstValueOnly:'true',interpolation:'RSP_BilinearInterpolation',outFields:'VerticalDatum,Dataset_ID'});
 // ArcGIS supports GET. Prefer POST for compatibility, then bounded GET fallback
 // for gateway/network failures. Never retry semantic errors or invent data.
 let r;
 try{r=await fetchImpl(elevationSource,{method:'POST',body:params,signal:AbortSignal.timeout(20000)});}catch{}
 if(!r||[429,500,502,503,504].includes(r.status)){
  r=await fetchImpl(elevationSource+'?'+params.toString(),{method:'GET',signal:AbortSignal.timeout(20000)});
 }
 if(!r.ok)throw Error('Terrain HTTP '+r.status);
 return r.json();
}
export async function fetchTerrain(area,{fetchImpl=globalThis.fetch}={}){
 const points=sampleGrid(area),xy=points.map(merc),values=[];
 for(let start=0;start<xy.length;start+=20){
  const part=xy.slice(start,start+20);
  const d=await getSamples(fetchImpl,part);if(d.error||!Array.isArray(d.samples)||d.samples.length!==part.length)throw Error('Incomplete terrain sample response');
  const used=new Set();
  for(const p of part){
   const matches=d.samples.map((s,i)=>({s,i})).filter(({s})=>Number.isFinite(s.location?.x)&&Number.isFinite(s.location?.y)&&Math.hypot(p[0]-s.location.x,p[1]-s.location.y)<1);
   if(matches.length!==1||used.has(matches[0].i))throw Error('Ambiguous terrain sample location');
   const {s,i}=matches[0];used.add(i);const value=typeof s.value==='string'&&s.value.trim()?Number(s.value):s.value;
   if(!Number.isFinite(value)||value<-100||value>5000)throw Error('Missing or invalid source elevation');
   values.push({elevationMeters:value,verticalDatum:s.attributes?.VerticalDatum??null,datasetId:s.attributes?.Dataset_ID??null,resolution:s.resolution??null});
  }
 }
 return {...area,samples:points.map((p,i)=>{const v=lonLatToUtm10N(...p);return {lonLat:p,point:[v.x-o.x,-(v.y-o.y)],...values[i]};}),source:elevationSource,units:'meters',status:'coarse-bare-earth-review'};
}
export function terrainMesh(grid){
 if(grid?.status!=='coarse-bare-earth-review'||grid.units!=='meters'||!Number.isInteger(grid.columns)||!Number.isInteger(grid.rows)||grid.columns<2||grid.rows<2||grid.columns>31||grid.rows>31||grid.samples?.length!==grid.columns*grid.rows)throw Error('Invalid terrain grid');
 const positions=[],indices=[];
 for(const s of grid.samples){if(!Array.isArray(s.point)||s.point.length!==2||!s.point.every(Number.isFinite)||!Number.isFinite(s.elevationMeters))throw Error('Invalid mesh sample');positions.push(s.point[0],s.elevationMeters,s.point[1]);}
 for(let j=0;j<grid.rows-1;j++)for(let i=0;i<grid.columns-1;i++){const a=j*grid.columns+i,b=a+1,c=a+grid.columns,d=c+1;indices.push(a,c,b,b,c,d);}
 return {positions,indices};
}
export async function buildTerrainReview(options={}){
 const grids=[],unavailable=[];for(const area of terrainAreas){try{grids.push(await fetchTerrain(area,options));}catch(err){unavailable.push({id:area.id,reason:err.message});}}
 if(!grids.length)throw Error('All terrain patches unavailable: '+unavailable.map(x=>x.id+' '+x.reason).join('; '));
 return {type:'HQ1TerrainReview',version:1,projection:'EPSG:32610',origin:[...origin],source:elevationSource,retrievedAt:new Date().toISOString(),grids,unavailable,reviewOnly:true,limitations:['Coarse source samples, interpolated triangles; not a survey or continuous high-resolution terrain','Bare earth excludes bridge decks, roads and buildings; no bridge elevations or mountain visibility inferred','Mountain grids are separate source patches, not a continuous regional horizon']};
}
