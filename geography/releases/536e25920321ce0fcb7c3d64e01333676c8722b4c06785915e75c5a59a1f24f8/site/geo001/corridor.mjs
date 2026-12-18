import {sampler} from './core.mjs';
export function loadTerrain(tile){
 return {streets:tile.streets,grid:tile,height:sampler(tile),local:{dc:{buildings:tile.buildings,surfaces:tile.surfaces}}};
}
export function ground(tiles,x,z){
 const i=Math.floor(x/320),k=Math.floor(z/320);
 return tiles.get(i+'_'+k)?.height(x,z)??0;
}
export function alignment({path,cum,profile,legs}){
 const segments=path.slice(1).map(([x,z],i)=>{
  const [a,b]=path[i],length=cum[i+1]-cum[i];
  return {a,b,dx:(x-a)/length,dz:(z-b)/length,length,start:cum[i]};
 });
 function at(s){
  const u=s/2,i=Math.floor(u);
  return (profile[i]+((profile[i+1]??profile[i])-profile[i])*(u-i))/100;
 }
 function nearest(x,z){
  let distance=Infinity,s=0,index=0;
  for(let i=0;i<segments.length;i++){
   const {a,b,dx,dz,start,length}=segments[i];
   const t=Math.min(length,Math.max(0,(x-a)*dx+(z-b)*dz));
   const d=(x-a-dx*t)**2+(z-b-dz*t)**2;
   if(d<=distance){distance=d;s=start+t;index=i}
  }
  return {s,index,distance:Math.sqrt(distance),height:at(s),leg:legs.findLast(l=>l.index<=index)};
 }
 return {at,nearest,segments};
}
export function landscape(tiles,face){
 for(const {grid} of tiles.values()){
  if(!grid)continue;
  const [x,z]=grid.first;
  const pt=(i,j)=>[x+i*8,grid.cm[j*41+i]/100,z+j*8];
  for(let j=0;j<40;j++)for(let i=0;i<40;i++){
   const bit=j*40+i;
   const wet=grid.water[bit>>3]&(128>>(bit%8));
   const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
   face(a,b,c,d,wet?'#4189a2':a[1]>15?'#85a078':'#98ac82');
  }
 }
}
export function roadway(track,x,z,face){
 const {at,segments}=track;
 let last;
 for(const {a,b,dx,dz,length,start} of segments){
  const near=Math.hypot(a-x,b-z)<length+510;
  const n=Math.ceil(length/3);
  const pt=(t,w,h)=>[a+dx*t-dz*w,at(start+t)+h,b+dz*t+dx*w];
  const ranges=[[-5,5,0,'#3e4954'],[-4.64,-4.46,.045,'#ffc75f'],[4.46,4.64,.045,'#faf5de'],[-.08,.08,.045,'#faf5de']];
  if(near){
   for(const [lo,hi,h,color] of ranges){
    if(last)face(last(lo,h),last(hi,h),pt(0,hi,h),pt(0,lo,h),color);
    for(let i=0;i<n;i++){
     const t=i*length/n,u=(i+1)*length/n;
     if(lo===-.08&&Math.floor((start+t)/4)%3)continue;
     face(pt(t,lo,h),pt(t,hi,h),pt(u,hi,h),pt(u,lo,h),color);
    }
   }
   for(const w of [-4.92,4.92]){
    const top=start<12280?.84:.12;
    for(let i=0;i<n;i++){
     const t=i*length/n,u=(i+1)*length/n;
     face(pt(t,w,-1.3),pt(t,w,top),pt(u,w,top),pt(u,w,-1.3),'#b2bcc5');
    }
   }
   for(let s=Math.ceil(start/55)*55;s<start+length&&s<12280;s+=55){
    const t=s-start;
    face(pt(t,4.85,0),pt(t+.18,4.85,0),pt(t+.18,4.85,8),pt(t,4.85,8),'#354854');
    face(pt(t,4.85,8),pt(t,2,8),pt(t,2,8.2),pt(t,4.85,8.2),'#354854');
    if(s<1700)face(pt(t,-4,-25),pt(t,4,-25),pt(t,4,0),pt(t,-4,0),'#8d9ba1');
   }
  }
  last=(w,h)=>pt(length,w,h);
 }
}
