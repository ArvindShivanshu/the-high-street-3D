import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createBuilding } from '../src/scene/building.js';
import { createSite } from '../src/scene/site.js';
import { createWalkWorld, updateDoors } from '../src/scene/walk.js';

// Canvas labels are the only DOM dependency of the geometry builders.
globalThis.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), save() {}, restore() {},
  fillRect() {}, clearRect() {}, fillText() {},
  beginPath() {}, arc() {}, roundRect() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {},
  ellipse() {}, quadraticCurveTo() {}, stroke() {},
}) }) };
const textures = new Proxy({}, { get: () => ({ map: null, normalMap: null, roughnessMap: null }) });
const b = createBuilding(textures);
const w = createWalkWorld(b, createSite(textures));
const { upper } = b.stair;
const frame = (p, dx, dz, dt = 1 / 30) => {
  updateDoors(b.autoDoors, dt, p);
  w.syncDoors();
  w.move(p, dx * dt, dz * dt);
};
function walk(p, dx, dz, duration) {
  for (let i = 0; i < Math.round(duration * 30); i++) frame(p, dx, dz);
}
function shut() {
  updateDoors(b.autoDoors, 2, null);
  w.syncDoors();
}
test('pedestrians do not open doors, only the walker on the same floor can', () => {
  shut();
  for (let i = 0; i < 300; i++) b.update(0.05, i / 20);
  assert.ok(b.autoDoors.every(d => d.openAmount === 0));
  const p = new Vector3(b.bayXs[1], 0, 3.5);
  walk(p, 0, 0, 1);
  const open = b.autoDoors.filter(d => d.openAmount > 0);
  assert.equal(open.length, 1);
  for (const panel of open[0].leaves) {
    assert.equal(panel.rotation.y, 0);
    assert.ok(Math.abs(panel.position.x) > 1);
  }
  shut();
  assert.equal(open[0].openAmount, 0);
});
test('walls, closed panels and fixed glass stop movement, even on large steps', () => {
  shut();
  const p = new Vector3(b.bayXs[0], 0, 4.8);
  w.move(p, 0, -8);
  assert.ok(p.z > 3);
  p.set(b.bayXs[0] + 1.1, 0, 4.8);
  walk(p, 0, -4, 1);
  assert.ok(p.z > 3);
  p.set(-10, 0, 1.5);
  w.move(p, 4, -0.7);
  assert.ok(p.x < -8.6 && p.z < 1);
});
test('every front and service entrance opens, allows passage, and closes', () => {
  for (const x of b.bayXs) {
    for (const y of [0, upper]) {
      shut();
      const p = new Vector3(x, y, y ? 3.62 : 4.9);
      walk(p, 0, -3.65, 1);
      assert.ok(p.z < 2.55, p.toArray().join());
      walk(p, 0, 3.65, 1);
      assert.ok(p.z > 3.31 && (!y || p.z < 4.5), p.toArray().join());
    }
    shut();
    const p = new Vector3(x + 1.04, 0, -4.6);
    walk(p, 0, 3.65, 1);
    assert.ok(p.z > -2.55, p.toArray().join());
    walk(p, 0, -3.65, 1.6);
    assert.ok(p.z < -4.5, p.toArray().join());
    walk(p, 0, 0, 1.5);
    assert.ok(b.autoDoors.every(d => d.openAmount === 0));
  }
});
const { flightX, galleryX, balconyZ, landingZ } = b.stair;
function travel(p, axis, goal) {
  const steps = Math.ceil(Math.abs(p[axis] - goal) / 0.07);
  const speed = (goal - p[axis]) * 30 / steps;
  for (let i = 0; i < steps; i++) {
    frame(p, axis === 'x' ? speed : 0, axis === 'z' ? speed : 0);
  }
  assert.ok(Math.abs(p[axis] - goal) < 0.001, 'Blocked en route to ' + axis + '=' + goal + ' at ' + p.toArray());
}

test('east stair leads to a public gallery with a solid office wall and a guarded edge', () => {
  const p = new Vector3(flightX, 0, 4);
  travel(p, 'z', landingZ);
  assert.equal(p.y, upper);
  w.move(p, -2.5, 0);
  assert.ok(p.x > b.bayXs[3] + 1.8 && p.x < galleryX);
  travel(p, 'x', galleryX);
  travel(p, 'z', 0);
  w.move(p, 2, 0);
  assert.ok(p.x < b.stair.left);
  travel(p, 'z', landingZ);
  travel(p, 'x', flightX);
  travel(p, 'z', 4);
  assert.equal(p.y, 0);
});
test('camera retracts before a solid side wall or a closed shopfront', () => {
  shut();
  for (const [eye, dir] of [
    [[-9, 1.6, 1], [1, 0, 0]],
    [[b.bayXs[2], 1.6, 3.5], [0, 0, -1]],
  ]) {
    const dist = w.cameraDistance(new Vector3(...eye), new Vector3(...dir), 3.1);
    assert.ok(dist > 0 && dist < 0.7, String(dist));
  }
});

test('all upper entrances are accessible from the street without entering another unit', () => {
  for (const x of b.bayXs) {
    shut();
    const p = new Vector3(flightX, 0, 4.5);
    travel(p, 'z', landingZ);
    travel(p, 'x', galleryX);
    travel(p, 'z', balconyZ);
    travel(p, 'x', x);
    assert.equal(p.y, upper);
    travel(p, 'z', 2.26);
    assert.equal(p.y, upper);
    travel(p, 'z', balconyZ);
    travel(p, 'x', galleryX);
    travel(p, 'z', landingZ);
    travel(p, 'x', flightX);
    travel(p, 'z', 4.5);
    assert.equal(p.y, 0);
  }
});

test('each shop has a continuous walkable aisle between both entrances', () => {
  // Check connectivity on a grid the width of a small footstep, including
  // side aisles obscured by displays in the front elevation.
  for (const x of b.bayXs) {
    shut();
    const front = new Vector3(x, 0.2, 2.92);
    const rear = new Vector3(x + 1.04, 0.2, -3);
    updateDoors(b.autoDoors, 0.4, front);
    updateDoors(b.autoDoors, 0.4, rear);
    w.syncDoors();
    const queue = [[0, 0]], seen = new Set();
    let connected = false;
    for (let i = 0; i < queue.length; i++) {
      const [a, c] = queue[i];
      if (c === 62) { connected = true; break; }
      for (const [nx, nz] of [[a+1,c], [a-1,c], [a,c+1], [a,c-1]]) {
        const key = nx + 40 * nz;
        if (seen.has(key) || Math.abs(nx) > 16 || nz < 0) continue;
        seen.add(key);
        if (w.clear(x + nx / 10, 0.2, 3.1 - nz / 10)) queue.push([nx, nz]);
      }
    }
    assert.ok(connected, 'Blocked aisle at x=' + x);
  }
});

test('sliding panels along the WC and office partitions clear their openings', () => {
  for (const [x, y, z, axis, direction] of [
    [b.stair.galleryX, 0.2, -1.0, 'z', -1],
    [b.bayXs[3] - 1.13, upper, 0.14, 'x', -1],
  ]) {
    shut();
    const p = new Vector3(x, y, z);
    walk(p, axis === 'x' ? direction * 1.5 : 0, axis === 'z' ? direction * 1.5 : 0, 0.95);
    assert.ok((p[axis] - (axis === 'x' ? x : z)) * direction > 0.9, p.toArray().join());
    walk(p, axis === 'x' ? -direction * 1.5 : 0, axis === 'z' ? -direction * 1.5 : 0, 0.95);
    assert.ok((p[axis] - (axis === 'x' ? x : z)) * direction < 0.2, p.toArray().join());
  }
});

test('boardroom side aisles remain walkable from front door to rear wall', () => {
  shut();
  const bx = b.bayXs[2];
  const p = new Vector3(bx + 1.34, upper, 2.26);
  travel(p, 'z', -2.0);
  const pLeft = new Vector3(bx - 1.34, upper, 2.26);
  travel(pLeft, 'z', -1.6);
});

test('both ground and upper washroom doors open on approach', () => {
  shut();
  // Level 2 washroom sits in the rear-east corner of Bay 4 (around x=5.55, z=-1.62)
  const p2 = new Vector3(5.55, upper, -1.2);
  walk(p2, 0, -0.5, 0.9);
  const open2 = b.autoDoors.filter(d => d.openAmount > 0.4);
  assert.ok(open2.length >= 1, 'Upper washroom door should open on approach');
  // Ground floor washroom opens straight from the public corridor beside the east stairs!
  shut();
  const p1 = new Vector3(b.stair.galleryX, 0.2, -0.8);
  walk(p1, 0, -0.6, 0.9);
  const open1 = b.autoDoors.filter(d => d.openAmount > 0.4);
  assert.ok(open1.length >= 1, 'Ground washroom door should open on approach');
});

test('stair 2 climbs smoothly to level 3 pizza hut landing and descends back to level 2', () => {
  const level3 = upper + (upper - 0.04);
  const p = new Vector3(flightX, 0, 4);
  travel(p, 'z', landingZ);
  travel(p, 'x', galleryX);
  travel(p, 'z', balconyZ);
  travel(p, 'x', flightX);
  // Climb Stair 2 to Level 3 rear landing without getting stuck near the top step
  travel(p, 'z', landingZ);
  assert.ok(Math.abs(p.y - level3) < 0.01, `Expected Level 3 y=${level3}, got ${p.y}`);
  // Walk onto Level 3 gallery and front balcony
  travel(p, 'x', galleryX);
  travel(p, 'z', balconyZ);
  // Return via rear landing and descend Stair 2 back to Level 2 balcony
  travel(p, 'z', landingZ);
  travel(p, 'x', flightX);
  travel(p, 'z', balconyZ);
  assert.ok(Math.abs(p.y - upper) < 0.01, `Expected Level 2 y=${upper}, got ${p.y}`);
});

test('walking parallel to the upper storefronts keeps doors shut until approach', () => {
  shut();
  const p = new Vector3(galleryX, upper, balconyZ);
  for (const x of [...b.bayXs].reverse()) {
    travel(p, 'x', x);
    assert.ok(b.autoDoors.every(d => d.openAmount === 0), 'Passing x=' + x);
  }
  travel(p, 'z', 2.4);
  assert.equal(b.autoDoors.filter(d => d.openAmount > 0).length, 1);
});

test('public path connects both flights, restaurant, counter and sliding restroom', () => {
  shut();
  const p = new Vector3(flightX, 0, 4.5);
  for (const y of [upper, b.stair.level3]) {
    travel(p, 'z', landingZ);
    assert.equal(p.y, y);
    travel(p, 'x', galleryX);
    travel(p, 'z', balconyZ);
    if (y === upper) travel(p, 'x', flightX);
  }
  travel(p, 'x', b.bayXs[2]);
  travel(p, 'z', 1.1);
  travel(p, 'x', 2.6);
  travel(p, 'z', 0.42);
  travel(p, 'z', 1.1);
  travel(p, 'x', 4.85);
  travel(p, 'z', -0.84);
  travel(p, 'x', 5.42);
  shut();
  w.move(p, 0, -1.1);
  assert.ok(p.z > -1.2, 'Closed restroom door blocks entry');
  walk(p, 0, 0, 0.35);
  travel(p, 'z', -1.87);
  assert.equal(b.autoDoors.filter(d => d.openAmount > 0).length, 1);
  travel(p, 'z', -0.84);
  travel(p, 'x', 4.85);
  travel(p, 'z', 1.1);
  travel(p, 'x', b.bayXs[2]);
  travel(p, 'z', balconyZ);
  assert.equal(p.y, b.stair.level3);
});

test('glass and screens guard the front and sides of both balconies', () => {
  for (const y of [upper, b.stair.level3]) {
    for (const x of [b.bayXs[0], galleryX, flightX]) {
      const p = new Vector3(x, y, balconyZ);
      w.move(p, 0, 4);
      assert.ok(p.z < balconyZ + 0.84, p.toArray().join());
    }
    const p = new Vector3(flightX, y, balconyZ);
    w.move(p, 3, 0);
    assert.ok(p.x < b.stair.right);
  }
});

test('dining aisle reaches the west booths without crossing chairs or tables', () => {
  const p = new Vector3(b.bayXs[2], b.stair.level3, 1.05);
  travel(p, 'x', -6.03);
  travel(p, 'x', b.bayXs[2]);
  assert.equal(w.clear(-5.042, p.y, 0.52), false, 'Chairs have a solid footprint');
});

test('render batching preserves moving panels, camera clearance and cutaway layers', async () => {
  const { batchStatic } = await import('../src/scene/finish.js');
  const model = createBuilding(textures);
  const site = createSite(textures);
  const world = createWalkWorld(model, site);
  for (const layer of [site.root, model.groupGround, model.groupFloor2, model.groupFloor3,
    model.groupRoof, model.groupStair]) batchStatic(layer);
  for (const d of model.autoDoors) {
    for (const leaf of d.leaves) {
      assert.equal(leaf.parent, d.group);
      assert.ok(leaf.children.length > 0);
    }
  }
  model.setCutawayMode('floor2');
  assert.ok(model.groupFloor2.visible && !model.groupFloor3.visible && !model.groupRoof.visible);
  model.setCutawayMode('full');
  const p = new Vector3(model.bayXs[2], model.stair.level3, 3.5);
  const eye = p.clone();
  eye.y += 1.45;
  const dir = new Vector3(0.11, 0, -1).normalize();
  assert.ok(world.cameraDistance(eye, dir, 1.95) < 0.8);
  model.update(0.35, 1, p);
  world.syncDoors();
  assert.ok(world.cameraDistance(eye, dir, 1.95) > 1.8);
  world.move(p, 0, -2);
  assert.ok(p.z < 1.6);
});
