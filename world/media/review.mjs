import {mountSportsSection} from './sports-ui.mjs';
const city=document.querySelector('#city'),root=document.querySelector('#sports');
function render(){root.replaceChildren();mountSportsSection(root,{city:city.value});}
city.onchange=render;render();
