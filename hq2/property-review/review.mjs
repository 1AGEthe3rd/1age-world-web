import * as T from '../../space/shared/three.module.js';
import {buildPropertyMesh} from './buildings.mjs';
import {buildFacadeDetails} from './facades.mjs';
import {buildStreetGraph,shortestStreetRoute,nearestStreetNode,sampleStreetRoute} from './navigation.mjs';
import {buildReviewRoads} from '../region-review/road-mesh.mjs';
import {buildLocalStreets} from './local-streets.mjs';
import {collegeParkSignals} from './college-park-signals.mjs';
import {buildReviewEnvironment,coverageLabel} from './environment.mjs';
const $=id=>document.getElementById(id);
try{
 const requested=new URLSearchParams(location.search).get('area'),area=['woodbridge','college-park','laurel','baltimore'].includes(requested)?requested:'woodbridge';$('area').value=area;$('area').onchange=()=>{location.search=new URLSearchParams({area:$('area').value}).toString();};
 const response=await fetch('./'+area+'.json');if(!response.ok)throw Error('Review data unavailable');const data=await response.json();
 $('title').textContent=data.title+' · Geographic review';$('coverage').textContent=coverageLabel(data.coverageStatus);
 const scene=new T.Scene();scene.background=new T.Color('#b8cbd9');const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,1,7000),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);$('view').appendChild(renderer.domElement);
 const group=new T.Group(),labels=new T.Group();scene.add(group,labels,new T.HemisphereLight('#f5f6fd','#66735d',2.2));
 const sun=new T.DirectionalLight('#fff3d8',2);sun.position.set(250,800,450);scene.add(sun);
 for(const b of data.buildings){const mesh=buildPropertyMesh(T,b);if(!mesh)continue;group.add(mesh);if(b.use!=='commercial'||!b.name)continue;
 const bounds=new T.Box3().setFromObject(mesh),center=bounds.getCenter(new T.Vector3()),c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#172a35';ctx.fillRect(0,0,512,96);ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(b.name,256,58,490);const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));sp.position.set(center.x,bounds.max.y+10,center.z);sp.scale.set(82,15,1);labels.add(sp);}
 const facadeGroup=buildFacadeDetails(T,data.buildings);scene.add(facadeGroup);
 const roadGroup=buildReviewRoads(T,{roads:Array.isArray(data.roads)?data.roads:[]});scene.add(roadGroup);const localGroup=buildLocalStreets(T,data);scene.add(localGroup);
 const environment=buildReviewEnvironment(T,data);scene.add(environment.parks);const signalGroup=environment.signals;if(area==='college-park'){const geometry=new T.CylinderGeometry(2.2,2.2,12,10),material=new T.MeshBasicMaterial({color:'#d99c39'});for(const [id,x,z] of collegeParkSignals){const m=new T.Mesh(geometry,material);m.position.set(x-data.origin[0],6,z-data.origin[1]);m.userData={osmId:id,phaseStatus:'unknown'};signalGroup.add(m);}}scene.add(signalGroup);
 const bounds=new T.Box3().setFromObject(group);if(roadGroup.children.length)bounds.union(new T.Box3().setFromObject(roadGroup));if(localGroup.children.length)bounds.union(new T.Box3().setFromObject(localGroup));if(signalGroup.children.length)bounds.union(new T.Box3().setFromObject(signalGroup));if(environment.parks.children.length)bounds.union(new T.Box3().setFromObject(environment.parks));if(bounds.isEmpty()&&data.bounds){const [l,t,r,b]=data.bounds;bounds.expandByPoint(new T.Vector3(l,0,t));bounds.expandByPoint(new T.Vector3(r,0,b));}const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());const ground=new T.Mesh(new T.PlaneGeometry(size.x+100,size.z+100),new T.MeshStandardMaterial({color:'#78876e'}));ground.rotation.x=-Math.PI/2;ground.position.set(center.x,-.05,center.z);scene.add(ground);
 const graph=buildStreetGraph(data.localRoads),routeGroup=new T.Group();scene.add(routeGroup);
 let selectedBusiness=null;
 const startSelect=$('route-start'),endSelect=$('route-end');
 const sorted=[...graph.nodes.values()].sort((a,b)=>[...a.names].join(' / ').localeCompare([...b.names].join(' / '))||a.id-b.id);
 for(const node of sorted){const label=([...node.names].sort().join(' / ')||'Mapped road node')+' · '+node.id;for(const select of [startSelect,endSelect]){const o=document.createElement('option');o.value=String(node.id);o.textContent=label;select.append(o);}}
 for(const id of ['route-start','route-end','route-go','route-sample'])$(id).disabled=!graph.edgeCount;
 $('route-note').textContent=graph.edgeCount?graph.nodes.size+' topology nodes · '+graph.eligibleWays+' complete source road pieces. Review only; turn restrictions not verified.':'No eligible complete road topology in this sample.';
 function showRoute(route){
  for(const child of [...routeGroup.children]){routeGroup.remove(child);child.geometry.dispose();child.material.dispose();}
  if(!route){$('route-note').textContent='No connected route in acquired topology.';draw();return;}
  const geometry=new T.BufferGeometry().setFromPoints(route.points.map(([x,z])=>new T.Vector3(x,1.1,z)));
  routeGroup.add(new T.Line(geometry,new T.LineBasicMaterial({color:'#23e6ff',depthTest:false})));routeGroup.children[0].renderOrder=10;
  $('route-note').textContent=Math.round(route.distance)+' m mapped route · '+route.streets.join(' → ')+' · topology review only';
  renderer.domElement.dataset.routeDistance=String(route.distance);draw();
 }
 $('route-go').onclick=()=>{delete renderer.domElement.dataset.routeDistance;showRoute(shortestStreetRoute(graph,Number(startSelect.value),Number(endSelect.value)));};
 $('route-sample').onclick=()=>{const s=sampleStreetRoute(graph);if(!s)return;startSelect.value=String(s.start);endSelect.value=String(s.end);showRoute(s.route);};
 $('route-business').onclick=()=>{if(!selectedBusiness)return;const n=nearestStreetNode(graph,selectedBusiness);if(!n){$('route-note').textContent='No eligible mapped node within 150 m; entrance not verified.';return;}endSelect.value=String(n.id);$('route-note').textContent='Nearby road node selected, '+Math.round(n.distance)+' m straight-line from building center; not a verified entrance.';};
 const initial=Math.min(2600,Math.max(500,Math.max(size.x,size.z)*1.25));$('zoom').value=initial;
 const summary=group.children.length+' rendered records / '+data.acquired+' acquired · '+(data.roads?.length||0)+ ' mapped highway pieces · '+(data.localRoads?.length||0)+' local road pieces · '+(data.parking?.length||0)+ ' parking surfaces · '+signalGroup.children.length+' mapped signal nodes · '+environment.parks.children.length+' mapped parks · highway/source artifact '+(data.highwayArtifact||data.artifact)+(data.acquisitionRun?' · civilian acquisition '+data.acquisitionRun:'');$('info').textContent=summary;
 function draw(){const a=+$('heading').value*Math.PI/180,d=+$('zoom').value;labels.visible=$('labels').checked;facadeGroup.visible=$('facades').checked;roadGroup.visible=$('roads').checked;localGroup.visible=$('local').checked;signalGroup.visible=$('signals').checked;environment.parks.visible=$('parks').checked;camera.position.set(center.x+Math.sin(a)*d*.62,d*.78,center.z+Math.cos(a)*d*.62);camera.lookAt(center.x,0,center.z);renderer.render(scene,camera);renderer.domElement.dataset.rendered='true';}
 for(const id of ['heading','zoom','labels','roads','local','signals','parks','facades'])$(id).oninput=draw;
 renderer.domElement.addEventListener('pointerup',e=>{const r=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hit=ray.intersectObjects(group.children,false)[0];selectedBusiness=null;$('route-business').disabled=true;if(!hit){$('info').textContent=summary;return;}const m=hit.object.userData;if(m.use==='commercial'&&graph.edgeCount){const p=new T.Box3().setFromObject(hit.object).getCenter(new T.Vector3());selectedBusiness=[p.x,p.z];$('route-business').disabled=false;}$('info').textContent=(m.name||m.use)+' · OSM way '+m.osmId+' · '+m.height.meters.toFixed(1)+' m ('+m.height.basis+')';});
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);draw();});draw();
}catch(e){$('info').textContent=e.message;}
