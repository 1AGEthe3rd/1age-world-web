// DDOT official street centerlines; additive offline import, not a live World scene.
// Catalog: https://catalog.data.gov/dataset/roadway-centerlines
export const endpoint='https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_APPS/DDOT_TOPS/MapServer/5/query';
export const fields=Object.freeze(['OBJECTID','ROUTEID','ROUTENAME','ROADTYPE','SUBBLOCKKEY','TOTALTRAVELLANES','SUMMARYDIRECTION','FHWAFUNCTIONALCLASS','SPEEDLIMITS_IB','SPEEDLIMITS_OB','FROMSTREET','TOSTREET','WARD_ID']);
export function queryUrl(params){
 return endpoint+'?'+Object.entries(params).map(([k,v])=>encodeURIComponent(k)+'='+encodeURIComponent(String(v))).join('&');
}
export function normalizeStreetName(name){
 return String(name??'').normalize('NFKC').trim().toUpperCase().replace(/[.,]/g,'').replace(/\s+/g,' ')
 .replace(/\bNORTHWEST$/,'NW').replace(/\bNORTHEAST$/,'NE').replace(/\bSOUTHEAST$/,'SE').replace(/\bSOUTHWEST$/,'SW')
 .replace(/\bSTREET(?= (?:NW|NE|SW|SE)$|$)/,'ST').replace(/\bAVENUE(?= (?:NW|NE|SW|SE)$|$)/,'AVE')
 .replace(/\bROAD(?= (?:NW|NE|SW|SE)$|$)/,'RD');
}
function validCoord(p){return Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;}
export function validateFeature(feature){
 const id=feature?.properties?.OBJECTID,geometry=feature?.geometry;
 const paths=geometry?.type==='LineString'?[geometry.coordinates]:geometry?.type==='MultiLineString'?geometry.coordinates:null;
 if(!Number.isSafeInteger(id)||!Array.isArray(paths)||!paths.length||!paths.every(path=>Array.isArray(path)&&path.length>=2&&path.every(validCoord)))throw Error('Invalid DDOT feature '+id);
 return {type:'Feature',id,properties:{...feature.properties,searchName:normalizeStreetName(feature.properties.ROUTENAME)},geometry};
}
async function read(fetcher,url){
 const response=await fetcher(url);
 if(!response.ok)throw Error('DDOT HTTP '+response.status);
 const data=await response.json();
 if(data.error)throw Error('DDOT query error: '+data.error.message);
 return data;
}
// Explicit ID snapshot, bounded sequential batches. Never silently accept omissions.
// Inject fetcher for offline tests. No browser polling or schedule dependency.
export async function fetchRoadIndex(fetcher=fetch,{batchSize=100}={}){
 if(!Number.isInteger(batchSize)||batchSize<1||batchSize>100)throw RangeError('batchSize must be 1–100');
 const list=await read(fetcher,queryUrl({where:'1=1',returnIdsOnly:true,f:'json'}));
 if(!Array.isArray(list.objectIds)||!list.objectIds.length||!list.objectIds.every(Number.isSafeInteger))throw Error('Missing DDOT object IDs');
 const ids=[...new Set(list.objectIds)].sort((a,b)=>a-b),features=[];
 for(let offset=0;offset<ids.length;offset+=batchSize){
  const batch=ids.slice(offset,offset+batchSize);
  const result=await read(fetcher,queryUrl({objectIds:batch.join(','),outFields:fields.join(','),returnGeometry:true,outSR:4326,returnZ:false,returnM:false,f:'geojson'}));
  if(result.exceededTransferLimit||!Array.isArray(result.features))throw Error('Incomplete DDOT batch');
  const normalized=result.features.map(validateFeature),received=new Set(normalized.map(f=>f.id));
  if(normalized.length!==batch.length||received.size!==batch.length||batch.some(id=>!received.has(id)))throw Error('DDOT snapshot changed or batch incomplete');
  features.push(...normalized);
 }
 return {type:'FeatureCollection',source:endpoint,attribution:'DC District Department of Transportation',features:features.sort((a,b)=>a.id-b.id)};
}
