import * as T from '../space/shared/three.module.js';
import {createDemoBasket,demoItems} from '../world/gameplay/demo-basket.mjs';
import {createDiningDemo} from '../world/gameplay/dining-demo.mjs';
import {createDiningDisplay} from '../world/gameplay/dining-props.mjs';

export const applications=[
  ['Page','Explore orbital profiles and social links.'],
  ['Space','Discover virtual spaces and commercial properties.'],
  ['Games','Explore the 1AGE games platform.'],
  ['Exchange','Explore the virtual financial platform.'],
  ['Quest','Discover learning and exploration quests.'],
  ['Cash','Explore the 1AGE account credit platform.'],
].map(([name,description])=>({name,description,url:'https://1age.'+name.toLowerCase()+'/'}));

const gateway='place-us-washington-mlk-gateway-phase-2';
export const suites=[
  {parent:'second-chance-market',title:'2nd Chance · corner store study',address:'2026 Martin Luther King Jr. Avenue SE',type:'grocery',accent:'#804838'},
  {parent:'nams-market',title:'Nam’s Market · neighborhood market study',address:'1327 W Street SE',type:'grocery',accent:'#376251'},
  {parent:'anacostia-organics',title:'Dispensary reception study',address:'2022 Martin Luther King Jr. Avenue SE',type:'dispensary'},
  {parent:gateway,title:'HQ2 application showroom',address:'1911 Martin Luther King Jr. Avenue SE',area:1519,type:'apps'},
  {parent:gateway,title:'Creator market hall',address:'1111 Marion Barry Avenue SE',area:2205,type:'market'},
  {parent:'place-us-washington-grounded-1913',title:'Plant shop & café study',address:'1913 Martin Luther King Jr. Avenue SE',type:'plants',dining:'cafe'},
  {parent:'place-us-washington-busboys-2004',title:'Busboys and Poets · restaurant & books study',address:'2004 Martin Luther King Jr. Avenue SE',type:'restaurant',dining:'bookstore',accent:'#814d3e'},
  {parent:'place-us-washington-dcity-1301',title:'DCity Smokehouse · dining study',address:'1301 Marion Barry Avenue SE',type:'restaurant',dining:'smokehouse',accent:'#695047'},
];

function sign(text,width) {
  const canvas=document.createElement('canvas');
  canvas.width=768; canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#142d31'; ctx.fillRect(0,0,768,128);
  ctx.fillStyle='#c7f7df'; ctx.font='bold 60px system-ui'; ctx.textAlign='center';
  ctx.fillText(text,384,84,710);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(width,width/6),new T.MeshBasicMaterial({map}));
}

export function createInterior(suite) {
  const scene=new T.Scene(), obstacles=[], stations=[],diningDisplays=new Map(),dining=suite.dining?createDiningDemo(suite.dining):null,basket=suite.type==='grocery'?createDemoBasket():null;
  const width=suite.type==='market'?13:suite.type==='restaurant'?12:10;
  const depth=suite.area?suite.area*.09290304/width:suite.type==='restaurant'?15:11;
  const cube=new T.BoxGeometry(), materials=new Map();
  function box(x,y,z,w,h,d,color,solid=false) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.7}));
    const mesh=new T.Mesh(cube,materials.get(color));
    mesh.scale.set(w,h,d); mesh.position.set(x,y,z);scene.add(mesh);
    if(solid) obstacles.push([x-w/2-.24,x+w/2+.24,z-d/2-.24,z+d/2+.24]);
    return mesh;
  }
  function panel(text,x,y,z,w) {
    const mesh=sign(text,w);mesh.position.set(x,y,z);scene.add(mesh);return mesh;
  }
  const back=-depth/2, side=width/2, wall=suite.type==='plants'?'#afb99c':'#b8ada0';
  function addServingSurface(id,x,y,z){const display=createDiningDisplay(T);display.group.position.set(x,y,z);scene.add(display.group);diningDisplays.set(id,display);return id;}
  function diningTable(x,z,color){
    box(x,.37,z,1.38,.74,.84,color,true);
    box(x,.79,z,1.47,.10,.95,'#c0a789');
    const tableId=addServingSurface('table-'+x+'-'+z,x,.845,z);
    for(const dz of [-1,1]){
      const sz=z+dz*.85;
      const seat=box(x,.48,sz,.64,.10,.64,'#6b5242',true);
      box(x,.83,sz+dz*.28,.64,.62,.10,color,true);
      seat.userData.demoSeat={x,z:sz,yaw:dz>0?0:Math.PI,tableId};
      stations.push(seat);
    }
    const menu=panel('DEMO MENU',x,1.04,z+.13,.70);
    menu.userData.demoMenu=true;menu.userData.servingId=tableId;stations.push(menu);
  }
  function diningCounter(x,z){
    box(x,.55,z,3.1,1.1,.92,suite.accent||'#856446',true);
    box(x,1.14,z,3.2,.10,1.04,'#ddd0b6');
    box(x-.85,1.40,z,.65,.40,.50,'#343c3b');
    box(x+.65,1.38,z,.38,.37,.35,'#b7b2a9');
    const menu=panel('DEMO ORDER COUNTER',x,1.76,z+.52,2.5);menu.userData.demoMenu=true;menu.userData.servingId=addServingSurface('counter',x,1.195,z+.16);stations.push(menu);
  }
  box(0,-.09,0,width,.18,depth,'#8c7561');
  for(let x=-side+.55;x<side;x+=.55) box(x,.005,0,.012,.012,depth,'#6b584b');
  box(0,2,back-.09,width,4,.18,wall);
  box(0,2,-back+.09,width,4,.18,wall);
  for(const x of [-side-.09,side+.09]) box(x,2,0,.18,4,depth,wall);
  box(0,4.06,0,width,.12,depth,'#d5d0be');
  for(let z=back+1;z<-back;z+=3) {
    box(0,3.85,z,width,.16,.2,'#554c43');
    box(0,3.74,z,width*.65,.035,.08,'#fff5d1');
  }
  panel(suite.title,0,2.85,back+.12,width*.69);
  if(suite.type==='dispensary') {
    box(0,.53,back+2.3,4,1.06,1.15,'#726955',true);
    box(0,1.10,back+2.3,4.18,.1,1.26,'#d9cbb2');
    const counter=panel('PICKUP PREVIEW',0,1.45,back+2.73,1.75);
    counter.userData.pickup=true;
    stations.push(counter);
    for(const x of [-3.1,3.1]) box(x,.26,.3,1.7,.52,.75,'#648078',true);
  } else if(suite.type==='grocery') {
    // Concept layouts share fixtures. Keep a clear aisle from the entry to the coolers.
    const aisleSide=suite.parent==='nams-market'?-1:1;
    const shelfX=aisleSide*2.35;
    box(shelfX,.82,-.65,.85,1.64,3.5,suite.accent,true);
    const packaging=['#dfb660','#8e4c35','#e6d9bc','#647957'];
    for(let level=0;level<3;level++) {
      const y=.38+level*.53;
      box(shelfX,y,-.65,1.15,.08,3.55,'#c5b9a5');
      for(let i=0;i<8;i++) {
        const item=demoItems[(i+level)%4],product=box(shelfX-aisleSide*.46,y+.18,-2.1+i*.41,.18,.28,.29,item.color);
        product.userData.demoItem=item;stations.push(product);
      }
    }
    for(let i=-1;i<=1;i++) {
      const x=i*1.5;
      box(x,1.12,back+.65,1.48,2.24,1,'#393f41',true);
      box(x,1.15,back+1.17,1.32,1.86,.05,'#769697');
      box(x+.52,1.18,back+1.23,.045,.46,.06,'#e0d6bd');
    }
    panel('COLD DRINKS',0,2.45,back+1.18,2.5);
    for(const [i,item] of demoItems.slice(4).entries()){
      const product=box(-.45+i*.9,1.22,back+1.26,.24,.47,.23,item.color);
      product.userData.demoItem=item;stations.push(product);
    }
    const tillX=-aisleSide*2.9;
    box(tillX,.51,1.1,2.45,1.02,1.05,suite.accent,true);
    box(tillX,1.07,1.1,2.55,.1,1.14,'#d4c4a9');
    box(tillX,1.34,1.13,.52,.43,.2,'#343b38');
    const checkout=panel('DEMO CHECKOUT',tillX,1.65,1.68,1.8);checkout.userData.demoCheckout=true;stations.push(checkout);
    panel('DEMO STOCK · NO PAYMENTS',0,2.9,back+.14,4.8);
  } else if(suite.type==='plants') {
    function plant(x,z,h) {
      box(x,.36,z,.62,.72,.62,'#af7554',true);
      box(x,.72+h/2,z,.07,h,.07,'#79694f');
      for(let i=0;i<7;i++) {
        const leaf=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:i%2?'#668446':'#496c44'}));
        const angle=i*2.4;leaf.scale.set(.28,.53,.19);leaf.rotation.z=Math.sin(angle)*.67;
        leaf.position.set(x+.24*Math.cos(angle),.8+h*.6+i*.08,z+.24*Math.sin(angle));scene.add(leaf);
      }
    }
    for(let i=0;i<4;i++) plant(-side+1,back+2+i*2,1+i%2*.46);
    box(side-1.3,.54,-1,1.5,1.08,3.5,'#856446',true);
    box(side-1.3,1.12,-1,1.66,.09,3.65,'#dcd0b6');
    const cafe=panel('CAFÉ · DEMO MENU',side-1.35,1.65,-.2,1.6);cafe.userData.demoMenu=true;cafe.userData.servingId=addServingSurface('counter',side-1.3,1.17,-.75);stations.push(cafe);
    diningTable(.1,-2.7,'#758775');
    for(const x of [-1.7,.2]) box(x,.035,back+2,.68,.07,1.75,'#677b70');
  } else if(suite.type==='restaurant'){
    const color=suite.accent;
    diningCounter(0,back+1.0);
    for(const x of [-3.65,3.65])for(const z of [-2.2,1.1,4.4])diningTable(x,z,color);
    for(let i=0;i<4;i++)box(-4.8,.9+i*.42,back+2.5,.6,.09,1.45,'#9b805e');
    if(suite.dining==='bookstore'){
      box(-4.9,1.15,back+2.5,.55,2.3,1.55,'#765340',true);
      for(let level=0;level<4;level++)for(let i=0;i<7;i++)box(-4.58,.42+level*.46,back+1.95+i*.17,.23,.31,.13,['#b38c54','#697e70','#894e46','#81919b'][i%4]);
      panel('READING CORNER',-3.5,2.5,back+.14,2.0);
    }else{
      box(-4.9,1.1,back+2.5,.64,2.2,1.6,'#4b4b48',true);
      panel('PICKUP · DEMO',3.1,2.35,back+.14,2.3);
    }
    panel('ORIGINAL CONCEPT · NO REAL ORDERS',0,3.2,back+.14,5.2);
  } else {
    for(let i=0;i<6;i++) {
      const x=(i%2?1:-1)*(side-1.45),z=back+2.1+Math.floor(i/2)*3.7;
      box(x,.49,z,1.95,.98,1.1,'#645247',true);
      box(x,1.03,z,2.1,.1,1.24,'#b49a76');
      if(suite.type==='apps') {
        box(x,1.52,z-.32,1.35,.82,.12,'#28373b');
        const face=panel(applications[i].name.toUpperCase(),x,1.53,z-.24,1.21);
        face.userData.application=applications[i];
        stations.push(face);
      } else {
        for(const dx of [-.86,.86]) box(x+dx,1.8,z,.08,1.6,.08,'#5d4940');
        box(x,2.65,z,2.15,.13,1.49,i%2?'#48736e':'#b77251');
        panel('STUDIO '+(i+1),x,2.5,z+.65,1.3);
      }
    }
  }
  scene.add(new T.HemisphereLight('#fff2dd','#a08b77',2.2));
  const lamp=new T.PointLight('#fff2d2',85,30,2);lamp.position.set(0,3.45,0);scene.add(lamp);
  return {scene,stations,basket,dining,showServed(id,receipt){const display=diningDisplays.get(id)||diningDisplays.values().next().value;return display?.display(receipt)||0;},resetServed(){for(const d of diningDisplays.values())d.reset();},spawn:depth/2-1,clear(x,z){
    return Math.abs(x)<side-.28&&Math.abs(z)<depth/2-.28&&!obstacles.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
  }};
}
