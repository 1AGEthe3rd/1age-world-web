// Original residential typologies, not real addresses or surveyed structures.
export const residentialTypes=Object.freeze([
 Object.freeze({id:'house',name:'Single-family house',x:-17,z:-14,w:9,d:11,h:4.8,color:'#d6c5a7',roof:'#685852',floors:1,units:1}),
 Object.freeze({id:'duplex',name:'Duplex',x:-17,z:3,w:12,d:11,h:6.4,color:'#a9b9a5',roof:'#495e61',floors:2,units:2}),
 Object.freeze({id:'townhouses',name:'Townhouses',x:17,z:-13,w:10,d:19,h:8.5,color:'#c5a08a',roof:'#61534d',floors:3,units:3}),
 Object.freeze({id:'apartments',name:'Apartment building',x:17,z:12,w:13,d:19,h:11.5,color:'#b8a28a',roof:'#565e60',floors:4,units:8})
]);
export const residentialBounds=Object.freeze({minX:-28,maxX:28,minZ:-25,maxZ:26});
export function residentialClear(x,z,r=.35){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(x<residentialBounds.minX+r||x>residentialBounds.maxX-r||z<residentialBounds.minZ+r||z>residentialBounds.maxZ-r)return false;
 return !residentialTypes.some(p=>Math.abs(x-p.x)<p.w/2+r&&Math.abs(z-p.z)<p.d/2+r);
}
export function walkResidential(point,dx,dz){
 if(![point.x,point.z,dx,dz].every(Number.isFinite))throw Error('Invalid walk step');
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));if(steps>1000)throw Error('Step too large');
 let {x,z}=point;
 for(let i=0;i<steps;i++){if(residentialClear(x+dx/steps,z))x+=dx/steps;if(residentialClear(x,z+dz/steps))z+=dz/steps;}
 return {x,z};
}
export function searchResidentialTypes(query=''){
 const words=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
 return residentialTypes.filter(p=>words.every(w=>(p.name+' homes residential housing Portland Soul District').toLowerCase().includes(w)));
}
