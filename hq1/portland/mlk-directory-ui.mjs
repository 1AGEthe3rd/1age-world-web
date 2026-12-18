import {formatMlkFrontage,deriveMlkFrontage} from './mlk-frontage.mjs';
import {mlkBusinesses,mlkLeaseOpportunities,mlkDirectoryCheckedAt} from './mlk-directory.mjs';
import {mlkFieldNotes} from './mlk-field-notes.mjs';
import {mlkGisVerificationGeneratedAt,mlkGisVerificationSummary,mlkGisVerification,mlkGisUnresolved} from './mlk-gis-verification.mjs';
import {mlkGisCornersGeneratedAt,mlkGisCornerSummary,mlkGisCorners} from './mlk-gis-corners.mjs';

export function mountMlkCorridorDirectory(){
 const button=document.querySelector('#mlk-directory');
 if(!button)return;
 button.hidden=false;
 const dialog=document.createElement('dialog');dialog.className='mlk-directory';dialog.setAttribute('aria-label','NE MLK corridor business and property directory');
 const make=(tag,value,parent)=>{const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;};
 make('h2','NE MLK Corridor Directory',dialog);
 make('p','A first-pass opportunity inventory for Portland’s MLK corridor. Public listings were checked '+mlkDirectoryCheckedAt+'. Confirm details with each business or broker before relying on them.',dialog);
 make('p','City GIS frontage snapshot ('+mlkGisVerificationGeneratedAt+'): '+mlkGisVerificationSummary.businessAddressesMatched+'/'+mlkGisVerificationSummary.businessRecordsTotal+' business addresses and '+mlkGisVerificationSummary.advertisedSpacesMatched+'/'+mlkGisVerificationSummary.advertisedSpacesTotal+' advertised-space addresses matched; '+mlkGisVerificationSummary.buildingFootprintsCorrelated+' building footprints correlated and '+mlkGisVerificationSummary.mlkFrontageCandidates+' MLK frontage candidates. Founder field notes: '+mlkGisVerificationSummary.fieldNoteAddressesMatched+'/'+mlkGisVerificationSummary.fieldNoteAddressesTotal+' address leads matched, including '+mlkGisVerificationSummary.fieldNoteSideStreetOnlyMatches+' side-street/intersection address. Doorways and corner entrances still require visual or field confirmation.',dialog);
 make('p','Intersection corner snapshot ('+mlkGisCornersGeneratedAt+', '+mlkGisCornerSummary.radiusMeters+' m radius): '+mlkGisCornerSummary.businesses.withQuadrant+'/'+mlkGisCornerSummary.businesses.total+' businesses, '+mlkGisCornerSummary.advertisedSpaces.withQuadrant+'/'+mlkGisCornerSummary.advertisedSpaces.total+' advertised spaces, and '+mlkGisCornerSummary.fieldNotes.withQuadrant+'/'+mlkGisCornerSummary.fieldNotes.total+' founder address leads have a quadrant candidate. '+mlkGisCornerSummary.buildingFootprintsWithQuadrant+' correlated building centroids also have a quadrant. These are location indicators, not verified entrances.',dialog);
 const close=make('button','Close',dialog);close.type='button';close.onclick=()=>dialog.close();
 const input=make('input','',dialog);input.type='search';input.placeholder='Search business, address, service, or space size';input.setAttribute('aria-label','Search corridor businesses and available spaces');
 const filters=make('nav','',dialog);filters.className='filters';
 const results=make('section','',dialog);
 let mode='all';
 const actions=[['all','Everything'],['business','Businesses'],['space','Advertised spaces'],['field','Your field notes']];
 for(const [value,label] of actions){const b=make('button',label,filters);b.type='button';b.setAttribute('aria-pressed',String(mode===value));b.onclick=()=>{mode=value;for(const child of filters.children)child.setAttribute('aria-pressed',String(child.textContent===labelFor(mode)));render();};}
 function labelFor(value){return actions.find(x=>x[0]===value)?.[1]??'';}
 function mapUrl(q){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);}
 function gisPointUrl(item){return Array.isArray(item.coordinates)?'https://www.google.com/maps?q='+item.coordinates[1]+','+item.coordinates[0]:null;}
 function frontageDetail(item){
  if(item.frontageConfidence==='gis-verified-side-of-mlk-only'){
   if(item.footprintCandidate)return 'Side-street address point is on this side of MLK and the building has an edge parallel to the boulevard; this does not prove the business entrance or frontage is on MLK.';
   return 'Side-street address point is on this side of MLK; the business frontage on MLK is not proven.';
  }
  if(item.frontageConfidence==='gis-verified-mlk-address-point'){
   if(item.footprintCandidate)return 'City address point, taxlot and building footprint align; a building edge runs parallel to MLK. Exact doorway and corner entrance still need imagery or field confirmation.';
   if(item.footprintStatus==='building-footprint-not-near-mlk')return 'A building record was found for the taxlot, but its footprint is not near MLK; no MLK-facing frontage is inferred.';
   if(item.buildingId&&item.buildingSide===item.frontageSide)return 'City address point and building footprint agree on this side; a parallel MLK-facing building edge was not confirmed.';
   if(item.buildingId)return 'A building record exists, but its side relative to MLK is unresolved.';
   return 'City address point and MLK centerline confirm the side; building footprint is not yet correlated.';
  }
  if(item.frontageConfidence==='unresolved')return 'No unique official address point was confirmed. No side has been assigned.';
  return 'Address-number parity is an inference only; exact parcel, corner and entrance still need verification.';
 }
 function cornerDetail(item){
  const corner=mlkGisCorners[item.id];
  if(!corner)return 'Intersection corner: unresolved in the latest GIS snapshot.';
  const address=corner.addressQuadrant,building=corner.buildingQuadrant,cross=corner.crossStreet||'nearest mapped cross street';
  if(address!=='unknown'&&building!=='unknown'&&address===building)return 'Intersection corner candidate: '+address+' at MLK and '+cross+'; the address point and building centroid agree. Entrance orientation is not verified.';
  if(address!=='unknown'&&building!=='unknown')return 'Corner needs review: address point indicates '+address+' while the building centroid indicates '+building+' at MLK and '+cross+'.';
  if(address!=='unknown')return 'Address-point corner candidate: '+address+' at MLK and '+cross+'; building-centroid corner is unresolved and entrance is not verified.';
  if(building!=='unknown')return 'Building-centroid corner candidate: '+building+' at MLK and '+cross+'; address-point corner is unresolved and entrance is not verified.';
  return 'Intersection corner: unresolved in the latest GIS snapshot.';
 }
 function addLink(parent,label,url){const a=make('a',label,parent);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
 function render(){
  results.replaceChildren();
  const q=input.value.trim().toLowerCase();
  if(mode!=='space'&&mode!=='field'){
   const rows=mlkBusinesses.filter(x=>(x.name+' '+x.address+' '+x.category+' '+x.zone).toLowerCase().includes(q));
   const section=make('section','',results);
   make('h3','Businesses and destinations · '+rows.length,section);
   for(const item of rows){
    const card=make('article','',section);make('h3',item.name,card);make('p',item.address,card);make('p',item.category+' · '+item.zone,card);
    make('p',formatMlkFrontage(item),card);
    make('p',frontageDetail(item),card);
    make('p',cornerDetail(item),card);
    const gisUrl=gisPointUrl(item);if(gisUrl)addLink(card,'Open verified GIS address point',gisUrl);
    make('p','Directory candidate — confirm current operating status and details.',card);
    addLink(card,'Open map',mapUrl(item.name+' '+item.address));
    if(item.source&&!item.source.includes('google.com/maps/search'))addLink(card,'Source / website',item.source);
   }
   if(!rows.length&&mode==='business')make('p','No matching business records in this first-pass list.',section);
  }
  if(mode==='field'||mode==='all'){
   const rows=mlkFieldNotes.filter(x=>(x.name+' '+(x.addressHint||'')+' '+x.category+' '+x.notes+' '+x.submittedName).toLowerCase().includes(q));
   const section=make('section','',results);make('h3','Field notes · '+rows.length,section);
   for(const item of rows){
    const card=make('article','',section);make('h3',item.name,card);
    make('p',item.addressHint||'Address not supplied — locate and verify',card);
    make('p',item.category+' · '+item.statusLabel,card);
    if(item.addressHint){
     const frontage={...deriveMlkFrontage(item.addressHint),...(mlkGisVerification[item.id]??mlkGisUnresolved[item.id]??{})};
     make('p',formatMlkFrontage(frontage),card);
     make('p',frontageDetail(frontage),card);
     make('p',cornerDetail(item),card);
     const gisUrl=gisPointUrl(frontage);if(gisUrl)addLink(card,'Open verified GIS address point',gisUrl);
    }
    if(item.notes)make('p',item.notes,card);
    if(item.addressHint&&item.mapEligible)addLink(card,'Open map',mapUrl(item.name+' '+item.addressHint));
   }
   if(!rows.length&&mode==='field')make('p','No matching field notes.',section);
  }
  if(mode!=='business'&&mode!=='field'){
   const rows=mlkLeaseOpportunities.filter(x=>(x.address+' '+x.area+' '+x.type+' '+x.asking+' '+x.notes).toLowerCase().includes(q));
   const section=make('section','',results);make('h3','Advertised commercial spaces · '+rows.length,section);
   for(const item of rows){
    const card=make('article','',section);make('h3',item.address,card);
    make('p',item.area+' · '+item.type+' · '+item.asking,card);
    make('p',item.notes,card);
    make('p',formatMlkFrontage(item),card);
    make('p',frontageDetail(item),card);
    make('p',cornerDetail(item),card);
    make('p','Advertised for lease — not confirmed vacant or currently available. Contact listing source to verify.',card);
    const gisUrl=gisPointUrl(item);if(gisUrl)addLink(card,'Open verified GIS address point',gisUrl);
    addLink(card,'Open map',mapUrl(item.address));addLink(card,'View listing source',item.source);
   }
   if(!rows.length&&mode==='space')make('p','No matching advertised-space records.',section);
  }
  if(!results.childElementCount)make('p','No matching records.',results);
 }
 input.addEventListener('input',render);
 button.addEventListener('click',()=>{render();dialog.showModal();input.focus();});
 document.body.append(dialog);
}
