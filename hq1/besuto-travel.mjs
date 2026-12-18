// Shared NNB / HQ1 travel contract. Outfit IDs select first-party bundled assets.
export const NNB_VENUE = 'hq1-nnb-gym';
export const DEFAULT_BESUTO_OUTFIT = 'rainwear';
export const BESUTO_OUTFITS = Object.freeze({
  standard: 'besuto.glb',
  balaclava: 'besuto-balaclava.glb',
  rainwear: 'besuto-rainwear.glb',
});

export function besutoTravelState(search) {
  const params = new URLSearchParams(search);
  const outfit = params.get('headwear');
  const look = Number(params.get('lookSensitivity') ?? '1');
  return {
    headwear: Object.hasOwn(BESUTO_OUTFITS, outfit) ? outfit : DEFAULT_BESUTO_OUTFIT,
    lookSensitivity: Number.isFinite(look) ? Math.max(.5, Math.min(2, look)) : 1,
  };
}

export function isTravelReview(location) {
  const host = location.hostname;
  return new URLSearchParams(location.search).get('travelReview') === '1' &&
    (host === 'localhost' || host === '127.0.0.1' || host.endsWith('--preview.chatgpt.site'));
}

function destination(base, direction, state) {
  const review = isTravelReview(base);
  const url = direction === 'hq1'
    ? new URL(review ? '/hq1/' : 'https://1age.space/hq1/', base.origin)
    : new URL(review ? '/nnb/suite-2021-space.html' : 'https://nonamebesuto.com/suite-2021-space.html', base.origin);
  url.searchParams.set('avatar', 'besuto');
  const clean = besutoTravelState(new URLSearchParams(state));
  url.searchParams.set('headwear', clean.headwear);
  url.searchParams.set('lookSensitivity', clean.lookSensitivity);
  if (review) url.searchParams.set('travelReview', '1');
  return url;
}

export function hq1FromBesuto(base, state) {
  const url = destination(base, 'hq1', state);
  url.searchParams.set('return', NNB_VENUE);
  return url.href;
}

export function besutoFromHQ1(base, state) {
  const url = destination(base, 'nnb', state);
  url.searchParams.set('from', 'hq1');
  url.searchParams.set('venue', NNB_VENUE);
  return url.href;
}
