// OSM node 49749838, ways 6054214 and 397318515. Keep Census edges unchanged.
// Name override only at this corroborated junction, not along all Good Hope Rd.
export function junctionNames(node){
 if(node.id===55360055&&node.names.has('Good Hope Rd SE')&&node.names.has('M L King Jr Ave SE'))
  return ['Marion Barry Ave SE','Martin Luther King Jr Ave SE'];
 return [...node.names];
}
export function geographicPosition(project,[lon,lat],x,z){
 const east=project(lat,lon+.001,0).x*1000,south=project(lat+.001,lon,0).z*1000;
 for(let i=0;i<4;i++){
  const p=project(lat,lon,0);
  lon+=(x-p.x)/east;lat+=(z-p.z)/south;
 }
 return [lon,lat];
}
