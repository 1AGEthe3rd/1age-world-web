// Original 1AGE educational facility. No balances, custody or issuance runtime.
export const treasurySuite=Object.freeze({parent:'oneage-treasury',title:'1AGE Treasury',address:'Independent virtual institution · Washington, D.C.',type:'treasury-education'});
export const spawn=13.2;
export const exhibits=Object.freeze([
 {id:'mint',title:'Digital Mint',x:-7,z:-8,description:'Study controlled issuance and verification. No currency can be created here. Supply, timing and distribution remain undecided.'},
 {id:'reserves',title:'Reserve Oversight',x:7,z:-8,description:'Study reconciliation, custody, disclosures and separation of customer funds from studio revenue. No reserve figures or backing claims are displayed.'},
 {id:'cash',title:'1AGE Cash',x:-7,z:4,description:'Explore the planned everyday currency and asset interface. Purchases, redemption and account changes are disabled in this educational environment.'},
 {id:'token',title:'$1AGE',x:7,z:4,description:'Study the proposed independent public currency, fair issuance and earning principles. No token supply, issuance or launch has been authorized.'}
].map(Object.freeze));
export const obstacles=Object.freeze([
 ...exhibits.map(e=>Object.freeze([e.x-1.55,e.x+1.55,e.z-.75,e.z+.75])),
 ...[-1,1].flatMap(side=>[-11,0,11].map(z=>Object.freeze([side*9-.55,side*9+.55,z-.55,z+.55])))
]);
export function treasuryClear(x,z){
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<10.5&&Math.abs(z)<14.5&&!obstacles.some(([l,r,t,b])=>x>=l-.3&&x<=r+.3&&z>=t-.3&&z<=b+.3);
}
export function exhibitApproach(exhibit){return {x:exhibit.x,z:exhibit.z+1.75};}
