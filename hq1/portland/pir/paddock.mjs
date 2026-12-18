import {pirCircuit as track} from './track.mjs';
// Original spectator concept, not the surveyed location or layout of PIR facilities.
// The deck uses a straight-section local frame with positive v on the outside of the circuit.
const origin=track.at(155),forward={x:-Math.sin(origin.heading),z:-Math.cos(origin.heading)},outside={x:-origin.nx,z:-origin.nz};
export function point(u,v){return {x:origin.x+forward.x*u+outside.x*v,z:origin.z+forward.z*u+outside.z*v};}
export function local(x,z){const dx=x-origin.x,dz=z-origin.z;return {u:dx*forward.x+dz*forward.z,v:dx*outside.x+dz*outside.z};}
export const paddockBounds=Object.freeze({minU:-28,maxU:28,minV:12,maxV:49});
export const paddockObstacles=Object.freeze([
 Object.freeze({u:-15,v:37,w:16,d:12,kind:'pit-building'}),
 Object.freeze({u:14,v:39,w:22,d:14,kind:'grandstand'})
]);
export const boarding=Object.freeze({u:-18,v:18});
export const spectatorSeats=Object.freeze([7,12,17,22].map((u,i)=>Object.freeze({id:'pir-front-'+(i+1),u,v:28})));
export const walkSpawn=Object.freeze({u:-5,v:22});
export const trackFacing=Math.atan2(outside.x,outside.z);
export function canWalk(u,v){
 if(!Number.isFinite(u)||!Number.isFinite(v)||u<paddockBounds.minU+.35||u>paddockBounds.maxU-.35||v<paddockBounds.minV+.35||v>paddockBounds.maxV-.35)return false;
 const p=point(u,v);if(track.nearest(p.x,p.z).distance<track.halfWidth+2)return false;
 return !paddockObstacles.some(b=>Math.abs(u-b.u)<b.w/2+.35&&Math.abs(v-b.v)<b.d/2+.35);
}
export function walkStep(position,du,dv){
 const n=Math.max(1,Math.ceil(Math.hypot(du,dv)/.15));let {u,v}=position;
 if(![u,v,du,dv].every(Number.isFinite)||n>100)return {u,v};
 for(let i=0;i<n;i++){if(canWalk(u+du/n,v))u+=du/n;if(canWalk(u,v+dv/n))v+=dv/n;}
 return {u,v};
}
export function nearSeat(position){return spectatorSeats.find(s=>Math.hypot(position.u-s.u,position.v-s.v)<2.2)||null;}
