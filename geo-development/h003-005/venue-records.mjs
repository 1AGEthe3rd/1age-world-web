// Verified address points -> MLK road arrivals. Never claim these are surveyed doors.
import assert from 'node:assert/strict';
const venues={
 'hq1-northleftchef':{name:'NorthLeftChef',category:'Virtual record label',website:'https://northleftchef.com/'},
 'hq1-nnb-gym':{name:'No Name Besuto',category:'Virtual training gym',website:'https://nonamebesuto.com/suite-2021-space.html'}
};
export function venueRecords(anchors,route,project,index){
 assert.equal(anchors.crs,'EPSG:4326');
 assert.equal(anchors.anchors.length,2);
 const records=anchors.anchors.map(a=>{
  assert.ok(Object.hasOwn(venues,a.id),'Unknown venue');
  const {x,z}=project(a.latitude,a.longitude,0);
  let best=null;
  for(let i=1;i<route.path.length;i++){
   const [u,v]=route.path[i-1],[w,q]=route.path[i],dx=w-u,dz=q-v;
   const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
   const px=u+t*dx,pz=v+t*dz,d=Math.hypot(x-px,z-pz);
   if(!best||d<best.d)best={px,pz,d,i,t};
  }
  assert.ok(best&&best.d<80,'MLK route too far from '+a.id);
  assert.ok(!(best.i===1&&best.t===0)&&!(best.i===route.path.length-1&&best.t===1),'Arrival clamped to corridor endpoint: '+a.id);
  assert.ok(index.tiles[Math.floor(best.px/index.size)+'_'+Math.floor(best.pz/index.size)],'Missing arrival tile');
  return {id:a.id,...venues[a.id],kind:'virtual venue',region:'rose',address:a.address+', Portland, Oregon, USA',coords:[a.longitude,a.latitude],addressId:a.addressId,buildingCandidate:a.buildingId,source:a.source,vintage:a.verifiedAt.slice(0,10),status:'Virtual venue at City address reference. Street arrival only; doorway, physical occupancy and ownership unverified.',spawn:[best.px,best.pz,Math.atan2(x-best.px,best.pz-z)],offset:Math.round(best.d)};
 });
 assert.equal(new Set(records.map(r=>r.id)).size,2);
 return records;
}
