import {distance} from './core.mjs';
export function onDeck(p,path,radius){
 return path.some((v,i)=>i&&distance(p,path[i-1],v)<=4.9-radius);
}
// A schematic profile only. Neither structural measurements nor navigation data.
export const deckHeight=x=>14+7*Math.cos(x/550);
export function drawDeck({a,b,patch,face,vertex}){
 if(a[0]>b[0])[a,b]=[b,a];
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 if(!len)return;
 function at(s,w){
  const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
  return [a[0]+s*dx-w*dz,a[1]+s*dz+w*dx];
 }
 function wall(i,j,w,lo,hi,color){
  face(vertex(at(i,w),lo),vertex(at(j,w),lo),vertex(at(j,w),hi),vertex(at(i,w),hi),color);
 }
 for(let i=0;i<len;i+=4){
  const j=Math.min(i+4,len);
  const band=(u,v,lift,color)=>patch(at(i,u),at(i,v),at(j,v),at(j,u),lift,color);
  band(-5,5,.12,'#424f59');
  for(const side of [-1,1]){
   band(4.4*side,4.54*side,.17,side<0?'#ffc763':'#f2eece');
   if(Math.floor((a[0]+i)/4)%3===0)band(1.67*side,1.8*side,.17,'#f6f3e8');
   wall(i,j,side*4.9,-1.4,1.06,'#a5b0b8');
   band(side*4.9,side*5.14,1.06,'#e5e6dc');
  }
 }
 for(let x=Math.ceil(a[0]/55)*55;x<b[0];x+=55){
  const i=len*(x-a[0])/(b[0]-a[0]);
  wall(i,i+.24,4.8,1,8,'#344957');
  face(vertex(at(i,4.8),8),vertex(at(i,2),8),vertex(at(i,2),8.2),vertex(at(i,4.8),8.2),'#344957');
  patch(at(i-.2,2),at(i+.2,2),at(i+.2,3.2),at(i-.2,3.2),7.98,'#fff2bd');
  wall(i-1,i+1,0,-25,0,'#81909a');
 }
}
