// Original 1AGE sedan: procedural geometry, no external car assets or manufacturer's design.
import * as T from '../../space/shared/three.module.js';
export const sedanDimensions=Object.freeze({length:4.08,width:1.82,height:1.47,wheelbase:2.6,track:1.7,wheelRadius:.34});
export const sedanCamera=Object.freeze({cockpitY:1.25,cockpitZ:.05,cockpitX:.43,bonnetY:1.09,bonnetZ:-1.94});
const stations=[
 [-2.04,.65,.43,.72],[-1.93,.83,.36,.84],[-1.65,.90,.30,.92],[-1.30,.91,.29,.96],[-.92,.90,.28,.99],[-.52,.90,.27,.99],[0,.91,.27,.98],[.65,.91,.27,.98],[1.30,.90,.29,.98],[1.66,.87,.33,.94],[1.93,.78,.40,.86],[2.04,.65,.45,.76]
];
function profile(z){
 let i=0;while(i<stations.length-2&&z>stations[i+1][0])i++;
 const a=stations[i],b=stations[i+1],t=(z-a[0])/(b[0]-a[0]);
 return a.slice(1).map((v,k)=>v+(b[k+1]-v)*t);
}
export function lowerSide(z){
 const distance=Math.min(Math.abs(z-1.3),Math.abs(z+1.3));
 const [,bottom]=profile(z);
 return distance<.395?Math.max(bottom,.34+Math.sqrt(.395**2-distance**2)):bottom;
}
function surface(rows,material,parent){
 const positions=[],indices=[],n=rows[0].length;
 for(const row of rows)for(const p of row)positions.push(...p);
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;indices.push(a,b,a+1,b,b+1,a+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.Mesh(g,material);parent.add(m);return m;
}
export function createSedanVisual(parent,{color='#376d72',driverSide=-1}={}){
 const root=new T.Group(),body=new T.Group();parent.add(root);root.add(body);
 const mat=(c,roughness=.55,metalness=0)=>new T.MeshStandardMaterial({color:c,roughness,metalness,side:T.DoubleSide});
 const paint=mat(color,.29,.35),trim=mat('#18272d',.64),rubber=mat('#202427',.92),alloy=mat('#a4b4b9',.32,.65),glass=mat('#4a6877',.24,.24),interior=mat('#39484e',.85),leather=mat('#596970',.8),accent=mat('#b4c6c4',.42,.4);
 const boxGeo=new T.BoxGeometry(1,1,1);
 function box(host,x,y,z,w,h,d,m){const o=new T.Mesh(boxGeo,m);o.scale.set(w,h,d);o.position.set(x,y,z);host.add(o);return o;}
 function poly(host,points,m){return surface([points.slice(0,2),points.slice(2,4)],m,host);}
 function bar(host,a,b,width,m){const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);const o=box(host,0,0,0,width,v.length(),width,m);o.position.copy(av.add(bv).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
 // Continuous body loft with open wheel arches. Each longitudinal section has bevelled shoulders.
 const rows=[];
 for(let i=0;i<=102;i++){const z=-2.04+i*4.08/102,[w,,top]=profile(z),low=lowerSide(z);rows.push([[-w*.88,low,z],[-w,Math.min(top-.06,low+.10),z],[-w,top-.13,z],[-w*.91,top-.03,z],[-w*.68,top,z],[0,top+.025,z],[w*.68,top,z],[w*.91,top-.03,z],[w,top-.13,z],[w,Math.min(top-.06,low+.10),z],[w*.88,low,z]]);}
 surface(rows,paint,body);
 for(const z of [-2.04,2.04]){const [w,low,top]=profile(z);poly(body,[[-w*.88,low,z],[w*.88,low,z],[-w*.68,top,z],[w*.68,top,z]],paint);box(body,0,low+.045,z,1.22,.09,.04,trim);}
 box(body,0,.32,0,1.25,.10,2.1,trim);
 // Roof, sloping front and rear glazing, beltline and four doors.
 const roofFront=-.49,roofRear=.82,baseFront=-1.08,baseRear=1.40,baseY=1.00,roofY=1.47;
 const roofRows=[[[ -.66,1.41,roofFront],[0,1.46,roofFront],[.66,1.41,roofFront]], [[-.70,1.44,.14],[0,roofY,.14],[.70,1.44,.14]], [[-.63,1.40,roofRear],[0,1.44,roofRear],[.63,1.40,roofRear]]];
 surface(roofRows,paint,body);
 const windows=[];
 windows.push(poly(body,[[-.78,baseY,baseFront],[.78,baseY,baseFront],[-.64,1.41,roofFront],[.64,1.41,roofFront]],glass));
 windows.push(poly(body,[[-.75,baseY,baseRear],[.75,baseY,baseRear],[-.62,1.40,roofRear],[.62,1.40,roofRear]],glass));
 for(const side of [-1,1]){
  const x=side;
  for(const [a,b,c,d] of [[baseFront,.04,roofFront,.04],[.10,baseRear,.10,roofRear]])windows.push(poly(body,[[x*.79,1.015,a],[x*.79,1.015,b],[x*.65,1.405,c],[x*.65,1.405,d]],glass));
  for(const [z0,z1] of [[baseFront,roofFront],[.07,.07],[baseRear,roofRear]])bar(body,[x*.80,1.00,z0],[x*.66,1.42,z1],.065,paint);
  bar(body,[x*.80,1.005,baseFront],[x*.80,1.005,baseRear],.035,trim);
  for(const z of [-.51,.72])box(body,x*.904,.88,z,.025,.04,.15,accent);
  for(const z of [.08,.99])bar(body,[x*.911,.48,z],[x*.911,.88,z],.009,trim);
  box(body,x*.88,.44,.05,.045,.075,1.76,trim);
  const mirror=box(body,x*.90,1.12,-.83,.16,.105,.21,paint);
  box(body,x*.90,1.12,-.72,.13,.07,.012,accent);
 }
 const lamps={front:[],rear:[],brake:[],reverse:[]};
 for(const side of [-1,1]){
  const head=mat('#e7f3f6',.25,.1),tail=mat('#6e222c',.28),brake=mat('#ab2a34',.25),rev=mat('#ccd9da',.22);
  lamps.front.push(head);lamps.rear.push(tail);lamps.brake.push(brake);lamps.reverse.push(rev);
  box(body,side*.54,.735,-2.045,.40,.095,.035,head);
  box(body,side*.54,.748,2.045,.38,.095,.035,tail);
  box(body,side*.54,.675,2.047,.30,.041,.038,brake);
  box(body,side*.27,.625,2.047,.10,.045,.038,rev);
 }
 box(body,0,.59,-2.046,.70,.13,.035,trim);for(let y=.55;y<.65;y+=.04)box(body,0,y,-2.068,.67,.009,.01,accent);
 box(body,0,.57,2.045,.32,.12,.018,accent);
 // Tire, brake disc, machined alloy and five original spokes. Front steer, all roll.
 const wheels=[];
 for(const z of [-1.3,1.3])for(const side of [-1,1]){
  const pivot=new T.Group(),spin=new T.Group();root.add(pivot);pivot.add(spin);pivot.position.set(side*.79,.34,z);
  const cylinder=(r,d,m,x=0)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,d,28),m);o.rotation.z=Math.PI/2;o.position.x=x;spin.add(o);return o;};
  cylinder(.34,.235,rubber);cylinder(.235,.242,alloy);cylinder(.193,.249,trim);cylinder(.14,.253,alloy);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const spoke=box(spin,side*.133,Math.cos(a)*.13,Math.sin(a)*.13,.026,.16,.042,alloy);spoke.rotation.x=a;}
  cylinder(.065,.27,alloy);
  wheels.push({pivot,spin,side,front:z<0});
 }
 const cabin=new T.Group();body.add(cabin);
 // Seats and dashboard are kept visible from the exterior only through opaque glass silhouettes.
 box(cabin,0,.77,.09,1.32,.08,2.0,trim);
 box(cabin,0,1.055,-.87,1.49,.15,.35,interior);
 box(cabin,driverSide*.43,1.13,-.73,.40,.11,.09,trim);
 const instrument=mat('#4bdec2',.65);instrument.emissive.set('#12483e');
 box(cabin,driverSide*.43,1.135,-.68,.32,.042,.014,instrument);
 box(cabin,0,1.08,-.68,.24,.13,.03,trim);box(cabin,0,1.085,-.658,.19,.075,.012,instrument);
 for(const side of [-1,1]){
  box(cabin,side*.43,.86,.32,.48,.14,.48,leather);box(cabin,side*.43,1.09,.54,.48,.48,.13,leather);box(cabin,side*.43,1.37,.57,.25,.16,.11,leather);
  box(cabin,side*.76,1.02,.15,.07,.12,1.20,interior);
 }
 box(cabin,0,.83,.03,.20,.17,.65,interior);
 const steering=new T.Group();steering.position.set(driverSide*.43,1.08,-.50);steering.rotation.x=-.25;cabin.add(steering);
 const ring=new T.Mesh(new T.TorusGeometry(.155,.020,8,32),trim);steering.add(ring);
 const spokes=new T.Group();steering.add(spokes);box(spokes,0,0,0,.27,.025,.022,accent);box(spokes,0,-.06,0,.025,.12,.023,accent);box(spokes,0,0,.015,.075,.065,.04,trim);
 const beam=new T.SpotLight(0xffefda,0,28,.53,.65,1);beam.position.set(0,.78,-1.94);beam.target.position.set(0,0,-15);body.add(beam,beam.target);
 function cockpit(on){windows.forEach(w=>w.visible=!on);cabin.visible=on;}
 cockpit(false);
 function pose(p,{lights=false,braking=false,reverse=false,wet=false}={}){
  root.position.set(p.x,p.y||0,p.z);root.rotation.y=p.heading;body.rotation.set(p.pitch||0,0,p.roll||0,'XYZ');
  for(let i=0;i<wheels.length;i++){const w=wheels[i];w.pivot.position.y=.34+(w.front?1:-1)*Math.tan(p.pitch||0)*1.3+w.side*Math.tan(p.roll||0)*.85+(p.suspension?.[i]||0);w.pivot.rotation.y=w.front?p.steer:0;w.spin.rotation.x=-(p.wheelSpin||0);}
  spokes.rotation.z=(p.steer||0)*2.8;ring.rotation.z=spokes.rotation.z;
  for(const m of lamps.front)m.emissive.set(lights?0xb5e6ff:0);
  for(const m of lamps.rear)m.emissive.set(lights?0x621320:0);
  for(const m of lamps.brake)m.emissive.set(braking?0xff303d:0);
  for(const m of lamps.reverse)m.emissive.set(reverse?0xd6f2ff:0);
  beam.intensity=lights?32:0;paint.roughness=wet?.18:.29;
 }
 return {root,body,wheels,cockpit,pose,camera:sedanCamera};
}
