// Build 025 — correlate official address points, taxlots and building footprints.
// Footprint geometry can support a frontage candidate, but cannot establish the physical doorway.
export const mlkPropertyGeometrySources=Object.freeze({
 buildingFootprints:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/48',
 taxlots:'https://www.portlandmaps.com/arcgis/rest/services/Public/Taxlots/MapServer/0',
 coordinateSystem:'EPSG:4326'
});
function props(feature){return feature?.properties??feature?.attributes??{};}
function clean(value){return String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function polygonRings(geometry){
 if(!geometry)return [];
 if(geometry.type==='Polygon')return geometry.coordinates??[];
 if(geometry.type==='MultiPolygon')return (geometry.coordinates??[]).flat();
 if(Array.isArray(geometry.rings))return geometry.rings;
 return [];
}
function ringCentroid(ring){
 if(!Array.isArray(ring)||ring.length<4)return null;
 const originLon=Number(ring[0][0]),originLat=Number(ring[0][1]);
 let area2=0,cx=0,cy=0;
 for(let i=0;i<ring.length-1;i++){
  const x1=Number(ring[i][0])-originLon,y1=Number(ring[i][1])-originLat;
  const x2=Number(ring[i+1][0])-originLon,y2=Number(ring[i+1][1])-originLat;
  const cross=x1*y2-x2*y1;
  area2+=cross;cx+=(x1+x2)*cross;cy+=(y1+y2)*cross;
 }
 if(Math.abs(area2)<1e-14)return null;
 return {lon:originLon+cx/(3*area2),lat:originLat+cy/(3*area2),area:Math.abs(area2/2)};
}
function largestPolygonCentroid(geometry){
 const centers=polygonRings(geometry).map(ringCentroid).filter(Boolean).sort((a,b)=>b.area-a.area);
 return centers[0]??null;
}
function localVector(a,b,latitude){
 const cos=Math.cos(latitude*Math.PI/180);
 return {x:(b[0]-a[0])*111320*cos,y:(b[1]-a[1])*110540};
}
function nearestLine(point,centerlines){
 const lat=point.lat*Math.PI/180,cos=Math.cos(lat);
 let best=null;
 for(const feature of centerlines??[]){
  const p=props(feature),name=clean(p.STREETNAME??p.FULL_NAME??p.NAME),prefix=clean(p.PREFIX??p.STR_PREDIR),type=clean(p.FTYPE??'');
  if(!(name.includes('MARTINLUTHERKING')||name==='MLK')||(prefix&&prefix!=='NE')||(type&&type!=='BLVD'))continue;
  const g=feature.geometry,lines=g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:Array.isArray(g?.paths)?g.paths:[];
  for(const line of lines)for(let i=1;i<line.length;i++){
   const a={x:(line[i-1][0]-point.lon)*111320*cos,y:(line[i-1][1]-point.lat)*110540};
   const b={x:(line[i][0]-point.lon)*111320*cos,y:(line[i][1]-point.lat)*110540};
   const vx=b.x-a.x,vy=b.y-a.y,len2=vx*vx+vy*vy;
   if(!len2)continue;
   const t=Math.max(0,Math.min(1,-(a.x*vx+a.y*vy)/len2));
   const q={x:a.x+t*vx,y:a.y+t*vy},dx=-q.x,dy=-q.y,distance=Math.hypot(dx,dy);
   const length=Math.sqrt(len2),nx=vy>=0?vx/length:-vx/length,ny=vy>=0?vy/length:-vy/length;
   if(Math.abs(ny)<0.5)continue;
   const east=ny*dx-nx*dy;
   if(!best||distance<best.distance)best={distance,side:east>=0?'east':'west',centerlineId:p.OBJECTID??p.LOCALID??null,segment:[line[i-1],line[i]]};
  }
 }
 return best;
}
function hasParallelBoulevardEdge(geometry,centerlines,maxDistance=28){
 const rings=polygonRings(geometry);
 for(const ring of rings)for(let i=1;i<ring.length;i++){
  const edge=localVector(ring[i-1],ring[i],(ring[i-1][1]+ring[i][1])/2),elen=Math.hypot(edge.x,edge.y);
  if(!elen)continue;
  const midpoint=[(ring[i-1][0]+ring[i][0])/2,(ring[i-1][1]+ring[i][1])/2];
  const point={lon:midpoint[0],lat:midpoint[1]},nearest=nearestLine(point,centerlines);
  if(!nearest||nearest.distance>maxDistance)continue;
  const center=localVector(nearest.segment[0],nearest.segment[1],point.lat),clen=Math.hypot(center.x,center.y);
  if(!clen)continue;
  const alignment=Math.abs((edge.x*center.x+edge.y*center.y)/(elen*clen));
  if(alignment>=0.85)return {supported:true,edgeDistanceMeters:Number(nearest.distance.toFixed(2)),alignment:Number(alignment.toFixed(3))};
 }
 return {supported:false,edgeDistanceMeters:null,alignment:null};
}
function parsedBuildingAddress(value){
 const text=String(value??'').trim(),number=text.match(/^\s*(\d{1,6})\b/)?.[1]??null;
 const withoutNumber=text.replace(/^\s*\d{1,6}\s*/,'').replace(/(?:\b(?:UNIT|APT|SUITE|STE)\s*|#)\s*[A-Z0-9-]+\b/ig,'').replace(/\b(?:PORTLAND|OREGON|OR)\b.*$/i,'').replace(/\b\d{5}(?:-\d{4})?\b/g,'');
 const tokens=withoutNumber.trim().split(/\s+/).filter(Boolean);
 const prefixIndex=tokens.findIndex(token=>['NE','NW','SE','SW','N','S','E','W'].includes(clean(token)));
 const afterPrefix=prefixIndex>=0?tokens.slice(prefixIndex+1):tokens;
 const streetType=afterPrefix.at(-1)??'';
 const streetName=afterPrefix.slice(0,-1).join('');
 return {number,streetName:clean(streetName).replace(/JR$/,'')};
}
function buildingAddressMatches(requested,buildingAddress){
 const a=parsedBuildingAddress(requested),b=parsedBuildingAddress(buildingAddress);
 return Boolean(a.number&&b.number===a.number&&a.streetName&&a.streetName===b.streetName);
}
function taxlotKey(value){
 const parts=String(value??'').trim().split(/[^A-Z0-9]+/i).filter(Boolean);
 if(parts.length>=2&&/^\d+$/.test(parts[parts.length-1])){
  const suffix=String(Number(parts[parts.length-1]));
  return clean(parts.slice(0,-1).join(''))+suffix;
 }
 return clean(value);
}
function matchTaxlot(addressMatch,taxlots){
 const id=taxlotKey(addressMatch?.taxlotId);
 if(!id)return null;
 const matches=(taxlots??[]).filter(feature=>{
  const p=props(feature);
  return taxlotKey(p.STATE_ID)===id||clean(p.PROPERTYID)===clean(addressMatch?.taxlotId);
 });
 return matches.length===1?matches[0]:null;
}
export function matchMlkBuildingFootprint(record,addressMatch,{buildingFootprints=[],taxlots=[],centerlines=[]}={}){
 if(!addressMatch||!['gis-mlk-address-and-centerline-verified','gis-address-point-near-mlk-centerline'].includes(addressMatch.matchStatus)){
  return Object.freeze({matchStatus:'address-point-side-match-required',buildingId:null,frontageCandidate:false});
 }
 const taxlot=matchTaxlot(addressMatch,taxlots),taxlotProps=taxlot?props(taxlot):null;
 const taxlotId=addressMatch.taxlotId;
 let candidates=(buildingFootprints??[]).filter(feature=>{
  const p=props(feature);
  const target=taxlotKey(taxlotId);
  return taxlotKey(p.STATE_ID)===target||clean(p.BLDG_ID).startsWith(target)||(taxlotProps&&clean(p.PROPKEY)===clean(taxlotProps.PROPKEY));
 });
 const parcelMatchCount=candidates.length;
 if(!candidates.length)candidates=(buildingFootprints??[]).filter(feature=>buildingAddressMatches(record?.address,props(feature).BLDG_ADDR));
 const requestedNumber=String(record?.address??'').match(/^\s*(\d{1,6})/)?.[1];
 if(candidates.length>1&&requestedNumber){
  const byAddress=candidates.filter(feature=>String(props(feature).BLDG_ADDR??'').match(/^\s*(\d{1,6})/)?.[1]===requestedNumber);
  if(byAddress.length)candidates=byAddress;
 }
 let buildingSelectionBasis='unique-taxlot-footprint';
 if(candidates.length>1&&Array.isArray(addressMatch.coordinates)){
  const origin={lon:Number(addressMatch.coordinates[0]),lat:Number(addressMatch.coordinates[1])};
  const ranked=candidates.map(feature=>{
   const centroid=largestPolygonCentroid(feature.geometry);
   if(!centroid)return {feature,distance:Infinity};
   const dx=(centroid.lon-origin.lon)*111320*Math.cos(origin.lat*Math.PI/180),dy=(centroid.lat-origin.lat)*110540;
   return {feature,distance:Math.hypot(dx,dy)};
  }).sort((a,b)=>a.distance-b.distance);
  if(Number.isFinite(ranked[0]?.distance)&&ranked[1]&&ranked[1].distance-ranked[0].distance>2){
   candidates=[ranked[0].feature];
   buildingSelectionBasis='nearest-building-centroid-to-official-address-point';
  }
 }
 if(candidates.length!==1)return Object.freeze({
  matchStatus:candidates.length?'ambiguous-building-footprint':'building-footprint-not-found',
  buildingId:null,taxlotId,taxlotMatched:Boolean(taxlot),parcelMatchCount,addressFallbackUsed:parcelMatchCount===0,candidateCount:candidates.length,
  frontageCandidate:false,cornerPlacement:'unverified'
 });
 const building=candidates[0],p=props(building),centroid=largestPolygonCentroid(building.geometry);
 if(!centroid)return Object.freeze({
  matchStatus:'building-footprint-has-no-usable-polygon',buildingId:p.BLDG_ID??null,
  taxlotId,taxlotMatched:Boolean(taxlot),frontageCandidate:false,cornerPlacement:'unverified'
 });
 const side=nearestLine(centroid,centerlines);
 if(!side||side.distance>60)return Object.freeze({
  matchStatus:'building-footprint-not-near-mlk',buildingId:p.BLDG_ID??null,
  taxlotId,taxlotMatched:Boolean(taxlot),buildingCentroid:[centroid.lon,centroid.lat],
  centerlineDistanceMeters:side?.distance??null,frontageCandidate:false,cornerPlacement:'unverified'
 });
 const edge=hasParallelBoulevardEdge(building.geometry,centerlines);
 const addressSide=addressMatch.frontageSide;
 const sideConsistent=addressSide===side.side;
 return Object.freeze({
  matchStatus:'building-footprint-correlated',
  buildingId:p.BLDG_ID??null,buildingName:p.BLDG_NAME??null,buildingAddress:p.BLDG_ADDR??null,
  buildingUse:p.BLDG_USE??null,stories:p.NUM_STORY??null,yearBuilt:p.YEAR_BUILT??null,
  taxlotId,taxlotMatched:Boolean(taxlot),taxlotFeatureId:taxlotProps?.OBJECTID??null,
  parcelMatchCount,addressFallbackUsed:parcelMatchCount===0,
  buildingCentroid:[Number(centroid.lon.toFixed(7)),Number(centroid.lat.toFixed(7))],
  buildingSideOfMlk:side.side,addressPointSideOfMlk:addressSide,sideConsistent,
  centerlineDistanceMeters:Number(side.distance.toFixed(2)),
  buildingSelectionBasis,
  frontageCandidate:edge.supported&&sideConsistent,
  frontageEvidence:edge.supported?'building-footprint-edge-parallel-to-mlk-centerline':'no-parallel-mlk-edge-detected',
  parallelEdgeDistanceMeters:edge.edgeDistanceMeters,edgeAlignment:edge.alignment,
  cornerPlacement:'footprint-and-side established; entrance orientation and corner quadrant still require imagery or field confirmation'
 });
}
async function fetchLayer(url,fetchImpl){
 const features=[];let offset=0;
 for(let page=0;page<30;page++){
  const query=new URL(url+'/query');
  const params={where:'1=1',outFields:'*',returnGeometry:'true',outSR:'4326',f:'geojson',resultOffset:String(offset),resultRecordCount:'500',orderByFields:'OBJECTID',geometry:'-122.666,45.52,-122.655,45.585',geometryType:'esriGeometryEnvelope',inSR:'4326',spatialRel:'esriSpatialRelIntersects'};
  for(const [key,value] of Object.entries(params))query.searchParams.set(key,value);
  const response=await fetchImpl(query);
  if(!response.ok)throw new Error('Portland GIS property request failed: '+response.status+' '+url);
  const data=await response.json();
  if(data.error)throw new Error('Portland GIS property query error: '+JSON.stringify(data.error));
  const pageFeatures=data.features??[];features.push(...pageFeatures);
  if(!data.exceededTransferLimit&&pageFeatures.length<500)break;
  if(!pageFeatures.length)break;
  offset+=pageFeatures.length;
 }
 return features;
}
export async function fetchMlkPropertyGeometry(fetchImpl=globalThis.fetch){
 if(typeof fetchImpl!=='function')throw new Error('A fetch implementation is required to retrieve Portland GIS property geometry.');
 const [buildingFootprints,taxlots]=await Promise.all([
  fetchLayer(mlkPropertyGeometrySources.buildingFootprints,fetchImpl),
  fetchLayer(mlkPropertyGeometrySources.taxlots,fetchImpl)
 ]);
 return Object.freeze({
  retrievedAt:new Date().toISOString(),sources:mlkPropertyGeometrySources,
  buildingFootprints:Object.freeze(buildingFootprints),taxlots:Object.freeze(taxlots)
 });
}
