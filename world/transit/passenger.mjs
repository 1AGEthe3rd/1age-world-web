// Reusable passenger simulation state machine; elapsed simulation seconds, never a timetable.
export function createPassengerRoute(stops,initial=0,duration=9){
 if(!Array.isArray(stops)||stops.length<2||!Number.isFinite(duration)||duration<=0||!Number.isInteger(initial)||initial<0||initial>=stops.length)throw new TypeError('Invalid route');
 let index=initial,target=index,progress=1,aboard=false,seated=false,requested=false;
 return {get index(){return index},get stop(){return stops[index]},get next(){return stops[target]},get target(){return target},get progress(){return progress},get aboard(){return aboard},get seated(){return seated},get requested(){return requested},get moving(){return progress<1},
  board(){if(progress<1||aboard)return false;aboard=true;return true;},
  leave(){if(progress<1||!aboard)return false;aboard=false;seated=false;requested=false;return true;},
  sit(){if(!aboard)return false;seated=!seated;return true;},
  request(){if(!aboard)return false;requested=true;return true;},
  depart(direction){if(!aboard||progress<1||![1,-1].includes(direction)||!stops[index+direction])return false;target=index+direction;progress=0;return true;},
  tick(dt){if(!Number.isFinite(dt)||dt<0||progress===1)return false;progress=Math.min(1,progress+dt/duration);if(progress===1){index=target;requested=false;return true;}return false;}
 };
}
