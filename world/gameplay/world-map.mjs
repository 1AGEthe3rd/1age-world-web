// Shared north-up map in scene-local meters. No external map service, GPS or inferred road links.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finitePoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export function mapProject(point,view){return [(point[0]-view.x)*view.scale+view.width/2,(point[1]-view.z)*view.scale+view.height/2];}
export function mapUnproject(point,view){return [(point[0]-view.width/2)/view.scale+view.x,(point[1]-view.height/2)/view.scale+view.z];}
export function zoomMap(view,factor,anchor=[view.width/2,view.height/2]){
 const old=mapUnproject(anchor,view),scale=clamp(view.scale*factor,.035,5);
 return {...view,scale,x:old[0]-(anchor[0]-view.width/2)/scale,z:old[1]-(anchor[1]-view.height/2)/scale};
}
export function panMap(view,dx,dz){return {...view,x:view.x-dx/view.scale,z:view.z-dz/view.scale};}
export function mapHeading(heading,forward='negative-z'){return Math.atan2(Math.sin(heading)*(forward==='positive-z'?1:-1),-Math.cos(heading)*(forward==='positive-z'?1:-1));}
export function makeMapLayer({roads=[],polygons=[],markers=[]}={}){
 const paths=roads.filter(r=>Array.isArray(r.points)&&r.points.length>=2&&r.points.every(finitePoint)).map(r=>({points:r.points,kind:r.kind||'road',width:Number.isFinite(r.width)?clamp(r.width,.4,50):3,preview:!!r.preview}));
 const shapes=polygons.filter(p=>Array.isArray(p.rings)&&p.rings.length&&p.rings.every(r=>Array.isArray(r)&&r.length>=4&&r.every(finitePoint))).map(p=>({rings:p.rings,kind:p.kind||'building'}));
 return {roads:paths,polygons:shapes,markers:markers.filter(m=>finitePoint(m.point)&&typeof m.label==='string')};
}
export function createWorldMap({button,host=document.body,title='World map',onInput=()=>{},onToggle=()=>{},getStatus=()=>'',credit='© OpenStreetMap contributors · ODbL',initialScale=.8}){
 if(!button)throw Error('Map toggle required');
 const panel=document.createElement('section');panel.className='world-map-panel';panel.id=button.id+'-panel';panel.hidden=true;panel.setAttribute('aria-label',title);
 const header=document.createElement('div');header.className='world-map-header';
 const name=document.createElement('strong');name.textContent=title;header.append(name);
 function control(label,text,fn){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.textContent=text;b.addEventListener('click',()=>{onInput();fn();});header.append(b);return b;}
 const canvas=document.createElement('canvas');canvas.className='world-map-canvas';canvas.setAttribute('aria-label','North-up interactive map of the virtual environment. Drag to pan, pinch or use zoom buttons. Tap to set a straight-line waypoint.');canvas.tabIndex=0;
 const ctx=canvas.getContext('2d');
 const status=document.createElement('div');status.className='world-map-status';
 const footer=document.createElement('div');footer.className='world-map-credit';footer.textContent=credit;
 let view={x:0,z:0,scale:initialScale,width:1,height:1},pose=null,following=true,waypoint=null,opened=false,available=true,dirty=true,lastDraw=-Infinity;
 const layers=new Map(),pointers=new Map();let gesture=null,moved=false;
 function mark(){dirty=true;if(opened)draw(true);}
 function zoom(factor,anchor){view=zoomMap(view,factor,anchor);if(anchor)following=false;mark();}
 control('Zoom map in','+',()=>zoom(1.5));control('Zoom map out','−',()=>zoom(1/1.5));
 const follow=control('Center map on player','◎',()=>{following=true;if(pose){view.x=pose.x;view.z=pose.z;}mark();});
 control('Clear map waypoint','×',()=>{waypoint=null;mark();});
 panel.append(header,canvas,status,footer);host.append(panel);
 button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');
 function setOpen(next){
  next=!!next&&available;if(next===opened)return;
  opened=next;panel.hidden=!next;button.setAttribute('aria-expanded',String(next));button.textContent=next?'Hide map':'Map';button.setAttribute('aria-label',next?'Hide map':'Show map');
  pointers.clear();gesture=null;moved=false;onInput();onToggle(next);
  if(next){following=true;if(pose){view.x=pose.x;view.z=pose.z;}mark();}
 }
 button.addEventListener('click',()=>setOpen(!opened));button.setAttribute('aria-label','Show map');
 function setAvailable(next){next=!!next;if(next===available)return;available=next;if(!next)setOpen(false);button.hidden=!next;}
 function setLayer(key,layer){layers.set(key,makeMapLayer(layer));dirty=true;}
 function updatePose(next,now=performance.now()){
  if(!next||![next.x,next.z,next.heading].every(Number.isFinite))return;
  pose={...next};if(following){view.x=pose.x;view.z=pose.z;}if(opened)draw(false,now);
 }
 function local(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
 function midpoint(a,b){return [(a[0]+b[0])/2,(a[1]+b[1])/2];}
 function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();onInput();canvas.setPointerCapture(e.pointerId);
  if(!pointers.size)moved=false;pointers.set(e.pointerId,local(e));const a=[...pointers.values()];
  if(a.length===1)gesture={last:a[0],start:a[0]};else if(a.length===2){gesture={mid:midpoint(...a),distance:distance(...a)};moved=true;}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,local(e));const a=[...pointers.values()];
  if(a.length===1&&gesture?.last){
   const d=distance(a[0],gesture.start);if(d>4||moved){moved=true;following=false;view=panMap(view,a[0][0]-gesture.last[0],a[0][1]-gesture.last[1]);mark();}gesture.last=a[0];
  }else if(a.length===2){const mid=midpoint(...a),d=distance(...a);if(gesture?.mid&&gesture.distance>3){view=panMap(view,mid[0]-gesture.mid[0],mid[1]-gesture.mid[1]);view=zoomMap(view,d/gesture.distance,mid);following=false;mark();}gesture={mid,distance:d};moved=true;}
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
  if(!pointers.has(e.pointerId))return;const p=local(e);pointers.delete(e.pointerId);
  if(event==='pointerup'&&!moved&&!pointers.size){waypoint=mapUnproject(p,view);mark();}
  const a=[...pointers.values()];gesture=a.length===1?{last:a[0],start:a[0]}:a.length===2?{mid:midpoint(...a),distance:distance(...a)}:null;
 });
 canvas.addEventListener('wheel',e=>{e.preventDefault();onInput();zoom(Math.exp(clamp(-e.deltaY*.0015,-.7,.7)),local(e));},{passive:false});
 canvas.addEventListener('keydown',e=>{if(['+','=','-','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.key)){e.preventDefault();e.stopPropagation();onInput();if(e.key==='+'||e.key==='=')zoom(1.5);else if(e.key==='-')zoom(1/1.5);else if(e.key==='Home'){following=true;mark();}else{following=false;view=panMap(view,e.key==='ArrowLeft'?40:e.key==='ArrowRight'?-40:0,e.key==='ArrowUp'?40:e.key==='ArrowDown'?-40:0);mark();}}});
 const observer=new ResizeObserver(()=>{if(opened)mark();});observer.observe(canvas);
 function path(points){for(let i=0;i<points.length;i++){const [x,y]=mapProject(points[i],view);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}}
 function visible(points){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const [x,z] of points){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z);}const h=view.width/(2*view.scale),v=view.height/(2*view.scale);return r>=view.x-h-20&&l<=view.x+h+20&&b>=view.z-v-20&&t<=view.z+v+20;}
 function draw(force=false,now=performance.now()){
  if(!opened||!ctx||(!force&&!dirty&&now-lastDraw<100))return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const ratio=Math.min(devicePixelRatio||1,2);const pw=Math.round(w*ratio),ph=Math.round(h*ratio);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  view.width=w;view.height=h;if(following&&pose){view.x=pose.x;view.z=pose.z;}ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle='#18282b';ctx.fillRect(0,0,w,h);
  for(const layer of layers.values())for(const p of layer.polygons){if(p.kind==='building'&&view.scale<.16)continue;if(!visible(p.rings[0]))continue;ctx.beginPath();for(const ring of p.rings){path(ring);ctx.closePath();}ctx.fillStyle=p.kind==='water'?'#375f78':p.kind==='park'?'#395844':'#415058';ctx.fill('evenodd');}
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const layer of layers.values())for(const r of layer.roads){if(!visible(r.points))continue;const major=['motorway','trunk','primary','secondary'].includes(r.kind);if(view.scale<.12&&!major)continue;ctx.beginPath();path(r.points);ctx.strokeStyle=r.preview?'#9c987d':major?'#c2c8c1':'#859394';ctx.lineWidth=Math.max(major?1.5:1,Math.min(18,r.width*view.scale));ctx.setLineDash(r.preview?[4,4]:[]);ctx.stroke();}ctx.setLineDash([]);
  for(const layer of layers.values())for(const m of layer.markers){const [x,y]=mapProject(m.point,view);if(x<-8||x>w+8||y<-8||y>h+8)continue;ctx.fillStyle='#f3c974';ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();if(view.scale>.3){ctx.font='10px system-ui';ctx.fillStyle='#e8e9e1';ctx.fillText(m.label.slice(0,38),x+6,y-5);}}
  if(waypoint){const [x,y]=mapProject(waypoint,view);ctx.strokeStyle='#e6bcff';ctx.lineWidth=1.5;if(pose){const [px,py]=mapProject([pose.x,pose.z],view);ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);}ctx.fillStyle='#e6bcff';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();}
  if(pose){const [x,y]=mapProject([pose.x,pose.z],view);if(x>=-12&&x<=w+12&&y>=-12&&y<=h+12){ctx.save();ctx.translate(x,y);ctx.rotate(mapHeading(pose.heading,pose.forward));ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,7);ctx.lineTo(0,3);ctx.lineTo(-7,7);ctx.closePath();ctx.fillStyle='#ffffff';ctx.strokeStyle='#0c1519';ctx.lineWidth=2.5;ctx.stroke();ctx.fill();ctx.restore();}canvas.dataset.playerX=String(pose.x);canvas.dataset.playerZ=String(pose.z);canvas.dataset.heading=String(pose.heading);}
  ctx.font='bold 12px system-ui';ctx.fillStyle='#fff';ctx.fillText('N ↑',9,17);const step=10**Math.floor(Math.log10(60/view.scale));const px=step*view.scale;ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(9,h-12);ctx.lineTo(9+px,h-12);ctx.stroke();ctx.font='10px system-ui';ctx.fillText(step>=1000?step/1000+' km':step+' m',9,h-17);
  follow.setAttribute('aria-pressed',String(following));canvas.dataset.scale=String(view.scale);canvas.dataset.centerX=String(view.x);canvas.dataset.centerZ=String(view.z);canvas.dataset.layerCount=String(layers.size);
  const dist=pose&&waypoint?Math.round(Math.hypot(waypoint[0]-pose.x,waypoint[1]-pose.z)):null;
  status.textContent=(following?'Following player':'Free map view')+(dist!==null?' · Waypoint '+dist+' m straight line':'')+(getStatus()?' · '+getStatus():'');dirty=false;lastDraw=now;
 }
 return {get open(){return opened;},setOpen,setAvailable,setLayer,updatePose,refresh:mark,dispose(){observer.disconnect();panel.remove();},get layerCount(){return layers.size;}};
}
