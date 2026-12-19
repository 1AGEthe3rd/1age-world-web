export function sampler({w,h,cm,first,last}){
 return (x,z)=>{
  const u=(x-first[0])*(w-1)/(last[0]-first[0]),v=(z-first[1])*(h-1)/(last[1]-first[1]);
  if(u<0||v<0||u>w-1||v>h-1) return null;
  const a=Math.min(w-2,Math.floor(u)),b=Math.min(h-2,Math.floor(v)),i=b*w+a;
  const row=j=>cm[j]+(cm[j+1]-cm[j])*(u-a);
  return (row(i)*(1-v+b)+row(i+w)*(v-b))/100;
 };
}
export function distance([x,z],[a,b],[c,d]){
 const dx=c-a,dz=d-b;
 const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-a-dx*t,z-b-dz*t);
}
export function inside([x,z],ring){
 let yes=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];
  if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;
 }
 return yes;
}
export function blocked(p,buildings,radius){
 for(const rings of buildings){
  if(inside(p,rings[0])&&!rings.slice(1).some(r=>inside(p,r)))return true;
  for(const r of rings)for(let i=1;i<r.length;i++)if(distance(p,r[i-1],r[i])<radius)return true;
 }
 return false;
}
export function tilesAt(x,z,size,radius=135){
 const keys=[];
 for(let i=Math.floor((x-radius)/size);i<=Math.floor((x+radius)/size);i++)
  for(let j=Math.floor((z-radius)/size);j<=Math.floor((z+radius)/size);j++)keys.push(i+'_'+j);
 return keys;
}
export function indexRoads(roads){
 const nodes=new Map();
 for(const road of roads){
  const {a,b,name,path}=road;
  for(const [id,next,at] of [[a,b,path[0]],[b,a,path.at(-1)]]){
   if(!nodes.has(id))nodes.set(id,{id,at,names:new Set(),links:new Map()});
   const n=nodes.get(id);
   if(name)n.names.add(name);
   n.links.set(next,road);
  }
 }
 return nodes;
}
// Least edge count for exploration, without inferring legal turns.
export function route(nodes,start,end){
 const q=[start],prev=new Map([[start,null]]);
 for(const id of q){
  if(id===end){
   const path=[];
   for(let n=id;n!=null;n=prev.get(n))path.unshift(n);
   return path;
  }
  for(const n of nodes.get(id).links.keys())if(!prev.has(n)){prev.set(n,id);q.push(n)}
 }
 return [];
}
