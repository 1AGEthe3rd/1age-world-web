// Shared surface-aware locomotion. The authoritative pose is independent of render-camera easing.
export function createSurfaceWalker({surfaceHeight,clear=()=>true,x=0,z=0,eyeHeight=1.75,maxStep=.17}={}){
 if(typeof surfaceHeight!=='function'||typeof clear!=='function'||!Number.isFinite(eyeHeight)||eyeHeight<=0||!Number.isFinite(maxStep)||maxStep<=0)throw Error('Valid walk surface required');
 const height=(a,b)=>{if(!Number.isFinite(a)||!Number.isFinite(b)||!clear(a,b))return null;const h=surfaceHeight(a,b);return Number.isFinite(h)?h:null;};
 let floor=height(x,z);if(floor===null)throw Error('Spawn outside walk surface');
 let renderFloor=floor;
 function advance(a,b){
  const h=height(a,b);if(h===null||Math.abs(h-floor)>maxStep+1e-8)return false;
  x=a;z=b;floor=h;return true;
 }
 return {
  get pose(){return {x,z,floor,eyeY:floor+eyeHeight};},
  step(dx,dz){
   if(!Number.isFinite(dx)||!Number.isFinite(dz)||Math.hypot(dx,dz)>.5)throw Error('Invalid frame displacement');
   // Subdivide movement so a narrow riser or blocked gap cannot be skipped.
   const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));
   for(let i=0;i<n;i++){
    advance(x+dx/n,z);
    advance(x,z+dz/n);
   }
   return this.pose;
  },
  lookAhead(dx,dz,distance=1.2){
   const len=Math.hypot(dx,dz);if(!Number.isFinite(len)||len<1e-6||!Number.isFinite(distance)||distance<=0||distance>2)return null;
   const n=Math.ceil(distance/.045);let h=floor;
   for(let i=1;i<=n;i++){const a=x+dx/len*distance*i/n,b=z+dz/len*distance*i/n,next=height(a,b);if(next===null||Math.abs(next-h)>maxStep+1e-8)break;h=next;}
   return h;
  },
  cameraY(dt,{reducedMotion=false}={}){
   const alpha=1-Math.exp(-12*Math.max(0,Math.min(.05,Number(dt)||0)));
   renderFloor=reducedMotion?floor:Math.max(floor-.12,Math.min(floor+.12,renderFloor+(floor-renderFloor)*alpha));
   return renderFloor+eyeHeight;
  }
 };
}
