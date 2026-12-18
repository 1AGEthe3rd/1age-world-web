import {unavailableBoard} from '../../world/gameplay/oregon-traffic.mjs';
import {weatherRegions} from '../../world/gameplay/weather-regions.mjs';
import {vehicleModels} from '../../world/gameplay/vehicle-models.mjs';
import {trafficProfile} from '../../world/gameplay/ambient-traffic.mjs';
export const portlandTransport=Object.freeze({
 region:'us-or-portland',weather:weatherRegions.portland,autosUrl:'https://1age.autos',inventoryStatus:'not-linked',
 routes:Object.freeze(['I-5','I-84','I-205','I-405','US-26'].map(id=>Object.freeze({id,geometryStatus:'research-required',signStatus:'research-required',drivable:false}))),
 source:'https://www.tripcheck.com/Pages/API',portal:'https://apiportal.odot.state.or.us/product/tripcheck-data-api',
 feedStatus:'not-connected',feedPolicy:'server-only credentials; source freshness and local segment validation required',
 refreshSources:Object.freeze({dmsStatusSeconds:60,roadwayDetectorSeconds:120,incidentsSeconds:30,roadWeatherSeconds:300}),
 trafficModes:Object.freeze(['off','preview','live']),initialMode:'off',maxPreviewFleet:48
});
export function portlandTrafficProfile(mode){
 // Live input is deliberately unavailable until an Oregon-specific authenticated backend validates observations.
 if(mode==='live')return {kind:'unavailable',count:0,speed:0};
 return trafficProfile(mode==='preview'?'preview':'off');
}
export function portlandBoardLines(){return [...unavailableBoard];}
export function discoverVehicle(modelId){const model=vehicleModels.find(v=>v.id===modelId);return model?{model,inventoryStatus:'not-linked',offers:[],autosUrl:portlandTransport.autosUrl}:null;}
