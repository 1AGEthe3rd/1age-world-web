// Review statuses are deliberately conservative; no field-survey or completion certification.
const interiors=new Set(['second-chance-market','nams-market','anacostia-organics','oneage-treasury','place-us-washington-mlk-gateway-phase-2','place-us-washington-grounded-1913','place-us-washington-busboys-2004','place-us-washington-dcity-1301']);
const scenes=new Set(['national-harbor','harbor-waterfront','harbor-capital-wheel','old-town-alexandria','woodrow-wilson-bridge','fort-belvoir','national-army-museum','community-design-lab','traffic-cinema-lab','mgm-national-harbor','king-street-metro','capital-one-arena']);
const roads=new Set(['corridor-dumfries','corridor-prince-william-parkway','corridor-woodbridge','corridor-college-park','corridor-laurel','corridor-baltimore']);
const properties=new Set(['corridor-potomac-mills','corridor-prince-william-parkway','corridor-woodbridge','corridor-college-park','corridor-laurel','corridor-baltimore']);
const previews=new Set(['national-mall','washington-monument','lincoln-memorial','reflecting-pool','gallery-place-street','friendship-archway','capital-one-arena']);
export function inventory(registry,catalog,designs){
 const signs=new Set(Object.values(designs).flatMap(d=>(d.signs||[]).map(s=>s.propertyId||s.destinationId)));
 const rows=registry.destinations.map(r=>{
  const limited=r.kind==='military installation'||['white-house','capitol-exterior'].includes(r.id),access=[];
  if(r.arrival)access.push(previews.has(r.id)?'Schematic street arrival':'Mapped district arrival');
  if(r.railStop)access.push('Rail preview');
  if(interiors.has(r.id))access.push('Separate concept interior');
  if(scenes.has(r.id))access.push('Separate scene preview');
  if(roads.has(r.id))access.push('Highway sample');
  if(properties.has(r.id))access.push('Property review');
  if(!access.length)access.push('Directory only');
  return {id:r.id,name:r.name,kind:r.kind,limited,access,notes:r.statusNote||'',stages:[r.arrival?previews.has(r.id)?'Schematic / disconnected':'Mapped arrival; continuity unverified':roads.has(r.id)||properties.has(r.id)?'Bounded review; disconnected':'Not connected',signs.has(r.id)||previews.has(r.id)?'Partial exterior':'Not audited',signs.has(r.id)&&interiors.has(r.id)?'Static entry / scene transition':'Entrance not verified',limited?'Public visitor areas only':interiors.has(r.id)||['capital-one-arena','mgm-national-harbor'].includes(r.id)?'Concept / separate scene':'Not audited / not built','Not fully audited','Not enabled / not verified']};
 });
 for(const p of catalog.properties.filter(p=>p.protection?.zoneId==='hq2'))rows.push({id:p.id,name:p.name,kind:'Commercial property',limited:false,access:[signs.has(p.id)?'Storefront marker':'Directory only'],notes:p.description||'',stages:['Street connection unverified',signs.has(p.id)?'Partial exterior':'Not audited',signs.has(p.id)&&interiors.has(p.id)?'Static entry / scene transition':'Entrance not verified',interiors.has(p.id)?'Separate concept interior':'Not audited / not built','Not fully audited','Not enabled / not verified']});
 return rows;
}
export function boundsGap(a,b){return Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3]));}
export function auditTiles(index,tiles){
 const rows=[],ids=new Set(),counts={roadPieces:0,buildingPieces:0,sidewalkPieces:0,crosswalkPieces:0,waterPieces:0,parkPieces:0},missing=[];
 for(const key of index.tiles){const d=tiles[key];if(!d){missing.push(key);continue;}
  const r={key,roadPieces:d.osm.roads.length,buildingPieces:d.dc.buildings.length,sidewalkPieces:d.dc.surfaces.filter(([k])=>k==='sidewalk').length,crosswalkPieces:d.dc.surfaces.filter(([k])=>k==='crosswalk').length,waterPieces:d.dc.surfaces.filter(([k])=>k==='water').length,parkPieces:d.osm.parks.length};
  for(const k of Object.keys(counts))counts[k]+=r[k];for(const [id] of d.dc.buildings)ids.add(id);rows.push(r);
 }
 const gaps=[];for(let i=0;i<index.districtBounds.length;i++)for(let j=i+1;j<index.districtBounds.length;j++)gaps.push({from:i,to:j,gapMeters:boundsGap(index.districtBounds[i],index.districtBounds[j])});
 return {counts,uniqueBuildings:ids.size,tiles:rows,missing,gaps};
}
