import {searchResidentialTypes} from './residential-block.mjs';
import {validateHomesCatalog,discoverHomes} from '../../homes/catalog.mjs';
import {growingPlaces,merchantConceptId} from './growing-places.mjs';
import {transitLinks} from './transit-data.mjs';
import {mlkAutoSales,mlkVehicleReferences} from '../../world/mlk-auto-sales.mjs';
import {mountSportsSection} from '../../world/media/sports-ui.mjs';
import {searchMerchantPlaces,accessLabel} from '../../world/merchant-places.mjs';
export function mountMerchantPlaces(){
  const button=document.querySelector('#merchant-places');
  if(!button)return;
  button.hidden=false;
  const dialog=document.createElement('dialog');
  dialog.className='merchant-places';
  dialog.setAttribute('aria-label','HQ1 places');
  const make=(tag,value,parent)=>{const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;};
  make('h2','Places',dialog);
  const close=make('button','Close',dialog);close.type='button';close.onclick=()=>dialog.close();
  const input=make('input','',dialog);input.type='search';input.placeholder='Search Portland places, addresses or categories';input.setAttribute('aria-label','Search Portland places');
  const list=make('section','',dialog);
  const link=(title,href,parent)=>{const a=make('a',title,parent);a.href=href;return a;};
  let homesData=null;
  fetch(new URL('../../homes/data/catalog.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('catalog unavailable');return r.json();}).then(data=>{homesData=validateHomesCatalog(data);if(dialog.open)render();}).catch(()=>{});
  function render(){
    list.replaceChildren();
    for(const p of searchMerchantPlaces(input.value)){
      const item=make('article','',list);
      make('h3',p.name,item);make('p',p.address+' · '+accessLabel[p.access],item);
      make('p','Independent studio demo / proposed destination. No business endorsement.',item);
      if(p.arrival)link('Go to exterior',p.arrival,item);
      if(p.interior)link(p.access==='directory-demo'?'Open concept showroom':'Enter virtual demo',p.interior,item);
      if(p.access==='directory-demo')make('p','Exterior not reconstructed; exit returns to HQ1 start.',item);
      const conceptId=merchantConceptId(p.id);
      if(conceptId){make('p','Concept shell available — geographic placement pending.',item);link('Explore 3D concept','portland/place-concept.html?id='+encodeURIComponent(conceptId),item);}
      link('Official website',p.website,item);
      if(p.id===mlkAutoSales.id){
        make('p',mlkAutoSales.phone+' · '+mlkAutoSales.hours,item);
        for(const [title,url] of [['View real inventory',mlkAutoSales.inventory],['Request real test drive',mlkAutoSales.testDrive]]){const a=link(title,url,item);a.target='_blank';a.rel='noopener noreferrer';}
        const details=make('details','',item);make('summary','Dated vehicle references',details);
        make('p','Reviewed '+mlkAutoSales.reviewedDate+'; verify price and availability with dealer. Virtual fleet not built.',details);
        for(const row of mlkVehicleReferences)make('p',row.name+' · '+row.priceUSD.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}),details);
      }
    }
    const growing=growingPlaces(input.value);
    if(growing.length){
      const group=make('section','',list);make('h2','Growing Portland · NE MLK corridor',group);
      make('p','Existing directory candidates, checked November 28, 2026. Construction status describes the virtual world, not real vacancy or operating status.',group);
      for(const p of growing){
        const item=make('article','',group);make('h3',p.name,item);make('p',p.address+' · '+p.category,item);
        make('p',p.stage==='concept-shell'?'Concept shell available — not yet placed in HQ1':'Indexed — virtual construction pending',item);
        if(p.stage==='concept-shell')link('Explore 3D concept','portland/place-concept.html?id='+encodeURIComponent(p.id),item);
        if(p.source)link('Source / listing',p.source,item);
      }
    }
    const housing=searchResidentialTypes(input.value),publicHomes=homesData?discoverHomes(homesData,{cityId:'us-or-portland',query:input.value}):[];
    if(housing.length||publicHomes.length){
      const group=make('section','',list);make('h2','Residential · 1AGE Homes',group);
      for(const p of housing){const item=make('article','',group);make('h3',p.name,item);make('p','Illustrative residential typology, not a real address or listing.',item);link('Walk residential block','portland/residential-block.html',item);}
      for(const p of publicHomes){const item=make('article','',group);make('h3',p.name,item);make('p',p.address.line1+' · '+p.status,item);make('p','Public provider record — no property-specific virtual arrival.',item);for(const url of p.sourceUrls)link('Official housing provider',url,item);}
      link('Geographic housing review','portland/residential-geography.html',group);
      link('Integrated neighborhood review','portland/neighborhood-review.html',group);
      link('Explore 1AGE Homes preview','../homes/',group);
    }
    const transit=transitLinks(input.value);if(transit.length){const group=make('section','',list);make('h2','Transportation',group);for(const t of transit){const row=make('article','',group);make('h3',t.name,row);make('p',t.description,row);link('Visit',t.url,row);}}
    mountSportsSection(list,{city:'Portland',query:input.value});
    if(!list.childElementCount)make('p','No matching places.',list);
  }
  input.addEventListener('input',render);
  button.onclick=()=>{render();dialog.showModal();input.focus();};
  document.body.append(dialog);
}
