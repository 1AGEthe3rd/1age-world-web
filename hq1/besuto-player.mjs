import { BESUTO_OUTFITS } from './besuto-travel.mjs';
import { loadAuthoredBesuto } from './besuto-authored.mjs';

export async function addBesutoPlayer(THREE, scene, state, heading) {
  const response = await fetch(new URL('./assets/besuto/' + BESUTO_OUTFITS[state.headwear], import.meta.url));
  if (!response.ok) throw new Error('Besuto outfit failed to load');
  const actor = await loadAuthoredBesuto(THREE, await response.blob(), {
    unitsPerMeter: 1, loaderUrl: 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js',
  });
  actor.root.rotation.y = heading + Math.PI;
  actor.root.visible = false;
  scene.add(actor.root);
  const camera = new THREE.PerspectiveCamera(64, 1, .07, 130);
  const target = new THREE.Vector3();
  const boom = new THREE.Vector3();
  let distance = 3.3;

  return {
    camera,
    hide() { actor.root.visible = false; },
    follow(eye, yaw, pitch, dx, dz, dt, clear) {
      camera.aspect = eye.aspect;
      camera.fov = eye.aspect < 1 ? 70 : 64;
      camera.updateProjectionMatrix();
      actor.root.position.set(eye.position.x, 0, eye.position.z);
      const steps = Math.hypot(dx,dz);
      if (steps > .0005) {
        const wanted = Math.atan2(dx,dz);
        const delta = wanted - actor.root.rotation.y;
        actor.root.rotation.y += Math.atan2(Math.sin(delta),Math.cos(delta)) * (1-Math.exp(-14*dt));
      }
      actor.animate(dt, (steps / Math.max(dt,.001)) / .3048);
      target.set(eye.position.x, 1.23, eye.position.z);
      const tilt = THREE.MathUtils.clamp(pitch+.20, -.16, .78);
      boom.set(Math.sin(yaw)*Math.cos(tilt), Math.sin(tilt), Math.cos(yaw)*Math.cos(tilt));
      let allowed = 3.3;
      for (let d=.22; d<=3.3; d+=.22) {
        if (!clear(target.x+boom.x*d,target.z+boom.z*d)) {
          allowed=Math.max(.15,d-.25);
          break;
        }
      }
      distance=Math.min(allowed,distance+(3.3-distance)*(1-Math.exp(-8*dt)));
      camera.position.copy(target).addScaledVector(boom,distance);
      camera.lookAt(target);
      actor.root.visible=distance>.7;
    },
  };
}
