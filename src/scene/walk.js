import * as THREE from 'three';

const radius = 0.22;
const clamp = THREE.MathUtils.clamp;

// The sensor is a narrow rectangle in the doorway's own coordinate system.
// Only the active walker's feet are supplied. Keep the threshold safe on exit.
export function updateDoors(doors, dt, walker) {
  for (const door of doors) {
    const { group, width, leaves, travel } = door;
    const p = walker && group.worldToLocal(walker.clone());
    const aligned = p && Math.abs(p.y + door.floorOffset) < 0.45;
    // Passing parallel to a shop on the balcony shouldn't open its entrance.
    // A person stopped at the door or already in the threshold always takes priority.
    const dx = p && door.previous ? Math.abs(p.x - door.previous.x) : 0;
    const dz = p && door.previous ? Math.abs(p.z - door.previous.z) : 0;
    door.previous = p;
    const near = aligned && dx <= 1.7 * dz + 0.0001 &&
      Math.abs(p.x) < width / 2 + 0.16 && Math.abs(p.z) < 1.35;
    const occupied = aligned && Math.abs(p.x) < width / 2 + radius && Math.abs(p.z) < 0.46;
    door.hold = near || occupied ? 0.72 : Math.max(0, door.hold - dt);
    door.openAmount = clamp(door.openAmount + dt * (door.hold > 0 ? 4.2 : -1.85), 0, 1);
    const offset = travel * THREE.MathUtils.smoothstep(door.openAmount, 0, 1);
    for (const leaf of leaves) {
      leaf.position.x = leaf.userData.startX + leaf.userData.direction * offset;
    }
  }
}

export function createWalkWorld(building, site) {
  const obstacles = [];
  const cameraBoxes = [];
  const moving = [];
  const stair = building.stair;
  const { front, back, left, right, upper, level3 } = stair;

  // Bake world bounds once before static geometry is batched for rendering.
  // Keep only the moving panels live. Frames, fixed panes and furniture stay solid.
  function collect(object) {
    if (object.name === 'HUMAN_AVATAR' || object.userData.decorative) return;
    if (object.userData.direction) {
      const box = new THREE.Box3();
      moving.push({ object, box });
      obstacles.push(box);
      cameraBoxes.push(box);
      return;
    }
    if (object.isMesh) {
      const box = new THREE.Box3().setFromObject(object);
      const size = box.getSize(new THREE.Vector3());
      if (box.min.y > level3 + 2.9 || box.max.y < 0.1) return;
      if (Math.max(size.x, size.y, size.z) < 0.24) return;
      cameraBoxes.push(box);
      if (!object.userData.surface && box.max.y > 0.27) obstacles.push(box);
    }
    object.children.forEach(collect);
  }
  for (const root of [building.root, site.root]) {
    root.updateMatrixWorld(true);
    collect(root);
  }
  function syncDoors() {
    for (const { object, box } of moving) {
      object.updateWorldMatrix(true, true);
      box.setFromObject(object);
    }
  }
  syncDoors();

  function elevation(x, z, y) {
    if (x >= left && x <= right && z <= front && z >= back) {
      const t = clamp((front - z) / (front - back) + 0.5 / stair.count, 0, 1);
      // Only engage Stair 2 when entering from the Level 2 front landing or already mid-flight on Stair 2
      const onStair2 = (y > upper + 0.18) || (y >= upper - 0.08 && z >= front - 0.42);
      if (onStair2) {
        return THREE.MathUtils.lerp(upper, level3, t);
      }
      // Climbing Stair 1 (Ground → Level 2)
      return THREE.MathUtils.lerp(0.2, upper, t);
    }
    if (y > level3 - 0.35) return level3;
    if (y > upper - 0.35) return upper;
    if (x >= stair.west && x <= right && Math.abs(z) <= stair.facade + 0.04) return 0.2;
    return z > 7.78 ? -0.055 : 0;
  }

  function clear(x, y, z) {
    if (x < -18 || x > 18 || z < -12 || z > 14) return false;
    // No walkable floor beyond the slab, even in a gap between railing posts.
    if (y >= upper - 0.35 && (x < stair.west + radius || x > right - radius ||
        z < -stair.facade + radius || z > stair.balconyEdge - radius)) return false;
    for (const { min, max } of obstacles) {
      if (max.y <= y + 0.11 || min.y >= y + 1.79) continue;
      if (x < min.x - radius || x > max.x + radius || z < min.z - radius || z > max.z + radius) continue;
      const dx = x - clamp(x, min.x, max.x);
      const dz = z - clamp(z, min.z, max.z);
      if (dx * dx + dz * dz < radius * radius) return false;
    }
    return true;
  }

  // Small independent axis steps keep sprinting from tunnelling through a pane
  // and preserve motion parallel to the wall on an oblique approach.
  function move(p, dx, dz) {
    const steps = Math.ceil(Math.hypot(dx, dz) / 0.035);
    for (let i = 0; i < steps; i++) {
      for (const axis of ['x', 'z']) {
        const x = axis === 'x' ? p.x + dx / steps : p.x;
        const z = axis === 'z' ? p.z + dz / steps : p.z;
        const y = elevation(x, z, p.y);
        if (Math.abs(p.y - y) <= 0.26 && clear(x, y, z)) p.set(x, y, z);
      }
    }
  }

  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const padded = new THREE.Box3();
  function cameraDistance(eye, direction, limit, clearance = 0.15) {
    ray.set(eye, direction);
    for (const box of cameraBoxes) {
      padded.copy(box).expandByScalar(clearance);
      if (padded.containsPoint(eye)) return 0;
      if (ray.intersectBox(padded, hit)) limit = Math.min(limit, eye.distanceTo(hit));
    }
    return limit;
  }
  return { move, clear, cameraDistance, syncDoors };
}
