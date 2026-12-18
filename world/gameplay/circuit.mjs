// Shared closed-course geometry and collision. All distances are scene metres.
// Chaikin rounding of independently supplied schematic points, not a survey.
export function makeCircuit(anchors,targetLength,halfWidth=6){
 if(anchors.length<4||!Number.isFinite(targetLength)||targetLength<=0||!Number.isFinite(halfWidth)||halfWidth<3)throw new TypeError('Invalid circuit');
 let pts=anchors.map(([x,z])=>({x,z}));
 if(pts.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)))throw new TypeError('Invalid anchor');
 for(let i=0;i<3;i++)pts=pts.flatMap((a,j)=>{const b=pts[(j+1)%pts.length];return [{x:.75*a.x+.25*b.x,z:.75*a.z+.25*b.z},{x:.25*a.x+.75*b.x,z:.25*a.z+.75*b.z}];});
 const total=pts.reduce((s,p,i)=>s+Math.hypot(p.x-pts[(i+1)%pts.length].x,p.z-pts[(i+1)%pts.length].z),0);
 if(total<=0)throw new TypeError('Degenerate circuit');
 const scale=targetLength/total;pts=pts.map(p=>({x:p.x*scale,z:p.z*scale}));
 const segments=[];let length=0;
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<1e-6)continue;segments.push({a,b,dx,dz,len,start:length});length+=len;}
 function nearest(x,z){
  let best={distance:Infinity,along:0};
  for(const s of segments){const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/(s.len*s.len)));const distance=Math.hypot(x-s.a.x-t*s.dx,z-s.a.z-t*s.dz);if(distance<best.distance)best={distance,along:s.start+t*s.len};}
  return best;
 }
 function at(distance){const d=((distance%length)+length)%length,s=segments.find(p=>d<p.start+p.len)||segments.at(-1),t=(d-s.start)/s.len;return {x:s.a.x+t*s.dx,z:s.a.z+t*s.dz,heading:Math.atan2(-s.dx,-s.dz),nx:-s.dz/s.len,nz:s.dx/s.len};}
 function fits(x,z,heading){if(![x,z,heading].every(Number.isFinite))return false;const c=Math.cos(heading),s=Math.sin(heading);for(const a of [-.92,0,.92])for(const b of [-2.05,0,2.05])if(nearest(x+a*c+b*s,z-a*s+b*c).distance>halfWidth)return false;return true;}
 return {length,halfWidth,at,nearest,fits};
}
// Count only continuous forward travel; no rewards, server records or competitive claims.
export function lapTracker(length,initial=0){
 let last=initial,progress=0,laps=0;
 return {update(along){if(!Number.isFinite(along))return laps;let delta=along-last;if(delta>length/2)delta-=length;if(delta< -length/2)delta+=length;last=along;if(Math.abs(delta)>15){progress=0;return laps;}progress=Math.max(0,progress+delta);if(progress>=length){laps++;progress-=length;}return laps;},reset(along=0){last=along;progress=0;laps=0;}};
}
