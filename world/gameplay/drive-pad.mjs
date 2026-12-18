const icons={
  enter:'M5 11h11m-5-5 5 5-5 5 M18 3h3v18h-3',
  exit:'M19 12H7m5-5-5 5 5 5 M4 3H2v18h2',
  camera:'M3 7h4l2-3h6l2 3h4v13H3z M12 10a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
  gear:'M6 4v16m0-16h12v16 M6 12h12 M14 4l4-3 4 3',
  lights:'M11 6C5 6 3 9 3 12s2 6 8 6V6z M15 7h6m-6 5h6m-6 5h6',
  left:'M20 12H4m7-7-7 7 7 7',
  right:'M4 12h16m-7-7 7 7-7 7',
  gas:'M8 3h8l2 18H6L8 3z M10 7h4m-4 4h4m-4 4h4',
  brake:'M4 7h16v11H4z M7 10h10m-10 4h10',
  wiper:'M3 18L6 5h12l3 13H3m9 0 5-9m-10 3 10-4',
  audio:'M3 9h4l5-5v16l-5-5H3zm12 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
  play:'M8 4l12 8-12 8z',
  menu:'M4 19L12 3l8 16M7 13h10'
};
function icon(button,name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name]);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-linecap','round');
  svg.append(path);button.replaceChildren(svg);
}
export function createDrivePad(activate,toggle){
 const panel=document.createElement('section');panel.className='hq1-drive-pad';panel.setAttribute('role','group');panel.setAttribute('aria-label','1AGE driving gamepad');panel.hidden=true;
 const bar=document.createElement('div');bar.className='world-drive-bar';bar.hidden=true;
 const steering=document.createElement('div');steering.className='world-drive-steering';
 const primary=document.createElement('div');primary.className='world-drive-primary';
 const pedalsRow=document.createElement('div');pedalsRow.className='hq1-drive-pedals';
 const speed=document.createElement('div');speed.className='world-drive-speed';speed.hidden=true;speed.setAttribute('aria-label','Vehicle speed');
 const speedValue=document.createElement('strong'),speedUnit=document.createElement('small');speedUnit.textContent='MPH';speed.append(speedValue,speedUnit);
 const pedals={gas:0,brake:0,left:0,right:0},releases=[];
 function button(name,label,fn,host){
  const el=document.createElement('button');el.type='button';el.setAttribute('aria-label',label);icon(el,name);el.onclick=()=>{fn();};host.append(el);return el;
 }
 function hold(name,label,host){
  const el=button(name,label,()=>{},host);let owner=null;
  const set=value=>{pedals[name]=value;el.classList.toggle('held',!!value);};
  el.onpointerdown=e=>{if(e.button!==0||owner!==null)return;e.preventDefault();e.stopPropagation();owner=e.pointerId;el.setPointerCapture(e.pointerId);set(1);};
  const release=e=>{if(e&&owner!==e.pointerId)return;owner=null;set(0);};
  releases.push(()=>release());
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=release;
  el.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();set(1);}};
  el.onkeyup=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();set(0);}};
  el.addEventListener('blur',()=>release());return el;
 }
 const action=button('enter','Enter vehicle',activate,panel);
 hold('left','Steer left',steering);hold('right','Steer right',steering);
 const camera=button('camera','Change camera',()=>toggle('KeyV'),primary);
 const exit=button('exit','Exit vehicle',activate,primary);
 hold('brake','Brake / reverse',pedalsRow);hold('gas','Accelerator pedal',pedalsRow);
 bar.append(steering,primary,pedalsRow);panel.append(speed,bar);document.body.append(panel);
 function reset(){for(const release of releases)release();}
 for(const event of ['blur','pagehide','orientationchange','gamepaddisconnected'])addEventListener(event,reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 let last='',wasDriving=false;
 function render(driving,near,car,view,audioEnabled=false,vehicleName){
  const state=near==='game'?'play':'enter';
  if(last!==state){icon(action,state);last=state;}
  action.setAttribute('aria-label',near==='game'?'Play arcade':vehicleName?'Enter '+vehicleName+' virtual demo':'Enter vehicle');
  if(wasDriving!==driving){reset();wasDriving=driving;}
  document.body.classList.toggle('hq1-driving',driving);
  panel.hidden=!(driving||near);action.hidden=driving;bar.hidden=speed.hidden=!driving;
  exit.disabled=driving&&Math.abs(car.speed)>.15;
  speedValue.textContent=String(Math.round(Math.abs(car.speed)*2.236936));
  speedUnit.textContent=car.reverse?'MPH · R':'MPH';
  camera.setAttribute('aria-label','Change camera; current '+view);
 }
 return {pedals,render,reset};
}
