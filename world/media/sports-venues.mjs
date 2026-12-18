// Geographic directory only. No fake arena placement, current schedule or partnership.
export const sportingVenues=Object.freeze([
 {id:'portland-moda-center',city:'Portland',name:'Moda Center',sports:['Basketball'],teams:['Portland Trail Blazers'],address:'One Center Court, Portland, OR 97227',prototype:'world/arena/?venue=portland-moda-center',website:'https://www.rosequarter.com/plan-your-visit/directions-transportation',sources:[{label:'Official Trail Blazers video',url:'https://www.nba.com/blazers/videos'},{label:'Official game schedule',url:'https://www.nba.com/blazers/schedule'},{label:'Official team site',url:'https://www.nba.com/blazers/'}]},
 {id:'portland-providence-park',city:'Portland',name:'Providence Park',sports:['Soccer'],teams:['Portland Timbers','Portland Thorns'],website:'https://www.portland.gov/venues/providence-park',sources:[]},
 {id:'portland-pir',city:'Portland',name:'Portland International Raceway',sports:['Motorsport'],teams:[],website:'https://portlandraceway.com/',sources:[{label:'Official event calendar and track information',url:'https://portlandraceway.com/'},{label:'Official track map',url:'https://portlandraceway.com/?/fan_guide/track_map'}],prototype:'hq1/portland/pir/',seasonalConcept:'Neon holiday circuit inspired by Winter Wonderland; no official event replica or sponsorship implied'},
 {id:'dc-capital-one-arena',city:'Washington, D.C.',name:'Capital One Arena',sports:['Basketball','Hockey'],teams:['Washington Wizards','Washington Capitals'],website:null,sources:[{label:'Official Wizards YouTube',url:'https://www.youtube.com/channel/UChvzoBPvORuNGtHTMzjUsIQ'},{label:'Official Capitals video',url:'https://www.nhl.com/capitals/video/'}]},
 {id:'dc-nationals-park',city:'Washington, D.C.',name:'Nationals Park',sports:['Baseball'],teams:['Washington Nationals'],website:null,sources:[]},
 {id:'dc-audi-field',city:'Washington, D.C.',name:'Audi Field',sports:['Soccer'],teams:[],website:null,sources:[]}
].map(v=>Object.freeze({...v,sports:Object.freeze(v.sports),teams:Object.freeze(v.teams),sources:Object.freeze(v.sources.map(Object.freeze)),geometryStatus:v.prototype?'schematic-prototype':'planned',partnership:false,admissionUSD:0})));
export function findSportingVenues(city,query=''){
 const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
 return sportingVenues.filter(v=>v.city===city&&terms.every(t=>[v.name,...v.teams,...v.sports].join(' ').toLowerCase().includes(t)));
}
// External link only: official game highlights; date is not a claim of current latest game.
export const mediaAssets=Object.freeze([Object.freeze({
 id:'blazers-2026-11-27-highlights',venueId:'portland-moda-center',title:'Trail Blazers vs Warriors — game highlights',eventDate:'2026-11-27',kind:'Highlights',provider:'nba',official:true,
 sourceUrl:'https://www.nba.com/blazers/videos/game-highlights-portland-trail-blazers-116-golden-state-warriors-94-nov-27-2026',permission:'external-only',embeddingVerified:false,reviewedDate:'2026-11-28'
})]);
