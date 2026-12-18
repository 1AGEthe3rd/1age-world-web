import {projectCoordinates} from './geographic-anchors.mjs';
import {createHighwaySigns} from './highway-signs.mjs';
import {createAmbientTraffic} from '../world/gameplay/ambient-traffic.mjs';
export const bridgeSuite=Object.freeze({parent:'woodrow-wilson-bridge',title:'Woodrow Wilson Bridge · Trail preview',address:'Potomac River · Virginia / Maryland',type:'wilson-bridge'});
const west=projectCoordinates(38+47/60+35/3600,-(77+2/60+22/3600)),east=projectCoordinates(38+47/60+36/3600,-(77+1/60+32/3600));
export const bridge=Object.freeze({west,east,trailLength:1770,pathWidth:3.66,spawn:875});
export function bridgeClear(x,z){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<1.58&&Math.abs(z)<884.5;}
export function createWilsonBridge(T){
 const scene=new T.Scene();scene.background=new T.Color('#a3bac8');scene.fog=new T.Fog(scene.background,20,180);
 const ambient=new T.HemisphereLight('#f2f5ff','#8b867a',2.1),sun=new T.DirectionalLight('#fff0ce',2);sun.position.set(-30,65,40);scene.add(ambient,sun);
 const material=color=>new T.MeshLambertMaterial({color}),concrete=material('#b9b9b3'),road=material('#45494b'),rail=material('#798389'),stripe=material('#ded9c4'),water=material('#416b7e'),land=material('#76866b'),geometry=new T.BoxGeometry(1,1,1);
 function box(x,y,z,w,h,d,m){const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o);}
 const L=bridge.trailLength,W=Math.hypot(east[0]-west[0],east[1]-west[1]);
 box(0,-22,0,1800,.2,W,water);
 for(const side of [-1,1])box(0,-22.2,side*(W/2+400),1800,.2,800,land);
 box(0,-.4,0,3.66,.8,L,concrete);box(2.12,.48,0,.55,.96,L,concrete);box(-1.82,.55,0,.12,1.1,L,rail);
 for(const side of [-1,1])box(0,.55,side*L/2,3.66,1.1,.15,rail);
 for(const span of [0,1]){const x=15.5+span*28;box(x,-.6,0,25,1.2,L,concrete);box(x,.005,0,24,.01,L,road);for(const side of [-1,1])box(x+side*12.25,.5,0,.5,1,L,concrete);for(let i=1;i<6;i++)box(x+(i-3)*3.5,.017,0,.1,.012,L,stripe);for(let z=-W/2+45;z<W/2;z+=85)box(x,-11,z,18,21,2.6,concrete);}
 // No deployed feed endpoint yet: explicit unavailable state until server configuration is reviewed.
 const signs=createHighwaySigns(T,scene);
 const lanes=[0,1].flatMap(span=>Array.from({length:6},(_,i)=>({x:15.5+span*28+(i-2.5)*3.5,direction:span===0?-1:1})));
 const requested=new URLSearchParams(typeof location==='undefined'?'':location.search).get('traffic');
 const mode=['off','live','preview'].includes(requested)?requested:'preview';
 const vehicles=createAmbientTraffic(T,scene,{length:L-16,lanes,mode});
 return {scene,stations:[],spawn:bridge.spawn,clear:bridgeClear,weatherExterior:{scene,sun,ambient},trafficLabel:mode==='preview'?'Ambient cars · simulated light traffic':mode==='off'?'Ambient cars off':'Live traffic visualization unavailable',trafficTick(dt){signs.tick();vehicles.tick(dt);}};
}
