// Dated public service references; no merchant authorization, price or order implied.
export const urbanKingdom=Object.freeze({
 id:'hq1-urban-kingdom',name:'Urban Kingdom',address:'6359 NE Martin Luther King Jr Blvd, Portland, OR 97211',
 website:'https://www.myurbankingdom.com/',email:'print@myurbankingdom.com',phone:'503-954-1837',
 hours:'Mon–Sat 10 AM–6 PM PT',checkedDate:'2026-11-28',
 quote:'https://www.myurbankingdom.com/request-a-quote/',
 designer:'https://www.myurbankingdom.com/shop/apparel/',
 merchantAuthorization:'not-obtained',transactionsEnabled:false,barterAgreement:false
});
export const apparelServices=Object.freeze([
 {name:'T-shirts',url:'https://www.myurbankingdom.com/shop/t-shirts/'},
 {name:'Hoodies & sweatshirts',url:'https://www.myurbankingdom.com/shop/hoodies-sweatshirts/'},
 {name:'Caps, beanies & workwear',url:urbanKingdom.designer},
 {name:'Bulk screen printing',url:'https://www.myurbankingdom.com/bulk-screen-printing-portland/'},
 {name:'Embroidery & custom quotes',url:urbanKingdom.quote},
 {name:'Promotional products',url:'https://promotionalproducts.myurbankingdom.com/'}
].map(Object.freeze));
export const merchConcepts=Object.freeze([
 {id:'1age-shirt',label:'1AGE shirt',kind:'shirt'},
 {id:'1age-hoodie',label:'1AGE hoodie',kind:'hoodie'},
 {id:'1age-cap',label:'1AGE cap',kind:'cap'}
].map(Object.freeze));
export const conceptColors=Object.freeze({black:'#242729',white:'#e9e7df',charcoal:'#55585a'});
export function conceptChoice(id,color){
 const product=merchConcepts.find(p=>p.id===id);
 return product&&Object.hasOwn(conceptColors,color)?Object.freeze({id:product.id,label:product.label,color,hex:conceptColors[color],status:'concept-only',orderEnabled:false}):null;
}
