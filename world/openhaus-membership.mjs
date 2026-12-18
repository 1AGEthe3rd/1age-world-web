// Public, dated reference information, not an authorized booking or membership feed.
export const openhaus=Object.freeze({
  name:'openHAUS',location:'Dream Street',address:'5020 NE Martin Luther King Jr Blvd, Portland, OR 97211',
  checkedDate:'2026-11-28',email:'info@openhauspdx.com',phone:'503-999-7769',
  website:'https://www.openhauspdx.com/',membership:'https://www.openhauspdx.com/membership',
  slidingScale:'https://www.openhauspdx.com/hotdesk-selection',contact:'https://www.openhauspdx.com/contact',
  merchantAuthorization:'not-obtained',radioPermission:false,arPermission:false,transactionsEnabled:false
});
export const membershipReferences=Object.freeze([
  {id:'drop-in',name:'Drop In',minUSD:15,maxUSD:25,period:'day',access24h:false,features:['Shared workspace','Wi-Fi and coffee'],source:openhaus.membership},
  {id:'hot-desk-sliding',name:'Hot Desk — sliding scale',minUSD:45,maxUSD:234,period:'month',access24h:true,features:['Shared desk','Business mailing address','Conference room reservations','Printing'],source:openhaus.slidingScale},
  {id:'hot-desk-retail',name:'Hot Desk — regular',minUSD:234,maxUSD:234,period:'month',access24h:true,features:['Shared desk','Business mailing address','Conference room reservations','Printing'],source:openhaus.membership},
  {id:'dedicated',name:'Dedicated Desk',minUSD:345,maxUSD:456,period:'month',access24h:true,features:['Personal desk','Business mailing address','Conference room reservations','Printing'],source:openhaus.membership},
  {id:'correspondence',name:'Conference & Correspondence',minUSD:50,maxUSD:50,period:'month',access24h:false,features:['Business mailing address','Digital community groups','One coworking day pass per month'],source:openhaus.membership}
].map(p=>Object.freeze({...p,features:Object.freeze(p.features),reviewedDate:openhaus.checkedDate,availability:'confirm-with-operator'})));
export function membershipPrice(p){return '$'+p.minUSD+(p.minUSD===p.maxUSD?'':'–$'+p.maxUSD)+'/'+p.period;}
