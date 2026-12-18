import { nlcDoors, nlcSite } from './northleftchef-site.mjs';

export const neighborhood = {
  id: 'hq1-portland-sol-road',
  arrival: { x: -9.7, z: 10, heading: 0 },
  venues: [
    {
      id: 'hq1-nnb-gym',
      neighborhoodId: 'hq1-portland-sol-road',
      name: 'No Name Besuto',
      operator: 'No Name Besuto',
      category: 'Training gym',
      position: { x: -17.2, z: -31 },
      orientation: Math.PI / 2,
      appearance: { width: 15, depth: 10, height: 6.5, color: '#a25c46', accent: '#323d37', style: 'gym' },
      entrance: { x: -12, z: -31, range: 2.6 },
      arrival: { x: -9.6, z: -31, heading: Math.PI / 2 },
      destination: { url: 'https://nonamebesuto.com/', mode: 'link' },
      status: 'Virtual concept',
    },
    {
      id: 'hq1-alberta-workroom',
      neighborhoodId: 'hq1-portland-sol-road',
      name: 'Alberta Workroom',
      operator: '1AGE Space demonstration',
      category: 'Commercial shell',
      position: { x: -17.3, z: -14.1 },
      orientation: Math.PI / 2,
      appearance: { width: 11.4, depth: 9, height: 5.8, color: '#c0a081', accent: '#33504b', style: 'workshop' },
      entrance: { x: -12.1, z: -14.1, range: 2.6 },
      arrival: { x: -9.7, z: -14.1, heading: Math.PI / 2 },
      destination: { url: 'https://1age.space/hq1/?inside=hq1-alberta-workroom', mode: 'link', interior: 'workroom' },
      status: 'Fictional demonstration space',
    },
    {
      id: 'hq1-northleftchef',
      neighborhoodId: 'hq1-portland-sol-road',
      name: 'NorthLeftChef',
      operator: 'NorthLeftChef',
      category: 'Café and music studio',
      position: nlcSite.position,
      orientation: 0,
      appearance: { width:nlcSite.width, depth:nlcSite.depth, height:nlcSite.height, style:'nlc' },
      entrances: nlcDoors,
      arrival: nlcDoors[0].arrival,
      destination: { url: 'https://northleftchef.com/', mode: 'link' },
      status: 'Virtual venue · 5601 NE MLK reference',
    },
  ],
};

// Kept outside neighborhood.venues to avoid duplicating the existing Javan facade.
export const javanVenue = {
  id:'hq1-javan-imports',name:'Javan Imports',neighborhoodId:neighborhood.id,
  entrance:{x:-10.6,z:84,range:1.5},
  arrival:{x:-9.7,z:84,heading:Math.PI/2},
  destination:{url:'https://1age.space/hq1/?inside=hq1-javan-imports',mode:'link',interior:'javan'},
  status:'Independent virtual demonstration'
};
export const openhausRadioVenue={
  id:'hq1-openhaus-radio',name:'openHAUS — NLC Radio demo',neighborhoodId:neighborhood.id,
  entrance:{x:15.05,z:4.1,range:1.0},
  arrival:{x:15.05,z:4.1,heading:0},
  destination:{url:'https://1age.space/hq1/?inside=hq1-openhaus-radio',mode:'link',interior:'nlc-radio'},
  status:'Proposed radio workspace · independent demo'
};
// Directory-only concept. No surveyed exterior or fabricated street arrival.
export const urbanKingdomVenue={
 id:'hq1-urban-kingdom',name:'Urban Kingdom — merch concept',neighborhoodId:neighborhood.id,
 directoryOnly:true,arrival:neighborhood.arrival,
 destination:{url:'https://1age.space/hq1/?inside=hq1-urban-kingdom',mode:'link',interior:'urban-merch'},
 status:'Independent virtual concept · exit to HQ1 start'
};
const enterableVenues=[...neighborhood.venues,javanVenue,openhausRadioVenue,urbanKingdomVenue];
export function approachAt(x, z, venues = enterableVenues) {
  let closest = Infinity;
  let result = null;
  for (const venue of venues) {
    if (venue.directoryOnly || venue.destination?.mode !== 'link') continue;
    for (const door of venue.entrances ?? [venue.entrance]) {
      const distance = Math.hypot(door.x-x, door.z-z);
      if (distance > door.range || distance >= closest) continue;
      closest = distance;
      result = { venue, door };
    }
  }
  return result;
}

export function entranceAt(x, z, venues = neighborhood.venues) {
  return approachAt(x,z,venues)?.venue ?? null;
}

export function venueUrl(venue, door) {
  const url = new URL(venue.destination.url);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Venue destinations require a public HTTPS URL');
  url.searchParams.set('from', 'hq1');
  url.searchParams.set('venue', venue.id);
  if (venue.entrances?.some(item=>item.id===door)) url.searchParams.set('door',door);
  return url.href;
}

export function arrivalFor(search) {
  const params = new URLSearchParams(search);
  const venue = enterableVenues.find(item => item.id === params.get('return'));
  if (!venue && params.get('stop') === 'jarrett') return { x:-8.9, z:-158, heading:Math.PI };
  return venue?.entrances?.find(item=>item.id===params.get('door'))?.arrival ?? venue?.arrival ?? neighborhood.arrival;
}

export function interiorFor(search) {
  const key = new URLSearchParams(search).get('inside');
  return enterableVenues.find(venue => venue.id === key && venue.destination.interior) ?? null;
}

export function returnToVenue(venue) {
  return '?return=' + encodeURIComponent(venue.id);
}
