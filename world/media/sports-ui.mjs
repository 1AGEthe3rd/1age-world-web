import {findSportingVenues,mediaAssets} from './sports-venues.mjs';
import {datedAssets,playbackDecision,safeSource} from './playback.mjs';
export function mountSportsSection(parent,{city,query='',assets=mediaAssets,venueId=null,showDestination=true}){
 const venues=findSportingVenues(city,query).filter(v=>!venueId||v.id===venueId);if(!venues.length)return;
 const make=(tag,value,host)=>{const el=document.createElement(tag);el.textContent=value;host.append(el);return el;};
 const link=(label,url,host)=>{const safe=safeSource(url);if(!safe)return;const a=make('a',label,host);a.href=safe;a.target='_blank';a.rel='noopener noreferrer';};
 const section=make('section','',parent);section.className='sports-media-section';make('h2','Sports',section);
 for(const v of venues){
   const article=make('article','',section);make('h3',v.name,article);if(v.address)make('p',v.address,article);make('p',[...v.sports,...v.teams].join(' · '),article);
   make('p',v.prototype?'Independent venue prototype. Approximate geometry; no official partnership.':'Venue reconstruction planned. Independent discovery; no official partnership.',article);
   if(showDestination&&v.prototype==='hq1/portland/pir/'){const a=make('a','Enter neon circuit prototype',article);a.href=new URL('../../hq1/portland/pir/',import.meta.url).href;}
   if(showDestination&&v.prototype==='world/arena/?venue=portland-moda-center'){const a=make('a','Enter arena prototype',article);a.href=new URL('../arena/?venue=portland-moda-center',import.meta.url).href;}
   if(v.website)link('Venue information',v.website,article);
   for(const source of v.sources)link(source.label,source.url,article);
   for(const a of datedAssets(assets,v.id)){
     const decision=playbackDecision(a);
     make('p',a.eventDate+' · '+a.kind+' · '+a.title,article);
     if(decision.mode==='external')link('Watch on official site',decision.url,article);
     if(decision.mode==='embed'){
       const play=make('button','Open video',article);play.type='button';
       const panel=make('div','',article);panel.hidden=true;
       play.onclick=()=>{
         if(!panel.hidden){panel.replaceChildren();panel.hidden=true;play.textContent='Open video';return;}
         const iframe=make('iframe','',panel);iframe.title=a.title;iframe.src=decision.url;iframe.allow='encrypted-media; fullscreen; picture-in-picture';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.className='sports-provider-player';
         panel.hidden=false;play.textContent='Close video';
       };
       link('Watch on official site',decision.external,article);
     }
   }
   if(v.seasonalConcept)make('p',v.seasonalConcept,article);
 }
}
