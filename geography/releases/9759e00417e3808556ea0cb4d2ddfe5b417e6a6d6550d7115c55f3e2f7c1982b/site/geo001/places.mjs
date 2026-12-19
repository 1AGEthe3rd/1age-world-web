import {schools,arrival} from './education.mjs';
import * as T from '../space/shared/three.module.js';
const $=id=>document.getElementById(id);
const dialog=$('locations'),select=$('locations-list');
let mediaUrl=null,epoch=0;
let disposeView;
function panorama(image,parent){
 const button=text(parent,'button','Explore 360°');
 button.type='button';
 button.onclick=()=>{
  if(disposeView){disposeView();return}
  if(!image.naturalWidth||Math.abs(image.naturalWidth/image.naturalHeight-2)>.05){
   $('message').textContent='Choose a 2∶1 equirectangular image for 360° viewing.';return;
  }
  let renderer;
  try{renderer=new T.WebGLRenderer()}catch{
   $('message').textContent='360° unavailable on this device. Flat preview retained.';return;
  }
  const canvas=renderer.domElement,scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1.5,.1,5);
  renderer.setSize(600,400,false);
  canvas.style.cssText='position:static;width:100%;height:auto;touch-action:none;display:block';
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Panorama. Drag or use arrow keys to look around.');
  const texture=new T.Texture(image);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
  const sphere=new T.SphereGeometry(2,48,32);sphere.scale(-1,1,1);
  const material=new T.MeshBasicMaterial({map:texture});
  scene.add(new T.Mesh(sphere,material));
  let yaw=0,pitch=0,x,y;
  function move(dx,dy){
   yaw+=dx;pitch=Math.max(-1.55,Math.min(1.55,pitch+dy));
   camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera);
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY};
  canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return;
   move((e.clientX-x)*.009,(e.clientY-y)*.009);x=e.clientX;y=e.clientY;
  };
  canvas.onkeydown=e=>{
   const delta={ArrowLeft:[.2,0],ArrowRight:[-.2,0],ArrowUp:[0,.2],ArrowDown:[0,-.2]}[e.key];
   if(delta){e.preventDefault();e.stopPropagation();move(...delta)}
  };
  image.hidden=true;image.after(canvas);button.textContent='Flat preview';
  disposeView=()=>{
   disposeView=null;canvas.remove();image.hidden=false;button.textContent='Explore 360°';
   sphere.dispose();material.dispose();texture.dispose();renderer.dispose();renderer.forceContextLoss();
  };
  move(0,0);canvas.focus();
 };
}
function clearMedia(){
 disposeView?.();
 epoch++;$('media').replaceChildren();
 if(mediaUrl)URL.revokeObjectURL(mediaUrl);
 mediaUrl=null;
}
async function mediaDB(action,key,value){
 const db=await new Promise((ok,fail)=>{
  const open=indexedDB.open('geo-studio-1',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('media');
  open.onsuccess=()=>ok(open.result);
  open.onerror=()=>fail(open.error);
 });
 try{return await new Promise((ok,fail)=>{
  const tx=db.transaction('media',action==='get'?'readonly':'readwrite');
  const store=tx.objectStore('media');
  const req=action==='put'?store.put(value,key):store[action](key);
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>fail(tx.error);
 })}finally{db.close()}
}
async function prepare(file){
 if(!file||!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(file.type)||file.size>25*1024*1024)
  throw Error('Choose a JPEG, PNG, WebP, MP4 or WebM up to 25 MB.');
 if(file.type.startsWith('video'))return file;
 const image=await createImageBitmap(file);
 const scale=Math.min(1,1600/Math.max(image.width,image.height));
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale));
 c.getContext('2d').drawImage(image,0,0,c.width,c.height);image.close();
 return new Promise((ok,fail)=>c.toBlob(blob=>blob?ok(blob):fail(Error('Image conversion failed.')),'image/webp',.85));
}
function text(parent,tag,value){
 const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;
}
export async function places(params,app){
 const res=await fetch('./places.json');
 if(!res.ok)throw Error('Cannot load locations');
 const {records}=await res.json();
 const id=params.get('place');
 const original=new Set(records.map(r=>r.id));
 async function expand(){
  if(records.length===original.size)records.push(...(await schools()).filter(r=>!original.has(r.id)));
  $('schools').textContent='School index loaded';
 }
 if(id&&!original.has(id))await expand();
 const candidate=records.find(r=>r.id===id);
 if(candidate&&!candidate.spawn)await arrival(candidate);
 const active=candidate?.spawn?candidate:null;
 $('schools').onclick=async()=>{await expand();populate()};
 const record=()=>records.find(r=>r.id===select.value);
 const key=r=>app+'/'+r.id;
 function populate(){
  const term=$('lookup').value.toLowerCase().trim();
  const list=records.filter(r=>[r.name,r.address,r.category,r.kind,r.hbcu?'HBCU':''].join(' ').toLowerCase().includes(term));
  const shown=list.slice(0,250);if(list.includes(active)&&!shown.includes(active))shown.unshift(active);
  $('matches').textContent=list.length>250?'Showing first 250 of '+list.length+' · refine search':list.length+' results';
  select.replaceChildren(...shown.map(r=>new Option(r.name,r.id)));
  if(list.includes(active))select.value=active.id;
  render();
 }
 async function render(){
  clearMedia();
  const token=epoch,r=record(),card=$('details');
  card.replaceChildren();$('visit').disabled=!r;$('studio').hidden=!r;
  $("caption").value="";$("evidence").value="";$("change").selectedIndex=0;
  $('asset').value='';$('permission').checked=false;$('creditline').value='';$('message').textContent='';
  if(!r){text(card,'p','No matching places.');return}
  text(card,'small',[r.category||r.kind,r.hbcu?'HBCU':'',r.vintage].filter(Boolean).join(' · '));
  text(card,'h2',r.name);
  if(r.address)text(card,'p',r.address);
  text(card,'p',r.status);
  const venuePaths={'hq1-northleftchef':{app:'nlc',url:'https://northleftchef.com/'},'hq1-nnb-gym':{app:'nnb',url:'https://nonamebesuto.com/suite-2021-space.html'}};
  const venue=Object.hasOwn(venuePaths,r.id)?venuePaths[r.id]:null;
  if(venue&&active?.id===r.id){
   const entry=text(card,'a','Enter '+r.name+' · virtual venue');
   const target=new URL(venue.url);
   entry.href=target.href;
   if(app===venue.app&&location.origin===target.origin&&window.parent!==window){entry.target='_self'}else{entry.target='_blank';entry.rel='noopener noreferrer'}
   text(card,'small','Application entrance link; physical doorway not surveyed.');
  }
  for(const m of r.media||[]){
   const show=text(card,'button','View '+m.kind);
   show.onclick=()=>{
    if(token!==epoch||show.disabled)return;
    show.disabled=true;
    const el=document.createElement(m.kind==='video'?'video':'img');
    el.controls=true;el.preload='metadata';el.style.maxWidth='100%';el.alt=m.credit;
    el.onerror=()=>{show.disabled=false;el.remove();$('message').textContent='Shared media unavailable.'};
    el.src='./'+m.path;card.append(el);text(card,'small',m.credit);
    if(m.kind==='360')panorama(el,card);
   };
  }
  const today=new Date().toISOString().slice(0,10);
  for(const item of r.updates||[]){
   if(item.checked>today||item.expires<today)continue;
   text(card,'p',item.kind+' · '+item.label);
   text(card,'small','Reviewed '+item.checked+' · through '+item.expires+' ');
   for(const [url,label] of [[item.source,'Evidence'],[item.link,'Open '+item.kind]]){
    if(!url||!url.startsWith('https://'))continue;
    const a=text(card,'a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
   }
  }
  const note=text(card,'p','Checking street coverage…');
  $('visit').disabled=true;
  if(!r.spawn)try{await arrival(r)}catch{note.textContent='Road tile unavailable'}
  if(token!==epoch)return;
  $('visit').disabled=!r.spawn;
  note.textContent=r.spawn?'Street arrival is '+r.offset+' m from the reference point.':'Directory only · '+r.coords[1]+', '+r.coords[0];
  for(const [url,label] of [[r.source,'Source'],[r.website,'Institution'],[r.careers,'Official careers']]){
   if(!url||new URL(url).protocol!=='https:')continue;
   const a=text(card,'a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  }
  try{
   const item=await mediaDB('get',key(r));
   if(token!==epoch||!item)return;
   const preview=document.createElement(item.blob.type.startsWith('video')?'video':'img');
   mediaUrl=URL.createObjectURL(item.blob);preview.controls=true;preview.preload='metadata';preview.src=mediaUrl;
   $('media').append(preview);text($('media'),'p',item.kind+' · '+item.credit);
   const remove=text($('media'),'button','Remove local media');
   remove.onclick=async()=>{await mediaDB('delete',key(r));render()};
   if(item.kind==="360° reference"&&preview.tagName==="IMG")panorama(preview,$("media"));
  }catch{if(token===epoch)$('message').textContent='Local storage unavailable.'}
 }
 $('save-media').onclick=async()=>{
  const r=record(),credit=$('creditline').value.trim(),kind=$('kind').value;
  if(!r||!credit||!$('permission').checked){$('message').textContent='Enter the credit and confirm usage rights.';return}
  try{
   const blob=await prepare($('asset').files[0]);
   await mediaDB('put',key(r),{blob,credit,kind,id:r.id,coords:r.coords,permission:'user-attested',saved:new Date().toISOString()});
   if(record()===r)render();
  }catch(e){$('message').textContent=e.message}
 };
 $('export-brief').onclick=()=>{
  const r=record();
  const brief={location:r.id,name:r.name,coords:r.coords,source:r.source,service:$('service').value,stage:'Internal proposal only',authorization:'Not verified',created:new Date().toISOString()};
  download("studio-brief.json",brief);
 };
 function download(filename,brief){
  const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(new Blob([JSON.stringify(brief,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 const open=()=>{if(dialog.open)return;$('lookup').value='';dialog.showModal();populate()};
 $('request-update').onclick=()=>{
  const r=record(),label=$('caption').value.trim();
  let source;
  try{
   source=new URL($('evidence').value);
   if(!label||source.protocol!=='https:'||source.username||source.password)throw Error();
  }catch{$('message').textContent='Provide a description and a public HTTPS source.';return}
  if(!r)return;
  const request={location:r.id,kind:$('change').value,label,source:source.href,stage:'pending',created:new Date().toISOString()};
  download('location-request.json',request);
 };
 $('directory').onclick=open;
 $('lookup').oninput=populate;select.onchange=render;
 $('visit').onclick=()=>{const r=record();params.set('region',r.region);params.delete('start');params.set('place',r.id);location.search=params};
 $('close-places').onclick=()=>dialog.close();dialog.onclose=clearMedia;
 return {active,open};
}
export function marker(scene,camera,canvas,point,name,open){
 const group=new T.Group();scene.add(group);
 const label=document.createElement('canvas');label.width=768;label.height=144;
 const c=label.getContext('2d');c.fillStyle='#082734';c.fillRect(0,0,768,144);
 c.fillStyle='#8bf5c8';c.font='600 28px system-ui';c.fillText('LOCATION  /  VIEW DETAILS',26,44);
 c.fillStyle='white';c.font='bold 45px system-ui';c.fillText(name,26,111,710);
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));
 sign.renderOrder=5;
 const post=new T.Mesh(new T.CylinderGeometry(.07,.07,1,8),new T.MeshBasicMaterial({color:'#2b9979'}));
 group.position.set(point.x,0,point.z);group.add(sign,post);
 const ray=new T.Raycaster();
 canvas.addEventListener('click',e=>{
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-2*(e.clientY-r.top)/r.height),camera);
  if(ray.intersectObject(sign).length)open();
 });
 return ()=>{
  const d=Math.hypot(camera.position.x-point.x,camera.position.z-point.z);
  const w=Math.min(60,Math.max(2.6,d*.55)),h=2.1+w*.09;
  sign.position.y=h;sign.scale.set(w,w*144/768,1);post.position.y=h/2;post.scale.y=h;
 };
}
