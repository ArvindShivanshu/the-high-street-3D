import * as THREE from 'three';

export function createParticleSystem(scene) {
  const group = new THREE.Group();
  group.name = 'ATMOSPHERIC_PARTICLES';

  // Soft radial bokeh glow texture
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 64;
  pCanvas.height = 64;
  const ctx = pCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.32, 'rgba(255, 240, 210, 0.65)');
  grad.addColorStop(1, 'rgba(255, 220, 170, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const spriteTex = new THREE.CanvasTexture(pCanvas);

  // Layer 1: Floating warm twilight dust motes / bokeh fireflies around plaza & building
  const count = 420;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 38;
    positions[i * 3 + 1] = 0.4 + Math.random() * 11.5;
    positions[i * 3 + 2] = -10 + Math.random() * 26;
    speeds[i] = 0.14 + Math.random() * 0.28;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 0.5 + Math.random() * 1.1;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const moteMat = new THREE.PointsMaterial({
    map: spriteTex,
    color: '#ffdba8',
    size: 0.18,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  // Layer 2: Soft low drifting street mist / breeze wisps
  const mistCount = 64;
  const mistPos = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    mistPos[i * 3] = (Math.random() - 0.5) * 44;
    mistPos[i * 3 + 1] = 0.2 + Math.random() * 1.4;
    mistPos[i * 3 + 2] = 4.5 + Math.random() * 12;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistMat = new THREE.PointsMaterial({
    map: spriteTex,
    color: '#9db4d8',
    size: 2.2,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const mist = new THREE.Points(mistGeo, mistMat);
  group.add(mist);

  scene.add(group);

  let density = 1.0;
  let baseOpacity = 0.75;

  function applyMood(mood) {
    moteMat.color.set(mood.particleColor);
    baseOpacity = mood.particleOpacity;
    moteMat.opacity = Math.min(1, baseOpacity * density);
    mistMat.opacity = mood.label === 'Crisp Daylight' ? 0.02 : 0.075 * density;
  }

  function setDensity(val) {
    density = val;
    moteMat.opacity = Math.min(1, baseOpacity * density);
    moteMat.size = 0.14 + 0.08 * density;
    mistMat.opacity = 0.07 * density;
  }

  function setEnabled(enabled) {
    group.visible = Boolean(enabled);
  }

  function update(elapsed, delta) {
    if (!group.visible) return;
    const pos = moteGeo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] += Math.sin(elapsed * 0.35 + phases[i]) * delta * 0.16;
      pos[i3 + 1] += speeds[i] * delta * 0.22;
      pos[i3 + 2] += Math.cos(elapsed * 0.28 + phases[i]) * delta * 0.12;
      if (pos[i3 + 1] > 12.2) {
        pos[i3 + 1] = 0.35;
      }
    }
    moteGeo.attributes.position.needsUpdate = true;

    const mPos = mistGeo.attributes.position.array;
    for (let i = 0; i < mistCount; i++) {
      const i3 = i * 3;
      mPos[i3] += delta * 0.42;
      if (mPos[i3] > 24) mPos[i3] = -24;
    }
    mistGeo.attributes.position.needsUpdate = true;
  }

  return {
    group,
    applyMood,
    setDensity,
    setEnabled,
    update,
  };
}
