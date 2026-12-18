// One regional observation and solar clock per metro area; no invented live readings.
export const weatherRegions=Object.freeze({
 dc:Object.freeze({station:'KDCA',latitude:38.86,longitude:-76.99,timeZone:'America/New_York'}),
 portland:Object.freeze({station:'KPDX',latitude:45.56,longitude:-122.67,timeZone:'America/Los_Angeles'})
});
export function weatherPreview(search=''){
 const value=new URLSearchParams(search).get('weatherPreview');
 return ['rain','clear','snow','cloud'].includes(value)?value:null;
}
export function isOutdoorHarbor(zone){return ['waterfront','arrival','alexandria','alexandriaStation'].includes(zone);}
export function withWeatherPreview(url,search=''){
 const preview=weatherPreview(search);
 if(!preview)return url;
 const [path,hash]=url.split('#'),sep=path.includes('?')?'&':'?';
 return path+sep+'weatherPreview='+encodeURIComponent(preview)+(hash?'#'+hash:'');
}

// Compressed demo uses endpoint observations only; never claim en-route aviation weather.
export function airportWeatherRegion(origin,destination,phase){
 const key=['Descent','Arrival','Arrived'].includes(phase)?destination:origin;
 return key==='dca'?weatherRegions.dc:weatherRegions.portland;
}
export function airportParticleAllowed(origin,aboard,x,y,z){
 if(aboard)return Math.abs(x)>2.2||Math.abs(z)>11;
 // Generous sheltered bounds include the virtual terminal walls and roof.
 return Math.abs(x)>14.4||z<-(origin==='dca'?28:26)||z>(origin==='dca'?37:26);
}
