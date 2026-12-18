import * as T from '../../space/shared/three.module.js';
import {readObservation,solarHeight} from '../../space/shared/weather/observations.mjs';
import {createWorldRain} from './rain.mjs';

// World weather engine: station, coordinates and road surfaces are supplied by the city.
export function attachWorldSky({scene,sun,ambient,station,latitude,longitude,timeZone,status,roadMaterials,preview,sampleSplash,particleAllowed=()=>true,fogScale=1}){
  const effects=new T.Group();scene.add(effects);
  let activeExterior=null;
  // Move one effect layer between outdoor scenes, rather than polling again.
  const rain=createWorldRain(T,effects,roadMaterials,(x,z)=>activeExterior?null:sampleSplash?.(x,z),particleAllowed);
  let key='space-weather-v1-'+station;
  let raw=null,lastPaint=-Infinity,kind='clear',request=null,disposed=false;
  try{raw=JSON.parse(localStorage.getItem(key));}catch{}
  const vertices=new Float32Array(210*3);
  for(let i=0;i<vertices.length;i+=3){
    vertices[i]=Math.random()*24-12;vertices[i+1]=Math.random()*13;vertices[i+2]=Math.random()*24-12;
  }
  const rendered=vertices.slice();
  const geometry=new T.BufferGeometry(),attribute=new T.BufferAttribute(rendered,3);
  geometry.setAttribute('position',attribute);
  const paint=new T.PointsMaterial({color:'#e4eff7',size:.055,transparent:true,opacity:.75,depthWrite:false});
  const drops=new T.Points(geometry,paint);drops.frustumCulled=false;effects.add(drops);
  function sky(){
    const now=Date.now(),obs=readObservation(raw,now);
    const height=solarHeight(now,latitude,longitude);
    const day=Math.max(0,Math.min(1,(height+.10)/.38));
    kind=preview||obs?.kind||'clear';
    const clear=kind==='clear';
    scene.background=new T.Color('#182535').lerp(new T.Color(clear?'#99c7e1':kind==='rain'?'#82929c':'#b4bdc4'),day);
    const distance=!preview&&obs?.fog?60:kind==='rain'?105:180;
    if(scene.fog){scene.fog.color.copy(scene.background);scene.fog.far=distance*fogScale;}
    rain.setWet(kind==='rain');
    sun.intensity=.12+day*(clear?2.35:.85);ambient.intensity=.66+day*(clear?1.4:1.12);
    paint.size=kind==='snow'?.10:.047;
    const t=obs&&new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone}).format(obs.time);
    if(activeExterior)paintExterior(activeExterior);
    if(status)status.textContent=preview?'Weather test · '+preview:obs?obs.description+' · '+station+' '+t:'Local sky · weather unavailable';
  }
  function paintExterior(target){
    target.scene.background.copy(scene.background);
    if(target.scene.fog){target.scene.fog.color.copy(scene.background);target.scene.fog.far=scene.fog?.far??180;}
    target.sun.intensity=sun.intensity;target.ambient.intensity=ambient.intensity;
  }
  async function refresh(){
    if(request||disposed)return;
    const controller=new AbortController();request=controller;
    const requestedStation=station;const timeout=setTimeout(()=>controller.abort(),9000);
    try{
      const response=await fetch('https://api.weather.gov/stations/'+encodeURIComponent(requestedStation)+'/observations/latest',{signal:controller.signal,headers:{Accept:'application/geo+json'}});
      if(response.ok){const p=(await response.json()).properties;if(readObservation(p)&&!disposed&&request===controller&&station===requestedStation){
        raw={timestamp:p.timestamp,textDescription:p.textDescription};
        try{localStorage.setItem(key,JSON.stringify(raw));}catch{}
      }}
    }catch{}finally{clearTimeout(timeout);if(request===controller){request=null;if(!disposed)sky();}}
  }
  sky();if(!preview)refresh();const timer=preview?null:setInterval(refresh,15*60000);
  addEventListener('pagehide',e=>{
    if(e.persisted)return;
    disposed=true;clearInterval(timer);request?.abort();geometry.dispose();paint.dispose();rain.dispose();effects.removeFromParent();
  });
  const frame=(dt,camera,sheltered=false,cockpit=false,exterior=null)=>{
    if(exterior!==activeExterior){activeExterior=exterior;(exterior?.scene||scene).add(effects);if(exterior)paintExterior(exterior);}
    if(Date.now()-lastPaint>60000){sky();lastPaint=Date.now();}
    rain.frame(dt,camera,!sheltered&&kind==='rain',cockpit);
    drops.visible=!sheltered&&kind==='snow';
    if(!drops.visible)return;
    drops.position.set(camera.position.x,0,camera.position.z);
    for(let i=0;i<vertices.length;i+=3){
      vertices[i+1]=(vertices[i+1]+13-dt*1.1)%13;
      const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
      rendered[i]=x;rendered[i+1]=particleAllowed(camera.position.x+x,y,camera.position.z+z)?y:-10000;rendered[i+2]=z;
    }
    attribute.needsUpdate=true;
  };
  frame.isRaining=()=>kind==='rain';
  frame.setRegion=next=>{
    if(!next||next.station===station||disposed)return;
    request?.abort();request=null;
    ({station,latitude,longitude,timeZone}=next);key='space-weather-v1-'+station;raw=null;
    try{raw=JSON.parse(localStorage.getItem(key));}catch{}
    sky();if(!preview)refresh();
  };
  return frame;
}
