// Original 1AGE demonstration geometry; not a real address or surveyed home.
export const spawn=Object.freeze({x:0,z:8,yaw:0});
export const bounds=Object.freeze({minX:-10,maxX:10,minZ:-9,maxZ:10});
export const obstacles=Object.freeze([
 // Exterior, front entrance and bedroom door openings remain unobstructed.
 {x:-6,z:-1,w:.25,d:10,h:3.1,material:'wall'},
 {x:6,z:-1,w:.25,d:10,h:3.1,material:'wall'},
 {x:0,z:-6,w:12,d:.25,h:3.1,material:'wall'},
 {x:-3.6,z:4,w:4.8,d:.25,h:3.1,material:'wall'},
 {x:3.6,z:4,w:4.8,d:.25,h:3.1,material:'wall'},
 {x:-3.5,z:-2,w:5,d:.18,h:3.1,material:'wall'},
 {x:3.5,z:-2,w:5,d:.18,h:3.1,material:'wall'},
 {x:-4.6,z:1,w:1.25,d:2.8,h:.82,material:'sofa'},
 {x:-2.8,z:1,w:.95,d:1.5,h:.42,material:'wood'},
 {x:4.8,z:.1,w:1.35,d:3.6,h:.92,material:'counter'},
 {x:3.1,z:2.2,w:1.7,d:1.1,h:.76,material:'wood'},
 {x:-3.8,z:-4.25,w:2.1,d:2.9,h:.56,material:'bed'},
 {x:4.6,z:-4.3,w:1.45,d:2.5,h:2.05,material:'wood'},
 {x:-7.8,z:5.7,w:1.4,d:1.4,h:.6,material:'planter'},
 {x:7.8,z:5.7,w:1.4,d:1.4,h:.6,material:'planter'}
].map(Object.freeze));
export function walkable(x,z,radius=.28){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<0)return false;
 if(x-radius<bounds.minX||x+radius>bounds.maxX||z-radius<bounds.minZ||z+radius>bounds.maxZ)return false;
 return !obstacles.some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(z-o.z)<o.d/2+radius);
}
export function walkStep(position,dx,dz){
 if(!walkable(position.x,position.z)||!Number.isFinite(dx)||!Number.isFinite(dz))return {...position};
 const distance=Math.hypot(dx,dz),scale=distance>.3?.3/distance:1;
 const x=position.x+dx*scale,z=position.z+dz*scale;
 const nextX=walkable(x,position.z)?x:position.x;
 return {x:nextX,z:walkable(nextX,z)?z:position.z};
}
export function zoneAt(x,z){
 return Math.abs(x)<6&&z>-6&&z<4?(z<-2?'Bedroom':'Living space'):'Courtyard';
}
