// Native ArcGIS JSON for measured (M-enabled) ODOT layers; no implicit coordinate dimensions.
export async function fetchNativeCollection({url,where='1=1',fields,envelope,kind,fetchImpl=globalThis.fetch,maxCount=30000,pageSize=250}){
 if(!['line','point'].includes(kind)||!Array.isArray(fields)||!fields.includes('OBJECTID')||!envelope)throw Error('Invalid native extraction configuration');
 async function read(params){
  const q=new URL(url);for(const [k,v] of Object.entries({f:'json',where,geometry:JSON.stringify({...envelope,spatialReference:{wkid:4326}}),geometryType:'esriGeometryEnvelope',inSR:'4326',spatialRel:'esriSpatialRelIntersects',...params}))q.searchParams.set(k,v);
  const r=await fetchImpl(q.toString());if(!r.ok)throw Error('GIS HTTP '+r.status);const d=await r.json();if(d.error)throw Error('GIS '+d.error.code+': '+d.error.message);return d;
 }
 const {count}=await read({returnCountOnly:'true'});if(!Number.isInteger(count)||count<1||count>maxCount)throw Error('Invalid GIS count');
 const features=[],seen=new Set();
 const point=p=>{if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>180||Math.abs(p[1])>90)throw Error('Invalid WGS84 point');return p;};
 while(features.length<count){
  const d=await read({outFields:fields.join(','),returnGeometry:'true',returnM:'false',returnZ:'false',outSR:'4326',orderByFields:'OBJECTID ASC',resultOffset:String(features.length),resultRecordCount:String(pageSize)});
  if(!Array.isArray(d.features)||!d.features.length||d.features.length>pageSize||features.length+d.features.length>count)throw Error('Incomplete or oversized GIS page');
  const wkid=d.spatialReference?.latestWkid??d.spatialReference?.wkid;if(wkid!==4326||d.hasM===true||d.hasZ===true)throw Error('Unexpected source geometry reference');
  for(const f of d.features){
   const p=f.attributes??{},id=p.OBJECTID,g=f.geometry;if(!Number.isInteger(id)||seen.has(id))throw Error('Invalid or duplicate GIS ID');seen.add(id);
   let geometry;if(kind==='point')geometry={type:'Point',coordinates:point([g?.x,g?.y])};
   else {if(!Array.isArray(g?.paths)||!g.paths.length||g.paths.some(p=>!Array.isArray(p)||p.length<2))throw Error('Invalid GIS paths');const parts=g.paths.map(r=>r.map(point));geometry=parts.length===1?{type:'LineString',coordinates:parts[0]}:{type:'MultiLineString',coordinates:parts};}
   features.push({type:'Feature',properties:p,geometry});
  }
 }
 return {type:'FeatureCollection',features,metadata:{sourceId:url,outputCrs:'EPSG:4326',complete:true,featureCount:count,fetchedAt:new Date().toISOString()}};
}
