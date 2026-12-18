import {urbanKingdom,apparelServices,merchConcepts,conceptColors,conceptChoice} from '../../world/urban-kingdom.mjs';
export function mountUrbanKingdom(){
 const trigger=document.createElement('button');trigger.id='urban-merch';trigger.type='button';trigger.textContent='Merch';
 document.querySelector('header').append(trigger);
 const dialog=document.createElement('dialog');dialog.className='merchant-places urban-merch';dialog.setAttribute('aria-label','Urban Kingdom merchandise concepts');
 const make=(tag,text,parent=dialog)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
 const link=(label,url,parent=dialog)=>{const a=make('a',label,parent);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
 make('h2','Urban Kingdom · Merchandise');
 make('p','Independent concept showroom. Not an official shop or order system.');
 const close=make('button','Close');close.type='button';close.onclick=()=>dialog.close();
 const product=make('select','');product.setAttribute('aria-label','Merchandise concept');
 for(const p of merchConcepts){const option=make('option',p.label,product);option.value=p.id;}
 const color=make('select','');color.setAttribute('aria-label','Concept color');
 for(const name of Object.keys(conceptColors)){const option=make('option',name,color);option.value=name;}
 const sample=make('div','');sample.className='urban-merch-sample';
 const status=make('p','');status.setAttribute('role','status');
 function render(){const choice=conceptChoice(product.value,color.value);if(!choice)return;sample.textContent='1AGE';sample.style.background=choice.hex;sample.style.color=choice.color==='white'?'#242729':'#fff';status.textContent=choice.label+' · '+choice.color+' · design concept only';}
 product.onchange=render;color.onchange=render;render();
 make('h3','Official services');
 for(const item of apparelServices)link(item.name,item.url);
 make('p','Selected orders may qualify for same-day pickup. Ask the shop about volume pricing.');
 make('p',urbanKingdom.address+' · '+urbanKingdom.hours);
 make('p',urbanKingdom.phone+' · '+urbanKingdom.email+' · reviewed '+urbanKingdom.checkedDate);
 link('Official designer',urbanKingdom.designer);link('Request a quote on official website',urbanKingdom.quote);
 trigger.onclick=()=>dialog.showModal();document.body.append(dialog);
}
