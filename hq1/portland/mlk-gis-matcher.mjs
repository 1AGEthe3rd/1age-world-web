import {classifyMlkIntersectionCorner} from './mlk-intersections.mjs';
// GIS-backed frontage and intersection-side matching for NE Martin Luther King Jr Blvd.
// Uses official City address points and MLK street centerlines. Never infers a parcel or doorway.
const ADDRESS_QUERY='1=1';
const CENTERLINE_QUERY='1=1';
const ADDRESS_ENVELOPE='-122.666,45.52,-122.655,45.585';
export const mlkGisSources=Object.freeze({
 addressPoints:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/47',
 centerlines:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/1412',
 addressLayer:'47',
 centerlineLayer:'1412',
 coordinateSystem:'EPSG:4326',
 addressEnvelope:ADDRESS_ENVELOPE
});
function props(feature){return feature?.properties??feature?.attributes??{};}
function clean(value){return String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function parseRequestedAddress(value){
 const text=String(value??'').trim();
 const number=text.match(/^\s*(\d{1,6})\b/);
 const unit=text.match(/(?:#|\bUNIT\s*)([A-Z0-9-]+)\b/i);
 const prefix=text.match(/\b(NE|NW|SE|SW|N|S|E|W)\b/i)?.[1]??'';
 const streetPart=text.replace(/^\s*\d{1,6}\s*/,'').replace(/(?:\b(?:UNIT|APT|SUITE|STE)\s*|#)\s*[A-Z0-9-]+\b/ig,'').replace(/\b(?:PORTLAND|OREGON|OR)\b.*$/i,'').replace(/\b\d{5}(?:-\d{4})?\b/g,'').trim();
 const tokens=streetPart.split(/\s+/).filter(Boolean);
 const prefixIndex=tokens.findIndex(token=>clean(token)===clean(prefix));
 const afterPrefix=prefixIndex>=0?tokens.slice(prefixIndex+1):tokens;
 const typeToken=afterPrefix.length?afterPrefix[afterPrefix.length-1]:'';
 const streetName=afterPrefix.length>1?afterPrefix.slice(0,-1).join(' '):afterPrefix.join(' ');
 const streetTypeMap={BLVD:'BLVD',BOULEVARD:'BLVD',ST:'ST',STREET:'ST',AVE:'AVE',AVENUE:'AVE',DR:'DR',DRIVE:'DR',RD:'RD',ROAD:'RD',CT:'CT',COURT:'CT',PL:'PL',PLACE:'PL',WAY:'WAY',TER:'TER',TERRACE:'TER',LN:'LN',LANE:'LN'};
 const streetType=streetTypeMap[clean(typeToken)]??clean(typeToken);
 const normalizedName=clean(streetName);
 const isMlk=normalizedName.includes('MARTINLUTHERKING')||normalizedName==='MLK';
 return {number:number?.[1]??null,unit:unit?.[1]??null,prefix:clean(prefix),streetName:normalizedName,streetType,isMlk};
}
function streetNameMatches(actualValue,parsed){
 const actual=clean(actualValue),requested=parsed.streetName;
 const stripJr=value=>value.replace(/JR$/,'');
 if(actual.includes(requested)||stripJr(actual).includes(stripJr(requested)))return true;
 return parsed.isMlk&&(actual.includes('MARTINLUTHERKING')||actual==='MLK');
}
function exactAddressFeatureMatch(requested,feature,{allowParentAddress=false}={}){
 const p=props(feature), parsed=parseRequestedAddress(requested);
 if(!parsed.number||!parsed.streetName||!parsed.prefix)return false;
 const number=String(p.ADD_NUM_CH??p.ADD_NUM??'').replace(/\.0$/,'');
 const prefix=clean(p.STR_PREDIR??p.PREFIX);
 const street=clean(p.STR_NAME??p.STREETNAME??p.STR_NM_FUL??p.ADD_FULL);
 const type=clean(p.STR_TYPE_C??p.FTYPE??'');
 if(number!==parsed.number||prefix!==parsed.prefix||!streetNameMatches(street,parsed))return false;
 if(parsed.streetType&&type&&type!==parsed.streetType)return false;
 const unit=String(p.UNIT_VALUE??'').trim();
 if(parsed.unit)return clean(unit)===clean(parsed.unit)||(allowParentAddress&&!unit);
 return !unit;
}
function pointGeometry(feature){
 const g=feature?.geometry;
 if(g?.type==='Point'&&Array.isArray(g.coordinates))return {lon:Number(g.coordinates[0]),lat:Number(g.coordinates[1])};
 if(Number.isFinite(g?.x)&&Number.isFinite(g?.y))return {lon:Number(g.x),lat:Number(g.y)};
 return null;
}
function isMlkCenterline(feature){
 const p=props(feature),prefix=clean(p.PREFIX??p.STR_PREDIR);
 const name=clean(p.STREETNAME??p.FULL_NAME??p.NAME);
 const type=clean(p.FTYPE??p.TYPE_NAME);
 return (!prefix||prefix==='NE')&&(name.includes('MARTINLUTHERKING')||name==='MLK')&&(!type||type==='BLVD'||type==='BOULEVARD');
}
function linesFromGeometry(geometry){
 if(!geometry)return [];
 if(geometry.type==='LineString')return [geometry.coordinates];
 if(geometry.type==='MultiLineString')return geometry.coordinates;
 if(Array.isArray(geometry.paths))return geometry.paths;
 return [];
}
function rangeContains(number,low,high){
 const n=Number(number),a=Number(String(low??'').trim()),b=Number(String(high??'').trim());
 if(!Number.isFinite(n)||!Number.isFinite(a)||!Number.isFinite(b)||a===0&&b===0)return false;
 return n>=Math.min(a,b)&&n<=Math.max(a,b);
}
function segmentAddressRangeMatches(number,properties){
 const left=rangeContains(number,properties.LEFTADD1,properties.LEFTADD2);
 const right=rangeContains(number,properties.RGTADD1,properties.RGTADD2);
 if(!properties.LEFTADD1&&!properties.LEFTADD2&&!properties.RGTADD1&&!properties.RGTADD2)return true;
 return left||right;
}
function nearestMlkCenterlineSide(point,centerlines,addressNumber,{maxDistanceMeters=60,checkAddressRange=false}={}){
 const latRad=point.lat*Math.PI/180,cos=Math.cos(latRad);
 let best=null;
 for(const feature of centerlines??[]){
  const attributes=props(feature);
  if(!isMlkCenterline(feature))continue;
  if(checkAddressRange&&!segmentAddressRangeMatches(addressNumber,attributes))continue;
  const id=attributes.OBJECTID??attributes.LOCALID??null;
  for(const line of linesFromGeometry(feature.geometry)){
   for(let i=1;i<line.length;i++){
    const a={x:(Number(line[i-1][0])-point.lon)*111320*cos,y:(Number(line[i-1][1])-point.lat)*110540};
    const b={x:(Number(line[i][0])-point.lon)*111320*cos,y:(Number(line[i][1])-point.lat)*110540};
    const vx=b.x-a.x,vy=b.y-a.y,len2=vx*vx+vy*vy;
    if(!len2)continue;
    const t=Math.max(0,Math.min(1,-(a.x*vx+a.y*vy)/len2));
    const nearest={x:a.x+t*vx,y:a.y+t*vy};
    const dx=-nearest.x,dy=-nearest.y,distance=Math.hypot(dx,dy);
    const length=Math.sqrt(len2),northbound=vy>=0?{x:vx/length,y:vy/length}:{x:-vx/length,y:-vy/length};
    if(Math.abs(northbound.y)<0.5)continue;
    const eastward=northbound.y*dx+(-northbound.x)*dy;
    if(!best||distance<best.distance)best={distance,side:eastward>=0?'east':'west',centerlineId:id};
   }
  }
 }
 if(!best||best.distance>maxDistanceMeters)return {frontageSide:'unknown',distanceMeters:best?.distance??null,centerlineId:best?.centerlineId??null};
 return {frontageSide:best.side,distanceMeters:Number(best.distance.toFixed(2)),centerlineId:best.centerlineId};
}
export function matchMlkAddressToGis(record,{addressPoints=[],centerlines=[]}={}){
 const requested=record?.address??record?.addressHint??'';
 const parsed=parseRequestedAddress(requested);
 let candidates=addressPoints.filter(feature=>exactAddressFeatureMatch(requested,feature));
 let unitResolution=parsed.unit?'exact-suite-required':'not-applicable';
 if(!candidates.length&&parsed.unit){
  const parentCandidates=addressPoints.filter(feature=>exactAddressFeatureMatch(requested,feature,{allowParentAddress:true}));
  if(parentCandidates.length===1){
   candidates=parentCandidates;
   unitResolution='parent-address-only-suite-unverified';
  }
 }
 if(candidates.length!==1)return Object.freeze({
  matchStatus:candidates.length?'ambiguous-address-point':'address-point-not-found',
  frontageSide:'unknown',frontageConfidence:'unresolved',cornerPlacement:'unverified',
  matchedAddressPointCount:candidates.length,unitResolution
 });
 const feature=candidates[0],point=pointGeometry(feature);
 if(!point||!Number.isFinite(point.lon)||!Number.isFinite(point.lat))return Object.freeze({
  matchStatus:'address-point-has-no-wgs84-geometry',frontageSide:'unknown',
  frontageConfidence:'unresolved',cornerPlacement:'unverified',matchedAddressPointCount:1
 });
 const side=nearestMlkCenterlineSide(point,centerlines,parsed.number,{
  maxDistanceMeters:parsed.isMlk?60:45,
  checkAddressRange:parsed.isMlk
 });
 const p=props(feature);
 if(side.frontageSide==='unknown')return Object.freeze({
  matchStatus:'centerline-not-found-near-address-point',frontageSide:'unknown',
  frontageConfidence:'unresolved',cornerPlacement:'unverified',
  addressPointId:p.OBJECTID??p.ADDRESS_ID??null,taxlotId:p.TLID??null,
  coordinates:[point.lon,point.lat],centerlineDistanceMeters:side.distanceMeters
 });
 return Object.freeze({
  matchStatus:parsed.isMlk?'gis-mlk-address-and-centerline-verified':'gis-address-point-near-mlk-centerline',
  frontageSide:side.frontageSide,
  frontageFacing:side.frontageSide==='east'?'west':'east',
  frontageBasis:'city-address-point-relative-to-city-mlk-centerline',
  frontageConfidence:parsed.isMlk?'gis-verified-mlk-address-point':'gis-verified-side-of-mlk-only',
  frontageRelation:parsed.isMlk?'addressed-on-mlk':'nearby-intersection-or-side-street-address; MLK frontage not proven',
  unitResolution,
  cornerPlacement:'requires-taxlot-building-footprint-and-entrance-verification',
  addressPointId:p.OBJECTID??p.ADDRESS_ID??null,
  taxlotId:p.TLID??null,
  coordinates:[point.lon,point.lat],
  centerlineId:side.centerlineId,
  centerlineDistanceMeters:side.distanceMeters,
  ...classifyMlkIntersectionCorner(point,centerlines,parsed,{maxDistanceMeters:50})
 });
}
async function fetchLayer(url,where,fetchImpl,{geometry=null}={}){
 const features=[];let offset=0;
 for(let page=0;page<30;page++){
  const query=new URL(url+'/query');
  const params={where,outFields:'*',returnGeometry:'true',outSR:'4326',f:'geojson',resultOffset:String(offset),resultRecordCount:'500',orderByFields:'OBJECTID'};
  if(geometry){
   params.geometry=geometry;
   params.geometryType='esriGeometryEnvelope';
   params.inSR='4326';
   params.spatialRel='esriSpatialRelIntersects';
  }
  for(const [key,value] of Object.entries(params))query.searchParams.set(key,value);
  const response=await fetchImpl(query);
  if(!response.ok)throw new Error('Portland GIS request failed: '+response.status+' '+url);
  const data=await response.json();
  if(data.error)throw new Error('Portland GIS query error: '+JSON.stringify(data.error));
  const pageFeatures=data.features??[];
  features.push(...pageFeatures);
  if(!data.exceededTransferLimit&&pageFeatures.length<500)break;
  if(!pageFeatures.length)break;
  offset+=pageFeatures.length;
 }
 return features;
}
export async function fetchMlkGisCollections(fetchImpl=globalThis.fetch){
 if(typeof fetchImpl!=='function')throw new Error('A fetch implementation is required to retrieve Portland GIS data.');
 const [addressPoints,centerlines]=await Promise.all([
  fetchLayer(mlkGisSources.addressPoints,ADDRESS_QUERY,fetchImpl,{geometry:ADDRESS_ENVELOPE}),
  fetchLayer(mlkGisSources.centerlines,CENTERLINE_QUERY,fetchImpl,{geometry:ADDRESS_ENVELOPE})
 ]);
 return Object.freeze({
  retrievedAt:new Date().toISOString(),
  sources:mlkGisSources,
  addressPoints:Object.freeze(addressPoints),
  centerlines:Object.freeze(centerlines)
 });
}
