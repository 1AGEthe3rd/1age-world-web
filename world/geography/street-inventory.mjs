export async function acquireStreetInventory({source,project,normalize,origin,projection,scope,fetchImpl=fetch}){
 async function query(params){const url=new URL(source);for(const [k,v] of Object.entries({where:'1=1',...params}))url.searchParams.set(k,String(v));const r=await fetchImpl(url);if(!r.ok)throw Error('Street source HTTP '+r.status);const d=await r.json();if(d.error)throw Error(JSON.stringify(d.error));return d;}
 const {objectIds}=await query({f:'json',returnIdsOnly:true});
 if(!Array.isArray(objectIds)||!objectIds.length||new Set(objectIds).size!==objectIds.length)throw Error('Invalid street inventory');
 const {count}=await query({f:'json',returnCountOnly:true});if(count!==objectIds.length)throw Error('Inventory count mismatch');
 const roads=[],seen=new Set();
 for(let i=0;i<objectIds.length;i+=200){
 const ids=objectIds.slice(i,i+200),expected=new Set(ids);
 const page=await query({f:'geojson',objectIds:ids.join(','),outFields:'*',outSR:4326,returnGeometry:true});
 if(page.type!=='FeatureCollection'||page.features.length!==ids.length)throw Error('Incomplete street page '+i);
 for(const f of page.features){const p=f.properties,id=p.OBJECTID;if(!expected.has(id)||seen.has(id))throw Error('Unexpected street ID '+id);seen.add(id);
 const g=f.geometry;const raw=g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:null;if(!raw)throw Error('Invalid line '+id);const lines=raw.map(line=>line.map(p=>project(p.slice(0,2))));if(!lines.length||lines.some(l=>l.length<2))throw Error('Invalid street geometry '+id);
 roads.push({...normalize(p),id,paths:lines});
 }}
 if(seen.size!==count)throw Error('Missing street records');
 return {version:1,source,projection,origin,scope,count,roads};
}
