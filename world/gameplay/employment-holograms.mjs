import {nearbyEmployment} from './employment-proximity.mjs';
// Scene-owned, non-colliding markers. Caller supplies trusted Work records and entrance anchors.
export function createEmploymentHolograms(T,scene,{radius=18}={}){
 const markers=new Map();
 function remove(id){const m=markers.get(id);if(!m)return;scene.remove(m);m.material.map.dispose();m.material.dispose();markers.delete(id);}
 function update({position,businesses,openings,now=Date.now()}){
  const active=nearbyEmployment({position,businesses,openings,now,radius});
  const ids=new Set(active.map(a=>a.businessId));for(const id of markers.keys())if(!ids.has(id))remove(id);
  for(const a of active){const b=businesses.find(b=>b.id===a.businessId);let m=markers.get(a.businessId);
   if(!m){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;const c=canvas.getContext('2d');c.fillStyle='rgba(4,30,22,.85)';c.fillRect(0,0,512,160);c.strokeStyle='#53f5a0';c.lineWidth=5;c.strokeRect(5,5,502,150);c.fillStyle='#53f5a0';c.textAlign='center';c.font='bold 52px sans-serif';c.fillText('NOW HIRING',256,75);c.font='28px sans-serif';c.fillText('1AGE Work',256,122);const map=new T.CanvasTexture(canvas);m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:true,depthWrite:false}));m.scale.set(2.8,.875,1);scene.add(m);markers.set(a.businessId,m);}
   m.position.set(b.x,(Number.isFinite(b.y)?b.y:0)+2.8,b.z);m.userData.employment={businessId:a.businessId,openings:a.openings};}
  return [...markers.values()];
 }
 return {update,dispose(){for(const id of markers.keys())remove(id);}};
}
