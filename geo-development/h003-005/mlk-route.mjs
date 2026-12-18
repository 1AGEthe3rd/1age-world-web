// Build a continuous MLK centerline route from existing RC3 TIGER topology.
// These are corridor endpoints, not verified NNB/NLC door positions.
import assert from 'node:assert/strict';
const south=53968298,north=53967693;
const length=path=>path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0);
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function buildMlkRoute(index,read){
 const roads=new Map();
 for(let z=-4;z<=8;z++)for(let x=-1;x<=0;x++){
  const file=index.tiles[x+'_'+z];
  if(!file)continue;
  for(const r of read('geo001/data/rose/'+file)){
   if(r.name!=='NE M L King Blvd'||r.deck!=='N')continue;
   if(roads.has(r.id))assert.deepEqual(roads.get(r.id),r,'Conflicting duplicated road');
   roads.set(r.id,r);
  }
 }
 const graph=new Map(),points=new Map();
 function link(a,b,path,id){
  assert.ok(path.length>=2&&path.every(p=>p.length===2&&p.every(Number.isFinite)));
  if(points.has(a))assert.ok(gap(points.get(a),path[0])<.05,'Node coordinate mismatch');
  points.set(a,path[0]);
  if(!graph.has(a))graph.set(a,[]);
  graph.get(a).push({to:b,path,id,weight:length(path)});
 }
 for(const r of roads.values()){
  link(r.a,r.b,r.path,r.id);
  link(r.b,r.a,[...r.path].reverse(),r.id);
 }
 // Weighted shortest path using only shared source node IDs, never proximity joins.
 const dist=new Map([[south,0]]),prev=new Map(),open=new Set([south]);
 while(open.size){
  const a=[...open].reduce((best,n)=>dist.get(n)<dist.get(best)?n:best);
  open.delete(a);
  if(a===north)break;
  for(const edge of graph.get(a)||[]){
   const cost=dist.get(a)+edge.weight;
   if(cost>=(dist.get(edge.to)??Infinity))continue;
   dist.set(edge.to,cost);prev.set(edge.to,{from:a,...edge});open.add(edge.to);
  }
 }
 assert.ok(prev.has(north),'MLK endpoints disconnected');
 const edges=[];
 for(let n=north;n!==south;){const edge=prev.get(n);assert.ok(edge);edges.unshift(edge);n=edge.from}
 const path=[];
 for(const edge of edges){
  if(path.length)assert.ok(gap(path.at(-1),edge.path[0])<.05,'Route gap');
  path.push(...(path.length?edge.path.slice(1):edge.path));
 }
 assert.ok(path[0][1]>2266&&path.at(-1)[1]<-935,'Route must bracket both venue reference areas');
 assert.ok(length(path)>3300&&length(path)<3500,'Unexpected corridor length');
 for(const p of path)assert.ok(index.tiles[Math.floor(p[0]/index.size)+'_'+Math.floor(p[1]/index.size)],'Missing route tile');
 return {path,length:length(path),sourceRoadIds:edges.map(e=>e.id),source:'RC3 TIGER centerlines',endpoints:[south,north],status:'Road study only; flat terrain; venue entrances unverified'};
}
