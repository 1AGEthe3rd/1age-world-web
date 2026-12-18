// Actual production identities and published dimensions. Original provisional meshes, not licensed CAD.
const inches=v=>v*.0254;
const entry=(make,model,trim,body,dims,shape,source)=>Object.freeze({id:('2025-'+make+'-'+model+'-'+trim).toLowerCase().replace(/[^a-z0-9]+/g,'-'),year:2025,make,model,trim,label:'2025 '+make+' '+model+' '+trim,body,length:inches(dims[0]),width:inches(dims[1]),height:inches(dims[2]),wheelbase:inches(dims[3]),source,shape:Object.freeze(shape),assetStatus:'provisional-procedural',inventoryStatus:'not-linked'});
export const vehicleModels=Object.freeze([
 entry('Toyota','Camry','LE','sedan',[193.5,72.4,56.9,111.2],{hood:.88,back:-1.22,front:.91,radius:.337,roofRear:.48,roofFront:.52},'https://www.toyota.com/content/dam/toyota/brochures/pdf/2025/my25-camry-ebrochure.pdf?pubDate=20250701#page=19'),
 entry('Honda','CR-V','LX 2WD','suv',[184.8,73.5,66.2,106.3],{hood:1.06,back:-2.13,front:.86,radius:.369,roofRear:.23,roofFront:.43},'https://www.hondainfocenter.com/2025/CR-V/Feature-Guide/Specifications/'),
 entry('Honda','Ridgeline','Sport','pickup',[210.2,78.6,70.8,125.2],{hood:1.13,back:-.72,front:1.12,radius:.376,roofRear:.24,roofFront:.37},'https://hondanews.com/en-US/honda-automobiles/releases/2025-honda-ridgeline-specifications-features'),
 entry('Honda','Civic Hatchback','Sport','hatchback',[179,70.9,55.7,107.7],{hood:.84,back:-1.97,front:.76,radius:.323,roofRear:.77,roofFront:.43},'https://hondanews.com/en-US/releases/release-008e554add341b8444085beaa2041012-2025-honda-civic-hatchback-specifications-features')
]);
export function trafficModel(i){return vehicleModels[Math.abs(Math.trunc(i))%vehicleModels.length];}
export function createVehicleFactory(T){
 const cube=new T.BoxGeometry(1,1,1),wheelGeo=new T.CylinderGeometry(1,1,1,16);
 const material=(color,roughness=.4,metalness=.25)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
 const glass=material('#344854',.25,.12),rubber=material('#242529',.94,0),alloy=material('#a5a9ab',.35,.75),black=material('#22262a',.7,.05),head=material('#f9ebd5'),tail=material('#a92b25');
 const paints=['#b8b8bd','#526f90','#eeeae4','#333940','#8b3031','#576f65'].map(c=>material(c));
 const cache=new Map();
 function part(g,geo,mat,x,y,z,w,h,d){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;}
 function loft(sections){
  const pos=[],idx=[],n=8;
  for(const [z,w,bottom,top] of sections){
   const h=top-bottom,v=Math.min(w*.15,h*.27);
   for(const [x,y] of [[-w/2+v,bottom],[w/2-v,bottom],[w/2,bottom+v],[w/2,top-v],[w/2-v,top],[-w/2+v,top],[-w/2,top-v],[-w/2,bottom+v]])pos.push(x,y,z);
  }
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=b+n,d=a+n;idx.push(a,b,d,b,c,d);}
  for(let j=1;j<n-1;j++){idx.push(0,j+1,j);const a=(sections.length-1)*n;idx.push(a,a+j,a+j+1);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
 }
 function prototype(m,i){
  const key=m.id+':'+i;if(cache.has(key))return cache.get(key);
  const g=new T.Group(),paint=paints[i],{length:l,width:w,height:h,wheelbase:wb}=m,{hood,back,front,radius:wr,roofRear,roofFront}=m.shape;
  const rear=-l/2,end=l/2,base=wr*.75;
  part(g,loft([[rear,w*.79,base+.08,hood*.83],[rear+.23,w*.96,base,hood*.97],[-wb/2,w,base,hood],[wb/2,w,base,hood],[end-.26,w*.95,base,hood*.92],[end,w*.76,base+.08,hood*.68]]),paint,0,0,0,1,1,1);
  part(g,loft([[back,w*.88,hood-.03,hood+.06],[back+roofRear,w*.79,hood,h-.04],[front-roofFront,w*.78,hood,h],[front,w*.88,hood-.03,hood+.04]]),glass,0,0,0,1,1,1);
  part(g,cube,paint,0,h-.045,(back+roofRear+front-roofFront)/2,w*.69,.075,front-back-roofRear-roofFront);
  for(const side of [-1,1]){
   for(const z of [-wb/2,wb/2]){
    const tire=part(g,wheelGeo,rubber,side*(w/2-.15),wr,z,wr,.23,wr);tire.rotation.z=Math.PI/2;
    const rim=part(g,wheelGeo,alloy,side*(w/2-.028),wr,z,wr*.65,.025,wr*.65);rim.rotation.z=Math.PI/2;
   }
   part(g,cube,head,side*w*.32,hood*.72,end-.015,w*.24,.13,.035);
   part(g,cube,tail,side*w*.32,hood*.74,rear+.015,w*.24,.14,.035);
   part(g,cube,paint,side*(w/2+.055),hood+.1,front-.12,.15,.10,.23);
   part(g,cube,black,side*w*.403,hood+.13,(back+front)/2,.045,.22,.09);
  }
  part(g,cube,black,0,hood*.47,end-.005,w*.48,.15,.04);
  if(m.body==='pickup'){part(g,cube,black,0,hood+.006,(rear+.25+back-.2)/2,w*.65,.025,back-rear-.45);}
  g.name=m.label;cache.set(key,g);return g;
 }
 return (m,i=0)=>{const g=prototype(m,Math.abs(i)%paints.length).clone(true);g.userData={vehicleModelId:m.id,make:m.make,model:m.model,year:m.year,trim:m.trim,assetStatus:m.assetStatus,inventoryStatus:'not-linked'};return g;};
}
