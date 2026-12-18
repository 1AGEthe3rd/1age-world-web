// Portland's playable district is a compressed local scene, not a WGS84/UTM map.
// Do not overlay regional GIS records or fabricate a transform to this scene.
import {neighborhood,javanVenue,openhausRadioVenue} from '../venues.mjs';
export function sceneRoad(x,z,w,d){
 if(![x,z,w,d].every(Number.isFinite)||w<=0||d<=0)return null;
 return {kind:'primary',width:Math.min(w,d),points:w>=d?[[x-w/2,z],[x+w/2,z]]:[[x,z-d/2],[x,z+d/2]],preview:true};
}
export function sceneFootprint(b){
 if(!b||![b.x,b.z,b.w,b.d].every(Number.isFinite)||b.w<=0||b.d<=0)return null;
 const {x,z,w,d}=b;return {kind:'building',rings:[[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]]};
}
export function portlandMapLayer(roads,footprints){
 const markers=[...neighborhood.venues,javanVenue,openhausRadioVenue].flatMap(v=>{
  const doors=v.entrances??[v.entrance];return doors.filter(d=>d&&Number.isFinite(d.x)&&Number.isFinite(d.z)).map(d=>({point:[d.x,d.z],label:v.name+(d.id?' · '+d.id:'')}));
 });
 return {roads:roads.filter(Boolean),polygons:footprints.map(sceneFootprint).filter(Boolean),markers};
}
export function portlandPlayerPose(vehicle,walking,yaw){
 if(vehicle&&[vehicle.x,vehicle.z,vehicle.heading].every(Number.isFinite))return {x:vehicle.x,z:vehicle.z,heading:vehicle.heading,forward:'negative-z'};
 if(walking&&[walking.x,walking.z,yaw].every(Number.isFinite))return {x:walking.x,z:walking.z,heading:yaw,forward:'negative-z'};
 return null;
}
