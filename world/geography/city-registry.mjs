// Shared public city identifiers; legacy HQ routes are city entries, not property destinations.
const cities=Object.freeze([
 Object.freeze({id:'us-or-portland',name:'Portland',region:'Oregon',countryCode:'US',timeZone:'America/Los_Angeles',airport:'PDX',hq:'HQ1',entry:'https://1age.space/hq1/',entryKind:'city'}),
 Object.freeze({id:'us-dc-washington',name:'Washington, D.C.',region:'District of Columbia',countryCode:'US',timeZone:'America/New_York',airport:'DCA',hq:'HQ2',entry:'https://1age.space/hq2/',entryKind:'city'})
]);
export function listCities(){return [...cities];}
export function cityById(id){return cities.find(c=>c.id===id)||null;}
export function publicCityConnection(property){
 const city=cityById(property?.cityId);
 if(!city||property.address?.countryCode!==city.countryCode||property.address?.region!==city.region)return null;
 return Object.freeze({propertyId:property.id,cityId:city.id,cityName:city.name,entry:city.entry,entryKind:'city',propertyArrival:null,buildingId:null,coordinates:null,representation:'unmapped'});
}
// A reviewed match must be supplied by a source pipeline, not inferred from similar names.
export function reviewGeographicCandidate(candidate){
 if(!candidate||!cityById(candidate.cityId)||typeof candidate.propertyId!=='string'||!/^place-[a-z0-9-]+$/.test(candidate.propertyId))return null;
 const coords=candidate.coordinates;
 if(!Array.isArray(coords)||coords.length!==2||!coords.every(Number.isFinite)||Math.abs(coords[0])>180||Math.abs(coords[1])>90)return null;
 if(typeof candidate.sourceFeatureId!=='string'||!candidate.sourceFeatureId.trim()||typeof candidate.sourceId!=='string'||!candidate.sourceId.trim()||!['public-building','public-address'].includes(candidate.featureKind))return null;
 // Candidate only; no automatic approval, geometry, navigation or occupancy.
 return Object.freeze({propertyId:candidate.propertyId,cityId:candidate.cityId,coordinates:Object.freeze([...coords]),sourceId:candidate.sourceId,sourceFeatureId:candidate.sourceFeatureId,featureKind:candidate.featureKind,status:'requires-human-review',propertyArrival:null});
}
