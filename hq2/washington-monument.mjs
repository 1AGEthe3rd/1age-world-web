// Public exterior: original geometry based on NPS published height and width.
// Local position is provisional in the schematic Mall, not a surveyed coordinate.
export const monument=Object.freeze({tile:'-13_-8',x:-4044,z:-2455,height:169.29,baseWidth:16.8,shaftHeight:152.4,topWidth:10.5,arrival:Object.freeze([-3944,-2455]),lookAt:Object.freeze([-4044,-2455])});
export function monumentBlocks(x,z){
 const a=monument,half=a.baseWidth/2+.3;
 return Math.abs(x-a.x)<=half&&Math.abs(z-a.z)<=half;
}
export function createWashingtonMonument(T){
 const a=monument,g=new T.Group();g.name='Washington Monument · public exterior';g.position.set(a.x,0,a.z);
 const marble=new T.MeshLambertMaterial({color:'#dedbd0',side:T.DoubleSide});
 const upper=new T.MeshLambertMaterial({color:'#e9e6df',side:T.DoubleSide});
 const apex=new T.MeshLambertMaterial({color:'#c5c6bf',side:T.DoubleSide});
 // Four straight tapering sides and a pyramidion; subtle marble tone change.
 const widthAt=y=>a.baseWidth+(a.topWidth-a.baseWidth)*y/a.shaftHeight;
 function ring(w,y){return [[-w/2,y,-w/2],[w/2,y,-w/2],[w/2,y,w/2],[-w/2,y,w/2]];}
 function section(y0,y1,w0,w1,material){
  const lower=ring(w0,y0),higher=ring(w1,y1),v=[];
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   v.push(...lower[i],...higher[i],...lower[j]);
   if(w1>0)v.push(...lower[j],...higher[i],...higher[j]);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();
  g.add(new T.Mesh(geo,material));
 }
 section(0,46,widthAt(0),widthAt(46),marble);
 section(46,a.shaftHeight,widthAt(46),a.topWidth,upper);
 section(a.shaftHeight,a.height,a.topWidth,0,apex);
 const apron=new T.Mesh(new T.BoxGeometry(32,.08,32),new T.MeshLambertMaterial({color:'#b6b4a8'}));
 apron.position.y=.04;g.add(apron);
 return g;
}
