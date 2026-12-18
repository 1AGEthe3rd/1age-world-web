import {createSceneTransition} from './cinematic-camera.mjs';
// Render-only navigation cover. An actual page change must keep the screen covered.
export function createVenueTransition({navigate,cover,reset=()=>{},enabled=()=>true,reducedMotion=()=>false,clock=Date.now,timeout=10000}={}){
 if(typeof navigate!=='function'||typeof cover!=='function')throw Error('Navigation and cover callbacks required');
 const transition=createSceneTransition();let departedAt=null;
 function cancel(){transition.cancel();departedAt=null;cover(0);reset();}
 function begin(url){
  if(transition.active||departedAt!==null)return false;
  if(typeof url!=='string'||!url.trim())return false;
  if(!enabled()||reducedMotion()){navigate(url);return true;}
  reset();
  return transition.start(()=>{departedAt=clock();cover(1);try{navigate(url);}catch(error){cancel();throw error;}});
 }
 return {begin,cancel,reveal(){if(enabled()&&!reducedMotion()&&transition.reveal()){reset();cover(1);return true;}return false;},
 tick(dt){
  if(departedAt!==null){if(clock()-departedAt>timeout)cancel();else cover(1);return;}
  if(reducedMotion()&&transition.active){cancel();return;}
  const wasActive=transition.active,alpha=transition.tick(dt);cover(departedAt!==null?1:alpha);
  if(wasActive&&!transition.active&&departedAt===null)reset();
 },
 get active(){return transition.active||departedAt!==null;}};
}
// Local venue state only: never derive an external destination from untrusted query input.
export function localVenueDestination(value,base,{cinematic=false,traffic=null,animals=false}={}){
 const u=new URL(value,base),b=new URL(base);
 if(u.origin!==b.origin||u.pathname!==b.pathname)return value;
 if(cinematic)u.searchParams.set('cinema','1');
 if(['preview','live','off'].includes(traffic))u.searchParams.set('traffic',traffic);
 if(animals)u.searchParams.set('animals','1');
 return u.pathname+u.search+u.hash;
}
