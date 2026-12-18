// H003-005B: inspect real Portland road topology without inventing venue coordinates.
import {readFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export function roadComponents(rows){
 const edges=new Map(),nodes=new Map();
 for(const row of rows){
  if(!row.id||row.a==null||row.b==null||!Array.isArray(row.path)||row.path.length<2)throw Error('Invalid road record');
  if(edges.has(row.id)){
   assert.deepEqual(edges.get(row.id),row,'Conflicting duplicate road '+row.id);
   continue;
  }
  edges.set(row.id,row);
  for(const [id,next] of [[row.a,row.b],[row.b,row.a]]){
   if(!nodes.has(id))nodes.set(id,new Set());
   nodes.get(id).add(next);
  }
 }
 const seen=new Set(),components=[];
 for(const start of nodes.keys()){
  if(seen.has(start))continue;
  const queue=[start];seen.add(start);
  for(const id of queue)for(const next of nodes.get(id))if(!seen.has(next)){seen.add(next);queue.push(next)}
  components.push(queue.length);
 }
 return {edges:edges.size,nodes:nodes.size,components:components.sort((a,b)=>b-a)};
}
const road=(id,a,b)=>({id,a,b,path:[[0,0],[1,0]]});
assert.deepEqual(roadComponents([road('a',1,2),road('a',1,2),road('b',2,3),road('c',4,5)]),{edges:3,nodes:5,components:[3,2]});
assert.throws(()=>roadComponents([road('a',1,2),road('a',2,3)]));
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const release=join(root,'geography/releases/536e25920321ce0fcb7c3d64e01333676c8722b4c06785915e75c5a59a1f24f8');
const manifest=JSON.parse(readFileSync(join(release,'manifest.json'),'utf8'));
function read(path){
 const bytes=readFileSync(join(release,'site',path));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.files[path],'Checksum mismatch: '+path);
 return JSON.parse(bytes);
}
const base='geo001/data/rose/';
const index=read(base+'index.json');
function scan(minZ,maxZ){
 const rows=[];
 let tiles=0;
 for(let z=minZ;z<=maxZ;z++)for(let x=-1;x<=0;x++){
  const file=index.tiles[x+'_'+z];if(!file)continue;
  tiles++;
  for(const row of read(base+file))if(row.name==='NE M L King Blvd')rows.push(row);
 }
 return {tiles,...roadComponents(rows),zRange:[Math.min(...rows.flatMap(r=>r.path.map(p=>p[1]))),Math.max(...rows.flatMap(r=>r.path.map(p=>p[1])))]};
}
const central=scan(-2,1);
assert.deepEqual(central,{tiles:8,edges:16,nodes:17,components:[17],zRange:[-651.85,659.08]});
console.log(JSON.stringify({central,extended:scan(-7,12),note:'Centerline topology only; not proof of traversable gameplay or surveyed venue locations.'},null,2));
