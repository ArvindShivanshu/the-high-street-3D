import * as THREE from 'three';
import { foliage } from './landscape.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addCourtyardTree(parent, x, y, z, scale = 1, matTrunk) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 2.4, 10), matTrunk);
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  g.add(trunk);

  // Subtle multi-branch canopy
  const branches = [
    [0.0, 2.9, 0.0, 1.15, 0.92, 1.15],
    [0.75, 2.55, 0.45, 0.85, 0.72, 0.82],
    [-0.78, 2.65, -0.35, 0.88, 0.76, 0.85],
    [0.4, 3.15, -0.62, 0.78, 0.68, 0.78],
    [-0.42, 3.1, 0.55, 0.74, 0.66, 0.74],
    [0.12, 3.65, 0.08, 0.82, 0.65, 0.8],
  ];
  branches.forEach(([bx, by, bz, sx]) => {
    const dir = new THREE.Vector3(bx, by - 1.45, bz);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.07, dir.length(), 7), matTrunk);
    branch.position.copy(dir).multiplyScalar(0.5);
    branch.position.y += 1.45;
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    g.add(branch);
    foliage(g, bx, by, bz, sx * 1.08, 620);
  });

  parent.add(g);
  return g;
}

function addPlanterWithGrasses(parent, x, z, w, d, matConcrete, matSoil) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addBox(g, w, 0.44, d, 0, 0.22, 0, matConcrete, true, true);
  addBox(g, w - 0.18, 0.06, d - 0.18, 0, 0.42, 0, matSoil, false, true);

  const nx = Math.floor(w / 0.38), nz = Math.floor(d / 0.38);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const gx = -w / 2 + (i + 0.5) * w / nx;
      const gz = -d / 2 + (j + 0.5) * d / nz;
      const bush = (i + 2 * j) % 4 === 0;
      foliage(g, gx, bush ? 0.54 : 0.44, gz, 0.29 + (i % 3) * 0.06, bush ? 480 : 185, !bush);
    }
  }
  parent.add(g);
}

function addBollardLight(parent, x, z, matMetal, matLED, matPool) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addBox(g, 0.11, 0.6, 0.11, 0, 0.3, 0, matMetal, true, true);
  addBox(g, 0.102, 0.11, 0.102, 0, 0.65, 0, matLED, false, false);
  addBox(g, 0.12, 0.05, 0.12, 0, 0.73, 0, matMetal, true, false);
  parent.add(g);

  // A soft, precomputed pool of warm light avoids a dynamic light per post.
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), matPool);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(x, 0.006, z);
  pool.userData.decorative = true;
  parent.add(pool);
}

function addSedanSilhouette(parent, x, z, rotY) {
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = rotY;
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#39404a', metalness: 0.72, roughness: 0.24 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#18202b', metalness: 0.9, roughness: 0.1 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#adb4bd', metalness: 0.85, roughness: 0.28 });

  addBox(car, 4.35, 0.56, 1.82, 0, 0.54, 0, bodyMat);
  addBox(car, 2.15, 0.48, 1.56, -0.15, 1.02, 0, glassMat);
  addBox(car, 1.75, 0.08, 1.52, -0.18, 1.27, 0, bodyMat);
  [[-1.32, 0.9], [1.32, 0.9], [-1.32, -0.9], [1.32, -0.9]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 24), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.32, wz);
    car.add(wheel);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(wx, 0.32, wz);
    car.add(rim);
  });
  parent.add(car);
}

export function createSite(textures) {
  const root = new THREE.Group();
  root.name = 'SITE_AND_CONTEXT';

  const matPlaza = new THREE.MeshStandardMaterial({
    map: textures.plazaPaver.map,
    normalMap: textures.plazaPaver.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.plazaPaver.roughnessMap,
    roughness: 0.94,
    metalness: 0.06,
    color: '#ffffff',
  });

  const matRearBrick = new THREE.MeshStandardMaterial({
    map: textures.rearBrick.map,
    normalMap: textures.rearBrick.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.78,
    color: '#9c9fa3',
  });

  const matAsphalt = new THREE.MeshStandardMaterial({
    map: textures.asphalt.map,
    roughnessMap: textures.asphalt.roughnessMap,
    roughness: 0.88,
    metalness: 0.14,
    transparent: true,
    opacity: 0.62, // lets real-time planar reflector shine through damp twilight road!
  });

  const matConcrete = new THREE.MeshStandardMaterial({
    map: textures.archConcrete.map,
    normalMap: textures.archConcrete.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.88,
    color: '#bdbcb7',
  });

  const matSoil = new THREE.MeshStandardMaterial({ color: '#2b241d', roughness: 1.0 });
  
  const matTrunk = new THREE.MeshStandardMaterial({ color: '#504235', roughness: 0.92 });

  const matBlack = new THREE.MeshStandardMaterial({ color: '#1b1f25', roughness: 0.4, metalness: 0.7 });
  const matBollardLED = new THREE.MeshStandardMaterial({
    color: '#fff1d6',
    emissive: '#ffcf86',
    emissiveIntensity: 1.8,
  });

  // Main ground apron & sidewalk plaza (slightly raised curb at z = 7.6)
  addBox(root, 46, 0.1, 10.6, 0, -0.05, 2.3, matPlaza, false, true);
  // Crisp sidewalk curb along street
  addBox(root, 46, 0.14, 0.28, 0, 0.01, 7.65, matConcrete, true, true);

  // Rear interlocking paver parking & service court (Image 7)
  addBox(root, 46, 0.1, 13.5, 0, -0.05, -9.75, matRearBrick, false, true);

  // Foreground damp asphalt street (above planar reflector at y = -0.06)
  const roadGeo = new THREE.PlaneGeometry(86, 11.5);
  const roadMesh = new THREE.Mesh(roadGeo, matAsphalt);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(0, -0.055, 13.55);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Subtle white dashed road lane markings
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#d4d6d9', roughness: 0.7 });
  for (let x = -36; x <= 36; x += 6.5) {
    addBox(root, 2.6, 0.01, 0.12, x, -0.048, 10.6, stripeMat, false, true);
  }

  // Front raised planters, concrete benches & bollard lights (matching Images 1, 4, 6)
  const zPlanter = 6.2;
  addPlanterWithGrasses(root, -6.2, zPlanter, 3.2, 1.15, matConcrete, matSoil);
  addPlanterWithGrasses(root, -0.5, zPlanter, 2.8, 1.15, matConcrete, matSoil);
  addPlanterWithGrasses(root, 4.9, zPlanter, 2.2, 1.05, matConcrete, matSoil);
  // West corner planter
  addPlanterWithGrasses(root, -11.4, 2.2, 1.2, 3.6, matConcrete, matSoil);
  // East corner planter
  addPlanterWithGrasses(root, 11.6, 3.2, 1.4, 2.8, matConcrete, matSoil);

  // Minimalist architectural concrete benches
  addBox(root, 2.1, 0.44, 0.56, -2.9, 0.22, 6.22, matConcrete);
  addBox(root, 1.9, 0.44, 0.56, 2.35, 0.22, 6.22, matConcrete);
  addBox(root, 1.8, 0.44, 0.56, 10.6, 0.22, 0.6, matConcrete);

  // Bollard lights lining the front promenade & rear court
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#ffd297');
  gradient.addColorStop(0.5, '#ffbe7145');
  gradient.addColorStop(1, '#ffbe7100');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const matPool = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const bollardPositions = [
    [-8.6, 6.6], [-4.2, 6.6], [1.1, 6.6], [6.4, 6.6], [9.6, 6.6],
    [-11.8, 5.4], [-11.8, -0.4], [11.8, 5.4], [11.8, -0.4],
    [-5.2, -5.2], [2.4, -5.2],
  ];
  bollardPositions.forEach(([bx, bz]) => {
    addBollardLight(root, bx, bz, matBlack, matBollardLED, matPool);
  });

  // Flanking courtyard trees
  addCourtyardTree(root, -14.7, 0, 6.8, 1.15, matTrunk);
  addCourtyardTree(root, -14.8, 0, -4.5, 1.25, matTrunk);
  addCourtyardTree(root, 14.7, 0, 6.8, 1.12, matTrunk);
  addCourtyardTree(root, 15.2, 0, -3.8, 1.32, matTrunk);

  // Distant neighboring urban context buildings (softly framing Left & Right like Images 1, 5, 6, 7)
  const ctxStone = new THREE.MeshStandardMaterial({ color: '#9c9892', roughness: 0.9 });
  const ctxBrick = new THREE.MeshStandardMaterial({ color: '#6b5e56', roughness: 0.92 });
  const ctxDark = new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.6 });
  const ctxWin = new THREE.MeshStandardMaterial({ color: '#ffd9a8', emissive: '#ffbf78', emissiveIntensity: 0.55 });

  // Set the street walls beyond the elevation cameras. Recessed split panes,
  // spandrels and floor bands keep the view layered from the promenade.
  const ctxGlass = new THREE.MeshStandardMaterial({ color: '#556573', metalness: 0.58, roughness: 0.24 });
  function block(x, z, angle, floors, bays, material) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = angle;
    const width = bays * 3.25, height = floors * 3.12;
    addBox(g, width, height, 10, 0, height / 2, -5, material, false);
    addBox(g, width + 0.46, 0.19, 10.5, 0, height, -5, ctxDark, false);
    for (let row = 0; row < floors; row++) {
      const cy = row * 3.12 + 1.54;
      addBox(g, width + 0.16, 0.18, 0.45, 0, cy + 1.27, 0.06, material, false);
      for (let col = 0; col < bays; col++) {
        const px = (col - (bays - 1) / 2) * 3.25;
        addBox(g, 2.46, 2.04, 0.08, px, cy, 0.02, ctxDark, false);
        for (const side of [-1, 1]) {
          const lit = (row * 7 + col * 3 + side) % 9 === 1;
          addBox(g, 1.12, 1.87, 0.04, px + side * 0.59, cy, 0.07, lit ? ctxWin : ctxGlass, false);
        }
        addBox(g, 2.44, 0.07, 0.1, px, cy + 0.57, 0.065, ctxDark, false);
        addBox(g, 2.65, 0.1, 0.28, px, cy - 1.06, 0.06, material, false);
      }
    }
    root.add(g);
  }
  block(-22, -14.8, 0, 3, 6, ctxStone);
  block(-6, -24, 0, 2, 6, ctxBrick);
  block(15.5, -21, 0, 3, 6, ctxStone);
  for (const side of [-1, 1]) {
    block(29 * side, -4, -side * Math.PI / 2, 3, 6, ctxBrick);
    block(29 * side, 14, -side * Math.PI / 2, 4, 5, ctxStone);
    for (let i = 0; i < 4; i++) addCourtyardTree(root, side * (9.6 + i * 4), 0, -12, 1.13 + 0.08 * i, matTrunk);
  }
  // Low planted borders along both side elevations (East shifted outward to clear widened stair/gallery).
  for (const side of [-1, 1]) {
    const px = side === 1 ? 10.02 : -9.22;
    addPlanterWithGrasses(root, px, -1.52, 0.86, 2.95, matConcrete, matSoil);
    addPlanterWithGrasses(root, px, 1.38, 0.86, 2.55, matConcrete, matSoil);
  }
  // Parked sedan for realistic architectural scale
  addSedanSilhouette(root, -18.5, 11.4, 0.04);

  // Outer ground plane extending toward fog horizon
  const farGround = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({ color: '#676968', roughness: 0.95 })
  );
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = -0.14;
  root.add(farGround);

  function applyMood(mood) {
    const scale = mood.interiorEmissive / 1.35;
    matBollardLED.emissiveIntensity = 1.8 * scale;
    matPool.opacity = 0.19 * scale;
    ctxWin.emissiveIntensity = 0.55 * scale;
    // Slight road wetness feel tied to mood (strongest at dusk/night)
    matAsphalt.opacity = mood.label === 'Midnight Blue' ? 0.79 : 0.93;
  }

  return {
    root,
    applyMood,
    matAsphalt,
    matPlaza,
  };
}
