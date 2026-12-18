import * as T from '../../space/shared/three.module.js';
import {createSignRenderer} from '../../world/gameplay/highway-sign-renderer.mjs';
import {exitReviewLines,boardReviewLines} from './highway-sign-review.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),scene=new T.Scene(),root=new T.Group();scene.add(root);
scene.background=new T.Color(0x20333c);scene.add(new T.HemisphereLight(0xe9f4ff,0x7b8077,2));
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));stage.append(renderer.domElement);
const camera=new T.PerspectiveCamera(48,1,.1,200000),target=new T.Vector3();let bundle=null,visible=[],mode='model',distance=28,signs=null;
const colors={exits:0xf1c96d,signs:0x94d5a3,gantries:0x99a8d5,boards:0xf5a965};
function draw(){if(mode==='map'){camera.position.set(target.x,distance,target.z+distance*.001);}else camera.position.set(0,8,distance);camera.lookAt(target);renderer.render(scene,camera);}
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
function clear(){signs?.dispose();signs=null;for(const m of [...root.children]){m.geometry.dispose();m.material.dispose();root.remove(m);}}
function label(r){return [r.number?'Exit '+r.number:null,r.destination,r.legend,r.name,r.route,r.crosses,r.assetId,r.bridgeId].filter(Boolean).join(' · ')||'Source '+r.id;}
function selected(){return visible.find(r=>String(r.id)===$('record').value);}
function describe(){const r=selected();$('details').textContent=r?label(r)+' · source ID '+r.id+' · '+(r.coordinates??[]).map(n=>n.toFixed(6)).join(', ')+' · inventory position only. Actual face direction and clearance unverified.':'';}
function map(focus=false){clear();mode='map';const kind=$('kind').value;const geo=new T.BufferGeometry().setFromPoints(visible.map(r=>new T.Vector3(r.point[0],0,r.point[1])));root.add(new T.Points(geo,new T.PointsMaterial({color:colors[kind],size:5,sizeAttenuation:false})));const r=selected();if(r){const p=new T.BufferGeometry().setFromPoints([new T.Vector3(r.point[0],1,r.point[1])]);root.add(new T.Points(p,new T.PointsMaterial({color:0xffffff,size:11,sizeAttenuation:false})));}const b=new T.Box3().setFromObject(root);if(focus&&r){target.set(r.point[0],0,r.point[1]);distance=600;}else if(!b.isEmpty()){b.getCenter(target);const s=b.getSize(new T.Vector3());distance=Math.max(200,s.z,s.x/Math.max(.2,camera.aspect))*1.4;}else{target.set(0,0,0);distance=20000;}describe();draw();}
function model(){clear();mode='model';target.set(0,4,0);distance=28;const kind=$('kind').value,r=selected();signs=createSignRenderer(T,scene);
 if(kind==='exits'&&r){signs.gantry();signs.panel({lines:exitReviewLines(r)});$('status').textContent='Illustrative exit panel from published exit description, not exact sign legend or placement.';}
 else if(kind==='boards'){signs.gantry();signs.panel({kind:'message',width:14,lines:boardReviewLines()});$('status').textContent='Live unavailable · no invented travel times.';}
 else if(kind==='gantries'&&r){signs.gantry();$('status').textContent='Illustrative support geometry; actual inventory dimensions not applied.';}
 else {$('status').textContent='Sign legend is displayed as source text only; sign type, color, exact face and support require verification.';}
 describe();draw();
}
function filter(){const kind=$('kind').value,q=$('search').value.trim().toLowerCase();visible=(bundle?.layers[kind]??[]).filter(r=>!q||label(r).toLowerCase().includes(q));$('record').replaceChildren(...visible.slice(0,1000).map(r=>new Option(label(r).slice(0,160),String(r.id))));$('status').textContent=visible.length+' matching inventory records; first 1,000 selectable. No verified sign placement.';map();}
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>60e6)throw Error('File too large');const d=JSON.parse(await f.text());if(d.type!=='HQ1HighwaySignReview'||d.version!==1||d.reviewOnly!==true||d.liveConnected!==false||d.projection!=='EPSG:32610')throw Error('Invalid sign inventory');for(const k of Object.keys(colors)){const rows=d.layers?.[k];if(!Array.isArray(rows)||rows.length>30000||rows.some(r=>!Array.isArray(r.point)||r.point.length!==2||!r.point.every(Number.isFinite)||!Array.isArray(r.coordinates)||r.coordinates.length!==2||!r.coordinates.every(Number.isFinite)))throw Error('Invalid '+k);}bundle=d;filter();}catch(err){bundle=null;visible=[];clear();$('record').replaceChildren();$('status').textContent='Unavailable: '+err.message;draw();}};
$('kind').onchange=filter;$('search').onchange=filter;$('record').onchange=()=>mode==='model'?model():map(true);$('map').onclick=()=>map();$('zoom').onclick=()=>map(true);$('model').onclick=model;new ResizeObserver(resize).observe(stage);resize();$('kind').value='boards';model();
