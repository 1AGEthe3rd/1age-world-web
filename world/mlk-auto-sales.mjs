// Official outbound actions, not a live inventory feed or booking integration.
export const mlkAutoSales=Object.freeze({id:'hq1-mlk-auto-sales',name:'MLK Auto Sales LLC',address:'7062 NE Martin Luther King Jr Blvd, Portland, OR 97211',phone:'503-477-4815',hours:'Monday–Saturday 10 AM–6 PM; Sunday by appointment',website:'https://www.mlkautosalesllc.com/',inventory:'https://www.mlkautosalesllc.com/view-inventory',testDrive:'https://www.mlkautosalesllc.com/schedule-test-drive',contact:'https://www.mlkautosalesllc.com/contact-us',reviewedDate:'2026-11-28',transactionsEnabled:false,merchantAuthorization:false,exteriorVerified:false});
export const mlkVehicleReferences=Object.freeze([
 {name:'2011 Dodge Charger R/T Max',category:'Sedan',fuel:'Gasoline',transmission:'Automatic',priceUSD:8995},
 {name:'2013 BMW 528i xDrive',category:'Sedan',fuel:'Gasoline',transmission:'Automatic',priceUSD:8495},
 {name:'2026 Tesla Model Y Long Range',category:'SUV',fuel:'Electric',transmission:'Automatic',priceUSD:52495},
 {name:'2015 Chevrolet Tahoe LTZ',category:'SUV',fuel:'Flex-fuel',transmission:'Automatic',priceUSD:12495},
 {name:'2017 FIAT 500 Pop',category:'Hatchback',fuel:'Gasoline',transmission:'Manual',priceUSD:6495}
].map(r=>Object.freeze({...r,source:mlkAutoSales.inventory,reviewedDate:mlkAutoSales.reviewedDate,availability:'confirm-with-dealer',virtualVehicleId:null})));
