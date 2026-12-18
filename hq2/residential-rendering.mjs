// Source-linked residential styles. No listings, resident identities or ownership claims.
export function buildingDesignFromMetadata(meta){
 if(!meta||typeof meta!=='object')return null;
 const raw=meta.stories,stories=typeof raw==='number'&&Number.isFinite(raw)&&raw>=1&&raw<=100?Math.max(1,Math.round(raw)):null;
 const height=typeof meta.heightMeters==='number'&&Number.isFinite(meta.heightMeters)&&meta.heightMeters>=2&&meta.heightMeters<=350?meta.heightMeters:null;
 const type=String(meta.buildingType||'').toLowerCase().trim();
 const roof=String(meta.roofType||'').toLowerCase().trim();
 const residential=meta.use==='residential';
 const category=!residential?'unknown':/row|town/.test(type)?'rowhouse':/detach.*house|duplex/.test(type)?'house':/apartment|multi.family|condo/.test(type)?'apartment':'residential';
 const style=category==='rowhouse'?{wall:'#a26d55',trim:'#e4d6c4'}:category==='house'?{wall:'#c6b8a2',trim:'#eee9dd'}:category==='apartment'?{wall:'#a9a6a0',trim:'#d2cec4'}:residential?{wall:'#b4a694',trim:'#ddd2c0'}:{};
 // Maryland height includes roof: use it as an overall cap, not extra elevation.
 return {...style,...(stories?{stories}:{}),...(height?{heightMeters:height}:{}),roofShape:roof==='gable'?'gable':roof==='flat'?'flat':null,residential,category,commercial:false,signs:[],source:meta.source||null,sourceObjectId:meta.sourceObjectId??null};
}
export function residentialDesigns(metadata){
 const out=Object.create(null);
 for(const [id,meta] of Object.entries(metadata||{})){
  if(!/^[a-f0-9]{16}$/.test(id))continue;
  const design=buildingDesignFromMetadata(meta);if(design)out[id]=design;
 }
 return out;
}
// Only accept a genuinely rectangular simple footprint. Avoid roof shapes over courtyards or concave polygons.
export function gableRoof(rings,totalHeight){
 if(rings.length!==1||rings[0].length!==5||!Number.isFinite(totalHeight)||totalHeight<3)return null;
 const p=rings[0].slice(0,4);
 const v=p.map((a,i)=>[p[(i+1)%4][0]-a[0],p[(i+1)%4][1]-a[1]]);
 const len=v.map(a=>Math.hypot(...a));
 if(len.some(x=>x<2)||Math.abs(len[0]-len[2])>.1||Math.abs(len[1]-len[3])>.1)return null;
 if(v.some((a,i)=>Math.abs(a[0]*v[(i+1)%4][0]+a[1]*v[(i+1)%4][1])/(len[i]*len[(i+1)%4])>.025))return null;
 const q=len[0]>=len[1]?p:[p[1],p[2],p[3],p[0]];
 const rise=Math.min(3,Math.min(...len)*.26,totalHeight*.28),eave=totalHeight-rise;
 const mid=(a,b)=>[(a[0]+b[0])/2,totalHeight,(a[1]+b[1])/2];
 const ground=q.map(a=>[a[0],eave,a[1]]),a=mid(q[0],q[3]),b=mid(q[1],q[2]);
 return {eave,faces:[[ground[0],ground[1],b,a],[ground[3],a,b,ground[2]],[ground[0],a,ground[3]],[ground[1],ground[2],b]]};
}
