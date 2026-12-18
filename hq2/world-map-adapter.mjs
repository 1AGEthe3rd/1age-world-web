// Map the same 2D source geometry as the 3D HQ2 tile loader, without loading WebGL meshes.
export function cityMapLayer(data,preview=false){
 return {roads:(data.osm?.roads||[]).map(([kind,width,bridge,points])=>({kind,width,points,preview})),
 polygons:[...(data.dc?.buildings||[]).map(([,rings])=>({kind:'building',rings})),...(data.dc?.surfaces||[]).filter(([kind])=>kind==='water').map(([,rings])=>({kind:'water',rings})),...(data.osm?.parks||[]).map(rings=>({kind:'park',rings}))]};
}
export function highwayMapLayer(data){
 return {roads:(data.roads||[]).map(r=>({kind:r[1],width:Math.max(1,Number(r[2])||1)*3.6,points:r[8],preview:!!(r[4]||r[5]||Number(r[6]))})),
 markers:(data.junctions||[]).map(([,ref,point])=>({point,label:'Exit '+ref}))};
}
export function createTileMapLoader({map,keys,read,previewKeys=[]}){
 const loaded=new Set(),pending=new Set(),preview=new Set(previewKeys);let running=false,failures=0;
 function store(key,data){if(!data)return;map.setLayer(key,cityMapLayer(data,preview.has(key)));loaded.add(key);}
 async function load(){
  if(running)return;running=true;failures=0;
  const queue=keys.filter(k=>!loaded.has(k));
  const worker=async()=>{while(queue.length&&map.open){const key=queue.shift();if(loaded.has(key)||pending.has(key))continue;pending.add(key);try{store(key,await read(key));}catch{failures++;}finally{pending.delete(key);}}};
  try{await Promise.all(Array.from({length:4},worker));}finally{running=false;map.refresh();}
 }
 return {store,load,status(){return loaded.size+'/'+keys.length+' map tiles'+(running?' · loading':failures?' · partial coverage':'');}};
}
