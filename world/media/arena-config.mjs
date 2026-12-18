// Only the Washington review uses the urban facade and hockey option.
export const arenaConfigs=Object.freeze({
 'portland-moda-center':Object.freeze({name:'Moda Center',city:'Portland',accent:'#9b2539',facade:'oval',sports:Object.freeze(['basketball']),returnUrl:'../../hq1/'}),
 'washington-capital-one-arena':Object.freeze({name:'Capital One Arena',city:'Washington, D.C.',address:'601 F Street NW',station:'Gallery Place',accent:'#243f69',facade:'urban',sports:Object.freeze(['basketball','ice-hockey']),returnUrl:'../?destination=capital-one-arena',source:'https://www.capitalonearena.com/plan-your-visit/directions-parking'})
});
export function getArenaConfig(id){return arenaConfigs[id]||null;}
export function supportsSport(config,sport){return Boolean(config?.sports.includes(sport));}
