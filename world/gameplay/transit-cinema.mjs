import {applyGeographicGrade,carryApplication} from './application-context.mjs';
import {createSceneTransition} from './cinematic-camera.mjs';
import {createVenueTransition,localVenueDestination} from './venue-transition.mjs';
// Shared transit scene adapter: existing motion and destination code remain authoritative.
export function createTransitCinema({reset=()=>{},search=new URLSearchParams(location.search)}={}){
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),enabled=()=>search.get('cinema')==='1';
 const overlay=document.createElement('div');overlay.dataset.transitCinema='';overlay.hidden=true;
 overlay.setAttribute('aria-hidden','true');overlay.style.cssText='position:fixed;inset:0;background:#10191e;z-index:1100;opacity:0;pointer-events:none';
 document.body.append(overlay);
 function cover(a){overlay.hidden=a<=0;overlay.style.opacity=String(a);overlay.style.pointerEvents=a>0?'auto':'none';}
 const swap=createSceneTransition(),navigation=createVenueTransition({navigate:url=>location.assign(url),cover,reset,enabled,reducedMotion:()=>motion.matches});
 function cancel(){swap.cancel();navigation.cancel();cover(0);}
 const prefs={cinematic:enabled(),traffic:search.get('traffic'),animals:search.get('animals')==='1'};
 // Only preserve preferences on the same HQ1 document (including its equivalent relative path).
 function destination(url){return carryApplication(localVenueDestination(url,location.href,prefs),location.href,search);}
 applyGeographicGrade(search);
 function begin(fn){
  if(swap.active||navigation.active||typeof fn!=='function')return false;
  if(!enabled()||motion.matches){fn();return true;}
  reset();return swap.start(()=>{fn();reset();});
 }
 function follow(event){
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!enabled())return;
  if(event.currentTarget.hidden)return;event.preventDefault();
  if(!swap.active&&!navigation.active)navigation.begin(destination(event.currentTarget.getAttribute('href')));
 }
 addEventListener('pageshow',event=>{if(event.persisted)cancel();});addEventListener('pagehide',reset);
 motion.addEventListener?.('change',()=>{if(motion.matches)cancel();});
 if(enabled())navigation.reveal();
 return {begin,destination,follow,navigate(url){if(swap.active||navigation.active)return false;return navigation.begin(destination(url));},
 tick(dt){if(navigation.active){navigation.tick(dt);return true;}if(!swap.active)return false;
  cover(swap.tick(dt));if(!swap.active)reset();return true;},
 get active(){return swap.active||navigation.active;}};
}
