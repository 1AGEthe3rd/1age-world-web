// Local diagnostics only. Records actual render-frame intervals, not simulated delta.
export function createFrameSampler(capacity=180){
 const samples=[];let last=null;
 return {reset(){last=null;samples.length=0;},push(now){if(!Number.isFinite(now))return;if(last!==null){const ms=now-last;if(ms>0&&ms<=1000){samples.push(ms);if(samples.length>capacity)samples.shift();}}last=now;},snapshot(info={}){
  if(samples.length<2)return null;
  const ordered=[...samples].sort((a,b)=>a-b),mean=samples.reduce((a,b)=>a+b,0)/samples.length;
  return {frames:samples.length,averageFPS:1000/mean,p95FrameMs:ordered[Math.ceil(.95*ordered.length)-1],drawCalls:info.render?.calls??null,triangles:info.render?.triangles??null,geometries:info.memory?.geometries??null,textures:info.memory?.textures??null};
 }};
}
