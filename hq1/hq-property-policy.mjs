// Headquarters property-control policy shared across all 1AGE HQ locations.
// Applies to HQ-controlled parcels and spaces, not every independent business in a surrounding neighborhood.
export const hqPropertyPolicy=Object.freeze({
 id:'1age-headquarters-property-policy-001',
 scope:'all-headquarters',
 headquarters:Object.freeze(['HQ1','HQ2','HQ3','future-HQ']),
 control:'reserved-for-1age',
 permittedOccupants:'1AGE-owned-or-explicitly-authorized-in-house-ventures-only',
 outsideBusinessLeasing:false,
 outsideBusinessPurchase:false,
 outsideBusinessClaims:false,
 outsideBusinessTakeover:false,
 neighborhoodBusinessesRemainIndependent:true,
 virtualPresenceDoesNotProveRealWorldOwnership:true
});

export const hqReservedProperties=Object.freeze([
 Object.freeze({id:'hq1-northleftchef-5601',headquarters:'HQ1',name:'NorthLeftChef — planned in-house destination',address:'5601 NE Martin Luther King Jr Blvd, Portland, OR 97211',venture:'NorthLeftChef',propertyControl:'reserved-for-1AGE-in-house-use',virtualStatus:'planned-destination',realWorldStatus:'acquisition-pending',outsideCommercialListing:false,notes:'Founder-designated HQ1 target. Physical availability, ownership, suite identity, permitted use, and acquisition terms require direct verification.'})
]);
