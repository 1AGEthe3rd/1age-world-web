import {createTransitCinema} from '../../world/gameplay/transit-cinema.mjs';
import {attachWorldSky} from '../../world/gameplay/city-sky.mjs';
import {airportWeatherRegion,airportParticleAllowed,weatherPreview,withWeatherPreview} from '../../world/gameplay/weather-regions.mjs';
import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {PadReader} from '../../space/shared/gamepad-model.mjs';
import {airports,createJourney} from './flight-model.mjs';
import {buildPdxTerminal,pdxSpawn,pdxWalkable,nearPdxGate} from './pdx-terminal.mjs';
import {buildDcaTerminal,dcaSpawn,dcaWalkable,nearDcaGate} from './dca-terminal.mjs';
import {detailPassengerCabin} from './passenger-cabin.mjs';
import {createDcaLife} from './dca-life.mjs';
import {createVirtualFlightBoard} from '../../world/gameplay/travel-flight-board.mjs';
import {createTravelCounter} from '../../world/gameplay/travel-counter.mjs';

import {readOrbitalTransfer,orbitalReturnURL} from './orbital-transfer.mjs';
import {createSpaceshipArrival} from './spaceship-arrival.mjs';

export function enterAirport(origin){
  const transfer=readOrbitalTransfer(location.search,origin);
  const spaceship=createSpaceshipArrival(location.search,origin);
  if(spaceship && transfer)spaceship.state.yaw=transfer.heading*Math.PI/180;
  const trip=createJourney(origin),scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.08,1600);
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
  document.querySelector('#district').append(renderer.domElement);
  scene.background=new T.Color('#a4c7e4');scene.fog=new T.Fog('#a4c7e4',160,1300);
  const ambient=new T.HemisphereLight('#e7f1ff','#948d78',2);scene.add(ambient);
  const sun=new T.DirectionalLight('#fff3dd',2.4);sun.position.set(80,100,50);scene.add(sun);
  const unit=new T.BoxGeometry(1,1,1),paints=new Map();
  function box(parent,x,y,z,w,h,d,color){
    if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
    const m=new T.Mesh(unit,paints.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  function sign(parent,label,x,y,z,w=6){
    const c=document.createElement('canvas');c.width=1024;c.height=128;
    const ctx=c.getContext('2d');ctx.fillStyle='#123b3d';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#eaf6e8';ctx.font='bold 62px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,512,64,980);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(w,w/8),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
    m.position.set(x,y,z);parent.add(m);
  }
  const personalShip=new T.Group();scene.add(personalShip);personalShip.visible=!!spaceship;
  if(spaceship){
    box(personalShip,0,.65,0,2.5,1.15,4.2,'#21303c');
    box(personalShip,0,1.35,-.35,1.55,.45,1.75,'#21566b');
    for(const side of [-1,1]){box(personalShip,side*1.65,.5,.4,1.5,.25,2.7,'#344657');box(personalShip,side*.85,.65,2.12,.43,.38,.07,'#1bfd9c');}
  }
  const terminal=new T.Group();scene.add(terminal);
  if(origin==='pdx')buildPdxTerminal(T,terminal,box,sign,airports[trip.destination].code);
  else buildDcaTerminal(T,terminal,box,sign,airports[trip.destination].code);
  const airportCode=airports[origin].code;
  const flightBoard=createVirtualFlightBoard(T,{origin:airportCode});
  const boardGeometry=new T.PlaneGeometry(6,3);
  const boardFace=new T.Mesh(boardGeometry,flightBoard.material);
  boardFace.position.set(4.6,3.05,origin==='pdx'?6:12);terminal.add(boardFace);
  const world=new T.Group();scene.add(world);
  const ground=new T.Group();world.add(ground);
  box(ground,0,-.6,0,1000,1,1600,'#82937b');
  box(ground,0,-.04,0,48,.08,1200,'#454d50');
  for(let z=-560;z<600;z+=26)box(ground,0,.012,z,.38,.025,13,'#e6e8e1');
  for(const x of [-22,22])box(ground,x,.014,0,.35,.026,1200,'#dedfd9');
  for(let i=0;i<18;i++){
    const x=(i%2===0?1:-1)*(80+i%5*28),z=-500+i*61;
    box(ground,x,5,z,28,10,30,'#b0b7b3');
    box(ground,x,10.2,z,31,.4,32,'#687a80');
  }
  const dcaLife=origin==='dca'?createDcaLife(T,terminal,ground,box,sign):null;
  const terrain=new T.Group();world.add(terrain);
  for(let i=0;i<42;i++){
    const x=(i%7-3)*155,z=Math.floor(i/7)*160-480;
    const h=8+(i*37%110);
    const hill=new T.Mesh(new T.ConeGeometry(110,h,5),new T.MeshStandardMaterial({color:i%2?'#758d7b':'#8a9a82',flatShading:true}));
    hill.position.set(x,h*.5-1,z);terrain.add(hill);
  }
  terrain.visible=false;
  const clouds=new T.Group();scene.add(clouds);
  const cloudGeometry=new T.SphereGeometry(1,9,6),cloudMat=new T.MeshBasicMaterial({color:'#eef4f8'});
  for(let i=0;i<28;i++){
    const group=new T.Group();group.position.set((i%7-3)*125,30+(i*23%95),Math.floor(i/7)*180-360);clouds.add(group);
    for(let j=0;j<3;j++){const m=new T.Mesh(cloudGeometry,cloudMat);m.scale.set(32-j*4,8+j*2,17);m.position.x=j*18;group.add(m);}
  }
  clouds.visible=false;
  const plane=new T.Group();scene.add(plane);plane.visible=false;
  const cabin=new T.Group();plane.add(cabin);
  box(cabin,0,-.08,0,3.7,.16,21,'#626c76');
  box(cabin,0,2.35,0,3.7,.17,21,'#e5e7df');
  box(cabin,0,1.12,-10.4,3.7,2.24,.18,'#dce0dc');
  box(cabin,0,1.12,10.4,3.7,2.24,.18,'#dce0dc');
  for(const side of [-1,1]){
    box(cabin,side*1.82,.4,0,.12,.8,21,'#d0d5d5');
    box(cabin,side*1.82,1.96,0,.12,.6,21,'#d0d5d5');
    box(cabin,side*1.46,2.06,0,.6,.31,20,'#e9e8e0');
    for(let z=-9.5;z<10;z+=2.1){
      box(cabin,side*1.82,1.25,z,.12,.93,1.02,'#d0d5d5');
      for(const x of [side*.78,side*1.39]){
        box(cabin,x,.55,z,.5,.16,.6,'#2d536b');
        box(cabin,x,.96,z+.27,.5,.78,.12,'#2d536b');
        box(cabin,x,.69,z-.03,.53,.065,.45,'#81949a');
      }
    }
    const wing=box(plane,side*5.4,-.29,0,8.2,.16,3.2,'#c5d0d7');wing.rotation.y=side*.22;
    const tip=box(plane,side*9.25,.18,1,.15,1.05,1.35,'#507c8c');
    tip.rotation.z=side*.15;
  }
  detailPassengerCabin(T,cabin,plane,box);
  const panel=document.createElement('section');panel.className='drive-panel rail-panel';
  const status=document.createElement('output');status.setAttribute('aria-live','polite');panel.append(status);
  const action=document.createElement('button');action.type='button';panel.append(action);
  const view=document.createElement('button');view.type='button';view.textContent='◉';view.setAttribute('aria-label','Switch passenger view');view.hidden=true;panel.append(view);
  const travelButton=document.createElement('button');travelButton.type='button';travelButton.textContent='Travel services';panel.append(travelButton);
  const groundLink=document.createElement('a');panel.append(groundLink);
  document.body.append(panel);
  let climbTouch=0;
  const altitudePointers=new Map();
  const altitudeControls=document.createElement('div');
  altitudeControls.hidden=true;
  if(spaceship){
    for(const [label,axis] of [['Ascend',1],['Descend',-1]]){
      const button=document.createElement('button');button.type='button';button.textContent=label;button.style.touchAction='none';
      button.addEventListener('pointerdown',event=>{
        if(event.button!==0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        altitudePointers.set(event.pointerId,axis);
        climbTouch=axis;
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture']){
        button.addEventListener(type,event=>{
          if(altitudePointers.get(event.pointerId)!==axis) return;
          altitudePointers.delete(event.pointerId);
          climbTouch=Array.from(altitudePointers.values()).at(-1) ?? 0;
        });
      }
      altitudeControls.append(button);
    }
    panel.append(altitudeControls);
  }
  const title=document.querySelector('h1'),back=document.querySelector('header a');
  title.textContent=airports[origin].code+' · Virtual airport';
  back.href=withWeatherPreview(airports[origin].hq,location.search);back.textContent='Return to city';
  document.querySelector('#rail-link').hidden=true;
  const weather=document.querySelector('#weather');
  const weatherStatus=document.createElement('span');
  if(weather)weather.replaceChildren('Simulated flight · endpoint weather · ',weatherStatus);
  const airportWeather=attachWorldSky({scene,sun,ambient,...airportWeatherRegion(origin,trip.destination,'Taxi'),status:weatherStatus,preview:weatherPreview(location.search),roadMaterials:new Set([paints.get('#454d50')]),fogScale:4,particleAllowed:(x,y,z)=>airportParticleAllowed(origin,trip.status!=='terminal',x,y,z)});
  let yaw=0,pitch=0,last=0,windowView=false;
  if(origin==='pdx')camera.position.set(pdxSpawn.x,pdxSpawn.y,pdxSpawn.z);
  else camera.position.set(dcaSpawn.x,dcaSpawn.y,dcaSpawn.z);
  const keys=new Set(),reader=new PadReader();let input={move:{x:0,y:0},look:{x:0,y:0}};
  let pointer=null;
  function resetAirportInput(){
    keys.clear();
    reader.reset();
    input={move:{x:0,y:0},look:{x:0,y:0}};
    pointer=null;
    altitudePointers.clear();
    climbTouch=0;
    last=0;
  }
  const cinema=createTransitCinema({reset:resetAirportInput});
  for(const link of [back,groundLink])link.addEventListener('click',cinema.follow);
  back.href=cinema.destination(back.getAttribute('href'));
  subscribeInput(v=>{if(!cinema.active)input=v;});
  const travelCounter=createTravelCounter({origin:airportCode,onVirtualRoute:()=>{keys.clear();reader.reset();travelButton.blur();action.focus({preventScroll:true});}});
  travelButton.onclick=()=>{if(!cinema.active&&trip.status==='terminal'){keys.clear();reader.reset();travelCounter.open();}};
  const modalOpen=()=>Boolean(document.querySelector('dialog[open]'));
  addEventListener('pagehide',event=>{if(!event.persisted){travelCounter.dispose();flightBoard.dispose();boardGeometry.dispose();}});
  function nearGate(){return origin==='pdx'?nearPdxGate(camera.position.x,camera.position.z):nearDcaGate(camera.position.x,camera.position.z);}
  function nearPersonalShip(){return trip.status==='terminal' && spaceship?.exited && Math.hypot(camera.position.x-spaceship.state.x,camera.position.z-spaceship.state.z)<5;}
  function groundWalkable(x,z){
    if(!spaceship?.exited)return origin==='pdx'?pdxWalkable(x,z):dcaWalkable(x,z);
    const terminalAccess=origin==='pdx'?pdxWalkable(x,z):dcaWalkable(x,z);
    return terminalAccess || (Math.abs(x)<=23 && Math.abs(z)<=590);
  }
  function board(){
    if(cinema.active||modalOpen())return;
    if(spaceship?.readyForOrbit()){const url=orbitalReturnURL(origin,spaceship.state.yaw);if(url)location.assign(url);return;}
    if(spaceship?.state.landed && !spaceship.exited && keys.has('Space')){spaceship.depart();return;}
    if(nearPersonalShip()){spaceship.exited=false;const s=spaceship.state;camera.position.set(s.x+Math.sin(s.yaw)*8,4,s.z+Math.cos(s.yaw)*8);camera.rotation.set(-.25,s.yaw,0,'YXZ');return;}
    if(spaceship && !spaceship.state.landed){spaceship.confirmLanding();return;}
    if(spaceship && !spaceship.exited){
      const s=spaceship.state;
      const exitX=s.x>0 ? s.x-3.5 : s.x+3.5;
      spaceship.exited=true;
      camera.position.set(exitX,1.65,s.z);
      yaw=s.yaw;
      pitch=0;
      return;
    }
    if(trip.status==='terminal'&&nearGate()){
      cinema.begin(()=>{if(trip.status!=='terminal'||!nearGate()||!trip.board())return;
        terminal.visible=false;plane.visible=true;camera.position.set(0,1.45,2);yaw=0;pitch=0;windowView=false;camera.rotation.set(pitch,yaw,0,'YXZ');});
    }else if(trip.status==='boarded'){trip.depart();}
    else if(trip.status==='arrived'){cinema.navigate(withWeatherPreview('?airport='+trip.destination,location.search));}
  }
  function switchView(){
    if(cinema.active||modalOpen())return;
    if(trip.status==='terminal'||trip.status==='arrived')return;
    windowView=!windowView;
    camera.position.set(windowView?1.38:0,1.45,windowView?2.05:2);
    yaw=windowView?-Math.PI/2:0;pitch=windowView?-.13:0;
  }
  action.onclick=board;view.onclick=switchView;
  addEventListener('keydown',e=>{if(cinema.active||modalOpen()||e.target?.closest?.('button,a,input,select'))return;keys.add(e.code);if(!e.repeat&&e.code==='KeyE')board();if(!e.repeat&&e.code==='KeyV')switchView();});
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',resetAirportInput);
  addEventListener('focus',()=>{last=0;});
  document.addEventListener('visibilitychange',resetAirportInput);
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>{if(cinema.active||e.button!==0||pointer!==null)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(pointer?.id!==e.pointerId)return;yaw-=(e.clientX-pointer.x)*.004;pitch-=(e.clientY-pointer.y)*.004;pointer.x=e.clientX;pointer.y=e.clientY;};
  canvas.onlostpointercapture=()=>pointer=null;
  function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
  resize();addEventListener('resize',resize);
  renderer.setAnimationLoop(now=>{
    const frameSeconds = Math.max(0, (now - (last || now)) / 1000);
    const dt = Math.min(.05, frameSeconds);
    last = now;
    if(cinema.tick(dt)){renderer.render(scene,camera);return;}
    let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}
    const modal=modalOpen();if(modal)keys.clear();
    const flightActive=!modal&&!document.hidden&&document.hasFocus();
    const pad=reader.sample(pads,flightActive);
    if(pad.edges.includes(0)&&!document.activeElement?.matches('button,a'))board();
    if(pad.edges.includes(10)||pad.edges.includes(11))switchView();
    altitudeControls.hidden=!spaceship || !!spaceship.exited;
    if(spaceship && !spaceship.state.landed){
      if(flightActive) spaceship.tick(frameSeconds,{turn:Number(keys.has('KeyA'))-Number(keys.has('KeyD'))-input.look.x,throttle:Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-input.move.y,climb:Number(keys.has('Space'))-Number(keys.has('ShiftLeft'))+climbTouch});
      const s=spaceship.state;
      personalShip.position.set(s.x,s.y-1,s.z);personalShip.rotation.y=s.yaw;
      camera.position.set(s.x+Math.sin(s.yaw)*8,s.y+4,s.z+Math.cos(s.yaw)*8);camera.rotation.set(-.25,s.yaw,0,'YXZ');
      status.textContent=spaceship.readyForOrbit()?'Orbital ascent boundary reached · confirm return':`Spaceship · ${Math.round(s.y)} m · ${Math.round(s.speed)} m/s`;
      action.textContent=spaceship.readyForOrbit()?'Return to orbit':'Confirm landing';action.disabled=false;
      view.hidden=true;groundLink.hidden=true;
      renderer.render(scene,camera);return;
    }
    if(spaceship && !spaceship.exited){
      if(flightActive && (keys.has('Space') || climbTouch>0 || input.move.y<-.75)){spaceship.depart();return;}
      const s=spaceship.state;personalShip.position.set(s.x,0,s.z);personalShip.rotation.y=s.yaw;
      status.textContent='Spaceship parked · Space / forward to take off';action.textContent='Exit spaceship';action.disabled=false;
      renderer.render(scene,camera);return;
    }
    trip.tick(dt);const phase=trip.sample();
    const walking=!modal&&(trip.status==='terminal'||trip.status==='boarded');
    if(walking&&!windowView){
      const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x;
      const z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
      const step=dt*3.2/Math.max(1,Math.hypot(x,z));
      const c=Math.cos(yaw),s=Math.sin(yaw),inTerminal=trip.status==='terminal';
      const nx=camera.position.x+(x*c+z*s)*step,nz=camera.position.z+(z*c-x*s)*step;
      if(inTerminal&&origin==='pdx'){
        if(groundWalkable(nx,camera.position.z))camera.position.x=nx;
        if(groundWalkable(camera.position.x,nz))camera.position.z=nz;
      }else if(inTerminal){
        if(groundWalkable(nx,camera.position.z))camera.position.x=nx;
        if(groundWalkable(camera.position.x,nz))camera.position.z=nz;
      }else{
        camera.position.x=T.MathUtils.clamp(nx,-.38,.38);
        camera.position.z=T.MathUtils.clamp(nz,-9,9);
      }
    }
    if(!modal){yaw-=input.look.x*dt*1.65;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.3,-.8,.8);}
    camera.rotation.set(pitch,yaw,0,'YXZ');
    const flying=trip.status==='flying',aboard=trip.status!=='terminal';
    dcaLife?.update(dt,!aboard);
    world.position.y=-phase.altitude;
    // Keep ground motion continuous through the visible takeoff and landing phases.
    ground.position.z=flying?(trip.elapsed<22?trip.elapsed*18:trip.elapsed<57?396:(80-trip.elapsed)*17.2):0;
    terrain.visible=phase.altitude>120;terrain.position.z=(trip.elapsed*45)%320-160;
    ground.visible=phase.altitude<180;
    clouds.visible=phase.altitude>150;clouds.position.z=(trip.elapsed*19)%240-120;
    const nextStatus=trip.status==='terminal'?'Demo departure · '+airports[trip.destination].code:trip.status==='boarded'?'Ready · simulated flight':phase.name+' · '+airports[trip.destination].code+' · '+Math.round(trip.progress*100)+'%';
    if(status.textContent!==nextStatus)status.textContent=nextStatus;
    action.textContent=trip.status==='terminal'?'Board free demo':trip.status==='boarded'?'Depart':trip.status==='arrived'?'Leave aircraft':'In flight';
    action.disabled=flying||(trip.status==='terminal'&&!nearGate());
    if(nearPersonalShip() && trip.status==='terminal'){action.textContent='Board spaceship';action.disabled=false;}
    view.hidden=!aboard||trip.status==='arrived';
    groundLink.hidden=aboard;groundLink.href=cinema.destination(withWeatherPreview(origin==='pdx'?'?rail=red&station=portland-international-airport':'../hq2/?destination=dca-metro',location.search));groundLink.textContent=origin==='pdx'?'MAX Red Line':'Yellow Line · Metro';
    back.hidden=aboard;travelButton.hidden=aboard;
    if(!aboard)flightBoard.paint();
    airportWeather.setRegion(airportWeatherRegion(origin,trip.destination,phase.name));
    // Surface observations are not actual cruise-altitude weather. Suppress precipitation aloft.
    airportWeather(dt,camera,phase.altitude>150);
    renderer.render(scene,camera);
  });
}
