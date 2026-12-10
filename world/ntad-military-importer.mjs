// Safe, point-only importer for the public USDOT BTS / DoD NTAD installation layer.
// Requests only records explicitly marked "No" for the CUI indicator. Never downloads
// facility polygons, descriptive notes, operational status, or security details.
export const NTAD_MILITARY_SOURCE=Object.freeze({
 name:'USDOT BTS National Transportation Atlas Database · Military Bases',
 layerUrl:'https://services.arcgis.com/xOi1kZaI0eWDREZv/ArcGIS/rest/services/NTAD_Military_Bases/FeatureServer/0',
 datasetDate:'2025-11-11',sourcePeriod:'FY2024',
 attribution:'U.S. Department of Transportation, Bureau of Transportation Statistics; source data provided by DoD components and compiled by DISDI',
 documentation:'https://www.bts.gov/geospatial/national-transportation-atlas-database'
});
const FIELD_LIST=['OBJECTID','countryName','featureName','siteName','isCui','isJointBase','siteReportingComponent','mirtaLocationsIdpk'];
const COMPONENTS=Object.freeze({
 AFACT:{service:'air-force',label:'Air Force Active'},AFGUARD:{service:'air-force',label:'Air National Guard'},AFRES:{service:'air-force',label:'Air Force Reserve'},
 ARACT:{service:'army',label:'Army Active'},ARGUARD:{service:'army',label:'Army National Guard'},ARRES:{service:'army',label:'Army Reserve'},
 MCACT:{service:'marine-corps',label:'Marine Corps Active'},MCRES:{service:'marine-corps',label:'Marine Corps Reserve'},
 NAVACT:{service:'navy',label:'Navy Active'},NAVRES:{service:'navy',label:'Navy Reserve'},
 USACE:{service:'army',label:'U.S. Army Corps of Engineers'},WHS:{service:'defense-agency',label:'Washington Headquarters Services'}
});
function queryUrl(params){const q=Object.entries(params).map(([k,v])=>encodeURIComponent(k)+'='+encodeURIComponent(String(v))).join('&');return NTAD_MILITARY_SOURCE.layerUrl+'/query?'+q;}
async function readJson(fetcher,url){const r=await fetcher(url);if(!r||r.ok===false)throw new Error('NTAD military installation request failed');const d=await r.json();if(d?.error)throw new Error('NTAD military installation service returned an error');return d;}
function centroidOf(feature){const p=feature?.centroid||feature?.geometry;if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x < -180||p.x>180||p.y < -90||p.y>90)return null;return [p.x,p.y];}
function normalize(feature){
 const a=feature?.attributes||{};
 if(String(a.isCui||'').trim().toLowerCase()!=='no')return null;
 const name=String(a.siteName||a.featureName||'').trim(),country=String(a.countryName||'').trim(),code=String(a.siteReportingComponent||'').trim().toUpperCase(),mapped=COMPONENTS[code],point=centroidOf(feature),stableId=String(a.mirtaLocationsIdpk||a.OBJECTID||'').trim();
 if(!name||!country||!mapped||!point||!stableId)return null;
 return {id:'us-ntad:'+stableId,name,country,service:mapped.service,component:mapped.label,type:'installation',point,jointBase:String(a.isJointBase||'').trim().toLowerCase()==='yes',source:{publiclyReleased:true,name:NTAD_MILITARY_SOURCE.name,url:NTAD_MILITARY_SOURCE.layerUrl,date:NTAD_MILITARY_SOURCE.datasetDate}};
}
export async function fetchPublicNtadMilitaryInstallations({fetcher=fetch,batchSize=200,maxFeatures=1000}={}){
 if(!Number.isInteger(batchSize)||batchSize<1||batchSize>500)throw new RangeError('batchSize must be 1–500');
 if(!Number.isInteger(maxFeatures)||maxFeatures<1||maxFeatures>1000)throw new RangeError('maxFeatures must be 1–1000');
 const idsBody=await readJson(fetcher,queryUrl({where:"isCui = 'No'",returnIdsOnly:'true',returnGeometry:'false',f:'json'})),ids=idsBody.objectIds;
 if(!Array.isArray(ids))throw new Error('NTAD did not return an object ID list');
 if(ids.length>maxFeatures)throw new RangeError('NTAD public record count exceeds configured cap');
 if(new Set(ids).size!==ids.length)throw new Error('NTAD returned duplicate object IDs');
 const output=[],seen=new Set();
 for(let offset=0;offset<ids.length;offset+=batchSize){
  const batch=ids.slice(offset,offset+batchSize),body=await readJson(fetcher,queryUrl({objectIds:batch.join(','),outFields:FIELD_LIST.join(','),returnGeometry:'false',returnCentroid:'true',outSR:'4326',f:'json'}));
  if(!Array.isArray(body.features))throw new Error('NTAD returned an invalid feature batch');
  for(const feature of body.features){
   const a=feature?.attributes||{},id=Number(a.OBJECTID);
   if(!batch.includes(id))throw new Error('NTAD returned an unexpected object ID');
   if(String(a.isCui||'').trim().toLowerCase()!=='no')throw new Error('NTAD CUI filter did not hold; refusing this batch');
   const item=normalize(feature);if(!item||seen.has(item.id))continue;seen.add(item.id);output.push(item);
  }
  const received=body.features.map(f=>Number(f?.attributes?.OBJECTID));
  if(received.length!==batch.length||new Set(received).size!==batch.length||batch.some(id=>!received.includes(Number(id))))throw new Error('NTAD response batch was incomplete or duplicated');
 }
 return {type:'FeatureCollection',features:output.map(item=>{const {point,...properties}=item;return {type:'Feature',id:item.id,geometry:{type:'Point',coordinates:point},properties};}),metadata:{source:NTAD_MILITARY_SOURCE.name,attribution:NTAD_MILITARY_SOURCE.attribution,datasetDate:NTAD_MILITARY_SOURCE.datasetDate,sourcePeriod:NTAD_MILITARY_SOURCE.sourcePeriod,requestedCuiStatus:'No',geometry:'public centroids only; source polygons not downloaded',requestedCount:ids.length,acceptedCount:output.length,omittedCount:ids.length-output.length}};
}
