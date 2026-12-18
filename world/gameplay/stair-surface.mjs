export const stairSpec=Object.freeze({width:4,lowerZ:2,upperZ:-5,steps:20,rise:.16,run:.35,front:8,back:-10});
export function stairHeight(x,z,s=stairSpec){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>s.width/2-.3||z<s.back+.3||z>s.front-.3)return null;
 if(z>=s.lowerZ)return 0;
 if(z<=s.upperZ)return s.steps*s.rise;
 return Math.min(s.steps,Math.floor((s.lowerZ-z)/s.run)+1)*s.rise;
}
export function createStairScene(T){
 const s=stairSpec,scene=new T.Scene();scene.background=new T.Color('#d7dde3');
 scene.add(new T.HemisphereLight('#fbfdff','#696d78',2.5));
 const sun=new T.DirectionalLight('#fff1da',2);sun.position.set(4,9,6);scene.add(sun);
 const mat=color=>new T.MeshStandardMaterial({color,roughness:.85}),stone=mat('#b6aea1'),wall=mat('#e4e0d8'),edge=mat('#6a6259'),metal=mat('#64747b'),floor=mat('#9da8ad');
 const cube=new T.BoxGeometry(1,1,1);
 function box(x,y,z,w,h,d,m){const mesh=new T.Mesh(cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh);}
 box(0,-.15,5,s.width,.3,6,floor);
 const total=s.steps*s.rise;
 for(let i=0;i<s.steps;i++){const h=(i+1)*s.rise,z=s.lowerZ-(i+.5)*s.run;box(0,h/2,z,s.width,h,s.run,stone);box(0,h+.008,z+s.run/2-.023,s.width,.016,.046,edge);}
 box(0,total-.15,(s.back+s.upperZ)/2,s.width,.3,s.upperZ-s.back,floor);
 for(const x of [-s.width/2-.1,s.width/2+.1]){box(x,3,-1,.2,8,18,wall);for(let i=0;i<=s.steps;i+=4){const z=s.lowerZ-i*s.run,h=i*s.rise;box(x*.89,h+.5,z,.07,1,.07,metal);}}
 for(const x of [-1.86,1.86]){
  const a=new T.Vector3(x,1.05,s.lowerZ),b=new T.Vector3(x,total+1.05,s.upperZ),d=b.clone().sub(a),rail=new T.Mesh(new T.CylinderGeometry(.045,.045,d.length(),10),metal);
  rail.position.copy(a).add(b).multiplyScalar(.5);rail.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());scene.add(rail);
 }
 box(0,total+1.7,s.back-.1,s.width,3.4,.2,wall);
 box(0,1.5,s.front+.1,s.width,3,.2,wall);
 return {scene,spawn:6,stations:[],surfaceHeight:stairHeight,clear:(x,z)=>stairHeight(x,z)!==null,trafficLabel:'Original staircase test · actual step geometry'};
}
