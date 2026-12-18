// Shared horizontal review index. Never infer junctions from intersecting lines.
export function indexStreetTiles(inventory,size=320){
 if(!Number.isFinite(size)||size<=0)throw Error('Invalid tile size');
 const tiles=new Map(),ids=new Set();
 for(const road of inventory.roads){if(ids.has(road.id))throw Error('Duplicate road '+road.id);ids.add(road.id);
 for(let p=0;p<road.paths.length;p++){const path=road.paths[p];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];if(![...a,...b].every(Number.isFinite))throw Error('Invalid coordinates '+road.id);
 const dx=b[0]-a[0],dz=b[1]-a[1],cuts=[0,1];
 for(const [v,d] of [[a[0],dx],[a[1],dz]])if(d!==0){for(let k=Math.floor(Math.min(v,v+d)/size)+1;k*size<Math.max(v,v+d);k++)cuts.push((k*size-v)/d);}
 cuts.sort((a,b)=>a-b);for(let j=1;j<cuts.length;j++){const t=cuts[j-1],u=cuts[j];if(u<=t)continue;const point=v=>[a[0]+dx*v,a[1]+dz*v],mid=point((t+u)/2),key=mid.map(v=>Math.floor(v/size)).join(',');if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push({id:road.id,name:road.name,path:p,segment:i-1,points:[point(t),point(u)]});}
 }}}
 if(ids.size!==inventory.count)throw Error('Inventory count mismatch');
 return tiles;
}
