// Bounded, one-way, lane-guided prototype. Do not infer connectivity across source ways.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function mappedCarriageway(rows,wayId){
 const parts=rows.filter(r=>r[0]===wayId&&r[1]==='motorway'&&r[7]==='yes'&&!r[4]&&!r[5]&&!Number(r[6]));
 if(!parts.length||parts.some(r=>r[2]!==parts[0][2]||r[8].length<2||r[8].some(p=>p.length!==2||!p.every(Number.isFinite))))return null;
 const lanes=Number(parts[0][2]);if(!Number.isInteger(lanes)||lanes<1||lanes>8)return null;
 const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const starts=parts.filter(r=>!parts.some(q=>q!==r&&eq(q[8].at(-1),r[8][0])));
 if(starts.length!==1)return null;
 const used=new Set([starts[0]]),points=starts[0][8].map(p=>[...p]);
 while(used.size<parts.length){
  const next=parts.filter(q=>!used.has(q)&&eq(points.at(-1),q[8][0]));
  if(next.length!==1)return null;used.add(next[0]);points.push(...next[0][8].slice(1));
 }
 const distances=[0];for(let i=1;i<points.length;i++){const d=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);if(d<=0)return null;distances.push(distances.at(-1)+d);}
 return {wayId,lanes,width:3.6,points,distances,length:distances.at(-1)};
}
export function lanePose(route,distance,lane){
 const s=clamp(distance,0,route.length),p=route.points,ds=route.distances;
 let i=1;while(i<ds.length-1&&s>ds[i])i++;
 const t=(s-ds[i-1])/(ds[i]-ds[i-1]),a=p[i-1],b=p[i];
 // Interpolate vertex normals to keep lane positions continuous at joins.
 const normal=j=>{const u=p[Math.max(0,j-1)],v=p[Math.min(p.length-1,j+1)],l=Math.hypot(v[0]-u[0],v[1]-u[1]);return [-(v[1]-u[1])/l,(v[0]-u[0])/l];};
 const n0=normal(i-1),n1=normal(i),nx=n0[0]*(1-t)+n1[0]*t,nz=n0[1]*(1-t)+n1[1]*t,len=Math.hypot(nx,nz)||1,offset=(lane-(route.lanes-1)/2)*route.width;
 return {x:a[0]+(b[0]-a[0])*t+nx/len*offset,z:a[1]+(b[1]-a[1])*t+nz/len*offset,heading:Math.atan2(nz,-nx)};
}
export function createLaneSession(route){
 if(!route||route.length<150)throw Error('No suitable mapped carriageway');
 const end=route.length-8;
 const player={distance:8,lane:Math.floor(route.lanes/2),targetLane:Math.floor(route.lanes/2),speed:0};
 const traffic=Array.from({length:Math.min(8,Math.floor((end-60)/65))},(_,i)=>({distance:60+i*65,lane:i%route.lanes,speed:12+i%3*2,active:true,modelIndex:i+1}));
 function changeLane(dir){
  if(Math.abs(player.lane-player.targetLane)>.02)return false;
  const next=clamp(player.targetLane+Math.sign(dir),0,route.lanes-1);if(next===player.targetLane)return false;
  if(traffic.some(c=>c.active&&c.lane===next&&Math.abs(c.distance-player.distance)<Math.max(14,player.speed*1.5,c.speed*1.5)))return false;
  player.targetLane=next;return true;
 }
 function tick(dt,input={}){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.05);
  const gas=clamp(Number(input.gas)||0,0,1),brake=clamp(Number(input.brake)||0,0,1);
  const proposed=clamp(player.speed+(gas*3.2-brake*8-.18)*dt,0,25);
  // One-dimensional following limits include both lanes during a transition.
  const occupied=[...new Set([Math.floor(player.lane),Math.ceil(player.lane),player.targetLane])];
  const oldTraffic=traffic.map(c=>({...c}));
  for(let i=0;i<traffic.length;i++){
   const c=traffic[i];if(!c.active)continue;
   const ahead=oldTraffic.filter((q,j)=>j!==i&&q.active&&q.lane===c.lane&&q.distance>c.distance).map(q=>q.distance);
   if(occupied.includes(c.lane)&&player.distance>c.distance)ahead.push(player.distance);
   const limit=Math.min(end,...ahead.map(d=>d-9));
   c.distance=Math.min(end,Math.max(c.distance,Math.min(c.distance+c.speed*dt,limit)));
   if(c.distance>=end)c.active=false;
  }
  const nearest=Math.min(end,...traffic.filter(c=>c.active&&occupied.includes(c.lane)&&c.distance>player.distance).map(c=>c.distance-9));
  const allowed=Math.max(0,nearest-player.distance);
  player.speed=Math.min(proposed,Math.sqrt(2*6*allowed),dt?allowed/dt:proposed);
  player.distance=Math.min(end,player.distance+player.speed*dt);
  if(end-player.distance<.01){player.distance=end;player.speed=0;}
  const delta=player.targetLane-player.lane;player.lane+=Math.sign(delta)*Math.min(Math.abs(delta),dt*.8);
 }
 return {player,traffic,end,changeLane,tick,get finished(){return player.distance>=end-.01;}};
}
