import * as THREE from 'three';

/**
 * Builds an articulated, anatomically proportioned 3D human (~1.75 m tall)
 * with sculpted head/hair/face, tailored jacket, trousers, shoes, and full
 * shoulder/elbow/hip/knee pivots for realistic idle & walking animations.
 */
export function createHuman({
  skinColor = '#dfb394',
  hairColor = '#2a1f1a',
  hairStyle = 'short', // 'short' | 'bob' | 'bun'
  jacketColor = '#2f3742',
  shirtColor = '#ebe7df',
  pantsColor = '#252930',
  shoeColor = '#1d1e22',
  heightScale = 1.0,
  seated = false,
} = {}) {
  const root = new THREE.Group();
  root.name = 'HUMAN_AVATAR';
  root.scale.setScalar(heightScale);

  const matSkin = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  const matHair = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const matJacket = new THREE.MeshStandardMaterial({
    color: jacketColor,
    roughness: 0.82,
    metalness: 0.02,
  });
  const matShirt = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.88,
    metalness: 0.0,
  });
  const matPants = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.86,
    metalness: 0.02,
  });
  const matShoe = new THREE.MeshStandardMaterial({
    color: shoeColor,
    roughness: 0.48,
    metalness: 0.12,
  });
  const matSole = new THREE.MeshStandardMaterial({
    color: '#d8d5ce',
    roughness: 0.85,
  });
  const matEyeWhite = new THREE.MeshStandardMaterial({ color: '#f2f0ec', roughness: 0.25 });
  const matIris = new THREE.MeshStandardMaterial({ color: '#2b2019', roughness: 0.15 });
  const matLip = new THREE.MeshStandardMaterial({ color: '#b57b6e', roughness: 0.55 });
  const matBelt = new THREE.MeshStandardMaterial({ color: '#2d231c', roughness: 0.45 });
  const matBuckle = new THREE.MeshStandardMaterial({ color: '#c8c0b0', metalness: 0.85, roughness: 0.25 });

  function makeMesh(geo, mat, px = 0, py = 0, pz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Body pivot (for subtle walk bob & torso lean)
  const body = new THREE.Group();
  root.add(body);

  // ---- Pelvis / Hips (y ≈ 0.90) ----
  const pelvis = makeMesh(new THREE.CylinderGeometry(0.145, 0.155, 0.15, 16), matPants, 0, 0.89, 0, 1.12, 1.0, 0.72);
  body.add(pelvis);
  // Belt + buckle
  body.add(makeMesh(new THREE.CylinderGeometry(0.148, 0.148, 0.036, 16), matBelt, 0, 0.96, 0, 1.12, 1.0, 0.73));
  body.add(makeMesh(new THREE.BoxGeometry(0.045, 0.034, 0.015), matBuckle, 0, 0.96, 0.109));

  // ---- Torso / Tailored Jacket ----
  const torso = new THREE.Group();
  torso.position.set(0, 0.96, 0);
  body.add(torso);

  // Inner shirt column
  torso.add(makeMesh(new THREE.CylinderGeometry(0.152, 0.132, 0.48, 16), matShirt, 0, 0.24, 0.01, 1.08, 1.0, 0.68));
  // Left & right jacket panels (slightly open in front showing shirt!)
  torso.add(makeMesh(new THREE.CylinderGeometry(0.168, 0.146, 0.49, 16, 1, false, Math.PI * 0.18, Math.PI * 1.64), matJacket, 0, 0.24, 0, 1.16, 1.0, 0.76));
  // Broad rounded shoulders
  torso.add(makeMesh(new THREE.SphereGeometry(0.085, 12, 10), matJacket, -0.185, 0.44, 0, 1.05, 0.88, 0.88));
  torso.add(makeMesh(new THREE.SphereGeometry(0.085, 12, 10), matJacket, 0.185, 0.44, 0, 1.05, 0.88, 0.88));
  // Subtle collar lapels
  const lapelL = makeMesh(new THREE.BoxGeometry(0.045, 0.19, 0.02), matJacket, -0.052, 0.39, 0.108);
  lapelL.rotation.z = 0.24;
  lapelL.rotation.y = 0.18;
  torso.add(lapelL);
  const lapelR = makeMesh(new THREE.BoxGeometry(0.045, 0.19, 0.02), matJacket, 0.052, 0.39, 0.108);
  lapelR.rotation.z = -0.24;
  lapelR.rotation.y = -0.18;
  torso.add(lapelR);
  // Jacket lower hem flare
  torso.add(makeMesh(new THREE.CylinderGeometry(0.15, 0.162, 0.12, 16), matJacket, 0, -0.02, -0.005, 1.14, 1.0, 0.76));

  // ---- Neck & Head ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.48, 0.005);
  torso.add(headGroup);

  // Neck
  headGroup.add(makeMesh(new THREE.CylinderGeometry(0.048, 0.058, 0.1, 14), matSkin, 0, 0.045, 0));

  // Sculpted head cranium + subtle jaw
  const cranium = makeMesh(new THREE.SphereGeometry(0.108, 20, 18), matSkin, 0, 0.18, 0.004, 0.88, 1.08, 0.96);
  headGroup.add(cranium);
  // Chin / jaw taper
  headGroup.add(makeMesh(new THREE.SphereGeometry(0.068, 14, 12), matSkin, 0, 0.118, 0.032, 0.86, 0.88, 0.92));
  // Nose bridge
  const nose = makeMesh(new THREE.BoxGeometry(0.022, 0.042, 0.032), matSkin, 0, 0.172, 0.104);
  nose.rotation.x = 0.18;
  headGroup.add(nose);
  // Ears
  headGroup.add(makeMesh(new THREE.SphereGeometry(0.024, 10, 8), matSkin, -0.095, 0.176, -0.005, 0.48, 1.0, 0.72));
  headGroup.add(makeMesh(new THREE.SphereGeometry(0.024, 10, 8), matSkin, 0.095, 0.176, -0.005, 0.48, 1.0, 0.72));

  // Eyes + eyebrows + lips
  [-0.034, 0.034].forEach((ex) => {
    headGroup.add(makeMesh(new THREE.SphereGeometry(0.013, 10, 8), matEyeWhite, ex, 0.194, 0.092, 1.15, 0.75, 0.65));
    headGroup.add(makeMesh(new THREE.SphereGeometry(0.007, 8, 8), matIris, ex, 0.194, 0.1, 1.0, 1.0, 0.6));
    headGroup.add(makeMesh(new THREE.BoxGeometry(0.028, 0.006, 0.01), matHair, ex, 0.214, 0.096));
  });
  headGroup.add(makeMesh(new THREE.BoxGeometry(0.038, 0.009, 0.01), matLip, 0, 0.132, 0.096));

  // Hair styling
  headGroup.add(makeMesh(new THREE.SphereGeometry(0.114, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), matHair, 0, 0.192, -0.008, 0.92, 1.08, 1.02));
  if (hairStyle === 'bob') {
    headGroup.add(makeMesh(new THREE.CylinderGeometry(0.105, 0.112, 0.16, 16), matHair, 0, 0.15, -0.022, 0.98, 1.0, 0.88));
  } else if (hairStyle === 'bun') {
    headGroup.add(makeMesh(new THREE.SphereGeometry(0.056, 12, 10), matHair, 0, 0.22, -0.115));
  } else {
    // Textured short top sweep
    const sweep = makeMesh(new THREE.SphereGeometry(0.088, 14, 10), matHair, 0.01, 0.275, 0.038, 1.15, 0.45, 0.95);
    sweep.rotation.z = -0.12;
    headGroup.add(sweep);
  }

  // ---- Articulated Arms ----
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.42, 0);
    torso.add(shoulder);

    // Upper arm
    shoulder.add(makeMesh(new THREE.CylinderGeometry(0.056, 0.048, 0.29, 12), matJacket, 0, -0.145, 0));

    // Elbow pivot
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    // Forearm
    elbow.add(makeMesh(new THREE.CylinderGeometry(0.046, 0.037, 0.26, 12), matJacket, 0, -0.13, 0));
    // Shirt cuff peeking out
    elbow.add(makeMesh(new THREE.CylinderGeometry(0.036, 0.035, 0.035, 10), matShirt, 0, -0.26, 0));
    // Sculpted hand
    elbow.add(makeMesh(new THREE.SphereGeometry(0.036, 10, 8), matSkin, 0, -0.31, 0.008, 0.72, 1.25, 0.95));

    return { shoulder, elbow };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ---- Articulated Legs ----
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, 0.86, 0);
    body.add(hip);

    // Thigh
    hip.add(makeMesh(new THREE.CylinderGeometry(0.078, 0.062, 0.42, 14), matPants, 0, -0.21, 0, 1.0, 1.0, 1.05));

    // Knee pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    // Calf / shin
    knee.add(makeMesh(new THREE.CylinderGeometry(0.06, 0.044, 0.39, 14), matPants, 0, -0.195, 0));

    // Sculpted shoe + light sole
    const shoe = new THREE.Group();
    shoe.position.set(0, -0.405, 0.045);
    knee.add(shoe);
    shoe.add(makeMesh(new THREE.BoxGeometry(0.088, 0.056, 0.21), matShoe, 0, 0.015, 0.015));
    shoe.add(makeMesh(new THREE.SphereGeometry(0.046, 10, 8), matShoe, 0, 0.01, 0.105, 0.95, 0.62, 1.15));
    shoe.add(makeMesh(new THREE.BoxGeometry(0.092, 0.022, 0.24), matSole, 0, -0.02, 0.025));

    return { hip, knee };
  }

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // ---- Animation State ----
  let walkPhase = 0;

  function updateAnimation(dt, speed = 0, elapsed = 0) {
    if (seated) {
      body.position.y = 0.51 / heightScale - 0.86;
      for (const leg of [legL, legR]) {
        leg.hip.rotation.x = -1.43;
        leg.knee.rotation.x = 1.46;
      }
      for (const arm of [armL, armR]) {
        arm.shoulder.rotation.x = -0.38;
        arm.elbow.rotation.x = -1.06;
      }
      torso.rotation.x = 0.1;
      headGroup.rotation.y = Math.sin(elapsed * 0.58 + root.position.x) * 0.16;
      return;
    }
    const isMoving = speed > 0.08;
    if (isMoving) {
      walkPhase += dt * (4.2 + speed * 2.2);
      const stride = Math.min(1, speed / 1.8) * 0.52;
      const swing = Math.sin(walkPhase);
      const liftL = Math.max(0, Math.cos(walkPhase));
      const liftR = Math.max(0, -Math.cos(walkPhase));

      legL.hip.rotation.x = swing * stride;
      legR.hip.rotation.x = -swing * stride;
      legL.knee.rotation.x = liftL * stride * 0.85;
      legR.knee.rotation.x = liftR * stride * 0.85;

      armL.shoulder.rotation.x = -swing * stride * 0.72;
      armR.shoulder.rotation.x = swing * stride * 0.72;
      armL.elbow.rotation.x = -0.22 - Math.max(0, -swing) * 0.25;
      armR.elbow.rotation.x = -0.22 - Math.max(0, swing) * 0.25;

      // Subtle vertical hip bob & torso twist
      body.position.y = Math.abs(Math.cos(walkPhase)) * 0.032 * stride;
      torso.rotation.y = swing * 0.08;
      torso.rotation.x = 0.04;
      headGroup.rotation.y = -swing * 0.04;
    } else {
      // Smooth return to relaxed natural breathing idle pose
      const lerpK = Math.min(1, dt * 8);
      legL.hip.rotation.x *= 1 - lerpK;
      legR.hip.rotation.x *= 1 - lerpK;
      legL.knee.rotation.x *= 1 - lerpK;
      legR.knee.rotation.x *= 1 - lerpK;
      armL.shoulder.rotation.x *= 1 - lerpK;
      armR.shoulder.rotation.x *= 1 - lerpK;
      armL.elbow.rotation.x += (-0.14 - armL.elbow.rotation.x) * lerpK;
      armR.elbow.rotation.x += (-0.14 - armR.elbow.rotation.x) * lerpK;
      body.position.y *= 1 - lerpK;
      torso.rotation.x *= 1 - lerpK;
      torso.rotation.y *= 1 - lerpK;

      // Gentle breathing & ambient head look
      const breath = Math.sin(elapsed * 1.9);
      torso.scale.y = 1 + breath * 0.012;
      headGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.08;
    }
  }

  if (seated) updateAnimation(0);
  return {
    root,
    updateAnimation,
  };
}
