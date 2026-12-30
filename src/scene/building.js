import * as THREE from 'three';
import { foliage } from './landscape.js';
import { updateDoors } from './walk.js';
import { createHuman } from './human.js';
import { buildFloor3PizzaHut } from './pizzahut.js';
import { buildReflectedCeilings } from './rcp.js';

const FT = 0.3048;

// Dimensions based on A-101 and A-201. The circulation bay includes a public return gallery.
export const DIMS = {
  totalWidth: 55 * FT + 1.15, // 17.914 m (widened on East side only for wider stairs & gallery)
  stairExtra: 1.15,         // East-only width addition
  stairWidth: 1.72,         // 5'-8" generous commercial staircase width (was 1.12m)
  galleryWidth: 1.65,       // generous public passage & WC corridor alongside the stair (all 3 floors)
  depth: 20 * FT,           // 6.096 m
  balconyDepth: 5.5 * FT,   // 1.676 m generous cantilever balcony overhang (was 4 ft)
  f1Height: 11 * FT,        // 3.353 m clear
  slabThick: 0.24,          // crisp architectural fascia slab edge (slightly bold for visual clarity)
  f1Top: 11.5 * FT,         // 3.505 m finished floor level 2
  f2Height: 11 * FT,        // 3.353 m clear
  f2Top: 23.0 * FT,         // 7.010 m finished floor level 3 (Pizza Hut)
  roofShift: 11.5 * FT,     // 3.505 m lift for roof slab & crown signage
  roofBottom: 22.5 * FT,    // 6.858 m (Level 2 ceiling slab underside)
  roofTop: 23.0 * FT,       // 7.010 m
  parapetHeight: 3.5 * FT,  // 1.067 m
  balustradeH: 3.5 * FT,    // 1.067 m
  totalHeight: 38.0 * FT,   // 11.582 m (3-storey crown sign top)
  wallT: 0.24,
};

function makeSignTexture() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  // Subtle warm halo behind letters
  ctx.save();
  ctx.font = '500 173px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 210, 145, 0.95)';
  ctx.letterSpacing = '6px';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff3df';
  ctx.fillText('THE HIGH STREET', c.width / 2, c.height / 2 + 8);
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#fffaf0';
  ctx.fillText('THE HIGH STREET', c.width / 2, c.height / 2 + 8);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

// Box with world-space UV mapping so adjacent board-formed concrete panels blend seamlessly!
function addSeamlessBox(parent, w, h, d, x, y, z, mat, scale = 0.28) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + x;
    const wy = pos.getY(i) + y;
    const wz = pos.getZ(i) + z;
    if (Math.abs(norm.getX(i)) > 0.5) {
      uv.setXY(i, wz * scale, wy * scale);
    } else if (Math.abs(norm.getZ(i)) > 0.5) {
      uv.setXY(i, wx * scale, wy * scale);
    } else {
      uv.setXY(i, wx * scale, wz * scale);
    }
  }
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rt, rb, h, seg, x, y, z, mat, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function addPottedPlant(parent, x, y, z, scale = 1, matPot) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  // Tapered ceramic/stone pot
  addCyl(g, 0.22, 0.16, 0.42, 16, 0, 0.21, 0, matPot, true, true);
  // Soil
  addCyl(g, 0.19, 0.19, 0.04, 14, 0, 0.41, 0, new THREE.MeshStandardMaterial({ color: '#2b221a', roughness: 1 }), false, true);
  // Trunk
  addCyl(g, 0.028, 0.038, 0.65, 8, 0, 0.72, 0, new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.9 }), true, false);
  foliage(g, 0, 1.16, 0, 0.42, 1450);
  foliage(g, 0, 1.36, 0, 0.24, 520);
  parent.add(g);
  return g;
}

function addClothesRack(parent, x, y, z, rotY, width, matMetal, garmentsPalette) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const h = 1.7;
  // Base frame + uprights + crossbar
  addBox(g, width, 0.03, 0.46, 0, 0.015, 0, matMetal);
  addCyl(g, 0.018, 0.018, h, 8, -width / 2 + 0.04, h / 2, 0, matMetal);
  addCyl(g, 0.018, 0.018, h, 8, width / 2 - 0.04, h / 2, 0, matMetal);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, width - 0.06, 8), matMetal);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, h - 0.04, 0);
  g.add(bar);

  // Hanging coats / shirts
  const count = Math.floor((width - 0.24) / 0.16);
  for (let i = 0; i < count; i++) {
    const cx = -((count - 1) * 0.16) / 2 + i * 0.16;
    const col = garmentsPalette[i % garmentsPalette.length];
    const gh = 0.68 + ((i * 17) % 5) * 0.06;
    const garmentMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.88, metalness: 0.0 });
    const cloth = new THREE.Group();
    cloth.position.set(cx, h - 0.14, 0);
    cloth.rotation.y = ((i % 3) - 1) * 0.11;
    g.add(cloth);
    const coat = addCyl(cloth, 0.17, 0.2, gh, 12, 0, -gh / 2, 0, garmentMat);
    coat.scale.x = 0.28;
    addCyl(cloth, 0.06, 0.17, 0.08, 12, 0, 0.025, 0, garmentMat).scale.x = 0.28;
    addCyl(cloth, 0.006, 0.006, 0.095, 6, 0, 0.07, 0, matMetal);
    for (const side of [-1, 1]) {
      const sleeve = addCyl(cloth, 0.051, 0.033, gh * 0.74, 8, 0, -gh * 0.36, side * 0.18, garmentMat);
      sleeve.rotation.x = -side * 0.14;
    }
  }
  parent.add(g);
}

function addTrackLightBar(parent, x, y, z, len, rotY, matBlack, matEmit) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addBox(g, len, 0.045, 0.045, 0, 0, 0, matBlack, false, false);
  // Two vertical suspension rods anchoring the track bar flush into the ceiling slab above
  [-len * 0.34, len * 0.34].forEach((rx) => {
    addCyl(g, 0.01, 0.01, 0.14, 6, rx, 0.07, 0, matBlack, false, false);
  });
  const spots = Math.max(2, Math.round(len / 0.75));
  for (let i = 0; i < spots; i++) {
    const sx = -len / 2 + 0.35 + (i * (len - 0.7)) / Math.max(1, spots - 1);
    const body = addCyl(g, 0.036, 0.036, 0.13, 10, sx, -0.09, 0, matBlack, false, false);
    body.rotation.x = i % 2 === 0 ? 0.3 : -0.3;
    addCyl(g, 0.03, 0.03, 0.02, 10, sx, -0.15, i % 2 === 0 ? -0.02 : 0.02, matEmit, false, false);
  }
  parent.add(g);
}

function addWindowUnit(parent, w, h, x, y, z, matFrame, matGlass, hasDoors = true, doubleMul = true, autoDoorsList = null) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const ft = 0.065; // mullion thickness
  const fd = 0.14;  // frame depth

  // Outer perimeter
  addBox(g, w, ft, fd, 0, h / 2 - ft / 2, 0, matFrame);
  addBox(g, w, ft, fd, 0, -h / 2 + ft / 2, 0, matFrame);
  addBox(g, ft, h, fd, -w / 2 + ft / 2, 0, 0, matFrame);
  addBox(g, ft, h, fd, w / 2 - ft / 2, 0, 0, matFrame);

  // Horizontal transom bar
  const transomY = h * 0.28;
  if (hasDoors) addBox(g, w, ft * 0.75, fd * 0.9, 0, transomY, 0, matFrame);

  const handleMat = new THREE.MeshStandardMaterial({ color: '#c8cdd4', metalness: 0.9, roughness: 0.25 });

  // Vertical mullions / animated auto-opening double doors
  if (hasDoors) {
    const doorHalf = Math.min(0.78, w * 0.239);
    const doorH = transomY + h / 2 - ft;
    const doorBottomY = -h / 2 + ft * 0.5;

    // Fixed side window jambs
    addBox(g, ft * 0.8, h, fd * 0.9, -doorHalf, 0, 0, matFrame);
    addBox(g, ft * 0.8, h, fd * 0.9, doorHalf, 0, 0, matFrame);

    // Fixed side glass panes + transom glass pane
    const sideW = Math.max(0.08, w / 2 - doorHalf - ft * 0.5);
    const paneL = new THREE.Mesh(new THREE.PlaneGeometry(sideW, h - ft), matGlass);
    paneL.position.set(-doorHalf - sideW / 2 - ft * 0.15, 0, 0);
    g.add(paneL);
    const paneR = new THREE.Mesh(new THREE.PlaneGeometry(sideW, h - ft), matGlass);
    paneR.position.set(doorHalf + sideW / 2 + ft * 0.15, 0, 0);
    g.add(paneR);
    const paneTop = new THREE.Mesh(new THREE.PlaneGeometry(doorHalf * 2 - ft * 0.4, h / 2 - transomY - ft * 0.5), matGlass);
    paneTop.position.set(0, (h / 2 + transomY) / 2, 0);
    g.add(paneTop);

    // Paired sliding leaves run on an offset track behind the sidelights.
    const leaves = [];
    const leafW = doorHalf;
    addBox(g, 4 * doorHalf, 0.09, 0.12, 0, transomY, -0.11, matFrame);
    for (const direction of [-1, 1]) {
      const panel = new THREE.Group();
      const startX = direction * leafW / 2;
      panel.userData = { startX, direction };
      panel.position.set(startX, doorBottomY + doorH / 2, -0.115);
      for (const side of [-1, 1]) {
        addBox(panel, leafW, 0.042, 0.047, 0, side * (doorH - 0.042) / 2, 0, matFrame);
        addBox(panel, 0.034, doorH, 0.047, side * (leafW - 0.034) / 2, 0, 0, matFrame);
      }
      panel.add(new THREE.Mesh(new THREE.PlaneGeometry(leafW - 0.04, doorH - 0.06), matGlass));
      addBox(panel, 0.018, 0.34, 0.032, -direction * (leafW / 2 - 0.06), 0, -0.027, handleMat);
      g.add(panel);
      leaves.push(panel);
    }
    addBox(g, 0.16, 0.046, 0.06, 0, transomY + 0.035, 0.08, matFrame);
    autoDoorsList.push({
      group: g, leaves, width: 2 * doorHalf, travel: doorHalf - 0.04,
      floorOffset: h / 2, hold: 0, openAmount: 0
    });
  } else {
    if (doubleMul) {
      addBox(g, ft * 0.75, h, fd * 0.85, 0, 0, 0, matFrame);
    }
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - ft, h - ft), matGlass);
    pane.castShadow = false;
    pane.receiveShadow = false;
    g.add(pane);
  }

  parent.add(g);
  return g;
}

export function createBuilding(textures) {
  const root = new THREE.Group();
  root.name = 'THE_HIGH_STREET_BUILDING';

  // ---- Shared PBR Materials ----
  const matTravertine = new THREE.MeshStandardMaterial({
    map: textures.travertine.map,
    normalMap: textures.travertine.normalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: textures.travertine.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
    color: '#fffdfa',
  });

  const matBoardConcrete = new THREE.MeshStandardMaterial({
    map: textures.boardConcrete.map,
    normalMap: textures.boardConcrete.normalMap,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: textures.boardConcrete.roughnessMap,
    roughness: 0.9,
    metalness: 0.04,
    color: '#fffdfa',
  });

  const matArchConcrete = new THREE.MeshStandardMaterial({
    map: textures.archConcrete.map,
    normalMap: textures.archConcrete.normalMap,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: textures.archConcrete.roughnessMap,
    roughness: 0.85,
    metalness: 0.04,
    color: '#fffdfa',
  });

  const matStucco = new THREE.MeshStandardMaterial({
    color: '#ded8ce',
    roughness: 0.92,
    metalness: 0.0,
  });

  const matFlutedWood = new THREE.MeshStandardMaterial({
    map: textures.flutedWood.map,
    normalMap: textures.flutedWood.normalMap,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: textures.flutedWood.roughnessMap,
    roughness: 0.68,
    metalness: 0.05,
    color: '#fffdfa',
  });

  const matCharcoal = new THREE.MeshStandardMaterial({
    color: '#373c45',
    roughness: 0.56,
    metalness: 0.26,
  });

  const matBlackSteel = new THREE.MeshStandardMaterial({
    color: '#24272c',
    roughness: 0.46,
    metalness: 0.38,
  });

  const matBrushedSteel = new THREE.MeshStandardMaterial({
    color: '#898e8e',
    roughness: 0.42,
    metalness: 0.72,
  });

  const matBrass = new THREE.MeshStandardMaterial({
    color: '#c8a464',
    roughness: 0.28,
    metalness: 0.88,
  });

  const matWalnutSmooth = new THREE.MeshStandardMaterial({
    color: '#6b452c',
    roughness: 0.55,
    metalness: 0.04,
  });

  const matOak = new THREE.MeshStandardMaterial({
    color: '#ba926a',
    roughness: 0.62,
    metalness: 0.02,
  });

  const matTerrazzo = new THREE.MeshStandardMaterial({
    map: textures.terrazzo.map,
    roughnessMap: textures.terrazzo.roughnessMap,
    roughness: 0.67,
    metalness: 0.02,
  });

  const matMarbleWhite = new THREE.MeshStandardMaterial({
    color: '#ece8e1',
    roughness: 0.22,
    metalness: 0.05,
  });

  // Soft pools from the ceiling tracks and darker junctions on long walls.
  // The map is UV-aligned to each full-height party wall.
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 768;
  wallCanvas.height = 384;
  const wallCtx = wallCanvas.getContext('2d');
  wallCtx.fillStyle = '#ad9883';
  wallCtx.fillRect(0, 0, 768, 384);
  for (const x of [118, 384, 650]) {
    const wash = wallCtx.createRadialGradient(x, 148, 0, x, 148, 224);
    wash.addColorStop(0, '#fff1db');
    wash.addColorStop(0.65, '#f3dfc995');
    wash.addColorStop(1, '#ebd3bd00');
    wallCtx.fillStyle = wash;
    wallCtx.fillRect(0, 0, 768, 384);
  }
  const wallMap = new THREE.CanvasTexture(wallCanvas);
  wallMap.colorSpace = THREE.SRGBColorSpace;
  const matPlaster = new THREE.MeshStandardMaterial({ map: wallMap, roughness: 0.95 });

  // Durable large-format honed stone/slate stairwell wall panel cladding (replaces plain plaster)
  const cladCanvas = document.createElement('canvas');
  cladCanvas.width = 512;
  cladCanvas.height = 512;
  const cladCtx = cladCanvas.getContext('2d');
  cladCtx.fillStyle = '#433e38';
  cladCtx.fillRect(0, 0, 512, 512);
  const panelTones = ['#8e857a', '#867d72', '#948b80', '#80776d', '#8b8277', '#90877c', '#7d756b', '#898076'];
  const rows = 4;
  const cols = 2;
  const gap = 5;
  const rowH = 512 / rows;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c <= cols; c++) {
      const px = Math.round(c * colW + offset) + gap;
      const py = Math.round(r * rowH) + gap;
      const pw = Math.round(colW) - gap * 2;
      const ph = Math.round(rowH) - gap * 2;
      const tone = panelTones[(r * 3 + c + 4) % panelTones.length];
      cladCtx.fillStyle = tone;
      cladCtx.fillRect(px, py, pw, ph);
      // Subtle top bevel highlight & bottom shadow for crisp architectural depth
      cladCtx.fillStyle = '#a79e93';
      cladCtx.fillRect(px, py, pw, 2);
      cladCtx.fillStyle = '#5e574f';
      cladCtx.fillRect(px, py + ph - 2, pw, 2);
      // Fine architectural horizontal micro-texture striations (hides scuffs)
      cladCtx.fillStyle = '#6f675e22';
      for (let s = 8; s < ph - 4; s += 10) {
        cladCtx.fillRect(px + 2, py + s, pw - 4, 2);
      }
      // Subtle vertical stone grain accents
      cladCtx.fillStyle = '#b4ab9f18';
      for (let v = 16; v < pw - 6; v += 36) {
        cladCtx.fillRect(px + v, py + 4, 6, ph - 8);
      }
    }
  }
  const cladMap = new THREE.CanvasTexture(cladCanvas);
  cladMap.colorSpace = THREE.SRGBColorSpace;
  cladMap.wrapS = THREE.RepeatWrapping;
  cladMap.wrapT = THREE.RepeatWrapping;
  const matStairClad = new THREE.MeshStandardMaterial({
    map: cladMap,
    roughness: 0.78,
    metalness: 0.05,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: '#dbe8f5',
    transparent: true,
    opacity: 0.105,
    roughness: 0.06,
    metalness: 0.1,
    reflectivity: 0.95,
    ior: 1.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const matBalustradeGlass = new THREE.MeshPhysicalMaterial({
    color: '#c2dae6',
    transparent: true,
    opacity: 0.071,
    roughness: 0.05,
    metalness: 0.08,
    reflectivity: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const matWarmLED = new THREE.MeshStandardMaterial({
    color: '#fff1d6',
    emissive: '#ffcf88',
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.0,
  });

  const signTex = makeSignTexture();
  const matSignEmit = new THREE.MeshStandardMaterial({
    map: signTex,
    transparent: true,
    emissive: '#ffddb0',
    emissiveMap: signTex,
    emissiveIntensity: 1.85,
    roughness: 0.25,
    depthWrite: false,
  });

  const matPotDark = new THREE.MeshStandardMaterial({
    color: '#34373c',
    roughness: 0.85,
  });

  const matPotLight = new THREE.MeshStandardMaterial({
    color: '#c9c4bb',
    roughness: 0.8,
  });

  const matSolar = new THREE.MeshStandardMaterial({
    map: textures.solar.map,
    roughnessMap: textures.solar.roughnessMap,
    roughness: 0.18,
    metalness: 0.65,
  });

  const emissiveMaterials = [matWarmLED];
  const rotatingFans = [];
  const autoDoors = [];
  const npcHumans = [];

  // Layer groups for interactive cutaway views
  const groupGround = new THREE.Group();
  groupGround.name = 'GroundFloorGroup';
  const groupFloor2 = new THREE.Group();
  groupFloor2.name = 'SecondFloorGroup';
  const groupFloor3 = new THREE.Group();
  groupFloor3.name = 'ThirdFloorPizzaHutGroup';
  const groupStair = new THREE.Group();
  const groupRoof = new THREE.Group();
  groupRoof.name = 'RoofGroup';
  groupRoof.position.y = DIMS.roofShift;
  root.add(groupGround, groupFloor2, groupFloor3, groupRoof, groupStair);

  // The wider stair and shared gallery extend the east end only.
  const W = DIMS.totalWidth;
  const baseW = W - DIMS.stairExtra;
  const D = DIMS.depth;            // 6.096 m
  const xLeft = -baseW / 2;
  const xRight = baseW / 2 + DIMS.stairExtra;
  const zFront = D / 2;
  const zRear = -D / 2;

  const stairEdge = xRight - DIMS.stairWidth;
  const stairX0 = stairEdge - DIMS.galleryWidth;
  const stairCenterX = (stairX0 + xRight) / 2;
  const bayW = (stairX0 - xLeft - DIMS.wallT) / 4;
  const bayXs = Array.from({ length: 4 }, (_, i) => xLeft + DIMS.wallT + bayW * (i + 0.5));
  const stair = {
    left: stairEdge, right: xRight, front: 2.88, back: -1.44,
    upper: DIMS.f1Top + 0.04, level3: DIMS.f2Top + 0.04, count: 15, facade: zFront,
    flightX: stairEdge + (DIMS.stairWidth - DIMS.wallT) / 2, galleryX: stairX0 + DIMS.galleryWidth / 2,
    west: xLeft, balconyEdge: zFront + DIMS.balconyDepth,
    landingZ: -2.09, balconyZ: zFront + DIMS.balconyDepth / 2,
  };

  // Garment palette
  const clothesColors = ['#c9b9a6', '#3d3935', '#e4dfd7', '#7b6352', '#525b63', '#a68d76', '#2a2c30'];

  // =========================================================================
  // 1. GROUND FLOOR STRUCTURE & SHELL (Sheet A-101 & A-201)
  // =========================================================================
  // Raised plinth / foundation slab (aligned to xLeft..xRight)
  addBox(groupGround, W + 0.08, 0.16, D + 0.08, (xLeft + xRight) / 2, 0.08, 0, matArchConcrete, true, true);
  // Interior terrazzo floor
  addBox(groupGround, W - 0.3, 0.04, D - 0.3, (xLeft + xRight) / 2, 0.18, 0, matTerrazzo, false, true);

  // Rear structural wall (with clerestory ribbon windows & 4 numbered service doors!)
  // Lower rear wall (behind Shop 1-4)
  const rearWinBot = 2.48;
  const rearWinTop = 3.12;
  const rearDoorH = 2.15;
  const rearDoorW = 0.92;
  const slabBot = DIMS.f1Top - DIMS.slabThick;
  addBox(groupGround, stairX0 - (xLeft + DIMS.wallT), slabBot - rearWinTop, DIMS.wallT, (stairX0 + xLeft + DIMS.wallT) / 2, (slabBot + rearWinTop) / 2, zRear + DIMS.wallT / 2, matArchConcrete);

  // Rear horizontal ribbon clerestory windows for each shop
  for (let i = 0; i < 4; i++) {
    addWindowUnit(groupGround, bayW - 0.55, rearWinTop - rearWinBot, bayXs[i], (rearWinBot + rearWinTop) / 2, zRear + 0.1, matBlackSteel, matGlass, false, true);
    // Vertical fluted walnut pilasters on rear exterior between shops
    if (i < 3) {
      const px = bayXs[i] + bayW / 2;
      addBox(groupGround, 0.58, DIMS.f1Top, 0.14, px, DIMS.f1Top / 2, zRear - 0.04, matFlutedWood);
    }
    // A real opening through the rear wall with a surface-mounted sliding panel.
    const dx = bayXs[i] + 1.04;
    const lo = i === 0 ? xLeft + DIMS.wallT : bayXs[i] - bayW / 2;
    const hi = bayXs[i] + bayW / 2;
    const a = dx - rearDoorW / 2, b = dx + rearDoorW / 2;
    for (const [start, end] of [[lo, a], [b, hi]]) {
      addBox(groupGround, end - start, rearWinBot, DIMS.wallT, (start + end) / 2, rearWinBot / 2, zRear + 0.12, matStucco);
    }
    addBox(groupGround, rearDoorW, 0.17, DIMS.wallT, dx, rearWinBot - 0.085, zRear + 0.12, matStucco);
    addBox(groupGround, 2.0, 0.075, 0.12, dx - 0.48, 2.36, zRear - 0.055, matBlackSteel);
    const track = new THREE.Group();
    track.position.set(dx, 0.16 + rearDoorH / 2, zRear - 0.05);
    const panel = new THREE.Group();
    panel.userData = { startX: 0, direction: -1 };
    addBox(panel, rearDoorW + 0.04, rearDoorH, 0.06, 0, 0, 0, matCharcoal);
    addBox(panel, 0.03, 0.22, 0.06, 0.36, -0.1, -0.05, matBrushedSteel);
    track.add(panel);
    groupGround.add(track);
    autoDoors.push({
      group: track, leaves: [panel], width: rearDoorW, travel: 0.98,
      floorOffset: rearDoorH / 2, hold: 0, openAmount: 0
    });
    // Rear ventilation grilles and card readers.
    const ventX = bayXs[i] - 0.98;
    addBox(groupGround, 0.5, 0.2, 0.055, ventX, 2.21, zRear - 0.03, matBrushedSteel);
    for (let j = 0; j < 4; j++) {
      addBox(groupGround, 0.44, 0.022, 0.025, ventX, 2.15 + j * 0.04, zRear - 0.06, matBlackSteel);
    }
    addBox(groupGround, 0.075, 0.14, 0.05, dx + 0.54, 1.15, zRear - 0.035, matBlackSteel);
    // Door sconce light
    addBox(groupGround, 0.14, 0.12, 0.14, dx, rearDoorH + 0.36, zRear - 0.08, matBlackSteel);
    addBox(groupGround, 0.1, 0.04, 0.1, dx, rearDoorH + 0.29, zRear - 0.08, matWarmLED, false, false);
    // Number plate canvas
    const npCanvas = document.createElement('canvas');
    npCanvas.width = 64;
    npCanvas.height = 32;
    const npCtx = npCanvas.getContext('2d');
    npCtx.fillStyle = '#20242b';
    npCtx.fillRect(0, 0, 64, 32);
    npCtx.fillStyle = '#ffe5b8';
    npCtx.font = 'bold 20px monospace';
    npCtx.textAlign = 'center';
    npCtx.textBaseline = 'middle';
    npCtx.fillText(`0${i + 1}`, 32, 16);
    const npMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.12),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(npCanvas) })
    );
    npMesh.position.set(0, 0.48, -0.032);
    npMesh.rotation.y = Math.PI;
    panel.add(npMesh);
  }

  // Complete the stone reveals at the end of both clerestory ribbons.
  for (const [layer, y] of [[groupGround, 2.8], [groupFloor2, DIMS.f1Top + 2.78]]) {
    for (const x of [xLeft + 0.38, stairX0 - 0.14]) {
      addBox(layer, 0.28, 0.64, 0.23, x, y, zRear + 0.12, matStucco);
    }
  }
  for (const x of [bayXs[1] - 1.24, bayXs[3] - 1.24]) {
    for (const dx of [-0.11, 0.11]) {
      addCyl(groupGround, 0.025, 0.025, 0.76, 10, x + dx, 0.38, zRear - 0.1, matBrushedSteel);
    }
    addBox(groupGround, 0.28, 0.065, 0.07, x, 0.76, zRear - 0.1, matBrushedSteel);
    addCyl(groupGround, 0.09, 0.09, 0.105, 16, x, 0.76, zRear - 0.11, matPotDark).rotation.x = Math.PI / 2;
    addCyl(groupGround, 0.07, 0.07, 0.01, 16, x, 0.76, zRear - 0.17, matPotLight).rotation.x = Math.PI / 2;
  }
  // Ground-level rear wall AC condensers replace the old boxy cages (every shop now has its own unit)

  // Realistic wall-mounted split-AC outdoor condensers attached to every shop/bay across all 3 floors
  const makeAcFrontTexture = () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d');
    // Subtle powder-coated off-white metal base
    ctx.fillStyle = '#d6d4cf';
    ctx.fillRect(0, 0, 512, 384);
    // Faint top/bottom ambient occlusion grime gradients
    const topAO = ctx.createRadialGradient(256, 0, 40, 256, 0, 320);
    topAO.addColorStop(0, 'rgba(60, 62, 66, 0.14)');
    topAO.addColorStop(1, 'rgba(60, 62, 66, 0)');
    ctx.fillStyle = topAO;
    ctx.fillRect(0, 0, 512, 120);
    // Subtle embossed vertical divider seam separating fan bay & compressor panel
    ctx.fillStyle = '#7b7d80';
    ctx.fillRect(158, 18, 3, 348);
    ctx.fillStyle = '#eeece8';
    ctx.fillRect(161, 18, 2, 348);
    // Left compressor panel: realistic stamped louver slots with highlight lip
    for (let i = 0; i < 9; i++) {
      const ly = 118 + i * 24;
      ctx.fillStyle = '#2e3136';
      ctx.fillRect(30, ly, 104, 10);
      ctx.fillStyle = '#e8e6e1';
      ctx.fillRect(30, ly + 10, 104, 2);
    }
    // Crisp dark inverter brand badge + small white spec label sticker
    ctx.fillStyle = '#2a3444';
    ctx.fillRect(34, 48, 86, 26);
    ctx.fillStyle = '#d8e4f5';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('INVERTER', 42, 66);
    ctx.fillStyle = '#ece9e2';
    ctx.fillRect(34, 84, 52, 18);
    ctx.fillStyle = '#b43c2c';
    ctx.fillRect(34, 84, 52, 5);
    // Subtle sheet-metal perimeter seam & corner mounting screws
    ctx.strokeStyle = '#9b9a95';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 10);
    ctx.lineTo(502, 10);
    ctx.lineTo(502, 374);
    ctx.lineTo(10, 374);
    ctx.closePath();
    ctx.stroke();
    [[20, 22], [148, 22], [174, 22], [492, 22], [20, 362], [148, 362], [174, 362], [492, 362]].forEach(([sx, sy]) => {
      ctx.fillStyle = '#75777a';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const acFrontTex = makeAcFrontTexture();
  const matAcFront = new THREE.MeshStandardMaterial({ map: acFrontTex, roughness: 0.48, metalness: 0.22 });
  const matAcBody = new THREE.MeshStandardMaterial({ color: '#d0cec9', roughness: 0.46, metalness: 0.24 });
  const matAcTrim = new THREE.MeshStandardMaterial({ color: '#b4b2ad', roughness: 0.48, metalness: 0.3 });
  const matAcCoil = new THREE.MeshStandardMaterial({ color: '#393d42', roughness: 0.65, metalness: 0.55 });
  const matAcGrille = new THREE.MeshStandardMaterial({ color: '#1d2024', roughness: 0.78, metalness: 0.28 });
  const matAcWire = new THREE.MeshStandardMaterial({ color: '#8f949b', roughness: 0.32, metalness: 0.8 });
  const matAcBlade = new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.48, metalness: 0.25 });
  const matAcPipeCover = new THREE.MeshStandardMaterial({ color: '#c8c4bc', roughness: 0.58, metalness: 0.08 });

  // Sculpted wide curved fan blade geometry (reused across all 12 units)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.055, 0.04, 0.068, 0.14);
  bladeShape.quadraticCurveTo(0.055, 0.19, 0.015, 0.185);
  bladeShape.quadraticCurveTo(-0.025, 0.16, -0.028, 0.07);
  bladeShape.quadraticCurveTo(-0.02, 0.02, 0, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.008, bevelEnabled: false });

  const addWallACCondenser = (parent, x, y, large = false) => {
    const g = new THREE.Group();
    g.position.set(x, y, zRear);
    g.userData.decorative = true;
    const cw = large ? 0.94 : 0.80;
    const ch = large ? 0.66 : 0.58;
    const cd = 0.32;
    const bodyZ = -cd / 2 - 0.04;
    const frontZ = -cd - 0.04;

    // Bolted steel wall-mount L-brackets tucked flush behind cabinet width with diagonal brace
    [-cw * 0.32, cw * 0.32].forEach((bx) => {
      addBox(g, 0.038, 0.34, 0.028, bx, -ch / 2 - 0.15, -0.014, matBlackSteel, false, false);
      addBox(g, 0.038, 0.028, cd + 0.02, bx, -ch / 2 - 0.022, -cd / 2 - 0.01, matBlackSteel, false, false);
      const brace = addBox(g, 0.024, 0.024, 0.32, bx, -ch / 2 - 0.135, -0.125, matBlackSteel, false, false);
      brace.rotation.x = 0.72;
      addBox(g, 0.052, 0.018, 0.052, bx, -ch / 2 - 0.004, bodyZ, matAcBlade, false, false);
    });

    // Main sheet-metal chassis + crisp overhanging top lid + recessed base pan
    addBox(g, cw, ch - 0.04, cd, 0, 0, bodyZ, matAcBody, true, true);
    addBox(g, cw + 0.022, 0.026, cd + 0.018, 0, ch / 2 - 0.008, bodyZ, matAcTrim, true, true);
    addBox(g, cw + 0.012, 0.026, cd + 0.01, 0, -ch / 2 + 0.012, bodyZ, matAcTrim, false, true);

    // Textured front sheet-metal face (facing outward -Z)
    const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch - 0.04), matAcFront);
    frontPlane.position.set(0, 0, frontZ - 0.002);
    frontPlane.rotation.y = Math.PI;
    g.add(frontPlane);

    // Front recessed circular fan shroud with subtle aluminum coil backing
    const fx = -cw * 0.16;
    const fr = large ? 0.23 : 0.205;
    const cavity = addCyl(g, fr, fr, 0.016, 28, fx, 0.005, frontZ - 0.006, matAcCoil, false, false);
    cavity.rotation.x = Math.PI / 2;
    const innerShadow = addCyl(g, fr - 0.01, fr - 0.01, 0.018, 28, fx, 0.005, frontZ - 0.008, matAcGrille, false, false);
    innerShadow.rotation.x = Math.PI / 2;
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(fr, 0.016, 12, 28), matAcTrim);
    bezel.position.set(fx, 0.005, frontZ - 0.014);
    g.add(bezel);

    // Smooth spinning 3-blade aerodynamic fan rotor with central motor dome
    const fanGroup = new THREE.Group();
    fanGroup.position.set(fx, 0.005, frontZ - 0.018);
    const hub = addCyl(fanGroup, 0.048, 0.052, 0.026, 16, 0, 0, 0, matAcBlade, false, false);
    hub.rotation.x = Math.PI / 2;
    const s = large ? 1.08 : 0.94;
    for (let b = 0; b < 3; b++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (b * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, matAcBlade);
      blade.scale.set(s, s, 1);
      blade.rotation.y = 0.28;
      blade.position.set(0.01, 0.01, -0.004);
      bladeWrap.add(blade);
      fanGroup.add(bladeWrap);
    }
    fanGroup.userData.animated = true;
    rotatingFans.push({ mesh: fanGroup, axis: 'z' });
    g.add(fanGroup);

    // Protective fine-gauge wire safety grille (4 concentric rings + 4 cross spokes)
    [fr * 0.34, fr * 0.56, fr * 0.78, fr * 0.96].forEach((rr) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.0038, 6, 24), matAcWire);
      ring.position.set(fx, 0.005, frontZ - 0.028);
      g.add(ring);
    });
    for (let c = 0; c < 4; c++) {
      const bar = addBox(g, fr * 1.94, 0.005, 0.005, fx, 0.005, frontZ - 0.028, matAcWire, false, false);
      bar.rotation.z = (c * Math.PI) / 4;
    }

    // Side copper coil intake louver slats + recessed carry handle
    for (let s = 0; s < 8; s++) {
      addBox(g, 0.008, 0.014, cd - 0.06, -cw / 2 - 0.003, -ch * 0.32 + s * (ch * 0.09), bodyZ, matAcCoil, false, false);
    }
    addBox(g, 0.018, 0.10, 0.068, cw / 2 + 0.003, 0.04, bodyZ, matAcGrille, false, false);

    // Service valve cover + PVC refrigerant line trunking curving neatly into wall flange
    addBox(g, 0.068, 0.13, 0.092, cw / 2 + 0.032, -ch * 0.2, bodyZ + 0.04, matAcTrim, false, false);
    addBox(g, 0.052, 0.36, 0.052, cw / 2 + 0.042, 0.06, -0.045, matAcPipeCover, false, false);
    addBox(g, 0.052, 0.052, 0.09, cw / 2 + 0.042, -0.1, -0.07, matAcPipeCover, false, false);
    addBox(g, 0.09, 0.09, 0.016, cw / 2 + 0.042, 0.23, -0.008, matAcTrim, false, false);
    addCyl(g, 0.01, 0.01, 0.16, 6, cw / 2 + 0.04, -ch * 0.36, -0.06, matAcBlade, false, false);

    parent.add(g);
  };
  // Ground Floor: 1 condenser beside each of the 4 shop service doors (clear of door tracks & exhaust vents)
  bayXs.forEach((bx) => addWallACCondenser(groupGround, bx - 0.48, 1.68, false));
  // First Floor (Level 2): 1 condenser mounted cleanly below each rear transom window
  bayXs.forEach((bx) => addWallACCondenser(groupFloor2, bx, DIMS.f1Top + 1.52, false));
  // Third Floor (Pizza Hut): 2 dining condensers + 2 heavy-duty kitchen condensers
  bayXs.forEach((bx, i) => addWallACCondenser(groupFloor3, bx, DIMS.f1Top + DIMS.roofShift + 1.52, i >= 2));

  // Left (West) Wall — Travertine front + fluted wood accent band + smooth architectural concrete rear (Image 6)
  const westFrontLen = 2.6;
  const westWoodLen = 1.0;
  const westRearLen = D - westFrontLen - westWoodLen;
  // Solid travertine section (trimmed behind corner pilaster i=0 at zFront - 0.37 — zero coplanar Z-fighting!)
  const westGroundSolidLen = westFrontLen - 0.37;
  addBox(groupGround, DIMS.wallT, DIMS.f1Top, westGroundSolidLen, xLeft + DIMS.wallT / 2, DIMS.f1Top / 2, zFront - 0.37 - westGroundSolidLen / 2, matTravertine);
  // Vertical fluted wood strip (protrudes slightly past wall plane for crisp relief)
  addBox(groupGround, DIMS.wallT + 0.08, DIMS.f1Top, westWoodLen, xLeft + DIMS.wallT / 2 - 0.02, DIMS.f1Top / 2, zFront - westFrontLen - westWoodLen / 2, matFlutedWood);
  // Smooth arch concrete section (extends cleanly to DIMS.f1Top — zero horizontal slab stripe!)
  addBox(groupGround, DIMS.wallT, DIMS.f1Top, westRearLen, xLeft + DIMS.wallT / 2, DIMS.f1Top / 2, zRear + westRearLen / 2, matArchConcrete);

  // Right (East) Wall — Seamless world-UV board-formed concrete exterior + durable stone-panel interior cladding
  const eastSolidLen = 3.25;
  const eastMainEndZ = stair.front;
  const eastFullLen = eastMainEndZ - zRear;
  addSeamlessBox(groupGround, DIMS.wallT, DIMS.f1Top, eastFullLen, xRight - DIMS.wallT / 2, DIMS.f1Top / 2, zRear + eastFullLen / 2, matBoardConcrete);
  // Seamless durable stone-panel interior cladding on East stairwell wall (full length, no seam)
  const gEastClad = addSeamlessBox(groupGround, 0.028, DIMS.f1Top - 0.14, eastFullLen - DIMS.wallT, xRight - DIMS.wallT - 0.016, DIMS.f1Top / 2 + 0.06, zRear + DIMS.wallT + (eastFullLen - DIMS.wallT) / 2, matStairClad, 1.05);
  gEastClad.castShadow = false;
  gEastClad.userData.decorative = true;
  // Protective dark steel skirting baseboard along Ground East stairwell wall
  addBox(groupGround, 0.036, 0.14, eastFullLen - DIMS.wallT, xRight - DIMS.wallT - 0.02, 0.27, zRear + DIMS.wallT + (eastFullLen - DIMS.wallT) / 2, matBlackSteel, false, true).userData.decorative = true;
  const matFrostedGlass = new THREE.MeshStandardMaterial({
    color: '#c8cfd4',
    roughness: 0.86,
    metalness: 0.06,
    emissive: '#ffdca8',
    emissiveIntensity: 0.14,
  });

  // Rear closure behind staircase core (trimmed to inner face of East wall — no corner Z-fighting)
  const rearStairW = xRight - DIMS.wallT - stairX0;
  const rearStairCX = stairX0 + rearStairW / 2;
  addBox(groupGround, rearStairW, DIMS.f1Top, DIMS.wallT, rearStairCX, DIMS.f1Top / 2, zRear + DIMS.wallT / 2, matBoardConcrete);
  const gRearClad = addSeamlessBox(groupGround, rearStairW - 0.02, DIMS.f1Top - 0.14, 0.028, rearStairCX, DIMS.f1Top / 2 + 0.06, zRear + DIMS.wallT + 0.016, matStairClad, 1.05);
  gRearClad.castShadow = false;
  gRearClad.userData.decorative = true;

  // Front Travertine Pilasters & Fluted Wood Transoms (Ground Floor)
  for (let i = 0; i <= 4; i++) {
    const px = i === 0 ? xLeft + 0.26 : xLeft + DIMS.wallT + i * bayW;
    addBox(groupGround, 0.52, DIMS.f1Top, i === 0 ? 0.37 : 0.42, px, DIMS.f1Top / 2, i === 0 ? zFront - 0.185 : zFront - 0.16, matTravertine);
    if (i < 4) {
      // Glazed storefront bay with automatic double doors
      addWindowUnit(groupGround, bayW - 0.48, 2.86, bayXs[i], 1.59, zFront - 0.14, matBlackSteel, matGlass, true, false, autoDoors);
      // Fluted walnut transom header above each storefront
      addBox(groupGround, bayW - 0.44, 0.48, 0.26, bayXs[i], 3.24, zFront - 0.12, matFlutedWood);
    }
  }

  for (let i = 0; i <= 4; i++) {
    const x = xLeft + DIMS.wallT + i * bayW;
    addPottedPlant(groupGround, x, 0, zFront + 0.36, i % 2 ? 0.87 : 1.06, matPotDark);
  }
  // Interior dividing walls (Ground Floor: Shops 1-4 + Public WC Corridor)
  for (let i = 1; i <= 4; i++) {
    const wx = xLeft + DIMS.wallT + i * bayW;
    addBox(groupGround, 0.16, 3.08, D - 0.4, wx, 1.74, 0, i === 4 ? matArchConcrete : matPlaster);
  }
  // Ground Floor WC enclosure wall & upgraded fixtures (trimmed to inner face of East wall)
  // Leaves a doorway opening at x = stairX0 + 0.55 so the public corridor beside the stairs enters directly!
  const wcDoorW = 0.96;
  const wcDoorCX = stairX0 + DIMS.galleryWidth / 2;
  const wcDoorL = wcDoorCX - wcDoorW / 2;
  const wcDoorR = wcDoorCX + wcDoorW / 2;
  const rearStairEnd = xRight - DIMS.wallT;
  if (wcDoorL > stairX0 + 0.02) {
    addBox(groupGround, wcDoorL - stairX0, 3.08, 0.14, (stairX0 + wcDoorL) / 2, 1.74, -1.56, matStucco);
  }
  addBox(groupGround, rearStairEnd - wcDoorR, 3.08, 0.14, (wcDoorR + rearStairEnd) / 2, 1.74, -1.56, matStucco);
  // Header above WC door
  addBox(groupGround, wcDoorW, 0.9, 0.14, wcDoorCX, 2.83, -1.56, matStucco);
  // Tiled WC floor & grey stone feature wall behind toilet
  const matWcTile = new THREE.MeshStandardMaterial({ color: '#9a9e9e', roughness: 0.48, metalness: 0.06 });
  addBox(groupGround, xRight - stairX0 - 0.18, 0.02, 1.24, stairCenterX, 0.195, -2.24, matWcTile, false, true);
  addBox(groupGround, xRight - stairX0 - 0.18, 2.86, 0.04, stairCenterX, 1.63, -2.79, matWcTile, false, true);
  // Toilet tank, flush plate, bowl & seat ring
  addBox(groupGround, 0.4, 0.72, 0.19, 7.8, 0.56, -2.67, matMarbleWhite);
  addBox(groupGround, 0.43, 0.04, 0.22, 7.8, 0.94, -2.67, matMarbleWhite);
  addBox(groupGround, 0.12, 0.06, 0.02, 7.8, 0.82, -2.56, matBrushedSteel, false, false);
  // Auto-opening sliding walnut WC door facing straight down the public corridor!
  const wcTrack = new THREE.Group();
  wcTrack.position.set(wcDoorCX, 1.27, -1.46);
  const wcPanel = new THREE.Group();
  wcPanel.userData = { startX: 0, direction: -1 };
  addBox(wcPanel, wcDoorW + 0.04, 2.14, 0.05, 0, 0, 0, matWalnutSmooth);
  addBox(wcPanel, 0.027, 0.26, 0.032, wcDoorW / 2 - 0.12, 0, 0.042, matBrushedSteel);
  wcTrack.add(wcPanel);
  groupGround.add(wcTrack);
  autoDoors.push({
    group: wcTrack, leaves: [wcPanel], width: wcDoorW, travel: wcDoorW + 0.06,
    floorOffset: 1.07, hold: 0, openAmount: 0
  });
  const bowl = addCyl(groupGround, 0.2, 0.16, 0.4, 24, 7.8, 0.4, -2.32, matMarbleWhite);
  bowl.scale.z = 1.36;
  const seatG = addCyl(groupGround, 0.205, 0.205, 0.035, 24, 7.8, 0.61, -2.32, matMarbleWhite);
  seatG.scale.z = 1.32;
  // Wash basin, vanity, chrome faucet & backlit mirror tucked along rear wall beside toilet (keeps doorway wide open!)
  addBox(groupGround, 0.54, 0.13, 0.34, stairX0 + 0.96, 0.92, -2.58, matMarbleWhite);
  addBox(groupGround, 0.52, 0.34, 0.32, stairX0 + 0.96, 0.68, -2.59, matWalnutSmooth);
  addCyl(groupGround, 0.02, 0.02, 0.18, 10, stairX0 + 0.96, 1.08, -2.68, matBrushedSteel);
  addBox(groupGround, 0.025, 0.02, 0.12, stairX0 + 0.96, 1.16, -2.62, matBrushedSteel);
  // Wall mirror above sink (facing forward into WC)
  addBox(groupGround, 0.56, 0.72, 0.025, stairX0 + 0.96, 1.56, -2.75, matWarmLED, false, false);
  addBox(groupGround, 0.5, 0.66, 0.03, stairX0 + 0.96, 1.56, -2.74, new THREE.MeshStandardMaterial({ color: '#c4c8cb', roughness: 0.1, metalness: 0.9 }), false, false);
  // Toilet paper holder (wall-mounted on bracket) & flush ceiling light
  addBox(groupGround, 0.03, 0.03, 0.44, 8.12, 0.68, -2.57, matBrushedSteel, false, false);
  addCyl(groupGround, 0.055, 0.055, 0.11, 12, 8.12, 0.68, -2.35, matMarbleWhite, false, false).rotation.x = Math.PI / 2;
  addCyl(groupGround, 0.08, 0.08, 0.025, 14, stairCenterX, DIMS.f1Top - DIMS.slabThick - 0.012, -2.2, matWarmLED, false, false);

  const mirror = new THREE.MeshStandardMaterial({ color: '#b1b2ad', roughness: 0.14, metalness: 0.86 });
  function arch(layer, x, y, z, angle, r) {
    const frame = new THREE.Group();
    frame.position.set(x, y, z);
    frame.rotation.y = angle;
    for (const inset of [0, 0.025]) {
      const shape = new THREE.Shape();
      shape.moveTo(-r + inset, inset);
      shape.lineTo(-r + inset, 0.87);
      shape.absarc(0, 0.87, r - inset, Math.PI, 0, true);
      shape.lineTo(r - inset, inset);
      shape.closePath();
      const face = new THREE.Mesh(new THREE.ShapeGeometry(shape), inset ? mirror : matWarmLED);
      face.position.z = inset * 0.3;
      frame.add(face);
    }
    layer.add(frame);
  }
  const amber = new THREE.MeshStandardMaterial({ color: '#7d4525', roughness: 0.25 });
  const blush = new THREE.MeshStandardMaterial({ color: '#ca9573', roughness: 0.42 });
  function products(layer, x, y, z, n, alongZ = false) {
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 0.119;
      const px = alongZ ? x : x + u, pz = alongZ ? z + u : z;
      const h = 0.095 + ((i * 7) % 4) * 0.031;
      const r = i % 4 ? 0.033 : 0.046;
      const finish = [amber, matMarbleWhite, blush, matPotDark][i % 4];
      addCyl(layer, r, r, h, 12, px, y + h / 2, pz, finish, false);
      addCyl(layer, r * 0.61, r * 0.61, 0.036, 12, px, y + h + 0.018, pz, i % 2 ? matBrass : matBlackSteel, false);
      addCyl(layer, r + 0.001, r + 0.001, h * 0.37, 12, px, y + h * 0.45, pz, matPotLight, false);
    }
  }

  // ---- GROUND FLOOR INTERIOR FURNISHINGS (Sheet A-101 & Image 2) ----
  // Track lights in all 4 shops
  bayXs.forEach((bx) => {
    addTrackLightBar(groupFloor2, bx, DIMS.f1Top - DIMS.slabThick - 0.14, 1.1, bayW * 0.72, 0, matBlackSteel, matWarmLED);
    addTrackLightBar(groupFloor2, bx, DIMS.f1Top - DIMS.slabThick - 0.14, -1.2, bayW * 0.72, 0, matBlackSteel, matWarmLED);
  });

  // SHOP 1: Fashion Boutique
  {
    const bx = bayXs[0];
    // Fluted wood back feature wall panel
    addBox(groupGround, 2.1, 2.23, 0.08, bx - 0.59, 1.315, zRear + 0.3, matFlutedWood, false, true);
    addClothesRack(groupGround, bx - bayW / 2 + 0.35, 0.2, 0.35, Math.PI / 2, 2.3, matBrass, clothesColors);
    addClothesRack(groupGround, bx + bayW / 2 - 0.38, 0.2, 0.2, -Math.PI / 2, 2.1, matBrass, clothesColors.slice(2));
    addClothesRack(groupGround, bx - 0.58, 0.2, zRear + 0.95, 0, 1.9, matBrass, clothesColors.slice(1));
    // Central travertine display plinths
    addBox(groupGround, 0.64, 0.44, 0.54, bx - 0.18, 0.42, 0.4, matTravertine);
    addBox(groupGround, 0.48, 0.58, 0.48, bx + 0.29, 0.49, 0.05, matTravertine);
    // Folded garments stacks
    addBox(groupGround, 0.28, 0.1, 0.24, bx - 0.28, 0.69, 0.4, new THREE.MeshStandardMaterial({ color: '#c4a98e', roughness: 0.9 }));
    addBox(groupGround, 0.26, 0.12, 0.22, bx + 0.29, 0.84, 0.05, new THREE.MeshStandardMaterial({ color: '#47433e', roughness: 0.9 }));
    addPottedPlant(groupGround, bx - bayW / 2 + 0.48, 0.2, zFront - 0.72, 0.95, matPotLight);
    addPottedPlant(groupGround, bx + bayW / 2 - 0.52, 0.2, zFront - 0.62, 1.05, matPotDark);
  }

  // SHOP 2: Beauty / Skincare Apothecary
  {
    const bx = bayXs[1];
    arch(groupGround, bx - 0.46, 0.98, -2.77, 0, 0.39);
    for (const offset of [-1.25, 0.16]) {
      for (const y of [1.06, 1.48, 1.9]) {
        addBox(groupGround, 0.65, 0.04, 0.34, bx + offset, y, -2.68, matOak);
        products(groupGround, bx + offset, y + 0.02, -2.61, 5);
      }
    }
    // Curved/minimal tester counter
    addBox(groupGround, 1.18, 0.92, 0.56, bx - 0.17, 0.66, zRear + 1.45, matTravertine);
    addCyl(groupGround, 0.28, 0.28, 0.92, 18, bx - 0.76, 0.66, zRear + 1.45, matTravertine);
    // Round pedestal display tables with bottles
    addCyl(groupGround, 0.30, 0.30, 0.76, 28, bx - 0.34, 0.58, 0.45, matMarbleWhite);
    addCyl(groupGround, 0.25, 0.25, 0.58, 28, bx + 0.14, 0.49, 0.92, matTravertine);
    addCyl(groupGround, 0.22, 0.22, 0.86, 28, bx + 0.43, 0.63, 0.35, matMarbleWhite);
    products(groupGround, bx - 0.34, 0.96, 0.45, 5);
    products(groupGround, bx + 0.14, 0.78, 0.92, 3);
    products(groupGround, bx + 0.43, 1.06, 0.35, 3);
    products(groupGround, bx - 0.29, 1.12, -1.56, 5);
    for (const side of [-1, 1]) {
      const px = bx + side * 1.59;
      addBox(groupGround, 0.31, 0.69, 2.64, px, 0.545, -0.14, matTravertine);
      for (let i = 0; i < 4; i++) {
        const y = 0.9 + i * 0.375;
        addBox(groupGround, 0.32, 0.04, 2.64, px, y, -0.14, matOak);
        addBox(groupGround, 0.02, 0.012, 2.55, px - side * 0.115, y - 0.025, -0.14, matWarmLED, false);
        for (const pz of [-1, -0.14, 0.72]) products(groupGround, px, y + 0.02, pz, 5, true);
      }
    }
    addPottedPlant(groupGround, bx - bayW / 2 + 0.48, 0.2, zFront - 0.7, 0.85, matPotLight);
  }

  // SHOP 3: Specialty Coffee & Bakery Cafe
  {
    const bx = bayXs[2];
    // Rear walnut espresso counter
    addBox(groupGround, 2.12, 0.95, 0.68, bx - 0.58, 0.67, zRear + 0.68, matWalnutSmooth);
    addBox(groupGround, 2.16, 0.05, 0.72, bx - 0.58, 1.16, zRear + 0.68, matMarbleWhite);
    // Espresso machine & grinder
    addBox(groupGround, 0.62, 0.38, 0.42, bx - 0.08, 1.38, zRear + 0.66, matBrushedSteel);
    addCyl(groupGround, 0.08, 0.1, 0.32, 10, bx - 0.57, 1.34, zRear + 0.68, matBlackSteel);
    // Menu board on rear wall
    const menuMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.58),
      new THREE.MeshBasicMaterial({ map: textures.menuBoard })
    );
    menuMesh.position.set(bx - 0.08, 2.14, zRear + 0.25);
    groupGround.add(menuMesh);
    // Floating coffee shelves
    addBox(groupGround, 0.85, 0.04, 0.26, bx - 1.15, 1.92, zRear + 0.4, matOak);
    addBox(groupGround, 0.85, 0.04, 0.26, bx - 1.15, 2.32, zRear + 0.4, matOak);
    // Central island bar with pastry glass case
    addBox(groupGround, 0.72, 0.92, 2.35, bx - 0.05, 0.66, 0.35, matFlutedWood);
    addBox(groupGround, 0.78, 0.05, 2.45, bx - 0.05, 1.14, 0.35, matMarbleWhite);
    addBox(groupGround, 0.54, 0.34, 0.85, bx - 0.05, 1.34, 0.8, matGlass, false, false);
    // Oak pastry trays, glazed buns, cups and tins.
    for (const y of [1.17, 1.32]) {
      addBox(groupGround, 0.51, 0.016, 0.8, bx - 0.05, y, 0.8, matWalnutSmooth);
      if (y > 1.2) {
        for (const sx of [-0.23, 0.23]) for (const sz of [-0.37, 0.37]) {
          addBox(groupGround, 0.016, 0.16, 0.016, bx - 0.05 + sx, 1.245, 0.8 + sz, matBrass, false, false);
        }
      }
      for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
        const pastry = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.026, 8, 14), i % 2 ? blush : matOak);
        pastry.rotation.x = Math.PI / 2;
        pastry.position.set(bx - 0.05 + side * 0.115, y + 0.034, 0.51 + i * 0.19);
        groupGround.add(pastry);
      }
    }
    for (const y of [1.94, 2.34]) products(groupGround, bx - 1.15, y, -2.61, 6);
    for (let i = 0; i < 4; i++) {
      addCyl(groupGround, 0.05, 0.04, 0.105, 16, bx - 0.3 + 0.13 * i, 1.626, -2.36, matMarbleWhite);
      addCyl(groupGround, 0.018, 0.018, 0.11, 10, bx - 0.3 + 0.13 * i, 1.46, -2.15, matBlackSteel);
    }
    for (const z of [-0.1, 1.15]) {
      addCyl(groupGround, 0.09, 0.08, 0.018, 16, bx + 1.12, 0.95, z, matMarbleWhite);
      addCyl(groupGround, 0.055, 0.038, 0.09, 16, bx + 1.12, 1, z, matMarbleWhite);
      addCyl(groupGround, 0.05, 0.05, 0.002, 16, bx + 1.12, 1.046, z, amber);
    }
    // Hanging brass globe pendants over island
    [-0.45, 0.35, 1.15].forEach((pz) => {
      addCyl(groupGround, 0.01, 0.01, 0.95, 6, bx - 0.05, DIMS.f1Height - 0.48, pz, matBrass, false, false);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matWarmLED);
      globe.position.set(bx - 0.05, DIMS.f1Height - 0.98, pz);
      groupGround.add(globe);
    });
    // Window bar & stools on left, bistro tables on right
    addBox(groupGround, 0.26, 0.92, 2.2, bx - bayW / 2 + 0.22, 0.66, 0.55, matWalnutSmooth);
    [-0.2, 0.5, 1.2].forEach((sz) => {
      addCyl(groupGround, 0.16, 0.16, 0.05, 12, bx - bayW / 2 + 0.535, 0.82, sz, matOak);
      addCyl(groupGround, 0.025, 0.03, 0.62, 8, bx - bayW / 2 + 0.535, 0.49, sz, matBlackSteel);
    });
    [-0.1, 1.15].forEach((tz) => {
      addCyl(groupGround, 0.34, 0.34, 0.04, 14, bx + bayW / 2 - 0.72, 0.92, tz, matOak);
      addCyl(groupGround, 0.03, 0.14, 0.74, 10, bx + bayW / 2 - 0.72, 0.54, tz, matBlackSteel);
      addBox(groupGround, 0.38, 0.46, 0.38, bx + bayW / 2 - 0.72, 0.42, tz - 0.48, matWalnutSmooth);
      addBox(groupGround, 0.38, 0.46, 0.38, bx + bayW / 2 - 0.72, 0.42, tz + 0.48, matWalnutSmooth);
    });
  }

  // SHOP 4: Eyewear & Jewelry Showroom
  {
    const bx = bayXs[3];
    // Fluted wood back side accents
    addBox(groupGround, 0.68, 2.75, 0.08, bx - 1.25, 1.56, zRear + 0.3, matFlutedWood);

    // Illuminated display niche center
    addBox(groupGround, 1.55, 1.45, 0.1, bx - 0.32, 1.62, zRear + 0.32, matTravertine, false, false);
    addBox(groupGround, 1.48, 0.04, 0.24, bx - 0.32, 1.35, zRear + 0.42, matOak);
    addBox(groupGround, 1.48, 0.04, 0.24, bx - 0.32, 1.72, zRear + 0.42, matOak);
    function glasses(x, y, z, mat) {
      for (const side of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 6, 16), mat);
        lens.scale.y = 0.8;
        lens.position.set(x + side * 0.052, y + 0.044, z);
        groupGround.add(lens);
        addBox(groupGround, 0.008, 0.008, 0.116, x + side * 0.096, y + 0.05, z - 0.056, mat);
      }
      addBox(groupGround, 0.026, 0.008, 0.008, x, y + 0.056, z, mat);
    }
    for (const y of [1.37, 1.74, 2.11]) {
      if (y > 2) addBox(groupGround, 1.48, 0.04, 0.24, bx - 0.32, y - 0.02, -2.63, matOak);
      addBox(groupGround, 1.45, 0.014, 0.03, bx - 0.32, y - 0.046, -2.53, matWarmLED);
      for (let i = 0; i < 5; i++) glasses(bx - 0.88 + i * 0.28, y, -2.54, i % 2 ? matBrass : matBlackSteel);
    }
    addBox(groupGround, 0.25, 2.35, 2.84, bx - 1.61, 1.38, 0, matFlutedWood);
    for (const y of [1, 1.38, 1.76, 2.14]) {
      addBox(groupGround, 0.24, 0.035, 2.45, bx - 1.37, y, 0, matOak);
      for (let i = 0; i < 7; i++) {
        const stand = addCyl(groupGround, 0.055, 0.09, 0.14, 12, bx - 1.36, y + 0.09, i * 0.33 - 1, matPotLight);
        stand.scale.z = 1.2;
        const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.006, 6, 18), matBrass);
        necklace.rotation.x = 1.57;
        necklace.position.set(bx - 1.36, y + 0.106, i * 0.33 - 1);
        groupGround.add(necklace);
      }
    }
    // Two central glass vitrine counters
    [0.95, -0.85].forEach((vz) => {
      addBox(groupGround, 1.15, 0.68, 0.56, bx, 0.54, vz, matTravertine);
      addBox(groupGround, 1.15, 0.28, 0.56, bx, 1.02, vz, matGlass, false, false);
      for (const side of [-1, 1]) {
        addBox(groupGround, 1.15, 0.016, 0.016, bx, 1.16, vz + side * 0.28, matBrass);
        for (const cx of [-0.567, 0.567]) {
          addBox(groupGround, 0.016, 0.28, 0.016, bx + cx, 1.02, vz + side * 0.272, matBrass);
        }
        for (let i = 0; i < 4; i++) glasses(bx - 0.405 + 0.27 * i, 0.88, vz + side * 0.12 + 0.06, i % 2 ? matBlackSteel : amber);
      }
    });
    addPottedPlant(groupGround, bx - bayW / 2 + 0.46, 0.2, zFront - 0.72, 0.9, matPotDark);
  }

  // =========================================================================
  // 2. SECOND FLOOR STRUCTURE, BALCONY & CUTAWAY (Sheet A-101 & A-201)
  // =========================================================================
  // Cantilevered structural floor slab + 4'-0" front balcony overhang
  const balconyZCenter = DIMS.balconyDepth / 2;
  const floorW = stairX0 - xLeft;
  const floorX = (xLeft + stairX0) / 2;
  // Stop the slab at the stairwell. Inset West & Rear edges inside the exterior walls so no concrete stripe cuts the facades.
  addBox(groupFloor2, floorW - 0.04, DIMS.slabThick, D - 0.04, floorX + 0.02, DIMS.f1Top - DIMS.slabThick / 2, 0.02, matArchConcrete).userData.surface = true;
  addBox(groupFloor2, floorW, DIMS.slabThick, DIMS.balconyDepth, floorX, DIMS.f1Top - DIMS.slabThick / 2, zFront + DIMS.balconyDepth / 2, matArchConcrete).userData.surface = true;
  addBox(groupFloor2, xRight - DIMS.wallT - stairX0, DIMS.slabThick + 0.04, stair.back - (zRear + DIMS.wallT), stairX0 + (xRight - DIMS.wallT - stairX0) / 2, DIMS.f1Top - DIMS.slabThick / 2 + 0.02, (stair.back + zRear + DIMS.wallT) / 2, matArchConcrete).userData.surface = true;
  // Continuous terrazzo finish floor on Level 2 rear landing (matches gallery floor — no grey concrete patch!)
  addBox(groupFloor2, xRight - DIMS.wallT - stairX0, 0.04, stair.back - (zRear + DIMS.wallT), stairX0 + (xRight - DIMS.wallT - stairX0) / 2, DIMS.f1Top + 0.02, (stair.back + zRear + DIMS.wallT) / 2, matTerrazzo).userData.surface = true;
  // A level, guarded return leads directly from the top landing to the
  // continuous front balcony, outside the full-height tenancy wall.
  const balFrontZ = zFront + DIMS.balconyDepth - 0.1;
  const westEdge = xLeft;
  const balWidth = stairEdge - westEdge;
  const balCenter = (westEdge + stairEdge) / 2;
  const galleryEnd = zFront + DIMS.balconyDepth;
  const galleryZ = (galleryEnd + stair.back) / 2;
  const galleryD = galleryEnd - stair.back;
  addBox(groupFloor2, DIMS.galleryWidth, DIMS.slabThick, galleryD, stairX0 + DIMS.galleryWidth / 2,
    DIMS.f1Top - DIMS.slabThick / 2, galleryZ, matArchConcrete).userData.surface = true;
  addBox(groupFloor2, DIMS.galleryWidth, 0.04, galleryD, stairX0 + DIMS.galleryWidth / 2,
    DIMS.f1Top + 0.02, galleryZ, matTerrazzo).userData.surface = true;
  addBox(groupFloor2, floorW, 0.04, DIMS.balconyDepth, floorX,
    DIMS.f1Top + 0.02, zFront + DIMS.balconyDepth / 2, matTerrazzo).userData.surface = true;
  addBox(groupFloor2, balWidth - 0.4, 0.024, 0.05, balCenter, DIMS.f1Top - DIMS.slabThick - 0.01, balFrontZ - 0.08, matWarmLED, false, false);
  const balSideLedLen2 = balFrontZ - 0.08 - zFront + 0.025;
  addBox(groupFloor2, 0.05, 0.024, balSideLedLen2, balCenter - (balWidth - 0.4) / 2 + 0.025, DIMS.f1Top - DIMS.slabThick - 0.01, zFront + balSideLedLen2 / 2, matWarmLED, false, false);
  // The level two divider also guards the edge of the rising flight.
  addBox(groupFloor2, floorW - 0.15, 0.04, D - 0.3, floorX + 0.075, DIMS.f1Top + 0.02, 0, matTerrazzo, false, true).userData.surface = true;

  // Solid landing slab & terrazzo floor in front of Stair 2 (stairEdge..xRight, stair.front..balcony front)
  const frontLandD = galleryEnd - stair.front;
  const frontLandCZ = (galleryEnd + stair.front) / 2;
  addBox(groupFloor2, DIMS.stairWidth, DIMS.slabThick, frontLandD, stairEdge + DIMS.stairWidth / 2,
    DIMS.f1Top - DIMS.slabThick / 2, frontLandCZ, matArchConcrete).userData.surface = true;
  addBox(groupFloor2, DIMS.stairWidth, 0.04, frontLandD, stairEdge + DIMS.stairWidth / 2,
    DIMS.f1Top + 0.02, frontLandCZ, matTerrazzo).userData.surface = true;

  // Front glass balustrade runs cleanly from xLeft to stairEdge; the extended East louver grill encloses the stair side!
  addBox(groupFloor2, balWidth, DIMS.balustradeH, 0.04, balCenter, stair.upper + DIMS.balustradeH / 2, balFrontZ, matBalustradeGlass, false, false);
  addBox(groupFloor2, balWidth + 0.04, 0.045, 0.07, balCenter, stair.upper + DIMS.balustradeH + 0.02, balFrontZ, matBrushedSteel, false, false);
  // Flush west return balustrade closing the left end of the front balcony (no side wraparound)
  addBox(groupFloor2, 0.04, DIMS.balustradeH, DIMS.balconyDepth - 0.08, xLeft + 0.04, stair.upper + DIMS.balustradeH / 2, zFront + DIMS.balconyDepth / 2 - 0.04, matBalustradeGlass, false, false);
  addBox(groupFloor2, 0.07, 0.045, DIMS.balconyDepth - 0.06, xLeft + 0.04, stair.upper + DIMS.balustradeH + 0.02, zFront + DIMS.balconyDepth / 2 - 0.04, matBrushedSteel, false, false);
  // Brushed steel spigots along balcony front
  const spigCount = 12;
  for (let s = 0; s <= spigCount; s++) {
    const sx = westEdge + 0.18 + (s * (balWidth - 0.36)) / spigCount;
    addBox(groupFloor2, 0.012, DIMS.balustradeH, 0.024, sx, stair.upper + DIMS.balustradeH / 2, balFrontZ + 0.017, matBrushedSteel, false, false);
    addBox(groupFloor2, 0.05, 0.18, 0.08, sx, DIMS.f1Top + 0.09, balFrontZ, matBrushedSteel, false, false);
  }

  // Rear structural wall (Level 2) with high transom clerestory windows
  const r2WinBot = DIMS.f1Top + 2.48;
  const r2WinTop = DIMS.f1Top + 3.08;
  const r2RearW = floorW - DIMS.wallT;
  const r2RearCX = xLeft + DIMS.wallT + r2RearW / 2;
  addBox(groupFloor2, r2RearW, r2WinBot - DIMS.f1Top, DIMS.wallT, r2RearCX, (r2WinBot + DIMS.f1Top) / 2, zRear + DIMS.wallT / 2, matStucco);
  addBox(groupFloor2, r2RearW, DIMS.roofBottom - r2WinTop, DIMS.wallT, r2RearCX, (DIMS.roofBottom + r2WinTop) / 2, zRear + DIMS.wallT / 2, matArchConcrete);
  for (let i = 0; i < 4; i++) {
    addWindowUnit(groupFloor2, bayW - 0.55, r2WinTop - r2WinBot, bayXs[i], (r2WinBot + r2WinTop) / 2, zRear + 0.1, matBlackSteel, matGlass, false, true);
    if (i < 3) {
      const px = bayXs[i] + bayW / 2;
      addBox(groupFloor2, 0.58, DIMS.f2Height, 0.14, px, DIMS.f1Top + DIMS.f2Height / 2, zRear - 0.04, matFlutedWood);
    }
  }
  // Rear service riser dark louver fins matching Image 7 (trimmed cleanly to Level 2 height)
  [bayXs[0] + bayW * 0.42, bayXs[2] + bayW * 0.42].forEach((rx) => {
    for (let f = 0; f < 5; f++) {
      addBox(groupFloor2, 0.025, DIMS.f2Height, 0.32, rx - 0.18 + f * 0.09, DIMS.f1Top + DIMS.f2Height / 2, zRear - 0.16, matBlackSteel);
    }
  });

  // Left (West) Wall (Level 2) — solid travertine (westWin2 removed, trimmed behind corner pilaster i=0)
  addBox(groupFloor2, DIMS.wallT, DIMS.f2Height + 0.16, westFrontLen - 0.37, xLeft + DIMS.wallT / 2, DIMS.f1Top + (DIMS.f2Height + 0.16) / 2, zFront - 0.37 - (westFrontLen - 0.37) / 2, matTravertine);
  addBox(groupFloor2, DIMS.wallT + 0.08, DIMS.f2Height + 0.16, westWoodLen, xLeft + DIMS.wallT / 2 - 0.02, DIMS.f1Top + (DIMS.f2Height + 0.16) / 2, zFront - westFrontLen - westWoodLen / 2, matFlutedWood);
  addBox(groupFloor2, DIMS.wallT, DIMS.f2Height + 0.16, westRearLen, xLeft + DIMS.wallT / 2, DIMS.f1Top + (DIMS.f2Height + 0.16) / 2, zRear + westRearLen / 2, matArchConcrete);

  // Right (East) Wall (Level 2) — Seamless world-UV board-formed concrete to stair.front + frosted window
  const eastWallFullD = stair.front - zRear;
  addSeamlessBox(groupFloor2, DIMS.wallT, 1.0, eastSolidLen, xRight - DIMS.wallT / 2, DIMS.f1Top + 0.5, zRear + eastSolidLen / 2, matBoardConcrete);
  addSeamlessBox(groupFloor2, DIMS.wallT, DIMS.f2Height - 2.65, eastSolidLen, xRight - DIMS.wallT / 2, DIMS.f1Top + (DIMS.f2Height + 2.65) / 2, zRear + eastSolidLen / 2, matBoardConcrete);
  addSeamlessBox(groupFloor2, DIMS.wallT, 1.65, 0.72, xRight - DIMS.wallT / 2, DIMS.f1Top + 1.82, zRear + 0.36, matBoardConcrete);
  addSeamlessBox(groupFloor2, DIMS.wallT, 1.65, 0.72, xRight - DIMS.wallT / 2, DIMS.f1Top + 1.82, zRear + eastSolidLen - 0.36, matBoardConcrete);
  const eastExtLen = eastWallFullD - eastSolidLen;
  addSeamlessBox(groupFloor2, DIMS.wallT, DIMS.f2Height, eastExtLen, xRight - DIMS.wallT / 2, DIMS.f1Top + DIMS.f2Height / 2, zRear + eastSolidLen + eastExtLen / 2, matBoardConcrete);
  const eastWin2 = addWindowUnit(groupFloor2, eastSolidLen - 1.44, 1.65, xRight - 0.08, DIMS.f1Top + 1.82, zRear + eastSolidLen / 2, matBlackSteel, matGlass, false, true);
  eastWin2.rotation.y = Math.PI / 2;
  addBox(groupFloor2, rearStairW, DIMS.f2Height, DIMS.wallT, rearStairCX, DIMS.f1Top + DIMS.f2Height / 2, zRear + DIMS.wallT / 2, matBoardConcrete);
  // Seamless durable stone-panel interior cladding across ENTIRE East stairwell wall (around eastWin2) & rear landing (Level 2)
  const addClad2 = (w, h, d, cx, cy, cz) => {
    const m = addSeamlessBox(groupFloor2, w, h, d, cx, cy, cz, matStairClad, 1.05);
    m.castShadow = false;
    m.userData.decorative = true;
    return m;
  };
  const cxClad2 = xRight - DIMS.wallT - 0.016;
  const solidStart2 = zRear + DIMS.wallT;
  const solidInner2 = eastSolidLen - DIMS.wallT;
  // Below & above eastWin2
  addClad2(0.028, 1.0, solidInner2, cxClad2, DIMS.f1Top + 0.5, solidStart2 + solidInner2 / 2);
  addClad2(0.028, DIMS.f2Height - 2.65, solidInner2, cxClad2, DIMS.f1Top + (DIMS.f2Height + 2.65) / 2, solidStart2 + solidInner2 / 2);
  // Rear & front piers beside eastWin2
  const rearPierLen2 = 0.72 - DIMS.wallT;
  addClad2(0.028, 1.65, rearPierLen2, cxClad2, DIMS.f1Top + 1.82, solidStart2 + rearPierLen2 / 2);
  addClad2(0.028, 1.65, 0.72, cxClad2, DIMS.f1Top + 1.82, zRear + eastSolidLen - 0.36);
  // Forward full-height section
  addClad2(0.028, DIMS.f2Height, eastExtLen, cxClad2, DIMS.f1Top + DIMS.f2Height / 2, zRear + eastSolidLen + eastExtLen / 2);
  // Rear landing wall cladding + protective dark steel skirting baseboard
  addClad2(rearStairW - 0.02, DIMS.f2Height, 0.028, rearStairCX, DIMS.f1Top + DIMS.f2Height / 2, zRear + DIMS.wallT + 0.016);
  addBox(groupFloor2, rearStairW - 0.02, 0.14, 0.036, rearStairCX, DIMS.f1Top + 0.07, zRear + DIMS.wallT + 0.02, matBlackSteel, false, true).userData.decorative = true;

  // Front Travertine Pilasters & Glazing (Level 2)
  for (let i = 0; i <= 4; i++) {
    const px = i === 0 ? xLeft + 0.26 : xLeft + DIMS.wallT + i * bayW;
    addBox(groupFloor2, 0.52, DIMS.f2Height + 0.152, i === 0 ? 0.37 : 0.42, px, DIMS.f1Top + (DIMS.f2Height + 0.152) / 2, i === 0 ? zFront - 0.185 : zFront - 0.16, matTravertine);
    if (i < 4) {
      addBox(groupFloor2, bayW - 0.48, 0.32, 0.24, bayXs[i], DIMS.roofBottom - 0.156, zFront - 0.14, matTravertine);
      addWindowUnit(groupFloor2, bayW - 0.48, 3.0, bayXs[i], DIMS.f1Top + 1.54, zFront - 0.14, matBlackSteel, matGlass, true, false, autoDoors);
    }
  }

  // Interior dividing walls (Level 2: Shop 5, Shop 6, Hall/Office 24' spanning Bays 3&4 with glass partition!)
  const wall2Positions = [1, 2, 4];
  wall2Positions.forEach((i) => {
    const wx = xLeft + DIMS.wallT + i * bayW;
    addBox(groupFloor2, 0.16, DIMS.f2Height, D - 0.4, wx, DIMS.f1Top + DIMS.f2Height / 2, 0, matPlaster);
  });
  // Transparent glass office partition between Conference Room (Bay 3) & Studio Lounge (Bay 4)
  const glassPartX = xLeft + DIMS.wallT + 3 * bayW;
  const officeGlass = addWindowUnit(groupFloor2, D - 0.6, DIMS.f2Height - 0.08, glassPartX, DIMS.f1Top + DIMS.f2Height / 2, 0, matBlackSteel, matGlass, true, false, autoDoors);
  officeGlass.rotation.y = Math.PI / 2;

  // Track lights (Level 2)
  bayXs.forEach((bx) => {
    addTrackLightBar(groupFloor3, bx, DIMS.f2Top - DIMS.slabThick - 0.14, 0.9, bayW * 0.68, 0, matBlackSteel, matWarmLED);
  });

  // ---- SECOND FLOOR INTERIOR FURNISHINGS (Sheet A-101 & Image 3) ----
  const y2 = DIMS.f1Top + 0.04;

  // SHOP 5 (Bay 1): Flagship Apparel Showroom
  {
    const bx = bayXs[0];
    addClothesRack(groupFloor2, bx - bayW / 2 + 0.36, y2, 0.2, Math.PI / 2, 2.2, matBrass, clothesColors);
    addClothesRack(groupFloor2, bx + bayW / 2 - 0.36, y2, -0.3, -Math.PI / 2, 1.9, matBrass, clothesColors.slice(3));
    addBox(groupFloor2, 1.1, 0.85, 0.52, bx + 0.35, y2 + 0.425, zRear + 0.88, matTravertine); // checkout desk
    addBox(groupFloor2, 0.92, 0.52, 0.62, bx - 0.1, y2 + 0.26, 0.75, matOak);
    // Cash register, folded knitwear and accessory shelving.
    addBox(groupFloor2, 0.31, 0.22, 0.035, bx + 0.28, y2 + 1.01, -2.16, matBlackSteel).rotation.x = -0.15;
    addBox(groupFloor2, 0.08, 0.12, 0.08, bx + 0.28, y2 + 0.91, -2.16, matBlackSteel);
    for (let i = 0; i < 3; i++) {
      for (const side of [-1, 1]) {
        addBox(groupFloor2, 0.31, 0.038, 0.24, bx - 0.1 + side * 0.21, y2 + 0.54 + i * 0.04, 0.75,
          [matWalnutSmooth, matPotLight, matPotDark][i]).rotation.y = 0.03 * i;
      }
    }
    addBox(groupFloor2, 0.52, 0.04, 2.8, bx - 1.54, y2 + 1.95, 0.15, matOak);
    for (const z of [-0.83, -0.25, 0.36, 0.97]) {
      addBox(groupFloor2, 0.14, 0.23, 0.31, bx - 1.42, y2 + 2.085, z, z < 0 ? matWalnutSmooth : matPotLight);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.01, 6, 18), matBrass);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(bx - 1.42, y2 + 2.2, z);
      groupFloor2.add(strap);
    }
    // Window dress forms on metal stands.
    [-1.08, 1.08].forEach((mx) => {
      const x = bx + mx, z = zFront - 0.95;
      const coat = mx > 0 ? matPotLight : matWalnutSmooth;
      addCyl(groupFloor2, 0.19, 0.19, 0.035, 20, x, y2 + 0.02, z, matBrass);
      addCyl(groupFloor2, 0.018, 0.018, 0.88, 8, x, y2 + 0.46, z, matBrushedSteel);
      addCyl(groupFloor2, 0.14, 0.23, 0.54, 20, x, y2 + 0.77, z, coat).scale.z = 0.62;
      addCyl(groupFloor2, 0.206, 0.14, 0.38, 20, x, y2 + 1.23, z, coat).scale.z = 0.56;
      addCyl(groupFloor2, 0.052, 0.058, 0.16, 14, x, y2 + 1.47, z, matMarbleWhite);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.103, 16, 12), matMarbleWhite);
      head.scale.set(0.87, 1.2, 1);
      head.position.set(x, y2 + 1.63, z);
      groupFloor2.add(head);
      for (const side of [-1, 1]) {
        addCyl(groupFloor2, 0.06, 0.042, 0.53, 10, x + side * 0.207, y2 + 1.155, z, coat).rotation.z = side * 0.115;
      }
    });
    addPottedPlant(groupFloor2, bx - bayW / 2 + 0.5, y2, zRear + 0.65, 0.95, matPotLight);
  }

  // SHOP 6 (Bay 2): Hair & Beauty Salon
  {
    const bx = bayXs[1];
    // Curved reception counter near front
    addBox(groupFloor2, 0.84, 0.95, 0.48, bx + 1.1, y2 + 0.475, 1.72, matMarbleWhite);
    addCyl(groupFloor2, 0.24, 0.24, 0.95, 24, bx + 0.68, y2 + 0.475, 1.72, matMarbleWhite);
    addBox(groupFloor2, 0.25, 0.18, 0.03, bx + 0.92, y2 + 1.05, 1.72, matBlackSteel).rotation.x = 0.28;
    addBox(groupFloor2, 0.19, 0.04, 0.135, bx + 0.92, y2 + 0.97, 1.72, matBlackSteel);
    // 3 styling stations along left wall with arched backlit mirrors & beige salon chairs
    [-1.1, 0.25, 1.6].forEach((sz) => {
      addBox(groupFloor2, 0.34, 0.14, 0.78, bx - bayW / 2 + 0.24, y2 + 0.85, sz, matOak);
      arch(groupFloor2, bx - bayW / 2 + 0.1, y2 + 0.91, sz, Math.PI / 2, 0.37);
      products(groupFloor2, bx - bayW / 2 + 0.32, y2 + 0.92, sz - 0.195, 3, true);
      // Salon chair
      const seatX = bx - bayW / 2 + 0.85;
      addCyl(groupFloor2, 0.21, 0.24, 0.04, 24, seatX, y2 + 0.02, sz, matBrushedSteel);
      addCyl(groupFloor2, 0.038, 0.054, 0.44, 12, seatX, y2 + 0.24, sz, matBrushedSteel);
      for (const side of [-1, 1]) {
        addBox(groupFloor2, 0.36, 0.05, 0.06, seatX, y2 + 0.71, sz + side * 0.21, matOak);
        addBox(groupFloor2, 0.026, 0.2, 0.025, seatX - 0.14, y2 + 0.61, sz + side * 0.21, matBrass);
      }
      addBox(groupFloor2, 0.44, 0.1, 0.44, bx - bayW / 2 + 0.85, y2 + 0.5, sz, new THREE.MeshStandardMaterial({ color: '#d5c7b4', roughness: 0.75 }));
      addBox(groupFloor2, 0.08, 0.42, 0.42, bx - bayW / 2 + 1.06, y2 + 0.72, sz, new THREE.MeshStandardMaterial({ color: '#d5c7b4', roughness: 0.75 }));
    });
    for (const y of [y2 + 0.9, y2 + 1.38, y2 + 1.86]) {
      addBox(groupFloor2, 2.96, 0.04, 0.40, bx, y, -2.65, matOak);
      for (const x of [-1, 0, 1]) products(groupFloor2, bx + x, y + 0.02, -2.56, 6);
    }
    // Rear product credenza
    addBox(groupFloor2, bayW - 0.65, 0.88, 0.46, bx, y2 + 0.44, zRear + 0.52, matStucco);
  }

  // HALL / OFFICE — Left Half (Bay 3): Executive Conference / Boardroom
  {
    const bx = bayXs[2];
    // Fluted walnut feature wall stopped below the rear transom window sill so the window stays open
    addBox(groupFloor2, bayW - 0.28, 2.44, 0.12, bx, y2 + 1.22, zRear + 0.32, matFlutedWood);
    // Framed abstract artwork on left wall
    const artMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.95),
      new THREE.MeshBasicMaterial({ map: textures.artwork })
    );
    artMesh.position.set(bx - bayW / 2 + 0.12, y2 + 1.72, 0.0);
    artMesh.rotation.y = Math.PI / 2;
    groupFloor2.add(artMesh);
    // Dark picture frame and shallow joinery at the meeting room window.
    for (const side of [-1, 1]) {
      addBox(groupFloor2, 0.046, 0.03, 1.6, bx - bayW / 2 + 0.12, y2 + 1.72 + side * 0.48, 0, matBlackSteel);
      addBox(groupFloor2, 0.046, 0.97, 0.03, bx - bayW / 2 + 0.12, y2 + 1.72, side * 0.785, matBlackSteel);
    }
    // Long oak conference table (proportioned to leave walkable side aisles)
    addBox(groupFloor2, 1.18, 0.08, 3.15, bx, y2 + 0.76, 0.15, matOak);
    addBox(groupFloor2, 0.14, 0.72, 0.65, bx, y2 + 0.36, -0.95, matBlackSteel);
    addBox(groupFloor2, 0.14, 0.72, 0.65, bx, y2 + 0.36, 1.25, matBlackSteel);
    // Linear suspended pendant light
    addBox(groupFloor2, 0.07, 0.06, 2.35, bx, DIMS.roofBottom - 1.05, 0.15, matBlackSteel, false, false);
    addBox(groupFloor2, 0.05, 0.025, 2.3, bx, DIMS.roofBottom - 1.09, 0.15, matWarmLED, false, false);
    for (const z of [-0.85, 1.15]) addCyl(groupFloor2, 0.006, 0.006, 1, 6, bx, DIMS.roofBottom - 0.52, z, matBlackSteel);
    for (const z of [-0.94, -0.24, 0.46, 1.16]) {
      for (const side of [-1, 1]) {
        addBox(groupFloor2, 0.24, 0.012, 0.18, bx + side * 0.39, y2 + 0.808, z, matPotLight);
        addBox(groupFloor2, 0.14, 0.008, 0.012, bx + side * 0.39, y2 + 0.818, z + 0.06, matBlackSteel);
      }
    }
    // 8 executive chairs
    [-0.95, -0.25, 0.45, 1.15].forEach((cz) => {
      [-0.78, 0.78].forEach((cx) => {
        const chMat = new THREE.MeshStandardMaterial({ color: '#9c8d7d', roughness: 0.8 });
        addBox(groupFloor2, 0.42, 0.08, 0.42, bx + cx, y2 + 0.46, cz, chMat);
        addBox(groupFloor2, 0.07, 0.46, 0.4, bx + cx + (cx > 0 ? 0.18 : -0.18), y2 + 0.72, cz, chMat);
        addCyl(groupFloor2, 0.03, 0.18, 0.42, 8, bx + cx, y2 + 0.21, cz, matBlackSteel);
      });
    });
    addPottedPlant(groupFloor2, bx - bayW / 2 + 0.52, y2, zRear + 0.75, 1.0, matPotDark);
  }

  // HALL / OFFICE — Right Half (Bay 4): Creative Studio, Lounge & Pantry
  {
    const bx = bayXs[3];
    // Rear kitchenette / pantry
    addBox(groupFloor2, 0.72, 2.35, 0.58, bx - bayW / 2 + 0.6, y2 + 1.175, zRear + 0.58, matWalnutSmooth);
    addBox(groupFloor2, 1.3, 0.88, 0.58, bx - 0.03, y2 + 0.44, zRear + 0.58, matStucco);
    addBox(groupFloor2, 1.3, 0.72, 0.36, bx - 0.03, y2 + 2.02, zRear + 0.46, matStucco);
    for (let i = 0; i <= 3; i++) {
      addBox(groupFloor2, 0.012, 0.7, 0.02, bx - 0.67 + i * 0.43, y2 + 2.02, -2.4, matOak);
    }
    addBox(groupFloor2, 1.31, 0.045, 0.6, bx - 0.03, y2 + 0.9, -2.46, matMarbleWhite);
    addBox(groupFloor2, 0.45, 0.014, 0.34, bx - 0.19, y2 + 0.93, -2.46, matBrushedSteel);
    addCyl(groupFloor2, 0.014, 0.014, 0.26, 10, bx - 0.19, y2 + 1.06, -2.68, matBrushedSteel);
    addBox(groupFloor2, 0.03, 0.025, 0.16, bx - 0.19, y2 + 1.18, -2.61, matBrushedSteel);
    // Dual work desk with monitors
    addBox(groupFloor2, 1.54, 0.06, 0.68, bx + 0.14, y2 + 0.74, -0.52, matOak);
    addBox(groupFloor2, 0.06, 0.72, 0.74, bx - 0.58, y2 + 0.36, -0.52, matWalnutSmooth);
    addBox(groupFloor2, 0.06, 0.72, 0.74, bx + 0.87, y2 + 0.36, -0.52, matWalnutSmooth);
    [-0.22, 0.55].forEach((mx) => {
      addBox(groupFloor2, 0.44, 0.085, 0.44, bx + mx, y2 + 0.46, -1.19, matPotLight);
      addBox(groupFloor2, 0.42, 0.46, 0.075, bx + mx, y2 + 0.72, -1.4, matPotLight);
      addCyl(groupFloor2, 0.038, 0.045, 0.41, 12, bx + mx, y2 + 0.22, -1.19, matBrushedSteel);
      for (let a = 0; a < 3; a++) {
        addBox(groupFloor2, 0.46, 0.044, 0.052, bx + mx, y2 + 0.048, -1.19, matBlackSteel).rotation.y = a * Math.PI / 3;
      }
      addBox(groupFloor2, 0.04, 0.17, 0.04, bx + mx, y2 + 0.85, -0.62, matBlackSteel);
      addBox(groupFloor2, 0.36, 0.02, 0.13, bx + mx, y2 + 0.78, -0.34, matPotDark);
      addBox(groupFloor2, 0.48, 0.3, 0.03, bx + mx, y2 + 1.02, -0.62, matBlackSteel);
      addBox(groupFloor2, 0.45, 0.26, 0.01, bx + mx, y2 + 1.02, -0.6, new THREE.MeshBasicMaterial({ color: '#dbe8f5' }));
    });
    // First-Floor Washroom / W.C. (matching 03-first-floor-cutaway.jpg)
    // Placed neatly in the rear-east corner next to the pantry without blocking the stair landing
    const wc2Left = 5.02;
    const wc2Right = stairX0 - 0.08; // ~6.08
    const wc2W = wc2Right - wc2Left; // ~1.06 m
    const wc2CX = (wc2Left + wc2Right) / 2;
    const wc2FrontZ = -1.62;
    const wc2RearZ = zRear + 0.24; // ~-2.81
    const wc2D = wc2FrontZ - wc2RearZ; // ~1.19 m
    const wc2CZ = (wc2FrontZ + wc2RearZ) / 2;
    const wc2H = DIMS.f2Height - 0.22;

    // Stone-tiled floor & grey concrete/tile rear and side walls
    addBox(groupFloor2, wc2W, 0.025, wc2D, wc2CX, y2 + 0.012, wc2CZ, matWcTile, false, true);
    addBox(groupFloor2, wc2W, wc2H, 0.04, wc2CX, y2 + wc2H / 2, wc2RearZ + 0.02, matWcTile, false, true);
    addBox(groupFloor2, 0.04, wc2H, wc2D, wc2Right - 0.02, y2 + wc2H / 2, wc2CZ, matWcTile, false, true);
    // Partition walls (left side solid separating from pantry; front with sliding walnut door)
    addBox(groupFloor2, 0.1, wc2H, wc2D + 0.08, wc2Left, y2 + wc2H / 2, wc2CZ, matPlaster);
    // Door header above sliding door opening
    addBox(groupFloor2, wc2W + 0.06, wc2H - 2.18, 0.1, wc2CX, y2 + 2.18 + (wc2H - 2.18) / 2, wc2FrontZ, matPlaster);
    // Sliding walnut washroom door opening smoothly when approached
    const wc2Track = new THREE.Group();
    wc2Track.position.set(wc2CX, y2 + 1.08, wc2FrontZ + 0.08);
    const wc2Panel = new THREE.Group();
    wc2Panel.userData = { startX: 0, direction: -1 };
    addBox(wc2Panel, wc2W - 0.06, 2.14, 0.048, 0, 0, 0, matWalnutSmooth);
    addBox(wc2Panel, 0.026, 0.24, 0.032, wc2W / 2 - 0.14, 0, 0.04, matBrushedSteel);
    wc2Track.add(wc2Panel);
    groupFloor2.add(wc2Track);
    autoDoors.push({
      group: wc2Track,
      leaves: [wc2Panel],
      width: wc2W - 0.12,
      travel: wc2W - 0.08,
      floorOffset: 1.08,
      hold: 0,
      openAmount: 0,
    });
    // Ceramic toilet (tank, lid, flush plate, bowl & seat)
    addBox(groupFloor2, 0.38, 0.68, 0.18, wc2CX + 0.16, y2 + 0.36, wc2RearZ + 0.14, matMarbleWhite);
    addBox(groupFloor2, 0.41, 0.04, 0.21, wc2CX + 0.16, y2 + 0.72, wc2RearZ + 0.14, matMarbleWhite);
    addBox(groupFloor2, 0.12, 0.06, 0.02, wc2CX + 0.16, y2 + 0.6, wc2RearZ + 0.24, matBrushedSteel, false, false);
    const bowl2 = addCyl(groupFloor2, 0.19, 0.15, 0.38, 22, wc2CX + 0.16, y2 + 0.2, wc2RearZ + 0.46, matMarbleWhite);
    bowl2.scale.z = 1.32;
    const seat2 = addCyl(groupFloor2, 0.195, 0.195, 0.032, 22, wc2CX + 0.16, y2 + 0.4, wc2RearZ + 0.46, matMarbleWhite);
    seat2.scale.z = 1.28;
    // Wall-mounted vanity sink, chrome faucet & backlit mirror on left wall
    addBox(groupFloor2, 0.32, 0.12, 0.44, wc2Left + 0.22, y2 + 0.84, wc2CZ + 0.08, matMarbleWhite);
    addBox(groupFloor2, 0.3, 0.36, 0.42, wc2Left + 0.21, y2 + 0.6, wc2CZ + 0.08, matWalnutSmooth);
    addCyl(groupFloor2, 0.018, 0.018, 0.16, 10, wc2Left + 0.12, y2 + 0.98, wc2CZ + 0.08, matBrushedSteel);
    addBox(groupFloor2, 0.11, 0.02, 0.024, wc2Left + 0.17, y2 + 1.06, wc2CZ + 0.08, matBrushedSteel);
    addBox(groupFloor2, 0.025, 0.68, 0.46, wc2Left + 0.075, y2 + 1.48, wc2CZ + 0.08, matWarmLED, false, false);
    addBox(groupFloor2, 0.03, 0.62, 0.4, wc2Left + 0.085, y2 + 1.48, wc2CZ + 0.08, mirror, false, false);
    // Warm flush ceiling downlight & wall-mounted toilet paper holder
    addCyl(groupFloor2, 0.075, 0.075, 0.025, 14, wc2CX, DIMS.roofBottom - 0.012, wc2CZ, matWarmLED, false, false);
    addBox(groupFloor2, 0.14, 0.03, 0.03, wc2Right - 0.09, y2 + 0.62, wc2RearZ + 0.46, matBrushedSteel, false, false);
    addCyl(groupFloor2, 0.05, 0.05, 0.1, 10, wc2Right - 0.14, y2 + 0.62, wc2RearZ + 0.46, matMarbleWhite, false, false).rotation.x = Math.PI / 2;

    // Lounge area (two cream sofas + coffee table + area rug)
    addBox(groupFloor2, 2.25, 0.02, 1.95, bx + 0.05, y2 + 0.01, 1.35, new THREE.MeshStandardMaterial({ color: '#d0c7b8', roughness: 0.96 }), false, true);
    const sofaMat = new THREE.MeshStandardMaterial({ color: '#e6dfd3', roughness: 0.88 });
    for (const side of [-1, 1]) {
      const cx = bx + side * 1.06;
      addBox(groupFloor2, 0.64, 0.32, 1.55, cx, y2 + 0.21, 1.37, sofaMat);
      addBox(groupFloor2, 0.15, 0.46, 1.55, cx + side * 0.26, y2 + 0.6, 1.37, sofaMat);
      for (const z of [1.01, 1.73]) {
        addBox(groupFloor2, 0.49, 0.115, 0.7, cx - side * 0.07, y2 + 0.42, z, sofaMat);
        addBox(groupFloor2, 0.14, 0.43, 0.7, cx + side * 0.13, y2 + 0.65, z, matPotLight).rotation.z = -side * 0.16;
      }
    }
    addCyl(groupFloor2, 0.235, 0.18, 0.34, 28, bx - 0.47, y2 + 0.17, 1.22, matOak);
  }

  // =========================================================================
  // 3. EXTERIOR STAIRCASE CORE + VERTICAL LOUVER SCREEN (Images 1, 5, 7)
  // =========================================================================
  // Open approach, screened side and timber stair lining. Split at slab
  // height so the upper screen disappears with the first-floor cutaway.
  for (const [layer, bottom, top] of [[groupGround, 0, DIMS.f1Top], [groupFloor2, DIMS.f1Top, DIMS.roofBottom]]) {
    const h = top - bottom, cy = bottom + h / 2;
    if (layer === groupGround) {
      // Open public washroom corridor beside the staircase (matches 02-ground-floor-cutaway.jpg)
      // Thin fluted wood divider between corridor & exterior staircase
      addBox(layer, 0.08, h - 0.24, 4.52, stairEdge - 0.04, (h - 0.24) / 2, 0.79, matFlutedWood);
      // Solid black header panel running flush from Level 2 slab underside (h - 0.24) down to h - 0.91, trimmed to fluted wood West face
      addBox(layer, DIMS.galleryWidth - 0.08, 0.67, 0.14, stairX0 + (DIMS.galleryWidth - 0.08) / 2, h - 0.575, zFront - 0.06, matBlackSteel);
      addBox(layer, DIMS.galleryWidth - 0.16, 0.024, 0.055, stairX0 + DIMS.galleryWidth / 2, h - 0.91, zFront - 0.06, matWarmLED, false, false);
      // Recessed corridor ceiling downlights tucked cleanly inside the hallway (not under the front beam)
      for (const cz of [0.85, -0.45]) {
        addCyl(layer, 0.065, 0.065, 0.02, 12, stairX0 + DIMS.galleryWidth / 2, h - 0.25, cz, matWarmLED, false, false);
      }
      // Illuminated universal washroom pictogram logo (male | female) facing the street
      const wcSignCanvas = document.createElement('canvas');
      wcSignCanvas.width = 256;
      wcSignCanvas.height = 128;
      const wctx = wcSignCanvas.getContext('2d');
      wctx.fillStyle = '#181b21';
      wctx.fillRect(0, 0, 256, 128);
      wctx.fillStyle = '#ffe5b8';
      wctx.shadowColor = 'rgba(255, 224, 168, 0.55)';
      wctx.shadowBlur = 6;

      // Center vertical divider bar
      wctx.fillRect(126, 24, 4, 80);

      // Male pictogram (left)
      const mx = 74;
      wctx.beginPath();
      wctx.arc(mx, 31, 10, 0, Math.PI * 2);
      wctx.fill();
      wctx.beginPath();
      wctx.roundRect(mx - 14, 45, 28, 32, 6);
      wctx.fill();
      wctx.beginPath();
      wctx.roundRect(mx - 11, 74, 9, 32, 4);
      wctx.roundRect(mx + 2, 74, 9, 32, 4);
      wctx.fill();

      // Female pictogram (right)
      const fx = 182;
      wctx.beginPath();
      wctx.arc(fx, 31, 10, 0, Math.PI * 2);
      wctx.fill();
      wctx.beginPath();
      wctx.moveTo(fx - 10, 45);
      wctx.lineTo(fx + 10, 45);
      wctx.lineTo(fx + 21, 80);
      wctx.lineTo(fx - 21, 80);
      wctx.closePath();
      wctx.fill();
      wctx.beginPath();
      wctx.roundRect(fx - 10, 78, 8, 28, 4);
      wctx.roundRect(fx + 2, 78, 8, 28, 4);
      wctx.fill();

      const wcSignTex = new THREE.CanvasTexture(wcSignCanvas);
      wcSignTex.colorSpace = THREE.SRGBColorSpace;
      const wcSignMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.23),
        new THREE.MeshBasicMaterial({ map: wcSignTex })
      );
      wcSignMesh.position.set(stairX0 + DIMS.galleryWidth / 2, h - 0.64, zFront + 0.025);
      layer.add(wcSignMesh);
    } else {
      // First-floor fluted wood divider wall runs cleanly to stair.front (2.88) closing the side gap beside Stair 2!
      const divLen = stair.front - (zRear + 1.56);
      addBox(layer, 0.08, h - 0.02, divLen, stairEdge - 0.04, cy, zRear + 1.56 + divLen / 2, matFlutedWood);
    }
    const louverEndZ = zFront + DIMS.balconyDepth - 0.04;
    // East-side louver grill runs strictly across the front landing (stair.front..louverEndZ)
    const eastFinCount = 11;
    for (let i = 0; i <= eastFinCount; i++) {
      addBox(layer, 0.14, h, 0.06, xRight - 0.06, cy, stair.front + i * (louverEndZ - stair.front) / eastFinCount, matBlackSteel);
    }
    if (layer === groupFloor2) {
      // Extend fluted wood back wall full height on Level 2 to eliminate top sky gap behind front louvers
      addBox(layer, 0.04, h + 0.16, 5.54, stairX0 + 0.1, cy + 0.08, 0, matFlutedWood);
      // Leave the public gallery glazed and screen the stair flight only.
      const frontGrillW = xRight - stairEdge;
      const frontFinCount = 10;
      for (let i = 0; i <= frontFinCount; i++) {
        addBox(layer, 0.06, h, 0.14, stairEdge + (i * (frontGrillW - 0.06)) / frontFinCount, cy, louverEndZ, matBlackSteel);
      }
      addBox(layer, frontGrillW + 0.04, 0.08, 0.18, stairEdge + frontGrillW / 2, top - 0.04, louverEndZ, matBlackSteel);
      addBox(layer, 0.18, 0.08, louverEndZ - stair.front + 0.08, xRight - 0.06, top - 0.04, (louverEndZ + stair.front) / 2, matBlackSteel);
      addBox(layer, 0.24, h, 0.24, stairX0 + 0.1, cy, zFront - 0.12, matFlutedWood);
    }
  }
  const frontBeamZ = zFront + DIMS.balconyDepth - 0.04;
  addBox(groupFloor2, DIMS.stairWidth, 0.25, 0.16, stairEdge + DIMS.stairWidth / 2, DIMS.f1Top - 0.1, frontBeamZ, matBlackSteel);
  addBox(groupFloor2, 0.18, 0.25, frontBeamZ - stair.front + 0.08, xRight - 0.06, DIMS.f1Top - 0.1, (frontBeamZ + stair.front) / 2, matBlackSteel);

  const rise = stair.upper - 0.2;
  const run = stair.front - stair.back;
  const tread = run / stair.count;
  const sx = stair.flightX;
  const stairTreadW = DIMS.stairWidth - DIMS.wallT - 0.04;
  for (let i = 0; i < stair.count; i++) {
    const h = rise * (i + 1) / stair.count;
    const z = stair.front - (i + 0.5) * tread;
    addBox(groupStair, stairTreadW, h, tread, sx, 0.2 + h / 2, z, matArchConcrete).userData.surface = true;
    addBox(groupStair, stairTreadW + 0.01, 0.026, tread + 0.018, sx, 0.19 + h, z, matTravertine).userData.surface = true;
    if (i % 2 === 0) addBox(groupStair, 0.045, 0.05, 0.095, stairEdge + 0.025, 0.4 + h, z, matWarmLED).userData.decorative = true;
  }
  const rail = addCyl(groupStair, 0.025, 0.025, Math.hypot(run, rise), 12, stairEdge + 0.09, 1.2 + rise / 2, 0.72, matBrushedSteel);
  rail.rotation.x = -Math.atan2(run, rise);
  rail.userData.decorative = true;
  for (let i = 0; i < 6; i++) {
    addBox(groupStair, 0.114, 0.02, 0.03, stairEdge + 0.035, 1.2 + rise * (i + 0.5) / 6, stair.front - run * (i + 0.5) / 6, matBrushedSteel);
  }

  // =========================================================================
  // 4. ROOF SLAB, PARAPET, SIGNAGE, SOLAR ARRAYS & MEP YARD (Images 1, 4, 8)
  // =========================================================================
  // Deep cantilevered concrete roof slab (centered across widened xLeft..xRight)
  const buildCX = (xLeft + xRight) / 2;
  addBox(groupRoof, W + 0.32, 0.22, D + DIMS.balconyDepth + 0.08, buildCX, DIMS.roofBottom + 0.11, DIMS.balconyDepth / 2, matArchConcrete, true, true);
  // Recessed warm linear soffit LED strip across roof overhang (replaced with Pizza Hut red LED on Level 3!)
  const roofLedZ = zFront + DIMS.balconyDepth - 0.28;
  const roofLedRightX = xRight - 0.26;
  const roofLedLeftX = xLeft + 0.26;
  // Side overhang LED strips matched to the front warm white soffit LED strip
  const sideLedStartZ = zFront - 0.02;
  const sideLedLen = roofLedZ - sideLedStartZ;
  addBox(groupRoof, 0.045, 0.024, sideLedLen, roofLedLeftX + 0.022, DIMS.roofBottom - 0.015, sideLedStartZ + sideLedLen / 2, matWarmLED, false, false);
  addBox(groupRoof, 0.045, 0.024, sideLedLen, roofLedRightX - 0.022, DIMS.roofBottom - 0.015, sideLedStartZ + sideLedLen / 2, matWarmLED, false, false);
  addBox(groupRoof, W - 0.52, 0.032, 0.065, buildCX, DIMS.roofBottom - 0.018, roofLedZ, matWarmLED, false, false);

  // Dark charcoal parapet walls around roof perimeter
  const pH = DIMS.parapetHeight;
  const pY = DIMS.roofTop + pH / 2;
  const signFasciaW = W * 0.56;
  // Front parapet wings (fluted walnut + charcoal)
  const wingW = (W - signFasciaW) / 2;
  addBox(groupRoof, wingW, pH, 0.32, xLeft + wingW / 2, pY, zFront - 0.16, matCharcoal);
  addBox(groupRoof, wingW, pH, 0.32, xRight - wingW / 2, pY, zFront - 0.16, matCharcoal);
  // Fluted wood accent strips on upper front parapet wings (0.336 m depth eliminates Z-fighting with 0.32 m wing wall)
  addBox(groupRoof, 1.38, pH - 0.065, 0.336, buildCX - signFasciaW / 2 - 0.69, pY - 0.0325, zFront - 0.16, matFlutedWood);
  addBox(groupRoof, 1.38, pH - 0.065, 0.336, buildCX + signFasciaW / 2 + 0.69, pY - 0.0325, zFront - 0.16, matFlutedWood);

  // Raised center signage fascia box ("THE HIGH STREET") brought forward independently of the parapet wings
  // Start cleanly ON TOP of the concrete roof slab (DIMS.roofBottom + 0.22) to eliminate front-edge Z-fighting!
  const roofSlabTop = DIMS.roofBottom + 0.22;
  const signBoxH = pH + 0.34;
  const signTop = DIMS.roofTop + signBoxH;
  const signDrawH = signTop - roofSlabTop;
  const signFwd = DIMS.balconyDepth - 0.05;
  addBox(groupRoof, signFasciaW, signDrawH, 0.42, buildCX, roofSlabTop + signDrawH / 2, zFront - 0.12 + signFwd, matCharcoal, true, true);
  // Subtle metallic trim cap flush with sign fascia box
  addBox(groupRoof, signFasciaW, 0.06, 0.42, buildCX, signTop + 0.03, zFront - 0.12 + signFwd, matBlackSteel);

  for (let i = -8; i <= 8; i++) {
    const x = buildCX + i * 0.94;
    const raised = Math.abs(x - buildCX) < signFasciaW / 2;
    if (!raised && Math.abs(x - buildCX) < 6.35) continue;
    addBox(groupRoof, 0.012, raised ? signDrawH : pH, 0.012, x,
      raised ? roofSlabTop + signDrawH / 2 : DIMS.roofTop + pH / 2,
      zFront + (raised ? 0.096 + signFwd : 0), matBlackSteel);
  }
  for (const side of [-1, 1]) {
    addBox(groupRoof, 0.078, signDrawH + 0.06, 0.075, buildCX + side * (signFasciaW / 2 - 0.039), roofSlabTop + (signDrawH + 0.06) / 2, zFront + 0.058 + signFwd, matBlackSteel);
    addBox(groupRoof, wingW, 0.065, 0.34, buildCX + side * (W - wingW) / 2, pY + pH / 2 - 0.0325, zFront - 0.16, matBlackSteel);
    // Side return parapet walls closing the gap cleanly between the forward sign fascia board and front parapet wings
    const retStartZ = zFront - 0.32;
    const retEndZ = zFront - 0.12 + signFwd - 0.18;
    const retLen = retEndZ - retStartZ;
    if (retLen > 0.05) {
      addBox(groupRoof, 0.32, pH - 0.065, retLen, buildCX + side * (signFasciaW / 2 - 0.16), pY - 0.0325, retStartZ + retLen / 2, matCharcoal, true, true);
      // Matching black steel coping cap flush with the front wing coping cap (eliminates color diff & step!)
      addBox(groupRoof, 0.32, 0.065, retLen, buildCX + side * (signFasciaW / 2 - 0.16), pY + pH / 2 - 0.0325, retStartZ + retLen / 2, matBlackSteel);
    }
  }
  // Illuminated signage plane
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(signFasciaW * 0.76, signBoxH * 0.83),
    matSignEmit
  );
  signPlane.position.set(buildCX, DIMS.roofTop + signBoxH * 0.57, zFront + 0.115 + signFwd);
  groupRoof.add(signPlane);

  // Rear & side parapets (centered on buildCX — flush at both West-Rear and East-Rear corners!)
  addBox(groupRoof, W, pH, 0.28, buildCX, pY, zRear + 0.14, matCharcoal);
  addBox(groupRoof, 0.28, pH, D, xLeft + 0.14, pY, 0, matCharcoal);
  addBox(groupRoof, 0.28, pH, D, xRight - 0.14, pY, 0, matCharcoal);
  // West vertical fluted wood parapet band rising seamlessly from facade
  addBox(groupRoof, 0.34, pH + 0.04, westWoodLen, xLeft + 0.14, pY, zFront - westFrontLen - westWoodLen / 2, matFlutedWood);

  // Flat concrete roof deck membrane (centered on buildCX, extends cleanly to inner parapet faces)
  addBox(groupRoof, W - 0.28, 0.08, D - 0.28, buildCX, DIMS.roofTop + 0.04, 0, matArchConcrete, false, true);

  // Low service raceways connect the panel strings and screened plant.
  for (const z of [-1.75, -0.58, 0.58, 1.75]) {
    addBox(groupRoof, 0.88, 0.032, 0.052, 0.03, DIMS.roofTop + 0.112, z, matBrushedSteel);
  }
  addBox(groupRoof, 0.07, 0.06, 3.55, 0.46, DIMS.roofTop + 0.11, 0, matBrushedSteel);
  addBox(groupRoof, 1.4, 0.06, 0.07, 1.14, DIMS.roofTop + 0.11, -0.07, matBrushedSteel);
  // 4 Tilted Rows of Monocrystalline Solar PV Panels (Image 8)
  const arrayX = xLeft + 4.8;
  [-1.75, -0.58, 0.58, 1.75].forEach((rz) => {
    for (let p = 0; p < 5; p++) {
      const px = arrayX - 3.0 + p * 1.48;
      // Aluminum support rack legs (all 4 corners — 2 tall rear legs + 2 short front legs)
      for (const side of [-1, 1]) {
        addBox(groupRoof, 0.06, 0.32, 0.06, px + side * 0.45, DIMS.roofTop + 0.24, rz - 0.26, matBrushedSteel);
        addBox(groupRoof, 0.06, 0.14, 0.06, px + side * 0.45, DIMS.roofTop + 0.15, rz + 0.26, matBrushedSteel);
      }
      // Angled PV module
      const panel = addBox(groupRoof, 1.38, 0.045, 0.84, px, DIMS.roofTop + 0.32, rz, matSolar, true, true);
      panel.rotation.x = 0.28;
      for (const side of [-1, 1]) {
        addBox(groupRoof, 0.024, 0.06, 0.86, px + side * 0.69, DIMS.roofTop + 0.32, rz, matBrushedSteel).rotation.x = 0.28;
        addBox(groupRoof, 1.4, 0.06, 0.023, px, DIMS.roofTop + 0.32 - side * 0.116, rz + side * 0.404, matBrushedSteel).rotation.x = 0.28;
      }
    }
  });

  // Screened Rooftop HVAC / Mechanical Yard (Image 8)
  const mepX = 3.15;
  const mepZ = -0.35;
  const mepW = 3.9;
  const mepD = 3.6;
  const mepH = 1.52;
  // Louver screen around mechanical yard
  const drawFence = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    for (const y of [0.14, mepH - 0.06]) {
      addBox(groupRoof, Math.abs(x2 - x1) + 0.055, 0.055, Math.abs(z2 - z1) + 0.055,
        (x1 + x2) / 2, DIMS.roofTop + y, (z1 + z2) / 2, matBlackSteel);
    }
    const n = Math.max(4, Math.floor(len / 0.105));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      addBox(groupRoof, 0.04, mepH, 0.04, x1 + (x2 - x1) * t, DIMS.roofTop + mepH / 2, z1 + (z2 - z1) * t, matBlackSteel);
    }
  };
  drawFence(mepX - mepW / 2, mepZ - mepD / 2, mepX + mepW / 2, mepZ - mepD / 2);
  drawFence(mepX - mepW / 2, mepZ + mepD / 2, mepX + mepW / 2, mepZ + mepD / 2);
  drawFence(mepX - mepW / 2, mepZ - mepD / 2, mepX - mepW / 2, mepZ + mepD / 2);
  drawFence(mepX + mepW / 2, mepZ - mepD / 2, mepX + mepW / 2, mepZ + mepD / 2);

  // 4 rooftop condenser units with spinning top fans
  [
    [-0.95, -0.78], [0.22, -0.78],
    [-0.95, 0.65], [0.22, 0.65],
  ].forEach(([ox, oz]) => {
    addBox(groupRoof, 0.92, 0.92, 0.92, mepX + ox, DIMS.roofTop + 0.54, mepZ + oz, new THREE.MeshStandardMaterial({ color: '#9ea3a8', roughness: 0.55, metalness: 0.35 }));
    const fan = addCyl(groupRoof, 0.34, 0.34, 0.05, 32, mepX + ox, DIMS.roofTop + 1.02, mepZ + oz, matBlackSteel);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const blade = addBox(fan, 0.22, 0.012, 0.085, 0.18 * Math.cos(angle), 0.026, 0.18 * Math.sin(angle), matBrushedSteel, false);
      blade.rotation.y = -angle;
    }
    for (let i = 1; i <= 5; i++) {
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.062 * i, 0.007, 5, 28), matPotLight);
      guard.rotation.x = Math.PI / 2;
      guard.position.set(mepX + ox, DIMS.roofTop + 1.07, mepZ + oz);
      groupRoof.add(guard);
    }
    for (let i = 0; i < 9; i++) {
      addBox(groupRoof, 0.76, 0.035, 0.935, mepX + ox, DIMS.roofTop + 0.26 + 0.07 * i, mepZ + oz, matPotDark);
    }
    fan.userData.animated = true;
    rotatingFans.push({ mesh: fan, axis: 'y' });
  });
  // Vertical AHU cabinet & stainless water tanks
  addBox(groupRoof, 0.65, 1.55, 0.65, mepX + 1.25, DIMS.roofTop + 0.85, mepZ - 0.85, new THREE.MeshStandardMaterial({ color: '#c4c7ca', roughness: 0.45, metalness: 0.4 }));
  addCyl(groupRoof, 0.34, 0.34, 1.25, 16, mepX + 1.25, DIMS.roofTop + 0.72, mepZ + 0.55, matBrushedSteel);
  addCyl(groupRoof, 0.24, 0.24, 0.92, 16, mepX + 1.48, DIMS.roofTop + 0.55, mepZ + 1.18, matBrushedSteel);

  // Far-right black louvered Stair Bulkhead / Penthouse (Image 8)
  const bhH = 1.42;
  addBox(groupRoof, 1.73, bhH, 2.25, stairCenterX - 0.24, DIMS.roofTop + bhH / 2, zFront - 2.85, matBlackSteel, true, true);
  addBox(groupRoof, 1.73, 0.14, 2.25, stairCenterX - 0.24, DIMS.roofTop + bhH + 0.07, zFront - 2.85, matArchConcrete);

  for (let i = 0; i < 17; i++) {
    addBox(groupRoof, 0.035, bhH, 0.085, stairCenterX - 1.08 + 0.104 * i, DIMS.roofTop + bhH / 2, zFront - 1.72, matCharcoal);
  }

  // Roof access enclosure and recessed metal door facing the PV arrays.
  addBox(groupRoof, 0.036, 1.29, 0.76, stairCenterX - 1.12, DIMS.roofTop + 0.73, 0.18, matCharcoal);
  addBox(groupRoof, 0.04, 0.13, 0.024, stairCenterX - 1.15, DIMS.roofTop + 0.68, 0.45, matBrushedSteel);
  for (const z of [-0.84, 1.24]) {
    addBox(groupRoof, 1.76, 0.076, 0.065, stairCenterX - 0.24, DIMS.roofTop + bhH + 0.16, z, matBlackSteel);
  }
  // Interior warm point lights so dusk/night glows beautifully across the plaza
  const glowLights = [];
  bayXs.forEach((bx) => {
    const p1 = new THREE.PointLight('#ffb66c', 7.2, 4.9, 1.85);
    p1.position.set(bx, 2.56, 0.02);
    groupGround.add(p1);
    glowLights.push(p1);

    const p2 = new THREE.PointLight('#ffbe79', 6.8, 4.9, 1.85);
    p2.position.set(bx, DIMS.f1Top + 2.52, 0.05);
    groupFloor2.add(p2);
    glowLights.push(p2);
  });

  // Staircase glow light
  const stairLight = new THREE.PointLight('#ffcb82', 4.8, 4.4, 1.8);
  stairLight.position.set(stair.flightX, 3.0, zFront - 0.2);
  root.add(stairLight);
  glowLights.push(stairLight);

  // ---- Realistic Ambient Humans Inside & On Balcony ----
  const shopper1 = createHuman({
    skinColor: '#e4b898', hairColor: '#2d1e17', hairStyle: 'bob',
    jacketColor: '#7a6352', shirtColor: '#f3efe8', pantsColor: '#2a2c30', shoeColor: '#c9c2b8',
    heightScale: 0.84,
  });
  shopper1.root.position.set(bayXs[0] - 0.63, 0.2, 1.35);
  shopper1.root.rotation.y = Math.PI * 0.82;
  groupGround.add(shopper1.root);
  npcHumans.push({ human: shopper1, patrol: null });

  const cafeGuest = createHuman({
    skinColor: '#c69372', hairColor: '#1b1614', hairStyle: 'short',
    jacketColor: '#2d3b4d', shirtColor: '#e7e4de', pantsColor: '#262422', shoeColor: '#1c1d20',
    heightScale: 0.89,
  });
  cafeGuest.root.position.set(bayXs[2] + 0.65, 0.2, 1.45);
  cafeGuest.root.rotation.y = -Math.PI * 0.68;
  groupGround.add(cafeGuest.root);
  npcHumans.push({ human: cafeGuest, patrol: null });

  const balconyVisitor = createHuman({
    skinColor: '#e6c2a5', hairColor: '#4e3628', hairStyle: 'bun',
    jacketColor: '#b5a48f', shirtColor: '#ffffff', pantsColor: '#2f3237', shoeColor: '#3a2d24',
    heightScale: 0.85,
  });
  balconyVisitor.root.position.set(bayXs[2] - 1.33, stair.upper, -1.75);
  balconyVisitor.root.rotation.y = 0.2;
  groupFloor2.add(balconyVisitor.root);
  npcHumans.push({ human: balconyVisitor, patrol: null });

  const balconyVisitor2 = createHuman({
    skinColor: '#9c6e50', hairColor: '#171312', hairStyle: 'short',
    jacketColor: '#283038', shirtColor: '#d9d6cf', pantsColor: '#1f2328', shoeColor: '#171718',
    heightScale: 0.9,
  });
  balconyVisitor2.root.position.set(bayXs[1] + 1.26, stair.upper, 0.38);
  balconyVisitor2.root.rotation.y = -0.35;
  groupFloor2.add(balconyVisitor2.root);
  npcHumans.push({ human: balconyVisitor2, patrol: null });

  // Strolling pedestrian on the front promenade
  const stroller = createHuman({
    skinColor: '#d7a584', hairColor: '#231a15', hairStyle: 'short',
    jacketColor: '#3d4c41', shirtColor: '#efebe2', pantsColor: '#292d34', shoeColor: '#e2ddd4',
    heightScale: 0.87,
  });
  stroller.root.position.set(-6.5, 0.0, 5.1);
  stroller.root.rotation.y = Math.PI / 2;
  root.add(stroller.root);
  npcHumans.push({
    human: stroller,
    patrol: { xMin: -7.5, xMax: 5.5, dir: 1, speed: 1.08, z: 5.1 },
  });

  // Ceiling fittings come away with the slab above each cutaway.
  buildReflectedCeilings({
    groupGround: groupFloor2,
    groupFloor2: groupFloor3,
    DIMS,
    bayXs,
    stair,
    stairX0,
    xLeft,
    xRight,
    zFront,
    zRear,
    mats: { matBlackSteel, matWarmLED, matMarbleWhite },
  });

  // ---- Build Third Floor: Modern Pizza Hut Dine-In Restaurant ----
  const restaurantCeiling = new THREE.Group();
  restaurantCeiling.position.y = -DIMS.roofShift;
  groupRoof.add(restaurantCeiling);
  buildFloor3PizzaHut({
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
    mats: {
      matTravertine, matBoardConcrete, matArchConcrete, matStucco, matPlaster, matStairClad,
      matFlutedWood, matBlackSteel, matBrushedSteel, matWalnutSmooth, matOak,
      matTerrazzo, matMarbleWhite, matGlass, matBalustradeGlass, matWarmLED,
      mirror,
    },
    addWindowUnit,
    autoDoors,
    glowLights,
    npcHumans,
  });

  // Backlit wayfinding at eye height as each stair flight reaches its landing.
  function landingSign(layer, y, x, label) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 136;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#242322';
    ctx.fillRect(0, 0, 640, 136);
    ctx.fillStyle = '#c19963';
    ctx.fillRect(0, 126, 640, 10);
    ctx.font = '600 49px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff2d6';
    ctx.fillText(label, 320, 62);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const z = zRear + DIMS.wallT + 0.032;
    const cy = y + 1.54;
    addBox(layer, 1.17, 0.26, 0.038, x, cy, z + 0.019, matBlackSteel);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.242),
      new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(x, cy, z + 0.04);
    layer.add(face);
  }
  landingSign(groupFloor2, stair.upper, stair.flightX, '←  L2   SHOPS');
  landingSign(groupFloor2, stair.upper, stair.galleryX, 'STREET   ↓  →');
  landingSign(groupFloor3, stair.level3, stair.flightX, '←  L3   PIZZA HUT');
  landingSign(groupFloor3, stair.level3, stair.galleryX, 'SHOPS   ↓  →');

  function setCutawayMode(mode) {
    groupGround.visible = true;
    groupFloor2.visible = mode !== 'floor1';
    groupFloor3.visible = mode === 'full' || mode === 'rooftop' || mode === 'floor3' || mode === 'section';
    groupRoof.visible = mode === 'full' || mode === 'rooftop' || mode === 'section';
    for (const { human } of npcHumans) human.root.visible = mode === 'full';
  }

  const lightLevels = glowLights.map(light => light.intensity);
  function applyMood(mood) {
    emissiveMaterials.forEach((m) => {
      m.emissiveIntensity = mood.interiorEmissive;
    });
    matSignEmit.emissiveIntensity = mood.signEmissive;
    const scale = mood.interiorEmissive / 1.35;
    glowLights.forEach((l, i) => {
      l.intensity = lightLevels[i] * scale;
    });
  }

  function update(delta, elapsed = 0, walker = null) {
    rotatingFans.forEach(({ mesh, axis }) => {
      mesh.rotation[axis] += delta * 5.2;
    });

    // Update ambient humans & strolling pedestrian
    npcHumans.forEach(({ human, patrol }) => {
      if (patrol) {
        const pass = walker && walker.y < 0.5 && Math.abs(walker.z - patrol.z) < 0.56
          ? 1 - THREE.MathUtils.smoothstep(Math.abs(walker.x - human.root.position.x), 0.5, 2.2) : 0;
        human.root.position.z = patrol.z - pass * 0.86;
        human.root.position.x += patrol.dir * patrol.speed * delta;
        if (human.root.position.x > patrol.xMax) {
          patrol.dir = -1;
          human.root.rotation.y = -Math.PI / 2;
        } else if (human.root.position.x < patrol.xMin) {
          patrol.dir = 1;
          human.root.rotation.y = Math.PI / 2;
        }
        human.updateAnimation(delta, patrol.speed, elapsed);
      } else {
        human.updateAnimation(delta, 0, elapsed);
      }
    });

    updateDoors(autoDoors, delta, walker);
  }

  return {
    root, stair, bayXs, groupGround, groupFloor2, groupFloor3, groupRoof, groupStair,
    setCutawayMode,
    applyMood,
    update,
    emissiveMaterials,
    glowLights,
    autoDoors,
  };
}
