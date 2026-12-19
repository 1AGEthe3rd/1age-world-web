import {places,marker} from './places.mjs';
import {junctionNames,geographicPosition} from './navigation.mjs';
import {districts} from './districts.mjs';
import {alignment,ground,landscape,loadTerrain,roadway} from './corridor.mjs';
import {onDeck,deckHeight,drawDeck} from './bridge.mjs';
import * as T from '../space/shared/three.module.js';
import {createGeographicFrame} from '../world/gameplay/geographic-frame.mjs';
import {applicationContext,applyGeographicGrade} from '../world/gameplay/application-context.mjs';
import {distance,blocked,tilesAt,sampler,indexRoads} from './core.mjs';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const domainApp=new Map([['northleftchef.com','nlc'],['nonamebesuto.com','nnb'],['1age.world','world']]).get(location.hostname);
if(domainApp)params.set('app',domainApp);
const ctx=applicationContext(params.toString());
const identity={world:'1AGE WORLD',nlc:'NORTHLEFTCHEF',nnb:'NO NAME BESUTO'}[ctx.app];
document.querySelector('header small').textContent=identity+' · GEO';
document.title=identity+' · Street Explorer';
const directory=await places(params,ctx.app);
const selected=directory.active;
if(selected)params.set('region',selected.region);
// Explicit rose region opens the existing regional Portland road inventory.
const rose=params.get('region')==='rose';
const bridge=params.get('region')==='bridge';
const corridor=params.get('region')==='corridor';
const atlas=rose||params.get('region')==='atlas';
const region=rose?'rose':atlas?'atlas':corridor?'corridor':bridge?'bridge':params.get('region')==='pdx'?'pdx':'dc';
for(const id of ['pdx','dc','bridge','corridor','atlas']){
 $(id).classList.toggle('active',region===id||(id==='pdx'&&rose));
 $(id).onclick=()=>{params.delete('place');params.delete('start');params.set('region',id==='pdx'?'rose':id);location.search=params};
}
applyGeographicGrade(params.toString());
const base='./data/'+region+'/';
async function json(url){
 const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return r.json();
}
const config=await json(base+'index.json'),[longitude,latitude]=config.origin;
const project=createGeographicFrame({longitude,latitude}).project;
const dem=(atlas||bridge||corridor)?null:await json(base+config.terrain);
const height=(atlas||bridge||corridor)?null:sampler(dem),limits=dem?.first.map((v,i)=>[v+.01,dem.last[i]-.01]);
const legacy=region==='dc'?await json('../hq2/geography/index.json'):null;
const city=rose?{tiles:[]}:atlas?await json('../hq2/geography/index.json'):null;
const campus=selected?.footprints?await json('./'+selected.footprints):[];
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.08,470);
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
$('district').append(renderer.domElement);
scene.background=new T.Color('#b6d8ec');
scene.fog=new T.FogExp2('#c6deea',.0075);
scene.add(new T.HemisphereLight(0xfffaff,0xe2d0bd,2.05));
const sun=new T.DirectionalLight(0xffedd0,2.35);sun.position.set(-60,80,40);scene.add(sun);
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
resize();window.addEventListener('resize',resize);
const world=new T.Group();scene.add(world);
const track=corridor?alignment(config.guide):null;
const areas=atlas&&!rose?await districts(config,project,json):[];
const starts=$('starts');
if(atlas&&!rose&&!selected){
 starts.replaceChildren(...config.places.map((q,i)=>new Option(q.name,i)));
}
if(corridor||(atlas&&!rose&&!selected)){
 starts.hidden=false;
 starts.value=params.get('start')||'0';
 if(starts.selectedIndex<0)starts.value='0';
 starts.onchange=()=>{params.set('start',starts.value);location.search=params};
}
const start=corridor?config.guide.legs[Number(starts.value)].index:0;
if(selected)config.name=selected.name;
else if(atlas&&!rose)config.name=config.places[+starts.value].name;
const tickMarker=selected?marker(scene,cam,renderer.domElement,project(selected.coords[1],selected.coords[0],0),selected.name,directory.open):null;
const spawn=selected?selected.spawn:rose?[-2,7,.012]:atlas?config.places[+starts.value].spawn:corridor?[...config.guide.path[start],Math.atan2(track.segments[start].dx,-track.segments[start].dz)]:bridge?[...config.guide.path[0],1.695]:region==='dc'?[-10,28,.335]:[-2,7,.012];
let velocity=0;let [x,z,yaw]=spawn,pitch=-.06,drive=false,roads=[],buildings=[],keys=new Set(),tiles=new Map(),pending=false,loaded='',failed=false;
let exploring=false,rate=1;
const speedButton=$('rate');
speedButton.hidden=!corridor;
speedButton.onclick=()=>{
 rate=rate===1?2:rate===2?4:1;
 speedButton.classList.toggle('active',rate!==1);
 speedButton.textContent=rate+'×';
};
const signMaps=new Set();
const terrainAt=(x,z)=>atlas?0:corridor?ground(tiles,x,z):bridge?deckHeight(x):height(T.MathUtils.clamp(x,...limits[0]),T.MathUtils.clamp(z,...limits[1]));
const vertex=([a,b],lift=0)=>[a,terrainAt(a,b)+lift,b];
function rebuild(){
 // Batched geometry per active neighborhood, with GPU resource disposal on eviction.
 world.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 world.clear();for(const t of signMaps)t.dispose();signMaps.clear();
 const lines=new Map(),walls=new Map(),surfaces=[];
 for(const {streets,local} of tiles.values()){
  for(const r of streets)lines.set(r.id,r);
  if(local){
   for(const [id,p] of local.dc.buildings)walls.set(id,p);
   surfaces.push(...local.dc.surfaces);
  }
 }
 for(const [id,rings] of campus)walls.set(id,rings);
 const details=new Map();
 for(const area of areas){
  if(Math.hypot(area.center[0]-x,area.center[1]-z)>1550)continue;
  for(const b of area.buildings){
   const id=String(b.osmId);
   walls.set(id,b.rings);details.set(id,b);
  }
  for(const ring of area.parking)surfaces.push(['parking',[ring]]);
 }
 roads=[...lines.values()];buildings=[...walls.values()];
 const positions=[],colors=[];
 function face(a,b,c,d,color){
  const rgb=new T.Color(color).toArray();
  for(const p of d?[a,b,c,c,d,a]:[a,b,c]){positions.push(...p);colors.push(...rgb)}
 }
 function patch(a,b,c,d,lift,color){
  face(...[a,b,c,d].map(p=>vertex(p,lift)),color);
 }
 const ground=region==='dc'?'#89a184':'#789c78';
 const cx=Math.round(x/5)*5,cz=Math.round(z/5)*5;
 if(atlas){patch([cx-1300,cz-1300],[cx+1300,cz-1300],[cx+1300,cz+1300],[cx-1300,cz+1300],0,ground)}else if(corridor){landscape(tiles,face);roadway(track,x,z,face)}else if(bridge){
  face([cx-550,0,-550],[cx+550,0,-550],[cx+550,0,550],[cx-550,0,550],'#397894');
 }else for(let a=cx-340;a<cx+340;a+=5)for(let b=cz-340;b<cz+340;b+=5)
  patch([a,b],[a+5,b],[a+5,b+5],[a,b+5],0,ground);
 function polygon(rings,at,tint){
  const vectors=rings.map(r=>r.map(([a,b])=>new T.Vector2(a,b)));
  const triangles=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1));
  const flat=vectors.flat();
  for(const tri of triangles)face(...tri.map(i=>at([flat[i].x,flat[i].y])),null,tint);
 }
 for(const [kind,p] of surfaces)polygon(p,q=>vertex(q,kind==='crosswalk'?.21:.085),kind==='parking'?'#84878c':kind==='water'?'#5c92ab':kind==='crosswalk'?'#eee9da':'#c8c0b1');
 function strip(a,b,width,color,lift){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.01)return;
  const dx=(b[1]-a[1])*width/(2*len),dz=-(b[0]-a[0])*width/(2*len);
  const edge=(t,k)=>[a[0]+(b[0]-a[0])*t+k*dx,a[1]+(b[1]-a[1])*t+k*dz];
  const n=atlas?1:Math.ceil(len/3);
  for(let j=0;j<n;j++)patch(edge(j/n,-1),edge(j/n,1),edge((j+1)/n,1),edge((j+1)/n,-1),lift,color);
 }
 for(const r of roads){
  if(corridor&&r.selected)continue;
  const width=corridor?(r.kind==="S1100"?10:r.kind==="S1630"?6:5):/King|Hope|Marion Barry/.test(r.name)?13:r.kind==='S1710'?2:r.name?7:4;
  for(let i=1;i<r.path.length;i++){
   const a=r.path[i-1],b=r.path[i];
   if(corridor){
    if(distance([x,z],a,b)>335)continue;
    if(r.name==='I- 495'&&a[0]<830&&b[0]<920){drawDeck({a,b,patch:(p,q,r,s,l,c)=>face(...[p,q,r,s].map(([u,v])=>[u,track.at(Math.max(0,u+746))+l,v]),c),face,vertex:([u,v],l)=>[u,track.at(Math.max(0,u+746))+l,v]});continue}
   }
   if(bridge){drawDeck({a,b,patch,face,vertex});continue}
   strip(a,b,r.kind==='S1710'?2:width,r.kind==='S1780'?'#727781':r.kind==='S1710'?'#e5dbb9':'#434e59',.13);
   if(width>10)strip(a,b,.16,'#f8bd5a',.17);
  }
 }
 for(const [id,rings] of walls){
  const seed=parseInt(id.slice(0,4),16)||1, floors=Math.min(60,Number(details.get(id)?.levels)||2+seed%3);
  const color=['#ad634c','#ba886b','#d5bca0','#926356','#c99877','#8f9ba1'][seed%6];
  if(corridor&&Math.hypot(rings[0][0][0]-x,rings[0][0][1]-z)>290)continue;
  const roof=terrainAt(...rings[0][0])+(Number(details.get(id)?.height)||floors*3.35+.45);
  polygon(rings,([a,b])=>[a,roof,b],'#737781');
  for(const ring of rings)for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   if(len<.05)continue;
   const pos=(u,h,off=0)=>[a[0]+u*dx+off*dz/len,h,a[1]+u*dz-off*dx/len];
   function panel(l,r,lo,hi,tint,off=0){face(pos(l,lo,off),pos(r,lo,off),pos(r,hi,off),pos(l,hi,off),tint)}
   panel(0,1,Math.min(terrainAt(...a),terrainAt(...b))-1,roof,color);
   panel(0,1,roof-.3,roof,'#f5ddbd',.04);
   if(distance([x,z],a,b)>175)continue;
   const count=Math.floor(len/2.8);
   for(let k=0;k<count;k++)for(let j=0;j<floors;j++){
    const bottom=roof-2.7-j*3.35;
    for(const off of [-.03,.03]){
     panel((k+.21)/count,(k+.79)/count,bottom,bottom+1.65,'#294556',off);
     panel((k+.16)/count,(k+.84)/count,bottom-.12,bottom,'#f4dec0',off);
     panel((k+.48)/count,(k+.52)/count,bottom,bottom+1.65,'#9da9a3',off*1.25);
    }
   }
  }
 }
 const nodes=indexRoads(roads);
 for(const n of nodes.values()){
  if(n.names.size<2||Math.hypot(n.at[0]-x,n.at[1]-z)>180)continue;
  if(atlas&&signMaps.size>=30)break;
  const [a,b]=n.at,offset=region==='dc'?7:8,xx=a+offset,zz=b-5;
  const y=terrainAt(xx,zz);
  face([xx-.07,y,zz],[xx+.07,y,zz],[xx+.07,y+4,zz],[xx-.07,y+4,zz],'#344552');
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=144;
  const c=canvas.getContext('2d');c.fillStyle='#086144';c.fillRect(0,0,512,144);c.strokeStyle='white';c.lineWidth=5;c.strokeRect(4,4,504,136);
  c.fillStyle='white';c.font='bold 42px sans-serif';c.textAlign='center';
  junctionNames(n).slice(0,2).forEach((name,i)=>c.fillText(name,256,57+59*i,486));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;signMaps.add(map);
  const s=new T.Sprite(new T.SpriteMaterial({map}));s.position.set(xx,y+4,zz);s.scale.set(5,1.4,1);world.add(s);
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
 world.add(new T.Mesh(geom,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})));
}
async function stream(){
 const wanted=tilesAt(x,z,config.size,atlas||bridge||corridor?300:135);
 if(atlas)for(const k of tilesAt(x,z,320,180))if(city.tiles.includes(k))wanted.push('dc:'+k);
 const key=wanted.join('/');
 if(pending||loaded===key||failed)return;
 pending=true;
 try{
  const next=new Map();
  await Promise.all(wanted.map(async k=>{
   if(k.startsWith('dc:')){
    next.set(k,tiles.get(k)??{streets:[],local:await json('../hq2/geography/'+k.slice(3)+'.json')});
    return;
   }
   const file=config.tiles[k];
   const result=tiles.get(k)??(corridor&&file?loadTerrain(await json(base+file)):{streets:file?await json(base+file):[],local:legacy?.tiles.includes(k)?await json('../hq2/geography/'+k+'.json'):null});
   next.set(k,result);
  }));
  tiles=next;rebuild();loaded=key;
 }catch(e){failed=true;$('place').textContent='Tile unavailable · reset';console.error(e)}
 finally{pending=false}
}
const cv=$('map'),g=cv.getContext('2d');
function update(){
 let nearest=Infinity,label='';
 g.fillStyle='#122731';g.fillRect(0,0,360,332);
 function point([a,b]){return [180+(a-x)*1.06,166+(b-z)*1.06]}
 for(const r of roads){
  g.strokeStyle=r.name?'#7595a0':'#455f6c';g.lineWidth=r.name?6:2;g.beginPath();
  r.path.forEach((p,i)=>{
   g.lineTo(...point(p));
   if(i&&r.name){const d=distance([x,z],r.path[i-1],p);if(d<nearest){nearest=d;label=r.name}}
  });g.stroke();
 }
 if(waypoint){
  g.beginPath();g.moveTo(180,166);
  for(const p of guide.path.slice(waypoint))g.lineTo(...point(p));
  g.lineWidth=5;g.strokeStyle='#85ffcc';g.stroke();
 }
 g.save();g.translate(180,166);g.rotate(yaw);g.beginPath();g.moveTo(0,-18);g.lineTo(13,13);g.lineTo(0,7);g.lineTo(-13,13);g.fillStyle='#85ffcc';g.fill();g.restore();
 g.fillStyle='white';g.font='bold 23px sans-serif';g.fillText('N ↑',14,32);
 $('road').textContent=(nearest<12?label:'Near '+label)+'  ·  '+(drive?'Drive':'Walk');
 if(bridge){
  const county=guide.borders.filter(([start])=>x>=start).at(-1)?.[1];
  $('road').textContent='I-495 · '+({'51510':'Virginia',dc:'Washington DC','24033':'Maryland'}[county]);
 }
 $('stats').textContent=bridge?'Estimated deck · '+tiles.size+' tiles':tiles.size+' tiles · '+terrainAt(x,z).toFixed(1)+' m elevation';
 if(corridor&&!exploring){
  const info=track.nearest(x,z);
  const state=({'51510':'Virginia',dc:'Washington DC','24033':'Maryland'}[info.leg.county]);
  $('road').textContent=info.leg.name.replace('I- ','I-')+' · '+state;
  $('stats').textContent=((guide.length-info.s)/1000).toFixed(2)+' km to MLK';
  $('place').textContent=info.s>11920?'Anacostia':info.leg.county==='dc'&&info.s>3500?'Washington DC':info.s>3440?'I-295 North':info.s>1700?'Beltway interchange':'Woodrow Wilson Bridge';
 }
 if(exploring){
  $('place').textContent='Historic Anacostia';
  $('stats').textContent=drive?'Drive · MLK district':'On foot · MLK district';
 }
 if(atlas)$('stats').textContent=rose?'Portland regional roads · flat terrain':'Road study · flat terrain';
 const [lon,lat]=geographicPosition(project,config.origin,x,z);
 $('coords').textContent=lat.toFixed(5)+'  '+lon.toFixed(5);
}
const tour=$('tour');
const guide=bridge||corridor?config.guide:rose?await json('./mlk-portland.json'):region==='dc'?await json('./mlk.json'):null;
let waypoint=0,remaining=0;
function stopTour(label=corridor?'Route tour':bridge?'Bridge tour':rose?'MLK tour · jump to start':'MLK tour'){
 waypoint=0;
 tour.classList.remove('active');
 tour.textContent=label;
}
function aim(){
 const [a,b]=guide.path[waypoint];
 yaw=Math.atan2(a-x,z-b);
 return Math.hypot(a-x,b-z);
}
if(guide){
 tour.hidden=false;stopTour();
 tour.onclick=()=>{
  if(pending||failed)return;
  if(waypoint)return stopTour();
  if(corridor){
   if(exploring){exploring=false;[x,z]=guide.path[start]}
   const here=track.nearest(x,z);
   if(here.s>=guide.length-.1)[x,z]=guide.path[start];
   const position=track.nearest(x,z);
   waypoint=position.index+1;remaining=guide.length-position.s;
  }else{
   if(rose){
    const first=guide.path[0],last=guide.path.at(-1);
    if(Math.hypot(x-last[0],z-last[1])<Math.hypot(x-first[0],z-first[1]))guide.path.reverse();
   }
   [x,z]=guide.path[0];waypoint=1;remaining=guide.length;
  }
  aim();pitch=-.06;
  if(!drive)toggle();
  tour.classList.add('active');
  tour.textContent='Stop · '+Math.ceil(remaining)+' m';
  stream();
 };
}
function follow(budget){
 while(waypoint&&budget>0){
  const d=aim(),step=Math.min(budget,d,.2);
  const next=step===d?guide.path[waypoint]:[x+Math.sin(yaw)*step,z-Math.cos(yaw)*step];
  if((rose&&!config.tiles[Math.floor(next[0]/config.size)+'_'+Math.floor(next[1]/config.size)])||(bridge&&!onDeck(next,guide.path,drive?.88:.32))||blocked(next,buildings,drive?.88:.32))return stopTour('Blocked · retry');
  [x,z]=next;
  budget-=step;remaining-=step;
  if(step===d&&++waypoint===guide.path.length){
   if(corridor){exploring=true;if(drive)toggle()}
   return stopTour(rose?'MLK tour · return trip':'Finished · replay');
  }
 }
 tour.textContent='Stop · '+Math.ceil(remaining)+' m';
}
function toggle(){velocity=0;drive=!drive;$('mode').textContent=drive?'Walk':'Drive'}
$('mode').onclick=toggle;
$('reset').onclick=()=>{velocity=0;failed=false;exploring=false;stopTour();[x,z,yaw]=spawn;pitch=-.06;stream()};
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(!e.repeat&&e.key.toLowerCase()==='v')toggle()});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{keys.clear();velocity=0});
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.k);
}
const view=renderer.domElement;
let drag;
view.onpointerdown=e=>{drag=e.pointerId;view.setPointerCapture(drag)};
view.onlostpointercapture=()=>drag=null;
view.onpointermove=e=>{if(drag===e.pointerId){yaw+=e.movementX*.004;pitch=T.MathUtils.clamp(pitch-e.movementY*.004,-1,.85)}};
let prev=0,tick=0,pressed=false;
function frame(now){
 const dt=Math.min(.06,(now-prev)/1000);prev=now;
 if(document.querySelector('dialog[open]')){keys.clear();requestAnimationFrame(frame);return}
 const pad=navigator.getGamepads?.()?.find(Boolean),axis=i=>Math.abs(pad?.axes[i]||0)>.14?pad.axes[i]:0;
 if(pad?.buttons[0]?.pressed&&!pressed)toggle();pressed=!!pad?.buttons[0]?.pressed;
 const key=(a,b)=>Number(keys.has(a)||keys.has(b));
 yaw+=(key('d','arrowright')-key('a','arrowleft')+axis(0)+axis(2))*dt*1.85;

 const speed=drive?(atlas?25:corridor?28:bridge?22:12):keys.has('shift')?5:2.8;
 const throttle=T.MathUtils.clamp(key('w','arrowup')-key('s','arrowdown')-axis(1),-1,1);
 velocity=drive?velocity+T.MathUtils.clamp(throttle*speed-velocity,-dt*14,dt*10):throttle*speed;
 if(waypoint&&!throttle)velocity=0;
 const ds=velocity*dt;
 if(waypoint&&(ds||drag!=null||key('d','arrowright')||key('a','arrowleft')||axis(0)||axis(2)))stopTour();
 if(waypoint&&!failed&&!pending&&loaded===tilesAt(x,z,config.size,atlas||bridge||corridor?300:135).join('/'))follow(dt*speed*rate);
 if(ds&&!failed&&!pending&&loaded){
  const steps=Math.ceil(Math.abs(ds)/.2);
  for(let i=0;i<steps;i++){
   const a=x+Math.sin(yaw)*ds/steps,b=z-Math.cos(yaw)*ds/steps;
   if(exploring){
    const [gx,gz]=guide.path.at(-1);
    if(Math.abs(a-gx)>220||Math.abs(b-gz)>220)break;
   }
   if(atlas&&!config.tiles[Math.floor(a/config.size)+'_'+Math.floor(b/config.size)])break;
   if(a<config.bounds[0]||b<config.bounds[1]||a>config.bounds[2]||b>config.bounds[3]||(bridge&&!onDeck([a,b],guide.path,drive?.88:.32))||(corridor&&!exploring&&track.nearest(a,b).distance>(drive?3.9:4.5))||blocked([a,b],buildings,drive?.88:.32))break;
   x=a;z=b;
  }
 }
 stream();
 const here=corridor?track.nearest(x,z):null;
 const floor=corridor&&(!exploring||here.distance<5)?here.height:terrainAt(x,z);
 cam.position.set(x,floor+(drive?2.12:1.85),z);cam.rotation.set(pitch,-yaw,0,'YXZ');
 tickMarker?.();
 if(now-tick>120){tick=now;update()}
 renderer.render(scene,cam);requestAnimationFrame(frame);
}
await stream();
if(!failed)$('place').textContent=config.name;
document.body.dataset.app=ctx.app;
requestAnimationFrame(frame);
