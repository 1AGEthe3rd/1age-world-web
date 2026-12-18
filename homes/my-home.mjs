// Ephemeral household demo. No identity, address, account, storage or network access.
export const homeThemes=Object.freeze([
 Object.freeze({id:'original',name:'Original',wall:'#e4ded1',sofa:'#416c70',wood:'#9a7252',counter:'#d4d0bf',bed:'#879c9d'}),
 Object.freeze({id:'coastal',name:'Coastal',wall:'#e7eeec',sofa:'#407c92',wood:'#b79b77',counter:'#ecf0ed',bed:'#80a5b3'}),
 Object.freeze({id:'night',name:'Night',wall:'#808b95',sofa:'#35465b',wood:'#67584e',counter:'#aeb8bf',bed:'#647487'})
]);
export const deliveryStages=Object.freeze(['Example order prepared','Example parcel dispatched','Example parcel in transit','Example parcel received']);
export const homeServices=Object.freeze([
 Object.freeze({id:'residence',name:'Home association',status:'Not connected'}),
 Object.freeze({id:'lease',name:'Rental documents',status:'Not enabled'}),
 Object.freeze({id:'income',name:'Income credentials',status:'Not enabled'}),
 Object.freeze({id:'rent',name:'Rent payments',status:'Not enabled'})
]);
export function createHomePreview(){
 let theme=homeThemes[0],stage=0;
 function snapshot(){return Object.freeze({themeId:theme.id,deliveryStage:stage,deliveryLabel:deliveryStages[stage],finished:stage===deliveryStages.length-1,mode:'simulation',realHomeLinked:false});}
 return Object.freeze({
  snapshot,
  theme:()=>theme,
  chooseTheme(id){const match=homeThemes.find(t=>t.id===id);if(!match)return false;theme=match;return true;},
  advanceDelivery(){stage=Math.min(deliveryStages.length-1,stage+1);return snapshot();},
  reset(){theme=homeThemes[0];stage=0;return snapshot();}
 });
}
