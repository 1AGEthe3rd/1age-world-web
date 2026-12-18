// Illustrative fixtures fitted to existing compressed platform bounds.
// Rose Quarter amenity types confirmed by TriMet; exact placement not surveyed.
export function buildStationFixtures({box,sign,group,z,name,rose=false}){
 const at=(x,y,d,w,h,l,c)=>box(group,x,y,z+d,w,h,l,c);
 // Shelter supports, rear panel, bench backs, bins, low platform edge studs.
 for(const d of [-5,5]){at(-5.72,1.83,d,.12,3.5,.12,'#4a585b');at(-5.4,1.02,d,.08,.72,2.4,'#727a76');at(-5.15,.38,d,.13,.75,.13,'#434b49');}
 at(-5.92,1.2,0,.12,2.2,9.2,'#91a8ad');
 at(-5.3,.48,10,.48,.96,.52,'#43514e');at(-5.3,.97,10,.55,.08,.55,'#63716b');
 for(let d=-14;d<=14;d+=.4)at(-1.72,.031,d,.13,.027,.12,'#c9a34a');
 // Outside of the center boarding path, at the back of the platform.
 at(-5.4,.85,-10,.42,1.7,.62,'#59666a');at(-5.15,1.16,-10,.06,.47,.40,'#253746');at(-5.11,.65,-10,.05,.11,.22,'#c1c9c9');
 sign(group,'Tickets',-4.9,2.02,z-10);
 at(-5.5,1.9,9,.13,3.8,.13,'#616c70');at(-5.5,3.84,9,.50,.12,.4,'#dfe4dc');
 sign(group,rose?'Arrivals · official source':'Station information',-4.0,2.88,z+7);
 if(rose){for(const d of [10.8,12.2,13.6]){at(-5.5,.35,d,.09,.7,.09,'#667275');at(-5.15,.69,d,.7,.10,.09,'#667275');}}
}
