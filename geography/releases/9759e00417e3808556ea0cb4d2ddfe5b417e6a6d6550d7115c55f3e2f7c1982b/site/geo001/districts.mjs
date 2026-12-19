export async function districts(config,project,read){
 const entries=[];
 for(const id of ['baltimore','college-park','laurel']){
  const area=await read('./'+id+'.json');
  const convert=([x,z])=>{
   const p=project(config.origin[1]-(z+area.origin[1])/111000,config.origin[0]+(x+area.origin[0])/86810,0);
   return [p.x,p.z];
  };
  const center=convert([0,0]);
  const buildings=area.buildings.map(b=>({...b,rings:b.rings.map(r=>r.map(convert))}));
  const parking=(area.parking||[]).map(p=>p.ring.map(convert));
  entries.push({center,buildings,parking});
  const [x,z]=buildings[0].rings[0][0];
  const rows=await read('./data/atlas/'+config.tiles[Math.floor(x/1000)+'_'+Math.floor(z/1000)]);
  const candidates=rows.filter(r=>r.name&&r.kind==='S1400').flatMap(r=>r.path);
  candidates.sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z));
  const [a,b]=candidates[0]||center;
  config.places.push({name:area.title.split(' · ')[0]+' · buildings',spawn:[a,b,Math.atan2(x-a,b-z)]});
 }
 return entries;
}
