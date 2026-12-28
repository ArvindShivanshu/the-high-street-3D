import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Keep cutaway layers independent. Only combine fixed opaque meshes with
// identical lighting, material and vertex attributes, after collision baking.
export function batchStatic(layer) {
  const buckets = new Map();
  layer.updateWorldMatrix(true, true);
  const inverse = layer.matrixWorld.clone().invert();
  function gather(o) {
    if (o.name === 'HUMAN_AVATAR' || o.userData.direction || o.userData.animated) return;
    if (o.isMesh && !o.material.transparent && o.geometry.index && o.geometry.attributes.uv) {
      const key = [o.material.uuid, o.castShadow, o.receiveShadow].join('/');
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(o);
    }
    o.children.forEach(gather);
  }
  gather(layer);
  for (const meshes of buckets.values()) {
    if (meshes.length < 3) continue;
    const first = meshes[0];
    const geometries = meshes.map(m => m.geometry.clone().applyMatrix4(
      new THREE.Matrix4().multiplyMatrices(inverse, m.matrixWorld)
    ));
    const merged = new THREE.Mesh(mergeGeometries(geometries), first.material);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    for (const m of meshes) m.removeFromParent();
    layer.add(merged);
  }
}

// Bake two widths of soft contact shade from the footprints of grounded
// fixtures, walls and street furniture. Each floor needs only one overlay.
export function contactShade(layer, level, width, depth, cx, cz) {
  layer.updateWorldMatrix(true, true);
  const canvas = document.createElement('canvas');
  const scale = 2048 / width;
  canvas.width = 2048;
  canvas.height = Math.ceil(depth * scale);
  const ctx = canvas.getContext('2d');
  const shapes = new Path2D();
  function collect(o) {
    if (o.name === 'HUMAN_AVATAR' || o.userData.direction || o.userData.decorative) return;
    if (o.isMesh && !o.material.transparent && !o.userData.surface) {
      const { min, max } = new THREE.Box3().setFromObject(o);
      if (min.y < level + 0.17 && max.y > level + 0.12 && max.x - min.x < width * 0.9) {
        shapes.rect((min.x - cx + width / 2) * scale, (min.z - cz + depth / 2) * scale,
          (max.x - min.x) * scale, (max.z - min.z) * scale);
      }
    }
    o.children.forEach(collect);
  }
  collect(layer);
  for (const [blur, opacity] of [[0.17, 0.42], [0.038, 0.5]]) {
    ctx.filter = 'blur(' + scale * blur + 'px)';
    ctx.fillStyle = 'rgba(25,15,7,' + opacity + ')';
    ctx.fill(shapes);
  }
  const mat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.position.set(cx, level + 0.002, cz);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -2;
  layer.add(mesh);
}
