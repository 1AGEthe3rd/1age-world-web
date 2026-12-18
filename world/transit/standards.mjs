// A global station quality contract. Verified features and illustrative fixtures
// are deliberately separate. No geographic or real-time claim from a prototype.
export const transitRealismStandard=Object.freeze({
 modes:Object.freeze(['metro','light-rail','commuter-rail','streetcar','bus','airport']),
 requiredReview:Object.freeze(['geographic footprint','entrances and exits','platform or bay geometry','track and overhead infrastructure','step-free access','shelters and materials','tactile paving','seating','signage and route information','fare equipment where applicable','lighting','bicycle facilities where applicable','surrounding crossings and streets','vehicle interiors','boarding and alighting','verified schedule sources']),
 preserveSharedControls:true,requireSourceReview:true,requireDeviceReview:true,allowIllustrativePrototypes:true,
 liveArrivalRequiresFreshProvider:true,realFaresEnabled:false
});
export function transitDetailStatus(record){
 if(!record||record.geometryVerified!==true||record.deviceReviewed!==true)return 'prototype';
 const verified=new Set(record.reviewedFeatures??[]);
 return transitRealismStandard.requiredReview.every(k=>verified.has(k))?'release-review':'prototype';
}
