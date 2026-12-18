// WGS84 local tangent plane; east +x, north -z, up +y. No distance compression.
const A=6378137,E2=0.0066943799901413165,R=Math.PI/180;
function ecef(lat,lon,h){const p=lat*R,l=lon*R,n=A/Math.sqrt(1-E2*Math.sin(p)**2);return [(n+h)*Math.cos(p)*Math.cos(l),(n+h)*Math.cos(p)*Math.sin(l),(n*(1-E2)+h)*Math.sin(p)];}
export function createGeographicFrame({latitude,longitude,height=0,tileSize=320}){
 if(![latitude,longitude,height,tileSize].every(Number.isFinite)||Math.abs(latitude)>90||Math.abs(longitude)>180||tileSize<=0)throw Error('Invalid geographic frame');
 const p=latitude*R,l=longitude*R,o=ecef(latitude,longitude,height);
 function project(lat,lon,h){if(![lat,lon,h].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Invalid source coordinates or elevation');const q=ecef(lat,lon,h),[a,b,c]=q.map((v,i)=>v-o[i]);return {x:-Math.sin(l)*a+Math.cos(l)*b,y:Math.cos(p)*Math.cos(l)*a+Math.cos(p)*Math.sin(l)*b+Math.sin(p)*c,z:Math.sin(p)*Math.cos(l)*a+Math.sin(p)*Math.sin(l)*b-Math.cos(p)*c};}
 return {project,tile:(x,z)=>[Math.floor(x/tileSize),Math.floor(z/tileSize)]};
}
