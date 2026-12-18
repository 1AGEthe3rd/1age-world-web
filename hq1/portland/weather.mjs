import {attachPortlandSky} from './portland-sky.mjs';
import {weatherRegions,weatherPreview} from '../../world/gameplay/weather-regions.mjs';
export function portlandSky(scene,sun,ambient,roadMaterials){
  const preview=weatherPreview(location.search);
  return attachPortlandSky({scene,sun,ambient,...weatherRegions.portland,status:document.querySelector('#weather'),roadMaterials,preview});
}
