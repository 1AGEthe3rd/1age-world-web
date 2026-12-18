import {mlkBusinesses,mlkLeaseOpportunities} from './mlk-directory.mjs';
import {merchantPlaces} from '../../world/merchant-places.mjs';

const aliases={'javan-imports':'hq1-javan-imports',openhaus:'hq1-openhaus-radio',sdba:'hq1-soul-district-business-association','mlk-auto-sales':'hq1-mlk-auto-sales'};
export const firstConcepts=Object.freeze({
 'natural-grocers':Object.freeze({kind:'market',width:22,depth:16,height:6.5}),
 'vanport-square':Object.freeze({kind:'commercial-center',width:30,depth:13,height:7.5}),
 'missipi-chefs':Object.freeze({kind:'catering',width:11,depth:10,height:4.8}),
 'zaap':Object.freeze({kind:'restaurant',width:11,depth:12,height:4.5}),
 'yaad-style':Object.freeze({kind:'restaurant',width:12,depth:11,height:4.8}),
 'kees-loaded':Object.freeze({kind:'food-cart',width:3,depth:6,height:3}),
 'lalibela':Object.freeze({kind:'restaurant',width:14,depth:12,height:5}),
 'popeyes':Object.freeze({kind:'quick-service',width:13,depth:15,height:5.4}),
 'starbucks':Object.freeze({kind:'coffee-shop',width:12,depth:10,height:4.8}),
 'retro-game-bar':Object.freeze({kind:'arcade',width:11,depth:17,height:5.4}),
 'sdba':Object.freeze({kind:'community-office',width:12,depth:11,height:5}),
 'mlk-auto-sales':Object.freeze({kind:'dealership',width:15,depth:9,height:4.6})
});
// Dimensions above are creative review defaults, never actual measurements.
const merchantIds=new Set(merchantPlaces.filter(p=>p.city==='Portland').map(p=>p.id));
export function growingPlaces(query=''){
 const words=String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
 const all=[
  ...mlkBusinesses.filter(p=>!merchantIds.has(aliases[p.id])).map(p=>({...p,kind:'business',stage:firstConcepts[p.id]?'concept-shell':'indexed'})),
  ...mlkLeaseOpportunities.map(p=>({...p,name:p.address,category:p.type,kind:'commercial-space',stage:'indexed'}))
 ];
 return all.filter(p=>words.every(w=>[p.name,p.address,p.category,p.zone,p.area].filter(Boolean).join(' ').toLowerCase().includes(w)))
 .sort((a,b)=>Number(b.stage==='concept-shell')-Number(a.stage==='concept-shell'));
}
export function merchantConceptId(merchantId){
 return Object.keys(aliases).find(id=>aliases[id]===merchantId&&Object.hasOwn(firstConcepts,id))??null;
}
export function conceptFor(id){
 const record=mlkBusinesses.find(p=>p.id===id);
 return record&&Object.hasOwn(firstConcepts,id)?{record,model:firstConcepts[id]}:null;
}
