// Local virtual merchandise only. No real inventory, money, payment or account state.
export const demoItems=Object.freeze([
 {id:'crackers',name:'Crackers',category:'Snacks',color:'#dfb660'},
 {id:'cereal',name:'Cereal',category:'Pantry',color:'#8e4c35'},
 {id:'pasta',name:'Pasta',category:'Pantry',color:'#e6d9bc'},
 {id:'tea',name:'Tea',category:'Pantry',color:'#647957'},
 {id:'water',name:'Bottled water',category:'Drinks',color:'#749aaa'},
 {id:'juice',name:'Fruit juice',category:'Drinks',color:'#d7a45a'}
].map(Object.freeze));
export function createDemoBasket(items=demoItems){
 const catalog=new Map(items.map(i=>[i.id,i])),counts=new Map();
 const list=()=>[...counts].map(([id,quantity])=>({...catalog.get(id),quantity}));
 return {add(id){if(!catalog.has(id)||(counts.get(id)||0)>=9)return false;counts.set(id,(counts.get(id)||0)+1);return true;},remove(id){const n=counts.get(id)||0;if(!n)return false;if(n===1)counts.delete(id);else counts.set(id,n-1);return true;},list,clear(){counts.clear();},checkout(){const receipt=list();counts.clear();return receipt;},get count(){return [...counts.values()].reduce((a,b)=>a+b,0);}};
}
