// Early independent exterior, NPS dimensions, schematic location.
export const lincoln=Object.freeze({tile:'-17_-8',x:-5340,z:-2439,width:61.52,depth:40.23,height:30.18,arrival:Object.freeze([-5270,-2439]),lookAt:Object.freeze([-5340,-2439])});
export function lincolnBlocks(x,z){return Math.abs(x-lincoln.x)<=lincoln.depth/2+.3&&Math.abs(z-lincoln.z)<=lincoln.width/2+.3;}
export function createLincolnMemorial(T){
 const g=new T.Group();g.name='Lincoln Memorial · public exterior';g.position.set(lincoln.x,0,lincoln.z);
 const stone=new T.MeshLambertMaterial({color:'#e5e0d4'}),base=new T.MeshLambertMaterial({color:'#bab8ae'}),trim=new T.MeshLambertMaterial({color:'#d3cfc3'}),shadow=new T.MeshLambertMaterial({color:'#655f56'});
 function box(w,h,d,x,y,z,mat=stone){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);g.add(mesh);return mesh;}
 box(lincoln.depth,.81,lincoln.width,0,.405,0,base);
 box(39,.81,60,0,1.215,0,trim);box(38,.82,59,0,2.03,0,stone);
 // 12 columns along each long side, plus 6 additional on each short side.
 const positions=[];
 for(const x of [-17,17])for(let i=0;i<12;i++)positions.push([x,-27.5+i*5]);
 for(const z of [-27.5,27.5])for(let i=1;i<=6;i++)positions.push([-17+i*34/7,z]);
 const shaft=new T.CylinderGeometry(.93,1.13,12.3,20);
 for(const [x,z] of [...positions,[12,-6],[12,6]]){
  box(2.6,.42,2.6,x,2.65,z,trim);
  const col=new T.Mesh(shaft.clone(),stone);col.position.set(x,9,z);g.add(col);
  box(2.6,.65,2.6,x,15.47,z,trim);
 }
 // Solid chamber placeholder; no entry or statue until interior build.
 box(25,14.5,45,-1.5,9.69,0);
 box(.14,8.8,10.5,11.08,7.1,0,shadow);
 box(36.2,2.1,57.4,0,16.85,0,trim);
 box(37.4,2.4,58.5,0,19.1,0);
 box(37.9,.7,59,0,20.65,0,trim);
 box(34.6,7.7,55.2,0,24.85,0);
 box(35.5,1.15,56,0,29.605,0,trim);
 shaft.dispose();
 return g;
}
