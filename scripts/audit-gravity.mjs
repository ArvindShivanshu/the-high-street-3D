import * as THREE from 'three';
import { createBuilding } from '../src/scene/building.js';
import { createSite } from '../src/scene/site.js';

// Lightweight canvas mock matching test/walk.test.js
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      createRadialGradient: () => ({ addColorStop() {} }),
      save() {}, restore() {},
      fillRect() {}, clearRect() {}, fillText() {},
      beginPath() {}, arc() {}, roundRect() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {},
      ellipse() {}, quadraticCurveTo() {}, stroke() {},
    }),
  }),
};

const textures = new Proxy({}, { get: () => ({ map: null, normalMap: null, roughnessMap: null }) });
const building = createBuilding(textures);
const site = createSite(textures);

const root = new THREE.Group();
root.add(building.root);
root.add(site.root);
root.updateMatrixWorld(true);

const TOL = 0.035; // 3.5 cm contact/support tolerance

// Collect all visible meshes with world-space AABBs
const items = [];
const walkGroupName = (obj) => {
  let cur = obj;
  while (cur) {
    if (cur.name) return cur.name;
    cur = cur.parent;
  }
  return 'root';
};

root.traverse((obj) => {
  if (!obj.isMesh || !obj.visible) return;
  const geo = obj.geometry;
  if (!geo || !geo.attributes?.position) return;
  // Skip instanced foliage leaf clouds / pure plane decals
  if (obj.isInstancedMesh) return;
  const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
  if (mat?.transparent && mat?.depthWrite === false) return; // neon/sign decals

  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Skip giant ground plane / sky
  if (size.x > 100 || size.z > 100) return;

  items.push({
    obj,
    group: walkGroupName(obj),
    geomType: geo.type,
    box,
    size,
    center,
    color: mat?.color ? `#${mat.color.getHexString()}` : 'n/a',
  });
});

// Check horizontal overlap between two boxes (with optional expansion)
const overlapXZ = (a, b, pad = TOL) =>
  a.min.x <= b.max.x + pad && a.max.x >= b.min.x - pad &&
  a.min.z <= b.max.z + pad && a.max.z >= b.min.z - pad;

// Check vertical overlap (for wall-mounted side attachments)
const overlapY = (a, b, pad = TOL) =>
  a.min.y <= b.max.y + pad && a.max.y >= b.min.y - pad;

// Full 3D contact/intersection check (within TOL)
const touches3D = (a, b, pad = TOL) =>
  overlapXZ(a, b, pad) && overlapY(a, b, pad);

// Pre-compute structural connectivity via BFS starting from ground (min.y <= 0.05)
// AND also measure vertical gap below any disconnected component!
const groundLevel = 0.05;
const connected = new Set();
const queue = [];

// Seed with every mesh touching the ground
items.forEach((it, idx) => {
  if (it.box.min.y <= groundLevel) {
    connected.add(idx);
    queue.push(idx);
  }
});

// Broad-phase neighbor graph using 3D contact (supports floor->wall->slab->roof->furniture->ceiling->pendant!)
const adj = Array.from({ length: items.length }, () => []);
for (let i = 0; i < items.length; i++) {
  const bi = items[i].box;
  for (let j = i + 1; j < items.length; j++) {
    if (touches3D(bi, items[j].box, TOL)) {
      adj[i].push(j);
      adj[j].push(i);
    }
  }
}

// Flood-fill load path from ground
while (queue.length) {
  const cur = queue.shift();
  for (const nxt of adj[cur]) {
    if (!connected.has(nxt)) {
      connected.add(nxt);
      queue.push(nxt);
    }
  }
}

// Collect floating components (groups of meshes NOT connected to the ground!)
const visitedFloat = new Set();
const floatingComponents = [];

for (let i = 0; i < items.length; i++) {
  if (connected.has(i) || visitedFloat.has(i)) continue;
  const comp = [];
  const q = [i];
  visitedFloat.add(i);
  while (q.length) {
    const cur = q.shift();
    comp.push(cur);
    for (const nxt of adj[cur]) {
      if (!connected.has(nxt) && !visitedFloat.has(nxt)) {
        visitedFloat.add(nxt);
        q.push(nxt);
      }
    }
  }

  // Compute component bounds & nearest gap below / above to ANY grounded mesh
  const cbox = new THREE.Box3();
  comp.forEach((idx) => cbox.union(items[idx].box));
  const csize = new THREE.Vector3();
  const ccenter = new THREE.Vector3();
  cbox.getSize(csize);
  cbox.getCenter(ccenter);

  let minGapBelow = Infinity;
  let minGapAbove = Infinity;
  let nearestSideGap = Infinity;

  for (const gIdx of connected) {
    const gb = items[gIdx].box;
    if (overlapXZ(cbox, gb, 0.02)) {
      const gapBelow = cbox.min.y - gb.max.y;
      if (gapBelow >= -0.02 && gapBelow < minGapBelow) minGapBelow = gapBelow;
      const gapAbove = gb.min.y - cbox.max.y;
      if (gapAbove >= -0.02 && gapAbove < minGapAbove) minGapAbove = gapAbove;
    }
    if (overlapY(cbox, gb, 0.02)) {
      const dx = Math.max(0, cbox.min.x - gb.max.x, gb.min.x - cbox.max.x);
      const dz = Math.max(0, cbox.min.z - gb.max.z, gb.min.z - cbox.max.z);
      const d = Math.hypot(dx, dz);
      if (d < nearestSideGap) nearestSideGap = d;
    }
  }

  const groups = [...new Set(comp.map((idx) => items[idx].group))];
  const colors = [...new Set(comp.map((idx) => items[idx].color))];
  floatingComponents.push({
    count: comp.length,
    groups: groups.join(', '),
    colors: colors.slice(0, 3).join(','),
    geomTypes: [...new Set(comp.map((idx) => items[idx].geomType))].join(','),
    minY: +cbox.min.y.toFixed(3),
    maxY: +cbox.max.y.toFixed(3),
    center: [+ccenter.x.toFixed(2), +ccenter.y.toFixed(2), +ccenter.z.toFixed(2)],
    size: [+csize.x.toFixed(2), +csize.y.toFixed(2), +csize.z.toFixed(2)],
    gapBelow: Number.isFinite(minGapBelow) ? +minGapBelow.toFixed(3) : null,
    gapAbove: Number.isFinite(minGapAbove) ? +minGapAbove.toFixed(3) : null,
    sideGap: Number.isFinite(nearestSideGap) ? +nearestSideGap.toFixed(3) : null,
  });
}

// Sort by largest gap below first (most severe floating objects first)
floatingComponents.sort((a, b) => (b.gapBelow ?? 99) - (a.gapBelow ?? 99));

console.log(`=== GRAVITY & SUPPORT AUDIT ===`);
console.log(`Total meshes checked: ${items.length}`);
console.log(`Grounded (load-path connected): ${connected.size}`);
console.log(`Floating / detached components: ${floatingComponents.length}\n`);

if (floatingComponents.length === 0) {
  console.log('✓ Every single mesh is structurally connected to the ground!');
} else {
  floatingComponents.forEach((fc, idx) => {
    console.log(
      `${String(idx + 1).padStart(2, ' ')}. [${fc.groups}] (${fc.count} mesh${fc.count > 1 ? 'es' : ''}, ${fc.geomTypes}, ${fc.colors})`
      + `  pos=[${fc.center.join(', ')}]  size=[${fc.size.join('×')}]`
      + `  gapBelow=${fc.gapBelow ?? 'none'}m  gapAbove=${fc.gapAbove ?? 'none'}m  sideGap=${fc.sideGap ?? 'none'}m`
    );
  });
}
