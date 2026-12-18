// A separately labeled fictional design environment, not a base map.
import {createCommunityScene} from '../world/gameplay/community-kit.mjs';
export const communitySuite=Object.freeze({parent:'community-design-lab',title:'1AGE Community Design Lab',address:'Original civilian community concept',type:'community-design'});
export function createCommunityDesign(T){return createCommunityScene(T);}
