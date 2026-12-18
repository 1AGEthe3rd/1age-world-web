// HQ1 / NE MLK & Alberta — illustrative accessible crossing transitions.
 // These scene coordinates fit the compressed 1AGE streetscape and are not a survey.
 // No pedestrian signal, countdown, or audible APS is asserted for this intersection.
export const albertaCrossingApproaches=Object.freeze(
  [-1,1].flatMap(side=>[6.4,19.6].map(z=>Object.freeze({
    id:`${side>0?'east':'west'}-${z===6.4?'south':'north'}`,
    side,z,modelX:side*6.7,modelZ:z,physicalPlacementVerified:false,
  })))
);
export function buildAlbertaCrossingAccess({box}){
  const built=[];
  for(const approach of albertaCrossingApproaches){
    const {side,z}=approach;
    // The curb gap is formed by the matching split in streetscape.mjs.
    const landing=box(side*7.62,.085,z,1.05,.025,2.45,'#c9c4ba');
    const ramp=box(side*6.78,.105,z,1.20,.085,2.45,'#b9b4aa');
    ramp.rotation.z=side*.055;
    // Detectable warning field at the street edge: individual raised truncated-dome cues.
    for(let dx=0;dx<3;dx++)for(let dz=0;dz<10;dz++){
      box(side*(6.10+dx*.14),.158,z-1.00+dz*.22,.075,.025,.075,'#d2b86e');
    }
    // Contrasting ramp edge strips make the transition legible in the low-detail scene.
    for(const edge of [-1,1]){
      box(side*6.78,.153,z+edge*1.20,1.16,.018,.045,'#e3ded2');
    }
    built.push({approach,landing,ramp});
  }
  return built;
}
