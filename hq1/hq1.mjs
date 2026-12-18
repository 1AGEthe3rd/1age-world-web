import {carryApplication} from '../world/gameplay/application-context.mjs';
import {createWorldMap} from '../world/gameplay/world-map.mjs';
import {sceneRoad,portlandMapLayer,portlandPlayerPose} from './portland/world-map-adapter.mjs';
import {createVenueTransition,localVenueDestination} from '../world/gameplay/venue-transition.mjs';
import {createWalkCinema} from '../world/gameplay/cinematic-camera.mjs';
import {mountPortlandTraffic} from './portland/street-traffic.mjs';
import {createAnimalWildlife} from './portland/animal-wildlife.mjs';
import {javanReviewViews} from './portland/javan-visuals.mjs';
import {demoFleet} from './portland/demo-fleet.mjs';
import {createVan} from './portland/van.mjs';
import {plazaReviewViews} from './portland/plaza-survey.mjs';
import {mountUrbanKingdom} from './portland/urban-kingdom-ui.mjs';
import {buildUrbanKingdomRoom} from './portland/urban-kingdom-room.mjs';
import {mountOpenhausInfo} from './portland/openhaus-info-ui.mjs';
import {mountJavanCatalog} from './portland/javan-catalog-ui.mjs';
import {mountRadio} from './portland/nlc-radio-ui.mjs';
import {buildOpenhausRadioRoom} from './portland/openhaus-radio-room.mjs';
import {buildJavanInterior} from './portland/javan-interior.mjs';
import {mountMerchantPlaces} from './portland/merchant-places-ui.mjs';
import {mountMlkCorridorDirectory} from './portland/mlk-directory-ui.mjs';
import { buildOpenhaus } from './portland/openhaus.mjs';
import {portlandSky} from './portland/weather.mjs';
import {buildAlbertaBlocks} from './portland/alberta-blocks.mjs';
import {buildChurch,churchFrontages} from './portland/church.mjs';
import {buildKillingsworth} from './portland/killingsworth.mjs';
import {buildShowrooms,stops} from './portland/showrooms.mjs';
import {createActivities} from './portland/activities.mjs';
import { buildJarrettBlock, jarrettBlock } from './portland/jarrett.mjs';
import * as THREE from '../space/shared/three.module.js';
import { subscribeInput } from '../space/shared/gamepad.mjs';
import { PadReader } from '../space/shared/gamepad-model.mjs';
import { approachAt, arrivalFor, interiorFor, neighborhood, returnToVenue, venueUrl } from './venues.mjs';
import { buildFacade, buildStreet, buildWorkroom, buildingFootprint, districtBounds, neighboringBuildings, streetscapeMaterials } from './streetscape.mjs';

import { buildNorthLeftChefSite } from './northleftchef-site.mjs';
import { applyHQ1VisualQuality } from './visual-quality.mjs';
import { NNB_VENUE, besutoTravelState, besutoFromHQ1, isTravelReview } from './besuto-travel.mjs';

const host = document.querySelector('#district');
const hint = document.querySelector('#guidance');
const entry = document.querySelector('#venue-entry');
const defaultHint = hint.textContent;
const search = new URLSearchParams(location.search);
const preview = search.get('preview') === '1';
const interior = interiorFor(search);
const roomBounds = { minX:-4.76, maxX:4.76, minZ:-6.77, maxZ:6.68 };
if (preview) document.body.classList.add('project-preview');

function renderDistrict() {
  const cinematic=!preview&&search.get('cinema')==='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const walkCinema=cinematic?createWalkCinema():null;
  const visualProfile = preview && search.get('quality') === 'cinematic' ? 'cinematic' : 'balanced';
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: visualProfile === 'cinematic' ? 'high-performance' : 'low-power' });
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b6c4ca');
  scene.fog = new THREE.Fog('#b6c4ca', 51, 117);
  const camera = new THREE.PerspectiveCamera(64, 1, .1, 130);
  const playingBesuto=(search.get('app')==='nnb'||search.get('avatar')==='besuto')&&!preview;
  const travelState=besutoTravelState(search);
  let besuto=null;
  let walkingRenderCamera=camera;
  const carryBesuto=value=>{
    if(!playingBesuto)return value;
    const url=new URL(value,location.href);
    if(url.origin!==location.origin||url.pathname!==location.pathname)return value;
    url.searchParams.set('app','nnb');
    url.searchParams.set('avatar','besuto');
    url.searchParams.set('headwear',travelState.headwear);
    url.searchParams.set('lookSensitivity',travelState.lookSensitivity);
    if(isTravelReview(location))url.searchParams.set('travelReview','1');
    return url.pathname+url.search+url.hash;
  };
  const start = interior ? { x:0, z:4.9, heading:0 } : (Object.hasOwn(stops,search.get('stop')) && !search.has('return') ? stops[search.get('stop')] : arrivalFor(search));
  camera.position.set(start.x, 1.75, start.z);
  let yaw = start.heading, pitch = 0;
  const view = search.get('view');
  const previewCameras = {
    ...plazaReviewViews,
    ...javanReviewViews,
    sumner: {position:[-4,2.35,-17],target:[18,2.3,-24]},
    church: {position:[-4,2.25,-79],target:[18,2.2,-89]},
    killingsworth: {position:[-2,2.6,-49],target:[4,2.5,-70]},
    jarrett: { position:[-6.3,2.45,-162], target:[6,2.5,-132] },
    neighborhood: { position:[-8.5,3.2,-23], target:[-15,2.73,-32] },
    street: { position:[-4.6,2.14,6.35], target:[-1.4,2.05,-30] },
    nnb: { position:[-.8,2.65,-30.3], target:[-12.1,2.48,-31] },
    northleftchef: { position:[-6.8,2.8,-84.5], target:[-16.5,2.0,-95.2] },
    plaza: {position:[11.4,2.2,7.4],target:[20.0,1.5,3.5]},
    'plaza-frontage': {position:[29.6,2.4,8.1],target:[18.0,2.0,3.25]},
    alberta: { position:[10.7,2.20,15.3], target:[25.5,2.12,13.0] },
    workroom: { position:[-.8,2.61,-9.8], target:[-12.9,2.45,-14.1] },
  };
  const blockers = [];
  const doorTargets = new Map();
  const materials = new Map();
  const boxBatches = new Map();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const surfaceMaterial = streetscapeMaterials();
  const roadMaterials = new Set(),mapRoadMaterials=new Set(),mapRoads=[],mapFootprints=[];
  const material = (kind,...args) => {
    const value=surfaceMaterial(kind,...args);
    if(kind==='asphalt'){roadMaterials.add(value);if(args[0]==='#494b48')mapRoadMaterials.add(value);}
    return value;
  };
  let interiorDoor, signals, activities;

  function box(x, y, z, w, h, d, color, { glow = false, parent = scene, unbatched = false } = {}) {
    const key = color + ':' + glow;
    if (typeof color === 'string' && !materials.has(key)) {
      materials.set(key, glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness:.87 }));
    }
    const paint = typeof color === 'string' ? materials.get(key) : color;
    const mesh = new THREE.Mesh(unit, paint);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    if(!preview&&!interior&&parent===scene&&mapRoadMaterials.has(paint)&&h<=.06&&w>=3&&d>=3)mapRoads.push(sceneRoad(x,z,w,d));
    if (!unbatched) {
      if (!boxBatches.has(paint)) boxBatches.set(paint, []);
      boxBatches.get(paint).push(mesh);
    }
    return mesh;
  }

  function flushBoxes() {
    scene.updateMatrixWorld(true);
    for (const [paint, meshes] of boxBatches) {
      const batch = new THREE.InstancedMesh(unit, paint, meshes.length);
      for (const [i, mesh] of meshes.entries()) {
        batch.setMatrixAt(i, mesh.matrixWorld);
        mesh.removeFromParent();
      }
      scene.add(batch);
    }
  }

  function sign(label, parent, x, y, z, width, { color='#f4f0e5', background='#24362d', weight='700' } = {}) {
    const canvas = Object.assign(document.createElement('canvas'), { width:1024, height:128 });
    const ctx = canvas.getContext('2d');
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, canvas.width-16, canvas.height-16);
    }
    ctx.fillStyle = color;
    ctx.font = weight + ' 67px system-ui';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(label, canvas.width/2, 63, canvas.width-80);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width/8), new THREE.MeshBasicMaterial({ map:texture, transparent:!background }));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const builder = { box, sign, scene, material };
  if (interior) {
    interiorDoor = interior.destination.interior==='javan' ? buildJavanInterior(builder,blockers) : interior.destination.interior==='nlc-radio' ? buildOpenhausRadioRoom(builder,blockers) : interior.destination.interior==='urban-merch' ? buildUrbanKingdomRoom(builder,blockers) : buildWorkroom(builder);
    document.querySelector('h1').textContent = interior.name;
    document.querySelector('header a').href = returnToVenue(interior);
    document.querySelector('header a').textContent = 'Return to HQ1';
  } else {
    buildStreet(builder);
    buildChurch(builder);
    buildAlbertaBlocks(builder);
    buildJarrettBlock(builder);
    const albertaSignal=buildShowrooms(builder,blockers);
    const killingsworthSignal=buildKillingsworth(builder);
    signals=seconds=>{albertaSignal(seconds);killingsworthSignal(seconds);};
    if (!preview) activities=createActivities(scene,camera,clear,{cinematic});
    else if(Object.hasOwn(javanReviewViews,view))for(const p of demoFleet)createVan(scene,p.x,p.z,p.heading,p.color,p);
    for (const building of [...neighboringBuildings, ...jarrettBlock, ...churchFrontages, ...neighborhood.venues]) {
      if (building.appearance.style === 'nlc') {
        doorTargets.set(building.id, buildNorthLeftChefSite(builder));
      } else if (building.appearance.style === 'openhaus') {
        doorTargets.set('hq1-openhaus-radio',[buildOpenhaus(builder, building, blockers)]);
      } else {
        const door = buildFacade(builder, building);
        if (building.id) doorTargets.set(building.id, [door]);
      }
      const footprint=buildingFootprint(building);blockers.push(footprint);mapFootprints.push(footprint);
    }
    const loader = new THREE.TextureLoader();
    const logo = loader.load('../assets/1age-logo.svg', () => {
      if (preview) renderer.render(scene, camera);
    });
    logo.colorSpace = THREE.SRGBColorSpace;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(.76,.76),
      new THREE.MeshBasicMaterial({map:logo,transparent:true}));
    plaque.position.set(-14.65,1.45,19.24);
    plaque.rotation.y = Math.PI/2;
    box(-14.83,1.45,19.24,.32,1.17,1.14,'#27332c');
    scene.add(plaque);
  }
  flushBoxes();
  const ambient=new THREE.HemisphereLight('#e4efff','#82715c',interior ? 2.6 : 2.05);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight('#fff0d9',2.35);
  sun.position.set(18,14,11);
  scene.add(sun);
  applyHQ1VisualQuality({renderer,scene,sun,profile:visualProfile,devicePixelRatio});
  if(playingBesuto){
    import('./besuto-player.mjs').then(({addBesutoPlayer})=>addBesutoPlayer(THREE,scene,travelState,start.heading))
      .then(player=>{besuto=player;})
      .catch(error=>{hint.textContent='Besuto outfit unavailable: '+error.message;hint.style.display='';});
  }
  const weather=!interior && !preview ? portlandSky(scene,sun,ambient,roadMaterials) : null;

  // NLC Acid Lofi 001: an opt-in presentation layer, never a new map.
  // The existing NorthLeftChef return route is the normal entry point.
  // nlc=1 is carried across local HQ1 navigation, not used as authentication.
  const nlcEligible=search.get('app')==='nlc'||search.get('return')==='hq1-northleftchef'||['1','off'].includes(search.get('nlc'));
  let nlcEnabled=nlcEligible&&search.get('nlc')!=='off';
  let nlcCapture=false;
  let nlcGrade=search.get('nlcGrade')==='dream'?'dream':'acid';
  let nlcArtwork=search.get('nlcArt')!=='off';
  const nlcRoot=document.body;
  const nlcStyle=document.createElement('style');
  nlcStyle.textContent=`
    body.nlc-acid #district > canvas{filter:contrast(1.16) saturate(1.55) brightness(.93)}
    body.nlc-acid.nlc-dream #district > canvas{filter:contrast(1.24) saturate(1.82) brightness(.89)}
    body.nlc-acid #district::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 52% 46%,transparent 42%,#20063238 78%,#10031b94 100%);z-index:1}
    body.nlc-acid.nlc-art #district::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:2;opacity:.16;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.83' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.65' filter='url(%23n)'/%3E%3C/svg%3E");background-size:96px 96px;mix-blend-mode:soft-light}
    body.nlc-acid.nlc-art #district::after{background:radial-gradient(ellipse at 50% 44%,transparent 38%,#45127d38 78%,#130322a0 100%),repeating-linear-gradient(0deg,transparent 0 3px,#0a03230d 3px 4px)}
    #nlc-film-tools{position:fixed;z-index:90;right:max(10px,env(safe-area-inset-right));bottom:calc(max(10px,env(safe-area-inset-bottom)) + 146px);display:flex;gap:5px;flex-wrap:wrap;max-width:min(94vw,330px);justify-content:flex-end}
    #nlc-film-tools button{min-height:39px;padding:6px 11px;border:1px solid #8b3cff;border-radius:19px;background:#100719ee;color:#ffb1df;font:600 12px system-ui;touch-action:manipulation}
    #nlc-film-tools button[aria-pressed=true]{border-color:#1bfd9c;color:#1bfd9c}
    body.nlc-filming{background:#000}
    body.nlc-scenic #oneage-controller,body.nlc-scenic .drive-panel,body.nlc-scenic footer{visibility:hidden!important}
    body.nlc-filming header,body.nlc-filming footer,body.nlc-filming #hq1-map,body.nlc-filming #hq1-map-panel{visibility:hidden!important}
    body.nlc-filming #oneage-controller,body.nlc-filming .drive-panel{opacity:0!important}
    body.nlc-filming #nlc-film-tools{bottom:auto;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));width:48px;height:48px;opacity:0}
    body.nlc-filming #nlc-film-tools button:not(#nlc-film-capture){display:none}
    body.nlc-filming #nlc-film-capture{font-size:0;width:48px;height:48px;padding:0}
    body.nlc-filming #nlc-film-capture:focus-visible{outline:2px solid #1bfd9c}
    @media(max-height:450px) and (orientation:landscape){#nlc-film-tools{bottom:72px}}
  `;
  if(nlcEligible)document.head.append(nlcStyle);
  let nlcModeButton,nlcGradeButton,nlcCaptureButton,nlcArtButton,nlcMusicButton,nlcCameraButton,nlcAvatarButton;
  // Build 006: optional original NLC mascot, entirely procedural geometry.
  // Prototype interpretation, not an imported or finalized character model.
  let nlcAvatarSelected=search.get('nlcAvatar')==='1';
  let nlcActor=null;
  function createNlcActor(){
    const root=new THREE.Group();root.name='NorthLeftChef mascot';root.visible=false;scene.add(root);
    const body=new THREE.Group();root.add(body);
    const paint=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:.67,emissive:color,emissiveIntensity:emissive});
    const orange=paint('#ff9000',.25),purple=paint('#8500ff',.26),pink=paint('#ff1493',.22),mint=paint('#1bfd9c',.18),white=paint('#f9edf4',.20),black=paint('#101017');
    const ballGeo=new THREE.SphereGeometry(1,20,14),boxGeo=new THREE.BoxGeometry(1,1,1);
    function mesh(parent,geometry,material,x,y,z,sx=1,sy=sx,sz=sx){
      const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);part.scale.set(sx,sy,sz);parent.add(part);return part;
    }
    function ball(parent,material,x,y,z,sx,sy=sx,sz=sx){return mesh(parent,ballGeo,material,x,y,z,sx,sy,sz);}
    function block(parent,material,x,y,z,sx,sy,sz){return mesh(parent,boxGeo,material,x,y,z,sx,sy,sz);}
    // One circular orange head/body with one black eye; local +Z is the front.
    ball(body,orange,0,1.14,0,.46,.46,.33);
    ball(body,black,.155,1.28,.312,.075,.075,.033);
    // The mint diagonal is a curved surface accent on the back, not an eye obstruction.
    const stripeCurve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.30,.87,-.155),new THREE.Vector3(-.19,1.01,-.293),
      new THREE.Vector3(0,1.17,-.337),new THREE.Vector3(.20,1.33,-.255),new THREE.Vector3(.30,1.41,-.13)
    ]);
    const stripe=new THREE.Mesh(new THREE.TubeGeometry(stripeCurve,16,.033,6,false),mint);body.add(stripe);
    // Arc headband and padded purple earcups.
    const arch=new THREE.Mesh(new THREE.TorusGeometry(.47,.043,8,28,Math.PI),purple);
    arch.position.set(0,1.20,0);body.add(arch);
    for(const side of [-1,1]){
      ball(body,purple,side*.46,1.16,0,.092,.175,.135);
      ball(body,pink,side*.525,1.16,0,.039,.112,.101);
      ball(body,mint,side*.546,1.16,0,.018,.040,.040);
    }
    const arms=[],legs=[];
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(side*.37,1.04,0);body.add(arm);arms.push(arm);
      const upper=ball(arm,black,side*.15,-.12,0,.067,.20,.065);upper.rotation.z=side*.63;
      ball(arm,white,side*.25,-.25,.025,.119,.121,.105);
      ball(arm,white,side*.18,-.22,.085,.064,.066,.065);
      const leg=new THREE.Group();leg.position.set(side*.17,.75,0);root.add(leg);legs.push(leg);
      ball(leg,black,0,-.25,0,.067,.27,.072);
      ball(leg,purple,0,-.62,.075,.14,.115,.225);
      ball(leg,white,0,-.678,.075,.141,.04,.226);
      block(leg,mint,0,-.555,.14,.13,.025,.07);
    }
    const followCamera=new THREE.PerspectiveCamera(64,1,.07,130);
    const target=new THREE.Vector3(),boom=new THREE.Vector3();
    let distance=3.2,phase=0,stepMix=0,placed=false;
    function hide(){root.visible=false;placed=false;}
    function follow(eye,yaw,pitch,dx,dz,dt,clear){
      root.position.set(eye.position.x,0,eye.position.z);
      if(!placed){root.rotation.y=yaw+Math.PI;placed=true;distance=3.2;}
      const speed=Math.hypot(dx,dz)/Math.max(.001,dt);
      const moving=speed>.035;
      if(moving){
        const heading=Math.atan2(dx,dz),delta=heading-root.rotation.y;
        root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-14*dt));
      }
      stepMix+=(Math.min(1,speed/2.0)-stepMix)*(1-Math.exp(-12*dt));
      if(moving)phase+=dt*Math.min(15,4+speed*1.65);
      const reduced=nlcArtMotion.matches;
      const swing=reduced?0:Math.sin(phase)*.48*stepMix;
      const bob=reduced?0:Math.abs(Math.sin(phase))*.043*stepMix;
      body.position.y=bob;
      arms[0].rotation.x=-swing;arms[1].rotation.x=swing;
      legs[0].rotation.x=swing;legs[1].rotation.x=-swing;
      target.set(eye.position.x,1.18,eye.position.z);
      const tilt=THREE.MathUtils.clamp(pitch+.19,-.12,.75);
      boom.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt));
      let allowed=3.2;
      for(let d=.22;d<=3.2;d+=.22){
        if(!clear(target.x+boom.x*d,target.z+boom.z*d)){allowed=Math.max(.18,d-.23);break;}
      }
      distance=Math.min(allowed,distance+(3.2-distance)*(1-Math.exp(-9*dt)));
      followCamera.aspect=eye.aspect;followCamera.fov=eye.aspect<1?72:64;followCamera.updateProjectionMatrix();
      followCamera.position.copy(target).addScaledVector(boom,distance);followCamera.lookAt(target);
      root.visible=distance>.72;
    }
    return {camera:followCamera,hide,follow};
  }
  function nlcAvatarActive(){return nlcEnabled&&nlcAvatarSelected&&!!nlcActor;}
  function nlcEnsureActor(){if(!nlcActor&&nlcEligible&&!preview&&!interior)nlcActor=createNlcActor();}
  function nlcToggleAvatar(){
    nlcAvatarSelected=!nlcAvatarSelected;
    if(nlcAvatarSelected)nlcEnsureActor();
    else nlcActor?.hide();
    if(nlcAvatarSelected)besuto?.hide();
    walkingRenderCamera=camera;syncNlcMode();
  }
  // Build 005: production framing and camera-only shots, never player teleportation.
  const nlcFilm={ratio:'device',shot:'live',pan:false,start:0,aspect:1};
  const nlcFilmCamera=new THREE.PerspectiveCamera(64,1,.1,130);
  const nlcFilmTarget=new THREE.Vector3(),nlcFilmOffset=new THREE.Vector3();
  const nlcShotNames={live:'Live gameplay',northleftchef:'NorthLeftChef exterior',street:'MLK streetscape',alberta:'Alberta Street',killingsworth:'Killingsworth',jarrett:'Jarrett corridor',neighborhood:'Soul District',plaza:'Plaza',church:'Church frontage'};
  let nlcFilmDialog=null,nlcFilmShotSelect=null,nlcFilmPanButton=null,nlcFilmNotice=null;
  function nlcScenic(){return nlcEnabled&&nlcFilm.shot!=='live';}
  function nlcResetCamera(){
    nlcFilm.shot='live';nlcFilm.pan=false;
    if(nlcFilmShotSelect)nlcFilmShotSelect.value='live';
    if(nlcFilmPanButton){nlcFilmPanButton.disabled=true;nlcFilmPanButton.textContent='Pan: Off';nlcFilmPanButton.setAttribute('aria-pressed','false');}
  }
  function nlcFrameSize(){
    const ratio=nlcEnabled&&nlcCapture?nlcFilm.ratio:'device';
    const w=window.innerWidth,h=window.innerHeight;
    const aspect=ratio==='portrait'?9/16:ratio==='landscape'?16/9:w/Math.max(1,h);
    const width=Math.max(1,Math.floor(Math.min(w,h*aspect)));
    const height=Math.max(1,Math.floor(Math.min(h,w/aspect)));
    if(ratio==='device'){host.style.removeProperty('width');host.style.removeProperty('height');host.style.removeProperty('inset');host.style.removeProperty('margin');}
    else{host.style.width=width+'px';host.style.height=height+'px';host.style.inset='0';host.style.margin='auto';}
    nlcFilm.aspect=width/height;return {width,height};
  }
  function nlcCameraFor(source,now){
    if(!nlcScenic()&&(!nlcCapture||nlcFilm.ratio==='device'))return source;
    nlcFilmCamera.copy(source,false);
    if(nlcScenic()){
      const shot=previewCameras[nlcFilm.shot];
      if(!shot)return source;
      nlcFilmCamera.position.fromArray(shot.position);nlcFilmTarget.fromArray(shot.target);
      if(nlcFilm.pan&&!nlcArtMotion.matches){
        // Slow tripod pan, no camera travel through geometry.
        const angle=Math.sin((now-nlcFilm.start)/1000*.14)*.14;
        nlcFilmOffset.copy(nlcFilmTarget).sub(nlcFilmCamera.position).applyAxisAngle(nlcFilmUp,angle);
        nlcFilmTarget.copy(nlcFilmCamera.position).add(nlcFilmOffset);
      }
      nlcFilmCamera.lookAt(nlcFilmTarget);nlcFilmCamera.fov=64;
    }
    nlcFilmCamera.aspect=nlcFilm.aspect;
    nlcFilmCamera.updateProjectionMatrix();nlcFilmCamera.updateMatrixWorld(true);
    return nlcFilmCamera;
  }
  const nlcFilmUp=new THREE.Vector3(0,1,0);
  function mountNlcCamera(){
    const dialog=document.createElement('dialog');dialog.className='merchant-places nlc-radio-dialog';dialog.setAttribute('aria-label','NLC film studio');nlcFilmDialog=dialog;
    const add=(tag,label)=>{const e=document.createElement(tag);e.textContent=label;dialog.append(e);return e;};
    add('h2','NLC Film Studio');
    add('p','Choose a camera and frame. Film hides the HUD; use your device screen recorder. Framing adds black margins when your device does not match the chosen aspect ratio.');
    const ratio=add('select','');ratio.setAttribute('aria-label','Filming aspect ratio');
    for(const [value,label] of [['device','Device / full screen'],['portrait','9:16 · Shorts / Reels'],['landscape','16:9 · YouTube']]){const option=document.createElement('option');option.value=value;option.textContent=label;ratio.append(option);}
    ratio.onchange=()=>{nlcFilm.ratio=ratio.value;resize();};
    const shot=add('select','');shot.setAttribute('aria-label','Filming camera');nlcFilmShotSelect=shot;
    for(const [value,label] of Object.entries(nlcShotNames)){const option=document.createElement('option');option.value=value;option.textContent=label;shot.append(option);}
    nlcFilmNotice=add('p','Live gameplay retains existing walking and vehicle cameras. Scenic cameras pause character input, not the city.');nlcFilmNotice.setAttribute('role','status');
    const pan=add('button','Pan: Off');pan.type='button';pan.disabled=true;pan.setAttribute('aria-pressed','false');nlcFilmPanButton=pan;
    pan.onclick=()=>{nlcFilm.pan=!nlcFilm.pan;nlcFilm.start=performance.now();pan.textContent=nlcFilm.pan?'Pan: On':'Pan: Off';pan.setAttribute('aria-pressed',String(nlcFilm.pan));};
    shot.onchange=()=>{
      if(shot.value!=='live'&&activities?.mapVehiclePose()){
        shot.value='live';nlcFilmNotice.textContent='Exit your vehicle before choosing a scenic camera.';return;
      }
      nlcFilm.shot=shot.value;nlcFilm.start=performance.now();resetEntranceInput();
      pan.disabled=!nlcScenic()||nlcArtMotion.matches;
      if(!nlcScenic()){nlcFilm.pan=false;pan.textContent='Pan: Off';pan.setAttribute('aria-pressed','false');}
      nlcFilmNotice.textContent=nlcScenic()?'Scenic camera selected. Restore live gameplay from Camera.':'Live gameplay selected.';
    };
    const start=add('button','Start clean view');start.type='button';start.onclick=()=>{dialog.close();setNlcCapture(true);};
    const close=add('button','Close');close.type='button';close.onclick=()=>{dialog.close();syncNlcMode();};
    dialog.addEventListener('close',syncNlcMode);
    document.body.append(dialog);
  }
  // Build 004: private local audio, real frequency analysis, no network requests.
  const nlcMusic={audio:null,context:null,analyser:null,bins:null,url:null,bass:0,mid:0,last:0,epoch:0,track:''};
  let nlcMusicDialog=null,nlcMusicStatus=null,nlcMusicPlay=null,nlcMusicFile=null;
  function nlcMusicMessage(message){if(nlcMusicStatus)nlcMusicStatus.textContent=message;}
  function nlcMusicControls(){
    if(nlcMusicPlay)nlcMusicPlay.textContent=nlcMusic.audio&&!nlcMusic.audio.paused?'Pause':'Play';
    if(nlcMusicButton)nlcMusicButton.textContent=nlcMusic.audio&&!nlcMusic.audio.paused?'Music: On':'Music';
  }
  function nlcPauseMusic(){nlcMusic.epoch++;nlcMusic.audio?.pause();nlcMusicControls();}
  function nlcClearTrack(){
    nlcPauseMusic();
    if(nlcMusic.audio){nlcMusic.audio.removeAttribute('src');nlcMusic.audio.load();}
    if(nlcMusic.url)URL.revokeObjectURL(nlcMusic.url);
    nlcMusic.url=null;nlcMusic.track='';nlcMusic.bass=0;nlcMusic.mid=0;nlcMusic.last=0;
    if(nlcMusicFile)nlcMusicFile.value='';
    if(nlcMusicPlay)nlcMusicPlay.disabled=true;
    nlcMusicMessage('Choose an original or authorized local audio file.');
  }
  function mountNlcMusic(){
    const audio=new Audio();audio.preload='metadata';audio.loop=true;audio.volume=.65;
    nlcMusic.audio=audio;
    const dialog=document.createElement('dialog');dialog.className='merchant-places nlc-radio-dialog';dialog.setAttribute('aria-label','NLC private music player');nlcMusicDialog=dialog;
    function add(tag,label){const el=document.createElement(tag);el.textContent=label;dialog.append(el);return el;}
    add('h2','NLC Sound');
    add('p','Play your own original or authorized music while exploring. Audio stays on this device; no upload or public broadcast.');
    nlcMusicStatus=add('p','Choose an original or authorized local audio file.');nlcMusicStatus.setAttribute('role','status');
    const file=add('input','');file.type='file';file.accept='audio/*,.wav,.mp3,.m4a,.ogg,.flac';file.setAttribute('aria-label','Choose local music');nlcMusicFile=file;
    file.onchange=()=>{
      const chosen=file.files?.[0];if(!chosen)return;
      if(chosen.size>150*1024*1024){file.value='';nlcMusicMessage('Choose a track under 150 MB.');return;}
      nlcClearTrack();
      nlcMusic.url=URL.createObjectURL(chosen);nlcMusic.track=chosen.name;
      audio.src=nlcMusic.url;nlcMusicPlay.disabled=false;nlcMusicMessage('Ready: '+chosen.name);
    };
    const volume=add('input','');volume.type='range';volume.min='0';volume.max='1';volume.step='.05';volume.value='.65';volume.setAttribute('aria-label','Music volume');volume.oninput=()=>{audio.volume=Number(volume.value);};
    const loop=add('button','Loop: On');loop.type='button';loop.setAttribute('aria-pressed','true');loop.onclick=()=>{audio.loop=!audio.loop;loop.textContent=audio.loop?'Loop: On':'Loop: Off';loop.setAttribute('aria-pressed',String(audio.loop));};
    nlcMusicPlay=add('button','Play');nlcMusicPlay.type='button';nlcMusicPlay.disabled=true;
    nlcMusicPlay.onclick=async()=>{
      if(!nlcEnabled||!nlcMusic.url)return;
      if(!audio.paused){nlcPauseMusic();nlcMusicMessage('Paused: '+nlcMusic.track);return;}
      const epoch=++nlcMusic.epoch;
      try{
        if(!nlcMusic.context){
          const AudioContextClass=window.AudioContext||window.webkitAudioContext;
          if(AudioContextClass){
            const context=new AudioContextClass();nlcMusic.context=context;
            const analyser=context.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.86;
            const source=context.createMediaElementSource(audio);
            source.connect(analyser);analyser.connect(context.destination);
            nlcMusic.analyser=analyser;nlcMusic.bins=new Uint8Array(analyser.frequencyBinCount);
          }
        }
        // Both operations originate from this user gesture (including iOS).
        const tasks=[audio.play()];if(nlcMusic.context)tasks.push(nlcMusic.context.resume());
        await Promise.all(tasks);
        if(epoch!==nlcMusic.epoch||!nlcEnabled)return;
        nlcMusicMessage('Playing: '+nlcMusic.track+(nlcMusic.analyser?' · visual response enabled':' · analysis unavailable'));
      }catch{
        if(epoch!==nlcMusic.epoch)return;
        nlcPauseMusic();nlcMusicMessage('Could not play this track. Try a supported MP3 or WAV.');
      }finally{nlcMusicControls();}
    };
    const clear=add('button','Remove track');clear.type='button';clear.onclick=nlcClearTrack;
    const close=add('button','Return to city');close.type='button';close.onclick=()=>dialog.close();
    audio.addEventListener('play',nlcMusicControls);audio.addEventListener('pause',nlcMusicControls);audio.addEventListener('ended',nlcMusicControls);
    audio.addEventListener('error',()=>{if(nlcMusic.url){nlcPauseMusic();nlcMusicMessage('Audio could not be decoded.');}});
    document.body.append(dialog);
    addEventListener('pagehide',nlcClearTrack);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)nlcPauseMusic();});
  }
  function nlcSampleMusic(now){
    const state=nlcMusic;
    const dt=Math.min(.1,Math.max(0,(now-(state.last||now))/1000));state.last=now;
    let bass=0,mid=0;
    if(nlcEnabled&&!nlcArtMotion.matches&&state.analyser&&state.audio&&!state.audio.paused&&!state.audio.muted&&state.context?.state==='running'){
      state.analyser.getByteFrequencyData(state.bins);
      const hz=state.context.sampleRate/state.analyser.fftSize;
      const band=(lo,hi)=>{
        const first=Math.max(1,Math.ceil(lo/hz)),end=Math.min(state.bins.length-1,Math.floor(hi/hz));let sum=0,count=0;
        for(let i=first;i<=end;i++){sum+=state.bins[i];count++;}
        return count?sum/(255*count)*state.audio.volume:0;
      };
      bass=band(40,240);mid=band(250,1800);
    }
    const blend=1-Math.exp(-dt*3.2);
    state.bass+=(bass-state.bass)*blend;state.mid+=(mid-state.mid)*blend;
    if(nlcArtMotion.matches){state.bass=0;state.mid=0;}
  }
  // Build 002 — separate, non-interactive art scene group. No material or road edits.
  const nlcArtGroup=new THREE.Group();
  nlcArtGroup.name='NLC Acid Lofi art layer';
  const nlcArtMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const nlcDrifters=[];
  // Build 003: stylized surface palette and weather, applied only for a render.
  const nlcSurfaces=[],nlcRainPaint=[];
  const nlcInk={
    violet:new THREE.Color('#6642a5'), rose:new THREE.Color('#be497f'),
    ochre:new THREE.Color('#e6a05b'), mint:new THREE.Color('#45b6a0'),
    leaf:new THREE.Color('#8c58b7'), road:new THREE.Color('#362545'),
    blue:new THREE.Color('#5269a2'), rain:new THREE.Color('#e19bff')
  };
  if(nlcEligible&&!interior){
    const seen=new Set(),rainSeen=new Set(),hsl={h:0,s:0,l:0};
    scene.traverse(o=>{
      if(!o.material)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m?.color)continue;
        // Reuse the real weather particles; the normal weather engine still decides visibility.
        if((o.isLineSegments&&m.vertexColors&&m.transparent)||
           (o.geometry?.type==='RingGeometry'&&m.transparent&&m.depthWrite===false)){
          if(!rainSeen.has(m)){rainSeen.add(m);nlcRainPaint.push({m,original:new THREE.Color()});}
          continue;
        }
        if(seen.has(m)||!m.isMeshStandardMaterial||m.transparent||m.opacity<1||
          (m.emissiveIntensity>0&&m.emissive?.getHex()!==0))continue;
        seen.add(m);m.color.getHSL(hsl);
        const {h,s,l}=hsl;
        const isRoad=roadMaterials.has(m);
        const isLeaf=['IcosahedronGeometry','SphereGeometry'].includes(o.geometry?.type)&&h>.15&&h<.47&&s>.08;
        // Retain readable markings, signs, traffic lights and almost-black hardware.
        if(!isRoad&&!isLeaf&&(!m.map||l<.045||l>.86))continue;
        const tint=isRoad?nlcInk.road:isLeaf?nlcInk.leaf:
          s<.12?nlcInk.violet:h<.045||h>.86?nlcInk.rose:h<.18?nlcInk.ochre:
          h<.48?nlcInk.mint:nlcInk.blue;
        nlcSurfaces.push({m,tint,isRoad,isLeaf,original:new THREE.Color(),roughness:0});
      }
    });
  }
  function nlcApplyIllustration(dream,wet){
    if(!nlcArtwork)return;
    for(const p of nlcSurfaces){
      p.original.copy(p.m.color);p.roughness=p.m.roughness;
      p.m.color.lerp(p.tint,p.isRoad?(wet?.58:.42):p.isLeaf?.64:dream?.52:.34);
      // Slight luminance banding for a printed illustration feel; retain real texture maps.
      if(!p.isRoad){
        const level=Math.max(.06,Math.max(p.m.color.r,p.m.color.g,p.m.color.b));
        const stepped=Math.max(.06,Math.round(level*10)/10);
        p.m.color.multiplyScalar(stepped/level);
      }
      if(p.isRoad&&wet)p.m.roughness=Math.min(p.roughness,.24);
    }
    for(const p of nlcRainPaint){p.original.copy(p.m.color);p.m.color.lerp(nlcInk.rain,dream?.88:.65);}
  }
  function nlcRestoreIllustration(){
    if(!nlcArtwork)return;
    for(const p of nlcSurfaces){p.m.color.copy(p.original);p.m.roughness=p.roughness;}
    for(const p of nlcRainPaint)p.m.color.copy(p.original);
  }
  const nlcRoofColors=[0x9c43ff,0xff459b,0x1bfd9c,0xff922b];
  if(nlcEligible&&!interior){
    scene.add(nlcArtGroup);
    const accents=nlcRoofColors.map(color=>new THREE.MeshBasicMaterial({color,toneMapped:false}));
    const lineGeometry=new THREE.BoxGeometry(1,1,1);
    const skylineBoxes=[];
    // Use existing map footprints; avoid roads and preserve all real geometry.
    // These slim stylized edge trims are ground-level facade accents, not roof surveys.
    for(const [i,b] of mapFootprints.entries()){
      if(![b.x,b.z,b.w,b.d].every(Number.isFinite)||b.w<2||b.d<2)continue;
      if(i%2!==0||skylineBoxes.length>=112)continue;
      const x=b.x+b.w/2,z=b.z+b.d/2;
      // Outlines sit just outside each footprint. Low height keeps signs and windows readable.
      for(const side of [-1,1]){
        skylineBoxes.push({x:x+side*(b.w/2+.025),y:.27,z,w:.045,h:.055,d:b.d,color:i%4});
        skylineBoxes.push({x,y:.27,z:z+side*(b.d/2+.025),w:b.w,h:.055,d:.045,color:i%4});
      }
    }
    const marker=new THREE.Object3D();
    for(let k=0;k<accents.length;k++){
      const boxes=skylineBoxes.filter(b=>b.color===k);
      if(!boxes.length)continue;
      const mesh=new THREE.InstancedMesh(lineGeometry,accents[k],boxes.length);
      boxes.forEach((b,i)=>{marker.position.set(b.x,b.y,b.z);marker.scale.set(b.w,b.h,b.d);marker.updateMatrix();mesh.setMatrixAt(i,marker.matrix);});
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();nlcArtGroup.add(mesh);
    }
    // Floating geometric shapes from NLC's logo vocabulary. Distant, sparse, slow.
    const shapes=[new THREE.TorusGeometry(2.1,.065,8,48),new THREE.OctahedronGeometry(1.4),new THREE.IcosahedronGeometry(1.65,0)];
    const centers=[[-12,12,-27],[15,15,-67],[-22,15,-103],[20,17,-147],[-16,15,-193],[16,18,-224]];
    for(const [i,p] of centers.entries()){
      const m=new THREE.MeshBasicMaterial({color:nlcRoofColors[i%4],wireframe:i%3!==0,transparent:true,opacity:.64,depthWrite:false,toneMapped:false});
      const mesh=new THREE.Mesh(shapes[i%3],m);mesh.position.set(...p);mesh.rotation.set(.3+i*.1,.2,0);nlcArtGroup.add(mesh);nlcDrifters.push({mesh,p,phase:i*.83});
    }
    // Low-cost original screen-printed cloud sprites; high enough to leave streets clear.
    const cloudCanvas=document.createElement('canvas');cloudCanvas.width=512;cloudCanvas.height=192;
    const cg=cloudCanvas.getContext('2d');
    cg.clearRect(0,0,512,192);
    cg.beginPath();cg.moveTo(25,126);
    cg.bezierCurveTo(4,96,46,64,98,83);
    cg.bezierCurveTo(109,24,193,21,226,65);
    cg.bezierCurveTo(258,15,353,28,366,78);
    cg.bezierCurveTo(450,48,494,81,481,126);
    cg.bezierCurveTo(400,150,102,156,25,126);cg.closePath();
    cg.save();cg.clip();
    const cloudGradient=cg.createLinearGradient(0,35,0,150);
    cloudGradient.addColorStop(0,'#ed78c1');cloudGradient.addColorStop(.55,'#8d50cc');cloudGradient.addColorStop(1,'#31214c');
    cg.fillStyle=cloudGradient;cg.fillRect(0,0,512,192);
    cg.fillStyle='#1c123d77';for(let y=44;y<158;y+=7)for(let x=12;x<504;x+=8){cg.beginPath();cg.arc(x+(y%2)*3,y,1.4,0,Math.PI*2);cg.fill();}
    cg.restore();cg.strokeStyle='#f294d966';cg.lineWidth=2;cg.stroke();
    const cloudTexture=new THREE.CanvasTexture(cloudCanvas);cloudTexture.colorSpace=THREE.SRGBColorSpace;
    for(const [x,y,z,scale] of [[-30,23,-38,20],[26,25,-96,22],[-27,23,-151,19],[30,28,-211,25]]){
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTexture,transparent:true,opacity:.57,depthWrite:false,toneMapped:false}));
      sprite.position.set(x,y,z);sprite.scale.set(scale,scale*.375,1);nlcArtGroup.add(sprite);
    }
    // Abstract halftone suns: camera-facing discs set at a safe distance above the city.
    const disc=document.createElement('canvas');disc.width=256;disc.height=256;
    const g=disc.getContext('2d');
    g.clearRect(0,0,256,256);g.save();g.beginPath();g.arc(128,128,113,0,Math.PI*2);g.clip();
    const gradient=g.createLinearGradient(0,15,0,241);gradient.addColorStop(0,'#ffb52d');gradient.addColorStop(.48,'#ff6c44');gradient.addColorStop(1,'#f224a7');
    g.fillStyle=gradient;g.fillRect(0,0,256,256);g.globalCompositeOperation='destination-out';
    for(let i=0;i<8;i++)g.fillRect(0,128+i*14,256,2+i*.95);g.restore();
    const sunTexture=new THREE.CanvasTexture(disc);sunTexture.colorSpace=THREE.SRGBColorSpace;
    for(const p of [[-40,25,-66],[35,28,-186]]){
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:sunTexture,transparent:true,opacity:.7,depthWrite:false,toneMapped:false}));
      sprite.position.set(...p);sprite.scale.set(11,11,1);nlcArtGroup.add(sprite);
    }
  }
  function nlcUpdateArt(now){
    nlcArtGroup.visible=nlcEnabled&&nlcArtwork;
    if(!nlcArtGroup.visible)return;
    const t=nlcArtMotion.matches?0:now/1000;
    const bass=nlcMusic.bass,mid=nlcMusic.mid;
    for(const {mesh,p,phase} of nlcDrifters){
      mesh.position.y=p[1]+Math.sin(t*.23+phase)*.5+bass*.55;
      mesh.rotation.y=.2+t*.085+phase;
      mesh.scale.setScalar(1+bass*.22);
      mesh.material.opacity=.64+mid*.14;
    }
  }
  function syncNlcMode(){
    nlcRoot.classList.toggle('nlc-acid',nlcEnabled);
    nlcRoot.classList.toggle('nlc-dream',nlcEnabled&&nlcGrade==='dream');
    nlcRoot.classList.toggle('nlc-art',nlcEnabled&&nlcArtwork);
    nlcUpdateArt(performance.now());
    nlcRoot.classList.toggle('nlc-filming',nlcEnabled&&nlcCapture);
    nlcRoot.classList.toggle('nlc-scenic',nlcScenic());
    if(nlcModeButton){
      nlcMusicButton.hidden=!nlcEnabled;
      nlcCameraButton.hidden=!nlcEnabled;
      nlcAvatarButton.hidden=!nlcEnabled;
      nlcAvatarButton.textContent=nlcAvatarSelected?'Avatar: NLC':'Avatar';
      nlcAvatarButton.setAttribute('aria-pressed',String(nlcAvatarSelected));
      if(!nlcEnabled){nlcPauseMusic();nlcResetCamera();nlcActor?.hide();walkingRenderCamera=camera;}
      nlcModeButton.textContent=nlcEnabled?'NLC: On':'NLC: Off';
      nlcModeButton.setAttribute('aria-pressed',String(nlcEnabled));
      nlcGradeButton.textContent=nlcGrade==='dream'?'Dream':'Acid Lofi';
      nlcGradeButton.hidden=!nlcEnabled;
      nlcArtButton.hidden=!nlcEnabled;
      nlcArtButton.textContent=nlcArtwork?'Art: On':'Art: Off';
      nlcArtButton.setAttribute('aria-pressed',String(nlcArtwork));
      nlcCaptureButton.hidden=!nlcEnabled;
      nlcCaptureButton.textContent=nlcCapture?'Restore HUD':'Film';
      nlcCaptureButton.setAttribute('aria-label',nlcCapture?'Restore filming controls':'Hide interface for filming');
      nlcCaptureButton.setAttribute('aria-pressed',String(nlcCapture));
    }
  }
  function setNlcCapture(value){
    nlcCapture=Boolean(value)&&nlcEnabled;
    if(nlcCapture)worldMap?.setOpen(false);
    syncNlcMode();resize();
    nlcCaptureButton?.blur();
  }
  if(nlcEligible&&!preview&&!interior){
    const tools=document.createElement('div');tools.id='nlc-film-tools';tools.setAttribute('aria-label','NorthLeftChef filming tools');
    const makeButton=(id,action)=>{const b=document.createElement('button');b.type='button';b.id=id;b.addEventListener('click',action);tools.append(b);return b;};
    nlcModeButton=makeButton('nlc-film-mode',()=>{nlcEnabled=!nlcEnabled;if(!nlcEnabled)nlcCapture=false;syncNlcMode();resize();});
    nlcGradeButton=makeButton('nlc-film-grade',()=>{nlcGrade=nlcGrade==='acid'?'dream':'acid';syncNlcMode();});
    nlcArtButton=makeButton('nlc-film-art',()=>{nlcArtwork=!nlcArtwork;syncNlcMode();});
    mountNlcMusic();
    nlcMusicButton=makeButton('nlc-film-music',()=>nlcMusicDialog.showModal());nlcMusicControls();
    mountNlcCamera();
    nlcCameraButton=makeButton('nlc-film-camera',()=>nlcFilmDialog.showModal());
    nlcAvatarButton=makeButton('nlc-film-avatar',nlcToggleAvatar);
    nlcAvatarButton.title='Switch to or from the NorthLeftChef mascot';
    if(nlcAvatarSelected)nlcEnsureActor();
    nlcCaptureButton=makeButton('nlc-film-capture',()=>setNlcCapture(!nlcCapture));
    nlcCaptureButton.title='Film: hide HUD. Tap upper-right corner or press H to restore.';
    document.body.append(tools);
    addEventListener('keydown',event=>{
      if(event.repeat||event.target.closest?.('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return;
      if(event.code==='KeyH'&&nlcEnabled){event.preventDefault();setNlcCapture(!nlcCapture);}
      if(event.code==='Escape'&&nlcCapture)setNlcCapture(false);
    });
  }
  syncNlcMode();
  // Render-only grade: preserve all weather state and lighting values after every frame.
  // No full-screen shader targets, per-frame material clones, motion warping or flashing.
  if(nlcEligible&&!interior){
    const renderOriginal=renderer.render.bind(renderer);
    const originals={ambient:new THREE.Color(),ground:new THREE.Color(),sun:new THREE.Color(),background:new THREE.Color(),fog:new THREE.Color()};
    const violet=new THREE.Color('#9966dd'),indigo=new THREE.Color('#573285'),orange=new THREE.Color('#ffc16b'),sky=new THREE.Color('#34234e'),haze=new THREE.Color('#5b3b76');
    renderer.render=(renderScene,renderCamera)=>{
      if(!nlcEnabled||renderScene!==scene)return renderOriginal(renderScene,renderCamera);
      const now=performance.now();nlcSampleMusic(now);nlcUpdateArt(now);
      const dream=nlcGrade==='dream',a=ambient.intensity,s=sun.intensity;
      originals.ambient.copy(ambient.color);originals.ground.copy(ambient.groundColor);originals.sun.copy(sun.color);
      const background=scene.background?.isColor?scene.background:null;
      const fog=scene.fog?.color??null;
      if(background)originals.background.copy(background);
      if(fog)originals.fog.copy(fog);
      ambient.color.lerp(violet,dream?.68:.48);
      ambient.groundColor.lerp(indigo,dream?.78:.55);
      // Small, smoothed response to the actual track. Never flash or alter camera movement.
      ambient.intensity=a*(dream?.57:.72)*(1+nlcMusic.bass*.12);
      ambient.color.lerp(orange,nlcMusic.mid*.09);
      sun.color.lerp(orange,dream?.55:.36);
      sun.intensity=s*(dream?.46:.65);
      if(background)background.lerp(sky,dream?.75:.53);
      if(fog)fog.lerp(haze,dream?.60:.40);
      const wet=weather?.isRaining()??false;
      nlcApplyIllustration(dream,wet);
      try{return renderOriginal(renderScene,nlcCameraFor(renderCamera,now));}
      finally{
        nlcRestoreIllustration();
        ambient.color.copy(originals.ambient);ambient.groundColor.copy(originals.ground);sun.color.copy(originals.sun);
        ambient.intensity=a;sun.intensity=s;
        if(background)background.copy(originals.background);if(fog)fog.copy(originals.fog);
      }
    };
  }

  const streetTraffic=!interior&&!preview?mountPortlandTraffic(THREE,scene,search,document.querySelector('header > div')):null;
  const wildlife=!interior && !preview && search.get('animals')==='1' ? createAnimalWildlife(scene,{origin:{x:0,z:-24}}) : null;
  const keys = new Set();
  const canvas = renderer.domElement;
  let touch = null;
  let controls = { move:{x:0,y:0},look:{x:0,y:0} };
  let current, currentDoor, last = 0;
  const gamepad = new PadReader();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const overlay=document.createElement('div');overlay.dataset.hq1VenueTransition='';
  overlay.setAttribute('aria-hidden','true');overlay.hidden=true;
  overlay.style.cssText='position:fixed;inset:0;background:#10191e;z-index:1100;pointer-events:none;opacity:0';
  document.body.append(overlay);
  const neutral=()=>({move:{x:0,y:0},look:{x:0,y:0}});
  function resetEntranceInput(){keys.clear();gamepad.reset();touch=null;controls=neutral();walkCinema?.reset();}
  const venueTransition=createVenueTransition({enabled:()=>cinematic,reducedMotion:()=>motion.matches,
    navigate:url=>location.assign(url),reset:resetEntranceInput,
    cover:opacity=>{overlay.hidden=opacity<=0;overlay.style.opacity=String(opacity);overlay.style.pointerEvents=opacity>0?'auto':'none';}});
  let worldMap=null;
  if(!interior&&!preview){
    const button=document.createElement('button');button.id='hq1-map';button.type='button';button.className='world-map-toggle';button.textContent='Map';document.body.append(button);
    worldMap=createWorldMap({button,title:'HQ1 · Soul District',credit:'Playable local scene · compressed, not surveyed geography',getStatus:()=> 'Scene distance only · no GPS routing',initialScale:1.15,onInput:()=>{keys.clear();touch=null;}});
    worldMap.setLayer('hq1-playable',portlandMapLayer(mapRoads,mapFootprints));
    const header=document.querySelector('header');const measure=()=>document.body.style.setProperty('--hq1-header-bottom',Math.ceil(header.getBoundingClientRect().bottom)+'px');
    new ResizeObserver(measure).observe(header);measure();
    worldMap.updatePose(portlandPlayerPose(null,camera.position,yaw));
  }
  function updateMap(now){worldMap?.updatePose(portlandPlayerPose(activities?.mapVehiclePose(),camera.position,yaw),now);}
  const localPrefs={cinematic:search.get('cinema')==='1',traffic:search.get('traffic'),animals:search.get('animals')==='1'};
  function localDestination(url){
    const result=carryApplication(carryBesuto(localVenueDestination(url,location.href,localPrefs)),location.href);
    if(!nlcEligible)return result;
    const u=new URL(result,location.href);
    if(u.origin!==location.origin||u.pathname!==location.pathname)return result;
    u.searchParams.set('app','nlc');u.searchParams.set('nlc',nlcEnabled?'1':'off');u.searchParams.set('nlcGrade',nlcGrade);u.searchParams.set('nlcArt',nlcArtwork?'1':'off');u.searchParams.set('nlcAvatar',nlcAvatarSelected?'1':'off');
    return u.pathname+u.search+u.hash;
  }
  function navigateVenue(url){worldMap?.setOpen(false);return venueTransition.begin(localDestination(url));}
  if(cinematic&&(interior||search.has('return')))venueTransition.reveal();
  // BFCache restoration must not leave the previous page covered or controls locked.
  addEventListener('pageshow',event=>{if(event.persisted)venueTransition.cancel();});
  addEventListener('pagehide',resetEntranceInput);
  motion.addEventListener?.('change',()=>{if(motion.matches)venueTransition.cancel();});
  function followLink(event){if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!cinematic)return;
    if(event.currentTarget.hidden)return;event.preventDefault();navigateVenue(event.currentTarget.href);}
  entry.addEventListener('click',followLink);
  const railLink=document.querySelector('#rail-link');railLink.href=localDestination(railLink.getAttribute('href'));railLink.addEventListener('click',followLink);
  if(interior){const back=document.querySelector('header a');back.href=localDestination(returnToVenue(interior));back.addEventListener('click',followLink);}
  function readGamepads() {
    try {
      return navigator.getGamepads?.() ?? [];
    } catch {
      return [];
    }
  }
  function destination(venue) {
    if(interior)return localDestination(returnToVenue(interior));
    if(venue.id===NNB_VENUE)return besutoFromHQ1(location,travelState);
    const url=new URL(venueUrl(venue,currentDoor?.id));
    return venue.destination.interior?localDestination(url.search):url.href;
  }
  subscribeInput(input => { controls = input; });
  function useEntrance() { if(venueTransition.active||nlcScenic())return; if (activities?.interact()) return; if (current) navigateVenue(destination(current)); }
  addEventListener('keydown', event => {
    if (venueTransition.active || nlcScenic() || event.target.closest?.('#oneage-controller')) return;
    if(worldMap&&!event.repeat&&!document.querySelector('dialog[open]')&&!event.target.closest?.('input,textarea,select,[contenteditable=true]')){
      if(event.code==='KeyG'){event.preventDefault();worldMap.setOpen(!worldMap.open);return;}
      if(event.code==='Escape'&&worldMap.open){event.preventDefault();worldMap.setOpen(false);return;}
    }
    if(event.target.closest?.('.world-map-panel,.world-map-toggle')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(event.code))return;
    if (document.querySelector('dialog[open]')) return;
    keys.add(event.code);
    if (!event.repeat) activities?.toggle(event.code);
    if (event.code === 'KeyE' && !event.repeat) useEntrance();
  });
  addEventListener('keyup', event => keys.delete(event.code));
  addEventListener('gamepaddisconnected', () => gamepad.reset());
  addEventListener('blur', () => { keys.clear(); gamepad.reset(); touch = null; controls = { move:{x:0,y:0},look:{x:0,y:0} }; });
  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', event => {
    if (preview || venueTransition.active || nlcScenic() || touch || event.button !== 0) return;
    touch = { id:event.pointerId, x:event.clientX, y:event.clientY, distance:0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (touch?.id !== event.pointerId) return;
    walkCinema?.manualLook();
    touch.distance += Math.hypot(event.clientX - touch.x, event.clientY - touch.y);
    if(!activities?.manualCameraLook(event.clientX-touch.x,event.clientY-touch.y)){
      yaw -= (event.clientX - touch.x) * .004*(playingBesuto?travelState.lookSensitivity:1);
      pitch -= (event.clientY - touch.y) * .004*(playingBesuto?travelState.lookSensitivity:1);
    }
    touch.x = event.clientX;
    touch.y = event.clientY;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, event => {
    if (touch?.id !== event.pointerId) return;
    const click = type === 'pointerup' && touch.distance < 6;
    touch = null;
    const targets = current && (interior ? [interiorDoor] : doorTargets.get(current.id));
    if (!click || !targets) return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(2*(event.clientX-rect.left)/rect.width-1, 1-2*(event.clientY-rect.top)/rect.height),walkingRenderCamera);
    if (ray.intersectObjects(targets).length) useEntrance();
  });
  function resize() {
    const {width,height}=nlcFrameSize();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  addEventListener('resize', resize);
  resize();
  function clear(x,z) {
    const padding = .34;
    return !blockers.some(b => x > b.x-padding && x < b.x+b.w+padding && z > b.z-padding && z < b.z+b.d+padding);
  }
  if (preview) {
    function renderPreview() {
      const framing = Object.hasOwn(previewCameras, view) ? previewCameras[view] : previewCameras.neighborhood;
      camera.position.fromArray(interior ? [0,2.14,5.48] : framing.position);
      camera.lookAt(...(interior ? [0,1.67,-3] : framing.target));
      camera.fov = camera.aspect < 1 ? 78 : 64;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    }
    renderPreview();
    addEventListener('resize', renderPreview);
    return;
  }
  mountMerchantPlaces();
  mountMlkCorridorDirectory();
  if(interior?.destination.interior==='javan')mountJavanCatalog();
  if(interior?.destination.interior==='nlc-radio')mountOpenhausInfo();
  if(interior?.destination.interior==='urban-merch')mountUrbanKingdom();
  const radio=mountRadio(interior?.id??neighborhood.id);
  for(const dialog of document.querySelectorAll('.merchant-places'))dialog.addEventListener('close',()=>{keys.clear();gamepad.reset();});
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    if(venueTransition.active){venueTransition.tick(dt);renderer.render(scene,walkingRenderCamera);return;}
    const pads=readGamepads();
    const pad=gamepad.sample(pads,document.hasFocus() && !document.hidden);
    const updateWeather=()=>{
      const {x:wx,z:wz}=camera.position;
      radio?.tick(wx,wz);
      weather?.(dt,camera,(Math.abs(wx+17)<5 && Math.abs(wz-84)<9)||(Math.abs(wx-17)<5 && Math.abs(wz+228)<9),activities?.isCockpit()??false);
    };
    signals?.(now/1000);
    wildlife?.tick(now/1000);
    streetTraffic?.tick(dt);
    if(nlcScenic()){
      keys.clear();touch=null;
      const shotCamera=nlcCameraFor(camera,now);
      weather?.(dt,shotCamera,false,false);
      radio?.tick(camera.position.x,camera.position.z);
      renderer.render(scene,camera);return;
    }
    if(document.querySelector('.merchant-places[open]')){keys.clear();renderer.render(scene,walkingRenderCamera);return;}
    if (pad.edges.includes(0) && !document.activeElement?.matches('a,button') && !document.querySelector('dialog[open]')) useEntrance();
    const exitYaw=activities?.takeExitYaw();
    if (exitYaw!=null) {yaw=exitYaw;pitch=0;}
    if (activities?.frame(dt,keys,controls,gamepad.armed?Array.from(pads).find(p=>p?.connected&&p.mapping==='standard'&&p.index===gamepad.index):null,pad.edges,now/1000,weather?.isRaining()??false)) {
      besuto?.hide();nlcActor?.hide();walkingRenderCamera=camera;current=null;entry.hidden=true;updateMap(now);updateWeather();renderer.render(scene,camera);return;
    }
    const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + controls.move.x;
    const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')) + controls.move.y;
    const strength=Math.min(1,Math.hypot(x,z));
    const analog=THREE.MathUtils.clamp((strength-.62)/.38,0,1);
    const hasKey=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].some(key=>keys.has(key));
    const speed=playingBesuto?(hasKey?(keys.has('ShiftLeft')||keys.has('ShiftRight')?4.51:1.52)*strength:
      1.52*Math.min(1,strength/.62)+2.99*analog*analog*(3-2*analog)):5.8*strength;
    const d = speed*dt/Math.max(.0001,Math.hypot(x,z));
    const oldX=camera.position.x,oldZ=camera.position.z;
    const bounds = interior ? roomBounds : districtBounds;
    const nextX = THREE.MathUtils.clamp(camera.position.x+(Math.cos(yaw)*x + Math.sin(yaw)*z)*d,bounds.minX,bounds.maxX);
    const nextZ = THREE.MathUtils.clamp(camera.position.z+(-Math.sin(yaw)*x + Math.cos(yaw)*z)*d,bounds.minZ,bounds.maxZ);
    if (clear(nextX,camera.position.z)&&(activities?.clearWalk(nextX,camera.position.z)??true)) camera.position.x = nextX;
    if (clear(camera.position.x,nextZ)&&(activities?.clearWalk(camera.position.x,nextZ)??true)) camera.position.z = nextZ;
    yaw -= controls.look.x * dt * 1.65 * (playingBesuto?travelState.lookSensitivity:1);
    pitch = THREE.MathUtils.clamp(pitch - controls.look.y * dt * 1.3 * (playingBesuto?travelState.lookSensitivity:1), -.75,.75);
    // Current playable HQ1 is flat: no invented stair/floor elevation.
    const assist=walkCinema?.tick(dt,{moving:Math.hypot(x,z)>.01,manualLook:!!touch||Math.abs(controls.look.x)+Math.abs(controls.look.y)>.05});
    camera.rotation.set(pitch+(assist?.pitchOffset??0),yaw,0,'YXZ');
    const nearby = interior
      ? (Math.hypot(camera.position.x,camera.position.z-6.45) < 2.2 ? { venue:interior } : null)
      : approachAt(camera.position.x,camera.position.z);
    const near = nearby?.venue;
    const door = nearby?.door;
    if (near !== current || door !== currentDoor) {
      current = near;
      currentDoor = door;
      entry.hidden = !near;
      if (near) {
        entry.href = destination(near);
        entry.textContent = interior ? 'Return to HQ1' : 'Enter ' + near.name;
      }
      hint.textContent = near
        ? near.status + ' · E, A, or select the door'
        : interior?.status ?? defaultHint;
    }
    if(nlcAvatarActive()){
      besuto?.hide();
      nlcActor.follow(camera,yaw,pitch+(assist?.pitchOffset??0),camera.position.x-oldX,camera.position.z-oldZ,dt,(x,z)=>clear(x,z)&&(activities?.clearWalk(x,z)??true));
      walkingRenderCamera=nlcActor.camera;
    }else{
      nlcActor?.hide();
      besuto?.follow(camera,yaw,pitch+(assist?.pitchOffset??0),camera.position.x-oldX,camera.position.z-oldZ,dt,clear);
      walkingRenderCamera=besuto?.camera??camera;
    }
    if(isTravelReview(location))window.hq1TravelReview={x:camera.position.x,z:camera.position.z,outfit:travelState.headwear,besuto:!!besuto,venue:current?.id};
    updateMap(now);updateWeather();renderer.render(scene,walkingRenderCamera);
  });
}

try {
  if(['pdx','dca'].includes(search.get('airport'))){const {enterAirport}=await import('./portland/airport-view.mjs');enterAirport(search.get('airport'));}
  else if(['yellow','red'].includes(search.get('rail'))){const {enterRail}=await import('./portland/rail-view.mjs');enterRail(search.get('rail'));}
  else renderDistrict();
} catch (error) {
  if (!(error instanceof Error) || !error.message.includes('WebGL')) throw error;
  document.body.classList.add('unavailable');
  hint.style.display = ''; hint.textContent = '3D graphics are unavailable on this device.';
  entry.href = interior ? returnToVenue(interior) : neighborhood.venues[0].destination.url;
  entry.textContent = interior ? 'Return to HQ1' : 'Open NNB directly';
  entry.hidden = false;
}
