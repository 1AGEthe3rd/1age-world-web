import * as THREE from '../../space/shared/three.module.js';
import {regionalSpawnPlan} from '../../world/regional-wildlife.mjs';
const birdArt={
 'american-crow':{body:0x242831,head:0x21242b,wing:0x343945,belly:0x242831,scale:1,beak:0x222327},
 'american-robin':{body:0x62615e,head:0x484947,wing:0x595b5c,belly:0xc56b38,scale:.62,beak:0xc9ad4b},
 'black-capped-chickadee':{body:0xa9a69f,head:0x27282b,wing:0x747778,belly:0xede7d7,scale:.34,beak:0x282a2a},
 'dark-eyed-junco':{body:0x795c50,head:0x353942,wing:0x6c615c,belly:0xe0dbd2,scale:.40,beak:0xcfa79e}
};
// Illustrative ambient animations, not wildlife tracking or surveyed behavior.
export function createAnimalWildlife(scene,{region='us-or-portland',ground=false,origin={x:0,z:0}}={}){
 const root=new THREE.Group();scene.add(root);const agents=[];
 const geometry=new THREE.SphereGeometry(1,9,6);
 const mats=new Map();
 function part(parent,color,x,y,z,sx,sy,sz){
  if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.9}));
  const mesh=new THREE.Mesh(geometry,mats.get(color));mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
 }
 function bird(species,i){
  const g=new THREE.Group();root.add(g);g.userData.speciesId=species.id;
  const a=birdArt[species.id];g.scale.setScalar(a.scale);
  part(g,a.body,0,0,0,.12,.10,.22);part(g,a.belly,0,-.052,.08,.095,.06,.13);
  part(g,a.head,0,.035,.19,.09,.09,.10);part(g,a.beak,0,.025,.285,.034,.026,.067);
  part(g,a.wing,0,-.005,-.22,.07,.025,.14);
  if(species.id==='black-capped-chickadee')for(const s of [-1,1])part(g,0xf2efe8,s*.072,.023,.204,.022,.039,.05);
  const wings=[-1,1].map(s=>{const pivot=new THREE.Group();pivot.position.x=s*.07;g.add(pivot);part(pivot,a.wing,s*.18,0,-.015,.23,.035,.11);return pivot;});
  agents.push({g,wings,i,kind:'bird'});
 }
 function squirrel(species,i){
  const g=new THREE.Group();root.add(g);g.userData.speciesId=species.id;
  const fox=species.id==='eastern-fox-squirrel',color=fox?0x946b49:0x888781,belly=fox?0xc4884d:0xe2ddd0;
  g.scale.setScalar(fox?1:.82);
  part(g,color,0,.22,0,.105,.12,.19);part(g,belly,0,.17,.04,.08,.07,.14);
  part(g,color,0,.30,.15,.095,.095,.10);
  for(const s of [-1,1]){part(g,color,s*.052,.386,.15,.028,.045,.025);part(g,0x24242a,s*.06,.325,.22,.014,.014,.012);}
  const legs=[];for(const x of [-.065,.065])for(const z of [-.11,.11])legs.push(part(g,color,x,.085,z,.035,.085,.04));
  const tail=part(g,color,0,.30,-.25,.105,.25,.115);tail.rotation.x=-.65;
  agents.push({g,legs,tail,i,kind:'squirrel'});
 }
 const plan=regionalSpawnPlan(region,ground?'tree-lined-courtyard':'urban-street');
 plan.filter(s=>s.model==='bird').forEach(bird);
 plan.filter(s=>s.model==='squirrel').forEach(squirrel);
 return {tick(seconds,camera){
  for(const a of agents){
   if(a.kind==='bird'){
    const t=seconds*.30+a.i*1.57,r=ground?10+a.i:18+a.i*2;
    const x=ground?origin.x:camera?.position.x??origin.x,z=ground?origin.z:camera?.position.z??origin.z;
    a.g.position.set(x+Math.cos(t)*r,(ground?9:24)+a.i*.7+Math.sin(t*2)*.45,z+Math.sin(t)*r);
    a.g.rotation.y=-t;const flap=Math.sin(seconds*12+a.i)*.65;
    a.wings[0].rotation.z=-flap;a.wings[1].rotation.z=flap;
   }else{
    const t=seconds*(a.i===0?.25:.40)+a.i*2,r=a.i===0?2:3;
    a.g.position.set(origin.x+Math.cos(t)*r,0,origin.z+Math.sin(t)*r);a.g.rotation.y=-t;
    a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(seconds*6+i*Math.PI/2)*.24);
    a.tail.rotation.z=Math.sin(seconds*3)*.22;
   }
  }
 },dispose(){root.removeFromParent();geometry.dispose();for(const m of mats.values())m.dispose();}};
}
