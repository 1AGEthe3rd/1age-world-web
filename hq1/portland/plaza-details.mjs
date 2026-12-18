// Finish details within the established approximate geometry. No new obstacles,
// no new structures, and no claim of surveyed brick pattern or material dimensions.
export function buildPlazaDetails({box,material},{x,face,width}){
  const add=(dx,y,dz,w,h,d,c)=>box(x+dx,y,face+dz,w,h,d,c);
  const joint='#77766d',frame='#444d4b',edge='#a9a39a';
  // Narrow perimeter soldier-course and expansion joints on the existing paving.
  for(const dz of [.11,4.18])add(0,.134,dz,width-.08,.006,.12,'#86665a');
  for(let dx=-width/2+.18;dx<width/2-.12;dx+=.24){
    for(const dz of [.11,4.18])add(dx,.139,dz,.009,.003,.12,'#594f46');
  }
  for(const dx of [-3.0,.25,4.75,8.8])add(dx,.135,2.15,.014,.004,4.0,joint);
  // Storefront reveals and glazing mullions, within the existing six window bays.
  for(let i=0;i<=6;i++)add(-2.97+i*2.04,1.92,.18,.065,3.39,.065,frame);
  for(let i=0;i<6;i++){
    const dx=-1.95+i*2.04;
    add(dx,1.04,.18,1.94,.052,.06,frame);
    add(dx,2.82,.18,1.94,.048,.06,frame);
    add(dx,.43,.17,1.94,.09,.1,edge);
  }
  // Entry glazing and hardware, confined to the existing doorway.
  for(const dx of [-8.38,-7.45,-6.52])add(dx,1.45,-.57,.07,2.68,.06,frame);
  add(-7.45,2.76,-.57,1.92,.07,.06,frame);
  add(-7.15,1.04,-.51,.06,.27,.07,'#b8b5aa');
  add(-7.45,.12,-.16,1.97,.035,.46,'#8b8c82');
}
