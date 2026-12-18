// A provider permission decision must come from a reviewed source or trusted adapter.
// Never trust a video ID or authorization flag supplied through URL parameters.
export const mediaKinds=Object.freeze(['Live','Full Game','Replay','Highlights','Upcoming','External Viewing','Unavailable']);
const videoId=/^[A-Za-z0-9_-]{11}$/;
const officialHosts=new Set(['www.nba.com','www.nhl.com','www.youtube.com','youtube.com','youtu.be','www.portland.gov','www.rosequarter.com','portlandraceway.com','www.portlandraceway.com']);
export function safeSource(url){
 try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&officialHosts.has(u.hostname)?u.href:null;}catch{return null;}
}
export function playbackDecision(asset){
 const external=asset?.official===true?safeSource(asset.sourceUrl):null;
 if(!external||!mediaKinds.includes(asset.kind)||asset.kind==='Unavailable'||asset.kind==='Upcoming')return {mode:'unavailable',url:null};
 if(asset.provider==='youtube'&&asset.permission==='embed-approved'&&asset.embeddingVerified===true&&asset.publicFree===true&&asset.restricted!==true&&typeof asset.videoId==='string'&&videoId.test(asset.videoId)){
   const u=new URL(external);
   const id=u.hostname==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com'].includes(u.hostname)&&u.pathname==='/watch'?u.searchParams.get('v'):null;
   if(id===asset.videoId)return {mode:'embed',url:'https://www.youtube.com/embed/'+asset.videoId+'?autoplay=0&controls=1&playsinline=1',external};
 }
 return {mode:'external',url:external};
}
export function datedAssets(assets,venueId){
 return assets.filter(a=>a.venueId===venueId&&/^\d{4}-\d{2}-\d{2}$/.test(a.eventDate)).sort((a,b)=>b.eventDate.localeCompare(a.eventDate));
}
