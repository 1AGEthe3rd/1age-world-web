import {createGeographicFrame} from '../world/gameplay/geographic-frame.mjs';
export async function schools(){
 const r=await fetch('./education.json');
 if(!r.ok)throw Error('Directory unavailable');
 return (await r.json()).map(([id,name,state,x,y,kind,year,hbcu])=>({
  id,name:name+' · '+state,kind,hbcu,coords:[x,y],region:state==='OR'?'rose':'atlas',vintage:'NCES '+year,
  source:id.startsWith('us:')?'https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip':'https://nces.ed.gov/programs/edge/data/EDGE_GEOCODE_'+(id.startsWith('ccd:')?'PUBLICSCH_2425':'PRIVATESCH_2122')+'.zip',
  status:'Directory location only. Current operations and entrances unverified.'
 }));
}
const grids=new Map();
export async function arrival(r){
 const base='./data/'+r.region+'/';
 if(!grids.has(base))grids.set(base,await (await fetch(base+'index.json')).json());
 const {origin:[longitude,latitude],size,tiles}=grids.get(base);
 const {x,z}=createGeographicFrame({longitude,latitude}).project(r.coords[1],r.coords[0],0);
 const key=Math.floor(x/size)+'_'+Math.floor(z/size);
 if(!tiles[key])return;
 const lines=await (await fetch(base+tiles[key])).json();
 let min=350;
 for(const row of lines){
  if(!['S1400','S1200','S1710'].includes(row.kind))continue;
  for(let i=1;i<row.path.length;i++){
   const [a,b]=row.path[i-1],[c,d]=row.path[i],dx=c-a,dz=d-b;
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
   const u=a+t*dx,v=b+t*dz,dist=Math.hypot(x-u,z-v);
   if(dist<min&&Math.floor(u/size)+'_'+Math.floor(v/size)===key){
    min=dist;r.spawn=[u,v,Math.atan2(x-u,v-z)];r.offset=Math.round(min);
   }
  }
 }
}
