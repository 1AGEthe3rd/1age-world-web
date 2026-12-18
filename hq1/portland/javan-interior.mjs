// Original demonstration, not a measured or merchant-approved floor plan.
import {buildWorkroom} from '../streetscape.mjs';
export function buildJavanInterior(builder,blockers){
  const {box,sign,scene}=builder;
  const exit=buildWorkroom(builder);
  const solid=(x,y,z,w,h,d,color)=>{
    box(x,y,z,w,h,d,color);
    blockers.push({x:x-w/2,z:z-d/2,w,d});
  };
  sign('JAVAN IMPORTS — INDEPENDENT VIRTUAL DEMO',scene,0,2.82,-6.96,8.8,{background:'#304f50'});
  sign('Japanese adventure vehicles',scene,0,2.05,-6.95,5.5,{background:'#304f50'});
  for(const [x,color,title] of [[-2.55,'#687780','TOURING VAN DEMO'],[2.55,'#536d57','ADVENTURE VAN DEMO']]){
    // Original low-poly display model; the drivable fleet remains in the exterior lot.
    solid(x,.16,-2.4,2.25,.32,4.65,'#424a48');
    box(x,.89,-2.4,1.76,1.0,3.85,color);
    box(x,1.57,-2.65,1.7,.63,3.15,color);
    box(x,1.58,-.99,1.45,.42,.045,'#30434a');
    for(const side of [-1,1]){
      box(x+side*.88,1.56,-2.7,.04,.4,2.0,'#30434a');
      for(const z of [-3.65,-1.2])box(x+side*.86,.57,z,.3,.57,.57,'#202625');
    }
    sign(title,scene,x,1.06,.12,2.3,{background:'#304f50'});
  }
  solid(-3.5,.48,3.6,2.0,.96,1.05,'#304f50');
  solid(3.5,.48,3.6,2.0,.96,1.05,'#304f50');
  sign('VEHICLES / SOURCING',scene,-3.5,1.35,4.18,2.15);
  sign('SERVICE / CONTACT',scene,3.5,1.35,4.18,2.15);
  return exit;
}
