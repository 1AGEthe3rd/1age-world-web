// Geographic review only. Width assumptions, flat terrain and incomplete ramps are not a driveable network.
export function roadWidth(row){const n=Number(row[2]);return {lanes:Number.isInteger(n)&&n>0&&n<=12?n:1,estimated:!(Number.isInteger(n)&&n>0&&n<=12)};}
export function roadStrip(points,width,offset=0,y=.1){
 const vertices=[],indices=[];
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;
  for(const side of [-1,1])vertices.push(points[i][0]+nx*(offset+side*width/2),y,points[i][1]+nz*(offset+side*width/2));
  if(i){const j=i*2;indices.push(j-2,j,j-1,j-1,j,j+1);}
 }
 return {vertices,indices};
}
export function buildReviewRoads(T,data){
 const group=new T.Group(),asphalt=new T.MeshStandardMaterial({color:'#45494c',side:T.DoubleSide}),shoulder=new T.MeshStandardMaterial({color:'#747976',side:T.DoubleSide}),mark=new T.MeshBasicMaterial({color:'#d9d8c7',side:T.DoubleSide});
 function strip(points,width,offset,y,material){const v=roadStrip(points,width,offset,y),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.vertices,3));g.setIndex(v.indices);g.computeVertexNormals();group.add(new T.Mesh(g,material));}
 for(const row of data.roads){
  if(row[4]||row[5]||Number(row[6]))continue; // elevation unknown: do not invent elevated geometry
  const pts=row[8],{lanes}=roadWidth(row),width=lanes*3.6;
  strip(pts,width+2.2,0,.02,shoulder);strip(pts,width,0,.04,asphalt);
  for(const side of [-1,1])strip(pts,.15,side*(width/2-.12),.06,mark);
  // Dashed markings use segment distance, not fabricated lane topology.
  for(let lane=1;lane<lanes;lane++){
   const offset=(lane-lanes/2)*3.6;
   for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.2)continue;
    const point=t=>[a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l];
    for(let d=0;d<l;d+=12)strip([point(d),point(Math.min(d+3,l))],.12,offset,.07,mark);
   }
  }
 }
 return group;
}
