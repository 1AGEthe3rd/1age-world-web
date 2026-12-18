import * as T from '../../space/shared/three.module.js';
import {stationModelPlans} from './max-station-models.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),status=$('status');
const scene=new T.Scene();scene.background=new T.Color(0xb7cbd0);
scene.add(new T.HemisphereLight(0xeaf6ff,0x8c8971,2.2));const sun=new T.DirectionalLight(0xffe6c9,2.3);sun.position.set(40,65,25);scene.add(sun);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));stage.append(renderer.domElement);
const camera=new T.PerspectiveCamera(48,1,.1,1500),root=new T.Group();scene.add(root);
let data=null,plans=[],angle=.6,distance=110,tilt=.65,target=new T.Vector3(0,2,0);
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.85});
function box(g,x,y,z,w,h,d,color){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);g.add(m);return m;}
function clear(){root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});root.clear();}
function draw(){camera.position.set(target.x+Math.sin(angle)*distance, target.y+distance*tilt,target.z+Math.cos(angle)*distance);camera.lookAt(target);renderer.render(scene,camera);}
function resize(){renderer.setSize(Math.max(1,stage.clientWidth),Math.max(1,stage.clientHeight));camera.aspect=stage.clientWidth/Math.max(1,stage.clientHeight);camera.updateProjectionMatrix();draw();}
new ResizeObserver(resize).observe(stage);
function surface(parent,poly,c,y){const rings=poly.map(r=>r.map(p=>new T.Vector2(p[0]-c[0],-(p[1]-c[1]))));const s=new T.Shape(rings[0]);for(const r of rings.slice(1))s.holes.push(new T.Path(r));const mesh=new T.Mesh(new T.ShapeGeometry(s),new T.MeshBasicMaterial({color:y>.015?0x9eaa99:0xa9a08e,side:T.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.y=y;parent.add(mesh);}
function roof(group,plan){const {length:l,width:w,height:h,roof}=plan.shelter;
 if(roof==='sloped'){const m=box(group,0,h+.08,0,w+.45,.14,l+.6,plan.colors.roof);m.rotation.z=.09;}
 else{for(const side of [-1,1]){const m=box(group,side*w*.25,h+.1,0,w*.56,.14,l+.6,plan.colors.roof);m.rotation.z=side*-.15;}}
}
function platform(parent,plan,p){
 const g=new T.Group();g.position.set(p.center[0]-plan.center[0],0,p.center[1]-plan.center[1]);g.rotation.y=plan.heading;parent.add(g);
 const {length:l,width:w,height:h}=plan.dimensions, s=plan.shelter;
 box(g,0,h/2,0,w,h,l,plan.colors.platform);
 // Review edge bands, not surveyed tactile or accessibility features.
 for(const side of plan.layout==='center-platform'?[-1,1]:[p.direction==='northbound'?1:-1])box(g,side*(w/2-.18),h+.015,0,.3,.03,l-.6,0xdacaa2);
 const shelter=new T.Group();shelter.position.y=h;g.add(shelter);roof(shelter,plan);
 for(const z of [-s.length*.42,0,s.length*.42])for(const x of [-s.width*.42,s.width*.42])box(shelter,x,s.height/2,z,.13,s.height,.13,plan.colors.shelter);
 for(const z of [-4,4]){box(shelter,-.45,.46,z,1.4,.11,2.1,0x77736b);for(const dz of [-.75,.75])box(shelter,-.45,.22,z+dz,.12,.44,.15,0x4b5353);}
 box(g,0,1.45,-l*.37,.15,2.9,.15,plan.colors.shelter);box(g,0,2.65,-l*.37,.85,.55,.15,0x793d37);
 if(plan.layout==='split-platforms'){
  const side=p.direction==='northbound'?-1:1;
  for(let z=-l*.44;z<=l*.44;z+=3)box(g,side*(w/2-.15),h+.55,z,.09,1.1,.09,0x485052);
  box(g,side*(w/2-.15),h+1.05,0,.09,.08,l*.88,0x485052);
 }else{
  // Original rain-garden cue, deliberately not a reproduction of commissioned art.
  const garden=new T.Group();garden.position.set(w/2+2.5,0,8);g.add(garden);
  box(garden,0,.08,0,2.5,.16,6,0x698764);
  for(const z of [-2,-.5,1,2.4])box(garden,0,.38,z,.65,.6,.55,0x547d4e);
 }
}
function build(plan){
 clear();const c=plan.center;
 const select=k=>{const ids=new Set(plan.nearby[k]??[]);return (data.layers[k]?.records??[]).filter(r=>ids.has(r.id));};
 // Footprints only: no invented surrounding building heights.
 for(const r of select('buildings'))for(const p of r.polygons)surface(root,p,c,.01);
 for(const r of select('sidewalks'))for(const p of r.polygons)surface(root,p,c,.025);
 const ground=box(root,0,-.16,0,370,.2,370,0x77876f);
 for(const p of plan.platforms)platform(root,plan,p);
 const forms={'douglas-fir':[10,2,true],'western-redcedar':[9,2,true],conifer:[8,2,true],'bigleaf-maple':[8,3,false],maple:[7,2.5,false],oak:[8,3,false],prunus:[5,2,false],broadleaf:[6,2.3,false]};
 for(const t of select('trees')){const f=forms[t.form];if(!f)continue;const [h,r,conifer]=f,x=t.point[0]-c[0],z=t.point[1]-c[1];box(root,x,h*.25,z,.22,h*.5,.22,0x675545);const crown=new T.Mesh(conifer?new T.ConeGeometry(r,h*.8,8):new T.SphereGeometry(1,8,6),mat(0x527d4e));if(!conifer)crown.scale.set(r,h*.35,r);crown.position.set(x,h*.65,z);root.add(crown);}
 const pts=data.stations.filter(s=>s.station===plan.id).map(s=>new T.Vector3(s.point[0]-c[0],.7,s.point[1]-c[1]));root.add(new T.Points(new T.BufferGeometry().setFromPoints(pts),new T.PointsMaterial({color:0xffdc42,size:9,sizeAttenuation:false})));
 $('name').textContent=plan.name+' · '+plan.layout.replaceAll('-',' ');$('details').textContent=plan.design+' · '+plan.platforms.length+' illustrative platform model(s), anchored to '+plan.stopIds.join(' / ')+'. '+plan.art+'.';
 status.textContent=select('buildings').length+' source building footprints · '+select('sidewalks').length+' sidewalk features · '+select('trees').length+' tree inventory records. Dimensions, orientation and models are provisional; no playable arrival.';
 target.set(0,2,0);distance=110;draw();
}
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>70e6)throw Error('File too large');const d=JSON.parse(await f.text());plans=stationModelPlans(d);data=d;$('station').disabled=false;build(plans[0]);}catch(err){clear();data=null;plans=[];$('station').disabled=true;status.textContent='Unable to load: '+err.message;draw();}};
$('station').onchange=()=>{const p=plans.find(p=>p.id===$('station').value);if(p)build(p);};
$('left').onclick=()=>{angle-=.3;draw();};$('right').onclick=()=>{angle+=.3;draw();};$('in').onclick=()=>{distance=Math.max(12,distance*.75);draw();};$('out').onclick=()=>{distance=Math.min(450,distance/.75);draw();};$('top').onclick=()=>{tilt=tilt===.65?4:.65;draw();};
resize();
