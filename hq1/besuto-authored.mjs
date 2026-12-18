// The authored model is an optional visual layer over the existing gameplay actor.
export async function loadAuthoredBesuto(THREE, file, { unitsPerMeter = 1 / .3048, loaderUrl =
    'https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/loaders/GLTFLoader.js' } = {}) {
  const bytes = await file.arrayBuffer();
  const header = new DataView(bytes);
  if (header.byteLength < 20 || header.getUint32(0, true) !== 0x46546c67 ||
      header.getUint32(4, true) !== 2 || header.getUint32(16, true) !== 0x4e4f534a ||
      header.getUint32(12, true) > header.byteLength - 20) {
    throw new Error('Choose a binary glTF 2.0 file.');
  }
  const manifest = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, header.getUint32(12, true))));
  if ([...(manifest.buffers ?? []), ...(manifest.images ?? [])].some(item => item.uri && !item.uri.startsWith('data:'))) {
    throw new Error('Embed geometry and textures in the GLB for local review.');
  }
  const { GLTFLoader } = await import(loaderUrl);
  const gltf = await new GLTFLoader().parseAsync(bytes, '');
  const meshes = [];
  gltf.scene.traverse(node => {
    if (node.isSkinnedMesh) meshes.push(node);
    if (node.isMesh) node.castShadow = node.receiveShadow = true;
  });
  if (!meshes.some(mesh => mesh.skeleton.bones.length >= 2)) {
    throw new Error('Export a skinned mesh with an armature.');
  }

  const clips = ['Idle', 'Walk', 'Run'].map(name => {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (!clip || clip.duration <= 0 || !clip.tracks.length) {
      throw new Error(`Missing animated clip: ${name}`);
    }
    return clip;
  });
  const bounds = new THREE.Box3().setFromObject(gltf.scene);
  const height = bounds.max.y - bounds.min.y;
  if (height < 1.2 || height > 2.5 || Math.abs(bounds.min.y) > .15) {
    throw new Error('Export in meters, with the sole of the boots at Y=0.');
  }

  const root = new THREE.Group();
  root.add(gltf.scene);
  root.scale.setScalar(unitsPerMeter);
  // Pose the authored skeleton itself: clothing and headwear stay on the same mesh.
  const bones = new Map();
  const boneKey = name => name.replace(/[^a-z0-9]/gi,'').toLowerCase();
  gltf.scene.traverse(node => { if (node.isBone) bones.set(boneKey(node.name), node); });
  const arms = ['L','R'].map(suffix => ({
    upper: bones.get(boneKey('UpperArm.'+suffix)),
    fore: bones.get(boneKey('Forearm.'+suffix)),
    hand: bones.get(boneKey('Hand.'+suffix)),
  }));
  const boxingReady = arms.every(arm => arm.upper && arm.fore && arm.hand);
  const vec = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  const worldPos = bone => bone.getWorldPosition(vec());
  function aimBone(bone, child, target) {
    const origin = worldPos(bone);
    const from = worldPos(child).sub(origin).normalize();
    const to = target.clone().sub(origin).normalize();
    if (!from.lengthSq() || !to.lengthSq()) return;
    const world = bone.getWorldQuaternion(new THREE.Quaternion());
    const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    const delta = new THREE.Quaternion().setFromUnitVectors(from,to);
    bone.quaternion.copy(parent.invert().multiply(delta.multiply(world)));
    bone.updateMatrixWorld(true);
  }
  function poseArm(arm, target, pole) {
    const a = worldPos(arm.upper), b = worldPos(arm.fore), c = worldPos(arm.hand);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
    if (l1 < .001 || l2 < .001) return;
    const direction = target.clone().sub(a);
    const distance = Math.max(Math.abs(l1-l2)+.001, Math.min(l1+l2-.001,direction.length()));
    if (!direction.lengthSq()) return;
    direction.normalize();
    const perpendicular = pole.clone().sub(a);
    perpendicular.addScaledVector(direction,-perpendicular.dot(direction)).normalize();
    if (!perpendicular.lengthSq()) return;
    const along = (l1*l1-l2*l2+distance*distance)/(2*distance);
    const height = Math.sqrt(Math.max(0,l1*l1-along*along));
    const elbow = a.clone().addScaledVector(direction,along).addScaledVector(perpendicular,height);
    const wrist = a.clone().addScaledVector(direction,distance);
    aimBone(arm.upper,arm.fore,elbow);
    aimBone(arm.fore,arm.hand,wrist);
  }
  const posedBones = boxingReady ? arms.flatMap(arm=>[arm.upper,arm.fore]) : [];
  const animationQuaternions = posedBones.map(bone=>bone.quaternion.clone());
  let trainingBlend = 0;
  let gaitSpeed = 0;
  function poseBoxing(dt, state) {
    trainingBlend += ((state?.active && boxingReady ? 1 : 0)-trainingBlend)*(1-Math.exp(-dt*22));
    if (!boxingReady || trainingBlend < .002) return;
    root.updateMatrixWorld(true);
    const strike = state?.strike;
    for (let i=0;i<arms.length;i++) {
      const arm=arms[i], side=i===0?-1:1;
      const lead=state?.stance==='southpaw'?1:0;
      const guard=state?.guard;
      const lean=(state?.slip??0)*.055;
      const start=vec(side*(guard?.145:.19)+lean,guard?1.43:1.34,i===lead?.25:.20);
      const end=start.clone();
      if (strike?.side===i) {
        const extension=Math.sin(Math.PI/2*Math.max(0,Math.min(1,strike.time<=strike.peak?
          strike.time/strike.peak:(strike.duration-strike.time)/(strike.duration-strike.peak))));
        const impact=strike.arc?vec(-side*.06,1.30,.34):strike.rise?vec(side*.07,1.46,.30):vec(side*.11,1.25,.43);
        end.lerp(impact,extension);
        if(strike.arc)end.x+=side*.10*Math.sin(Math.PI*extension);
      }
      const target=root.localToWorld(end);
      target.lerp(worldPos(arm.hand),1-trainingBlend);
      poseArm(arm,target,root.localToWorld(vec(side*.51,1.03,.06)));
    }
  }
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const actions = clips.map(clip => mixer.clipAction(clip));
  const weights = [1, 0, 0];
  actions.forEach((action, i) => action.play().setEffectiveWeight(weights[i]));
  return {
    root, boxingReady,
    glovePosition(side, target) {
      const arm=arms[side];
      if (!boxingReady || !arm) return false;
      root.updateMatrixWorld(true);
      const wrist=worldPos(arm.hand);
      const direction=wrist.clone().sub(worldPos(arm.fore)).normalize();
      target.copy(wrist).addScaledVector(direction,.055*unitsPerMeter);
      return true;
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(gltf.scene);
      root.removeFromParent();
      const resources = new Set();
      root.traverse(node => {
        if (!node.isMesh) return;
        resources.add(node.geometry);
        for (const material of [node.material].flat()) {
          resources.add(material);
          for (const value of Object.values(material)) {
            if (value?.isTexture) resources.add(value);
          }
        }
        if (node.isSkinnedMesh) resources.add(node.skeleton);
      });
      for (const resource of resources) resource.dispose();
    },
    animate(dt, speed, training) {
      gaitSpeed += (Math.max(0,speed)-gaitSpeed)*(1-Math.exp(-dt*10));
      const walk = Math.min(gaitSpeed / 3.8, 1);
      const run = training?.active ? 0 : THREE.MathUtils.smoothstep(gaitSpeed, 5.5, 12.5);
      const targets = [1 - walk, walk * (1 - run), walk * run];
      const blend = 1 - Math.exp(-dt * 12);
      for (let i = 0; i < actions.length; i++) {
        weights[i] += (targets[i] - weights[i]) * blend;
        actions[i].setEffectiveWeight(weights[i]);
      }
      actions[1].setEffectiveTimeScale(THREE.MathUtils.clamp(gaitSpeed / 5, .40, 1.35));
      actions[2].setEffectiveTimeScale(THREE.MathUtils.clamp(gaitSpeed / 12.5, .65, 1.3));
      // Restore animation values before mixing so an unchanged animation channel cannot retain our IK override.
      posedBones.forEach((bone,i)=>bone.quaternion.copy(animationQuaternions[i]));
      mixer.update(dt);
      posedBones.forEach((bone,i)=>animationQuaternions[i].copy(bone.quaternion));
      poseBoxing(dt,training);
    },
  };
}
