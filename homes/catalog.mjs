// Public discovery only. Never put tenant, unit occupancy, lease, income or delivery data here.
const ID=/^[a-z0-9][a-z0-9-]{2,100}$/;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const allowedHosts=new Set(['www.homeforward.org','www.dchousing.org']);
import {cityById} from '../world/geography/city-registry.mjs';
function fail(message){throw new Error('Homes catalog: '+message);}
function exact(obj,keys){
  if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.keys(obj).length!==keys.length||keys.some(k=>!Object.hasOwn(obj,k)))fail('unexpected field or missing field');
}
function value(s){return typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=240;}
function date(s){return typeof s==='string'&&DAY.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
function id(s){return typeof s==='string'&&ID.test(s);}
function empty(a){return Array.isArray(a)&&a.length===0;}
function equals(a,b){return Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);}
function sourceURL(s){
  try{const u=new URL(s);return u.protocol==='https:'&&allowedHosts.has(u.hostname)&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash;}catch{return false;}
}
export const homesCapabilities=Object.freeze({residentialDiscovery:true,liveVacancy:false,physicalLease:false,virtualHomeClaim:false,interiorAccess:false,applicationSubmission:false,incomeCredential:false,blockchainLease:false,rentPayments:false,cashSettlement:false,physicalDelivery:false,droneDispatch:false});
export function validateHomesCatalog(catalog){
  exact(catalog,['schemaVersion','updatedAt','coverage','sources','properties']);
  exact(catalog.coverage,['scope','complete']);
  if(catalog.schemaVersion!==1||!date(catalog.updatedAt)||catalog.coverage.scope!=='residential-discovery-pilot'||catalog.coverage.complete!==false||!Array.isArray(catalog.sources)||!Array.isArray(catalog.properties))fail('unsupported catalog');
  const sources=new Map(),ids=new Set();
  for(const s of catalog.sources){
    exact(s,['id','publisher','url','checkedAt','rights']);
    if(!id(s.id)||sources.has(s.id)||!value(s.publisher)||!sourceURL(s.url)||!date(s.checkedAt)||!value(s.rights))fail('invalid source');
    sources.set(s.id,s);
  }
  for(const p of catalog.properties){
    exact(p,['id','name','cityId','district','address','coordinates','categories','housingType','verification','physical','virtual','buildingIds','businessIds','worldDestination','updatedAt']);
    exact(p.address,['line1','city','region','countryCode','postalCode','kind']);
    exact(p.verification,['status','sourceIds','checkedAt','fields']);
    exact(p.physical,['status','listingId','sourceIds','verifiedAt','expiresAt']);
    exact(p.virtual,['status','spaceIds']);
    if(!id(p.id)||ids.has(p.id)||!value(p.name)||!cityById(p.cityId)||!value(p.district)||!date(p.updatedAt)||p.housingType!=='apartments'||!equals(p.categories,['residential']))fail('invalid property');
    if(!['line1','city','region','postalCode'].every(k=>value(p.address[k]))||p.address.countryCode!=='US'||!['public-leasing-office','public-property-address'].includes(p.address.kind))fail('invalid public address');
    if(p.verification.status!=='source_checked'||!date(p.verification.checkedAt)||!equals(p.verification.fields,['name','address','use'])||!Array.isArray(p.verification.sourceIds)||!p.verification.sourceIds.length||p.verification.sourceIds.some(s=>!sources.has(s)))fail('unverified provenance');
    // Discovery must never imply a verified listing, a residence claim, or a routable scene.
    if(p.coordinates!==null||p.worldDestination!==null||p.physical.status!=='unknown'||p.physical.listingId!==null||p.physical.verifiedAt!==null||p.physical.expiresAt!==null||!empty(p.physical.sourceIds)||p.virtual.status!=='not_offered'||!empty(p.virtual.spaceIds)||!empty(p.buildingIds)||!empty(p.businessIds))fail('unauthorized relationship or availability');
    ids.add(p.id);
  }
  return catalog;
}
export function discoverHomes(catalog,{cityId=null,query=''}={}){
  validateHomesCatalog(catalog);
  if(cityId!==null&&!cityById(cityId))return [];
  const needle=String(query).trim().toLowerCase().slice(0,120);
  const sources=new Map(catalog.sources.map(s=>[s.id,s]));
  return catalog.properties.filter(p=>(!cityId||p.cityId===cityId)&&[p.name,p.district,p.address.line1,p.address.city].join(' ').toLowerCase().includes(needle)).map(p=>({id:p.id,name:p.name,cityId:p.cityId,address:{...p.address},status:'Availability unknown — contact the housing provider',sourceUrls:p.verification.sourceIds.map(s=>sources.get(s).url),worldDestination:null}));
}
