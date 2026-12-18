// Original civilian community design kit. No actual installation or property layout.
export const communityDesign=Object.freeze({
 bounds:Object.freeze([-54,-64,54,52]),spawn:46,
 buildings:Object.freeze([
 ...[-40,-22,22,40].map(x=>Object.freeze({type:'home',x,z:27,w:12,d:12,h:5.5})),
 ...[-40,-22,22,40].map(x=>Object.freeze({type:'home',x,z:4,w:12,d:12,h:5.5})),
 Object.freeze({type:'community-center',x:-33,z:-38,w:27,d:18,h:5.2}),
 Object.freeze({type:'shops',x:33,z:-38,w:27,d:18,h:4.8})
 ]),
 park:Object.freeze({x:0,z:-37,w:24,d:36}),
 court:Object.freeze({x:0,z:-9,w:15,d:12})
});
export function communityClear(x,z,design=communityDesign){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 const [l,t,r,b]=design.bounds;
 return x>l+.45&&x<r-.45&&z>t+.45&&z<b-.45&&!design.buildings.some(o=>Math.abs(x-o.x)<o.w/2+.5&&Math.abs(z-o.z)<o.d/2+.5);
}
export function createCommunityScene(T,design=communityDesign){
 const scene=new T.Scene();scene.background=new T.Color('#b2c9dc');scene.fog=new T.Fog(scene.background,45,160);
 const ambient=new T.HemisphereLight('#f4f6ff','#8d927d',2),sun=new T.DirectionalLight('#fff1d6',2);sun.position.set(-30,60,30);scene.add(ambient,sun);
 const mat=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness});
 const grass=mat('#70875e'),road=mat('#545759'),path=mat('#c7c3b7'),roof=mat('#52565b'),brick=mat('#ac8270'),siding=mat('#e4ded1'),trim=mat('#f0eee8'),glass=mat('#3c5364',.28),door=mat('#6c5145'),wood=mat('#755846'),leaf=mat('#4a713c'),court=mat('#708b86'),white=mat('#e6e9de');
 const boxGeo=new T.BoxGeometry(1,1,1),treeGeo=new T.SphereGeometry(1,12,9),g=new T.Group();scene.add(g);
 function box(x,y,z,w,h,d,m){const a=new T.Mesh(boxGeo,m);a.position.set(x,y,z);a.scale.set(w,h,d);g.add(a);return a;}
 function gable(o){
  const w=o.w/2+.18,d=o.d/2+.18,top=o.h+2.2,base=o.h;
  const p=[-w,base,-d,w,base,-d,0,top,-d,-w,base,d,w,base,d,0,top,d],geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);geo.computeVertexNormals();const a=new T.Mesh(geo,roof);a.position.set(o.x,0,o.z);g.add(a);
 }
 function facade(o){
  const {x,z,w,d,h}=o;const front=z+d/2;
  box(x,h/2,z,w,h,d,o.type==='home'?(x<0?brick:siding):siding);
  if(o.type==='home'){
   gable(o);box(x,1.05,front+.05,1.05,2.1,.10,door);
   for(const side of [-1,1])for(const y of [1.65,4.0]){box(x+side*w*.27,y,front+.06,1.65,1.45,.12,trim);box(x+side*w*.27,y,front+.13,1.40,1.20,.05,glass);box(x+side*w*.27,y,front+.17,.055,1.20,.045,trim);}
   box(x,.06,front+1.5,2.3,.12,3,path);
  }else{
   box(x,h+.15,z,w+.24,.3,d+.24,roof);
   for(let i=-3;i<=3;i++){const xx=x+i*w/8;box(xx,1.85,front+.055,w/9,2.7,.10,glass);box(xx,3.4,front+.12,w/9,.18,.13,trim);}
   box(x,h-.45,front+.18,w*.76,.55,.28,o.type==='shops'?brick:wood);
   box(x,.06,front+2,w,.12,4,path);
  }
 }
 const [l,t,r,b]=design.bounds;box((l+r)/2,-.2,(t+b)/2,r-l,.4,b-t,grass);
 box(0,.015,2,12,.03,94,road);for(const x of [-7,7])box(x,.035,2,1.8,.07,94,path);
 for(const z of [15,-22])box(0,.025,z,106,.05,4,path);
 for(const o of design.buildings)facade(o);
 const p=design.park;box(p.x,.025,p.z,p.w,.05,2.5,path);box(p.x,.025,p.z,2.5,.05,p.d,path);
 const c=design.court;box(c.x,.045,c.z,c.w,.09,c.d,court);
 for(const x of [-c.w/2+.2,c.w/2-.2])box(c.x+x,.10,c.z,.10,.02,c.d-.4,white);
 for(const z of [-c.d/2+.2,c.d/2-.2,0])box(c.x,.10,c.z+z,c.w-.4,.02,.10,white);
 for(const x of [-10,10])for(const z of [-51,-42,-32]){
  box(x,1.3,z,.24,2.6,.24,wood);const a=new T.Mesh(treeGeo,leaf);a.position.set(x,3.5,z);a.scale.set(1.9,2.5,1.9);g.add(a);
 }
 // Keep props outside the walkable paths; no actual property or occupant identities.
 for(const x of [-5,5])for(const z of [-43,-31]){box(x,.45,z,2.1,.14,.54,wood);for(const dx of [-.75,.75])box(x+dx,.22,z,.12,.44,.42,roof);}
 return {scene,stations:[],spawn:design.spawn,clear:(x,z)=>communityClear(x,z,design),weatherExterior:{scene,sun,ambient},trafficLabel:'Original community design · fictional layout'};
}
