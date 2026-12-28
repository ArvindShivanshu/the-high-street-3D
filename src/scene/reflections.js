import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export function createPlanarReflections(scene) {
  // Real-time planar reflector positioned just beneath the damp asphalt street & wet plaza apron
  const geo = new THREE.PlaneGeometry(86, 11.5);
  const reflector = new Reflector(geo, {
    clipBias: 0.003,
    textureWidth: 768,
    textureHeight: 512,
    color: 0x7c8696,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, -0.068, 13.55);
  reflector.name = 'PlanarReflectorGround';
  scene.add(reflector);

  // Subtle architectural dark sheen overlay to control reflection mix cleanly via slider
  const overlayGeo = new THREE.PlaneGeometry(86, 11.5);
  const overlayMat = new THREE.MeshBasicMaterial({
    color: '#1b2029',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const overlay = new THREE.Mesh(overlayGeo, overlayMat);
  overlay.rotation.x = -Math.PI / 2;
  overlay.position.set(0, -0.062, 13.55);
  scene.add(overlay);

  let enabled = true;
  let strength = 0.46;

  function updateVisibility() {
    reflector.visible = enabled && strength > 0.01;
    overlay.visible = enabled;
    overlayMat.opacity = THREE.MathUtils.clamp(0.92 - strength * 0.92, 0.06, 0.94);
  }
  updateVisibility();

  return {
    reflector,
    setEnabled(val) {
      enabled = Boolean(val);
      updateVisibility();
    },
    setStrength(val) {
      strength = THREE.MathUtils.clamp(val, 0, 0.95);
      updateVisibility();
    },
  };
}
