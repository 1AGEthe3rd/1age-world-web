// Map-center alignment, not surveyed centerlines or footprints.
import {anchorPoint} from './geographic-anchors.mjs';
export const [archX,hStreet]=anchorPoint('friendship-archway');
export const [arenaX,arenaZ]=anchorPoint('capital-one-arena');
export const seventh=archX-14,sixth=arenaX+60,fStreet=arenaZ+59;
export const downtownBounds=Object.freeze([seventh-92,hStreet-18,sixth+90,fStreet+50]);
export const downtownArrivals=Object.freeze({station:Object.freeze([seventh+10,hStreet+15]),arena:Object.freeze([arenaX-39,fStreet-9]),arch:Object.freeze([seventh-11,hStreet+9])});
export const arenaFootprint=Object.freeze([arenaX-48,arenaZ-47,arenaX+48,arenaZ+47]);
export const tileKey=(x,z)=>Math.floor(x/320)+'_'+Math.floor(z/320);
