// Free symbol-matching animation only. No value, balances, wager or payout.
import {reelSymbols} from './resort-games.mjs';
export const reelStopTimes=Object.freeze([.85,1.12,1.39]);
export function reelFrame(symbols,elapsed,reduced=false){
 if(!Array.isArray(symbols)||symbols.length!==3||symbols.some(s=>!reelSymbols.includes(s)))throw Error('Invalid reel symbols');
 const time=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
 return reelStopTimes.map((stop,i)=>{
  const done=reduced||time>=stop;
  const target=reelSymbols.indexOf(symbols[i]);
  if(done)return {symbol:symbols[i],offset:0,done:true};
  const progress=Math.min(1,time/stop),travel=(1-(1-progress)**2)*(18+i*6+target);
  const step=Math.floor(travel);
  return {symbol:reelSymbols[step%reelSymbols.length],offset:travel-step,done:false};
 });
}
