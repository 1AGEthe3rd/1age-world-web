export const hotelFloors=Object.freeze({hotelGuest:Object.freeze({number:2,rooms:['201','202'],suite:false}),hotelSuite:Object.freeze({number:3,rooms:['301','302'],suite:true})});
export const hotelRooms=Object.freeze(Object.fromEntries(Object.entries(hotelFloors).flatMap(([floor,v])=>v.rooms.map((number,i)=>['hotelRoom'+number,Object.freeze({floor,number,suite:v.suite,queen:i===1&&!v.suite})]))));
export function hotelClear(x,z,blocks=[]){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<7.65&&Math.abs(z)<11.65&&!blocks.some(([a,b,c,d])=>x>a-.3&&x<b+.3&&z>c-.3&&z<d+.3);}
