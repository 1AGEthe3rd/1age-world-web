// King Street Trolley route foundation for HQ2 Alexandria.
// Public route endpoints and service facts are source-grounded; stop spacing and
// scene coordinates are compressed virtual placeholders, not surveyed geometry.
export const trolleyService=Object.freeze({
  id:'alexandria-king-street-trolley',
  operator:'DASH',
  fare:'free',
  publishedFrequencyMinutes:15,
  publishedServiceWindow:'11:00–23:00 daily',
  publishedScheduleUrl:'https://www.dashbus.com/trolley/',
  routeSourceUrl:'https://www.alexandriava.gov/public-transportation/king-street-trolley',
  liveDepartures:false,
  note:'Published service reference only. Virtual travel is not a live timetable.'
});
export const trolleyStops=Object.freeze([
  Object.freeze({id:'king-street-metro',name:'King St–Old Town Metro',sequence:0,x:0,z:19,accessible:true}),
  Object.freeze({id:'west-king',name:'West King Street',sequence:1,x:0,z:12,accessible:true}),
  Object.freeze({id:'king-washington',name:'King Street & Washington Street',sequence:2,x:0,z:6,accessible:true}),
  Object.freeze({id:'king-patrick',name:'King Street & Patrick Street',sequence:3,x:0,z:0,accessible:true}),
  Object.freeze({id:'king-royal',name:'King Street & Royal Street',sequence:4,x:0,z:-6,accessible:true}),
  Object.freeze({id:'city-hall-market-square',name:'City Hall / Market Square',sequence:5,x:0,z:-12,accessible:true}),
  Object.freeze({id:'old-town-waterfront',name:'Old Town Waterfront',sequence:6,x:0,z:-19,accessible:true})
]);
const stopIndex=new Map(trolleyStops.map((stop,index)=>[stop.id,index]));
export function trolleyStop(id){return trolleyStops[stopIndex.get(id)]||null;}
export function createTrolleyTrip(fromId,toId){
  const from=stopIndex.get(fromId),to=stopIndex.get(toId);
  if(from===undefined||to===undefined||from===to)return null;
  const step=to>from?1:-1,stops=[];
  for(let i=from;i!==to+step;i+=step)stops.push(trolleyStops[i].id);
  return Object.freeze({from:fromId,to:toId,stops:Object.freeze(stops),direction:step>0?'toward-metro':'toward-waterfront',segments:Math.abs(to-from),virtualDurationSeconds:Math.abs(to-from)*8});
}
export function sampleTrolleyTrip(trip,elapsedSeconds){
  if(!trip||!Array.isArray(trip.stops)||trip.stops.length<2||!Number.isFinite(elapsedSeconds))return null;
  const elapsed=Math.max(0,Math.min(trip.virtualDurationSeconds,elapsedSeconds));
  const progress=trip.virtualDurationSeconds?elapsed/trip.virtualDurationSeconds:0;
  const segment=Math.min(trip.segments-1,Math.floor(progress*trip.segments));
  const local=progress>=1?1:progress*trip.segments-segment;
  const a=trolleyStop(trip.stops[segment]),b=trolleyStop(trip.stops[Math.min(segment+1,trip.stops.length-1)]);
  return Object.freeze({from:a,to:b,progress:local,complete:progress>=1,overallProgress:progress,
    x:a.x+(b.x-a.x)*local,z:a.z+(b.z-a.z)*local});
}
export function nearestTrolleyStop(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return null;
  return trolleyStops.reduce((best,stop)=>{const distance=Math.hypot(stop.x-x,stop.z-z);return !best||distance<best.distance?{stop,distance}:best;},null);
}
