// Footage-informed appearance; scene geometry and gate dimensions remain approximate.
// Clip both families of diagonal wires to a single rectangular fence run.
export function chainLinkSegments(x1,z1,x2,z2,{bottom=.12,top=1.75,spacing=.15}={}){
  const length=Math.hypot(x2-x1,z2-z1),height=top-bottom;
  if(!Number.isFinite(length)||length<=0||!Number.isFinite(height)||height<=0||!Number.isFinite(spacing)||spacing<.05)return [];
  const vertices=[];
  const point=(s,y)=>[x1+(x2-x1)*s/length,bottom+y,z1+(z2-z1)*s/length];
  for(const slope of [-1,1]){
    const min=slope===1?-length:0,max=slope===1?height:height+length;
    for(let k=Math.ceil(min/spacing);k<=Math.floor(max/spacing);k++){
      const b=k*spacing;
      const a=Math.max(0,slope===1?-b:b-height);
      const c=Math.min(length,slope===1?height-b:b);
      if(c-a<.001)continue;
      vertices.push(...point(a,slope*a+b),...point(c,slope*c+b));
    }
  }
  return vertices;
}
export const javanReviewViews=Object.freeze({
  'javan-fence':{position:[-8.5,1.75,96.8],target:[-18.5,1.45,103]},
  'javan-driveway':{position:[-7.4,2.0,104],target:[-19,1.35,104]},
  'javan-frontage':{position:[7.1,2.5,84],target:[-17,2.3,84]}
});
