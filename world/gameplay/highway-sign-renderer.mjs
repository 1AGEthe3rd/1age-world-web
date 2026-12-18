// Region-independent panel and support renderer extracted from HQ2's highway-sign approach.
// Geometry is supplied by the caller; no route, legend, sign location or live feed is hard-coded.
export function createSignRenderer(T,scene,{canvasFactory=()=>document.createElement('canvas')}={}){
 const group=new T.Group();group.name='Highway sign review';scene.add(group);
 const steel=new T.MeshLambertMaterial({color:'#899596'});
 function box(x,y,z,w,h,d){const m=new T.Mesh(new T.BoxGeometry(w,h,d),steel);m.position.set(x,y,z);group.add(m);return m;}
 function gantry({x=0,z=0,span=18,height=6.5}={}){
  if(![x,z,span,height].every(Number.isFinite)||span<=0||height<=0)throw Error('Invalid gantry');
  for(const side of [-1,1])box(x+side*span/2,height/2,z,.3,height,.3);
  box(x,height,z,span,.32,.35);
 }
 function panel({x=0,y=6,z=0,width=9,height=2.5,rotation=0,kind='guide',lines=[]}={}){
  if(![x,y,z,width,height,rotation].every(Number.isFinite)||width<=0||height<=0||!['guide','message'].includes(kind))throw Error('Invalid panel');
  const c=canvasFactory();c.width=1024;c.height=384;const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,side:T.FrontSide}));mesh.position.set(x,y,z);mesh.rotation.y=rotation;group.add(mesh);
  let last=null;
  function paint(next){
   if(!Array.isArray(next)||!next.length||next.length>6||next.some(s=>typeof s!=='string'||s.length>100))throw Error('Invalid sign text');
   const key=JSON.stringify(next);if(key===last)return;last=key;
   ctx.fillStyle=kind==='guide'?'#16664c':'#171a18';ctx.fillRect(0,0,c.width,c.height);
   if(kind==='guide'){ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.strokeRect(12,12,1000,360);}
   ctx.fillStyle=kind==='guide'?'#fff':'#ffb33c';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.min(64,300/next.length)+'px '+(kind==='guide'?'sans-serif':'monospace');
   next.forEach((s,i)=>ctx.fillText(s,512,(i+.5)*384/next.length,970));texture.needsUpdate=true;
  }
  paint(lines);return {mesh,paint};
 }
 function dispose(){group.traverse(o=>{o.geometry?.dispose();if(o.material&&o.material!==steel){o.material.map?.dispose();o.material.dispose();}});steel.dispose();group.removeFromParent();}
 return {group,gantry,panel,dispose};
}
