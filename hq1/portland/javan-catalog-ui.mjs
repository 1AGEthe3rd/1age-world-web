import {javanDealer,filterJavanReferences} from '../../world/javan-catalog.mjs';
export function mountJavanCatalog(){
  const trigger=document.createElement('button');trigger.id='javan-catalog';trigger.type='button';trigger.textContent='Vehicles';
  document.querySelector('header').append(trigger);
  const dialog=document.createElement('dialog');dialog.className='merchant-places javan-catalog';
  dialog.setAttribute('aria-label','Javan vehicle references');
  const make=(tag,text,parent=dialog)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
  const link=(text,href,parent=dialog)=>{const a=make('a',text,parent);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;};
  make('h2','Vehicle catalog');
  make('p','Independent HQ1 demo. Four selected dealer listing references, reviewed '+javanDealer.checkedDate+'. Not a live inventory feed. Check the dealer for current availability and prices.');
  const close=make('button','Close');close.type='button';close.onclick=()=>dialog.close();
  const search=make('input','');search.type='search';search.placeholder='Search vehicles';search.setAttribute('aria-label','Search vehicles');
  const category=make('select','');category.setAttribute('aria-label','Vehicle category');
  for(const name of ['All','Vans','Trucks','Wagons']){const option=make('option',name,category);option.value=name;}
  const list=make('section','');
  function render(){
    list.replaceChildren();
    for(const row of filterJavanReferences(category.value,search.value)){
      const card=make('article','',list);make('h3',row.name,card);make('p',row.trim+' · '+row.drive+' · '+row.transmission,card);
      make('p',row.engine+' · '+row.miles.toLocaleString('en-US')+' mi · Stock '+row.stockId,card);
      make('p','Reference price: '+row.priceUSD.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})+' (dated, not an offer)',card);
      link('View dealer listing',row.source,card);
    }
    if(!list.childElementCount)make('p','No matching references.',list);
  }
  search.oninput=render;category.onchange=render;
  const services=make('section','');
  make('h3','Dealer services',services);
  for(const [title,href] of [['All vehicles',javanDealer.website],['Monthly catalog',javanDealer.catalog],['Find me one',javanDealer.sourcing],['Build & upgrade',javanDealer.upgrades],['Contact & visit',javanDealer.contact]])link(title,href,services);
  make('p',javanDealer.address+' · '+javanDealer.hours+' (confirm before visiting)',services);
  trigger.onclick=()=>{render();dialog.showModal();search.focus();};
  document.body.append(dialog);
}
