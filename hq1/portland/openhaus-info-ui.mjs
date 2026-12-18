import {openhaus,membershipReferences,membershipPrice} from '../../world/openhaus-membership.mjs';
export function mountOpenhausInfo(){
  const trigger=document.createElement('button');trigger.id='openhaus-info';trigger.type='button';trigger.textContent='Coworking';
  document.querySelector('header').append(trigger);
  const dialog=document.createElement('dialog');dialog.className='merchant-places openhaus-info';
  dialog.setAttribute('aria-label','openHAUS coworking information');
  const make=(tag,text,parent=dialog)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
  const link=(text,href,parent=dialog)=>{const a=make('a',text,parent);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;};
  make('h2','openHAUS · Dream Street');
  make('p',openhaus.address);
  make('p','Independent virtual demonstration. Membership information reviewed '+openhaus.checkedDate+'. Confirm pricing and availability with openHAUS.');
  const close=make('button','Close');close.type='button';close.onclick=()=>dialog.close();
  for(const row of membershipReferences){
    const article=make('article','');make('h3',row.name,article);make('p',membershipPrice(row),article);
    if(row.access24h)make('p','Published membership includes 24-hour access.',article);
    make('p',row.features.join(' · '),article);link('Official membership details',row.source,article);
  }
  const info=make('section','');make('h3','Visit and contact',info);
  make('p',openhaus.email+' · '+openhaus.phone,info);
  link('Official website / schedule a tour',openhaus.website,info);link('Contact openHAUS',openhaus.contact,info);
  make('p','NorthLeftChef Radio and plaza AR are proposed independent projects. No workspace agreement, broadcast permission or AR permission has been obtained.',info);
  trigger.onclick=()=>dialog.showModal();document.body.append(dialog);
}
