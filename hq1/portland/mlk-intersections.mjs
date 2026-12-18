// Build 027 — determine which intersection corner contains an address point.
// Uses City centerline geometry; this is not a doorway or legal frontage determination.
const clean=value=>String(value??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const props=feature=>feature?.properties??feature?.attributes??{};
function lines(geometry){
 if(!geometry)return [];
 if(geometry.type==='LineString')return [geometry.coordinates??[]];
 if(geometry.type==='MultiLineString')return geometry.coordinates??[];
 if(Array.isArray(geometry.paths))return geometry.paths;
 return [];
}
function pointOf(feature){
 const g=feature?.geometry;
 if(g?.type==='Point'&&Array.isArray(g.coordinates))return {lon:Number(g.coordinates[0]),lat:Number(g.coordinates[1])};
 if(Number.isFinite(g?.x)&&Number.isFinite(g?.y))return {lon:Number(g.x),lat:Number(g.y)};
 return null;
}
function local(point,origin){
 const cos=Math.cos(origin.lat*Math.PI/180);
 return {x:(point.lon-origin.lon)*111320*cos,y:(point.lat-origin.lat)*110540};
}
function segmentIntersection(a,b,c,d,origin){
 const A=local({lon:a[0],lat:a[1]},origin),B=local({lon:b[0],lat:b[1]},origin);
 const C=local({lon:c[0],lat:c[1]},origin),D=local({lon:d[0],lat:d[1]},origin);
 const rx=B.x-A.x,ry=B.y-A.y,sx=D.x-C.x,sy=D.y-C.y;
 const denominator=rx*sy-ry*sx;
 if(Math.abs(denominator)<1e-8)return null;
 const qpx=C.x-A.x,qpy=C.y-A.y;
 const t=(qpx*sy-qpy*sx)/denominator,u=(qpx*ry-qpy*rx)/denominator;
 if(t< -1e-6||t>1+1e-6||u< -1e-6||u>1+1e-6)return null;
 const x=A.x+t*rx,y=A.y+t*ry,cos=Math.cos(origin.lat*Math.PI/180);
 return {lon:origin.lon+x/(111320*cos),lat:origin.lat+y/110540};
}
function isMlk(feature){
 const p=props(feature),name=clean(p.STREETNAME??p.FULL_NAME??p.NAME),prefix=clean(p.PREFIX??p.STR_PREDIR),type=clean(p.FTYPE??'');
 return (!prefix||prefix==='NE')&&(name.includes('MARTINLUTHERKING')||name==='MLK')&&(!type||type==='BLVD'||type==='BOULEVARD');
}
function matchesCrossStreet(feature,parsed){
 const p=props(feature),name=clean(p.STREETNAME??p.FULL_NAME??p.NAME),prefix=clean(p.PREFIX??p.STR_PREDIR),type=clean(p.FTYPE??'');
 if(!parsed?.streetName||parsed.isMlk||!name.includes(parsed.streetName))return false;
 if(parsed.prefix&&prefix&&prefix!==parsed.prefix)return false;
 if(parsed.streetType&&type&&type!==parsed.streetType)return false;
 return !isMlk(feature);
}
export function classifyIntersectionCorner(point,intersection,{axisToleranceMeters=2,maxDistanceMeters=50}={}){
 if(!point||!intersection||![point.lon,point.lat,intersection.lon,intersection.lat].every(Number.isFinite))return Object.freeze({quadrant:'unknown',confidence:'unresolved',distanceMeters:null});
 const delta=local(point,intersection),distance=Math.hypot(delta.x,delta.y);
 if(distance>maxDistanceMeters)return Object.freeze({quadrant:'unknown',confidence:'outside-intersection-corner-radius',distanceMeters:Number(distance.toFixed(2))});
 const eastWest=Math.abs(delta.x)<=axisToleranceMeters?null:(delta.x>0?'east':'west');
 const northSouth=Math.abs(delta.y)<=axisToleranceMeters?null:(delta.y>0?'north':'south');
 if(!eastWest||!northSouth)return Object.freeze({quadrant:'unknown',confidence:'address-point-near-intersection-axis',distanceMeters:Number(distance.toFixed(2)),eastWest,northSouth});
 return Object.freeze({quadrant:(northSouth==='north'?'N':'S')+(eastWest==='east'?'E':'W'),confidence:'address-point-quadrant-relative-to-city-centerline-intersection',distanceMeters:Number(distance.toFixed(2)),eastWest,northSouth});
}
export function findNearestMlkIntersection(point,centerlines,parsedAddress,{maxDistanceMeters=50}={}){
 if(!point||!Array.isArray(centerlines))return null;
 const mlkLines=centerlines.filter(isMlk),crossLines=centerlines.filter(feature=>parsedAddress?.isMlk? !isMlk(feature):matchesCrossStreet(feature,parsedAddress));
 let best=null;
 for(const mlk of mlkLines)for(const cross of crossLines){
  const mlkProps=props(mlk),crossProps=props(cross);
  for(const mlkLine of lines(mlk.geometry))for(const crossLine of lines(cross.geometry)){
   for(let i=1;i<mlkLine.length;i++)for(let j=1;j<crossLine.length;j++){
    const intersection=segmentIntersection(mlkLine[i-1],mlkLine[i],crossLine[j-1],crossLine[j],point);
    if(!intersection)continue;
    const distance=Math.hypot(local(point,intersection).x,local(point,intersection).y);
    if(distance>maxDistanceMeters)continue;
    if(!best||distance<best.distanceMeters)best={
     coordinates:[Number(intersection.lon.toFixed(7)),Number(intersection.lat.toFixed(7))],
     distanceMeters:Number(distance.toFixed(2)),
     mlkCenterlineId:mlkProps.OBJECTID??mlkProps.LOCALID??null,
     crossStreetCenterlineId:crossProps.OBJECTID??crossProps.LOCALID??null,
     crossStreetName:String(crossProps.FULL_NAME??crossProps.STREETNAME??'').trim()
    };
   }
  }
 }
 return best?Object.freeze(best):null;
}
export function classifyMlkIntersectionCorner(point,centerlines,parsedAddress,options={}){
 const intersection=findNearestMlkIntersection(point,centerlines,parsedAddress,options);
 if(!intersection)return Object.freeze({cornerQuadrant:'unknown',cornerConfidence:'no-nearby-centerline-intersection',intersection:null});
 const corner=classifyIntersectionCorner(point,{lon:intersection.coordinates[0],lat:intersection.coordinates[1]},options);
 return Object.freeze({cornerQuadrant:corner.quadrant,cornerConfidence:corner.confidence,cornerDistanceMeters:corner.distanceMeters,intersection});
}
