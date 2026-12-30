import * as THREE from 'three';
import { createHuman } from './human.js';
import { addCassetteAC, addSquareDownlight, addExhaustFan } from './rcp.js';
import { foliage } from './landscape.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addSeamlessBox(parent, w, h, d, x, y, z, mat, scale = 0.28) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + x;
    const wy = pos.getY(i) + y;
    const wz = pos.getZ(i) + z;
    if (Math.abs(norm.getX(i)) > 0.5) uv.setXY(i, wz * scale, wy * scale);
    else if (Math.abs(norm.getZ(i)) > 0.5) uv.setXY(i, wx * scale, wy * scale);
    else uv.setXY(i, wx * scale, wz * scale);
  }
  uv.needsUpdate = true;
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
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

function addDiningChair(parent, x, y, z, rotY, matOak) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addBox(g, 0.38, 0.045, 0.38, 0, 0.45, 0, matOak);
  for (const side of [-1, 1]) {
    addBox(g, 0.032, 0.37, 0.034, side * 0.15, 0.64, -0.17, matOak).rotation.x = -0.1;
  }
  addBox(g, 0.37, 0.16, 0.038, 0, 0.78, -0.183, matOak).rotation.x = -0.1;
  [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(([lx, lz]) => {
    addBox(g, 0.036, 0.44, 0.036, lx, 0.22, lz, matOak);
  });
  parent.add(g);
}

function add4TopTable(parent, x, y, z, matTop, matLeg, matOak, chairs = true) {
  addBox(parent, 1.18, 0.05, 0.76, x, y + 0.75, z, matTop);
  addCyl(parent, 0.04, 0.18, 0.73, 12, x, y + 0.365, z, matLeg);
  if (chairs) {
    [-0.32, 0.32].forEach((dx) => {
      addDiningChair(parent, x + dx, y, z + 0.46, Math.PI, matOak);
      addDiningChair(parent, x + dx, y, z - 0.46, 0, matOak);
    });
  }
}

export function buildFloor3PizzaHut({
  restaurantCeiling,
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
    matTravertine, matBoardConcrete, matArchConcrete, matStucco, matPlaster, matStairClad,
    matFlutedWood, matBlackSteel, matBrushedSteel, matWalnutSmooth, matOak,
    matTerrazzo, matMarbleWhite, matGlass, matBalustradeGlass, matWarmLED,
    mirror,
  } = mats;

  const yBase = DIMS.f2Top;
  const y3 = stair.level3;
  const h3 = DIMS.f2Height;                  // 3.353 m
  const roofBottom3 = yBase + h3;            // 10.363 m
  const D = DIMS.depth;                      // 6.096 m
  const floorW = stairX0 - xLeft;
  const floorX = (xLeft + stairX0) / 2;

  // Sheet A-104 exact horizontal zones (from xLeft):
  // 30 ft Dining Area (~9.14 m) | 14 ft Kitchen & Counter (~4.27 m) | 6 ft Restroom & Gallery | 5 ft Stair
  const FT = 0.3048;
  const diningEndX = xLeft + 29.0 * FT; // ~ +0.46 m (cleanly aligns with front bay structure)
  const kitchenEndX = stairX0 - 0.16;   // right beside W.C. / gallery wall

  // Pizza Hut PBR materials
  const matBrickWall = new THREE.MeshStandardMaterial({
    map: textures.brickWall.map,
    normalMap: textures.brickWall.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.9,
    color: '#ffede2',
  });
  const matOakFloor = new THREE.MeshStandardMaterial({
    map: textures.oakPlank.map,
    roughnessMap: textures.oakPlank.roughnessMap,
    roughness: 0.42,
    metalness: 0.04,
  });
  const matKitchenTile = new THREE.MeshStandardMaterial({
    color: '#d2d4d6',
    roughness: 0.42,
    metalness: 0.06,
  });
  const matRedLeather = new THREE.MeshStandardMaterial({
    color: '#8f201d',
    roughness: 0.52,
    metalness: 0.06,
  });
  const matCharcoalCounter = new THREE.MeshStandardMaterial({
    color: '#232428',
    roughness: 0.48,
    metalness: 0.32,
  });
  const matCopperOven = new THREE.MeshStandardMaterial({
    color: '#b8683a',
    roughness: 0.32,
    metalness: 0.78,
  });
  const matOvenFire = new THREE.MeshStandardMaterial({
    color: '#ffe6ad',
    emissive: '#ff5d1f',
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });
  const matWcTile = new THREE.MeshStandardMaterial({ color: '#9a9e9e', roughness: 0.46, metalness: 0.06 });
  const matCardboard = new THREE.MeshStandardMaterial({ color: '#c49f6c', roughness: 0.92 });
  const matDarkVent = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.75 });

  // =========================================================================
  // 1. FLOOR SLAB, FRONT BALCONY, GLASS BALUSTRADE & RED SOFFIT GLOW
  // =========================================================================
  const balFrontZ = zFront + DIMS.balconyDepth - 0.1;
  const balWidth = stairEdge - xLeft;
  const balCenter = (xLeft + stairEdge) / 2;
  const galleryEnd = zFront + DIMS.balconyDepth;
  const galleryZ = (galleryEnd + stair.back) / 2;
  const galleryD = galleryEnd - stair.back;

  // Inset West & Rear edges of interior slab inside the exterior walls so no concrete stripe cuts the facades.
  addBox(groupFloor3, floorW - 0.04, DIMS.slabThick, D - 0.04, floorX + 0.02, yBase - DIMS.slabThick / 2, 0.02, matArchConcrete).userData.surface = true;
  addBox(groupFloor3, floorW, DIMS.slabThick, DIMS.balconyDepth, floorX, yBase - DIMS.slabThick / 2, zFront + DIMS.balconyDepth / 2, matArchConcrete).userData.surface = true;
  addBox(groupFloor3, xRight - DIMS.wallT - stairX0, DIMS.slabThick + 0.04, stair.back - (zRear + DIMS.wallT), stairX0 + (xRight - DIMS.wallT - stairX0) / 2, yBase - DIMS.slabThick / 2 + 0.02, (stair.back + zRear + DIMS.wallT) / 2, matArchConcrete).userData.surface = true;
  // Continuous terrazzo finish floor on Level 3 rear landing (matches gallery floor — no grey concrete patch!)
  addBox(groupFloor3, xRight - DIMS.wallT - stairX0, 0.04, stair.back - (zRear + DIMS.wallT), stairX0 + (xRight - DIMS.wallT - stairX0) / 2, yBase + 0.02, (stair.back + zRear + DIMS.wallT) / 2, matTerrazzo).userData.surface = true;
  addBox(groupFloor3, DIMS.galleryWidth, DIMS.slabThick, galleryD, stairX0 + DIMS.galleryWidth / 2, yBase - DIMS.slabThick / 2, galleryZ, matArchConcrete).userData.surface = true;
  addBox(groupFloor3, DIMS.galleryWidth, 0.04, galleryD, stairX0 + DIMS.galleryWidth / 2, yBase + 0.02, galleryZ, matTerrazzo).userData.surface = true;
  // Solid landing slab & terrazzo floor in front of Stair 2 top on Level 3 (stairEdge..xRight)
  const frontLandD3 = galleryEnd - stair.front;
  const frontLandCZ3 = (galleryEnd + stair.front) / 2;
  addBox(groupFloor3, DIMS.stairWidth, DIMS.slabThick, frontLandD3, stairEdge + DIMS.stairWidth / 2, yBase - DIMS.slabThick / 2, frontLandCZ3, matArchConcrete).userData.surface = true;
  addBox(groupFloor3, DIMS.stairWidth, 0.04, frontLandD3, stairEdge + DIMS.stairWidth / 2, yBase + 0.02, frontLandCZ3, matTerrazzo).userData.surface = true;
  addBox(groupFloor3, floorW, 0.04, DIMS.balconyDepth, floorX, yBase + 0.02, zFront + DIMS.balconyDepth / 2, matTerrazzo).userData.surface = true;

  // Oak plank dining floor + light ceramic tile kitchen floor
  const diningFloorW = diningEndX - (xLeft + 0.2);
  addBox(groupFloor3, diningFloorW, 0.04, D - 0.3, xLeft + 0.2 + diningFloorW / 2, yBase + 0.02, 0, matOakFloor, false, true).userData.surface = true;
  const kitchenFloorW = kitchenEndX - diningEndX;
  addBox(groupFloor3, kitchenFloorW, 0.04, D - 0.3, diningEndX + kitchenFloorW / 2, yBase + 0.02, 0, matKitchenTile, false, true).userData.surface = true;

  // Warm LED under Level 3 balcony overhang (lights Level 2 below)
  addBox(groupFloor3, balWidth - 0.4, 0.024, 0.05, balCenter, yBase - DIMS.slabThick - 0.01, balFrontZ - 0.08, matWarmLED, false, false);
  const balSideLedLen3 = balFrontZ - 0.08 - zFront + 0.025;
  addBox(groupFloor3, 0.05, 0.024, balSideLedLen3, balCenter - (balWidth - 0.4) / 2 + 0.025, yBase - DIMS.slabThick - 0.01, zFront + balSideLedLen3 / 2, matWarmLED, false, false);
  // (Front roof overhang warm LED soffit strip is mounted on groupRoof so it hides cleanly in floor3 cutaway)

  // Illuminated red PIZZA HUT logo centered directly above Bay 2 double-door entrance on the transom band
  const phSignTex = makePizzaHutSignTexture();
  const phSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 0.38),
    new THREE.MeshBasicMaterial({ map: phSignTex, transparent: true, depthWrite: false })
  );
  phSignMesh.position.set(bayXs[2], roofBottom3 - 0.17, zFront + 0.08);
  groupFloor3.add(phSignMesh);

  // Glass balustrade + brushed steel spigots & top rail (flush westEdge = xLeft)
  addBox(groupFloor3, balWidth, DIMS.balustradeH, 0.04, balCenter, y3 + DIMS.balustradeH / 2, balFrontZ, matBalustradeGlass, false, false);
  addBox(groupFloor3, balWidth + 0.04, 0.045, 0.07, balCenter, y3 + DIMS.balustradeH + 0.02, balFrontZ, matBrushedSteel, false, false);
  addBox(groupFloor3, 0.04, DIMS.balustradeH, DIMS.balconyDepth - 0.08, xLeft + 0.04, y3 + DIMS.balustradeH / 2, zFront + DIMS.balconyDepth / 2 - 0.04, matBalustradeGlass, false, false);
  addBox(groupFloor3, 0.07, 0.045, DIMS.balconyDepth - 0.06, xLeft + 0.04, y3 + DIMS.balustradeH + 0.02, zFront + DIMS.balconyDepth / 2 - 0.04, matBrushedSteel, false, false);
  for (let s = 0; s <= 12; s++) {
    const sx = xLeft + 0.18 + (s * (balWidth - 0.36)) / 12;
    addBox(groupFloor3, 0.012, DIMS.balustradeH, 0.024, sx, y3 + DIMS.balustradeH / 2, balFrontZ + 0.017, matBrushedSteel, false, false);
    addBox(groupFloor3, 0.05, 0.18, 0.08, sx, yBase + 0.09, balFrontZ, matBrushedSteel, false, false);
  }
  // Stairwell glass balustrade + brushed steel rail & spigots along Level 3 gallery edge (clean 90° mitered corner!)
  const guardLength = stair.front - stair.back;
  const guardZ = (stair.front + stair.back) / 2;
  const guardRailEndZ = stair.front + 0.055;
  const guardRailLen = guardRailEndZ - stair.back;
  addBox(groupFloor3, 0.04, DIMS.balustradeH, guardLength + 0.02, stairEdge - 0.025, y3 + DIMS.balustradeH / 2, guardZ + 0.01, matBalustradeGlass, false, false);
  addBox(groupFloor3, 0.07, 0.045, guardRailLen, stairEdge - 0.025, y3 + DIMS.balustradeH + 0.02, (stair.back + guardRailEndZ) / 2, matBrushedSteel, false, false);
  for (let i = 0; i <= 4; i++) {
    const gz = stair.back + (i * guardLength) / 4;
    addBox(groupFloor3, 0.024, DIMS.balustradeH, 0.012, stairEdge - 0.008, y3 + DIMS.balustradeH / 2, gz, matBrushedSteel, false, false);
    addBox(groupFloor3, 0.08, 0.18, 0.05, stairEdge - 0.025, yBase + 0.09, gz, matBrushedSteel, false, false);
  }
  // Matching glass balustrade across the front-landing opening — joins cleanly at exact rail center (stairEdge - 0.025)
  const dropStartX = stairEdge - 0.025;
  const dropEndX = xRight - 0.08;
  const dropGuardW = dropEndX - dropStartX;
  const dropGuardCX = dropStartX + dropGuardW / 2;
  addBox(groupFloor3, dropGuardW - 0.02, DIMS.balustradeH, 0.04, dropGuardCX + 0.01, y3 + DIMS.balustradeH / 2, stair.front + 0.02, matBalustradeGlass, false, false);
  addBox(groupFloor3, dropGuardW, 0.045, 0.07, dropGuardCX, y3 + DIMS.balustradeH + 0.02, stair.front + 0.02, matBrushedSteel, false, false);
  for (let i = 0; i <= 2; i++) {
    const gx = stairEdge + 0.1 + (i * (dropEndX - stairEdge - 0.2)) / 2;
    addBox(groupFloor3, 0.012, DIMS.balustradeH, 0.024, gx, y3 + DIMS.balustradeH / 2, stair.front + 0.037, matBrushedSteel, false, false);
    addBox(groupFloor3, 0.05, 0.18, 0.08, gx, yBase + 0.09, stair.front + 0.02, matBrushedSteel, false, false);
  }

  // =========================================================================
  // 2. ENVELOPE WALLS, GLAZING & UPPER STAIR FLIGHT
  // =========================================================================
  for (let i = 0; i <= 4; i++) {
    const px = i === 0 ? xLeft + 0.26 : xLeft + DIMS.wallT + i * bayW;
    addBox(groupFloor3, 0.52, h3, i === 0 ? 0.37 : 0.42, px, yBase + h3 / 2, i === 0 ? zFront - 0.185 : zFront - 0.16, matTravertine);
    if (i < 4) {
      addBox(groupFloor3, bayW - 0.48, 0.34, 0.24, bayXs[i], roofBottom3 - 0.17, zFront - 0.14, matTravertine);
      // Sheet A-104: Only Bay 2 (i === 2) is the main double-door entrance; other bays are fixed curtain-wall glazing clear of tables & chairs
      addWindowUnit(groupFloor3, bayW - 0.48, 3.0, bayXs[i], yBase + 1.54, zFront - 0.14, matBlackSteel, matGlass, i === 2, false, autoDoors);
    }
  }

  // Extend Level 3 rear & east perimeter walls down to DIMS.roofBottom (closes 15 cm horizontal gap!)
  const wallBot3 = DIMS.roofBottom;
  const r3WinBot = yBase + 2.48;
  const r3WinTop = yBase + 3.08;
  const r3RearW = floorW - DIMS.wallT;
  const r3RearCX = xLeft + DIMS.wallT + r3RearW / 2;
  addBox(groupFloor3, r3RearW, r3WinBot - wallBot3, DIMS.wallT, r3RearCX, (r3WinBot + wallBot3) / 2, zRear + DIMS.wallT / 2, matStucco);
  addBox(groupFloor3, r3RearW, roofBottom3 - r3WinTop, DIMS.wallT, r3RearCX, (roofBottom3 + r3WinTop) / 2, zRear + DIMS.wallT / 2, matArchConcrete);
  for (let i = 0; i < 4; i++) {
    addWindowUnit(groupFloor3, bayW - 0.55, r3WinTop - r3WinBot, bayXs[i], (r3WinBot + r3WinTop) / 2, zRear + 0.1, matBlackSteel, matGlass, false, true);
    if (i < 3) addBox(groupFloor3, 0.58, roofBottom3 - wallBot3, 0.14, bayXs[i] + bayW / 2, (roofBottom3 + wallBot3) / 2, zRear - 0.04, matFlutedWood);
  }

  // West wall starts cleanly at yBase — solid travertine (westWin3 removed, trimmed behind corner pilaster i=0)
  addBox(groupFloor3, DIMS.wallT, h3, westFrontLen - 0.37, xLeft + DIMS.wallT / 2, yBase + h3 / 2, zFront - 0.37 - (westFrontLen - 0.37) / 2, matTravertine);
  addBox(groupFloor3, DIMS.wallT + 0.08, roofBottom3 - wallBot3, westWoodLen, xLeft + DIMS.wallT / 2 - 0.02, (roofBottom3 + wallBot3) / 2, zFront - westFrontLen - westWoodLen / 2, matFlutedWood);
  addBox(groupFloor3, DIMS.wallT, h3, westRearLen, xLeft + DIMS.wallT / 2, yBase + h3 / 2, zRear + westRearLen / 2, matArchConcrete);

  // East wall stops cleanly at stair.front — seamless world-UV board-formed concrete + frosted privacy window
  addSeamlessBox(groupFloor3, DIMS.wallT, (yBase + 1.0) - wallBot3, eastSolidLen, xRight - DIMS.wallT / 2, (yBase + 1.0 + wallBot3) / 2, zRear + eastSolidLen / 2, matBoardConcrete);
  addSeamlessBox(groupFloor3, DIMS.wallT, h3 - 2.65, eastSolidLen, xRight - DIMS.wallT / 2, yBase + (h3 + 2.65) / 2, zRear + eastSolidLen / 2, matBoardConcrete);
  addSeamlessBox(groupFloor3, DIMS.wallT, 1.65, 0.72, xRight - DIMS.wallT / 2, yBase + 1.82, zRear + 0.36, matBoardConcrete);
  addSeamlessBox(groupFloor3, DIMS.wallT, 1.65, 0.72, xRight - DIMS.wallT / 2, yBase + 1.82, zRear + eastSolidLen - 0.36, matBoardConcrete);
  const eastExtLen3 = stair.front - (zRear + eastSolidLen);
  addSeamlessBox(groupFloor3, DIMS.wallT, roofBottom3 - wallBot3, eastExtLen3, xRight - DIMS.wallT / 2, (roofBottom3 + wallBot3) / 2, zRear + eastSolidLen + eastExtLen3 / 2, matBoardConcrete);
  const matFrostedGlass = new THREE.MeshStandardMaterial({
    color: '#c8cfd4',
    roughness: 0.86,
    metalness: 0.06,
    emissive: '#ffdca8',
    emissiveIntensity: 0.14,
  });
  const eastWin3 = addWindowUnit(groupFloor3, eastSolidLen - 1.44, 1.65, xRight - 0.08, yBase + 1.82, zRear + eastSolidLen / 2, matBlackSteel, matGlass, false, true);
  eastWin3.rotation.y = Math.PI / 2;
  const rearStairW = xRight - DIMS.wallT - stairX0;
  addBox(groupFloor3, rearStairW, roofBottom3 - wallBot3, DIMS.wallT, stairX0 + rearStairW / 2, (roofBottom3 + wallBot3) / 2, zRear + DIMS.wallT / 2, matBoardConcrete);
  // Seamless durable stone-panel interior cladding across ENTIRE East stairwell wall (around eastWin3) & rear landing (Level 3)
  const addClad3 = (w, h, d, cx, cy, cz) => {
    const m = addSeamlessBox(groupFloor3, w, h, d, cx, cy, cz, matStairClad, 1.05);
    m.castShadow = false;
    m.userData.decorative = true;
    return m;
  };
  const cxClad3 = xRight - DIMS.wallT - 0.016;
  const solidStart3 = zRear + DIMS.wallT;
  const solidInner3 = eastSolidLen - DIMS.wallT;
  // Below & above eastWin3
  addClad3(0.028, 1.0, solidInner3, cxClad3, yBase + 0.5, solidStart3 + solidInner3 / 2);
  addClad3(0.028, h3 - 2.65, solidInner3, cxClad3, yBase + (h3 + 2.65) / 2, solidStart3 + solidInner3 / 2);
  // Rear & front piers beside eastWin3
  const rearPierLen3 = 0.72 - DIMS.wallT;
  addClad3(0.028, 1.65, rearPierLen3, cxClad3, yBase + 1.82, solidStart3 + rearPierLen3 / 2);
  addClad3(0.028, 1.65, 0.72, cxClad3, yBase + 1.82, zRear + eastSolidLen - 0.36);
  // Forward full-height section
  addClad3(0.028, h3, eastExtLen3, cxClad3, yBase + h3 / 2, zRear + eastSolidLen + eastExtLen3 / 2);
  // Rear landing wall cladding + protective dark steel skirting baseboard
  addClad3(rearStairW - 0.02, h3, 0.028, stairX0 + rearStairW / 2, yBase + h3 / 2, zRear + DIMS.wallT + 0.016);
  addBox(groupFloor3, rearStairW - 0.02, 0.14, 0.036, stairX0 + rearStairW / 2, yBase + 0.07, zRear + DIMS.wallT + 0.02, matBlackSteel, false, true).userData.decorative = true;

  // Upper staircase screen, louvers & 2nd flight (Level 2 → Level 3)
  // Extend louvers down to meet Level 2 top rail with ZERO horizontal gap!
  const cy3 = yBase + h3 / 2;
  const louvBot3 = DIMS.roofBottom - 0.04;
  const louvTop3 = roofBottom3;
  const louvH3 = louvTop3 - louvBot3;
  const louvCY3 = (louvBot3 + louvTop3) / 2;

  // Open glass balustrade replaces the brown fluted wood divider wall along the top-floor stairwell
  addBox(groupFloor3, 0.04, louvH3, 5.54, stairX0 + 0.1, louvCY3, 0, matFlutedWood);
  addBox(groupFloor3, 0.16, h3, D - 0.4, stairX0, cy3, 0, matPlaster);
  const louverEndZ = zFront + DIMS.balconyDepth - 0.04;
  // East-side louver grill runs strictly across the front landing (stair.front..louverEndZ)
  for (let i = 0; i <= 11; i++) {
    addBox(groupFloor3, 0.14, louvH3, 0.06, xRight - 0.06, louvCY3, stair.front + i * (louverEndZ - stair.front) / 11, matBlackSteel);
  }
  // Keep the front of the return gallery open above the glass rail.
  const frontGrillW = xRight - stairEdge;
  const frontFinCount = 10;
  for (let i = 0; i <= frontFinCount; i++) {
    addBox(groupFloor3, 0.06, louvH3, 0.14, stairEdge + (i * (frontGrillW - 0.06)) / frontFinCount, louvCY3, louverEndZ, matBlackSteel);
  }
  // Mid-height black horizontal tie beams sealing Level 2→3 transition cleanly on front & landing side
  addBox(groupFloor3, frontGrillW + 0.06, 0.24, 0.18, stairEdge + frontGrillW / 2, DIMS.roofBottom + 0.06, louverEndZ, matBlackSteel);
  addBox(groupFloor3, 0.18, 0.24, louverEndZ - stair.front + 0.08, xRight - 0.06, DIMS.roofBottom + 0.06, (louverEndZ + stair.front) / 2, matBlackSteel);
  // Top horizontal header rails tying louvers into the roof overhang
  addBox(groupFloor3, frontGrillW + 0.04, 0.08, 0.18, stairEdge + frontGrillW / 2, roofBottom3 - 0.04, louverEndZ, matBlackSteel);
  addBox(groupFloor3, 0.18, 0.08, louverEndZ - stair.front + 0.08, xRight - 0.06, roofBottom3 - 0.04, (louverEndZ + stair.front) / 2, matBlackSteel);
  addBox(groupFloor3, 0.24, louvH3, 0.24, stairX0 + 0.1, louvCY3, zFront - 0.12, matFlutedWood);

  const rise3 = y3 - (DIMS.f1Top + 0.04);
  const run3 = stair.front - stair.back;
  const tread3 = run3 / stair.count;
  const stairTreadW3 = DIMS.stairWidth - DIMS.wallT - 0.04;
  for (let i = 0; i < stair.count; i++) {
    const sh = rise3 * (i + 1) / stair.count;
    const sz = stair.front - (i + 0.5) * tread3;
    // Individual step body tucked cleanly behind smooth diagonal concrete soffit below!
    addBox(groupFloor3, stairTreadW3, 0.24, tread3 + 0.02, stair.flightX, DIMS.f1Top + sh - 0.12, sz, matArchConcrete).userData.surface = true;
    addBox(groupFloor3, stairTreadW3 + 0.01, 0.026, tread3 + 0.018, stair.flightX, DIMS.f1Top + sh + 0.013, sz, matTravertine).userData.surface = true;
    if (i % 2 === 0) addBox(groupFloor3, 0.045, 0.05, 0.095, stairEdge + 0.025, DIMS.f1Top + sh + 0.22, sz, matWarmLED, false, false);
  }
  // Smooth continuous poured-concrete diagonal soffit hiding step undersides cleanly from Stair 1 below!
  const soffitLen3 = Math.hypot(run3, rise3) + 0.02;
  const soffitAngle3 = Math.atan2(rise3, run3);
  const soffit3 = addBox(
    groupFloor3,
    stairTreadW3 + 0.02,
    0.16,
    soffitLen3,
    stair.flightX,
    DIMS.f1Top + rise3 / 2 - 0.2,
    (stair.front + stair.back) / 2,
    matArchConcrete,
    true,
    true
  );
  soffit3.rotation.x = soffitAngle3;
  soffit3.userData.decorative = true;
  // Matte-charcoal steel diagonal stringer guard trim along the stone-clad East wall
  const eastTrim3 = addBox(
    groupFloor3,
    0.04,
    0.18,
    soffitLen3,
    xRight - DIMS.wallT - 0.022,
    DIMS.f1Top + rise3 / 2 - 0.19,
    (stair.front + stair.back) / 2,
    matBlackSteel,
    false,
    true
  );
  eastTrim3.rotation.x = soffitAngle3;
  eastTrim3.userData.decorative = true;
  // Matching wall-mounted brushed steel handrail + 6 standoff brackets along Stair 2 (same as Stair 1!)
  const rail3 = addCyl(groupFloor3, 0.025, 0.025, Math.hypot(run3, rise3), 12, stairEdge + 0.09, DIMS.f1Top + 1.0 + rise3 / 2, (stair.front + stair.back) / 2, matBrushedSteel);
  rail3.rotation.x = -Math.atan2(run3, rise3);
  rail3.userData.decorative = true;
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const br = addBox(groupFloor3, 0.114, 0.02, 0.03, stairEdge + 0.035, DIMS.f1Top + 1.0 + rise3 * t, stair.front - run3 * t, matBrushedSteel);
    br.userData.decorative = true;
  }

  // =========================================================================
  // 3. SHEET A-104 DINING AREA (30'-0" x 19'-0") — BOOTHS, 4-TOPS, 2-TOP, HOST & BEVERAGE
  // =========================================================================
  const dLeft = xLeft + DIMS.wallT + 0.05;
  const dCX = (dLeft + diningEndX) / 2;
  const dW = diningEndX - dLeft;

  // Exposed red brick accent walls (Rear & West — trimmed behind westWin3 so the window opens cleanly into Dining!)
  addBox(groupFloor3, dW, h3 - 0.85, 0.08, dCX, y3 + (h3 - 0.85) / 2, zRear + 0.28, matBrickWall);
  const westBrickRearZ = zRear + 0.28;
  const westBrickFrontZ = zFront - westFrontLen + 0.05;
  const westBrickLen = westBrickFrontZ - westBrickRearZ;
  addBox(groupFloor3, 0.08, h3 - 0.3, westBrickLen, dLeft, y3 + (h3 - 0.3) / 2, (westBrickRearZ + westBrickFrontZ) / 2, matBrickWall);

  const hatTex = makeNeonHatTexture();
  const hatMat = new THREE.MeshBasicMaterial({ map: hatTex, transparent: true, depthWrite: false });
  [dLeft + dW * 0.28, dLeft + dW * 0.72].forEach((hx) => {
    const hat = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.72), hatMat);
    hat.position.set(hx, y3 + 1.88, zRear + 0.34);
    groupFloor3.add(hat);
  });

  // Channel-stitched leather banquettes with recessed plinths and oak caps.
  function booth(x, z, length, yaw) {
    const seat = new THREE.Group();
    seat.position.set(x, y3, z);
    seat.rotation.y = yaw;
    groupFloor3.add(seat);
    addBox(seat, length, 0.29, 0.46, 0, 0.145, 0, matWalnutSmooth);
    addBox(seat, length, 0.15, 0.56, 0, 0.365, 0, matRedLeather);
    addBox(seat, length, 0.67, 0.12, 0, 0.755, -0.23, matRedLeather);
    addBox(seat, length, 0.035, 0.17, 0, 1.106, -0.215, matOak);
    const n = Math.round(length / 0.18);
    for (let i = 0; i < n; i++) {
      const pad = addCyl(seat, 0.089, 0.089, 0.64, 12,
        (i + 0.5) * length / n - length / 2, 0.76, -0.166, matRedLeather, false);
      pad.scale.z = 0.44;
    }
  }
  booth(dCX, zRear + 0.62, dW - 0.2, 0);
  booth(dLeft + 0.34, 0.18, D - 1.5, Math.PI / 2);

  function tableSetting(x, z) {
    const top = y3 + 0.775;
    addBox(groupFloor3, 0.205, 0.026, 0.115, x, top + 0.013, z, matWalnutSmooth);
    addBox(groupFloor3, 0.066, 0.11, 0.084, x, top + 0.08, z, matMarbleWhite);
    for (const side of [-1, 1]) {
      const bx = x + side * 0.068;
      addCyl(groupFloor3, 0.021, 0.027, 0.117, 10, bx, top + 0.084, z, side < 0 ? matRedLeather : matCopperOven);
      addCyl(groupFloor3, 0.021, 0.021, 0.025, 10, bx, top + 0.155, z, matBrushedSteel);
    }
  }
  for (const x of [dLeft + 3.05, dLeft + 5.4]) {
    for (const z of [0.06, 2.04]) tableSetting(x, z);
  }
  tableSetting(diningEndX - 1.55, 2.04);
  // Bronze wall lamps, timber reveals and small pots over the booth.
  for (const u of [0.1, 0.46, 0.9]) {
    const x = dLeft + u * dW;
    const z = zRear + 0.33;
    addBox(groupFloor3, 0.115, 0.11, 0.065, x, y3 + 2.13, z, matBlackSteel);
    addBox(groupFloor3, 0.026, 0.026, 0.24, x, y3 + 2.13, z + 0.12, matCopperOven);
    addCyl(groupFloor3, 0.04, 0.12, 0.13, 16, x, y3 + 2.08, z + 0.24, matBlackSteel);
    addCyl(groupFloor3, 0.1, 0.1, 0.012, 16, x, y3 + 2.01, z + 0.24, matWarmLED);
    addBox(groupFloor3, 0.32, 0.03, 0.24, x, y3 + 1.46, z + 0.11, matOak);
    addCyl(groupFloor3, 0.092, 0.074, 0.14, 12, x, y3 + 1.54, z + 0.11, matCharcoalCounter);
    foliage(groupFloor3, x, y3 + 1.66, z + 0.12, 0.14, 220);
  }

  // 3 rear booth tables (facing rear booth bench with 2 oak chairs each)
  for (let i = 0; i < 3; i++) {
    const tx = dLeft + 1.95 + i * 2.38;
    tableSetting(tx, zRear + 1.24);
    addBox(groupFloor3, 1.05, 0.05, 0.68, tx, y3 + 0.75, zRear + 1.24, matCharcoalCounter);
    addCyl(groupFloor3, 0.04, 0.16, 0.73, 10, tx, y3 + 0.365, zRear + 1.24, matBlackSteel);
    [-0.28, 0.28].forEach((ox) => addDiningChair(groupFloor3, tx + ox, y3, zRear + 1.69, Math.PI, matOak));
  }

  // 3 West-wall booth tables (facing West L-booth bench with 2 oak chairs each — Sheet A-104!)
  [-0.95, 0.45, 1.85].forEach((tz) => {
    tableSetting(dLeft + 0.98, tz);
    addBox(groupFloor3, 0.68, 0.05, 0.92, dLeft + 0.98, y3 + 0.75, tz, matCharcoalCounter);
    addCyl(groupFloor3, 0.04, 0.15, 0.73, 10, dLeft + 0.98, y3 + 0.365, tz, matBlackSteel);
    [-0.24, 0.24].forEach((oz) => addDiningChair(groupFloor3, dLeft + 1.5, y3, tz + oz, -Math.PI / 2, matOak));
  });

  // Center row: 2 x 4-top dining tables + Host Stand (Sheet A-104!)
  add4TopTable(groupFloor3, dLeft + 3.05, y3, 0.06, matCharcoalCounter, matBlackSteel, matOak);
  add4TopTable(groupFloor3, dLeft + 5.4, y3, 0.06, matCharcoalCounter, matBlackSteel, matOak);
  // Host Stand near dining/entrance transition
  addBox(groupFloor3, 0.68, 1.04, 0.48, diningEndX - 0.85, y3 + 0.52, 0.18, matWalnutSmooth);
  addBox(groupFloor3, 0.72, 0.04, 0.52, diningEndX - 0.85, y3 + 1.06, 0.18, matOak);

  // Front window row: 2 x 4-top tables + 1 x 2-top table + Beverage/Wait Station (Sheet A-104!)
  add4TopTable(groupFloor3, dLeft + 3.05, y3, 2.04, matCharcoalCounter, matBlackSteel, matOak, true);
  add4TopTable(groupFloor3, dLeft + 5.4, y3, 2.04, matCharcoalCounter, matBlackSteel, matOak, true);
  // 2-top cafe table
  addBox(groupFloor3, 0.62, 0.05, 0.62, diningEndX - 1.55, y3 + 0.75, 2.04, matCharcoalCounter);
  addCyl(groupFloor3, 0.036, 0.15, 0.73, 10, diningEndX - 1.55, y3 + 0.365, 2.04, matBlackSteel);
  addDiningChair(groupFloor3, diningEndX - 1.55, y3, 1.58, 0, matOak);
  addDiningChair(groupFloor3, diningEndX - 1.55, y3, 2.5, Math.PI, matOak);
  // Beverage / Wait Station along front-right of dining area (open transition into light kitchen tile)
  addBox(groupFloor3, 1.15, 0.92, 0.48, diningEndX - 0.62, y3 + 0.46, 2.38, matWalnutSmooth);
  addBox(groupFloor3, 1.18, 0.04, 0.52, diningEndX - 0.62, y3 + 0.94, 2.38, matMarbleWhite);
  addBox(groupFloor3, 0.42, 0.52, 0.34, diningEndX - 0.62, y3 + 1.22, 2.38, matBlackSteel);
  // Drink dispenser nozzles & cup stack
  addCyl(groupFloor3, 0.05, 0.05, 0.18, 8, diningEndX - 0.95, y3 + 1.05, 2.38, matBrushedSteel);
  addCyl(groupFloor3, 0.05, 0.05, 0.18, 8, diningEndX - 0.28, y3 + 1.05, 2.38, matRedLeather);

  // Dark exposed ceiling, beams and track spots above the dining area.
  addBox(restaurantCeiling, dW, 0.04, D - 0.5, dCX, roofBottom3 - 0.02, 0, matCharcoalCounter);
  for (const z of [-2.14, -0.86, 1.04, 2.45]) {
    addBox(restaurantCeiling, dW, 0.12, 0.105, dCX, roofBottom3 - 0.09, z, matBlackSteel);
  }
  for (const dx of [1.05, 3.05, 5.4, 7.48]) {
    const x = dLeft + dx;
    addBox(restaurantCeiling, 0.046, 0.04, 5.3, x, roofBottom3 - 0.163, 0, matBlackSteel);
    for (const z of [-2.35, -0.65, 0.79, 2.13]) {
      addCyl(restaurantCeiling, 0.053, 0.053, 0.13, 10, x, roofBottom3 - 0.244, z, matBlackSteel);
      addCyl(restaurantCeiling, 0.044, 0.044, 0.01, 10, x, roofBottom3 - 0.31, z, matWarmLED);
    }
  }
  for (const dx of [2.08, 6.38]) {
    for (const z of [-0.15, 1.63]) {
      addCassetteAC(restaurantCeiling, dLeft + dx, roofBottom3 - 0.04, z, matDarkVent, matBlackSteel);
    }
  }

  // Black dome pendant lights over dining area
  for (let i = 0; i < 3; i++) {
    [zRear + 1.24, 0.06, 2.04].forEach((pz) => {
      const px = dLeft + (pz < 0 ? 1.95 + i * 2.38 : [0.98, 3.05, 5.4][i]);
      addCyl(groupFloor3, 0.01, 0.01, 0.76, 6, px, roofBottom3 - 0.38, pz, matBlackSteel, false, false);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matBlackSteel);
      dome.position.set(px, roofBottom3 - 0.8, pz);
      groupFloor3.add(dome);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), matWarmLED);
      bulb.position.set(px, roofBottom3 - 0.84, pz);
      groupFloor3.add(bulb);
    });
  }

  // =========================================================================
  // 4. SHEET A-104 ORDER / PICKUP COUNTER & PREP KITCHEN (14'-0" x 19'-0")
  // =========================================================================
  const wcL = stairX0 - 1.78;
  const wcR = stairX0 - 0.08;
  const wcW = wcR - wcL;
  const wcCX = (wcL + wcR) / 2;
  const wcRZ = zRear + 0.24;
  const wcFZ = -1.48;
  const wcD = wcFZ - wcRZ;

  const kLeft = diningEndX + 0.14;
  const kRight = wcL - 0.12;
  const kCX = (kLeft + kRight) / 2;
  const kW = kRight - kLeft;
  const eastEquipRight = stairX0 - 0.16;

  // Order / Pickup Counter with glass pizza display case & dual POS terminals (facing front entrance!)
  const counterW = Math.min(kW + 0.25, 3.65);
  const counterCX = kLeft + counterW / 2;
  addBox(groupFloor3, counterW, 0.92, 0.68, counterCX, y3 + 0.46, -0.35, matCharcoalCounter);
  addBox(groupFloor3, counterW + 0.04, 0.055, 0.74, counterCX, y3 + 0.95, -0.35, matOak);
  addBox(groupFloor3, 1.0, 0.38, 0.46, kLeft + 0.68, y3 + 1.16, -0.35, matGlass, false, false);
  // Warm display tray inside glass case
  addBox(groupFloor3, 0.86, 0.03, 0.34, kLeft + 0.68, y3 + 1.01, -0.35, matWarmLED, false, false);
  addBox(groupFloor3, 0.28, 0.22, 0.04, kLeft + 1.78, y3 + 1.09, -0.28, matBlackSteel);
  addBox(groupFloor3, 0.28, 0.22, 0.04, kLeft + 2.48, y3 + 1.09, -0.28, matBlackSteel);
  // Lit oak reveal, inset panels and stainless trim around the heated display.
  addBox(groupFloor3, counterW, 0.02, 0.028, counterCX, y3 + 0.89, 0, matWarmLED);
  for (let i = 0; i <= 4; i++) {
    addBox(groupFloor3, 0.015, 0.84, 0.025, kLeft + counterW * i / 4, y3 + 0.44, 0, matBlackSteel);
  }
  for (const side of [-1, 1]) {
    addBox(groupFloor3, 0.023, 0.38, 0.46, kLeft + 0.68 + side * 0.49, y3 + 1.16, -0.35, matBrushedSteel);
  }
  addBox(groupFloor3, 1, 0.025, 0.46, kLeft + 0.68, y3 + 1.35, -0.35, matBrushedSteel);
  const crust = new THREE.MeshStandardMaterial({ color: '#c17b33', roughness: 0.8 });
  const cheese = new THREE.MeshStandardMaterial({ color: '#ffce71', roughness: 0.65 });
  function pizza(x, y, z) {
    addCyl(groupFloor3, 0.16, 0.16, 0.01, 24, x, y + 0.005, z, matMarbleWhite);
    addCyl(groupFloor3, 0.145, 0.137, 0.022, 28, x, y + 0.02, z, crust);
    addCyl(groupFloor3, 0.126, 0.126, 0.008, 28, x, y + 0.03, z, cheese);
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.4, r = 0.036 * Math.sqrt(i);
      addCyl(groupFloor3, 0.019, 0.019, 0.006, 10, x + r * Math.cos(angle),
        y + 0.036, z + r * Math.sin(angle), matRedLeather);
    }
  }
  for (const side of [-1, 1]) {
    pizza(kLeft + 0.68 + side * 0.21, y3 + 1.026, -0.35);
    pizza(dLeft + 4.33 + side * 0.27, y3 + 0.776, zRear + 1.24);
    pizza(dLeft + 5.4 + side * 0.3, y3 + 0.776, 2.04);
  }
  // Overhead backlit 4-panel digital Pizza Hut menu boards right above Order Counter
  const menuW = Math.min(3.45, counterW);
  const menuMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(menuW, 0.62),
    new THREE.MeshBasicMaterial({ map: textures.pizzaMenu })
  );
  menuMesh.position.set(counterCX, y3 + 2.44, -0.28);
  groupFloor3.add(menuMesh);
  [-menuW * 0.35, menuW * 0.35].forEach((ox) => {
    addCyl(groupFloor3, 0.014, 0.014, roofBottom3 - (y3 + 2.75), 6, counterCX + ox, (roofBottom3 + y3 + 2.75) / 2, -0.28, matBlackSteel, false, false);
  });

  // Brick Pizza Oven (PO) — domed copper/brick wood-fired oven with stone arch & glowing fire!
  const ovenX = kLeft + 0.85;
  const ovenZ = zRear + 0.88;
  addBox(groupFloor3, 1.18, 0.92, 1.08, ovenX, y3 + 0.46, ovenZ, matBrickWall);
  const ovenDome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), matCopperOven);
  ovenDome.position.set(ovenX, y3 + 0.92, ovenZ);
  groupFloor3.add(ovenDome);
  addBox(groupFloor3, 0.52, 0.36, 0.14, ovenX, y3 + 1.08, ovenZ + 0.48, matBrickWall);
  addBox(groupFloor3, 0.38, 0.24, 0.12, ovenX, y3 + 1.06, ovenZ + 0.52, matOvenFire, false, false);
  addCyl(groupFloor3, 0.11, 0.11, 1.12, 12, ovenX, y3 + 1.92, ovenZ - 0.1, matBrushedSteel);

  // Make-Line / Prep Table (MC) & Exhaust Hood (strictly clear of W.C. west wall!)
  const makeW = Math.max(1.1, kRight - (kLeft + 1.56));
  addBox(groupFloor3, makeW, 0.9, 0.68, kLeft + 1.56 + makeW / 2, y3 + 0.45, zRear + 0.64, matBrushedSteel);
  addBox(groupFloor3, kW - 0.16, 0.44, 0.95, kCX, y3 + 2.38, zRear + 0.78, matBrushedSteel);

  // Stainless Work Table / Warming & Dough Station + Pizza Box Rack along South side of W.C. (Sheet A-104)
  // Turn the worktop against the east wall to leave a step-free aisle to the restroom.
  addBox(groupFloor3, 0.56, 0.9, 1.27, eastEquipRight - 0.28, y3 + 0.45, 0.175, matBrushedSteel);
  for (let b = 0; b < 6; b++) {
    addBox(groupFloor3, 0.44, 0.055, 0.44, eastEquipRight - 0.28, y3 + 0.92 + b * 0.068, 0.52, matCardboard, false, false);
  }


  // Upright Stainless Refrigerator / Freezer along East wall side (keeps front double-door entrance completely open!)
  addBox(groupFloor3, 0.72, 2.08, 0.82, eastEquipRight - 1.38, y3 + 1.04, 1.95, matBrushedSteel);
  addBox(groupFloor3, 0.04, 0.68, 0.04, eastEquipRight - 1.76, y3 + 1.18, 1.95, matBlackSteel);

  // Mop Sink & Hand Sink in front-east corner (Sheet A-104)
  addBox(groupFloor3, 0.56, 0.62, 0.56, eastEquipRight - 0.34, y3 + 0.31, 1.95, matBrushedSteel);
  addCyl(groupFloor3, 0.02, 0.02, 0.24, 8, eastEquipRight - 0.34, y3 + 0.72, 1.78, matBrushedSteel);

  // A-103: downlight grid, kitchen supply cassettes and exhaust.
  for (const x of [kLeft + 0.74, kRight + 0.31]) {
    addCassetteAC(restaurantCeiling, x, roofBottom3, 1.16, matMarbleWhite, matDarkVent);
  }
  for (const x of [kLeft + 0.24, kCX, kRight - 0.25, eastEquipRight - 0.38]) {
    for (const z of [-1.06, 0.42, 2.22]) {
      addSquareDownlight(restaurantCeiling, x, roofBottom3, z, matBlackSteel, matWarmLED);
    }
  }
  addExhaustFan(restaurantCeiling, wcL + 0.36, roofBottom3, wcRZ + 0.38, matMarbleWhite, matDarkVent);
  for (let i = 0; i < 5; i++) {
    const x = kLeft + 1.56 + (i + 0.5) * makeW / 5;
    addBox(groupFloor3, makeW / 5 - 0.018, 0.048, 0.28, x, y3 + 0.92, zRear + 0.52, matCharcoalCounter);
    addBox(groupFloor3, makeW / 5 - 0.04, 0.02, 0.255, x, y3 + 0.94, zRear + 0.52,
      [cheese, matRedLeather, matMarbleWhite, crust, cheese][i]);
    addBox(groupFloor3, makeW / 5 - 0.018, 0.66, 0.03, x, y3 + 0.45, zRear + 0.98, matDarkVent);
    addBox(groupFloor3, makeW / 5 - 0.036, 0.64, 0.03, x, y3 + 0.45, zRear + 0.99, matBrushedSteel);
    addBox(groupFloor3, 0.15, 0.02, 0.045, x, y3 + 0.71, zRear + 1.02, matBlackSteel);
  }

  // =========================================================================
  // 5. REAR-RIGHT ENCLOSED RESTROOM (W.C.) NEXT TO STAIRCASE (Sheet A-104)
  // =========================================================================
  addBox(groupFloor3, wcW, 0.05, wcD, wcCX, y3 + 0.025, (wcRZ + wcFZ) / 2, matWcTile, false, true);
  addBox(groupFloor3, wcW, h3 - 0.22, 0.04, wcCX, y3 + (h3 - 0.22) / 2, wcRZ + 0.02, matWcTile, false, true);
  // West partition wall separating W.C. cleanly from Prep Kitchen
  addBox(groupFloor3, 0.1, h3 - 0.22, wcD, wcL, y3 + (h3 - 0.22) / 2, (wcRZ + wcFZ) / 2, matPlaster);
  // Front partition wall with doorway opening facing South corridor
  const wcDoorW3 = 0.78;
  const wcLeftSegW = wcW - wcDoorW3 - 0.2;
  addBox(groupFloor3, wcLeftSegW, h3 - 0.22, 0.1, wcL + wcLeftSegW / 2, y3 + (h3 - 0.22) / 2, wcFZ, matPlaster);
  addBox(groupFloor3, 0.2, h3 - 0.22, 0.1, wcR - 0.1, y3 + (h3 - 0.22) / 2, wcFZ, matPlaster);
  addBox(groupFloor3, wcDoorW3, h3 - 2.34, 0.1, wcR - 0.2 - wcDoorW3 / 2, y3 + 2.12 + (h3 - 2.34) / 2, wcFZ, matPlaster);
  // Surface-mounted sliding door clears the partition and slides left.
  const wcDoorCX3 = wcR - 0.2 - wcDoorW3 / 2;
  const track = new THREE.Group();
  track.position.set(wcDoorCX3, y3 + 1.06, wcFZ + 0.085);
  const leaf = new THREE.Group();
  leaf.userData = { startX: 0, direction: -1 };
  addBox(leaf, wcDoorW3 + 0.025, 2.11, 0.045, 0, 0, 0, matWalnutSmooth);
  addBox(leaf, 0.024, 0.24, 0.035, wcDoorW3 / 2 - 0.1, 0, 0.038, matBrushedSteel);
  addBox(track, 1.58, 0.068, 0.085, -0.38, 1.09, 0, matBlackSteel);
  track.add(leaf);
  groupFloor3.add(track);
  autoDoors.push({ group: track, leaves: [leaf], width: wcDoorW3, travel: wcDoorW3 + 0.02,
    floorOffset: 1.06, hold: 0, openAmount: 0 });
  // Toilet, vanity sink, illuminated mirror & WC ceiling downlight
  addBox(groupFloor3, 0.38, 0.66, 0.18, wcCX + 0.34, y3 + 0.34, wcRZ + 0.14, matMarbleWhite);
  addCyl(groupFloor3, 0.19, 0.15, 0.38, 18, wcCX + 0.34, y3 + 0.2, wcRZ + 0.44, matMarbleWhite);
  addBox(groupFloor3, 0.34, 0.12, 0.48, wcL + 0.24, y3 + 0.84, (wcRZ + wcFZ) / 2 + 0.12, matMarbleWhite);
  addBox(groupFloor3, 0.025, 0.64, 0.46, wcL + 0.07, y3 + 1.48, (wcRZ + wcFZ) / 2 + 0.12, matWarmLED, false, false);
  addBox(groupFloor3, 0.03, 0.58, 0.4, wcL + 0.08, y3 + 1.48, (wcRZ + wcFZ) / 2 + 0.12, mirror, false, false);
  addCyl(groupFloor3, 0.07, 0.07, 0.02, 12, wcCX, roofBottom3 - 0.01, (wcRZ + wcFZ) / 2, matWarmLED, false, false);

  // =========================================================================
  // 6. LIGHTING & AMBIENT PEOPLE
  // =========================================================================
  // Downward-aimed spotlights prevent light from bleeding up through the roof slab onto solar panels
  bayXs.forEach((bx, i) => {
    const p = new THREE.SpotLight(i < 2 ? '#ffba73' : '#ffd8b0', i < 2 ? 12.0 : 11.5, 6.2, Math.PI * 0.44, 0.85, 1.5);
    p.position.set(bx, y3 + 2.48, 0.25);
    p.target.position.set(bx, y3, 0.25);
    groupFloor3.add(p, p.target);
    glowLights.push(p);
  });
  const redBounce = new THREE.SpotLight('#ff4b42', 8.0, 5.2, Math.PI * 0.42, 0.85, 1.6);
  redBounce.position.set(dCX, y3 + 2.25, zRear + 1.65);
  redBounce.target.position.set(dCX, y3 + 0.9, zRear + 0.28);
  groupFloor3.add(redBounce, redBounce.target);
  glowLights.push(redBounce);

  const staff = createHuman({
    skinColor: '#d9a985', hairColor: '#1f1814', hairStyle: 'short',
    jacketColor: '#c42420', shirtColor: '#1f1f22', pantsColor: '#1b1d22', shoeColor: '#161618',
    heightScale: 0.86,
  });
  staff.root.position.set(kLeft + 1.8, y3, -1.15);
  staff.root.rotation.y = 0;
  groupFloor3.add(staff.root);
  npcHumans.push({ human: staff, patrol: null });

  // Seat guests at the rear banquette and front tables, keeping the aisles clear.
  for (const [x, z, yaw, jacketColor, hairStyle] of [
    [dLeft + 4.05, zRear + 0.7, 0, '#394254', 'bob'],
    [dLeft + 4.61, zRear + 1.69, Math.PI, '#97745a', 'short'],
    [dLeft + 5.08, 1.58, 0, '#6e4038', 'short'],
    [dLeft + 5.72, 2.5, Math.PI, '#394a40', 'bun'],
  ]) {
    const diner = createHuman({ jacketColor, hairStyle, heightScale: 0.89, seated: true });
    diner.root.position.set(x, y3, z);
    diner.root.rotation.y = yaw;
    groupFloor3.add(diner.root);
    npcHumans.push({ human: diner, patrol: null });
  }
}
