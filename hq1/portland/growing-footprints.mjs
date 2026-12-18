import {mlkBusinesses} from './mlk-directory.mjs';
import {mlkPropertyGeometrySources} from './mlk-property-geometry.mjs';

export const footprintVenueIds=Object.freeze(['natural-grocers','vanport-square','zaap','yaad-style','lalibela','popeyes','starbucks','retro-game-bar','mlk-auto-sales']);
// Food-cart sites and unmatched/remote footprints are deliberately excluded.
// A municipal footprint is generalized building geometry, not a tenant boundary.
export function footprintTargets(){
 return footprintVenueIds.map(id=>{
  const p=mlkBusinesses.find(x=>x.id===id);
  if(!p||p.footprintStatus!=='building-footprint-correlated'||!p.buildingId||!p.coordinates)throw Error('Missing GIS correlation for '+id);
  if(!/^[A-Z0-9-]+$/i.test(p.buildingId))throw Error('Invalid building ID');
  return {venueId:id,buildingId:p.buildingId,address:p.address,coordinates:p.coordinates};
 });
}
function polygonList(g){
 if(g?.type==='Polygon')return [g.coordinates];
 if(g?.type==='MultiPolygon')return g.coordinates;
 throw Error('Expected polygon geometry');
}
function validateGeometry(g,anchor){
 const polygons=polygonList(g);
 if(!Array.isArray(polygons)||!polygons.length)throw Error('Empty polygon geometry');
 for(const poly of polygons){
  if(!Array.isArray(poly)||!poly.length)throw Error('Empty polygon');
  for(const ring of poly){
   if(!Array.isArray(ring)||ring.length<4)throw Error('Invalid ring');
   for(const pt of ring){
    if(!Array.isArray(pt)||!Number.isFinite(pt[0])||!Number.isFinite(pt[1])||Math.abs(pt[0]-anchor[0])>.005||Math.abs(pt[1]-anchor[1])>.005)throw Error('Coordinate outside expected local area');
   }
   if(ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1])throw Error('Unclosed ring');
   let area=0;for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];area+=(a[0]-anchor[0])*(b[1]-anchor[1])-(b[0]-anchor[0])*(a[1]-anchor[1]);}
   if(Math.abs(area)<1e-13)throw Error('Degenerate ring');
  }
 }
 return polygons;
}
export async function fetchGrowingFootprints({fetchImpl=globalThis.fetch}={}){
 const targets=footprintTargets();
 const q=new URL(mlkPropertyGeometrySources.buildingFootprints+'/query');
 for(const [key,value] of Object.entries({where:'BLDG_ID IN ('+targets.map(t=>"'"+t.buildingId+"'").join(',')+')',outFields:'OBJECTID,BLDG_ID,BLDG_ADDR,NUM_STORY,AVG_HEIGHT,HEIGHT_SRC',returnGeometry:'true',outSR:'4326',f:'geojson'}))q.searchParams.set(key,value);
 const response=await fetchImpl(q);if(!response.ok)throw Error('GIS HTTP '+response.status);
 const data=await response.json();
 if(data.error||data.exceededTransferLimit||data.type!=='FeatureCollection'||!Array.isArray(data.features))throw Error('Incomplete or invalid GIS response');
 const entries=[];
 for(const t of targets){
  const candidates=data.features.filter(f=>f.properties?.BLDG_ID===t.buildingId);
  if(candidates.length!==1){entries.push({...t,status:'unresolved',reason:'Expected exactly one matching generalized footprint'});continue;}
  const feature=candidates[0];
  try{
   validateGeometry(feature.geometry,t.coordinates);
   entries.push({...t,status:'source-footprint',sourceObjectId:feature.properties.OBJECTID??feature.id??null,geometry:feature.geometry,sourceAttributes:{buildingAddress:feature.properties.BLDG_ADDR??null,stories:feature.properties.NUM_STORY??null,averageHeightRaw:feature.properties.AVG_HEIGHT??null,heightSource:feature.properties.HEIGHT_SRC??null}});
  }catch(e){entries.push({...t,status:'unresolved',reason:e.message});}
 }
 return {type:'HQ1GrowingFootprints',version:1,source:mlkPropertyGeometrySources.buildingFootprints,crs:'EPSG:4326',retrievedAt:new Date().toISOString(),entries};
}
export function localFootprint(entry){
 if(entry?.status!=='source-footprint')throw Error('No resolved source footprint');
 const [lon,lat]=entry.coordinates,polys=validateGeometry(entry.geometry,entry.coordinates);
 // Local tangent-plane approximation for small isolated previews only.
 const east=111320*Math.cos(lat*Math.PI/180),north=110540;
 return polys.map(poly=>poly.map(ring=>ring.map(p=>[(p[0]-lon)*east,-(p[1]-lat)*north])));
}
