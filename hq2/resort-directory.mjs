// Public operator directory checked 2026-12-10. Names identify reference venues;
// all scene dimensions, placements and furnishings are independent 1AGE concepts.
const root='https://mgmnationalharbor.mgmresorts.com/en/';
export const resortSources=Object.freeze({overview:root+'contact-us.html',retail:root+'amenities/retail.html',market:root+'restaurants/national-market.html',amenities:root+'amenities.html',theater:root+'entertainment/plan-your-visit.html'});
const entry=(id,title,description,source)=>Object.freeze({id,title,description,source});
export const resortDirectory=Object.freeze([
 entry('market','National Market','Public dining hall reference. Original counters and seating; no actual menu or orders.',resortSources.market),
 entry('bento','Bento','Japanese food counter reference.',resortSources.market),
 entry('noodle','Noodle Bar','Noodle counter reference.',resortSources.market),
 entry('zizi','Zizi’s Pizza','Pizza counter reference.',resortSources.market),
 entry('bread','Bread + Butter','Casual American dining reference.',resortSources.market),
 entry('harbor','Harbor Provisions','Seafood counter reference.',resortSources.market),
 entry('essentials','Essentials','Travel essentials store reference.',resortSources.retail),
 entry('mcm','MCM','Leather accessories store reference.',resortSources.retail),
 entry('shyft','SHYFT','Sneakers and apparel store reference.',resortSources.retail),
 entry('specs','Specs','Eyewear store reference.',resortSources.retail),
 entry('conservatory','Conservatory','Public floral and art exhibit reference; original arrangement.',resortSources.amenities),
 entry('theater','The Theater','Public entertainment lobby concept; no actual performance or ticket sales.',resortSources.theater),
 entry('hotel','Hotel reception','Original guest reception concept; no reservations.',resortSources.overview),
 entry('wellness','Spa & fitness','Public reception concept; no appointments or private treatment rooms.',resortSources.amenities),
 entry('gaming','Gaming lounge','Original free-play blackjack, roulette predictions, reel matching and four poker showdown formats. No bets, prizes or gaming service.',resortSources.overview)
]);
export const resortReference=id=>resortDirectory.find(x=>x.id===id);
export const resortBounds=Object.freeze([-22,22,-30,30]);
// All zones share one scene and one continuous floor, with an unobstructed central concourse.
export const resortZones=Object.freeze([
 {id:'market',x:-13,z:-17,w:15,d:17},
 {id:'retail',x:13,z:2,w:15,d:24},
 {id:'conservatory',x:0,z:-20,w:10,d:14},
 {id:'hotel',x:-13,z:19,w:15,d:13},
 {id:'theater',x:13,z:-20,w:15,d:13},
 {id:'wellness',x:13,z:21,w:15,d:12},
 {id:'gaming',x:-13,z:2,w:15,d:13}
].map(Object.freeze));
export function resortClear(x,z,blocks,bounds=resortBounds){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 const [l,r,t,b]=bounds;return x>l+.32&&x<r-.32&&z>t+.32&&z<b-.32&&!blocks.some(([a,c,d,e])=>x>=a&&x<=c&&z>=d&&z<=e);
}
