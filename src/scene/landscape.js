import * as THREE from 'three';

// Individual folded blades and leaves share one indexed mesh per planting.
const leaves = new THREE.MeshStandardMaterial({
  side: THREE.DoubleSide, vertexColors: true, roughness: 0.84,
  emissive: '#11170a',
});

export function foliage(parent, x, y, z, radius, count, grass = false) {
  const vertices = [], colors = [], indices = [];
  let seed = Math.floor(1123 + count + 271 * Math.abs(x + z));
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const color = new THREE.Color();
  function point(px, py, pz, light) {
    vertices.push(px, py, pz);
    colors.push(color.r * light, color.g * light, color.b * light);
  }
  for (let i = 0; i < count; i++) {
    const theta = 2 * Math.PI * random();
    const c = Math.cos(theta), s = Math.sin(theta);
    const length = grass ? 0.48 + random() * 0.74 : 0.12 + random() * 0.22;
    const width = grass ? 0.009 + random() * 0.02 : 0.025 + random() * 0.044;
    const height = grass ? 0 : random() * 1.7 - 0.85;
    const r = grass ? random() * 0.24 : Math.sqrt(1 - height * height) * Math.sqrt(random()) * 0.78;
    const bx = r * c, bz = r * s;
    const lean = grass ? random() * 0.88 : 0.75;
    const tip = grass ? length * (1.04 - lean * 0.87) : length * (random() - 0.24);
    const arc = grass ? length * 0.24 : 0.04;
    const ax = c * length * lean, az = s * length * lean;
    color.setHSL((grass ? 0.17 : 0.195) + random() * 0.08, 0.23 + 0.28 * random(),
      (grass ? 0.26 : 0.2) + random() * 0.22 + height * 0.085);
    point(bx, height, bz, 0.24);
    point(bx + ax * 0.35 + s * width, height + tip * 0.55 + arc, bz + az * 0.35 - c * width, 0.83);
    point(bx + ax * 0.35 - s * width, height + tip * 0.55 + arc, bz + az * 0.35 + c * width, 0.95);
    point(bx + ax, height + tip, bz + az, 1.3);
    const k = i * 4;
    indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, leaves);
  mesh.scale.setScalar(radius);
  mesh.position.set(x, y, z);
  mesh.userData.decorative = true;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}
