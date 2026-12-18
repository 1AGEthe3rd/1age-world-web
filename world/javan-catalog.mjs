// Manually reviewed, factual dealer listing references. No merchant feed or authorization.
export const javanDealer=Object.freeze({name:'Javan Imports',website:'https://www.javan-imports.com/',address:'4545 NE Martin Luther King Jr Blvd, Portland, OR 97211',phone:'503-974-4784',hours:'Tuesday–Saturday, 11 AM–5 PM',checkedDate:'2026-11-28',contact:'https://www.javan-imports.com/contact',catalog:'https://www.javan-imports.com/catalog',sourcing:'https://www.javan-imports.com/find-me-one',upgrades:'https://www.javan-imports.com/build'});
export const javanReferences=Object.freeze([
  {stockId:'328',name:'1997 Toyota HiAce',category:'Vans',trim:'Super Custom G Triple Moonroof',drive:'4WD',transmission:'Automatic',engine:'3.0L diesel',miles:113199,priceUSD:22900,path:'/stock/toyota-hiace/328'},
  {stockId:'J17',name:'1992 Mitsubishi Delica',category:'Vans',trim:'Starwagon GLX Crystal Literoof',drive:'2WD',transmission:'Automatic',engine:'2.5L diesel',miles:52000,priceUSD:15500,path:'/stock/mitsubishi-delica-starwagon-crystal-literoof/j17'},
  {stockId:'162',name:'1998 Toyota Dyna Towtruck',category:'Trucks',trim:'TECS Rollback',drive:'2WD',transmission:'Manual',engine:'4.1L diesel',miles:25000,priceUSD:25900,path:'/stock/toyota-dyna/162'},
  {stockId:'323',name:'1999 Toyota Caldina',category:'Wagons',trim:'2.0 G Twister',drive:'4WD',transmission:'Manual',engine:'2.0L gasoline',miles:89413,priceUSD:13900,path:'/stock/toyota-caldina-4wd/323'}
].map(r=>Object.freeze({...r,source:new URL(r.path,javanDealer.website).href,reviewedDate:javanDealer.checkedDate,availability:'unverified-current',transactionsEnabled:false})));
export function filterJavanReferences(category='All',query=''){
  const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
  return javanReferences.filter(r=>(category==='All'||r.category===category)&&terms.every(t=>[r.name,r.trim,r.drive,r.transmission,r.engine,r.stockId].join(' ').toLowerCase().includes(t)));
}
