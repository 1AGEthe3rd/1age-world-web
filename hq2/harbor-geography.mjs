// Shared real-world anchors; graph links express planned infrastructure, not simulated trips.
import {geographicAnchors,anchorPoint} from './geographic-anchors.mjs';
export const harborDistricts=Object.freeze([
 {id:'maryland-waterfront',name:'National Harbor waterfront',jurisdiction:'Maryland',places:['national-harbor','harbor-capital-wheel','harbor-marina','harbor-gaylord']},
 {id:'maryland-upland',name:'MGM and Tanger resort district',jurisdiction:'Maryland',places:['mgm-national-harbor','harbor-tanger']},
 {id:'virginia-waterfront',name:'Alexandria waterfront',jurisdiction:'Virginia',places:['old-town-alexandria','jones-point-park','king-street-metro']},
 {id:'potomac-crossing',name:'Potomac River crossing',jurisdiction:'MD / DC / VA region',places:['woodrow-wilson-bridge']}
].map(d=>Object.freeze({...d,places:Object.freeze(d.places)})));
const connection=(from,to,mode,source)=>Object.freeze({from,to,mode,source,status:'planned'});
export const harborConnections=Object.freeze([
 connection('national-harbor','mgm-national-harbor','road','https://www.nationalharbor.com/about/getting-here/'),
 connection('mgm-national-harbor','harbor-tanger','road','https://www.nationalharbor.com/about/getting-here/'),
 connection('national-harbor','woodrow-wilson-bridge','road','https://www.nationalharbor.com/about/getting-here/'),
 connection('woodrow-wilson-bridge','jones-point-park','regional crossing and trail','https://www.pgparks.com/parks_trails/woodrow-wilson-bridge-trail'),
 connection('jones-point-park','old-town-alexandria','waterfront trail','https://www.nps.gov/gwmp/planyourvisit/jonespoint.htm'),
 connection('old-town-alexandria','king-street-metro','street and trolley corridor','https://www.alexandriava.gov/Marina'),
 connection('national-harbor','harbor-gaylord','waterfront promenade','https://www.nationalharbor.com/directory/harbor-trail/'),
 connection('national-harbor','harbor-marina','waterfront walk','https://www.nationalharbor.com/directory/national-harbor-marina/'),
 connection('harbor-marina','old-town-alexandria','water taxi','https://www.nationalharbor.com/directory/city-cruises/')
]);
export const harborIds=Object.freeze(harborDistricts.flatMap(d=>d.places));
export function harborReference(id){
 if(!harborIds.includes(id))return null;
 const a=geographicAnchors[id],point=anchorPoint(id);
 return {latitude:a.latitude,longitude:a.longitude,point,source:a.source,quality:a.quality};
}
export function harborLinks(id){return harborConnections.filter(c=>c.from===id||c.to===id);}
