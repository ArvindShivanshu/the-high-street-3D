import * as THREE from 'three';

export const MOODS = {
  dusk: {
    label: 'Blue Hour Dusk',
    zenith: '#315584',
    mid: '#748ab3',
    horizon: '#ecbfac',
    sunColor: '#ffbe8a',
    sunGlow: 0.42,
    sunDir: new THREE.Vector3(0.68, 0.14, -0.72).normalize(),
    hemiSky: '#ccdafa',
    hemiGround: '#a2998f',
    hemiIntensity: 1.04,
    dirColor: '#ffc89c',
    dirIntensity: 1.55,
    fillColor: '#e3eaff',
    fillIntensity: 0.86,
    fogColor: '#929aa7',
    fogDensity: 0.0055,
    envIntensity: 0.62,
    interiorEmissive: 1.35,
    signEmissive: 1.18,
    exposure: 1.05,
    bloom: 0.13,
    particleColor: '#ffdba8',
    particleOpacity: 0.75,
  },
  golden: {
    label: 'Golden Hour',
    zenith: '#284a80',
    mid: '#6d7fa3',
    horizon: '#f5a562',
    sunColor: '#ffd08f',
    sunGlow: 0.75,
    sunDir: new THREE.Vector3(-0.72, 0.22, 0.65).normalize(),
    hemiSky: '#a8b8d8',
    hemiGround: '#59422e',
    hemiIntensity: 0.85,
    dirColor: '#ffbf7a',
    dirIntensity: 2.65,
    fillColor: '#7aa0d8',
    fillIntensity: 0.5,
    fogColor: '#7a6f75',
    fogDensity: 0.0052,
    envIntensity: 1.15,
    interiorEmissive: 0.85,
    signEmissive: 1.15,
    exposure: 1.02,
    bloom: 0.26,
    particleColor: '#ffe4b5',
    particleOpacity: 0.82,
  },
  day: {
    label: 'Crisp Daylight',
    zenith: '#386db5',
    mid: '#7ca8dc',
    horizon: '#dbe6f2',
    sunColor: '#fff5e4',
    sunGlow: 0.35,
    sunDir: new THREE.Vector3(0.45, 0.72, 0.52).normalize(),
    hemiSky: '#d4e4f7',
    hemiGround: '#78726a',
    hemiIntensity: 1.15,
    dirColor: '#fff7e8',
    dirIntensity: 2.95,
    fillColor: '#9ab9e0',
    fillIntensity: 0.65,
    fogColor: '#c9d7e6',
    fogDensity: 0.0038,
    envIntensity: 1.28,
    interiorEmissive: 0.45,
    signEmissive: 0.45,
    exposure: 0.96,
    bloom: 0.14,
    particleColor: '#ffffff',
    particleOpacity: 0.32,
  },
  night: {
    label: 'Midnight Blue',
    zenith: '#070b14',
    mid: '#101a2e',
    horizon: '#20304f',
    sunColor: '#5c7fb8',
    sunGlow: 0.18,
    sunDir: new THREE.Vector3(-0.55, 0.42, -0.7).normalize(),
    hemiSky: '#2e456e',
    hemiGround: '#1a1714',
    hemiIntensity: 0.45,
    dirColor: '#8aaad8',
    dirIntensity: 0.85,
    fillColor: '#4c6594',
    fillIntensity: 0.35,
    fogColor: '#0e1524',
    fogDensity: 0.0085,
    envIntensity: 0.62,
    interiorEmissive: 1.85,
    signEmissive: 2.45,
    exposure: 1.12,
    bloom: 0.46,
    particleColor: '#ffd494',
    particleOpacity: 0.88,
  },
};

export function createEnvironment(renderer, scene) {
  // Custom GLSL atmospheric sky dome with soft cloud bands & glowing horizon
  const skyGeo = new THREE.SphereGeometry(240, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(MOODS.dusk.zenith) },
      uMid: { value: new THREE.Color(MOODS.dusk.mid) },
      uHorizon: { value: new THREE.Color(MOODS.dusk.horizon) },
      uSunColor: { value: new THREE.Color(MOODS.dusk.sunColor) },
      uSunDir: { value: MOODS.dusk.sunDir.clone() },
      uSunGlow: { value: MOODS.dusk.sunGlow },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uSunGlow;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p *= 2.02;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.21, h));
        col = mix(col, uZenith, smoothstep(0.15, 0.53, h));

        // Soft drifting sunset clouds near the horizon
        if (dir.y > 0.01) {
          vec2 uv = dir.xz / (dir.y + 0.16);
          float cl = fbm(uv * vec2(2.5, 5.0) + vec2(uTime * 0.008, -uTime * 0.003));
          float cloudMask = smoothstep(0.46, 0.78, cl) * smoothstep(0.02, 0.2, h) * (1.0 - smoothstep(0.32, 0.75, h));
          vec3 cloudTint = mix(uMid * 1.12, uSunColor, 0.48 * uSunGlow);
          col = mix(col, cloudTint, cloudMask * 0.68);
        }

        // Horizon solar scatter
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 7.0) * 0.52 * uSunGlow;
        col += uSunColor * pow(sunAmt, 42.0) * 0.7 * uSunGlow;

        // Ground bounce fade below horizon
        if (dir.y < 0.0) {
          col = mix(uHorizon, uZenith * 0.28, clamp(-dir.y * 2.8, 0.0, 1.0));
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Lights
  const hemiLight = new THREE.HemisphereLight(
    MOODS.dusk.hemiSky,
    MOODS.dusk.hemiGround,
    MOODS.dusk.hemiIntensity
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(MOODS.dusk.dirColor, MOODS.dusk.dirIntensity);
  keyLight.position.copy(MOODS.dusk.sunDir).multiplyScalar(38);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 90;
  const d = 15;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.035;
  keyLight.shadow.radius = 2.4; // Soft PCF shadows
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(MOODS.dusk.fillColor, MOODS.dusk.fillIntensity);
  fillLight.position.set(-22, 16, 22);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight('#a8c4ef', 0.35);
  rimLight.position.set(16, 12, -26);
  scene.add(rimLight);

  // PMREM generator for real HDRI-like PBR reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envRT = null;

  const envScene = new THREE.Scene();
  const envSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), skyMat.clone());
  envScene.add(envSkyMesh);

  // Warm ground bounce card & storefront glow cards in PMREM scene so metallic/glass PBR catches realistic warm highlights
  const groundBounce = new THREE.Mesh(
    new THREE.CircleGeometry(30, 32),
    new THREE.MeshBasicMaterial({ color: '#3b3732' })
  );
  groundBounce.rotation.x = -Math.PI / 2;
  groundBounce.position.y = -4;
  envScene.add(groundBounce);

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: '#ffcf91' })
  );
  warmPanel.position.set(0, 2.5, 16);
  warmPanel.rotation.y = Math.PI;
  envScene.add(warmPanel);

  function rebuildPMREM(mood) {
    envSkyMesh.material.uniforms.uZenith.value.set(mood.zenith);
    envSkyMesh.material.uniforms.uMid.value.set(mood.mid);
    envSkyMesh.material.uniforms.uHorizon.value.set(mood.horizon);
    envSkyMesh.material.uniforms.uSunColor.value.set(mood.sunColor);
    envSkyMesh.material.uniforms.uSunDir.value.copy(mood.sunDir);
    envSkyMesh.material.uniforms.uSunGlow.value = mood.sunGlow;
    warmPanel.material.color.set(mood.interiorEmissive > 0.7 ? '#ffcf91' : '#fff3e0');

    try {
      const prev = envRT;
      envRT = pmrem.fromScene(envScene, 0.035);
      scene.environment = envRT.texture;
      if ('environmentIntensity' in scene) {
        scene.environmentIntensity = mood.envIntensity;
      }
      if (prev) prev.dispose();
    } catch (err) {
      console.warn('PMREM generation skipped:', err);
    }
  }

  scene.fog = new THREE.FogExp2(MOODS.dusk.fogColor, MOODS.dusk.fogDensity);

  function applyMood(key) {
    const mood = MOODS[key] || MOODS.dusk;
    skyMat.uniforms.uZenith.value.set(mood.zenith);
    skyMat.uniforms.uMid.value.set(mood.mid);
    skyMat.uniforms.uHorizon.value.set(mood.horizon);
    skyMat.uniforms.uSunColor.value.set(mood.sunColor);
    skyMat.uniforms.uSunDir.value.copy(mood.sunDir);
    skyMat.uniforms.uSunGlow.value = mood.sunGlow;

    hemiLight.color.set(mood.hemiSky);
    hemiLight.groundColor.set(mood.hemiGround);
    hemiLight.intensity = mood.hemiIntensity;

    keyLight.color.set(mood.dirColor);
    keyLight.intensity = mood.dirIntensity;
    keyLight.position.copy(mood.sunDir).multiplyScalar(38);

    fillLight.color.set(mood.fillColor);
    fillLight.intensity = mood.fillIntensity;

    scene.fog.color.set(mood.fogColor);
    scene.fog.density = mood.fogDensity;

    rebuildPMREM(mood);
    return mood;
  }



  return {
    skyMat, skyDome,
    keyLight,
    hemiLight,
    applyMood,
    update(elapsed) {
      skyMat.uniforms.uTime.value = elapsed;
    },
    dispose() {
      if (envRT) envRT.dispose();
      pmrem.dispose();
    },
  };
}
