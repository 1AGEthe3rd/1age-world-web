// Source-anchored illustrative station models, not surveyed platforms or playable arrivals.
export const stationReferences=Object.freeze({
 prescott:Object.freeze({name:'N Prescott Street',layout:'center-platform',design:'Rainwater landscaping and industrial maritime references',sources:['https://trimet.org/publicart/yellowline.htm','https://trimet.org/max/stations.htm','https://en.wikipedia.org/wiki/N_Prescott_St_station'],stopIds:['11504','11511'],dimensions:{length:55,width:4.8,height:.32},shelter:{length:16,width:2.8,height:3.2,roof:'sloped'},colors:{platform:0xa79b86,shelter:0x813f35,roof:0x697b80},art:'Not reproduced; original plain shelter and rain garden review cue'}),
 killingsworth:Object.freeze({name:'N Killingsworth Street',layout:'split-platforms',design:'Multicultural station identity and separate directional platforms',sources:['https://trimet.org/publicart/yellowline.htm','https://trimet.org/max/stations.htm','https://en.wikipedia.org/wiki/N_Killingsworth_St_station'],stopIds:['11503','11512'],dimensions:{length:55,width:3.4,height:.32},shelter:{length:18,width:2.6,height:3.2,roof:'shallow-gable'},colors:{platform:0xa39683,shelter:0x8e403b,roof:0x9b765f},art:'Not reproduced; original plain columns and guardrail details'})
});
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
export function stationModelPlans(bundle){
 if(bundle?.type!=='HQ1MLKMAXPedestrianReview'||![2,3].includes(bundle.version)||bundle.reviewOnly!==true||bundle.walkable!==false||bundle.projection!=='EPSG:32610'||!Array.isArray(bundle.stations)||bundle.stations.length!==4||!Array.isArray(bundle.scenes))throw Error('Compatible corridor v2/v3 required');
 const pairs={};
 for(const [id,s] of Object.entries(stationReferences)){
  pairs[id]=s.stopIds.map(stopId=>{const rows=bundle.stations.filter(p=>p.id===stopId&&p.station===id);if(rows.length!==1||!valid(rows[0].point))throw Error('Missing or ambiguous station point '+stopId);return rows[0];});
 }
 const centers=Object.fromEntries(Object.entries(pairs).map(([id,[a,b]])=>[id,mid(a.point,b.point)]));
 // Corridor chord gives a review orientation, NOT measured track heading.
 const dx=centers.killingsworth[0]-centers.prescott[0],dz=centers.killingsworth[1]-centers.prescott[1];
 if(Math.hypot(dx,dz)<100)throw Error('Invalid station spacing');
 const heading=Math.atan2(dx,dz);
 return Object.entries(stationReferences).map(([id,s])=>{
  const context=bundle.scenes.find(p=>p.id===id);if(!context?.nearby)throw Error('Missing station context '+id);
  const platforms=s.layout==='center-platform'?[{id:id+'-shared',center:centers[id],stopIds:[...s.stopIds],direction:'both'}]:pairs[id].map(p=>({id:p.id,center:[...p.point],stopIds:[p.id],direction:p.direction??'unverified'}));
  return {id,...s,center:centers[id],heading,headingBasis:'approximate chord between station centers',dimensionsStatus:'illustrative-unmeasured',platforms,nearby:context.nearby,arrival:null,walkable:false};
 });
}
