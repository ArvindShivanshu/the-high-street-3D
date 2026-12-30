import * as THREE from 'three';

function addBox(parent, w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.userData.decorative = true;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, seg, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.userData.decorative = true;
  parent.add(m);
  return m;
}

/**
 * Adds a 4-way ceiling cassette AC unit (square frame, 4 supply vents, central return grille).
 */
export function addCassetteAC(parent, x, y, z, matWhite, matDark) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.userData.decorative = true;
  addBox(g, 0.78, 0.045, 0.78, 0, -0.02, 0, matWhite);
  addBox(g, 0.36, 0.052, 0.36, 0, -0.024, 0, matDark);
  addBox(g, 0.3, 0.054, 0.3, 0, -0.025, 0, matWhite);
  // 4 supply louver slots around perimeter
  addBox(g, 0.44, 0.052, 0.048, 0, -0.024, -0.28, matDark);
  addBox(g, 0.44, 0.052, 0.048, 0, -0.024, 0.28, matDark);
  addBox(g, 0.048, 0.052, 0.44, -0.28, -0.024, 0, matDark);
  addBox(g, 0.048, 0.052, 0.44, 0.28, -0.024, 0, matDark);
  parent.add(g);
}

/**
 * Adds a recessed square LED downlight (DL).
 */
export function addSquareDownlight(parent, x, y, z, matBlack, matLED) {
  addBox(parent, 0.19, 0.022, 0.19, x, y - 0.011, z, matBlack);
  addBox(parent, 0.13, 0.026, 0.13, x, y - 0.014, z, matLED);
}

/**
 * Adds a circular exterior/emergency downlight (DL / EM).
 */
function addRoundDownlight(parent, x, y, z, matBezel, matGlow, r = 0.068) {
  addCyl(parent, r + 0.024, r + 0.024, 0.022, 14, x, y - 0.011, z, matBezel);
  addCyl(parent, r, r, 0.026, 14, x, y - 0.014, z, matGlow);
}

/**
 * Adds a recessed bathroom exhaust fan grille (EF).
 */
export function addExhaustFan(parent, x, y, z, matWhite, matDark) {
  addBox(parent, 0.26, 0.028, 0.26, x, y - 0.014, z, matWhite);
  for (let i = -2; i <= 2; i++) {
    addBox(parent, 0.2, 0.032, 0.018, x, y - 0.016, z + i * 0.038, matDark);
  }
}

/**
 * Builds the reflected ceiling plan (RCP) lighting & HVAC fixtures for
 * Ground Floor (Sheet A-101) and First Floor (Sheet A-102).
 */
export function buildReflectedCeilings({
  groupGround,
  groupFloor2,
  DIMS,
  bayXs,
  stair,
  stairX0,
  xLeft,
  xRight,
  zFront,
  zRear,
  mats,
}) {
  const { matBlackSteel, matWarmLED, matMarbleWhite } = mats;
  const matDarkVent = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.75 });
  const matEmergency = new THREE.MeshStandardMaterial({
    color: '#d8ffe8',
    emissive: '#38d98a',
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // -------------------------------------------------------------------------
  // GROUND FLOOR RCP (Sheet A-101) — Mounted at underside of Level 2 slab
  // -------------------------------------------------------------------------
  const yC1 = DIMS.f1Top - DIMS.slabThick; // 3.265 m

  // 4-Way Cassette AC units in Shop 1, Shop 2 & Shop 4 (exact Sheet A-101)
  addCassetteAC(groupGround, bayXs[0], yC1, 0.0, matMarbleWhite, matDarkVent);
  addCassetteAC(groupGround, bayXs[1], yC1, 0.0, matMarbleWhite, matDarkVent);
  addCassetteAC(groupGround, bayXs[3], yC1, 0.0, matMarbleWhite, matDarkVent);

  // Recessed square LED downlight grids (DL) per shop
  bayXs.forEach((bx) => {
    [-1.08, 1.08].forEach((dx) => {
      addSquareDownlight(groupGround, bx + dx, yC1, 1.95, matBlackSteel, matWarmLED);
      addSquareDownlight(groupGround, bx + dx, yC1, -1.75, matBlackSteel, matWarmLED);
    });
    // Mid-side wall wash downlights in Shop 1 & Shop 4
    addSquareDownlight(groupGround, bx - 1.32, yC1, 0.0, matBlackSteel, matWarmLED);
    addSquareDownlight(groupGround, bx + 1.32, yC1, 0.0, matBlackSteel, matWarmLED);
  });

  // Linear recessed wall accent LED strips in Shop 1, Shop 2 & Shop 4
  addBox(groupGround, 2.2, 0.025, 0.05, bayXs[0], yC1 - 0.015, zRear + 0.42, matWarmLED);
  addBox(groupGround, 2.4, 0.025, 0.05, bayXs[1], yC1 - 0.015, zRear + 0.42, matWarmLED);
  addBox(groupGround, 2.2, 0.025, 0.05, bayXs[3], yC1 - 0.015, zRear + 0.42, matWarmLED);

  // Ground Floor W.C. exhaust fan (EF) & corridor emergency exit light (EM firmly under solid ceiling slab)
  addExhaustFan(groupGround, stairX0 + 1.35, yC1, -2.2, matMarbleWhite, matDarkVent);
  addRoundDownlight(groupGround, stair.galleryX, yC1, 0.2, matBlackSteel, matEmergency, 0.062);

  // Front Entrance Promenade soffit downlights (9 evenly spaced circular DLs under Level 2 overhang!)
  const promZ = zFront + DIMS.balconyDepth * 0.5;
  for (let i = 0; i < 9; i++) {
    const px = xLeft + 0.85 + (i * (xRight - xLeft - 1.7)) / 8;
    addRoundDownlight(groupGround, px, yC1, promZ, matBlackSteel, matWarmLED, 0.07);
  }

  // -------------------------------------------------------------------------
  // FIRST FLOOR RCP (Sheet A-102) — Mounted at underside of Level 3 slab
  // -------------------------------------------------------------------------
  const yC2 = DIMS.f2Top - DIMS.slabThick;

  // 4-Way Cassette AC units (Shop 5: 2 units, Shop 6: 2 units, Hall/Office: 2 units)
  addCassetteAC(groupFloor2, bayXs[0], yC2, -0.95, matMarbleWhite, matDarkVent);
  addCassetteAC(groupFloor2, bayXs[0], yC2, 1.05, matMarbleWhite, matDarkVent);
  addCassetteAC(groupFloor2, bayXs[1], yC2, -0.95, matMarbleWhite, matDarkVent);
  addCassetteAC(groupFloor2, bayXs[1], yC2, 1.05, matMarbleWhite, matDarkVent);
  addCassetteAC(groupFloor2, bayXs[2] + 0.65, yC2, 1.15, matMarbleWhite, matDarkVent);
  addCassetteAC(groupFloor2, bayXs[3] + 0.35, yC2, 1.15, matMarbleWhite, matDarkVent);

  // Recessed square LED downlights (DL) across Level 2 shops & offices
  bayXs.forEach((bx) => {
    [-1.08, 1.08].forEach((dx) => {
      addSquareDownlight(groupFloor2, bx + dx, yC2, 1.92, matBlackSteel, matWarmLED);
      addSquareDownlight(groupFloor2, bx + dx, yC2, -1.85, matBlackSteel, matWarmLED);
    });
  });

  // Linear LED accent strips along rear display walls in Shop 5 & Shop 6
  addBox(groupFloor2, 2.5, 0.025, 0.05, bayXs[0], yC2 - 0.015, zRear + 0.42, matWarmLED);
  addBox(groupFloor2, 0.05, 0.025, 4.4, bayXs[1] - 1.48, yC2 - 0.015, 0.0, matWarmLED);
  addBox(groupFloor2, 2.4, 0.025, 0.05, bayXs[1], yC2 - 0.015, zRear + 0.42, matWarmLED);

  // First Floor W.C. exhaust fan (EF) & stair/gallery emergency exit lights (EM firmly under solid ceiling slab)
  addExhaustFan(groupFloor2, 5.55, yC2, -2.2, matMarbleWhite, matDarkVent);
  addRoundDownlight(groupFloor2, stair.galleryX, yC2, 0.2, matBlackSteel, matEmergency, 0.062);
  addRoundDownlight(groupFloor2, stair.galleryX, yC2, -2.1, matBlackSteel, matEmergency, 0.062);
}
