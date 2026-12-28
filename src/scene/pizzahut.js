import * as THREE from 'three';
import { createHuman } from './human.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, seg, x, y, z, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function makePizzaHutSignTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  // Red circle emblem with white Pizza Hut roof silhouette
  const cx = 196;
  const cy = 96;
  ctx.save();
  ctx.shadowColor = 'rgba(255, 65, 54, 0.9)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#e02824';
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // White iconic roof hat inside red circle
  ctx.fillStyle = '#fffaf4';
  ctx.beginPath();
  ctx.moveTo(cx - 44, cy + 16);
  ctx.lineTo(cx - 16, cy - 12);
  ctx.lineTo(cx + 16, cy - 12);
  ctx.lineTo(cx + 44, cy + 16);
  ctx.lineTo(cx + 22, cy + 12);
  ctx.lineTo(cx - 22, cy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy - 16, 16, 8, 0, Math.PI, 0);
  ctx.fill();

  // Crisp glowing white/warm PIZZA HUT typography
  ctx.save();
  ctx.font = '700 108px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(255, 95, 80, 0.65)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff7f0';
  ctx.fillText('PIZZA HUT', cx + 88, cy + 4);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeNeonHatTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  ctx.save();
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255, 45, 35, 1.0)';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.moveTo(64, 178);
  ctx.lineTo(175, 108);
  ctx.lineTo(256, 62);
  ctx.lineTo(337, 108);
  ctx.lineTo(448, 178);
  ctx.quadraticCurveTo(256, 146, 64, 178);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#ffd2cc';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildFloor3PizzaHut({
  groupFloor3,
  DIMS,
  stair,
  bayXs,
  bayW,
  xLeft,
  xRight,
  zFront,
  zRear,
  stairX0,
  stairEdge,
  stairCenterX,
  eastSolidLen,
  westFrontLen,
  westWoodLen,
  westRearLen,
  textures,
  mats,
  addWindowUnit,
  autoDoors,
  glowLights,
  npcHumans,
}) {
  const {
    matTravertine, matBoardConcrete, matArchConcrete, matStucco, matPlaster,
    matFlutedWood, matBlackSteel, matBrushedSteel, matWalnutSmooth, matOak,
    matTerrazzo, matMarbleWhite, matGlass, matBalustradeGlass, matWarmLED,
    mirror,
  } = mats;

  const yBase = DIMS.f1Top + DIMS.roofShift; // 7.010 m (top of Level 2 ceiling / Floor 3 slab top)
  const y3 = yBase + 0.04;                   // finished Floor 3 level
  const h3 = DIMS.f2Height;                  // 3.353 m clear height
  const roofBottom3 = yBase + h3;            // 10.363 m (underside of lifted roof slab!)
  const W = DIMS.totalWidth;
  const D = DIMS.depth;
  const floorW = stairX0 - xLeft;
  const floorX = (xLeft + stairX0) / 2;

  // Pizza Hut materials
  const matBrickWall = new THREE.MeshStandardMaterial({
    map: textures.brickWall.map,
    normalMap: textures.brickWall.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.9,
    color: '#c97b62',
  });
  const matOakFloor = new THREE.MeshStandardMaterial({
    map: textures.oakPlank.map,
    roughnessMap: textures.oakPlank.roughnessMap,
    roughness: 0.45,
    metalness: 0.04,
  });
  const matRedLeather = new THREE.MeshStandardMaterial({
    color: '#8f201d',
    roughness: 0.56,
    metalness: 0.05,
  });
  const matCharcoalCounter = new THREE.MeshStandardMaterial({
    color: '#25262a',
    roughness: 0.52,
    metalness: 0.28,
  });
  const matCopperOven = new THREE.MeshStandardMaterial({
    color: '#b8683a',
    roughness: 0.34,
    metalness: 0.72,
  });
  const matOvenFire = new THREE.MeshStandardMaterial({
    color: '#ffdf9e',
    emissive: '#ff5d1f',
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const matRedNeon = new THREE.MeshStandardMaterial({
    color: '#ffbdb5',
    emissive: '#ff3428',
    emissiveIntensity: 1.85,
    roughness: 0.25,
  });
  const matWcTile = new THREE.MeshStandardMaterial({ color: '#9a9e9e', roughness: 0.48, metalness: 0.06 });

  // 1. CANTILEVERED FLOOR 3 SLAB, BALCONY & GLASS BALUSTRADE (flush westEdge = xLeft)
  const balFrontZ = zFront + DIMS.balconyDepth - 0.1;
  const balWidth = stairEdge - xLeft;
  const balCenter = (xLeft + stairEdge) / 2;
  const galleryEnd = zFront + DIMS.balconyDepth;
  const galleryZ = (galleryEnd + stair.back) / 2;
  const galleryD = galleryEnd - stair.back;

  // Main slab
  addBox(groupFloor3, floorW, DIMS.slabThick, D + DIMS.balconyDepth, floorX, yBase - DIMS.slabThick / 2, DIMS.balconyDepth / 2, matArchConcrete).userData.surface = true;
  // Landing slab behind stairwell
  addBox(groupFloor3, xRight - DIMS.wallT - stairX0, DIMS.slabThick + 0.04, stair.back - (zRear + DIMS.wallT), stairX0 + (xRight - DIMS.wallT - stairX0) / 2, yBase - DIMS.slabThick / 2 + 0.02, (stair.back + zRear + DIMS.wallT) / 2, matArchConcrete).userData.surface = true;
  // Gallery return slab
  addBox(groupFloor3, DIMS.galleryWidth, DIMS.slabThick, galleryD, stairX0 + DIMS.galleryWidth / 2, yBase - DIMS.slabThick / 2, galleryZ, matArchConcrete).userData.surface = true;
  addBox(groupFloor3, DIMS.galleryWidth, 0.04, galleryD, stairX0 + DIMS.galleryWidth / 2, yBase + 0.02, galleryZ, matTerrazzo).userData.surface = true;
  addBox(groupFloor3, floorW, 0.04, DIMS.balconyDepth, floorX, yBase + 0.02, zFront + DIMS.balconyDepth / 2, matTerrazzo).userData.surface = true;
  // Warm oak plank dining floor inside Pizza Hut
  addBox(groupFloor3, floorW - 0.15, 0.04, D - 0.3, floorX + 0.075, yBase + 0.02, 0, matOakFloor, false, true).userData.surface = true;

  // Balcony warm underside LED strip (over Level 2)
  addBox(groupFloor3, balWidth - 0.4, 0.024, 0.05, balCenter, yBase - DIMS.slabThick - 0.01, balFrontZ - 0.08, matWarmLED, false, false);

  // Subtle RED LED soffit glow strip under the ROOF overhang right above Pizza Hut!
  const roofRedLedZ = zFront + DIMS.balconyDepth - 0.28;
  addBox(groupFloor3, W - 0.56, 0.032, 0.065, 0, roofBottom3 - 0.018, roofRedLedZ, matRedNeon, false, false);

  // Illuminated red PIZZA HUT logo on transom beam centered directly beneath "THE HIGH STREET"
  const phSignTex = makePizzaHutSignTexture();
  const phSignMat = new THREE.MeshBasicMaterial({ map: phSignTex, transparent: true, depthWrite: false });
  const phSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.62), phSignMat);
  phSignMesh.position.set(-0.65, roofBottom3 - 0.2, zFront + 0.06);
  groupFloor3.add(phSignMesh);

  // Glass balustrade + brushed steel spigots & top rail
  addBox(groupFloor3, balWidth, DIMS.balustradeH, 0.04, balCenter, y3 + DIMS.balustradeH / 2, balFrontZ, matBalustradeGlass, false, false);
  addBox(groupFloor3, balWidth + 0.04, 0.045, 0.07, balCenter, y3 + DIMS.balustradeH + 0.02, balFrontZ, matBrushedSteel, false, false);
  addBox(groupFloor3, 0.04, DIMS.balustradeH, DIMS.balconyDepth - 0.08, xLeft + 0.04, y3 + DIMS.balustradeH / 2, zFront + DIMS.balconyDepth / 2 - 0.04, matBalustradeGlass, false, false);
  addBox(groupFloor3, 0.07, 0.045, DIMS.balconyDepth - 0.06, xLeft + 0.04, y3 + DIMS.balustradeH + 0.02, zFront + DIMS.balconyDepth / 2 - 0.04, matBrushedSteel, false, false);
  for (let s = 0; s <= 12; s++) {
    const sx = xLeft + 0.18 + (s * (balWidth - 0.36)) / 12;
    addBox(groupFloor3, 0.012, DIMS.balustradeH, 0.024, sx, y3 + DIMS.balustradeH / 2, balFrontZ + 0.017, matBrushedSteel, false, false);
    addBox(groupFloor3, 0.05, 0.18, 0.08, sx, yBase + 0.09, balFrontZ, matBrushedSteel, false, false);
  }
  // Stairwell guard rail on gallery edge
  const guardLength = balFrontZ - stair.back;
  const guardZ = (balFrontZ + stair.back) / 2;
  addBox(groupFloor3, 0.036, DIMS.balustradeH, guardLength, stairEdge - 0.025, y3 + DIMS.balustradeH / 2, guardZ, matBalustradeGlass, false, false);
  addBox(groupFloor3, 0.046, 0.038, guardLength, stairEdge - 0.025, y3 + DIMS.balustradeH, guardZ, matBlackSteel);

  // 2. FRONT, REAR & SIDE ENVELOPE WALLS
  // Front Travertine pilasters & 4 storefront bays with auto-opening glass doors
  for (let i = 0; i <= 4; i++) {
    const px = i === 0 ? xLeft + 0.28 : xLeft + DIMS.wallT + i * bayW;
    addBox(groupFloor3, 0.52, h3, 0.42, px, yBase + h3 / 2, zFront - 0.16, matTravertine);
    if (i < 4) {
      addBox(groupFloor3, bayW - 0.48, 0.34, 0.24, bayXs[i], roofBottom3 - 0.17, zFront - 0.14, matTravertine);
      addWindowUnit(groupFloor3, bayW - 0.48, 3.0, bayXs[i], yBase + 1.54, zFront - 0.14, matBlackSteel, matGlass, true, false, autoDoors);
    }
  }

  // Rear structural wall with clerestory windows
  const r3WinBot = yBase + 2.48;
  const r3WinTop = yBase + 3.08;
  const r3RearW = floorW - DIMS.wallT;
  const r3RearCX = xLeft + DIMS.wallT + r3RearW / 2;
  addBox(groupFloor3, r3RearW, r3WinBot - yBase, DIMS.wallT, r3RearCX, (r3WinBot + yBase) / 2, zRear + DIMS.wallT / 2, matStucco);
  addBox(groupFloor3, r3RearW, roofBottom3 - r3WinTop, DIMS.wallT, r3RearCX, (roofBottom3 + r3WinTop) / 2, zRear + DIMS.wallT / 2, matArchConcrete);
  for (let i = 0; i < 4; i++) {
    addWindowUnit(groupFloor3, bayW - 0.55, r3WinTop - r3WinBot, bayXs[i], (r3WinBot + r3WinTop) / 2, zRear + 0.1, matBlackSteel, matGlass, false, true);
    if (i < 3) {
      addBox(groupFloor3, 0.58, h3, 0.14, bayXs[i] + bayW / 2, yBase + h3 / 2, zRear - 0.04, matFlutedWood);
    }
  }

  // West Wall (travertine front, fluted wood strip, smooth arch concrete rear)
  addBox(groupFloor3, DIMS.wallT, 1.0, westFrontLen, xLeft + DIMS.wallT / 2, yBase + 0.5, zFront - westFrontLen / 2, matTravertine);
  addBox(groupFloor3, DIMS.wallT, h3 - 2.95, westFrontLen, xLeft + DIMS.wallT / 2, yBase + (h3 + 2.95) / 2, zFront - westFrontLen / 2, matTravertine);
  addBox(groupFloor3, DIMS.wallT, 1.95, 0.48, xLeft + DIMS.wallT / 2, yBase + 1.97, zFront - 0.24, matTravertine);
  addBox(groupFloor3, DIMS.wallT, 1.95, 0.48, xLeft + DIMS.wallT / 2, yBase + 1.97, zFront - westFrontLen + 0.24, matTravertine);
  const westWin3 = addWindowUnit(groupFloor3, westFrontLen - 0.96, 1.95, xLeft + 0.08, yBase + 1.97, zFront - westFrontLen / 2, matBlackSteel, matGlass, false, true);
  westWin3.rotation.y = Math.PI / 2;
  addBox(groupFloor3, DIMS.wallT + 0.08, h3, westWoodLen, xLeft + DIMS.wallT / 2 - 0.02, yBase + h3 / 2, zFront - westFrontLen - westWoodLen / 2, matFlutedWood);
  addBox(groupFloor3, DIMS.wallT, h3, westRearLen, xLeft + DIMS.wallT / 2, yBase + h3 / 2, zRear + westRearLen / 2, matArchConcrete);

  // East Wall (board-formed concrete enclosing upper stair flight)
  addBox(groupFloor3, DIMS.wallT, 1.0, eastSolidLen, xRight - DIMS.wallT / 2, yBase + 0.5, zRear + eastSolidLen / 2, matBoardConcrete);
  addBox(groupFloor3, DIMS.wallT, h3 - 2.65, eastSolidLen, xRight - DIMS.wallT / 2, yBase + (h3 + 2.65) / 2, zRear + eastSolidLen / 2, matBoardConcrete);
  addBox(groupFloor3, DIMS.wallT, 1.65, 0.72, xRight - DIMS.wallT / 2, yBase + 1.82, zRear + 0.36, matBoardConcrete);
  addBox(groupFloor3, DIMS.wallT, 1.65, 0.72, xRight - DIMS.wallT / 2, yBase + 1.82, zRear + eastSolidLen - 0.36, matBoardConcrete);
  const eastWin3 = addWindowUnit(groupFloor3, eastSolidLen - 1.44, 1.65, xRight - 0.08, yBase + 1.82, zRear + eastSolidLen / 2, matBlackSteel, matGlass, false, true);
  eastWin3.rotation.y = Math.PI / 2;
  const rearStairW = xRight - DIMS.wallT - stairX0;
  addBox(groupFloor3, rearStairW, h3, DIMS.wallT, stairX0 + rearStairW / 2, yBase + h3 / 2, zRear + DIMS.wallT / 2, matBoardConcrete);

  // East Staircase upper screen & 2nd flight rising from Level 2 to Level 3!
  const cy3 = yBase + h3 / 2;
  addBox(groupFloor3, 0.04, h3, 5.54, stairX0 + 0.1, cy3, 0, matFlutedWood);
  // Solid dividing wall between Pizza Hut and gallery
  addBox(groupFloor3, 0.16, h3, D - 0.4, stairX0, cy3, 0, matPlaster);
  const end = zRear + eastSolidLen;
  for (let i = 0; i <= 23; i++) {
    addBox(groupFloor3, 0.14, h3, 0.032, xRight - 0.06, cy3, end + i * (zFront - end) / 23, matBlackSteel);
  }
  for (let i = 0; i < 9; i++) {
    addBox(groupFloor3, 0.033, h3, 0.14, stairEdge + 0.025 + i * 0.124, cy3, zFront - 0.06, matBlackSteel);
  }
  addBox(groupFloor3, DIMS.stairWidth + 0.04, 0.08, 0.18, stairEdge + DIMS.stairWidth / 2, roofBottom3 - 0.04, zFront - 0.06, matBlackSteel);
  addBox(groupFloor3, 0.24, h3, 0.24, stairX0 + 0.1, cy3, zFront - 0.12, matFlutedWood);

  // Upper staircase flight (Level 2 → Level 3)
  const rise3 = y3 - (DIMS.f1Top + 0.04);
  const run3 = stair.front - stair.back;
  const tread3 = run3 / stair.count;
  for (let i = 0; i < stair.count; i++) {
    const sh = rise3 * (i + 1) / stair.count;
    const sz = stair.front - (i + 0.5) * tread3;
    addBox(groupFloor3, 0.96, 0.22, tread3 + 0.02, stair.flightX, DIMS.f1Top + sh - 0.06, sz, matArchConcrete).userData.surface = true;
    addBox(groupFloor3, 0.97, 0.026, tread3 + 0.02, stair.flightX, DIMS.f1Top + sh + 0.05, sz, matTravertine).userData.surface = true;
    if (i % 2 === 0) addBox(groupFloor3, 0.045, 0.05, 0.095, stairEdge + 0.025, DIMS.f1Top + sh + 0.22, sz, matWarmLED, false, false);
  }

  // 3. PIZZA HUT INTERIOR (EXPOSED BRICK, RED BOOTHS, PIZZA OVEN, COUNTER, MENU, RESTROOMS)
  // Warm exposed brick feature walls in Dining Hall (Bays 1 & 2)
  const diningLeftX = xLeft + DIMS.wallT;
  const diningRightX = xLeft + DIMS.wallT + bayW * 2;
  const diningW = diningRightX - diningLeftX;
  const diningCX = (diningLeftX + diningRightX) / 2;
  addBox(groupFloor3, diningW, h3 - 0.85, 0.08, diningCX, y3 + (h3 - 0.85) / 2, zRear + 0.28, matBrickWall);
  addBox(groupFloor3, 0.08, h3 - 0.3, D - 0.55, diningLeftX + 0.04, y3 + (h3 - 0.3) / 2, 0, matBrickWall);

  // Two glowing red neon Pizza Hut hat silhouettes on the rear brick wall!
  const hatTex = makeNeonHatTexture();
  const hatMat = new THREE.MeshBasicMaterial({ map: hatTex, transparent: true, depthWrite: false });
  [bayXs[0], bayXs[1]].forEach((hx) => {
    const hat = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.78), hatMat);
    hat.position.set(hx, y3 + 1.88, zRear + 0.34);
    groupFloor3.add(hat);
  });

  // Continuous tufted red leather booths along rear brick wall + dark tables + oak chairs
  addBox(groupFloor3, diningW - 0.5, 0.44, 0.58, diningCX, y3 + 0.22, zRear + 0.65, matRedLeather);
  addBox(groupFloor3, diningW - 0.5, 0.68, 0.16, diningCX, y3 + 0.74, zRear + 0.4, matRedLeather);
  [bayXs[0] - 0.82, bayXs[0] + 0.82, bayXs[1] - 0.82, bayXs[1] + 0.82].forEach((tx) => {
    // Table
    addBox(groupFloor3, 0.86, 0.05, 0.62, tx, y3 + 0.76, zRear + 1.24, matCharcoalCounter);
    addCyl(groupFloor3, 0.04, 0.16, 0.74, 10, tx, y3 + 0.37, zRear + 1.24, matBlackSteel);
    // Two oak chairs across from booth
    [-0.24, 0.24].forEach((ox) => {
      addBox(groupFloor3, 0.36, 0.06, 0.36, tx + ox, y3 + 0.46, zRear + 1.72, matOak);
      addBox(groupFloor3, 0.34, 0.36, 0.06, tx + ox, y3 + 0.67, zRear + 1.88, matOak);
    });
  });

  // Front window booth pairs + hanging black dome pendants
  [bayXs[0], bayXs[1]].forEach((bx) => {
    [-0.9, 0.9].forEach((dx) => {
      addBox(groupFloor3, 0.66, 0.44, 0.52, bx + dx, y3 + 0.22, 1.48, matRedLeather);
      addBox(groupFloor3, 0.66, 0.62, 0.14, bx + dx, y3 + 0.72, 1.26, matRedLeather);
    });
    // Center 4-top dining table
    addBox(groupFloor3, 0.92, 0.05, 0.92, bx, y3 + 0.76, 0.22, matCharcoalCounter);
    addCyl(groupFloor3, 0.045, 0.18, 0.74, 10, bx, y3 + 0.37, 0.22, matBlackSteel);
    // Dome pendant lights
    [-0.9, 0.22, 1.35].forEach((pz) => {
      addCyl(groupFloor3, 0.01, 0.01, 0.78, 6, bx, roofBottom3 - 0.39, pz, matBlackSteel, false, false);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), matBlackSteel);
      dome.position.set(bx, roofBottom3 - 0.82, pz);
      groupFloor3.add(dome);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), matWarmLED);
      bulb.position.set(bx, roofBottom3 - 0.86, pz);
      groupFloor3.add(bulb);
    });
  });

  // Bay 3: Kitchen, Domed Wood-Fired Pizza Oven, Order Counter & 4-Panel Menu Board
  {
    const kx = bayXs[2];
    // Dark charcoal & oak order counter
    addBox(groupFloor3, bayW - 0.3, 0.92, 0.68, kx, y3 + 0.46, -0.35, matCharcoalCounter);
    addBox(groupFloor3, bayW - 0.26, 0.055, 0.74, kx, y3 + 0.95, -0.35, matOak);
    // Glass display case on counter + POS terminals
    addBox(groupFloor3, 0.95, 0.38, 0.46, kx - 0.9, y3 + 1.16, -0.35, matGlass, false, false);
    addBox(groupFloor3, 0.28, 0.22, 0.04, kx + 0.35, y3 + 1.09, -0.3, matBlackSteel);
    addBox(groupFloor3, 0.28, 0.22, 0.04, kx + 0.95, y3 + 1.09, -0.3, matBlackSteel);
    // Stainless steel rear prep line + exhaust hood
    addBox(groupFloor3, bayW - 0.3, 0.9, 0.64, kx, y3 + 0.45, zRear + 0.62, matBrushedSteel);
    addBox(groupFloor3, bayW - 0.2, 0.45, 0.95, kx, y3 + 2.38, zRear + 0.75, matBrushedSteel);
    // Iconic domed copper/brick wood-fired pizza oven with glowing fire!
    const ovenX = kx - 0.85;
    const ovenZ = zRear + 0.78;
    addBox(groupFloor3, 1.12, 0.9, 1.02, ovenX, y3 + 0.45, ovenZ, matBrickWall);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.54, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), matCopperOven);
    dome.position.set(ovenX, y3 + 0.9, ovenZ);
    groupFloor3.add(dome);
    addBox(groupFloor3, 0.38, 0.28, 0.14, ovenX, y3 + 1.05, ovenZ + 0.48, matOvenFire, false, false);
    addCyl(groupFloor3, 0.1, 0.1, 1.1, 12, ovenX, y3 + 1.9, ovenZ - 0.1, matBrushedSteel);
    // 4-panel backlit digital Pizza Hut menu board
    const menuMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(bayW - 0.35, 0.64),
      new THREE.MeshBasicMaterial({ map: textures.pizzaMenu })
    );
    menuMesh.position.set(kx, y3 + 2.48, zRear + 1.3);
    groupFloor3.add(menuMesh);
  }

  // Bay 4: Beverage Dispenser Station + Twin Restrooms (M/F)
  {
    const rx = bayXs[3];
    // Beverage counter & dispenser
    addBox(groupFloor3, 1.25, 0.9, 0.56, rx - 0.95, y3 + 0.45, 1.32, matWalnutSmooth);
    addBox(groupFloor3, 1.28, 0.04, 0.6, rx - 0.95, y3 + 0.92, 1.32, matMarbleWhite);
    addBox(groupFloor3, 0.46, 0.54, 0.38, rx - 0.95, y3 + 1.21, 1.32, matBlackSteel);
    // Twin tiled washroom enclosure at rear of Bay 4
    const wcW = bayW - 0.25;
    const wcRearZ = zRear + 0.24;
    const wcFrontZ = -1.35;
    const wcD = wcFrontZ - wcRearZ;
    addBox(groupFloor3, wcW, 0.025, wcD, rx, y3 + 0.012, (wcRearZ + wcFrontZ) / 2, matWcTile, false, true);
    addBox(groupFloor3, wcW, h3 - 0.25, 0.04, rx, y3 + (h3 - 0.25) / 2, wcRearZ + 0.02, matWcTile, false, true);
    addBox(groupFloor3, 0.08, h3 - 0.25, wcD, rx, y3 + (h3 - 0.25) / 2, (wcRearZ + wcFrontZ) / 2, matPlaster);
    // Twin toilets + shared vanity wall
    [-0.78, 0.78].forEach((ox) => {
      addBox(groupFloor3, 0.36, 0.62, 0.18, rx + ox, y3 + 0.32, wcRearZ + 0.15, matMarbleWhite);
      addCyl(groupFloor3, 0.18, 0.14, 0.38, 16, rx + ox, y3 + 0.2, wcRearZ + 0.44, matMarbleWhite);
    });
    // Vanity + glowing mirror
    addBox(groupFloor3, 0.64, 0.12, 0.34, rx, y3 + 0.84, wcFrontZ - 0.22, matMarbleWhite);
    addBox(groupFloor3, 0.58, 0.62, 0.025, rx, y3 + 1.48, wcFrontZ - 0.06, matWarmLED, false, false);
    addBox(groupFloor3, 0.52, 0.56, 0.03, rx, y3 + 1.48, wcFrontZ - 0.07, mirror, false, false);
  }

  // 4. WARM INTERIOR LIGHTING & AMBIENT DINERS
  bayXs.forEach((bx, i) => {
    const p = new THREE.PointLight(i < 2 ? '#ffba73' : '#ffd2a1', i < 2 ? 8.5 : 7.8, 6.2, 1.75);
    p.position.set(bx, y3 + 2.42, 0.25);
    groupFloor3.add(p);
    glowLights.push(p);
  });
  // Subtle red neon accent bounce light in dining hall
  const redBounce = new THREE.PointLight('#ff4b42', 3.4, 5.2, 1.8);
  redBounce.position.set((bayXs[0] + bayXs[1]) / 2, y3 + 2.0, zRear + 1.2);
  groupFloor3.add(redBounce);
  glowLights.push(redBounce);

  // Pizza Hut staff member behind counter + diners near window
  const staff = createHuman({
    skinColor: '#d9a985', hairColor: '#1f1814', hairStyle: 'short',
    jacketColor: '#c42420', shirtColor: '#1f1f22', pantsColor: '#1b1d22', shoeColor: '#161618',
    heightScale: 0.86,
  });
  staff.root.position.set(bayXs[2] + 0.2, y3, -1.15);
  staff.root.rotation.y = 0;
  groupFloor3.add(staff.root);
  npcHumans.push({ human: staff, patrol: null });

  const diner = createHuman({
    skinColor: '#e4b898', hairColor: '#3a261a', hairStyle: 'bob',
    jacketColor: '#3b4a5e', shirtColor: '#f2ece1', pantsColor: '#252930', shoeColor: '#d8d2c7',
    heightScale: 0.84,
  });
  diner.root.position.set(bayXs[1] - 0.1, y3, 0.88);
  diner.root.rotation.y = Math.PI;
  groupFloor3.add(diner.root);
  npcHumans.push({ human: diner, patrol: null });
}
