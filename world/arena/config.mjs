// Original arena concepts; no licensed architectural plans or logo assets.
export const arenaConfigs=Object.freeze({
 'portland-moda-center':Object.freeze({id:'portland-moda-center',name:'Moda Center',city:'Portland',address:'One Center Court, Portland, OR 97227',districtUrl:'../../hq1/',accent:'#a3363c',seat:'#922f39',secondary:'#30383d',court:'#d7ab70',sport:'basketball',geometry:'independent-concept',enabled:true}),
 'dc-capital-one-arena':Object.freeze({id:'dc-capital-one-arena',name:'Capital One Arena',city:'Washington, D.C.',districtUrl:'../../hq2/',accent:'#2e5282',seat:'#384f78',secondary:'#343940',court:'#d7ab70',sport:'basketball',geometry:'independent-concept',enabled:false})
});
export function arenaConfig(id){const c=Object.hasOwn(arenaConfigs,id)?arenaConfigs[id]:null;return c?.enabled?c:null;}
