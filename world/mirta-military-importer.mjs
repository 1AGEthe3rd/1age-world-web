// Supplemental importer for the official DoD MIRTA public point layer.
// Supplemental public DoD point source; it supplements, never replaces, NTAD.
// Point-layer metadata cites the 2015 BSR, while the parent service description cites 2009;
// preserve this source-vintage conflict rather than asserting a single reconciled vintage.
// Query only explicitly public (ISCUI=no) point records and a minimal field allowlist.
export const MIRTA_MILITARY_SOURCE=Object.freeze({
 name:'DoD Military Installations, Ranges, and Training Areas (MIRTA) · DoD Sites - Point',
 layerUrl:'https://services7.arcgis.com/n1YM8pTrFmm7L4hs/arcgis/rest/services/mirta/FeatureServer/0',
 sourcePeriod:'Conflicting source metadata: point layer cites 2015 BSR; parent service description cites 2009 BSR',
 layerLastEdited:'2025-09-03',
 portalItemUpdated:'2026-05-21',
 attribution:'U.S. Department of Defense components; compiled by the Defense Installation Spatial Data Infrastructure program',
 documentation:'https://www.arcgis.com/home/item.html?id=fc0f38c5a19a46dbacd92f2fb823ef8c'
});
const FIELDS=['OBJECTID','COUNTRYNAME','FEATURENAME','ISCUI','ISJOINTBASE','MIRTALOCATIONSIDPK','SITEREPORTINGCOMPONENT'];
const COMPONENTS=Object.freeze({
 usaf:{service:'air-force',label:'Air Force Active'},afr:{service:'air-force',label:'Air Force Reserve'},
 airNationalGuard:{service:'air-force',label:'Air National Guard'},usa:{service:'army',label:'Army Active'},
 usar:{service:'army',label:'Army Reserve'},armyNationalGuard:{service:'army',label:'Army National Guard'},
 usn:{service:'navy',label:'Navy Active'},usmc:{service:'marine-corps',label:'Marine Corps Active'},
 usmcr:{service:'marine-corps',label:'Marine Corps Reserve'},whs:{service:'defense-agency',label:'Washington Headquarters Services'},
 federalOther:{service:'other',label:'Other Federal'}
});
function urlFor(params){return MIRTA_MILITARY_SOURCE.layerUrl+'/query?'+Object.entries(params).map(([k,v])=>encodeURIComponent(k)+'='+encodeURIComponent(String(v))).join('&');}
async function json(fetcher,url){const response=await fetcher(url);if(!response||response.ok===false)throw new Error('MIRTA request failed');const data=await response.json();if(data?.error)throw new Error('MIRTA service returned an error');return data;}
function normalize(feature){
 const a=feature?.attributes||{},geometry=feature?.geometry||{},code=String(a.SITEREPORTINGCOMPONENT||'').trim(),component=COMPONENTS[code];
 if(String(a.ISCUI||'').trim().toLowerCase()!=='no'||!component)return null;
 const name=String(a.FEATURENAME||'').trim(),country=String(a.COUNTRYNAME||'').trim(),key=String(a.MIRTALOCATIONSIDPK||a.OBJECTID||'').trim(),x=geometry.x,y=geometry.y;
 if(!name||!country||!key||!Number.isFinite(x)||!Number.isFinite(y)||x < -180||x>180||y < -90||y>90)return null;
 return {id:'us-mirta:'+key,name,country,service:component.service,component:component.label,type:'installation',point:[x,y],jointBase:String(a.ISJOINTBASE||'').trim().toLowerCase()==='yes',source:{publiclyReleased:true,name:MIRTA_MILITARY_SOURCE.name,url:MIRTA_MILITARY_SOURCE.layerUrl,date:MIRTA_MILITARY_SOURCE.layerLastEdited}};
}
export async function fetchPublicMirtaMilitaryInstallations({fetcher=fetch,batchSize=200,maxFeatures=1000}={}){
 if(!Number.isInteger(batchSize)||batchSize<1||batchSize>500)throw new RangeError('batchSize must be 1–500');
 if(!Number.isInteger(maxFeatures)||maxFeatures<1||maxFeatures>1000)throw new RangeError('maxFeatures must be 1–1000');
 const idResult=await json(fetcher,urlFor({where:"ISCUI = 'no'",returnIdsOnly:'true',returnGeometry:'false',f:'json'})),ids=idResult.objectIds;
 if(!Array.isArray(ids))throw new Error('MIRTA did not return an object ID list');
 if(ids.length>maxFeatures)throw new RangeError('MIRTA public record count exceeds configured cap');
 if(new Set(ids).size!==ids.length)throw new Error('MIRTA returned duplicate object IDs');
 const output=[],seen=new Set();
 for(let offset=0;offset<ids.length;offset+=batchSize){
  const batch=ids.slice(offset,offset+batchSize),result=await json(fetcher,urlFor({objectIds:batch.join(','),outFields:FIELDS.join(','),returnGeometry:'true',outSR:'4326',f:'json'}));
  if(!Array.isArray(result.features))throw new Error('MIRTA returned an invalid feature batch');
  const received=result.features.map(f=>Number(f?.attributes?.OBJECTID));
  if(received.length!==batch.length||new Set(received).size!==batch.length||batch.some(id=>!received.includes(Number(id))))throw new Error('MIRTA response batch was incomplete or duplicated');
  for(const feature of result.features){
   if(String(feature?.attributes?.ISCUI||'').trim().toLowerCase()!=='no')throw new Error('MIRTA CUI filter did not hold; refusing this batch');
   const item=normalize(feature);if(!item||seen.has(item.id))continue;seen.add(item.id);output.push(item);
  }
 }
 return {type:'FeatureCollection',features:output.map(item=>{const {point,...properties}=item;return {type:'Feature',id:item.id,geometry:{type:'Point',coordinates:point},properties};}),metadata:{source:MIRTA_MILITARY_SOURCE.name,attribution:MIRTA_MILITARY_SOURCE.attribution,sourcePeriod:MIRTA_MILITARY_SOURCE.sourcePeriod,layerLastEdited:MIRTA_MILITARY_SOURCE.layerLastEdited,portalItemUpdated:MIRTA_MILITARY_SOURCE.portalItemUpdated,requestedCuiStatus:'no',geometry:'public source points only; boundary layer not queried',requestedCount:ids.length,acceptedCount:output.length,omittedCount:ids.length-output.length,coverage:'United States and territories; non-comprehensive; older 2015 BSR-derived source; reconcile against NTAD before display'}};
}
