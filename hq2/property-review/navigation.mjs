// A topology review, NOT a real-world driving navigator. No inferred intersections,
// turn restrictions, private driveways, grade separation or building entrance connections.
const eligibleKinds=new Set(['primary','secondary','tertiary','residential','unclassified','living_street','primary_link','secondary_link','tertiary_link']);
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function buildStreetGraph(roads){
 const nodes=new Map(),edges=new Map(),invalid=new Set(),eligible=[];
 for(const r of roads||[]){
  if(!eligibleKinds.has(r.kind)||r.clipped!==false||!Array.isArray(r.nodeIds)||!Array.isArray(r.points)||r.nodeIds.length!==r.points.length||r.points.length<2||!r.points.every(validPoint)||!r.nodeIds.every(n=>Number.isSafeInteger(n)&&n>0))continue;
  if((r.bridge&&r.bridge!=='no')||(r.tunnel&&r.tunnel!=='no')||(r.layer&&Number(r.layer)!==0)||(r.access&&!['yes','public'].includes(r.access))||!['yes','no','-1',undefined].includes(r.oneway))continue;
  eligible.push(r);
  r.nodeIds.forEach((id,i)=>{const p=r.points[i],old=nodes.get(id);if(old&&length(old.point,p)>.025)invalid.add(id);else if(!old)nodes.set(id,{id,point:p.slice(),names:new Set()});if(r.name)nodes.get(id)?.names.add(r.name);});
 }
 for(const id of invalid)nodes.delete(id);
 let edgeCount=0;
 function add(from,to,r){
  if(!nodes.has(from)||!nodes.has(to)||from===to)return;
  const d=length(nodes.get(from).point,nodes.get(to).point);if(d<.01)return;
  if(!edges.has(from))edges.set(from,[]);const list=edges.get(from);
  if(list.some(x=>x.to===to&&x.wayId===r.osmId))return;
  list.push({to,distance:d,wayId:r.osmId,name:r.name||r.kind});edgeCount++;
 }
 for(const r of eligible)for(let i=1;i<r.nodeIds.length;i++){
  const a=r.nodeIds[i-1],b=r.nodeIds[i];
  if(r.oneway!=='-1')add(a,b,r);
  if(r.oneway!=='yes')add(b,a,r);
 }
 const used=new Set([...edges.keys(),...[...edges.values()].flatMap(e=>e.map(x=>x.to))]);
 for(const id of nodes.keys())if(!used.has(id))nodes.delete(id);
 return {nodes,edges,edgeCount,eligibleWays:eligible.length};
}
export function shortestStreetRoute(graph,start,end){
 if(!graph.nodes.has(start)||!graph.nodes.has(end)||start===end)return null;
 const dist=new Map([[start,0]]),prev=new Map(),pending=new Set([start]);
 while(pending.size){
  let current=null,best=Infinity;for(const id of pending){const d=dist.get(id);if(d<best){current=id;best=d;}}
  if(current===null)break;pending.delete(current);if(current===end)break;
  for(const e of graph.edges.get(current)||[]){const next=best+e.distance;if(next<(dist.get(e.to)??Infinity)){dist.set(e.to,next);prev.set(e.to,{from:current,edge:e});pending.add(e.to);}}
 }
 if(!prev.has(end))return null;
 const ids=[end],wayIds=[],streets=[];let cursor=end;
 while(cursor!==start){const p=prev.get(cursor);if(!p)return null;ids.unshift(p.from);wayIds.unshift(p.edge.wayId);streets.unshift(p.edge.name);cursor=p.from;}
 return {nodeIds:ids,points:ids.map(id=>graph.nodes.get(id).point),distance:dist.get(end),wayIds,streets:[...new Set(streets)]};
}
export function nearestStreetNode(graph,point,maxDistance=150){
 if(!validPoint(point))return null;let nearest=null,distance=maxDistance;
 for(const node of graph.nodes.values()){const d=length(node.point,point);if(d<distance){nearest=node;distance=d;}}
 return nearest?{id:nearest.id,distance}:null;
}
export function sampleStreetRoute(graph){
 for(const [start,edges] of graph.edges){for(const e of edges){if(e.distance<5)continue;const second=(graph.edges.get(e.to)||[]).find(x=>x.to!==start&&x.distance>5);if(second){const route=shortestStreetRoute(graph,start,second.to);if(route)return {start,end:second.to,route};}}}
 for(const [start,edges] of graph.edges)if(edges.length){const end=edges[0].to;return {start,end,route:shortestStreetRoute(graph,start,end)};}
 return null;
}
