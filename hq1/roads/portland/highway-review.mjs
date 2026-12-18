import {fetchNativeCollection} from './native-arcgis.mjs';
import {origin} from '../../portland/residential-geography.mjs';
import {lonLatToUtm10N} from './coordinate-transform.mjs';
import {fetchArcGisFeatureCollection,validateFeatureCollection} from './arcgis-extractor.mjs';
import {buildPortlandRoadGraph} from './road-graph.mjs';
import {PORTLAND_GIS_SOURCES} from './source-registry.mjs';
// Author-selected study extent, not a jurisdiction or completed city boundary.
export const highwayExtent=Object.freeze({xmin:-122.82,ymin:45.45,xmax:-122.48,ymax:45.69});
const odot='https://gis.odot.state.or.us/arcgis1006/rest/services/transgis/catalog/MapServer';
const cityFields=['OBJECTID','LOCALID','PREFIX','STREETNAME','FULL_NAME','FTYPE','TYPE','DIRECTION','CFCC','STRUC_TYPE','PDX_F_NODE','PDX_T_NODE','F_ZLEV','T_ZLEV','UPD_DATE','Shape_Length'];
const lrsFields=['OBJECTID','HWYNAME','HWYNUMB','ST_HWY_SFX','RDWY_ID','MLGE_TYP','OVLP_CD','BEGMP','ENDMP','LRM_KEY','LRS_KEY','EFFECTV_DT','GIS_PRC_DT'];
export const highwaySources=Object.freeze({
 regional:{url:'https://portlandmaps.com/arcgis/rest/services/Public/CGIS_Layers/MapServer/9/query',where:'TYPE IN (1110,1120,1121,1122,1123,1200,1221,1222,1223)',fields:cityFields},
 approaches:{url:PORTLAND_GIS_SOURCES.centerlines.queryUrl,where:"STREETNAME LIKE '%AIRPORT%' OR STREETNAME LIKE '%COLUMBIA%' OR STREETNAME LIKE '%MARINE%' OR STREETNAME LIKE '%MARTIN%' OR STREETNAME LIKE '%MLK%'",fields:cityFields},
 laneCounts:{url:odot+'/126/query',where:'1=1',fields:[...lrsFields,'NO_LANES']},
 laneWidths:{url:odot+'/128/query',where:'1=1',fields:[...lrsFields,...Array.from({length:7},(_,i)=>'FT_LN_'+(i+1))]}
});
const o=lonLatToUtm10N(...origin);
function project(p){if(!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite)||p[0]<highwayExtent.xmin-.15||p[0]>highwayExtent.xmax+.15||p[1]<highwayExtent.ymin-.15||p[1]>highwayExtent.ymax+.15)throw Error('Invalid regional coordinate');const v=lonLatToUtm10N(p[0],p[1]);return [v.x-o.x,-(v.y-o.y)];}
function paths(g){const list=g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:null;if(!Array.isArray(list)||!list.length||list.some(p=>!Array.isArray(p)||p.length<2))throw Error('Invalid line geometry');return list.map(p=>p.map(project));}
function numeric(v){return v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;}
export function routeLabels(p){
 const name=[p.STREETNAME,p.FULL_NAME].filter(Boolean).join(' ').toUpperCase(),out=[];
 for(const n of [5,84,205,405])if(new RegExp('(?:^|[^A-Z0-9])(?:I[ -]*|INTERSTATE[ -]+)0*'+n+'(?![0-9])').test(name))out.push('I-'+n);
 if(/(?:^|[^A-Z0-9])(?:US[ -]*|U S[ -]*|US HIGHWAY[ -]+)0*26(?![0-9])/.test(name))out.push('US-26');
 return out;
}
export async function extractHighwayLayer(key,{fetchImpl=globalThis.fetch}={}){
 const s=highwaySources[key];if(!s)throw Error('Unknown highway source');
 if(key==='laneCounts'||key==='laneWidths')return fetchNativeCollection({url:s.url,where:s.where,fields:s.fields,envelope:highwayExtent,kind:'line',fetchImpl,maxCount:25000});
 const q=new URL(s.url);for(const [k,v] of Object.entries({f:'json',where:s.where,geometry:JSON.stringify(highwayExtent),geometryType:'esriGeometryEnvelope',inSR:'4326',spatialRel:'esriSpatialRelIntersects',returnCountOnly:'true'}))q.searchParams.set(k,v);
 const response=await fetchImpl(q.toString());if(!response.ok)throw Error(key+' count HTTP '+response.status);const d=await response.json();
 if(d.error||!Number.isInteger(d.count)||d.count<1||d.count>25000)throw Error(key+' invalid source count');
 const collection=await fetchArcGisFeatureCollection({queryUrl:s.url,sourceId:key,envelope:highwayExtent,where:s.where,fields:s.fields,fetchImpl,pageSize:500,maxPages:52});
 validateFeatureCollection(collection);if(collection.features.length!==d.count)throw Error(key+' count mismatch');
 return collection;
}
function normalizeRoad(f){
 const p=f.properties??{},type=numeric(p.TYPE);
 return {id:String(p.OBJECTID??f.id),name:p.FULL_NAME??p.STREETNAME??null,routeLabels:routeLabels(p),class:[1110,1120].includes(type)?'freeway':[1121,1122,1123].includes(type)?'freeway-ramp':type===1200?'local-highway':'other-source-road',type,rawDirection:p.DIRECTION??null,structureType:p.STRUC_TYPE??null,fromLevel:numeric(p.F_ZLEV),toLevel:numeric(p.T_ZLEV),fromNode:p.PDX_F_NODE??null,toNode:p.PDX_T_NODE??null,paths:paths(f.geometry)};
}
function lrsRecord(f,kind){
 const p=f.properties??{},begin=numeric(p.BEGMP),end=numeric(p.ENDMP);
 return {id:String(p.OBJECTID??f.id),highwayName:p.HWYNAME??null,highwayNumber:p.HWYNUMB??null,roadway:p.RDWY_ID??null,lrsKey:typeof p.LRS_KEY==='string'&&p.LRS_KEY.trim()?p.LRS_KEY:null,lrmKey:p.LRM_KEY??null,begin,end,effectiveDate:p.EFFECTV_DT??null,processDate:p.GIS_PRC_DT??null,paths:paths(f.geometry),...(kind==='laneCounts'?{lanes:Number.isInteger(p.NO_LANES)&&p.NO_LANES>=1&&p.NO_LANES<=7?p.NO_LANES:null}:{widthFeet:Array.from({length:7},(_,i)=>{const n=p['FT_LN_'+(i+1)];return Number.isInteger(n)&&n>=8&&n<=20?n:null;})})};
}
// Exact LRS key and milepoint overlap only, no nearest-road substitution.
// Width segments must cover entire count interval uniquely before a complete profile is reported.
export function laneEvidence(counts,widths){
 const byKey=new Map();for(const w of widths)if(w.lrsKey){if(!byKey.has(w.lrsKey))byKey.set(w.lrsKey,[]);byKey.get(w.lrsKey).push(w);}
 return counts.map(c=>{
  const base={countId:c.id,lrsKey:c.lrsKey,lanes:c.lanes,widthFeet:null,widthSourceId:null,status:'unresolved'};
  if(!c.lrsKey||!c.lanes||!Number.isFinite(c.begin)||!Number.isFinite(c.end)||c.end<=c.begin)return base;
  const matches=(byKey.get(c.lrsKey)??[]).filter(w=>w.highwayNumber===c.highwayNumber&&w.roadway===c.roadway&&w.lrmKey===c.lrmKey&&Number.isFinite(w.begin)&&Number.isFinite(w.end)&&Math.min(w.end,c.end)>Math.max(w.begin,c.begin));
  if(matches.length!==1)return {...base,reason:'missing-or-multiple-overlapping-width-records'};
  const w=matches[0];if(w.begin>c.begin||w.end<c.end||w.widthFeet.slice(0,c.lanes).some(n=>n===null))return {...base,reason:'incomplete-width-coverage'};
  return {...base,widthFeet:w.widthFeet.slice(0,c.lanes),widthSourceId:w.id,status:'source-lrs-profile-review'};
 });
}
export function buildHighwayReview(collections){
 for(const key of Object.keys(highwaySources)){validateFeatureCollection(collections[key]);if(!collections[key].features.length)throw Error('Missing '+key);}
 const regional=collections.regional.features.map(normalizeRoad),approaches=collections.approaches.features.map(normalizeRoad);
 const eligible=collections.regional.features.filter(f=>{const p=f.properties??{};return f.geometry.type==='LineString'&&numeric(p.F_ZLEV)!==null&&numeric(p.T_ZLEV)!==null&&numeric(p.PDX_F_NODE)>0&&numeric(p.PDX_T_NODE)>0&&[1,2,3].includes(numeric(p.DIRECTION))&&String(p.FTYPE??'').toUpperCase()!=='RR';});
 const graph=buildPortlandRoadGraph({...collections.regional,features:eligible});
 const conflicts=new Set(graph.coordinateConflicts.map(c=>c.nodeKey));
 const junctionCandidates=graph.nodes.filter(n=>n.degree>1&&!conflicts.has(n.key)).map(n=>({key:n.key,level:n.elevationLevel,point:project(n.coordinate),sourceIds:n.incidentEdgeIds,status:'source-node-review-not-legal-turn'}));
 const laneCounts=collections.laneCounts.features.map(f=>lrsRecord(f,'laneCounts')),laneWidths=collections.laneWidths.features.map(f=>lrsRecord(f,'laneWidths'));
 const profiles=laneEvidence(laneCounts,laneWidths);
 const routeCounts=Object.fromEntries(['I-5','I-84','I-205','I-405','US-26'].map(id=>[id,regional.filter(r=>r.routeLabels.includes(id)).length]));
 return {type:'HQ1RegionalHighwayReview',version:1,reviewOnly:true,drivable:false,projection:'EPSG:32610',origin:[...origin],extent:{...highwayExtent},retrievedAt:new Date().toISOString(),sources:Object.fromEntries(Object.entries(highwaySources).map(([k,v])=>[k,v.url])),regional,approaches,laneCounts,laneWidths,profiles,junctionCandidates,graphSummary:graph.summary,summary:{regionalRoads:regional.length,freewaySegments:regional.filter(r=>r.class==='freeway').length,rampSegments:regional.filter(r=>r.class==='freeway-ramp').length,approachReferences:approaches.length,routeCounts,graphEdges:graph.edges.length,junctionCandidates:junctionCandidates.length,gradeTransitions:graph.summary.gradeTransitionEdgeCount,laneCountRecords:laneCounts.length,laneWidthRecords:laneWidths.length,completeLrsProfiles:profiles.filter(p=>p.status==='source-lrs-profile-review').length},limitations:['Source centerlines only, no pavement widths assigned to regional geometry','ODOT profiles are separate linear-reference evidence; no cross-source geometry or route-number mapping inferred','Known node/level coincidences are review candidates, not legal turns or surveyed deck heights','Study envelope selects intersecting features, not a continuous drivable network; Washington lane data not yet joined']};
}
export async function fetchHighwayReview(options={}){const layers={};for(const k of Object.keys(highwaySources))layers[k]=await extractHighwayLayer(k,options);return buildHighwayReview(layers);}
