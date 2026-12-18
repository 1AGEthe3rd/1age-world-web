import * as T from '../../space/shared/three.module.js';
import {buildReviewRoads} from './road-mesh.mjs';
const $=id=>document.getElementById(id);
try{
 const areas=['dumfries','woodbridge','college-park','laurel','baltimore'],requested=new URLSearchParams(location.search).get('area'),area=areas.includes(requested)?requested:'dumfries';$('area').value=area;$('area').addEventListener('change',()=>{location.search=new URLSearchParams({area:$('area').value}).toString();});
 const response=await fetch('./'+area+'.json');if(!response.ok)throw new Error('Unable to load review geography');const data=await response.json();$('title').textContent=(data.title||'I-95 · Dumfries · Exit 152')+' | Geographic review';$('source').textContent='GitHub Actions artifact '+data.artifact;
 const [left,top,right,bottom]=data.bounds,cx=(left+right)/2,cz=(top+bottom)/2; $('pan').min=top;$('pan').max=bottom;$('pan').value=cz;$('zoom').max=Math.max(1500,Math.ceil(Math.max(right-left,bottom-top)*1.6));$('zoom').value=Math.min(Number($('zoom').max),Math.max(1000,Math.max(right-left,bottom-top)*1.2));
 const scene=new T.Scene();scene.background=new T.Color('#b4c8d8');
 const camera=new T.PerspectiveCamera(46,innerWidth/innerHeight,1,5000),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);$('view').appendChild(renderer.domElement);
 const ground=new T.Mesh(new T.PlaneGeometry(right-left,bottom-top),new T.MeshStandardMaterial({color:'#667c58'}));ground.rotation.x=-Math.PI/2;ground.position.set(cx,0,cz);scene.add(ground);
 const sun=new T.DirectionalLight('#fff5dc',2);sun.position.set(-300,800,150);scene.add(sun,new T.HemisphereLight('#f0f4ff','#62685d',2));scene.add(buildReviewRoads(T,data));
 for(const [,ref,[x,z]] of data.junctions){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;const c=canvas.getContext('2d');c.fillStyle='#135f40';c.fillRect(0,0,256,96);c.strokeStyle='#fff';c.lineWidth=5;c.strokeRect(3,3,250,90);c.fillStyle='#fff';c.font='bold 32px sans-serif';c.textAlign='center';c.fillText('EXIT '+ref,128,59);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),depthTest:false}));sprite.position.set(x,9,z);sprite.scale.set(37,14,1);scene.add(sprite);
 }
 function draw(){const a=+$('heading').value*Math.PI/180,d=+$('zoom').value,z=+$('pan').value;camera.position.set(cx+Math.sin(a)*d*.6,d*.86,z+Math.cos(a)*d*.6);camera.lookAt(cx,0,z);renderer.render(scene,camera);}
 for(const id of ['heading','zoom','pan'])$(id).addEventListener('input',draw);
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);draw();});draw();
}catch(e){$('error').textContent=e.message;}
