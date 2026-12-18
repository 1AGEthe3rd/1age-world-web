// Only verified, original NorthLeftChef recordings and compositions may enter this station.
export const station=Object.freeze({id:'northleftchef-radio',name:'NorthLeftChef Radio',catalogPolicy:'northleftchef-original-only',streamUrl:null,rightsVerified:false,broadcastEnabled:false});
export const radioSites=Object.freeze([
  Object.freeze({id:'hq1-openhaus-radio',scene:'hq1-openhaus-radio',position:Object.freeze({x:0,z:-3.8}),inner:2,outer:12,status:'virtual-demo',physicalPermission:false}),
  Object.freeze({id:'hq1-food-cart-radio-01',scene:null,position:null,status:'awaiting-location',physicalPermission:false}),
  Object.freeze({id:'hq1-food-cart-radio-02',scene:null,position:null,status:'awaiting-location',physicalPermission:false})
]);
export function approvedStream(s=station){
  if(s.catalogPolicy!=='northleftchef-original-only'||s.rightsVerified!==true||s.broadcastEnabled!==true||typeof s.streamUrl!=='string')return null;
  try{const u=new URL(s.streamUrl);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function spatialGain(scene,x,z,sites=radioSites){
  if(!Number.isFinite(x)||!Number.isFinite(z))return 0;
  let gain=0;
  for(const site of sites){
    if(!site.position||site.scene!==scene||site.status==='awaiting-location'||!(site.outer>site.inner))continue;
    const d=Math.hypot(x-site.position.x,z-site.position.z);
    const g=Math.max(0,Math.min(1,(site.outer-d)/(site.outer-site.inner)));
    gain=Math.max(gain,g);
  }
  return gain;
}
