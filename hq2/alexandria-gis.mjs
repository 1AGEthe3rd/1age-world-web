// Official City of Alexandria GIS corridor importer.
// Geometry remains in EPSG:3857 until an explicit local origin is supplied.
export const alexandriaGisSources=Object.freeze({
  roads:{
    id:'alexandria-roads-zoomed',
    url:'https://maps.alexandriava.gov/arcgis/rest/services/alxBasemapSimpleForCacheWm/MapServer/12',
    geometryType:'esriGeometryPolygon',
    fields:['OBJECTID','FACILITYID','FEATURE','SURFACE','NAMED','PARKING'],
    attribution:'City of Alexandria GIS'
  },
  buildings:{
    id:'alexandria-building-footprints',
    url:'https://geoportal.alexandriava.gov/server/rest/services/Building/MapServer/1',
    geometryType:'esriGeometryPolygon',
    fields:['OBJECTID','BNAME','BCAMPUS','BTYPE','BUSE','STORIES'],
    attribution:'City of Alexandria Planning and Zoning, GIS Division'
  }
});
function arcgisQueryUrl(layerUrl,params){
  const q=Object.entries(params).map(([key,value])=>encodeURIComponent(key)+'='+encodeURIComponent(String(value))).join('&');
  return layerUrl.replace(/\/$/,'')+'/query?'+q;
}
async function readJson(fetcher,url){
  const response=await fetcher(url);
  if(!response||response.ok===false)throw new Error('Alexandria GIS request failed');
  const body=await response.json();
  if(body?.error)throw new Error('Alexandria GIS service returned an error');
  return body;
}
function validBounds(bounds){
  return Array.isArray(bounds)&&bounds.length===4&&bounds.every(Number.isFinite)&&bounds[0]<bounds[2]&&bounds[1]<bounds[3];
}
function validGeometry(geometry){
  if(!geometry||typeof geometry!=='object')return false;
  if(geometry.type==='Polygon')return Array.isArray(geometry.coordinates)&&geometry.coordinates.length>0&&geometry.coordinates.every(r=>Array.isArray(r)&&r.length>=4&&r.every(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite)));
  if(geometry.type==='MultiPolygon')return Array.isArray(geometry.coordinates)&&geometry.coordinates.length>0;
  if(geometry.type==='LineString')return Array.isArray(geometry.coordinates)&&geometry.coordinates.length>=2&&geometry.coordinates.every(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite));
  if(geometry.type==='MultiLineString')return Array.isArray(geometry.coordinates)&&geometry.coordinates.length>0;
  return false;
}
export function projectAlexandriaGeometry(geometry,origin){
  if(!validGeometry(geometry)||!origin||!Number.isFinite(origin.x)||!Number.isFinite(origin.y))return null;
  const point=p=>[p[0]-origin.x,origin.y-p[1],...(p.length>2?[p[2]]:[])];
  const map=coords=>Array.isArray(coords)&&coords.length?Array.isArray(coords[0])&&typeof coords[0][0]==='number'?coords.map(point):coords.map(map):coords;
  return {type:geometry.type,coordinates:map(geometry.coordinates)};
}
export async function fetchAlexandriaLayer(layer,fetcher=fetch,{bounds,batchSize=100,maxFeatures=5000}={}){
  if(!layer?.url||!validBounds(bounds))throw new TypeError('A GIS layer and valid EPSG:3857 bounds are required');
  if(!Number.isInteger(batchSize)||batchSize<1||batchSize>500)throw new RangeError('batchSize must be 1–500');
  if(!Number.isInteger(maxFeatures)||maxFeatures<1)throw new RangeError('maxFeatures must be positive');
  const geometry=JSON.stringify({xmin:bounds[0],ymin:bounds[1],xmax:bounds[2],ymax:bounds[3],spatialReference:{wkid:3857}});
  const common={where:'1=1',geometry,geometryType:'esriGeometryEnvelope',spatialRel:'esriSpatialRelIntersects',inSR:'3857',outSR:'3857',returnGeometry:'true'};
  const idsBody=await readJson(fetcher,arcgisQueryUrl(layer.url,{...common,returnIdsOnly:'true',returnCountOnly:'false',f:'json'}));
  const ids=idsBody.objectIds;
  if(!Array.isArray(ids))throw new Error('Alexandria GIS did not return an object ID list');
  if(ids.length>maxFeatures)throw new RangeError('Corridor exceeds maxFeatures; request a smaller geographic window');
  const unique=new Set(ids);
  if(unique.size!==ids.length)throw new Error('Alexandria GIS returned duplicate object IDs');
  const features=[];
  for(let i=0;i<ids.length;i+=batchSize){
    const batch=ids.slice(i,i+batchSize);
    const body=await readJson(fetcher,arcgisQueryUrl(layer.url,{...common,objectIds:batch.join(','),outFields:(layer.fields||['*']).join(','),f:'geojson'}));
    if(body.type!=='FeatureCollection'||!Array.isArray(body.features))throw new Error('Alexandria GIS returned invalid GeoJSON');
    for(const feature of body.features){
      if(!feature||!Number.isInteger(Number(feature.id??feature.properties?.OBJECTID))||!validGeometry(feature.geometry))throw new Error('Alexandria GIS feature failed geometry or ID validation');
      if(!batch.includes(Number(feature.id??feature.properties?.OBJECTID)))throw new Error('Alexandria GIS returned an unexpected feature');
      features.push({...feature,properties:{...(feature.properties||{}),_source:layer.id}});
    }
  }
  const returned=features.map(f=>Number(f.id??f.properties?.OBJECTID));
  if(returned.length!==ids.length||new Set(returned).size!==ids.length||ids.some(id=>!returned.includes(Number(id))))throw new Error('Alexandria GIS response was incomplete or duplicated');
  features.sort((a,b)=>Number(a.id??a.properties.OBJECTID)-Number(b.id??b.properties.OBJECTID));
  return {type:'FeatureCollection',features,metadata:{source:layer.id,attribution:layer.attribution,spatialReference:3857,featureCount:features.length,bounds:bounds.slice()}};
}
export async function fetchAlexandriaCorridor({fetcher=fetch,bounds,batchSize=100,maxFeatures=5000}={}){
  if(!validBounds(bounds))throw new TypeError('Valid EPSG:3857 bounds are required');
  const [roads,buildings]=await Promise.all([
    fetchAlexandriaLayer(alexandriaGisSources.roads,fetcher,{bounds,batchSize,maxFeatures}),
    fetchAlexandriaLayer(alexandriaGisSources.buildings,fetcher,{bounds,batchSize,maxFeatures})
  ]);
  return {roads,buildings,metadata:{city:'Alexandria, Virginia',spatialReference:3857,bounds:bounds.slice(),source:'City of Alexandria GIS',downloadedAt:null}};
}
