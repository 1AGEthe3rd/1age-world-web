import {unavailableBoard} from '../../world/gameplay/oregon-traffic.mjs';
import {origin} from './residential-geography.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
import {highwayExtent} from '../roads/portland/highway-review.mjs';
import {fetchNativeCollection} from '../roads/portland/native-arcgis.mjs';
const base='https://gis.odot.state.or.us/arcgis1006/rest/services/transgis/catalog/MapServer';
export const signSources=Object.freeze({
 exits:{url:'https://gis.odot.state.or.us/arcgis1006/rest/services/trip_check/Trip_Check_Terrain/MapServer/90/query',fields:['OBJECTID','HWYNUMB','EXIT_NMBR','EXIT_DESC','MP','LRS_KEY','RDWY_ID','GIS_PRC_DT'],where:'1=1'},
 signs:{url:base+'/116/query',fields:['OBJECTID','HWYNAME','HWYNUMB','RDWY_ID','MP','SHARED_KEY','TYPE','STDSIGN_ID','LEGEND','SUPP_CNT','SUPP_DESC','LRS_KEY','GIS_PRC_DT'],where:"LEGEND IS NOT NULL"},
 gantries:{url:base+'/312/query',fields:['OBJECTID','BRIDGE_ID','BRIDGE_NAM','CARRIES','CROSSES','LENGTH_FT','WIDTH_FT','DESIGN','ROAD_IDENT'],where:'1=1'},
 boards:{url:base+'/119/query',fields:['OBJECTID','ITEM_NM','ITEM_CD','CLASS_CD','ITEM_ROUTE','ITEM_MILE_POINT_NR','ITEM_OWNER','GIS_PRC_DT'],where:"CLASS_CD IN ('VMS_GP','VMS_TT')"}
});
const o=lonLatToUtm10N(...origin);
function local(p){const q=lonLatToUtm10N(...p);return [q.x-o.x,-(q.y-o.y)];}
const str=v=>typeof v==='string'&&v.trim()?v.trim():null;
export function normalizeSignInventory(kind,collection,{unresolved=[]}={}){
 if(!signSources[kind]||collection?.metadata?.complete!==true||!Array.isArray(collection.features)||!collection.features.length)throw Error('Incomplete sign source '+kind);
 const ids=new Set();
 return collection.features.flatMap(f=>{
  const p=f.properties??{},c=f.geometry?.coordinates,id=p.OBJECTID;
  if(!Number.isInteger(id)||ids.has(id)||f.geometry.type!=='Point'||!Array.isArray(c)||c.length!==2||!c.every(Number.isFinite))throw Error('Invalid sign inventory point');
  ids.add(id);
  // The server's spatial filter may return records outside the requested extent.
  // Keep a source-ID diagnostic; never move the point or silently count it as local.
  if(c[0]<highwayExtent.xmin||c[0]>highwayExtent.xmax||c[1]<highwayExtent.ymin||c[1]>highwayExtent.ymax){unresolved.push({id,kind,reason:'outside-review-extent',coordinates:c});return [];}
  const common={id,point:local(c),coordinates:c,placement:'source-point-only',processDate:str(p.GIS_PRC_DT)};
  if(kind==='exits')return {...common,number:str(p.EXIT_NMBR),destination:str(p.EXIT_DESC),highwayNumber:str(p.HWYNUMB),roadway:p.RDWY_ID??null,milepoint:p.MP??null,lrsKey:str(p.LRS_KEY)};
  if(kind==='signs')return {...common,legend:str(p.LEGEND),highwayName:str(p.HWYNAME),highwayNumber:str(p.HWYNUMB),roadway:str(p.RDWY_ID),standardId:str(p.STDSIGN_ID),type:str(p.TYPE),supportCount:p.SUPP_CNT??null,supportDescription:str(p.SUPP_DESC),lrsKey:str(p.LRS_KEY),milepoint:p.MP??null};
  if(kind==='gantries')return {...common,bridgeId:str(p.BRIDGE_ID),name:str(p.BRIDGE_NAM),carries:str(p.CARRIES),crosses:str(p.CROSSES),lengthFeet:p.LENGTH_FT??null,widthFeet:p.WIDTH_FT??null,design:str(p.DESIGN)};
  if(!['VMS_GP','VMS_TT'].includes(p.CLASS_CD))throw Error('Unexpected message sign class');
  return {...common,assetId:str(p.ITEM_CD),name:str(p.ITEM_NM),route:str(p.ITEM_ROUTE),class:p.CLASS_CD,milepoint:p.ITEM_MILE_POINT_NR??null,liveStatus:'not-connected'};
 });
}
export function exitReviewLines(record){
 if(!record?.number||!record.destination)return ['EXIT DATA INCOMPLETE'];
 // Exit inventory descriptions are not necessarily literal face legends.
 return ['EXIT '+record.number,...record.destination.match(/.{1,48}(?:\s|$)|\S{1,48}/g).map(s=>s.trim()).filter(Boolean).slice(0,4)];
}
export function boardReviewLines(){return [...unavailableBoard];}
export async function buildSignReview(options={}){
 const layers={},unresolved=[],sourceCounts={};for(const [kind,s] of Object.entries(signSources)){
  const c=await fetchNativeCollection({url:s.url,where:s.where,fields:s.fields,envelope:highwayExtent,kind:'point',maxCount:30000,pageSize:500,...options});
  sourceCounts[kind]=c.features.length;layers[kind]=normalizeSignInventory(kind,c,{unresolved});if(!layers[kind].length)throw Error('No in-extent sign records: '+kind);
 }
 return {type:'HQ1HighwaySignReview',version:1,reviewOnly:true,drivable:false,liveConnected:false,projection:'EPSG:32610',origin:[...origin],extent:{...highwayExtent},retrievedAt:new Date().toISOString(),sources:Object.fromEntries(Object.entries(signSources).map(([k,s])=>[k,s.url])),layers,sourceCounts,unresolved,summary:{...Object.fromEntries(Object.entries(layers).map(([k,v])=>[k,v.length])),outsideExtent:unresolved.length},limitations:['Exit point is not a sign face location; inventory legend may differ from present field condition','No inferred face direction, exact lane arrows, mounting dimensions, overhead clearance or sign-to-gantry association','No live board messages or actual lane guidance until independently verified']};
}
