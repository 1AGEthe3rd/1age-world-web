import * as T from '../../space/shared/three.module.js';
import {vehicleModels,createVehicleFactory} from '../../world/gameplay/vehicle-models.mjs';
import {terrainMesh} from './terrain-review.mjs';
import {discoverVehicle,portlandBoardLines} from './transportation.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),status=$('status'),scene=new T.Scene();
scene.background=new T.Color(0xbacdd3);scene.add(new T.HemisphereLight(0xeaf6ff,0x898777,2.1));
const sun=new T.DirectionalLight(0xffe4c3,2.2);sun.position.set(2,5,3);scene.add(sun);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));stage.append(renderer.domElement);
const camera=new T.PerspectiveCamera(48,1,.05,250000),root=new T.Group();scene.add(root);
const factory=createVehicleFactory(T),target=new T.Vector3();let angle=.6,distance=8,grids=[],terrainObject=null;
function draw(){camera.position.set(target.x+Math.sin(angle)*distance,target.y+distance*.65,target.z+Math.cos(angle)*distance);camera.lookAt(target);renderer.render(scene,camera);}
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
function clear(){root.clear();if(terrainObject){terrainObject.geometry.dispose();terrainObject.material.dispose();terrainObject=null;}}
function car(){const selected=discoverVehicle($('vehicle').value);if(!selected)return;clear();const m=selected.model;root.add(factory(m,0));target.set(0,m.height*.4,0);distance=m.length*1.65;status.textContent=m.label+' · '+m.body+' · '+[m.length,m.width,m.height,m.wheelbase].map(n=>n.toFixed(2)+' m').join(' / ')+' length / width / height / wheelbase · original provisional mesh · inventory not connected.';draw();}
function terrain(){const grid=grids.find(g=>g.id===$('terrain').value);if(!grid)return;const {positions,indices}=terrainMesh(grid);clear();const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();const b=geo.boundingBox,center=b.getCenter(new T.Vector3());geo.translate(-center.x,0,-center.z);terrainObject=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x809777,roughness:1,side:T.DoubleSide}));root.add(terrainObject);target.set(0,center.y,0);const size=b.getSize(new T.Vector3());distance=Math.max(size.x,size.z)*1.1/Math.min(1,camera.aspect);status.textContent=grid.id+' · '+grid.samples.length+' USGS source samples · '+b.min.y.toFixed(1)+' to '+b.max.y.toFixed(1)+' m · coarse bare-earth review, no bridge decks or visibility assertion.';draw();}
for(const m of vehicleModels)$('vehicle').add(new Option(m.label,m.id));
$('traffic').textContent=portlandBoardLines().join(' · ');
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>10e6)throw Error('File too large');const d=JSON.parse(await f.text());if(d.type!=='HQ1TerrainReview'||d.version!==1||d.reviewOnly!==true||d.projection!=='EPSG:32610'||!Array.isArray(d.grids)||d.grids.length>10)throw Error('Invalid terrain review');for(const g of d.grids)terrainMesh(g);grids=d.grids;$('terrain').replaceChildren(...grids.map(g=>new Option(g.id,g.id)));$('terrain').disabled=false;$('show-terrain').disabled=false;terrain();}catch(err){status.textContent='Terrain unavailable: '+err.message;}};
$('show-car').onclick=car;$('vehicle').onchange=car;$('show-terrain').onclick=terrain;$('terrain').onchange=terrain;
$('left').onclick=()=>{angle-=.3;draw();};$('right').onclick=()=>{angle+=.3;draw();};$('in').onclick=()=>{distance=Math.max(2,distance*.75);draw();};$('out').onclick=()=>{distance=Math.min(180000,distance/.75);draw();};new ResizeObserver(resize).observe(stage);resize();car();
