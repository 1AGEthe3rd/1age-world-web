// Read-only geographic massing; no invented listings or occupancy.
export function buildingHeight(b){
 const numeric=v=>typeof v==='number'?v:typeof v==='string'&&/^\s*\d+(?:\.\d+)?\s*(?:m)?\s*$/.test(v)?parseFloat(v):NaN;
 const h=numeric(b.height),n=numeric(b.levels);
 if(h>=2&&h<=350)return {meters:h,basis:'mapped height'};
 if(Number.isInteger(n)&&n>=1&&n<=100)return {meters:n*3.2,basis:'estimated from mapped levels'};
 return {meters:b.use==='commercial'?8:b.use==='residential'?6:5,basis:'provisional height'};
}
export function buildPropertyMesh(T,b){
 const ring=b.rings?.[0];if(!ring||ring.length<4||!ring.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return null;
 const s=new T.Shape();ring.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();
 const h=buildingHeight(b),g=new T.ExtrudeGeometry(s,{depth:h.meters,bevelEnabled:false});g.rotateX(-Math.PI/2);
 const palette={residential:'#b38e78',commercial:'#b7c2ce',unknown:'#888e8a'};
 const material=new T.MeshStandardMaterial({color:palette[b.use]||palette.unknown,roughness:.85});
 const m=new T.Mesh(g,material);m.userData={osmId:b.osmId,use:b.use,name:b.use==='commercial'?b.name:null,height:h};return m;
}
