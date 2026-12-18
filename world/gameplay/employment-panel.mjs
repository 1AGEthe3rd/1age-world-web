// Accessible, opt-in job discovery; no automatic navigation or profile sharing.
export function createEmploymentPanel(){
 const root=document.createElement('aside');root.setAttribute('aria-label','Nearby employment');root.style.cssText='position:fixed;top:18%;right:12px;z-index:20;max-width:min(280px,80vw);color:#d8ffeb;background:#09231fee;border:1px solid #53f5a0;border-radius:10px;padding:10px;font:14px system-ui';root.hidden=true;
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent='Nearby jobs';toggle.setAttribute('aria-expanded','false');const list=document.createElement('div');list.hidden=true;root.append(toggle,list);document.body.append(root);
 toggle.addEventListener('click',()=>{list.hidden=!list.hidden;toggle.setAttribute('aria-expanded',String(!list.hidden));});
 let signature='';
 function update(markers){const jobs=markers.flatMap(m=>m.userData.employment.openings);const key=JSON.stringify(jobs.map(j=>[j.id,j.title,j.sourceUrl]));root.hidden=!jobs.length;if(!jobs.length){list.hidden=true;toggle.setAttribute('aria-expanded','false');}if(key===signature)return;signature=key;list.replaceChildren();toggle.textContent='Nearby jobs ('+jobs.length+')';for(const job of jobs){const a=document.createElement('a');a.textContent=job.title;a.href=job.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;color:#a7fbd0;padding:8px 0';list.append(a);}}
 return {update,dispose(){root.remove();}};
}
