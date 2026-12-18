import {stationNames,findRegionalRoute} from './regional-metro.mjs';
const dialog=document.querySelector('#rail');
const [from,to]=dialog.querySelectorAll('select');
for(const s of [from,to])for(const name of stationNames)s.add(new Option(name,name));
from.value='Anacostia';to.value='Ronald Reagan Washington National Airport';
function show(){
 const trip=findRegionalRoute(from.value,to.value);
 dialog.querySelector('p').textContent=trip?trip.transfers+' transfers · '+trip.stations.join(' → '):'No route available';
}
from.onchange=to.onchange=show;
document.querySelector('#planner').onclick=()=>{show();dialog.showModal()};
dialog.querySelector('button').onclick=()=>dialog.close();
