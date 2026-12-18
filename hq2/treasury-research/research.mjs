import {referenceSources,responsibilities,launchGates,readiness} from './research-model.mjs';
const $=id=>document.getElementById(id);
for(const [label,url] of Object.entries(referenceSources)){const li=document.createElement('li'),a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('refs').append(li);}
for(const row of responsibilities){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=row.name;dd.textContent=row.purpose;$('roles').append(dt,dd);}
const completed=new Set();
function update(){const state=readiness([...completed]);$('status').textContent=state.remaining.length+' review items remaining. Financial activation: disabled.';}
for(const gate of launchGates){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.addEventListener('change',()=>{if(input.checked)completed.add(gate);else completed.delete(gate);update();});label.append(input,document.createTextNode(' '+gate.replaceAll('-',' ')));$('gates').append(label);}
update();
