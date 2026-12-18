// Separate real-world GIS reference from compressed virtual scene coordinates.
// Address point is not a measured plaza or AR anchor.
export const plazaSurvey=Object.freeze({
  id:'hq1-harry-jackson-plaza',
  reference:Object.freeze({address:'5020 NE Martin Luther King Jr Blvd',addressId:889233,buildingId:'1N1E23BB-22600-B1',latitude:45.55941969888543,longitude:-122.66112589804509,kind:'municipal-address-point'}),
  geometryStatus:'footage-informed-approximate',
  footage:Object.freeze(['IMG_1698.mp4','IMG_1699.mp4','IMG_1700.mp4','IMG_1701(1).mp4']),
  reviewEvidence:'references/2026-11-28-video-review.json',
  measurements:Object.freeze({plazaBoundary:null,curbRamps:null,doorWidth:null,memorialClearance:null,cameraBearings:null}),
  ar:Object.freeze({enabled:false,permission:'not-obtained',surveyAnchor:null,memorialExcluded:true}),
  foodCartLocations:Object.freeze([null,null])
});
export const plazaReviewViews=Object.freeze({
  'plaza-mlk':Object.freeze({position:[9.1,1.75,5.2],target:[21,1.65,4.8]}),
  'plaza-entry':Object.freeze({position:[15.05,1.75,4.1],target:[15.05,1.4,2.65]}),
  'plaza-open-area':Object.freeze({position:[23,2.0,7.8],target:[27,1.05,5.5]}),
  'plaza-intersection':Object.freeze({position:[-9.8,2.5,19.7],target:[20,2.0,4.5]})
});
