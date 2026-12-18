import {createDemoBasket} from './demo-basket.mjs';
// Original illustrative menus, not menus, prices or inventory of real operators.
const item=(id,name,category,color)=>Object.freeze({id,name,category,color});
export const diningMenus=Object.freeze({
 cafe:Object.freeze([item('coffee','Coffee','Demo drink','#77523c'),item('tea','Tea','Demo drink','#77915c'),item('pastry','Pastry','Demo food','#c7a16d')]),
 bookstore:Object.freeze([item('sandwich','Sandwich','Demo food','#c5a377'),item('soup','Soup','Demo food','#bc7755'),item('coffee','Coffee','Demo drink','#77523c')]),
 smokehouse:Object.freeze([item('bbq','Barbecue plate','Demo food','#aa6242'),item('side','Side dish','Demo food','#c8b177'),item('lemonade','Lemonade','Demo drink','#e4d692')])
});
export function createDiningDemo(kind){
 const menu=diningMenus[kind];if(!menu)throw Error('Unknown dining concept');
 const basket=createDemoBasket(menu);let served=[];
 return {menu,basket,serve(){served=basket.checkout();return served.map(x=>({...x}));},get served(){return served.map(x=>({...x}));},reset(){basket.clear();served=[];}};
}
export function seatTarget(seat,position,clear){
 if(!seat||![seat.x,seat.z,seat.yaw,position.x,position.z].every(Number.isFinite)||Math.hypot(position.x-seat.x,position.z-seat.z)>2.2||typeof clear!=='function'||!clear(position.x,position.z))return null;
 return {x:seat.x,z:seat.z,y:1.20,yaw:seat.yaw,returnX:position.x,returnZ:position.z};
}
