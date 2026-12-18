// Official TriMet schedule references checked 2026-11-28. No live arrivals or timetable cached.
export const roseQuarter=Object.freeze({id:'pdx-rose-quarter',name:'Rose Quarter Transit Center',address:'1091 N Williams Ave, Portland, OR, USA',source:'https://www.trimet.org/transitcenters/rosequarter.htm',verifiedFeatures:Object.freeze(['Mobility device accessibility','Bicycle racks and lockers','Ticket vending machine','MAX arrival countdown sign']),rail:Object.freeze(['Blue','Green','Red','Yellow (nearby Interstate station)']),directBus:Object.freeze(['4','8','44','77']),nearbyBus:Object.freeze(['17','35','40','C-TRAN']),stopIds:Object.freeze(['8340','8377','11507','11508']),geometryVerified:false,deviceReviewed:false});
export const line6=Object.freeze({id:'pdx-bus-6',number:'6',name:'Martin Luther King Jr Blvd',source:'https://trimet.org/schedules/r006.htm',routeSource:'https://trimet.org/schedules/r006text.htm',scheduleSource:'https://trimet.org/schedules/preview/w/t1006_0.htm',scheduleEffective:'2026-11-29',status:'simulation',scheduleStatus:'not-connected',fullRoute:false,keyStopSample:true,directions:Object.freeze(['Portland City Center','Jantzen Beach']),stops:Object.freeze([
 {id:'goose-hollow',name:'SW 18th & Goose Hollow MAX Station',street:'SW 18th Ave',northbound:'1114',southbound:'1114',verifiedStopId:true},
 {id:'grand-holladay',name:'NE Grand & Holladay',street:'NE Grand Ave',northbound:'2175',southbound:null,verifiedStopId:true},
 {id:'alberta',name:'NE M L King & Alberta',street:'NE Alberta St',northbound:'5890',southbound:'5889',verifiedStopId:true,hqLink:'../../?stop=alberta'},
 {id:'jubitz',name:'N Vancouver Way & Jubitz',street:'N Vancouver Way',northbound:'13635',southbound:'13643',verifiedStopId:true},
 {id:'jantzen-beach',name:'Jantzen Beach Main Stop',street:'N Center Ave',northbound:'1026',southbound:'1026',verifiedStopId:true}
].map(Object.freeze))});
export function transitLinks(query=''){
 const q=String(query).toLowerCase().trim();return [
 {name:roseQuarter.name,description:'MAX transfers · official transit center details',url:'?rail=red&station=rose-quarter-tc',terms:'rose quarter max rail bus moda center'},
 {name:'Interstate/Rose Quarter',description:'Yellow Line station',url:'?rail=yellow&station=interstate-rose-quarter',terms:'rose quarter max yellow rail'},
 {name:'MLK–MAX corridor review',description:'Source-based N Prescott and N Killingsworth stop and pedestrian geometry review; not a playable route yet',url:'./portland/mlk-max-review.html',terms:'max yellow rail station prescott killingsworth mlk sidewalk walking pedestrian'},
 {name:'Line 6 — MLK bus',description:'Compressed passenger simulation · selected official schedule timepoints',url:'./portland/bus/',terms:'bus trimet mlk martin luther king alberta jubitz jantzen beach'}
 ].filter(r=>!q||q.split(/\s+/).every(t=>(r.name+' '+r.terms).toLowerCase().includes(t)));
}
