// Education and planning only. Never import into a payment, mint or redemption runtime.
export const referenceSources=Object.freeze({
 bep:'https://www.bep.gov/visitor-centers/washington-dc-tour-and-visitor-center',
 production:'https://www.bep.gov/currency/production-figures',
 fed:'https://www.federalreserve.gov/paymentsystems/coin_about.htm',
 quality:'https://www.bep.gov/currency/quality-assurance'
});
export const responsibilities=Object.freeze([
 {id:'treasury',name:'1AGE Treasury',purpose:'Proposed policy, reserve oversight, independent reporting and reconciliation'},
 {id:'mint',name:'1AGE Digital Mint',purpose:'Proposed controlled issuance service, separate from reserve custody'},
 {id:'cash',name:'1AGE Cash',purpose:'Everyday asset and currency interface; existing staging remains separate'},
 {id:'exchange',name:'1AGE Exchange',purpose:'Conversion and settlement through appropriately authorized providers'},
 {id:'token',name:'$1AGE',purpose:'Proposed independent floating-value public currency; no launch or supply decision'}
].map(Object.freeze));
export const launchGates=Object.freeze([
 'legal-and-regulatory-review','cash-ledger-reconciliation','reserve-and-custody-policy',
 'independent-security-review','issuance-and-distribution-policy','public-disclosures','founder-release-approval'
]);
export const launchState=Object.freeze({mode:'education-only',payments:false,redemption:false,mint:false,publicRegistration:false,tokenIssuance:false});
// This is a checklist preview, not an authorization or a transaction engine.
export function readiness(completed=[]){
 const done=new Set(Array.isArray(completed)?completed:[]);
 return {mode:launchState.mode,remaining:launchGates.filter(g=>!done.has(g)),reviewComplete:launchGates.every(g=>done.has(g)),liveEnabled:false};
}
