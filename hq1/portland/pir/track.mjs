import {makeCircuit} from '../../../world/gameplay/circuit.mjs';
export const pirReference=Object.freeze({name:'Portland International Raceway',realLengthMeters:3170,withoutChicaneMeters:3080,geometryStatus:'schematic-not-surveyed',source:'https://portlandraceway.com/?/about/track_facts',map:'https://portlandraceway.com/?/fan_guide/track_map',seasonalMode:'original-neon-holiday-concept',officialPartnership:false});
// Independently drawn schematic, clockwise; westbound front straight, chicane,
// western hairpin/S complex, sweeping northeast return, eastern final complex.
// Length scaled to the published nominal chicane distance, not surveyed coordinates.
export const pirCircuit=makeCircuit([[450,135],[125,135],[-55,135],[-85,109],[-110,109],[-148,135],[-365,135],[-427,106],[-430,53],[-385,12],[-329,28],[-300,67],[-256,65],[-224,12],[-239,-48],[-213,-91],[-120,-91],[-28,-116],[82,-109],[196,-73],[303,-12],[375,38],[432,36],[475,60],[490,97],[474,128]],pirReference.realLengthMeters,7);
