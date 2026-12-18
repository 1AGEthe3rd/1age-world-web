// NE MLK & Alberta — Line 6 stop furniture, fitted to the compressed HQ1 streetscape.
 // Stop IDs, names and directions are official. Model-side coordinates and furniture are illustrative
 // until checked against current curb-level imagery or survey data. No shelter is assumed.
export const albertaLine6Stops=Object.freeze([
 Object.freeze({id:'5890',direction:'northbound',destination:'Jantzen Beach',route:'6',modelSide:'east',modelX:8.9,modelZ:3.2,censusPosition:'FS',physicalPlacementVerified:false}),
 Object.freeze({id:'5889',direction:'southbound',destination:'Portland City Center',route:'6',modelSide:'west',modelX:-8.9,modelZ:22.8,censusPosition:'FS',physicalPlacementVerified:false})
]);
export function buildAlbertaBusStops({box,sign,scene}){
 for(const stop of albertaLine6Stops){
  const side=stop.modelSide==='east'?1:-1, x=stop.modelX, z=stop.modelZ;
  // Concrete boarding pad, flush transition and tactile warning strip.
  box(side*7.35,.055,z,3.05,.11,6.2,'#bcb9af');
  box(side*6.22,.095,z, .72,.08,5.7,'#b0a99a');
  box(side*6.58,.112,z, .42,.025,5.2,'#c5a65d');
  for(let dz=-2.35;dz<=2.36;dz+=.42)for(let dx=6.32;dx<=6.72;dx+=.20){
   box(side*dx,.132,z+dz,.105,.025,.105,'#d4c7a6');
  }
  // Low curb transition/ramp at the boarding zone; kept outside the through path.
  box(side*6.03,.075,z,.18,.15,2.15,'#a9a398');
  box(side*6.13,.043,z,.30,.07,1.65,'#c4bdb0');
  // Stop pole and two-sided route flag, facing the sidewalk approach.
  const poleX=side*10.15;
  box(poleX,1.48,z,.085,2.96,.085,'#4e5b59');
  box(poleX,2.83,z,.72,.78,.10,'#315c4c');
  const flag=sign('6 · '+stop.destination.toUpperCase(),scene,poleX-side*.07,2.91,z,1.62,{background:'#315c4c',color:'#fff1c8'});
  flag.rotation.y=side>0?-Math.PI/2:Math.PI/2;
  const id=sign('STOP '+stop.id+' · '+stop.direction.toUpperCase(),scene,poleX-side*.075,2.36,z,1.62,{background:'#243b35',color:'#f4e8cb'});
  id.rotation.y=side>0?-Math.PI/2:Math.PI/2;
  // Timetable / service-information case: no static departure times are fabricated.
  box(side*9.68,1.12,z+1.0,.58,1.38,.18,'#465652');
  box(side*9.68,1.18,z+.895,.43,.96,.035,'#8ca3a0');
  box(side*9.68,1.18,z+.868,.34,.83,.025,'#d6ded5');
  const route=sign('6  ·  MLK',scene,side*9.68,1.22,z+.84,.38,{background:'#315c4c',color:'#fff1c8'});
  route.rotation.y=side>0?-Math.PI/2:Math.PI/2;
  // Bench with individual seat slats, back, end plates and feet.
  const bx=side*9.45,bz=z-1.35;
  for(const dx of [-.62,.62]){
   box(bx+dx,.43,bz,.075,.82,.075,'#485550');
   box(bx+dx,.10,bz,.24,.08,.34,'#46514d');
  }
  for(let i=0;i<5;i++){
   box(bx,.69+i*.105,bz-.34,.12,.085,1.42,'#756e62');
   box(bx,.69+i*.105,bz+.34,.12,.085,1.42,'#756e62');
  }
  box(bx,.97,bz,.10,.09,1.42,'#5c655f');
  // Litter receptacle and a small route-information marker.
  box(side*10.65,.48,z+2.25,.48,.92,.48,'#4c5752');
  box(side*10.65,.96,z+2.25,.52,.08,.52,'#68746c');
  box(side*10.65,1.01,z+2.25,.22,.035,.18,'#202b28');
 }
}
