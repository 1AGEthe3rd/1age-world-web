// Shared geographic presentation context. No identity or authentication claims.
export function applicationContext(search=''){
 const p=new URLSearchParams(search);
 const app=p.get('app')|| (p.get('avatar')==='besuto'?'nnb':p.has('nlc')||p.get('return')==='hq1-northleftchef'?'nlc':'world');
 return {app:['nlc','nnb'].includes(app)?app:'world',enabled:p.get('nlc')!=='off',grade:p.get('nlcGrade')==='dream'?'dream':'acid',art:p.get('nlcArt')!=='off'};
}
export function carryApplication(destination,base,search=new URL(base).search){
 const target=new URL(destination,base),source=new URL(base),p=new URLSearchParams(search),ctx=applicationContext(p);
 if(!/^\/(hq1|hq2)(\/|$)/.test(target.pathname))return destination;
 if(target.origin!==source.origin){
  if(target.origin!=='https://1age.space'&&target.origin!=='https://1age.world')return destination;
  if(!['https://northleftchef.com','https://nonamebesuto.com','https://1age.world'].includes(source.origin))return destination;
 }
 if(ctx.app==='world')return target.origin===source.origin?destination:target.pathname+target.search+target.hash;
 target.searchParams.set('app',ctx.app);
 for(const key of ctx.app==='nlc'?['nlc','nlcGrade','nlcArt','nlcAvatar']:['avatar','headwear','lookSensitivity'])if(p.has(key))target.searchParams.set(key,p.get(key));
 return target.pathname+target.search+target.hash;
}
export function applyGeographicGrade(search=location.search,doc=document){
 const ctx=applicationContext(search);
 if(ctx.app!=='nlc'||!ctx.enabled)return;
 if(doc.getElementById('nlc-geographic-grade'))return;
 const style=doc.createElement('style');style.id='nlc-geographic-grade';
 style.textContent='#district > canvas{filter:'+(ctx.grade==='dream'?'contrast(1.24) saturate(1.82) brightness(.89)':'contrast(1.16) saturate(1.55) brightness(.93)')+'}';
 doc.head.append(style);
}
