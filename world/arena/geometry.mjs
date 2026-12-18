import * as T from '../../space/shared/three.module.js';
import {court,seats} from './layout.mjs';
function kit(scene){
 const mats=new Map();
 function mat(color,basic=false){const k=color+'|'+basic;if(!mats.has(k))mats.set(k,basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.76}));return mats.get(k);}
 function box(x,y,z,w,h,d,color,basic=false){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color,basic));o.position.set(x,y,z);scene.add(o);return o;}
 function line(points,color='#f7f1dc'){const geo=new T.BufferGeometry().setFromPoints(points.map(([x,z])=>new T.Vector3(x,.044,z)));scene.add(new T.Line(geo,new T.LineBasicMaterial({color})));}
 function ring(x,z,r,start=0,end=Math.PI*2){const p=[];for(let i=0;i<=80;i++){const a=start+(end-start)*i/80;p.push([x+r*Math.cos(a),z+r*Math.sin(a)]);}line(p);}
 return {box,mat,line,ring};
}
export function buildExterior(scene,c){
 scene.background=new T.Color('#91a9b9');scene.fog=new T.Fog('#91a9b9',55,170);
 const {box,mat}=kit(scene);
 box(0,-.08,0,150,.15,140,'#777d7e');
 const shell=new T.Mesh(new T.CylinderGeometry(32,33,22,64),mat('#79838a'));shell.scale.x=1.18;shell.scale.z=1.07;shell.position.y=11;scene.add(shell);
 const roof=new T.Mesh(new T.SphereGeometry(34,48,20,0,Math.PI*2,0,Math.PI/2),mat('#464f58'));roof.scale.set(1.14,.18,1.04);roof.position.y=22;scene.add(roof);
 for(let i=0;i<44;i++){const a=i*Math.PI*2/44;const post=box(Math.sin(a)*38.5,11,Math.cos(a)*35.4,.65,22,.65,'#b9c1c2');post.rotation.y=a;}
 box(0,4,35,20,8,3,'#293c45');
 for(let i=-4;i<=4;i++)box(i*2,2,36.58,1.65,4,.12,'#526e79');
 box(0,8.35,37,21,.5,3,c.accent);
 for(let i=-3;i<=3;i++)box(i*6,0.02,43,1.2,.04,9,'#a5a8a5');
 for(const x of [-27,27])for(const z of [43,52]){box(x,2,z,.18,4,.18,'#4d5559');box(x,4.1,z,.5,.2,.5,'#e8f5e8',true);}
}
export function buildBowl(scene,c){
 scene.background=new T.Color('#080c13');
 const {box,mat,line,ring}=kit(scene);
 box(0,-.12,0,84,.24,72,'#353c43');box(0,.005,0,31,.055,18,c.court);
 // Thin original parquet bands and standard-sized court lines, no team artwork.
 for(let x=-14;x<14;x+=.7)box(x,.035,0,.026,.005,15.2,'#b98d5e');
 const {halfX:x,halfZ:z}=court;
 line([[-x,-z],[x,-z],[x,z],[-x,z],[-x,-z]]);line([[0,-z],[0,z]]);ring(0,0,1.83);
 for(const sign of [-1,1]){
  const base=sign*x,free=sign*(x-5.79),basket=sign*(x-1.575);
  box((base+free)/2,.039,0,Math.abs(base-free),.008,4.88,c.accent);
  line([[base,-2.44],[free,-2.44],[free,2.44],[base,2.44]]);ring(free,0,1.83);
  const arc=[];for(let i=0;i<=64;i++){const a=-Math.PI/2+i*Math.PI/64;arc.push([basket-sign*7.24*Math.cos(a),7.24*Math.sin(a)]);}line(arc);
  box(sign*14.95,1.55,0,.3,3.1,.35,'#37424b');box(sign*13.15,3.6,0,.1,1.05,1.83,'#d9e6ea');
  const hoop=new T.Mesh(new T.TorusGeometry(.23,.026,8,24),mat('#dc763d'));hoop.rotation.x=Math.PI/2;hoop.position.set(sign*12.75,3.05,0);scene.add(hoop);
 }
 // Two seating tiers with radial visual aisles; lower apron only is walkable.
 const seatPositions=[];
 for(const tier of [0,1])for(let row=0;row<8;row++){
  const rx=25+tier*8+row*.82,rz=21+tier*7+row*.75,y=1.1+tier*6.1+row*.64;
  const stepCount=96+tier*24;
  for(let i=0;i<stepCount;i++){
   const a=i*Math.PI*2/stepCount;if(i%12===0||i%12===1)continue;
   const px=rx*Math.sin(a),pz=rz*Math.cos(a);seatPositions.push({x:px,y:y+.30,z:pz,a,base:y});
  }
  // continuous annular platforms using a compact mesh rather than individual cubes.
  const verts=[],indices=[];for(let i=0;i<=128;i++){const a=i*Math.PI*2/128;for(const r of [0,.83])verts.push((rx+r)*Math.sin(a),y-.04,(rz+r)*Math.cos(a));if(i<128){const j=2*i;indices.push(j,j+2,j+1,j+1,j+2,j+3);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();const m=mat('#444b53').clone();m.side=T.DoubleSide;scene.add(new T.Mesh(g,m));
 }
 const chair=new T.InstancedMesh(new T.BoxGeometry(.52,.64,.56),mat(c.seat),seatPositions.length),dummy=new T.Object3D();
 seatPositions.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.a;dummy.updateMatrix();chair.setMatrixAt(i,dummy.matrix);});scene.add(chair);
 for(const s of seats){box(s.x,.23,s.z,.62,.46,.68,c.seat);box(s.x,.52,s.z+Math.sign(s.z)*.3,.62,.6,.10,c.seat);}
 // Center-hung four-sided board. Physical screen surfaces are original static displays,
 // not a video texture or an unauthorized stream.
 box(0,12,0,8.4,4.8,8.4,'#20262e');box(0,9.45,0,8.7,.30,8.7,c.accent,true);box(0,14.55,0,8.8,.25,8.8,c.accent,true);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#07121b';ctx.fillRect(0,0,1024,512);ctx.fillStyle='#e6e9e9';ctx.textAlign='center';ctx.font='bold 62px sans-serif';ctx.fillText('1AGE WORLD',512,170);ctx.font='40px sans-serif';ctx.fillText('SPORTS MEDIA',512,250);ctx.font='29px sans-serif';ctx.fillText('Open Watch to choose official footage',512,335);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const screen=new T.MeshBasicMaterial({map:texture});
 for(let i=0;i<4;i++){const a=i*Math.PI/2;const m=new T.Mesh(new T.PlaneGeometry(7.7,4.1),screen);m.position.set(Math.sin(a)*4.22,12,Math.cos(a)*4.22);m.rotation.y=a;scene.add(m);}
 for(const x of [-3.4,3.4])for(const z of [-3.4,3.4])box(x,19,z,.12,9,.12,'#777b80');
 box(0,23.8,0,90,.3,80,'#222a35');for(let i=-4;i<=4;i++){box(i*9,22,0,.36,.6,75,'#404b57');box(i*9,21.2,0,3,.18,1.1,'#f0f5ed',true);}
 // Entrance portal and court-facing walkway.
 box(-3,2.6,18.3,.4,5.2,.7,'#69737a');box(3,2.6,18.3,.4,5.2,.7,'#69737a');box(0,5.1,18.3,6.3,.35,.7,c.accent);
}
