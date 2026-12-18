import * as THREE from '../space/shared/three.module.js';

export const HQ1_VISUAL_QUALITY_PROFILES = Object.freeze({
  balanced: Object.freeze({ maxPixelRatio: 1.5, shadows: false }),
  cinematic: Object.freeze({ maxPixelRatio: 2, shadows: true, shadowMapSize: 1024, exposure: 1.08 }),
});

// Cinematic is an opt-in review preset. Production stays on the existing balanced
// renderer until desktop/mobile captures and performance checks are approved.
export function applyHQ1VisualQuality({ renderer, scene, sun, profile = 'balanced', devicePixelRatio = 1 }) {
  const selected = Object.hasOwn(HQ1_VISUAL_QUALITY_PROFILES, profile) ? profile : 'balanced';
  const settings = HQ1_VISUAL_QUALITY_PROFILES[selected];
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  renderer.setPixelRatio(Math.min(settings.maxPixelRatio, ratio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  if (settings.shadows) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = settings.exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    if (sun?.isDirectionalLight) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(settings.shadowMapSize, settings.shadowMapSize);
      sun.shadow.camera.left = -42;
      sun.shadow.camera.right = 42;
      sun.shadow.camera.top = 42;
      sun.shadow.camera.bottom = -42;
      sun.shadow.camera.near = 0.5;
      sun.shadow.camera.far = 140;
      sun.shadow.bias = -0.0002;
      sun.shadow.normalBias = 0.025;
      sun.shadow.camera.updateProjectionMatrix();
    }

    scene.traverse(object => {
      if (!object.isMesh && !object.isInstancedMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      const translucent = materials.some(material => material?.transparent && material.opacity < 0.98);
      object.castShadow = !translucent;
      object.receiveShadow = true;
    });
  }

  return Object.freeze({ profile: selected, pixelRatio: Math.min(settings.maxPixelRatio, ratio), shadows: settings.shadows });
}
