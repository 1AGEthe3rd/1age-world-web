// Visual-only, original free-play table animations. Outcome comes from existing game logic.
import {wheelOrder} from './resort-games.mjs';
export const spinDuration=2.4;
const TAU=2*Math.PI;
export function roulettePose(index,elapsed,reduced=false){
 if(!Number.isInteger(index)||index<0||index>=wheelOrder.length)throw Error('Invalid wheel pocket');
 const t=reduced?1:Math.max(0,Math.min(1,elapsed/spinDuration)),e=1-(1-t)**3;
 const pocket=TAU*index/wheelOrder.length;
 const rotor=TAU*2*e;
 // Ball travels opposite to the wheel and lands at the exact result pocket.
 const angle=pocket+TAU*4*(1-e);
 return {rotor,angle,radius:.48-.12*e,height:1.21+.10*Math.sin(Math.PI*t),done:t===1};
}
export function blackjackCardTargets(snapshot){
 return ['dealer','player'].flatMap(side=>(snapshot[side]||[]).map((face,i)=>{
  // Two compact rows of cards; no face inferred for the hidden dealer card.
  const row=Math.floor(i/8),col=i%8;
  return {id:side+i,face,x:(col-3.5)*.21,z:(side==='dealer'?-1:1)*(.19+row*.25)};
 }));
}
export function blackjackFlight(target,elapsed,delay=0,reduced=false){
 const t=reduced?1:Math.max(0,Math.min(1,(elapsed-delay)/.38)),e=t*t*(3-2*t);
 return {x:1.13+(target.x-1.13)*e,z:-.31+(target.z+.31)*e,y:1.025+.23*Math.sin(Math.PI*t),visible:t>0,done:t===1};
}
