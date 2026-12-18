// Shared original hinged-door state; not a surveyed entrance.
export function createHingedDoor({width=1.2,depth=.055,hingeX=-.6,hingeZ=0,seconds=.65,angle=Math.PI/2}={}){
 if(![width,depth,hingeX,hingeZ,seconds,angle].every(Number.isFinite)||width<=0||depth<=0||seconds<=0||angle<=0||angle>Math.PI/2)throw Error('Invalid door');
 let progress=0,target=0;
 const rotation=()=>angle*(progress*progress*(3-2*progress));
 function panel(){const a=rotation();return {a,x:hingeX+width*Math.cos(a),z:hingeZ-width*Math.sin(a)};}
 function blocks(x,z,radius=.24){const p=panel(),dx=p.x-hingeX,dz=p.z-hingeZ,t=Math.max(0,Math.min(1,((x-hingeX)*dx+(z-hingeZ)*dz)/(width*width)));return Math.hypot(x-hingeX-t*dx,z-hingeZ-t*dz)<=radius+depth/2;}
 function tick(dt,occupants=[]){const old=progress;progress=Math.max(0,Math.min(1,progress+Math.sign(target-progress)*Math.min(Math.abs(target-progress),Math.max(0,Math.min(.05,dt))/seconds)));if(occupants.some(p=>blocks(p.x,p.z,p.radius??.24)))progress=old;return rotation();}
 return {open(){target=1;},close(){target=0;},toggle(){target=target?0:1;},tick,blocks,panel,get progress(){return progress;},get target(){return target;},get angle(){return rotation();},get state(){return progress===target?(target?'open':'closed'):(target?'opening':'closing');}};
}
export function createDoorLab(T){
 const scene=new T.Scene();scene.background=new T.Color('#35444e');const door=createHingedDoor(),stations=[];
 const mat=color=>new T.MeshStandardMaterial({color,roughness:.7}),wall=mat('#b1ada1'),floor=mat('#7f887d'),leafMat=mat('#315b66'),trim=mat('#252d32'),metal=mat('#c6b180');
 function box(w,h,d,x,y,z,m,parent=scene){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
 box(8,.18,12,0,-.09,0,floor);for(const x of [-4,4])box(.18,3.1,12,x,1.55,0,wall);for(const z of [-6,6])box(8,3.1,.18,0,1.55,z,wall);
 for(const x of [-2.3,2.3])box(3.4,3.1,.18,x,1.55,0,wall);box(1.2,.7,.18,0,2.75,0,wall);for(const x of [-.63,.63])box(.065,2.4,.24,x,1.2,0,trim);
 const pivot=new T.Group();pivot.position.set(-.6,0,0);scene.add(pivot);const leaf=box(1.2,2.4,.055,.6,1.2,0,leafMat,pivot);leaf.userData.doorLab=true;stations.push(leaf);
 for(const z of [-.07,.07])box(.1,.045,.17,1.06,1.05,z,metal,pivot);
 box(1.7,.75,.8,2.5,.375,-3.8,trim);box(1.8,.08,.9,2.5,.79,-3.8,metal);box(1.6,.48,.7,-2.5,.24,-3.6,leafMat);
 scene.add(new T.HemisphereLight('#fff8e9','#79838b',2.2));const light=new T.PointLight('#ffe7b5',65,15);light.position.set(0,2.8,-3.7);scene.add(light);
 function clear(x,z){if(Math.abs(x)>=3.72||Math.abs(z)>=5.72)return false;if(Math.abs(z)<.33&&Math.abs(x)>.34)return false;if(z<-3.1&&z>-4.4&&Math.abs(x)>1.4)return false;return !door.blocks(x,z);}
 return {scene,stations,spawn:3.5,clear,doorLab:true,door,interact(x,z){if(Math.hypot(x,z)>2.3)return false;door.toggle();return true;},tickDoor(dt,position){pivot.rotation.y=door.tick(dt,[{x:position.x,z:position.z}]);}};
}
