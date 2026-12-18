import {applyGeographicGrade,carryApplication} from '../world/gameplay/application-context.mjs';
import {createEmploymentPanel} from '../world/gameplay/employment-panel.mjs';
import {loadEmploymentSnapshot} from '../world/gameplay/employment-snapshot.mjs';
import {createEmploymentHolograms} from '../world/gameplay/employment-holograms.mjs';
import {casinoSuiteForId} from './casino-venues.mjs';
import {openResortGame} from './resort-game-ui.mjs';
import {gameNames} from '../world/gameplay/resort-games.mjs';
import {seatTarget} from '../world/gameplay/dining-demo.mjs';
import {createDoorLab} from '../world/gameplay/animated-door.mjs';
import {createWorldMap} from '../world/gameplay/world-map.mjs';
import {createTileMapLoader} from './world-map-adapter.mjs';
import {trafficLabSuite,stairLabSuite,createTrafficLab,createStairLab} from './traffic-cinema-lab.mjs';
import {createWalkCinema,createSceneTransition} from '../world/gameplay/cinematic-camera.mjs';
import {attachWorldSky} from '../world/gameplay/city-sky.mjs';
import {weatherRegions,weatherPreview,withWeatherPreview} from '../world/gameplay/weather-regions.mjs';
import {roadContains} from '../world/gameplay/road-geometry.mjs';
import {createDCDriver,fitsCityRoad,gatewayDemo} from './world-driving.mjs';
import {shouldPrepareVehicle} from './vehicle-access.mjs';
import {createMetro} from './metro.mjs';
import {exitDestination,airportUrl,TRANSFER} from './metro-network.mjs';
import {suites,createInterior} from './interiors.mjs';
import {treasurySuite} from './treasury-model.mjs';
import {createTreasuryInterior} from './treasury-interior.mjs';
import {harborSuites,harborZone} from './harbor-model.mjs';
import {createHarborScene} from './harbor-scene.mjs';
import {harborReference,harborLinks} from './harbor-geography.mjs';
import {corridorReference,corridorLinks} from './regional-corridors.mjs';
import {bridgeSuite,createWilsonBridge} from './wilson-bridge.mjs';
import {installationReference,museumSuite,createArmyMuseumStudy} from './military-community.mjs';
import {communitySuite,createCommunityDesign} from './community-design.mjs';
import * as THREE from '../space/shared/three.module.js';
import {subscribeInput} from '../space/shared/gamepad.mjs';
import {emptyInput,PadReader} from '../space/shared/gamepad-model.mjs';
import {makeTile,segmentDistance,updateWater,cityRoadMaterials} from './streets.mjs';
import {intersectionSigns,nearestIntersection} from './signs.mjs';
import {downtownBounds,downtownTiles,downtownTile,downtownSigns,inDowntown} from './downtown-preview.mjs';
import {friendshipArch,friendshipArchBlocks,createFriendshipArch} from './friendship-archway.mjs';
import {arenaExterior,arenaExteriorBlocks,arenaExteriorTile,createArenaExterior} from './arena-exterior.mjs';
import {downtownJunctions,downtownDesigns,downtownStreetName,createDowntownLighting} from './downtown-streetscape.mjs';
import {mallBounds,mallTiles,mallTile,inMall,mallTreeBlocks} from './national-mall.mjs';
import {monument,monumentBlocks,createWashingtonMonument} from './washington-monument.mjs';
import {lincoln,lincolnBlocks,createLincolnMemorial} from './lincoln-memorial.mjs';
import {createWildlife} from '../world/gameplay/wildlife.mjs';
import {mallWildlife,poolWildlife} from './mall-wildlife.mjs';
import {poolContains,poolBlocks} from './reflecting-pool.mjs';

const $ = selector => document.querySelector(selector);
const tiles = new Map();
const requested = new Map();
const keys = new Set();
const scene = new THREE.Scene();
const employmentHolograms=createEmploymentHolograms(THREE,scene);
const employmentPanel=createEmploymentPanel();
// Fail closed until an authorized Work feed and verified entrance anchors are available.
let employmentBusinesses=[],employmentOpenings=[];
let employmentLoading=false;
async function refreshEmployment(){if(employmentLoading)return;employmentLoading=true;try{const data=await loadEmploymentSnapshot({signal:AbortSignal.timeout(8000)});employmentBusinesses=data.businesses;employmentOpenings=data.openings;}catch{employmentBusinesses=[];employmentOpenings=[];}finally{employmentLoading=false;}}
void refreshEmployment();
let nextEmploymentRefresh=60000;
let lastEmploymentUpdate=-Infinity;
const reducedCinema=matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).get('cinema')==='off';
const walkCinema=createWalkCinema({reducedMotion:reducedCinema});
const sceneTransition=createSceneTransition({reducedMotion:reducedCinema});
const camera = new THREE.PerspectiveCamera(innerWidth<600 ? 70 : 64,innerWidth/innerHeight,.075,660);
const status = $('#scene-status'), places = $('#places'), details = $('#place'), nearby = $('#nearby');
const low = matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory && navigator.deviceMemory<=4);
let geography, designs, intersections, signposts, destinations, properties, sources, businesses, renderer, ray, yaw=0, pitch=0, input=emptyInput();
let pointer, current, tileCenter, travel=0, last=0, lastNearby=0, moving=false;

const markers=[];
const doorSuites=new Map();
const doorLabSuite=Object.freeze({parent:'traffic-cinema-lab',title:'1AGE Doorway Lab',address:'Original continuous doorway prototype',type:'door-lab'});
const failures = new Map();
let driver,worldMap,mapLoader;
const drivePadReader=new PadReader();
const drivePreview=new URLSearchParams(location.search).get('drivePreview')==='1';

async function json(path) {
  const result=await fetch(new URL(path,import.meta.url));
  if(!result.ok) throw Error('Could not load '+path);
  return result.json();
}

function label(tag,text,parent) {
  const el=document.createElement(tag);
  el.textContent=text;
  parent?.append(el);
  return el;
}
function link(text,href,parent) {
  const el=label('a',text,parent);
  el.href=href;
  if (href.startsWith('https:')) {
    el.target='_blank';
    el.rel='noopener noreferrer';
  }
  return el;
}
function tileId(x,z) {
  return `${Math.floor(x/geography.tileSize)}_${Math.floor(z/geography.tileSize)}`;
}
function tileKeys(x,z) {
  const [column,row]=tileId(x,z).split('_').map(Number);
  return geography.tiles
    .map(key=>({key,distance:Math.hypot(...key.split('_').map((n,i)=>Number(n)-(i ? row : column)))}))
    .filter(entry=>entry.distance<=(low ? 1.43 : 2.24))
    .sort((a,b)=>a.distance-b.distance);
}
function loadTile(key) {
  if (requested.has(key)) return requested.get(key);
  if (tiles.has(key)||performance.now()<(failures.get(key)||0)) return;
  const local=downtownTile(key)||mallTile(key);
  const task=(local?Promise.resolve(local):json(`geography/${key}.json`)).then(data=>{
    const isArena=key===arenaExterior.tile;
    const tile=makeTile(isArena?arenaExteriorTile(data):data,designs,true,key);
    if(isArena){tile.group.add(createArenaExterior(THREE));tile.blockers.push(arenaExteriorBlocks);}
    if(data.previewGround){const {left,right,top,bottom}=data.previewGround;const base=new THREE.Mesh(new THREE.PlaneGeometry(right-left,bottom-top),new THREE.MeshLambertMaterial({color:'#787a76'}));base.rotation.x=-Math.PI/2;base.position.set((left+right)/2,-.012,(top+bottom)/2);tile.group.add(base);}
    if(mallTiles.includes(key))tile.blockers.push(mallTreeBlocks,monumentBlocks,lincolnBlocks,poolBlocks);
    if(key===monument.tile)tile.group.add(createWashingtonMonument(THREE));
    if(key===lincoln.tile)tile.group.add(createLincolnMemorial(THREE));
    if(key===friendshipArch.tile){tile.group.add(createFriendshipArch(THREE));tile.blockers.push(friendshipArchBlocks);}
    mapLoader?.store(key,data);
    tiles.set(key,tile);
    scene.add(tile.group);
    if(tileCenter) setVisibility(...tileCenter);
  }).catch(error=>{
    console.warn(error);
    failures.set(key,performance.now()+5000);
  }).finally(()=>requested.delete(key));
  requested.set(key,task);
  return task;
}
function setVisibility(x,z) {
  const near=new Map(tileKeys(x,z).map(({key,distance})=>[key,distance]));
  for(const [key,tile] of tiles) {
    const distance=near.get(key);
    tile.group.visible=distance!==undefined;
    if(tile.trim) tile.trim.visible=distance<=(low ? 1 : 1.43);
    if(distance===undefined && tiles.size>16) {
      scene.remove(tile.group);
      tile.group.traverse(node=>{if(node.isMesh && !node.isInstancedMesh) node.geometry.dispose();});
      tiles.delete(key);
    }
  }
}
function refreshTiles(x,z) {
  const key=tileId(x,z);
  if (!tileCenter || tileId(...tileCenter)!==key) {
    tileCenter=[x,z];
    setVisibility(x,z);
  }
  // Prioritize the current street and start neighbor requests as slots open.
  for(const {key} of tileKeys(x,z)) {
    if(requested.size>=4) break;
    loadTile(key);
  }
}
function collisionTiles(x,z) {
  const key=tileId(x,z);
  if(!tiles.has(key)) return null;
  const axis=geography.tileSize;
  const [a,b]=key.split('_').map(Number);
  const these=[tiles.get(key)];
  const dx=x-a*axis, dz=z-b*axis;
  // A building is assigned once by its representative point but can cross a tile edge.
  const ix=dx<100 ? a-1 : dx>axis-100 ? a+1 : a;
  const iz=dz<100 ? b-1 : dz>axis-100 ? b+1 : b;
  for (const near of new Set([`${ix}_${b}`,`${a}_${iz}`,`${ix}_${iz}`])) {
    if(near!==key && tiles.has(near)) these.push(tiles.get(near));
  }
  return these;
}
function surface(x,z,walking=false) {
  if(indoor) return typeof indoor.surfaceHeight==='function'?indoor.surfaceHeight(x,z):indoor.clear(x,z)?0:null;
  const withinDistrict=geography.districtBounds.some(([left,top,right,bottom])=>
    x>=left+.5&&x<=right-.5&&z>=top+.5&&z<=bottom-.5);
  if(!withinDistrict) return null;
  const nearbyTiles=collisionTiles(x,z);
  if(!nearbyTiles) return null;
  let blocked=false, river=false, deck=0, onFootpath=false,pedestrianHeight=0;
  for(const tile of nearbyTiles) {
    if(tile.blockers.some(test=>test(x,z))) blocked=true;
    if(tile.water.some(test=>test(x,z))) river=true;
    if(walking)pedestrianHeight=Math.max(pedestrianHeight,tile.pedestrian?.height(x,z)||0);
    for(const [a,b,width,height,kind] of tile.decks) {
      if (segmentDistance(x,z,a,b)>width) continue;
      if (kind==='footway'||kind==='cycleway'||kind==='path') onFootpath=true;
      deck=Math.max(deck,height);
    }
  }
  if(blocked||(river&&!onFootpath)) return null;
  return Math.max(deck,walking?pedestrianHeight:0);
}
function citySegments(x,z){return (collisionTiles(x,z)||[]).flatMap(tile=>tile.driveSegments||[]);}
function flatRoad(x,z){return surface(x,z)===0;}
function fitsRoad(x,z,h){return fitsCityRoad(x,z,h,citySegments(x,z),flatRoad);}
function rainSplash(cx,cz){
  const x=cx+Math.random()*18-9,z=cz+Math.random()*18-9;
  return flatRoad(x,z)&&roadContains(citySegments(x,z),x,z)?{x,y:.105,z}:null;
}
function prepareDrive(){
  if(!drivePreview||driver||indoor||!shouldPrepareVehicle(camera.position,gatewayDemo)||!fitsRoad(gatewayDemo.x,gatewayDemo.z,gatewayDemo.heading))return;
  const focus=()=>renderer.domElement.focus({preventScroll:true});
  driver=createDCDriver({scene,camera,clear:(x,z)=>surface(x,z)!==null,walkClear:flatRoad,fitsRoad,reducedMotion:reducedCinema,onEnter:()=>{keys.clear();sceneTransition.reveal();focus();},onExit:h=>{yaw=h;pitch=0;keys.clear();sceneTransition.reveal();focus();}});
}
function intersectionRecord(corner) {
  return {
    id:'intersection-'+corner.osmNode,
    name:corner.blades.map(blade=>blade.name).join(' & '),
    shortName:corner.blades.map(blade=>blade.label).join(' / '),
    district:'Street intersection · Washington, D.C.',
    arrival:corner.arrival,
    lookAt:corner.post,
    sourceUrl:'https://www.openstreetmap.org/node/'+corner.osmNode,
    kind:'intersection',
  };
}
function record(id) {
  if(id?.startsWith('intersection-')) {
    const corner=intersections.find(value=>id==='intersection-'+value.osmNode);
    return corner ? intersectionRecord(corner) : undefined;
  }
  const property=properties.get(id);
  if(property) return {...property.spaceDestination,id,name:property.name,property};
  return destinations.get(id);
}
function statusFor(property) {
  return property.physical.status==='occupied' ? 'Operator-listed occupancy' : 'Physical occupancy unknown';
}
function populateList() {
  const needle=$('#place-search').value.trim().toLowerCase();
  const list=$('#place-list');
  list.replaceChildren();
  const rows=[...destinations.values()].filter(row=>row.arrival);
  rows.push(...[...properties.values()].map(property=>record(property.id)));
  if(needle) rows.push(...intersections.map(intersectionRecord));
  rows.push(...[...destinations.values()].filter(row=>!row.arrival));
  for(const row of rows) {
    const subtitle=row.property ? row.property.address.line1 : row.address ? row.kind+' · '+row.address : row.district;
    if(!`${row.name} ${row.shortName||''} ${row.railStop?railName(row)+' platform':''} ${subtitle} ${row.property?.description||''}`.toLowerCase().includes(needle)) continue;
    const button=label('button',row.name,list);
    label('small',subtitle+(row.railStop?' · '+railName(row)+' platform':row.arrival?'':' · '+(casinoSuiteForId(row.id)?'Virtual concept':row.property || row.address ? 'Catalog only' : 'Planned')),button);
    button.addEventListener('click',()=>{
      places.close();
      if(row.arrival && !row.property && !row.address && row.kind!=='intersection'&&row.id!=='anacostia-metro') arrive(row);
      else showPlace(row);
    });
  }
  if(!list.childElementCount) label('p','No matching places.',list);
}
let indoor=null, streetPose, railReturn=null;
const rooms=new Map();
let adultConfirmed=false;
function requestDispensaryEntry(suite) {
  if(adultConfirmed) return enterSuite(suite);
  $('#place-title').textContent='Are you 21 or older?';
  const body=$('#place-details');
  body.replaceChildren();
  label('p','Confirm your age to enter the HQ2 virtual dispensary.',body);
  const leave=label('button','Leave',body);
  leave.onclick=()=>details.close();
  const confirm=label('button','Yes, I am 21 or older',body);
  confirm.onclick=()=>{adultConfirmed=true;enterSuite(suite);};
  leave.focus();
}
function pickupPreview() {
  if(!adultConfirmed||!indoor) return;
  $('#place-title').textContent='Pickup preview';
  const body=$('#place-details');
  body.replaceChildren();
  label('p','Try a sample pickup request. This demo stays on your device.',body);
  const button=label('button','Prepare sample request',body);
  button.onclick=()=>{
    body.replaceChildren();
    label('p','Sample pickup request prepared. Retailer verification pending. Nothing has been submitted or reserved.',body);
    link('DC patient registration information','https://abca.dc.gov/page/medical-cannabis-reciprocity',body);
  };
  details.showModal();
}
let metro;
const metroScenes=new Map();
const railName=row=>row.railLine==='yellow'?'Yellow Line':'Green Line';
function enterMetro(row) {
  driver?.suspend();
  details.close();
  ++travel;
  status.hidden=true;
  const line=row.railLine||'green';
  if(!metroScenes.has(line))metroScenes.set(line,createMetro(line));
  metro=metroScenes.get(line);
  metro.reset(row.railStop);railDisplay='';
  indoor=metro;
  moving=true;current=null;nearby.hidden=true;
  $('#map-button').hidden=true;
  $('#current-street').hidden=false;
  camera.position.set(-3.5,1.68,3);yaw=-.72;pitch=0;
  renderer.domElement.focus();
  updateMetro();
}
function leaveMetro() {
  const exit=metro&&exitDestination(metro.line,metro.name);
  if(!metro?.atStreet||!exit)return;
  if(exit==='airport'){location.assign(carryApplication(withWeatherPreview(airportUrl,location.search),location.href));return;}
  if(exit==='alexandria-station-preview'){enterSuite(harborSuites.alexandriaStation,{fromMetro:true});return;}
  if(exit==='capital-one-arena'){indoor=null;current=null;nearby.hidden=true;$('#rail-actions').hidden=true;$('#map-button').hidden=false;$('#exit-suite').hidden=true;arrive(record('gallery-place-street'));return;}
  indoor=null;current=null;nearby.hidden=true;
  $('#rail-actions').hidden=true;
  $('#map-button').hidden=false;
  $('#exit-suite').hidden=true;
  $('h1').textContent='Historic Anacostia';
  arrive(record(exit));
}
let railDisplay='';
function updateMetro() {
  const display=[metro.line,metro.name,metro.next,metro.aboard,metro.riding,Math.abs(camera.position.z)>3].join('|');
  if(display===railDisplay) return;
  railDisplay=display;
  $('h1').textContent=metro.riding?'Next · '+metro.next:metro.name;
  $('#current-street').textContent=metro.lineName+' · Virtual service';
  $('#exit-suite').hidden=!metro.atStreet;
  const destination=exitDestination(metro.line,metro.name);
  $('#exit-suite').textContent=destination==='airport'?'Enter virtual airport':destination==='alexandria-station-preview'?'Exit to King Street preview':destination==='capital-one-arena'?'Exit to Gallery Place street':'Return to street';
  $('#rail-transfer').hidden=!metro.transfer;
  if(metro.transfer)$('#rail-transfer').textContent='Transfer to '+(metro.transfer==='yellow'?'Yellow':'Green')+' Line';
  $('#rail-actions').hidden=false;
  for(const [id,dir] of [['rail-north',-1],['rail-south',1]]) {
    const button=$('#'+id), next=metro.adjacent(dir);
    button.hidden=!metro.aboard||metro.riding||!next;
    if(next) button.textContent='Ride to '+next;
  }
  nearby.hidden=metro.riding||(!metro.aboard&&Math.abs(camera.position.z)>3);
  nearby.textContent=metro.aboard?'Step onto platform':'Board train';
}
function boardMetro() {
  if(nearby.hidden||metro.riding) return;
  metro.toggle();
  camera.position.set(metro.aboard?0:-3.5,1.68,metro.aboard?2:1);
  yaw=metro.aboard?0:-.72;pitch=0;
  renderer.domElement.focus();updateMetro();
}
function enterSuite(suite,{fromMetro=false}={}) {
  if(sceneTransition.active||indoor&&!(fromMetro&&indoor===metro))return;
  if(suite.type==='dispensary'&&!adultConfirmed) return requestDispensaryEntry(suite);
  details.close();keys.clear();
  sceneTransition.start(()=>enterSuiteNow(suite,{fromMetro}));
}
function enterSuiteNow(suite,{fromMetro=false}={}) {
  driver?.suspend();
  details.close();
  if(indoor&&!(fromMetro&&indoor===metro))return;
  if(fromMetro){railReturn={railLine:metro.line,railStop:metro.name};$('#rail-actions').hidden=true;}
  else streetPose={position:camera.position.clone(),yaw,pitch,moving,title:$('h1').textContent,street:$('#current-street').textContent,streetHidden:$('#current-street').hidden};
  if(!rooms.has(suite)) rooms.set(suite,suite===doorLabSuite?createDoorLab(THREE):suite===trafficLabSuite?createTrafficLab(THREE):suite===stairLabSuite?createStairLab(THREE):suite===communitySuite?createCommunityDesign(THREE):suite===museumSuite?createArmyMuseumStudy(THREE):suite===bridgeSuite?createWilsonBridge(THREE):harborZone(suite)?createHarborScene(harborZone(suite)):suite===treasurySuite?createTreasuryInterior():createInterior(suite));
  indoor=rooms.get(suite);
  indoor.basket?.clear();indoor.dining?.reset();indoor.resetServed?.();delete renderer.domElement.dataset.servedProps;indoor.seated=null;
  walkCinema.reset();
  camera.position.set(0,1.68,indoor.spawn);
  yaw=0; pitch=0; moving=true; current=null; nearby.hidden=true;
  $('#current-street').hidden=false;
  $('#current-street').textContent=suite.address+' · '+(indoor.trafficLabel||'Virtual concept');
  $('h1').textContent=suite.title;
  $('#map-button').hidden=true;
  $('#exit-suite').hidden=false;
  $('#exit-suite').textContent=railReturn?'Return to Metro':'Return to street';
  renderer.domElement.focus();
}
function exitSuite() {
  if(!indoor||sceneTransition.active) return;
  if(indoor===metro) return leaveMetro();
  keys.clear();sceneTransition.start(exitSuiteNow);
}
function exitSuiteNow() {
  if(!indoor)return;
  if(railReturn){const row=railReturn;railReturn=null;enterMetro(row);return;}
  if(indoor.seated)indoor.seated=null;
  indoor=null; current=null; nearby.hidden=true;
  camera.position.copy(streetPose.position);
  walkCinema.reset();
  ({yaw,pitch,moving}=streetPose);
  $('#map-button').hidden=false;
  $('#exit-suite').hidden=true;
  $('h1').textContent=streetPose.title;
  $('#current-street').textContent=streetPose.street;$('#current-street').hidden=streetPose.streetHidden;
  lastNearby=0;
  renderer.domElement.focus();
}
function changeHarborZone(zone){
  if(!indoor?.harborZone||!harborSuites[zone])return;
  const suite=harborSuites[zone];if(!rooms.has(suite))rooms.set(suite,createHarborScene(zone));
  details.close();indoor=rooms.get(suite);camera.position.set(0,1.68,indoor.spawn);yaw=0;pitch=0;current=null;nearby.hidden=true;keys.clear();
  $('h1').textContent=suite.title;$('#current-street').textContent=suite.address+' · Schematic preview';renderer.domElement.focus();
}
function activate(target) {
  if(!target) return;
  if(doorSuites.has(target)) return enterSuite(doorSuites.get(target));
  if(!indoor) return showPlace(record(target));
  if(target.userData.resortGame&&indoor?.harborZone==='resort'){
    if(target.position.distanceTo(camera.position)>3.4)return;
    keys.clear();input=emptyInput();pointer=null;
    const seat=target.userData.resortSeat;
    if(seat){indoor.resortReturn={position:camera.position.clone(),yaw,pitch};camera.position.set(seat.x,seat.y,seat.z);yaw=seat.yaw;pitch=-.24;camera.rotation.set(pitch,yaw,0,'YXZ');walkCinema.reset();}
    return openResortGame({kind:target.userData.resortGame,host:$('#place-details'),title:$('#place-title'),station:target,dialog:details});
  }
  if(target.userData.demoMenu&&indoor?.dining){if(target.position.distanceTo(camera.position)<=3.4||indoor.seated)return showDiningMenu(target.userData.servingId);return;}
  if(target.userData.demoSeat&&indoor?.dining){if(indoor.seated)return standDining();const seat=seatTarget(target.userData.demoSeat,camera.position,indoor.clear);if(seat){indoor.seated={...seat,tableId:target.userData.demoSeat.tableId};keys.clear();input=emptyInput();yaw=seat.yaw;pitch=0;walkCinema.reset();}return;}
  if(target.userData.demoItem||target.userData.demoCheckout){
    if(!indoor?.basket||target.position.distanceTo(camera.position)>3.4)return;
    return showDemoShopping(target.userData);
  }
  if(target.userData.pickup) return pickupPreview();
  if(target.userData.doorLab&&indoor?.doorLab){indoor.interact(camera.position.x,camera.position.z);return;}
  if(target.userData.harborStation){const st=target.userData.harborStation;$('#place-title').textContent=st.title;const body=$('#place-details');body.replaceChildren();if(st.rail){label('button','Enter King St–Old Town Yellow Line',body).onclick=()=>{railReturn=null;enterMetro(record('king-street-metro'));};}else if(st.target){label('p',st.description||'Separate location preview, not a continuous street journey.',body);label('button','Visit '+harborSuites[st.target].title,body).onclick=()=>changeHarborZone(st.target);}else label('p',st.description,body);if(st.source)link('Official venue information',st.source,body);details.showModal();return;}
  if(target.userData.exhibit){const exhibit=target.userData.exhibit;$('#place-title').textContent=exhibit.title;const body=$('#place-details');body.replaceChildren();label('p',exhibit.description,body);link('Currency research and public references','./treasury-research/',body);details.showModal();return;}
  const app=target.userData.application;
  $('#place-title').textContent='1AGE '+app.name;
  const body=$('#place-details');
  body.replaceChildren();
  label('p',app.description,body);
  link('Open 1AGE '+app.name,app.url,body);
  details.showModal();
}
function standDining(){const seat=indoor?.seated;if(!seat)return;camera.position.set(seat.returnX,1.68,seat.returnZ);indoor.seated=null;keys.clear();input=emptyInput();renderer.domElement.focus();}
function showDiningMenu(servingId){
  const dining=indoor?.dining;if(!dining)return;const body=$('#place-details'),basket=dining.basket,destination=indoor.seated?.tableId||servingId;
  function render(){
    $('#place-title').textContent='Demo menu';body.replaceChildren();
    label('p','Illustrative food and drinks. Not the operator’s real menu. No orders, prices or payments.',body);
    for(const item of dining.menu){const row=label('div',item.name+' ',body);label('button','Add '+item.name,row).onclick=()=>{basket.add(item.id);render();};}
    label('p','Demo order · '+basket.count+' items',body);
    for(const row of basket.list()){const line=label('div',row.name+' × '+row.quantity+' ',body);label('button','Remove '+row.name,line).onclick=()=>{basket.remove(row.id);render();};}
    const submit=label('button','Serve virtual order',body);submit.disabled=!basket.count;submit.onclick=()=>{const receipt=dining.serve();const count=indoor.showServed?.(destination,receipt)||0;renderer.domElement.dataset.servedProps=String(count);render();};
    if(dining.served.length)label('p','Served in this simulation: '+dining.served.map(i=>i.name+' × '+i.quantity).join(', ')+'. No real order or charge.',body);
    if(indoor.seated)label('button','Stand up',body).onclick=()=>{details.close();standDining();};
  }
  render();details.showModal();
}
function showDemoShopping(data){
  const basket=indoor?.basket;if(!basket)return;
  const item=data.demoItem,body=$('#place-details');
  function render(){
    $('#place-title').textContent=item?item.name:'Demo checkout';
    body.replaceChildren();
    label('p','Illustrative virtual merchandise only. No real store inventory, prices, purchases or payments.',body);
    if(item){label('p',item.category,body);const add=label('button','Add to demo basket',body);add.onclick=()=>{basket.add(item.id);render();};}
    label('p','Basket · '+basket.count+' items',body);
    for(const row of basket.list()){const line=label('div',row.name+' × '+row.quantity+' ',body);label('button','Remove one '+row.name,line).onclick=()=>{basket.remove(row.id);render();};}
    if(data.demoCheckout){const finish=label('button','Complete simulated checkout',body);finish.disabled=!basket.count;finish.onclick=()=>{const receipt=basket.checkout();render();label('p','Demo complete: '+receipt.reduce((n,r)=>n+r.quantity,0)+' virtual items. No charge or order placed.',body);};}
  }
  render();details.showModal();
}
function storefrontDoor(sign,suite) {
  const id='entry-'+suite.parent;
  doorSuites.set(id,suite);
  const normal=new THREE.Vector2(sign.arrival[0]-sign.face[0],sign.arrival[1]-sign.face[1]).normalize();
  const door=new THREE.Group();
  door.rotation.y=Math.atan2(normal.x,normal.y);
  door.position.set(sign.face[0]+normal.x*.22,0,sign.face[1]+normal.y*.22);
  function piece(w,h,d,x,y,z,color) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
    mesh.position.set(x,y,z);door.add(mesh);
    mesh.userData.id=id;
    return mesh;
  }
  piece(1.55,2.48,.12,0,1.24,0,'#383c38');
  const glass=piece(1.32,2.27,.08,0,1.19,.09,'#496c70');
  piece(.045,.56,.09,.47,1.14,.18,'#d8c6a3');
  scene.add(door);
  door.updateMatrixWorld(true);
  const world=glass.getWorldPosition(new THREE.Vector3());
  glass.userData.streetPosition=world;
  markers.push(glass);
}
function showPlace(row) {
  if(!row) return;
  $('#place-title').textContent=row.name;
  const body=$('#place-details');
  body.replaceChildren();
  const property=row.property;
  if(property) {
    label('p',property.address.line1+', Washington, D.C.',body);
    label('p',property.description,body);
    label('p',statusFor(property)+' · Virtual space reserved by 1AGE Space.',body);
    if(property.operatingNotice) label('p',property.operatingNotice.text,body);
    if(property.leasingNotice) label('p',property.leasingNotice.text,body);
    const tenants=property.businessIds.map(id=>businesses.get(id)?.name).filter(Boolean);
    if(tenants.length) label('p',tenants.join(' · '),body);
    const evidence=label('ul','',body);
    for(const id of property.verification.sourceIds) {
      const source=sources.get(id);
      if(source?.url) link(source.title,source.url,label('li','',evidence));
    }
    for(const suite of suites.filter(item=>item.parent===property.id)) {
      label('p',suite.address+' · '+(suite.area?suite.area.toLocaleString('en-US')+' sq ft advertised. Original virtual layout.':'Original concept based on the operator’s published services. Dimensions estimated.'),body);
      const enter=label('button','Enter '+suite.title,body);
      enter.className='detail-button';
      enter.onclick=()=>enterSuite(suite);
    }
    link('Shared catalog record','../catalog.html?property='+encodeURIComponent(property.id),body);
  } else {
    label('p',row.address ? row.kind+' · '+row.address : row.district + (row.railStop ? ' · '+railName(row)+' platform' : row.arrival ? ' · Public exterior' : ' · Planned destination'),body);
    if(row.railStop) label('button','Enter '+railName(row)+' platform',body).onclick=()=>enterMetro(row);
    if(row.id==='capital-one-arena'){label('p','Independent arena preview; walk through the approximate Gallery Place block before entering. Street geometry is not surveyed.',body);link('Enter virtual arena',withWeatherPreview('./arena/',location.search),body);label('button','Enter Gallery Place Green Line platform',body).onclick=()=>enterMetro(record('gallery-place-green'));}
    if(row.id==='navy-yard-half-street') label('button','Enter Green Line platform',body).onclick=()=>enterMetro(record('navy-yard-ballpark'));
    const suite=suites.find(item=>item.parent===row.id);
    if(suite) {
      if(suite.type==='grocery') label('p','Original virtual interior. Layout, dimensions and stock are illustrative.',body);
      const entry=label('button',suite.type==='dispensary'?'Enter virtual dispensary':'Enter virtual corner store',body);
      entry.className='detail-button';
      entry.onclick=()=>enterSuite(suite);
    }
    if(row.id==='oneage-treasury')label('button','Enter virtual Treasury',body).onclick=()=>enterSuite(treasurySuite);
    if(['national-harbor','harbor-waterfront','harbor-capital-wheel'].includes(row.id))label('button','Enter waterfront preview',body).onclick=()=>enterSuite(harborSuites.waterfront);
    if(row.id==='old-town-alexandria')label('button','Enter Old Town waterfront preview',body).onclick=()=>enterSuite(harborSuites.alexandria);
    if(row.id==='woodrow-wilson-bridge')label('button','Walk virtual bridge trail',body).onclick=()=>enterSuite(bridgeSuite);
    const installation=installationReference(row.id);
    if(installation){label('p',installation.service+' · Public directory only · Not eligible for acquisition',body);link('Official installation information',installation.source,body);}
    if(row.id==='fort-belvoir'||row.id==='national-army-museum')label('button','Explore public museum exterior study',body).onclick=()=>enterSuite(museumSuite);
    if(row.id==='fort-belvoir'||row.id==='community-design-lab')label('button','Enter original community design lab',body).onclick=()=>enterSuite(communitySuite);
    if(row.id==='traffic-cinema-lab'){label('button','Observe coordinated traffic simulation',body).onclick=()=>enterSuite(trafficLabSuite);label('button','Walk cinematic staircase',body).onclick=()=>enterSuite(stairLabSuite);label('button','Test animated doorway',body).onclick=()=>enterSuite(doorLabSuite);link('Living Cities completion review','./living-cities/',body);}
    if(row.id==='king-street-metro')label('button','Visit station approach preview',body).onclick=()=>enterSuite(harborSuites.alexandriaStation);
    if(row.id==='mgm-national-harbor')label('button','Enter independent resort concept',body).onclick=()=>enterSuite(harborSuites.arrival);
    const casinoKey=casinoSuiteForId(row.id);
    if(casinoKey){label('p','Separate original 1AGE gaming lounge; no continuous street route, operator affiliation, wagers or prizes.',body);label('button','Enter independent casino concept',body).onclick=()=>enterSuite(harborSuites[casinoKey]);}
    if(row.id==='bep-visitor-center'||row.id==='oneage-treasury')link('Explore 1AGE currency research','./treasury-research/',body);
    const geoRef=harborReference(row.id==='harbor-waterfront'?'national-harbor':row.id)||corridorReference(row.id);
    if(geoRef){
      label('p','Geographic reference: '+geoRef.latitude.toFixed(5)+', '+geoRef.longitude.toFixed(5)+' · '+geoRef.quality,body);
      link('Map reference',geoRef.source,body);
      const connections=[...harborLinks(row.id==='harbor-waterfront'?'national-harbor':row.id),...corridorLinks(row.id)];
      if(connections.length){
        label('p','Planned regional connections — not available as continuous journeys yet:',body);
        const list=label('ul','',body);
        for(const c of connections){
          const other=c.from===row.id||row.id==='harbor-waterfront'&&c.from==='national-harbor'?c.to:c.from;
          const dest=record(other);if(dest)label('li',dest.name+' · '+c.mode,list);
        }
      }
    }
    const reviewArea={'corridor-dumfries':'dumfries','corridor-prince-william-parkway':'woodbridge','corridor-woodbridge':'woodbridge','corridor-college-park':'college-park','corridor-laurel':'laurel','corridor-baltimore':'baltimore'}[row.id];
    if(reviewArea)link('Open mapped highway geographic review','./region-review/?area='+reviewArea,body);
    if(reviewArea){const routeId={'woodbridge':'woodbridge-a','dumfries':'dumfries-a','college-park':'college-park-a','laurel':'laurel-a','baltimore':'baltimore-a'}[reviewArea];link('Try mapped highway driving pilot','./drive-review/?route='+routeId,body);}
    const propertyArea={'corridor-potomac-mills':'woodbridge','corridor-woodbridge':'woodbridge','corridor-prince-william-parkway':'woodbridge','corridor-college-park':'college-park','corridor-laurel':'laurel','corridor-baltimore':'baltimore'}[row.id];
    if(propertyArea)link('Open civilian property geographic review','./property-review/?area='+propertyArea,body);
    if(row.statusNote) label('p',row.statusNote,body);
    if(row.protectionZoneId) label('p','Public exploration in designated areas. Reserved from acquisition in 1AGE Space.',body);
    if(row.kind==='education') {
      label('p','An original 1AGE educational institution. Independent of the U.S. Department of the Treasury.',body);
      const list=label('ul','',body);
      row.plannedRooms.forEach(name=>label('li',name,list));
    }
    const url=row.sourceUrl;
    if(url) link('Public reference',url,body);
  }
  if(row.arrival) {
    const button=label('button','Walk from here',body);
    button.className='detail-button';
    button.addEventListener('click',()=>{details.close();arrive(row);});
  }
  details.showModal();
}
async function arrive(row,{historyMode=true,focus=true}={}) {
  sceneTransition.cancel();
  driver?.suspend();
  const request=++travel;
  moving=false;
  status.hidden=false;
  status.textContent='Loading '+row.name+'…';
  const [x,z]=row.arrival;
  const tile=tileId(x,z);
  failures.delete(tile);
  const loading=loadTile(tile);
  refreshTiles(x,z);
  await loading;
  if(request!==travel) return;
  if(!tiles.has(tile)) {
    status.textContent='Street data could not load. Open Places to try again.';
    return;
  }
  let position=row.arrival;
  if(surface(x,z)===null) {
    const candidates=[[3,0],[-3,0],[0,3],[0,-3],[6,0],[-6,0],[0,6],[0,-6],[12,0],[-12,0],[0,12],[0,-12]];
    position=candidates.map(([dx,dz])=>[x+dx,z+dz]).find(([a,b])=>surface(a,b)!==null);
    if(!position) {status.textContent='This arrival is temporarily unavailable.';return;}
  }
  $('h1').textContent=inMall(...position)?'National Mall · Preview':inDowntown(...position)?'Gallery Place · Preview':position[0]<geography.bounds[0]?'Navy Yard':'Historic Anacostia';
  camera.position.set(position[0],1.68+(surface(...position)||0),position[1]);
  walkCinema.reset();
  const [tx,tz]=row.lookAt;
  yaw=Math.atan2(position[0]-tx,position[1]-tz);
  pitch=row.id==='washington-monument' ? .42 : row.kind==='intersection' ? .28 : -.015;
  camera.rotation.set(pitch,yaw,0,'YXZ');
  const url=new URL(location.href);
  if(row.id==='hq2-gateway') url.searchParams.delete('destination');
  else url.searchParams.set('destination',row.id);
  if(historyMode && url.href!==location.href) history.pushState(null,'',url);
  status.hidden=true;
  moving=true;
  if(focus) renderer.domElement.focus({preventScroll:true});
  refreshTiles(...position);
  prepareDrive();
}
function makeStorefrontSign(sign) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=80;
  const context=canvas.getContext('2d');
  context.fillStyle=sign.text==='GROUNDED'?'#374633':'#282d2c';
  context.fillRect(0,0,512,80);
  context.strokeStyle='#b5a98d';
  context.strokeRect(5,5,502,70);
  context.fillStyle='#f5e9ce';
  context.textAlign='center';
  context.textBaseline='middle';
  context.font='700 36px system-ui';
  context.fillText(sign.text,256,40,466);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const width=Math.min(8.6,Math.max(3.4,sign.text.length*.36));
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width*80/512),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
  const n=new THREE.Vector2(sign.arrival[0]-sign.face[0],sign.arrival[1]-sign.face[1]).normalize();
  mesh.position.set(sign.face[0]+n.x*.33,3.24,sign.face[1]+n.y*.33);
  mesh.rotation.y=Math.atan2(n.x,n.y);
  mesh.userData.id=sign.propertyId||sign.destinationId;
  scene.add(mesh);
  if(mesh.userData.id) markers.push(mesh);
  // The creator hall shares the Gateway registry record and has a separate street address.
  const suite=suites.find(item=>item.parent===mesh.userData.id&&item.type!=='market');
  if(suite) storefrontDoor(sign,suite);
}
function streetscape() {
  const postGeometry=new THREE.CylinderGeometry(.055,.079,5.3,8);
  const postMaterial=new THREE.MeshLambertMaterial({color:'#676d62'});
  const lampGeometry=new THREE.BoxGeometry(.65,.19,.35);
  const lampMaterial=new THREE.MeshLambertMaterial({color:'#778078'});
  for (const [x,z] of [[12,-27],[-14,-48],[-12,19],[18,1],[33,6],[73,16],[124,29],[-24,50],[-49,91],[-30,112]]) {
    const post=new THREE.Mesh(postGeometry,postMaterial);
    post.position.set(x,2.64,z);
    const lamp=new THREE.Mesh(lampGeometry,lampMaterial);
    lamp.position.set(x+.22,5.22,z);
    scene.add(post,lamp);
  }

}
function skyDome() {
  const material=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{skyColor:{value:new THREE.Color()},cover:{value:0},sunGlow:{value:0},clock:{value:0}},
    vertexShader:`varying vec3 direction;
      void main(){ direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 direction;
      uniform vec3 skyColor;
      uniform float cover,sunGlow,clock;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 ray=normalize(direction);
        float height=smoothstep(-.06,.63,ray.y);
        vec3 color=skyColor*mix(1.14,.82,height);
        vec2 p=ray.xz*3./max(.18,ray.y+.18)+vec2(clock*.008,0.);
        float cloud=smoothstep(.27,.70,.68*noise(p)+.32*noise(2.3*p));
        color=mix(color,skyColor*mix(.69,1.30,cloud),cover*smoothstep(-.04,.18,ray.y));
        float sun=pow(max(0.,dot(ray,normalize(vec3(-.52,.42,.50)))),29.);
        gl_FragColor=vec4(mix(color,vec3(.94,.84,.68),sun*sunGlow),1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome=new THREE.Mesh(new THREE.SphereGeometry(610,24,12),material);
  dome.renderOrder=-100;
  scene.add(dome);
  return dome;
}
let skyMesh,weatherTick,daylight,lastWeatherLabel,downtownLighting,wildlife;
const weatherLabel=$('#weather');
function frame(now) {
  const dt=Math.min(.05,(now-(last||now))/1000);
  const railDt=(now-(last||now))/1000;
  last=now;
  sceneTransition.tick(dt);
  if(indoor?.doorLab){indoor.tickDoor(dt,camera.position);renderer.domElement.dataset.doorState=indoor.door.state;renderer.domElement.dataset.doorPlayerZ=String(camera.position.z);}else{delete renderer.domElement.dataset.doorState;delete renderer.domElement.dataset.doorPlayerZ;}
  const active=moving&&!sceneTransition.active&&!indoor&&!places.open&&!details.open;
  let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}
  const sampled=drivePadReader.sample(pads,active&&!document.hidden&&document.hasFocus());
  const physical=drivePadReader.armed?Array.from(pads).find(p=>p?.connected&&p.mapping==='standard'&&p.index===drivePadReader.index):null;
  if(active&&!driver?.driving&&(sampled.edges.includes(0)||sampled.edges.includes(3))&&!document.activeElement?.matches('button,a,input'))driver?.activate();
  const driving=driver?.frame(dt,keys,input,physical,sampled.edges,now/1000,weatherTick.isRaining(),active&&!sceneTransition.active,sceneTransition.active)??false;
  let cinemaFrame={pitchOffset:0,entryOpacity:0};
  if(driving){walkCinema.reset();nearby.hidden=true;const vehiclePosition=driver.position;refreshTiles(vehiclePosition.x,vehiclePosition.z);}
  else if(indoor?.seated&&!sceneTransition.active){
    const seat=indoor.seated;keys.clear();camera.position.lerp(new THREE.Vector3(seat.x,seat.y,seat.z),Math.min(1,10*dt));
    yaw-=input.look.x*2*dt;pitch=THREE.MathUtils.clamp(pitch-input.look.y*1.5*dt,-1.15,1.15);camera.rotation.set(pitch,yaw,0,'YXZ');nearby.hidden=false;nearby.textContent='Seated · menu / stand';current=indoor.stations.find(s=>s.userData.demoMenu);
  }
  else if(moving&&!sceneTransition.active&&!places.open&&!details.open) {
    const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x;
    const z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
    yaw-=input.look.x*2*dt;
    pitch=THREE.MathUtils.clamp(pitch-input.look.y*1.5*dt,-1.15,1.15);
    const factor=5.8*dt/Math.max(1,Math.hypot(x,z));
    const px=camera.position.x+(Math.cos(yaw)*x+Math.sin(yaw)*z)*factor;
    const pz=camera.position.z+(-Math.sin(yaw)*x+Math.cos(yaw)*z)*factor;
    if(surface(px,camera.position.z)!==null&&(indoor||!driver||driver.clearWalk(px,camera.position.z))) camera.position.x=px;
    if(surface(camera.position.x,pz)!==null&&(indoor||!driver||driver.clearWalk(camera.position.x,pz))) camera.position.z=pz;
    const floor=surface(camera.position.x,camera.position.z,true)||0;
    if(!indoor){renderer.domElement.dataset.walkFloor=String(floor);}else delete renderer.domElement.dataset.walkFloor;
    camera.position.y=THREE.MathUtils.lerp(camera.position.y,1.68+floor,Math.min(1,12*dt));
    const movingForward=z<-.15,lookDistance=1.2;
    const ahead=movingForward?surface(camera.position.x-Math.sin(yaw)*lookDistance,camera.position.z-Math.cos(yaw)*lookDistance,true):null;
    cinemaFrame=walkCinema.tick(dt,{moving:movingForward,currentFloor:floor,aheadFloor:ahead,distance:lookDistance,manualLook:Math.abs(input.look.x)+Math.abs(input.look.y)>.05||Boolean(pointer)});
    camera.rotation.set(THREE.MathUtils.clamp(pitch+cinemaFrame.pitchOffset,-1.15,1.15),yaw,0,'YXZ');
    if(indoor?.surfaceHeight){renderer.domElement.dataset.stairFloor=String(floor);renderer.domElement.dataset.cinemaPitch=String(cinemaFrame.pitchOffset);}else{delete renderer.domElement.dataset.stairFloor;delete renderer.domElement.dataset.cinemaPitch;}
    if(!indoor){refreshTiles(camera.position.x,camera.position.z);prepareDrive();}
    if(metro&&indoor===metro) {
      metro.tick(Math.min(.25,railDt));updateMetro();
    } else if(indoor?.doorLab) {
      const close=Math.hypot(camera.position.x,camera.position.z)<=2.3;current=close?indoor.stations[0]:null;nearby.hidden=!close;if(close)nearby.textContent=indoor.door.target?'Close door':'Open door';
    } else if(indoor) {
      current=indoor.stations.filter(screen=>screen.position.distanceTo(camera.position)<3.4)
        .sort((a,b)=>a.position.distanceTo(camera.position)-b.position.distanceTo(camera.position))[0];
      nearby.hidden=!current;
      if(current) nearby.textContent=current.userData.resortGame?'Play '+gameNames[current.userData.resortGame]:current.userData.demoSeat?'Sit at table':current.userData.demoMenu?'Browse demo menu':current.userData.demoItem?'Browse '+current.userData.demoItem.name:current.userData.demoCheckout?'Demo checkout':current.userData.harborStation?current.userData.harborStation.title:current.userData.exhibit?current.userData.exhibit.title:current.userData.pickup?'Preview pickup':'Explore 1AGE '+current.userData.application.name;
    }
    if(!indoor&&now-lastNearby>150) {
      current=markers.map(marker=>{const p=marker.userData.streetPosition||marker.position;return {id:marker.userData.id,distance:Math.hypot(p.x-camera.position.x,p.z-camera.position.z)};})
        .filter(marker=>marker.distance<(doorSuites.has(marker.id)?3:21)).sort((a,b)=>Number(doorSuites.has(b.id))-Number(doorSuites.has(a.id))||a.distance-b.distance)[0]?.id;
      nearby.hidden=!current;
      if(current) nearby.textContent=doorSuites.has(current)?'Enter '+doorSuites.get(current).title:record(current)?.name||'Place details';
      const corner=nearestIntersection(intersections,camera.position.x,camera.position.z);
      const name=inMall(camera.position.x,camera.position.z)?'National Mall · Landscape preview':inDowntown(camera.position.x,camera.position.z)?downtownStreetName(camera.position.x,camera.position.z)+' · Preview':corner?.blades.map(blade=>blade.label).join(' / ')||'';
      const street=$('#current-street');
      if(street.textContent!==name) street.textContent=name;
      street.hidden=!name;
      for(const post of signposts.children) post.visible=post.position.distanceTo(camera.position)<140;
      lastNearby=now;
    }
  }
  if(!indoor)for(const tile of tiles.values())if(tile.group.visible)tile.signals?.update(now/1000);
  const veil=$('#cinema-veil');if(veil){veil.style.opacity=String(Math.max(cinemaFrame.entryOpacity,sceneTransition.opacity));veil.style.pointerEvents=sceneTransition.active?'auto':'none';}
  const signalNote=$('#signal-note');if(signalNote)signalNote.hidden=Boolean(indoor)||![...tiles.values()].some(tile=>tile.group.visible&&tile.signals?.heads.some(p=>Math.hypot(p.x-camera.position.x,p.z-camera.position.z)<90));
  for(const marker of markers) marker.visible=(marker.userData.streetPosition||marker.position).distanceTo(camera.position)<115;
  weatherTick(dt,camera,Boolean(indoor&&!indoor.weatherExterior),driver?.cockpit??false,indoor?.weatherExterior||null);
  if(!indoor){
    const uniforms=skyMesh.material.uniforms;
    uniforms.skyColor.value.copy(scene.background);
    uniforms.sunGlow.value=Math.max(0,(daylight.intensity-.12)/2.35)*.42;
    if(lastWeatherLabel!==weatherLabel.textContent){
      lastWeatherLabel=weatherLabel.textContent;
      uniforms.cover.value=/partly|few clouds/i.test(lastWeatherLabel) ? .48 :
        /cloud|overcast|rain|snow|storm|fog|mist|drizzle|haze/i.test(lastWeatherLabel) ? .9 : .06;
    }
    uniforms.clock.value=now/1000;
    scene.fog.density=(low?.006:.0047)*180/scene.fog.far;
  }
  if(downtownLighting){downtownLighting.group.visible=!indoor&&inDowntown(camera.position.x,camera.position.z);downtownLighting.update(daylight.intensity);}
  wildlife?.update(dt,camera.position,{active:!indoor&&inMall(camera.position.x,camera.position.z),raining:weatherTick.isRaining(),daylight:daylight.intensity,clear:(x,z)=>surface(x,z)!==null,water:(x,z)=>poolContains(x,z,.5)&&tiles.has(tileId(x,z))});
  skyMesh.position.copy(camera.position);
  indoor?.trafficTick?.(dt);
  updateWater(now/1000);
  if(worldMap){worldMap.setAvailable(Boolean(moving&&!indoor));if(!indoor&&moving)worldMap.updatePose(driver?.driving?driver.mapPose:{x:camera.position.x,z:camera.position.z,heading:yaw,forward:'negative-z'},now);}
  if(indoor?.harborZone==='resort'){
    const state=indoor.tickResort?.(dt),data=renderer.domElement.dataset;
    data.resortVenue=indoor.casinoVenue||'mgm-national-harbor';data.resortZ=String(camera.position.z);data.resortX=String(camera.position.x);data.resortSeated=String(Boolean(indoor.resortReturn));
    if(state){data.resortCards=String(state.count);data.resortDealing=String(state.moving);data.resortPokerPhase=state.phase;
      if(state.blackjack){data.resortBlackjackCards=String(state.blackjack.count);data.resortBlackjackDealing=String(state.blackjack.moving);}
      if(state.roulette){data.resortRouletteMoving=String(state.roulette.moving);data.resortRouletteNumber=state.roulette.number===null?'':String(state.roulette.number);}
      if(state.reels)data.resortReelStates=JSON.stringify(state.reels);
    }
  }else{for(const key of ['resortVenue','resortZ','resortX','resortSeated','resortCards','resortDealing','resortPokerPhase','resortBlackjackCards','resortBlackjackDealing','resortRouletteMoving','resortRouletteNumber','resortReelStates'])delete renderer.domElement.dataset[key];}
  if(now>=nextEmploymentRefresh){nextEmploymentRefresh=now+60000;void refreshEmployment();}
  if(now-lastEmploymentUpdate>=250){lastEmploymentUpdate=now;employmentPanel.update(employmentHolograms.update({position:camera.position,businesses:indoor?[]:employmentBusinesses,openings:employmentOpenings}));}
  renderer.render(indoor?.scene||scene,camera);
}
function bind(canvas) {
  const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
  addEventListener('keydown',event=>{
    if(!event.repeat&&!sceneTransition.active&&!places.open&&!details.open&&!indoor&&moving&&!event.target.closest?.('input,select,textarea')&&event.code==='KeyG'){event.preventDefault();worldMap?.setOpen(!worldMap.open);return;}
    if(event.code==='Escape'&&worldMap?.open&&!places.open&&!details.open){event.preventDefault();worldMap.setOpen(false);return;}
    if(sceneTransition.active||places.open||details.open||event.target.closest?.('button,input,a,.world-map-panel')) return;
    if(movementKeys.has(event.code)||(driver?.driving&&event.code==='Space')) {event.preventDefault();keys.add(event.code);}
    if(!event.repeat&&!indoor)driver?.toggle(event.code);
    if(event.code==='KeyE'&&!event.repeat) {
      if(indoor?.doorLab&&indoor.interact(camera.position.x,camera.position.z))return;
      if(moving&&!indoor&&driver?.activate())return;
      if(metro&&indoor===metro) boardMetro();
      else if(current) activate(current);
    }
  });
  addEventListener('keyup',event=>keys.delete(event.code));
  addEventListener('blur',()=>{keys.clear();pointer=null;input=emptyInput();});
  subscribeInput(state=>{input=state;});
  for(const dialog of [places,details]) dialog.addEventListener('close',()=>{
    keys.clear();input=emptyInput();
    if(dialog===details&&indoor?.harborZone==='resort'&&!details.open&&!places.open){
      const pose=indoor.resortReturn;if(pose){camera.position.copy(pose.position);yaw=pose.yaw;pitch=pose.pitch;camera.rotation.set(pitch,yaw,0,'YXZ');indoor.resortReturn=null;walkCinema.reset();}
      canvas.focus({preventScroll:true});
      canvas.dataset.resortClose=String(Number(canvas.dataset.resortClose||0)+1);
    }
  });
  canvas.addEventListener('pointerdown',event=>{
    if(sceneTransition.active||event.button!==0||pointer) return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(event.pointerId);
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0};
  });
  canvas.addEventListener('pointermove',event=>{
    if(sceneTransition.active||pointer?.id!==event.pointerId) return;
    const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
    if(driver?.driving)driver.dragLook(dx,dy);
    else {walkCinema.manualLook();yaw-=dx*.004;pitch=THREE.MathUtils.clamp(pitch-dy*.004,-1.15,1.15);}
    pointer={...pointer,x:event.clientX,y:event.clientY,distance:pointer.distance+Math.hypot(dx,dy)};
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,event=>{
    if(pointer?.id!==event.pointerId) return;
    if(name==='pointerup'&&pointer.distance<7&&!driver?.driving) {
      const bounds=canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(2*(event.clientX-bounds.left)/bounds.width-1,1-2*(event.clientY-bounds.top)/bounds.height),camera);
      const hit=ray.intersectObjects(indoor?indoor.stations:markers).find(item=>item.object.visible&&item.distance<(indoor?4:24));
      if(hit) activate(indoor?hit.object:hit.object.userData.id);
    }
    pointer=null;
  });
  $('#map-button').addEventListener('click',()=>{if(sceneTransition.active)return;keys.clear();populateList();places.showModal();});
  nearby.addEventListener('click',()=>{if(sceneTransition.active)return;if(indoor?.doorLab){indoor.interact(camera.position.x,camera.position.z);return;}if(indoor?.seated)return showDiningMenu();return metro&&indoor===metro?boardMetro():activate(current);});
  for(const [id,dir] of [['rail-north',-1],['rail-south',1]]) $('#'+id).onclick=()=>{metro.depart(dir);updateMetro();renderer.domElement.focus();};
  $('#rail-transfer').onclick=()=>{if(metro?.transfer)enterMetro({railStop:TRANSFER,railLine:metro.transfer});};
  $('#place-search').addEventListener('input',populateList);
  for(const dialog of [places,details]) dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
  addEventListener('resize',()=>{
    camera.aspect=innerWidth/innerHeight;
    camera.fov=innerWidth<600 ? 70 : 64;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight,false);
  });
}
async function start() {
  const [geo,style,region,catalog,streetData]=await Promise.all([
    json('geography/index.json'),json('designs.json'),json('../space/data/dmv.json'),json('../space/data/catalog.json'),
    json('geography/intersections.json'),
  ]);
  geography={...geo,tiles:[...geo.tiles,...downtownTiles,...mallTiles],districtBounds:[...geo.districtBounds,downtownBounds,mallBounds]};
  designs={...style,...downtownDesigns};
  intersections=streetData;
  destinations=new Map(region.destinations.map(row=>[row.id,{...row,sourceUrl:region.sources[row.source]}]));
  properties=new Map(catalog.properties.filter(row=>row.protection?.zoneId==='hq2').map(row=>[row.id,row]));
  sources=new Map(catalog.sources.map(row=>[row.id,row]));
  businesses=new Map(catalog.businessProfiles.map(row=>[row.id,row]));
  try {
    renderer=new THREE.WebGLRenderer({antialias:!low,powerPreference:low?'low-power':'default'});
  } catch {
    status.replaceChildren('3D rendering is unavailable. ',link('Browse the Space catalog','../catalog.html'));
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.28:1.6));
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.domElement.tabIndex=0;
  renderer.domElement.setAttribute('aria-label','Street view. Walk with WASD or the left joystick.');
  $('#district').append(renderer.domElement);
  applyGeographicGrade();
  const sky='#b3c4ca';
  scene.background=new THREE.Color(sky);
  scene.fog=new THREE.FogExp2(sky,low?.006:.0047);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),new THREE.MeshLambertMaterial({color:'#77765d'}));
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.013;
  const ambient=new THREE.HemisphereLight('#f2f7ff','#9b9281',2.25);
  scene.add(ground,ambient);
  const light=new THREE.DirectionalLight('#ffe7bc',2.15);
  light.position.set(-90,80,110);
  scene.add(light);
  skyMesh=skyDome();
  daylight=light;
  const preview=weatherPreview(location.search);
  weatherTick=attachWorldSky({scene,sun:light,ambient,...weatherRegions.dc,status:weatherLabel,roadMaterials:cityRoadMaterials,sampleSplash:rainSplash,preview});
  streetscape();
  const station=record('anacostia-metro');
  const [sx,sz]=station.arrival;
  makeStorefrontSign({text:'ANACOSTIA · GREEN LINE',destinationId:station.id,arrival:station.arrival,face:[sx-3,sz+2]});
  const west=record('navy-yard-half-street');
  const [wx,wz]=west.arrival;
  const pylon=new THREE.Mesh(new THREE.BoxGeometry(.62,3.7,.64),new THREE.MeshLambertMaterial({color:'#413c35'}));
  pylon.position.set(wx,1.85,wz-3.5);
  scene.add(pylon);
  makeStorefrontSign({text:'NAVY YARD–BALLPARK',destinationId:west.id,arrival:west.arrival,face:[wx,wz-3.5]});
  signposts=intersectionSigns([...intersections,...downtownJunctions]);
  scene.add(signposts);
  wildlife=createWildlife(THREE,[...mallWildlife,...poolWildlife]);scene.add(wildlife.group);
  downtownLighting=createDowntownLighting(THREE);downtownLighting.group.visible=false;scene.add(downtownLighting.group);
  Object.values(designs).forEach(design=>design.signs.forEach(makeStorefrontSign));
  downtownSigns.forEach(makeStorefrontSign);

  ray=new THREE.Raycaster();
  worldMap=createWorldMap({button:$('#world-map-toggle'),title:'1AGE World · HQ2',credit:'OSM contributors · ODbL / DC OCTO · previews dashed',onInput:()=>{keys.clear();},onToggle:open=>{if(open)mapLoader?.load();renderer.domElement.focus({preventScroll:true});},getStatus:()=>mapLoader?.status()||''});
  worldMap.setAvailable(false);
  mapLoader=createTileMapLoader({map:worldMap,keys:[...new Set(geography.tiles)],previewKeys:[...downtownTiles,...mallTiles],read:key=>downtownTile(key)||mallTile(key)||json('geography/'+key+'.json')});
  worldMap.setLayer('destinations',{markers:[...destinations.values()].filter(r=>Array.isArray(r.arrival)).map(r=>({point:r.arrival,label:r.shortName||r.name}))});
  bind(renderer.domElement);
  $('#exit-suite').onclick=exitSuite;
  const enter=()=>{
    if(indoor===metro&&metro){
      indoor=null;current=null;nearby.hidden=true;
      $('#rail-actions').hidden=true;$('#exit-suite').hidden=true;$('#map-button').hidden=false;
      $('h1').textContent='Historic Anacostia';
    }else exitSuite();
    const target=record(new URL(location.href).searchParams.get('destination'));
    if(target?.railStop&&!target.arrival){enterMetro(target);return;}
    arrive(target?.arrival ? target : record('hq2-gateway'),{historyMode:false,focus:false});
    if(target&&!target.arrival) showPlace(target);
  };
  addEventListener('popstate',enter);
  enter();
  renderer.setAnimationLoop(frame);
}
start().catch(error=>{
  console.error(error);
  status.replaceChildren('Historic Anacostia could not load. ',link('Browse the Space catalog','../catalog.html'));
});
