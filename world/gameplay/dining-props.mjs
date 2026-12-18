// Small original low-poly tableware and food models. No merchant-specific assets.
export function createDiningDisplay(T){
 const group=new T.Group(),materials=new Map(),geometries=new Map();
 const mat=color=>{if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.72}));return materials.get(color);};
 const geo=(key,make)=>{if(!geometries.has(key))geometries.set(key,make());return geometries.get(key);};
 function cylinder(r1,r2,h,x,y,z,color,segments=16){const mesh=new T.Mesh(geo(['c',r1,r2,h,segments].join(','),()=>new T.CylinderGeometry(r1,r2,h,segments)),mat(color));mesh.position.set(x,y,z);group.add(mesh);return mesh;}
 function box(w,h,d,x,y,z,color,rotation=0){const mesh=new T.Mesh(geo(['b',w,h,d].join(','),()=>new T.BoxGeometry(w,h,d)),mat(color));mesh.position.set(x,y,z);mesh.rotation.y=rotation;group.add(mesh);return mesh;}
 function display(receipt){
  group.clear();
  const rows=receipt.filter(r=>r&&Number.isInteger(r.quantity)&&r.quantity>0).flatMap(r=>Array.from({length:Math.min(r.quantity,6)},()=>r)).slice(0,6);
  for(let i=0;i<rows.length;i++){
   const r=rows[i],x=((i%3)-1)*.36,z=(Math.floor(i/3)-.5)*.30;
   if(r.category==='Demo drink'){
    cylinder(.065,.049,.13,x,.065,z,'#ede6d6');
    cylinder(.055,.055,.008,x,.134,z,r.color);
    if(r.id!=='lemonade')box(.036,.065,.018,x+.073,.073,z,'#ede6d6');
   }else{
    cylinder(.143,.126,.018,x,.01,z,'#f1e9dc');
    if(r.id==='soup'){cylinder(.101,.068,.075,x,.05,z,'#d9d4c6');cylinder(.093,.093,.008,x,.092,z,r.color);}
    else if(r.id==='sandwich'){box(.17,.029,.14,x,.035,z,'#d3aa75',.13);box(.16,.018,.13,x,.057,z,'#658251',.13);box(.17,.018,.14,x,.073,z,'#a86b4b',.13);box(.17,.029,.14,x,.096,z,'#d3aa75',.13);}
    else if(r.id==='pastry'){for(let j=-2;j<=2;j++)cylinder(.033,.035,.042,x+j*.033,.042,z+Math.abs(j)*.012,j%2?'#bc8950':'#cfa76b',10);}
    else{for(let j=0;j<3;j++)box(.046,.039,.079,x-.05+j*.05,.043,z-.025,r.color,j*.15);for(let j=0;j<4;j++)cylinder(.019,.017,.023,x-.06+j*.04,.031,z+.06,'#cbb77c',10);}
   }
  }
  group.userData.itemCount=rows.length;
  return rows.length;
 }
 return {group,display,reset(){display([]);},dispose(){group.clear();for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose();geometries.clear();materials.clear();}};
}
