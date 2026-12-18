import {buildWorkroom} from '../streetscape.mjs';
// Independent studio concept, not a surveyed shop or claim of access to private premises.
export function buildUrbanKingdomRoom(builder,blockers){
 const {box,sign,scene}=builder;
 const exit=buildWorkroom(builder);
 const solid=(x,y,z,w,h,d,c)=>{box(x,y,z,w,h,d,c);blockers.push({x:x-w/2,z:z-d/2,w,d});};
 sign('CUSTOM APPAREL',scene,0,2.86,-6.96,5.5,{background:'#343b39'});
 sign('INDEPENDENT 1AGE MERCH CONCEPT',scene,0,2.0,-6.95,6.4,{background:'#343b39'});
 for(const [x,label,kind] of [[-3,'SHIRT','shirt'],[0,'HOODIE','hoodie'],[3,'CAP','cap']]){
   solid(x,.38,-3.7,2.05,.76,1.75,'#53534e');
   box(x,.8,-3.7,2.12,.08,1.81,'#8c8170');
   if(kind==='cap'){
     box(x,1.16,-3.7,.64,.44,.62,'#242729');box(x,.96,-3.25,.7,.07,.44,'#242729');
     sign('1AGE',scene,x,1.18,-3.376,.45,{background:null});
   }else{
     box(x,1.72,-3.7,.83,1.25,.25,'#242729');
     for(const side of [-1,1])box(x+side*.59,kind==='hoodie'?1.62:2.05,-3.7,.34,kind==='hoodie'?1.05:.40,.25,'#242729');
     if(kind==='hoodie')box(x,2.48,-3.75,.53,.36,.28,'#242729');
     sign('1AGE',scene,x,1.94,-3.566,.62,{background:null});
   }
   sign(label+' CONCEPT',scene,x,1.1,-2.8,1.7,{background:'#343b39'});
 }
 solid(-3.55,.49,3,1.9,.98,1.15,'#565b56');
 sign('DESIGN / QUOTES',scene,-3.55,1.26,3.6,2.0,{background:'#343b39'});
 return exit;
}
