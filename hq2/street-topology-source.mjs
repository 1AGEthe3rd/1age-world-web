import {createGeographicFrame} from '../world/gameplay/geographic-frame.mjs';
const frame=createGeographicFrame({longitude:-76.98865,latitude:38.86735});
export const source='https://ddotgis.dc.gov/arcgis/rest/services/RoadwayBlocks/RoadwayBlocks/MapServer/1/query';
export async function acquireTopologyInventory(fetchImpl=fetch){
 async function query(params){const u=new URL(source);for(const [k,v] of Object.entries({where:'1=1',...params}))u.searchParams.set(k,String(v));const r=await fetchImpl(u);if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(d.error)throw Error(JSON.stringify(d.error));return d;}
 const {objectIds}=await query({f:'json',returnIdsOnly:true});const {count}=await query({f:'json',returnCountOnly:true});if(!Array.isArray(objectIds)||!count||new Set(objectIds).size!==count||objectIds.length!==count)throw Error('Intersection inventory mismatch');
 const intersections=[],seen=new Set();for(let i=0;i<count;i+=200){const ids=objectIds.slice(i,i+200),expected=new Set(ids);const page=await query({f:'geojson',objectIds:ids.join(','),outFields:'*',outSR:4326,returnGeometry:true});if(page.features?.length!==ids.length)throw Error('Incomplete intersection page');for(const f of page.features){const p=f.properties;if(!expected.has(p.OBJECTID)||seen.has(p.OBJECTID)||f.geometry?.type!=='Point')throw Error('Invalid intersection record');seen.add(p.OBJECTID);const [lon,lat]=f.geometry.coordinates,{x,z}=frame.project(lat,lon,0);intersections.push({id:p.OBJECTID,intersectionId:p.INTERSECTIONID,routeId:p.ROUTEID,measure:p.MEASURE,name:p.INTERSECTIONNAME,grade:p.GRADE,key:p.INTERSECTIONKEY,x,z});}}
 return {source,count,intersections};
}
