// USGS published volcano reference coordinates (rounded, not surveyed summit mesh vertices).
export const peaks=Object.freeze([
 Object.freeze({id:'hood',name:'Mount Hood',lon:-121.695,lat:45.374,elevationMeters:3426,source:'https://www.usgs.gov/volcanoes/mount-hood'}),
 Object.freeze({id:'st-helens',name:'Mount St. Helens',lon:-122.18,lat:46.2,elevationMeters:2539,source:'https://www.usgs.gov/volcanoes/mount-st.-helens'}),
 Object.freeze({id:'adams',name:'Mount Adams',lon:-121.49,lat:46.206,elevationMeters:3742,source:'https://www.usgs.gov/volcanoes/mount-adams'})
]);
const R=6371008.8,rad=Math.PI/180,deg=180/Math.PI;
export function geographicDirection(observer,peak){
 const {lat,lon}=observer;
 if(![lat,lon,peak.lat,peak.lon].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||Math.abs(peak.lat)>90||Math.abs(peak.lon)>180)throw Error('Invalid geographic coordinate');
 const a=lat*rad,b=peak.lat*rad,d=(peak.lon-lon)*rad;
 const hav=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(d/2)**2;
 const distanceMeters=2*R*Math.asin(Math.sqrt(Math.max(0,Math.min(1,hav))));
 if(distanceMeters<1)throw Error('Coincident observer and peak');
 const bearingDegrees=(Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))*deg+360)%360;
 const theta=distanceMeters/R;
 // Spherical curvature only, no atmospheric refraction. Elevations must share a datum.
 const h=observer.elevationMeters;
 const elevationDegrees=Number.isFinite(h)&&Number.isFinite(peak.elevationMeters)?Math.atan2((R+peak.elevationMeters)*Math.cos(theta)-(R+h),(R+peak.elevationMeters)*Math.sin(theta))*deg:null;
 return {id:peak.id,bearingDegrees,distanceMeters,elevationDegrees,visibility:'unverified'};
}
export function mountainReferences(observer){return peaks.map(p=>({...p,...geographicDirection(observer,p)}));}
// Input visibility and terrain evidence must come from the world engine; never assume clear weather or line of sight.
export function mountainVisibility({distanceMeters,weatherVisibilityMeters,terrainLineOfSight,localOcclusion}){
 if(!Number.isFinite(distanceMeters)||distanceMeters<=0)return 'unverified';
 if(localOcclusion===true||terrainLineOfSight===false)return 'occluded';
 if(Number.isFinite(weatherVisibilityMeters)&&weatherVisibilityMeters<distanceMeters)return 'weather-limited';
 if(terrainLineOfSight===true&&localOcclusion===false&&Number.isFinite(weatherVisibilityMeters)&&weatherVisibilityMeters>=distanceMeters)return 'eligible-for-rendering';
 return 'unverified';
}
