import {station,approvedStream,spatialGain} from '../../world/nlc-radio.mjs';
export function mountRadio(sceneId){
  const button=document.querySelector('#nlc-radio');
  if(!button)return null;
  button.hidden=false;
  const url=approvedStream();
  const audio=new Audio();audio.preload='none';
  let mode='spatial',volume=.6,playing=false,gain=0,attempt=0;
  const dialog=document.createElement('dialog');dialog.className='merchant-places nlc-radio-dialog';
  dialog.setAttribute('aria-label',station.name);
  const add=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;dialog.append(el);return el;};
  add('h2',station.name);add('p','Original NorthLeftChef music only.');
  const status=add('p',url?'Ready to listen':'Station in development — no approved stream configured.');status.setAttribute('role','status');
  const select=add('select','');select.setAttribute('aria-label','Listening mode');
  for(const [value,text] of [['spatial','Nearby speakers'],['tuned','Tune in anywhere']]){
    const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);
  }
  select.onchange=()=>{mode=select.value;applyVolume();};
  const slider=add('input','');slider.type='range';slider.min='0';slider.max='1';slider.step='.05';slider.value=String(volume);slider.setAttribute('aria-label','Radio volume');
  slider.oninput=()=>{volume=Number(slider.value);applyVolume();};
  const play=add('button','Listen');play.type='button';play.disabled=!url;
  const close=add('button','Close');close.type='button';close.onclick=()=>dialog.close();
  function applyVolume(){audio.volume=Math.max(0,Math.min(1,volume*(mode==='tuned'?1:gain)));}
  function stop(){
    attempt++;audio.pause();audio.removeAttribute('src');audio.load();playing=false;play.textContent='Listen';
    status.textContent=url?'Radio stopped':'Station in development — no approved stream configured.';
  }
  play.onclick=async()=>{
    if(!url)return;
    if(playing||audio.getAttribute('src')){stop();return;}
    const current=++attempt;audio.src=url;applyVolume();
    status.textContent='Connecting…';
    try{await audio.play();if(current!==attempt)return;playing=true;play.textContent='Stop';status.textContent='Listening';}
    catch{if(current===attempt){stop();status.textContent='Stream unavailable. Try again.';}}
  };
  audio.addEventListener('error',()=>{if(audio.getAttribute('src')){stop();status.textContent='Stream unavailable. Try again.';}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&audio.getAttribute('src'))stop();});
  addEventListener('pagehide',()=>{if(audio.getAttribute('src'))stop();});
  button.onclick=()=>dialog.showModal();
  document.body.append(dialog);
  return {tick(x,z){gain=spatialGain(sceneId,x,z);applyVolume();}};
}
