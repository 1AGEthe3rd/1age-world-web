import {createStreetTraffic} from '../../world/gameplay/street-traffic.mjs';
// Coordinates only describe existing compressed HQ1 scene asphalt, not real Portland lanes.
// Exclude modeled intersections and Javan gate; only visual review, not playable traffic interactions.
export const legacyTrafficLanes=Object.freeze([
 ...[[32,65],[-252,-190]].flatMap(([a,b],i)=>[
  {id:'hq1-demo-'+i+'-south',from:[-3,a],to:[-3,b]},
  {id:'hq1-demo-'+i+'-north',from:[3,b],to:[3,a]}
 ]).map(Object.freeze)
]);
export function mountPortlandTraffic(T,scene,search,header){
 if(search.get('traffic')!=='preview'&&search.get('traffic')!=='live')return null;
 const ui=document.createElement('div');ui.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11px';
 const label=document.createElement('span'),select=document.createElement('select'),density=document.createElement('select');
 select.setAttribute('aria-label','Ambient traffic mode');density.setAttribute('aria-label','Preview traffic density');
 for(const [value,name] of [['off','Off'],['preview','Simulated'],['live','Live (unavailable)']])select.add(new Option(name,value));
 for(const [value,name] of [['0.5','Low'],['1','Normal']])density.add(new Option(name,value));
 select.value=search.get('traffic');density.value='1';ui.append(select,density,label);header.append(ui);
 const traffic=createStreetTraffic(T,scene,{lanes:legacyTrafficLanes,maxCount:8,speed:7,mode:select.value});
 select.onchange=()=>traffic.setMode(select.value);density.onchange=()=>traffic.setDensity(Number(density.value));
 let prior='';
 return {tick(dt){const p=traffic.tick(dt),next=p.kind==='preview'?'SIMULATED · '+p.active+' vehicles · no player collision':p.kind==='unavailable'?'LIVE UNAVAILABLE · no simulated substitute':'TRAFFIC OFF';if(next!==prior){label.textContent=next;prior=next;}}};
}
