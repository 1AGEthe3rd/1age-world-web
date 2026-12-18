// Original table geometry in local meters; no measured resort floor plan.
export const holdemSeatLayout=Object.freeze([
 Object.freeze({x:0,z:1.52,yaw:0}),
 Object.freeze({x:-1.98,z:0,yaw:-Math.PI/2}),
 Object.freeze({x:1.98,z:0,yaw:Math.PI/2}),
 Object.freeze({x:1.03,z:-1.43,yaw:Math.PI})
]);
export const holdemDealerLayout=Object.freeze({x:-.76,z:-1.43,yaw:Math.PI});
export const cardTargets=Object.freeze([
 ...Array.from({length:5},(_,i)=>Object.freeze({x:(i-2)*.29,z:0,angle:0})),
 ...holdemSeatLayout.flatMap((s,i)=>Array.from({length:2},(_,j)=>{
  const a=(j-.5)*.24,dx=a*Math.cos(s.yaw),dz=-a*Math.sin(s.yaw);
  return Object.freeze({x:s.x*.63+dx,z:s.z*.42+dz,angle:s.yaw});
 }))
]);
export function cardFlight(target,elapsed,delay=0,reduced=false){
 const t=reduced?1:Math.max(0,Math.min(1,(elapsed-delay)/.42));
 const ease=t*t*(3-2*t);
 return {x:-.76+(target.x+.76)*ease,z:-.56+(target.z+.56)*ease,y:.983+Math.sin(t*Math.PI)*.32,angle:target.angle*ease,done:t===1,visible:t>0||reduced};
}
// Only use public snapshots; all opponent cards remain null before showdown.
export function visualCards(snapshot){
 const board=Array.from({length:5},(_,i)=>({present:i<(snapshot.board?.length||0),face:snapshot.board?.[i]||null}));
 return [...board,...Array.from({length:4},(_,i)=>Array.from({length:2},(_,j)=>({
  present:j<(snapshot.seats?.[i]?.cards?.length||0),
  face:snapshot.phase==='showdown'?snapshot.seats?.[i]?.cards?.[j]||null:null
 })).flat())].flat();
}
