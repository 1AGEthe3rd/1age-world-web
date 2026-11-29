// Public-facing directory model for publicly documented military installations.
// Deliberately accepts point locations only; it does not model perimeters, access controls,
// security systems, sensitive facilities, operational status, or tactical infrastructure.
export const MILITARY_SERVICES=Object.freeze([
  'army','navy','marine-corps','air-force','space-force','coast-guard',
  'joint','defense-agency','national-guard','reserve','other'
]);
export const INSTALLATION_TYPES=Object.freeze([
  'installation','base','camp','post','station','air-station','naval-station','shipyard',
  'arsenal','depot','training-area','range','headquarters','other'
]);
export const MILITARY_DIRECTORY_POLICY=Object.freeze({
  scope:'Publicly documented installation directory',
  geometry:'Public point locations only; no detailed boundaries or facility layouts',
  exclude:['restricted areas','security infrastructure','access-control details','operational schedules','force posture','weapons locations','sensitive facility details'],
  attributionRequired:true,
  sourceDateRequired:true,
  globalCoverageRequiresCountrySources:true
});
const clean=(value,max=160)=>typeof value==='string'?value.trim().slice(0,max):'';
function validPoint(point){
  return Array.isArray(point)&&point.length>=2&&Number.isFinite(point[0])&&Number.isFinite(point[1])&&point[0]>=-180&&point[0]<=180&&point[1]>=-90&&point[1]<=90;
}
export function normalizeMilitaryInstallation(record){
  if(!record||typeof record!=='object')return null;
  const source=record.source||{};
  const service=clean(record.service,40).toLowerCase();
  const type=clean(record.type,40).toLowerCase();
  const point=record.point;
  if(!MILITARY_SERVICES.includes(service)||!INSTALLATION_TYPES.includes(type))return null;
  if(!validPoint(point))return null;
  if(source.publiclyReleased!==true||!clean(source.name,120)||!clean(source.url,500)||!clean(source.date,40))return null;
  const country=clean(record.country,80);
  const name=clean(record.name,160);
  if(!country||!name)return null;
  return Object.freeze({
    id:clean(record.id,120)||[country,service,name].join(':').toLowerCase().replace(/[^a-z0-9:-]+/g,'-'),
    name,country,service,type,component:clean(record.component,100),jointBase:record.jointBase===true,
    point:Object.freeze([point[0],point[1]]),
    source:Object.freeze({name:clean(source.name,120),url:clean(source.url,500),date:clean(source.date,40)}),
    representation:'public-point-only'
  });
}
export function normalizeMilitaryInstallations(records){
  if(!Array.isArray(records))return [];
  const seen=new Set(),result=[];
  for(const record of records){
    const item=normalizeMilitaryInstallation(record);
    if(!item||seen.has(item.id))continue;
    seen.add(item.id);result.push(item);
  }
  return result;
}
export function filterMilitaryInstallations(records,{country,service,type}={}){
  return normalizeMilitaryInstallations(records).filter(item=>
    (!country||item.country.toLowerCase()===String(country).toLowerCase())&&
    (!service||item.service===service)&&(!type||item.type===type)
  );
}
