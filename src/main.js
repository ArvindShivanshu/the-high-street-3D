import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createIcons, SlidersHorizontal, Orbit, RotateCcw, Footprints, FastForward, Zap, ArrowUp, Eye, Smartphone, X } from 'lucide';

import { createPBRTextures } from './scene/textures.js';
import { createEnvironment, MOODS } from './scene/environment.js';
import { batchStatic, contactShade } from './scene/finish.js';
import { createWalkWorld } from './scene/walk.js';
import { createBuilding, DIMS } from './scene/building.js';
import { createSite } from './scene/site.js';
import { createPlanarReflections } from './scene/reflections.js';
import { createParticleSystem } from './scene/particles.js';
import { createPostProcessing } from './scene/postprocessing.js';
import { createHuman } from './scene/human.js';

try {
  createIcons({
    icons: { SlidersHorizontal, Orbit, RotateCcw, Footprints, FastForward, Zap, ArrowUp, Eye, Smartphone, X },
  });
} catch (err) {
  console.warn('Lucide icon hydration skipped:', err);
}

const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderStatus = document.getElementById('loader-status');
const viewLabel = document.getElementById('active-view-label');

function setProgress(pct, msg) {
  if (loaderBar) loaderBar.style.width = `${pct}%`;
  if (loaderStatus) loaderStatus.textContent = msg;
}

const CAMERA_PRESETS = {
  hero: {
    label: 'Hero Perspective',
    pos: new THREE.Vector3(12.8, 4.4, 24.5),
    target: new THREE.Vector3(0.4, 5.4, 1.0),
    cutaway: 'full',
  },
  front: {
    label: 'Front Elevation',
    pos: new THREE.Vector3(0.575, 6.45, 27),
    target: new THREE.Vector3(0.575, 5.7, 0.0),
    cutaway: 'full',
  },
  east: {
    label: 'Staircase Elevation',
    pos: new THREE.Vector3(28.5, 5.5, 0.72),
    target: new THREE.Vector3(2.5, 5.3, 0.2),
    cutaway: 'full',
  },
  west: {
    label: 'West Elevation',
    pos: new THREE.Vector3(-28.5, 5.5, 0.72),
    target: new THREE.Vector3(-2.0, 5.3, 0.2),
    cutaway: 'full',
  },
  rear: {
    label: 'Rear Service Court',
    pos: new THREE.Vector3(-0.4, 5.0, -26.5),
    target: new THREE.Vector3(0.0, 5.1, -0.5),
    cutaway: 'full',
  },
  roof: {
    label: 'Rooftop Solar & MEP',
    pos: new THREE.Vector3(-12.0, 24.8, 16.5),
    target: new THREE.Vector3(-0.5, 10.4, -0.2),
    cutaway: 'rooftop',
  },
  section: {
    label: 'Section A–A',
    pos: new THREE.Vector3(21.8, 5.8, 0.5),
    target: new THREE.Vector3(-2.42, 5.6, 0.5),
    cutaway: 'section',
  },
  plan1: {
    label: 'Ground Floor Plan',
    pos: new THREE.Vector3(0.55, 19.5, 10.6),
    target: new THREE.Vector3(0.55, 1.0, 0.3),
    cutaway: 'floor1',
  },
  plan2: {
    label: 'First Floor Plan',
    pos: new THREE.Vector3(0.55, 22.7, 10.6),
    target: new THREE.Vector3(0.55, 4.2, 0.3),
    cutaway: 'floor2',
  },
  plan3: {
    label: 'Pizza Hut (Floor 3)',
    pos: new THREE.Vector3(0.55, 26.2, 10.6),
    target: new THREE.Vector3(0.55, 7.7, 0.3),
    cutaway: 'floor3',
  },
};

let currentCamKey = 'hero';
let currentMoodKey = 'dusk';


// Smooth camera fly-to transition state
const camTransition = {
  active: false,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
  t: 0,
  duration: 1.05,
};

async function init() {
  const container = document.getElementById('canvas-container');
  setProgress(18, 'Initializing WebGL2 renderer & soft shadows…');

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  // Cap render-target memory on high-density displays. The composer holds
  // several floating-point buffers in addition to the main framebuffer.
  const resolution = () => Math.min(window.devicePixelRatio, 1.5,
    Math.sqrt(2100000 / (window.innerWidth * window.innerHeight)));
  renderer.setPixelRatio(resolution());
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.07, 420);
  camera.position.copy(CAMERA_PRESETS.hero.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.maxPolarAngle = Math.PI / 2 + 0.13;
  controls.minDistance = 4.5;
  controls.maxDistance = 62;
  controls.target.copy(CAMERA_PRESETS.hero.target);
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.55;
  controls.update();

  controls.addEventListener('start', () => {
    camTransition.active = false;
  });

  let usePostProcessing = true;
  let autoOrbit = false;

  // Walk Mode State
  let walkMode = false;
  let firstPerson = false;
  let walkYaw = Math.PI; // Facing toward the front of THE HIGH STREET (-Z)
  let walkPitch = -0.06;
  const walkVelocity = new THREE.Vector3();
  const keys = {};
  let isDraggingLook = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let autoRun = false;
  let touchSprint = false;
  let joyX = 0;
  let joyY = 0;
  let joyTouchId = null;
  let lookTouchId = null;
  let lastTouchX = 0;
  let lastTouchY = 0;
  let doubleTapSprint = false;
  let lastWTapTime = 0;
  let hopOffset = 0;
  let hopVel = 0;
  let baseFloorY = 0;
  let currentWalkFov = 82;

  // Keep initialization errors visible if the renderer cannot start.
  const hideLoader = () => {
    if (loaderEl) loaderEl.classList.add('hidden');
  };


  setProgress(30, 'Generating procedural PBR texture maps…');
  const textures = createPBRTextures();

  setProgress(52, 'Building HDRI twilight sky & PMREM environment…');
  const env = createEnvironment(renderer, scene);

  setProgress(74, 'Constructing THE HIGH STREET architecture & interiors…');
  const building = createBuilding(textures);
  scene.add(building.root);

  const site = createSite(textures);
  scene.add(site.root);

  // Controllable Realistic Human Avatar for Walk Mode
  const player = createHuman({
    skinColor: '#dfb090',
    hairColor: '#231914',
    hairStyle: 'short',
    jacketColor: '#24303e',
    shirtColor: '#f4f0e8',
    pantsColor: '#1f2329',
    shoeColor: '#d9d4cb',
    heightScale: 0.87,
  });
  player.root.position.set(building.bayXs[1], 0, 4.9);
  player.root.visible = false;
  player.root.rotation.y = Math.PI;
  scene.add(player.root);

  setProgress(88, 'Configuring planar reflections & GPU particles…');
  const reflections = createPlanarReflections(scene);
  reflections.setEnabled(false);
  const particles = createParticleSystem(scene);
  particles.setEnabled(false);
  const post = createPostProcessing(renderer, scene, camera);

  const world = createWalkWorld(building, site);
  contactShade(site.root, 0, 32, 14, 0, 0.5);
  contactShade(building.groupGround, 0.2, 14.8, 5.78, -0.76, 0);
  contactShade(building.groupFloor2, building.stair.upper, 14.8, 5.78, -0.76, 0);
  contactShade(building.groupFloor3, building.stair.level3, 14.3, 5.7, -1, 0);
  for (const layer of [site.root, building.groupGround, building.groupFloor2, building.groupFloor3, building.groupRoof, building.groupStair]) {
    batchStatic(layer);
  }
  const eye = new THREE.Vector3();
  const boom = new THREE.Vector3();
  let arm = 2.35;
  let eyeHeight = 1.44;
  const savedPos = new THREE.Vector3();
  const savedTarget = new THREE.Vector3();

  function updateLens() {
    const fit = Math.min(1, camera.aspect / 1.58);
    camera.fov = walkMode ? 82 : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.PI / 10) / fit));
    camera.updateProjectionMatrix();
  }
  updateLens();

  const studioGround = new THREE.Mesh(new THREE.PlaneGeometry(280, 280),
    new THREE.MeshBasicMaterial({ color: '#f6f5f3', fog: false }));
  studioGround.rotation.x = -Math.PI / 2;
  studioGround.visible = false;
  scene.add(studioGround);
  const sectionPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -2.42);
  // Close the edges of the sliced concrete in the transverse section.
  const sectionEdges = new THREE.Group();
  const sectionStone = new THREE.MeshStandardMaterial({ color: '#a59d91', roughness: 0.85 });
  const { f1Top, f2Top, slabThick, roofBottom, roofShift, depth, balconyDepth } = DIMS;
  const roofY = roofBottom + roofShift;
  for (const [y, h, z, d] of [
    [0.1, 0.2, 0, depth],
    ...[f1Top, f2Top].map(y => [y - slabThick / 2, slabThick, balconyDepth / 2, depth + balconyDepth]),
    [roofY + 0.11, 0.22, balconyDepth / 2, depth + balconyDepth + 0.08],
    [roofY + 0.89, 1.34, depth / 2 + balconyDepth - 0.17, 0.42],
    [roofY + 0.72, 1, -depth / 2 + 0.14, 0.28],
    ...[0, f1Top, f2Top].map(y => [y + 1.24, 2.48, -depth / 2 + 0.12, 0.24]),
  ]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, h, d), sectionStone);
    edge.position.set(-2.431, y, z);
    sectionEdges.add(edge);
  }
  sectionEdges.visible = false;
  scene.add(sectionEdges);
  function displayStructure(mode) {
    const isolated = mode !== 'full';
    building.setCutawayMode(mode);
    site.root.visible = !isolated;
    studioGround.visible = isolated;
    studioGround.position.y = -0.01;
    env.skyDome.visible = !isolated;
    scene.background = isolated ? studioGround.material.color : null;
    sectionEdges.visible = mode === 'section';
    renderer.clippingPlanes = sectionEdges.visible ? [sectionPlane] : [];
    reflections.setEnabled(!isolated && document.getElementById('chk-reflection').checked);
    particles.setEnabled(!isolated && document.getElementById('chk-particles').checked);
    document.body.classList.toggle('isolated', isolated);
    document.querySelectorAll('#cutaway-modes .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  }

  // Apply initial mood & LUT
  function applyMood(key) {
    currentMoodKey = key;
    const mood = env.applyMood(key);
    building.applyMood(mood);
    site.applyMood(mood);
    particles.applyMood(mood);

    renderer.toneMappingExposure = mood.exposure;
    post.bloomPass.strength = mood.bloom;

    // Sync sliders
    const expEl = document.getElementById('rng-exposure');
    const expVal = document.getElementById('val-exposure');
    const bloomEl = document.getElementById('rng-bloom');
    const bloomVal = document.getElementById('val-bloom');
    if (expEl && expVal) {
      expEl.value = mood.exposure;
      expVal.textContent = mood.exposure.toFixed(2);
    }
    if (bloomEl && bloomVal) {
      bloomEl.value = mood.bloom;
      bloomVal.textContent = mood.bloom.toFixed(2);
    }
    updateMetaLabel();
  }

  function updateMetaLabel() {
    if (walkMode) {
      updateWalkLocation();
      return;
    }
    const camName = CAMERA_PRESETS[currentCamKey].label;
    const moodName = MOODS[currentMoodKey]?.label || '';
    if (viewLabel) {
      viewLabel.textContent = `${camName} · ${moodName}`;
    }
  }

  function updateWalkLocation() {
    if (!viewLabel) return;
    const { x, z } = player.root.position;
    const { upper, level3, galleryX, left, front, back, facade } = building.stair;
    let label;
    if (x >= left && z >= back && z <= front) {
      label = baseFloorY > upper + 0.04 ? 'East stair · Shops / Pizza Hut' : 'East stair · Street / Shops';
    } else if (baseFloorY >= upper - 0.05) {
      const restaurant = baseFloorY >= level3 - 0.05;
      const floor = restaurant ? 'L3 · Pizza Hut' : 'L2 · Shops & offices';
      if (z > facade) label = floor + ' · Balcony';
      else if (x > galleryX - 0.8) label = floor + ' · Public gallery';
      else label = floor;
    } else {
      label = z > facade ? 'Ground · East stair by the last shop' : 'Ground floor';
    }
    if (viewLabel.textContent !== label) viewLabel.textContent = label;
  }

  function flyToCamera(key) {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;
    if (walkMode) setWalkMode(false);
    currentCamKey = key;
    const level = { plan1: 0, plan2: building.stair.upper, plan3: building.stair.level3 }[key];
    // Selecting a plan makes Walk start on that public concourse. Exiting
    // and re-entering Walk without selecting a plan still resumes in place.
    if (level !== undefined) resetWalker(level);
    document.getElementById('walk-label').textContent = level === undefined ? 'Walk' : 'Walk this floor';

    // Highlight active camera pill
    document.querySelectorAll('#camera-dock .cam-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cam === key);
    });

    displayStructure(preset.cutaway);
    // Do not fly through walls when changing to an opposite elevation.
    if (camera.position.clone().sub(controls.target).normalize().dot(
      preset.pos.clone().sub(preset.target).normalize()) < 0.15 || preset.cutaway === 'section') {
      camera.position.copy(preset.pos);
      controls.target.copy(preset.target);
      camTransition.active = false;
      controls.update();
      updateMetaLabel();
      return;
    }

    camTransition.startPos.copy(camera.position);
    camTransition.endPos.copy(preset.pos);
    camTransition.startTarget.copy(controls.target);
    camTransition.endTarget.copy(preset.target);
    camTransition.t = 0;
    camTransition.active = true;
    updateMetaLabel();
  }

  applyMood('dusk');
  post.applyLUT('dusk_cinema');

  // ---- Wire HUD Controls ----
  // Camera dock
  document.querySelectorAll('#camera-dock .cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => flyToCamera(btn.dataset.cam));
  });

  // Cutaway mode
  document.querySelectorAll('#cutaway-modes .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = Object.keys(CAMERA_PRESETS).find(k => CAMERA_PRESETS[k].cutaway === btn.dataset.mode);
      if (preset) flyToCamera(preset);
    });
  });

  // Mood buttons
  document.querySelectorAll('#mood-modes .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyMood(btn.dataset.mood);
      document.querySelectorAll('#mood-modes .seg-btn').forEach((b) =>
        b.classList.toggle('active', b === btn)
      );
    });
  });

  // Color grading LUT buttons
  document.querySelectorAll('#lut-modes .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = post.applyLUT(btn.dataset.lut);
      document.querySelectorAll('#lut-modes .seg-btn').forEach((b) =>
        b.classList.toggle('active', b === btn)
      );
      // Sync sliders
      document.getElementById('rng-saturation').value = p.saturation;
      document.getElementById('val-saturation').textContent = p.saturation.toFixed(2);
      document.getElementById('rng-contrast').value = p.contrast;
      document.getElementById('val-contrast').textContent = p.contrast.toFixed(2);
      document.getElementById('rng-temp').value = p.temperature;
      document.getElementById('val-temp').textContent = p.temperature.toFixed(2);
    });
  });

  // Pipeline toggles
  document.getElementById('chk-reflection').addEventListener('change', (e) => {
    reflections.setEnabled(!studioGround.visible && e.target.checked);
  });
  document.getElementById('chk-particles').addEventListener('change', (e) => {
    particles.setEnabled(!studioGround.visible && e.target.checked);
  });
  document.getElementById('chk-shadows').addEventListener('change', (e) => {
    const on = e.target.checked;
    renderer.shadowMap.enabled = on;
    env.keyLight.castShadow = on;
    scene.traverse((obj) => {
      if (obj.material) obj.material.needsUpdate = true;
    });
  });
  document.getElementById('chk-post').addEventListener('change', (e) => {
    usePostProcessing = e.target.checked;
  });

  // Sliders
  function bindSlider(id, valId, cb) {
    const el = document.getElementById(id);
    const out = document.getElementById(valId);
    if (!el) return;
    el.addEventListener('input', () => {
      const v = parseFloat(el.value);
      if (out) out.textContent = v.toFixed(2);
      cb(v);
    });
  }

  bindSlider('rng-exposure', 'val-exposure', (v) => {
    renderer.toneMappingExposure = v;
  });
  bindSlider('rng-bloom', 'val-bloom', (v) => {
    post.bloomPass.strength = v;
  });
  bindSlider('rng-reflection', 'val-reflection', (v) => {
    reflections.setStrength(v);
  });
  bindSlider('rng-saturation', 'val-saturation', (v) => {
    post.gradePass.uniforms.uSaturation.value = v;
  });
  bindSlider('rng-contrast', 'val-contrast', (v) => {
    post.gradePass.uniforms.uContrast.value = v;
  });
  bindSlider('rng-temp', 'val-temp', (v) => {
    post.gradePass.uniforms.uTemperature.value = v;
  });
  bindSlider('rng-particles', 'val-particles', (v) => {
    particles.setDensity(v);
  });

  // Top action buttons
  const studioPanel = document.getElementById('studio-panel');
  const toggleUiBtn = document.getElementById('btn-toggle-ui');
  toggleUiBtn.addEventListener('click', () => {
    const collapsed = studioPanel.classList.toggle('collapsed');
    toggleUiBtn.classList.toggle('active', !collapsed);
  });

  const orbitBtn = document.getElementById('btn-auto-orbit');
  orbitBtn.addEventListener('click', () => {
    if (walkMode) setWalkMode(false);
    autoOrbit = !autoOrbit;
    controls.autoRotate = autoOrbit;
    orbitBtn.classList.toggle('active', autoOrbit);
  });

  document.getElementById('btn-reset-cam').addEventListener('click', () => {
    if (walkMode) setWalkMode(false);
    resetWalker();
    flyToCamera('hero');
  });

  // ---- Walk Mode Controls ----
  const walkBtn = document.getElementById('btn-walk-mode');
  const walkExitBtn = document.getElementById('btn-walk-exit');
  const walkHud = document.getElementById('walk-hud');
  const walkBadge = document.getElementById('walk-badge');
  const walkViewBtn = document.getElementById('btn-walk-view');
  const touchControls = document.getElementById('touch-controls');
  const joyZone = document.getElementById('joy-zone');
  const joyRing = document.getElementById('joy-ring');
  const joyKnob = document.getElementById('joy-knob');
  const touchSprintBtn = document.getElementById('btn-touch-sprint');
  const touchAutoRunBtn = document.getElementById('btn-touch-autorun');
  const touchJumpBtn = document.getElementById('btn-touch-jump');
  const touchViewBtn = document.getElementById('btn-touch-view');
  const cameraDock = document.getElementById('camera-dock');
  function resetWalker(level = 0) {
    baseFloorY = level;
    const { galleryX, balconyZ } = building.stair;
    if (level) player.root.position.set(galleryX, level, balconyZ);
    else player.root.position.set(building.bayXs[1], 0, 4.9);
    player.root.rotation.y = walkYaw = level ? -Math.PI / 2 : Math.PI;
    walkPitch = -0.06;
    arm = 3.1;
    eyeHeight = 1.62;
    stopMoving();
  }

  const isTouchDevice = () => window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
  const lockLandscape = async () => {
    if (!isTouchDevice()) return;
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
      }
      await screen.orientation?.lock?.('landscape');
    } catch {}
  };
  const unlockLandscape = () => {
    if (!isTouchDevice()) return;
    try {
      screen.orientation?.unlock?.();
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
  };

  // Portrait phone rotate prompt dismiss button
  const rotatePrompt = document.getElementById('rotate-prompt');
  const rotateDismissBtn = document.getElementById('btn-rotate-dismiss');
  if (rotateDismissBtn && rotatePrompt) {
    rotateDismissBtn.addEventListener('click', () => {
      rotatePrompt.classList.add('dismissed');
      lockLandscape();
    });
  }

  function setWalkMode(enabled) {
    if (walkMode === enabled) return;
    walkMode = enabled;
    updateLens();
    stopMoving();
    controls.enabled = !walkMode;
    camTransition.active = false;
    if (walkBtn) walkBtn.classList.toggle('active', walkMode);
    if (walkExitBtn) walkExitBtn.hidden = !walkMode;
    if (walkHud) walkHud.hidden = !walkMode;
    if (touchControls) touchControls.hidden = !walkMode;
    cameraDock.hidden = walkMode;


    if (walkMode) {
      savedPos.copy(camera.position);
      savedTarget.copy(controls.target);
      document.body.classList.add('walk-mode');
      studioPanel.classList.add('collapsed');
      toggleUiBtn.classList.remove('active');
      displayStructure('full');
      if (autoOrbit) {
        autoOrbit = false;
        controls.autoRotate = false;
        orbitBtn.classList.remove('active');
      }
      lastPointerX = null;
      lastPointerY = null;
      player.root.visible = !firstPerson;
      updateWalkCamera(0);
      lockLandscape();
    } else {
      document.body.classList.remove('walk-mode');
      unlockLandscape();
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      player.root.visible = false;
      camera.position.copy(savedPos);
      controls.target.copy(savedTarget);
      displayStructure(CAMERA_PRESETS[currentCamKey].cutaway);
    }
    updateMetaLabel();
  }

  function toggleFirstPerson() {
    firstPerson = !firstPerson;
    player.root.visible = !(walkMode && firstPerson);
    if (walkViewBtn) walkViewBtn.textContent = firstPerson ? '1st Person' : '3rd Person';
  }

  if (walkBtn) walkBtn.addEventListener('click', () => setWalkMode(!walkMode));
  if (walkExitBtn) walkExitBtn.addEventListener('click', () => setWalkMode(false));
  if (walkViewBtn) walkViewBtn.addEventListener('click', toggleFirstPerson);

  function updateWalkCamera(speed = 0, elapsed = 0, dt = 0, sprinting = false) {
    const p = player.root.position;
    updateWalkLocation();
    const baseEye = baseFloorY + hopOffset + 1.44;
    eyeHeight = dt ? THREE.MathUtils.damp(eyeHeight, baseEye, 24, dt) : baseEye;
    eye.set(p.x, eyeHeight, p.z);
    const pitch = walkPitch - 0.08;
    boom.set(-Math.sin(walkYaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(walkYaw) * Math.cos(pitch));
    // Trace the actual over-the-shoulder path. Applying the offset after
    // checking clearance could push the camera through an adjacent wall.
    boom.multiplyScalar(1.95);
    boom.x -= Math.cos(walkYaw) * 0.22;
    boom.z += Math.sin(walkYaw) * 0.22;
    const length = boom.length();
    boom.normalize();
    const halfHeight = camera.near * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const clearance = 0.02 + Math.hypot(camera.near, halfHeight, halfHeight * camera.aspect);
    const limit = firstPerson ? 0 : world.cameraDistance(eye, boom, length, clearance);
    // Retract immediately, ease back out once the obstruction clears.
    arm = Math.min(limit, THREE.MathUtils.damp(arm, limit, 6, dt));
    // Fade smoothly into 1st-person view inside tight rooms so the avatar never blocks the view
    const blend = firstPerson ? 0 : THREE.MathUtils.smoothstep(arm, 0.85, 1.55);
    player.root.visible = blend * arm > 0.9;
    camera.position.copy(eye).addScaledVector(boom, arm * blend);
    camera.position.y += (1 - blend) * Math.min(1, speed / 2) * Math.sin(elapsed * 10) * 0.012;
    camera.rotation.set(walkPitch - 0.14 * blend, walkYaw - Math.PI, 0, 'YXZ');
    // Wide, airy architectural FOV indoors with subtle sprint boost
    const targetFov = sprinting && speed > 0.8 ? 86 : 82;
    currentWalkFov = dt ? THREE.MathUtils.damp(currentWalkFov, targetFov, 7, dt) : targetFov;
    if (Math.abs(camera.fov - currentWalkFov) > 0.05) {
      camera.fov = currentWalkFov;
      camera.updateProjectionMatrix();
    }
  }

  function resetJoystick() {
    joyTouchId = null;
    joyX = 0;
    joyY = 0;
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    if (joyRing) joyRing.classList.remove('sprinting');
  }

  function syncWalkBadges(sprinting = false) {
    if (touchAutoRunBtn) touchAutoRunBtn.classList.toggle('active', autoRun);
    if (touchSprintBtn) touchSprintBtn.classList.toggle('active', touchSprint);
    if (!walkBadge) return;
    walkBadge.classList.toggle('autorun', autoRun);
    walkBadge.classList.toggle('sprinting', !autoRun && sprinting);
    walkBadge.textContent = autoRun ? 'AUTO-RUN' : (sprinting ? 'SPRINT' : 'WALK MODE');
  }

  function triggerJump() {
    if (hopOffset <= 0.01 && hopVel <= 0) hopVel = 4.6;
  }

  function toggleAutoRun() {
    autoRun = !autoRun;
    syncWalkBadges(touchSprint || doubleTapSprint);
  }

  function stopMoving() {
    for (const k in keys) keys[k] = false;
    walkVelocity.set(0, 0, 0);
    isDraggingLook = false;
    autoRun = false;
    doubleTapSprint = false;
    touchSprint = false;
    hopOffset = 0;
    hopVel = 0;
    player.root.position.y = baseFloorY;
    resetJoystick();
    syncWalkBadges(false);
  }
  window.addEventListener('blur', stopMoving);
  window.addEventListener('pointercancel', () => { isDraggingLook = false; });

  // Mobile virtual joystick (left thumb) with auto-sprint when pushed to outer edge
  const joyMaxR = 46;
  function updateJoystickFromTouch(touch) {
    if (!joyRing || !joyKnob) return;
    const rect = joyRing.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > joyMaxR) {
      dx = (dx / dist) * joyMaxR;
      dy = (dy / dist) * joyMaxR;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joyX = dx / joyMaxR;
    joyY = -dy / joyMaxR;
    if (joyY < -0.35 && autoRun) autoRun = false;
    joyRing.classList.toggle('sprinting', Math.hypot(joyX, joyY) > 0.82);
  }
  if (joyZone) {
    joyZone.addEventListener('touchstart', (e) => {
      if (!walkMode || joyTouchId !== null) return;
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      updateJoystickFromTouch(t);
      e.preventDefault();
    }, { passive: false });
    joyZone.addEventListener('touchmove', (e) => {
      if (joyTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          updateJoystickFromTouch(t);
          e.preventDefault();
          break;
        }
      }
    }, { passive: false });
    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          resetJoystick();
          break;
        }
      }
    };
    joyZone.addEventListener('touchend', endJoy);
    joyZone.addEventListener('touchcancel', endJoy);
  }

  // Right-side touch camera look (multi-touch safe so thumb can look while left thumb moves!)
  renderer.domElement.addEventListener('touchstart', (e) => {
    if (!walkMode || lookTouchId !== null) return;
    const t = e.changedTouches[0];
    lookTouchId = t.identifier;
    lastTouchX = t.clientX;
    lastTouchY = t.clientY;
  }, { passive: true });
  renderer.domElement.addEventListener('touchmove', (e) => {
    if (!walkMode || lookTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        const dx = t.clientX - lastTouchX;
        const dy = t.clientY - lastTouchY;
        lastTouchX = t.clientX;
        lastTouchY = t.clientY;
        walkYaw -= dx * 0.0056;
        walkPitch = THREE.MathUtils.clamp(walkPitch - dy * 0.0048, -0.58, 0.45);
        e.preventDefault();
        break;
      }
    }
  }, { passive: false });
  const endLookTouch = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        lookTouchId = null;
        break;
      }
    }
  };
  renderer.domElement.addEventListener('touchend', endLookTouch);
  renderer.domElement.addEventListener('touchcancel', endLookTouch);

  // Mobile action buttons
  if (touchAutoRunBtn) touchAutoRunBtn.addEventListener('click', toggleAutoRun);
  if (touchSprintBtn) touchSprintBtn.addEventListener('click', () => {
    touchSprint = !touchSprint;
    syncWalkBadges(touchSprint);
  });
  if (touchJumpBtn) touchJumpBtn.addEventListener('click', triggerJump);
  if (touchViewBtn) touchViewBtn.addEventListener('click', toggleFirstPerson);

  // Direct cursor-follow look in Walk Mode (no clicking required!)
  // Clicking the canvas optionally engages pointer lock for infinite 360° turning.
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!walkMode || e.pointerType === 'touch') return;
    isDraggingLook = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    if (!document.pointerLockElement && renderer.domElement.requestPointerLock) {
      try {
        renderer.domElement.requestPointerLock();
      } catch {}
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (!walkMode || e.pointerType === 'touch') return;
    // Don't hijack cursor when interacting with UI buttons/panel
    if (!document.pointerLockElement && !isDraggingLook && e.target !== renderer.domElement) {
      lastPointerX = null;
      lastPointerY = null;
      return;
    }
    let dx = 0;
    let dy = 0;
    if (document.pointerLockElement === renderer.domElement) {
      dx = e.movementX || 0;
      dy = e.movementY || 0;
    } else if (lastPointerX !== null && lastPointerY !== null) {
      dx = e.clientX - lastPointerX;
      dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    } else {
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      return;
    }
    const sens = document.pointerLockElement === renderer.domElement ? 0.0028 : 0.0042;
    walkYaw -= dx * sens;
    walkPitch = THREE.MathUtils.clamp(walkPitch - dy * sens * 0.85, -0.58, 0.45);
  });
  window.addEventListener('pointerup', () => {
    isDraggingLook = false;
  });

  // Keyboard shortcuts & WASD state
  const camKeys = ['hero', 'front', 'east', 'west', 'rear', 'roof', 'plan1', 'plan2', 'section'];
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.key !== 'Escape') return;
    if (e.repeat) return;
    if (!walkMode && e.code === 'KeyW') setWalkMode(true);
    if (walkMode && e.code === 'KeyW') {
      const now = performance.now();
      if (now - lastWTapTime < 280) doubleTapSprint = true;
      lastWTapTime = now;
    }
    if (walkMode && (e.code === 'KeyS' || e.code === 'ArrowDown') && autoRun) {
      autoRun = false;
      syncWalkBadges(false);
    }
    keys[e.code] = true;
    if (e.key === 'Escape' && walkMode) {
      setWalkMode(false);
      return;
    }
    if (walkMode && (e.code === 'KeyQ' || e.code === 'Equal' || e.code === 'CapsLock')) {
      toggleAutoRun();
      return;
    }
    if (walkMode && e.code === 'Space') {
      e.preventDefault();
      triggerJump();
      return;
    }
    if ((e.key === 'v' || e.key === 'V') && walkMode) {
      toggleFirstPerson();
      return;
    }
    if (!walkMode && e.key === '0') {
      flyToCamera('plan3');
    } else if (!walkMode && e.key >= '1' && e.key <= '9') {
      flyToCamera(camKeys[parseInt(e.key, 10) - 1]);
    } else if (e.key === 'r' || e.key === 'R') {
      if (walkMode) setWalkMode(false);
      resetWalker();
      flyToCamera('hero');
    } else if (e.key === 'h' || e.key === 'H') {
      document.body.classList.toggle('ui-hidden');
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'KeyW') doubleTapSprint = false;
  });

  // Resize handler
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    updateLens();
    renderer.setPixelRatio(resolution());
    renderer.setSize(w, h);
    post.composer.setPixelRatio(renderer.getPixelRatio());
    post.resize(w, h);
  });

  setProgress(100, 'Ready.');

  // Render Loop
  const clock = new THREE.Timer();
  clock.connect(document);
  let lastRender = 0;
  let lastInput = 0;
  let lastShadow = 0;
  const markInput = () => { lastInput = performance.now(); };
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'input', 'resize']) {
    window.addEventListener(type, markInput, { passive: true });
  }
  renderer.shadowMap.autoUpdate = false;
  function animate(now = performance.now()) {
    requestAnimationFrame(animate);
    if (document.hidden) return;
    const idle = !walkMode && !autoOrbit && !camTransition.active && now - lastInput > 1200;
    if (idle && now - lastRender < (studioGround.visible ? 120 : 48)) return;
    lastRender = now;
    if (!lastShadow || now - lastShadow >= (idle ? 145 : 48) || now - lastInput < 50) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = now;
    }
    clock.update();
    const delta = Math.min(clock.getDelta(), 0.067);
    const elapsed = clock.getElapsed();

    // Hopping affects the avatar and view only, never door sensors or floors.
    if (walkMode) player.root.position.y = baseFloorY;
    building.update(delta, elapsed, walkMode ? player.root.position : null);
    let moveSpeed = 0;
    if (walkMode) {
      // ArrowLeft / ArrowRight smoothly rotate the direction of view
      const turnSpeed = 1.95;
      if (keys['ArrowLeft']) walkYaw += turnSpeed * delta;
      if (keys['ArrowRight']) walkYaw -= turnSpeed * delta;

      let forwardInput = joyY;
      let strafeInput = joyX;
      if (keys['KeyW'] || keys['ArrowUp']) forwardInput += 1;
      if (keys['KeyS'] || keys['ArrowDown']) forwardInput -= 1;
      if (keys['KeyA']) strafeInput -= 1;
      if (keys['KeyD']) strafeInput += 1;
      if (autoRun && Math.abs(forwardInput) < 0.05) forwardInput = 1;

      const joyMag = Math.hypot(joyX, joyY);
      const sprint = Boolean(
        keys['ShiftLeft'] || keys['ShiftRight'] ||
        doubleTapSprint || touchSprint ||
        joyMag > 0.82
      );
      syncWalkBadges(sprint);
      const targetSpeed = sprint ? 3.85 : 1.82;

      const fwdX = Math.sin(walkYaw);
      const fwdZ = Math.cos(walkYaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;

      let wishX = fwdX * forwardInput + rightX * strafeInput;
      let wishZ = fwdZ * forwardInput + rightZ * strafeInput;
      const wishLen = Math.hypot(wishX, wishZ);
      if (wishLen > 0.05) {
        const throttle = Math.min(1, wishLen);
        wishX /= wishLen;
        wishZ /= wishLen;
        walkVelocity.x = THREE.MathUtils.lerp(walkVelocity.x, wishX * targetSpeed * throttle, Math.min(1, delta * 12));
        walkVelocity.z = THREE.MathUtils.lerp(walkVelocity.z, wishZ * targetSpeed * throttle, Math.min(1, delta * 12));
        const targetRot = Math.atan2(walkVelocity.x, walkVelocity.z);
        let diff = targetRot - player.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.root.rotation.y += diff * Math.min(1, delta * 14);
      } else {
        walkVelocity.x = THREE.MathUtils.lerp(walkVelocity.x, 0, Math.min(1, delta * 12));
        walkVelocity.z = THREE.MathUtils.lerp(walkVelocity.z, 0, Math.min(1, delta * 12));
        // Always turn the character smoothly to face the current view direction
        let diff = walkYaw - player.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.root.rotation.y += diff * Math.min(1, delta * 10);
      }

      // Cosmetic jump arc while keeping physics grounded
      if (hopOffset > 0 || hopVel > 0) {
        hopVel -= 15.5 * delta;
        hopOffset += hopVel * delta;
        if (hopOffset <= 0) {
          hopOffset = 0;
          hopVel = 0;
        }
      }

      const pos = player.root.position;
      const x = pos.x, z = pos.z;
      world.syncDoors();
      world.move(pos, walkVelocity.x * delta, walkVelocity.z * delta);
      baseFloorY = pos.y;
      moveSpeed = Math.hypot(pos.x - x, pos.z - z) / Math.max(0.001, delta);
      pos.y = baseFloorY + hopOffset;
      player.updateAnimation(delta, moveSpeed, elapsed);
      updateWalkCamera(moveSpeed, elapsed, delta, sprint);
    } else {
      if (camTransition.active) {
        camTransition.t += delta / camTransition.duration;
        const p = Math.min(camTransition.t, 1);
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
        controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, ease);
        if (p >= 1) camTransition.active = false;
      }
      controls.update();
      player.updateAnimation(delta, 0, elapsed);
    }

    env.update(elapsed);

    particles.update(elapsed, delta);
    post.update(elapsed);

    if (usePostProcessing) {
      post.composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  animate();
  hideLoader();
}

init().catch((err) => {
  console.error('Initialization error:', err);
  if (loaderStatus) {
    loaderStatus.textContent = 'WebGL Error: ' + err.message;
  }
});
