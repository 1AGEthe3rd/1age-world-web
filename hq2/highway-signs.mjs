import {createTrafficReader,boardLines} from '../world/gameplay/live-traffic.mjs';
// Exit identifiers from published directional interchange references. Preview placements only.
export const highwayExits=Object.freeze([
 {number:'2A',lines:['National Harbor'],direction:'outer-loop'},
 {number:'2B',lines:['I-295 NORTH','Washington'],direction:'outer-loop'}
]);
export function createHighwaySigns(T,scene,{trafficUrl=null,canvasFactory=()=>document.createElement('canvas')}={}){
 const group=new T.Group();group.name='Highway signs · provisional placements';scene.add(group);
 const steel=new T.MeshLambertMaterial({color:'#899596'});
 function box(x,y,z,w,h,d){const o=new T.Mesh(new T.BoxGeometry(w,h,d),steel);o.position.set(x,y,z);group.add(o);}
 function panel(x,y,z,w,h,background,ink,lines){
  const c=canvasFactory();c.width=1024;c.height=384;const ctx=c.getContext('2d');
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);group.add(m);
  let last='';
  const paint=next=>{const key=next.join('\n');if(key===last)return;last=key;ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 64px monospace';next.forEach((line,i)=>ctx.fillText(line,512,(i+.5)*384/next.length,970));tex.needsUpdate=true;};
  paint(lines);return paint;
 }
 // Roadway gantries away from the independent pedestrian path. No exact sign locations asserted.
 for(const z of [-690,-815]){box(3.2,3.5,z,.3,7,.3);box(27.1,3.5,z,.3,7,.3);box(15.2,6.8,z,24,.32,.35);}
 for(let i=0;i<highwayExits.length;i++){const e=highwayExits[i];panel(9+i*12,6,-815,10,2.5,'#16664c','#fff',['EXIT '+e.number,...e.lines]);}
 const update=panel(15,6,-690,18,2.5,'#171a18','#ffb33c',boardLines([]));
 const reader=createTrafficReader({url:trafficUrl,onChange:update});
 return {group,tick:()=>reader.tick(),dispose:()=>reader.dispose()};
}
