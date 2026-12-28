import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const LUT_PRESETS = {
  dusk_cinema: {
    label: 'Dusk Cinema',
    saturation: 0.97,
    contrast: 1.018,
    temperature: 0.04,
    tint: 0.01,
    vignette: 0.16,
    lift: new THREE.Vector3(0.005, 0.007, 0.011), // cool blue shadows
    gain: new THREE.Vector3(1.04, 1.0, 0.96),   // warm highlights
  },
  natural: {
    label: 'Natural PBR',
    saturation: 1.0,
    contrast: 1.0,
    temperature: 0.0,
    tint: 0.0,
    vignette: 0.14,
    lift: new THREE.Vector3(0.0, 0.0, 0.0),
    gain: new THREE.Vector3(1.0, 1.0, 1.0),
  },
  warm_editorial: {
    label: 'Warm Editorial',
    saturation: 1.12,
    contrast: 1.09,
    temperature: 0.11,
    tint: 0.02,
    vignette: 0.36,
    lift: new THREE.Vector3(0.015, 0.008, 0.0),
    gain: new THREE.Vector3(1.07, 1.02, 0.92),
  },
  crisp_arch: {
    label: 'Crisp Arch',
    saturation: 0.96,
    contrast: 1.12,
    temperature: -0.05,
    tint: 0.0,
    vignette: 0.22,
    lift: new THREE.Vector3(-0.008, -0.004, 0.012),
    gain: new THREE.Vector3(0.98, 1.0, 1.04),
  },
};

const ColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.06 },
    uTemperature: { value: 0.04 },
    uTint: { value: 0.01 },
    uVignette: { value: 0.32 },
    uLift: { value: new THREE.Vector3(0.005, 0.007, 0.011) },
    uGain: { value: new THREE.Vector3(1.04, 1.0, 0.96) },
    uGrain: { value: 0.004 },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uTemperature;
    uniform float uTint;
    uniform float uVignette;
    uniform vec3 uLift;
    uniform vec3 uGain;
    uniform float uGrain;
    uniform float uTime;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      float dist = length(vUv - 0.5);
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // White balance temperature & tint
      col.r += uTemperature * 0.16;
      col.b -= uTemperature * 0.16;
      col.g += uTint * 0.1;

      // Lift / Gain cinematic balance
      col = max(col + uLift * (1.0 - clamp(col, 0.0, 1.0)), 0.0);
      col *= uGain;

      // Contrast around mid-grey
      col = (col - 0.5) * uContrast + 0.5;

      // Saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Soft cinematic vignette
      float vig = 1.0 - smoothstep(0.25, 0.95, dist * (1.0 + uVignette * 0.65));
      col *= mix(1.0 - uVignette, 1.0, vig);

      // Very subtle organic film grain
      float g = (rand(vUv + fract(uTime * 0.13)) - 0.5) * uGrain;
      col = max(col + g, 0.0);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createPostProcessing(renderer, scene, camera) {
  const width = window.innerWidth;
  const height = window.innerHeight;

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.34, // strength
    0.58, // radius
    1.24  // threshold so only LEDs, sign, and highlights bloom softly
  );
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(ColorGradeShader);
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass); composer.addPass(new FXAAPass());

  function applyLUT(key) {
    const p = LUT_PRESETS[key] || LUT_PRESETS.dusk_cinema;
    gradePass.uniforms.uSaturation.value = p.saturation;
    gradePass.uniforms.uContrast.value = p.contrast;
    gradePass.uniforms.uTemperature.value = p.temperature;
    gradePass.uniforms.uTint.value = p.tint;
    gradePass.uniforms.uVignette.value = p.vignette;
    gradePass.uniforms.uLift.value.copy(p.lift);
    gradePass.uniforms.uGain.value.copy(p.gain);
    return p;
  }

  function resize(w, h) {
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
  }

  return {
    composer,
    bloomPass,
    gradePass,
    applyLUT,
    resize,
    update(elapsed) {
      gradePass.uniforms.uTime.value = elapsed;
    },
  };
}
