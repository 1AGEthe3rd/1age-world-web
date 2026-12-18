// Map-only park surfaces and signal-node markers. No invented landscaping or phases.
export function buildReviewEnvironment(T,data){
 const parks=new T.Group(),signals=new T.Group();
 const green=new T.MeshStandardMaterial({color:'#54794e',roughness:.95,side:T.DoubleSide});
 const amber=new T.MeshBasicMaterial({color:'#d99c39'}),marker=new T.CylinderGeometry(2.2,2.2,12,10);
 for(const p of data.parks||[]){
  if(!Array.isArray(p.ring)||p.ring.length<4||!p.ring.every(v=>v.length===2&&v.every(Number.isFinite)))continue;
  const shape=new T.Shape();p.ring.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);g.translate(0,.005,0);const m=new T.Mesh(g,green);m.userData={osmId:p.osmId,name:p.name||null,kind:'mapped park surface'};parks.add(m);
 }
 for(const p of data.signals||[]){
  if(!Array.isArray(p.point)||p.point.length!==2||!p.point.every(Number.isFinite))continue;
  const m=new T.Mesh(marker,amber);m.position.set(p.point[0],6,p.point[1]);m.userData={osmId:p.osmId,phaseStatus:'unknown'};signals.add(m);
 }
 return {parks,signals};
}
export function coverageLabel(status){
 if(!status)return '';
 return Object.entries(status).map(([layer,state])=>layer+': '+state).join(' · ');
}
