// Regional wildlife catalog. Occurrence evidence is city-scale, not a live sighting.
const birdSurvey='https://storymaps.arcgis.com/stories/89b80f38e0fc4d3886db689d09a2d64c';
const squirrels='https://birdallianceoregon.org/our-work/rehabilitate-wildlife/having-a-wildlife-problem/urban-squirrels/';
const species=(id,name,scientificName,model,habitats,source,establishment='native')=>Object.freeze({id,name,scientificName,model,habitats:Object.freeze(habitats),source,establishment});
const urbanBirds=['urban-street','tree-lined-courtyard','park'];
const portland=Object.freeze([
 species('american-crow','American crow','Corvus brachyrhynchos','bird',urbanBirds,'https://birdallianceoregon.org/our-work/rehabilitate-wildlife/having-a-wildlife-problem/urban-crows/'),
 species('american-robin','American robin','Turdus migratorius','bird',['tree-lined-courtyard','park'],birdSurvey),
 species('black-capped-chickadee','Black-capped chickadee','Poecile atricapillus','bird',['tree-lined-courtyard','park'],birdSurvey),
 species('dark-eyed-junco','Dark-eyed junco','Junco hyemalis','bird',['tree-lined-courtyard','park'],birdSurvey),
 species('eastern-fox-squirrel','Eastern fox squirrel','Sciurus niger','squirrel',['tree-lined-courtyard','park'],squirrels,'introduced-established'),
 species('eastern-gray-squirrel','Eastern gray squirrel','Sciurus carolinensis','squirrel',['tree-lined-courtyard','park'],squirrels,'introduced-established')
]);
export const WILDLIFE_REGIONS=Object.freeze({'us-or-portland':portland});
export function regionalSpecies(region,habitat){
 if(!Object.hasOwn(WILDLIFE_REGIONS,region))return [];
 return WILDLIFE_REGIONS[region].filter(s=>s.habitats.includes(habitat));
}
// Explicit illustrative scene budgets, not local census or relative abundance.
export function regionalSpawnPlan(region,habitat){
 const eligible=regionalSpecies(region,habitat);
 const ids=habitat==='urban-street'?['american-crow','american-crow','american-crow','american-crow']:
 habitat==='tree-lined-courtyard'?['american-crow','american-robin','black-capped-chickadee','dark-eyed-junco','eastern-fox-squirrel','eastern-gray-squirrel']:[];
 return ids.map(id=>eligible.find(s=>s.id===id)).filter(Boolean);
}
