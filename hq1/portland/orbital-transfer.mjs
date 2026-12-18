// Gameplay-only transfer data. Never use as proof of ownership or payment.
export function readOrbitalTransfer(search, airport) {
  const p = new URLSearchParams(search);
  if (p.get('flightVersion') !== '1' || p.get('arrival') !== 'spaceship' ||
      p.get('airport') !== airport || !['pdx','dca'].includes(airport)) return null;
  const heading = Number(p.get('heading') ?? 0);
  return {airport, heading: Number.isFinite(heading) ? ((heading%360)+360)%360 : 0};
}
export function orbitalReturnURL(airport, yaw) {
  if (!['pdx','dca'].includes(airport) || !Number.isFinite(yaw)) return null;
  const url = new URL('https://1age.world/');
  url.searchParams.set('flightVersion','1');
  url.searchParams.set('arrival','orbit');
  url.searchParams.set('airport',airport);
  url.searchParams.set('heading',String(((yaw*180/Math.PI%360)+360)%360));
  return url.href;
}
