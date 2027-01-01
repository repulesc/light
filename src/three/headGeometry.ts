import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';

export interface HeadAssembly {
  root: THREE.Group;
  setGlassesVisible: (visible: boolean) => void;
  updateCatchlights: (sceneCfg: SceneConfig, evalRes: SceneEvaluation) => void;
  dispose: () => void;
}

const MAX_CATCHLIGHT_SOURCES = 4;

// Verified output metrics from MakeHuman hm08 CC0 Bust Compiler (build_bust.py)
const EYE_HALF_SEP = 0.02952;
const EYE_Z = 0.0718;
const EYE_RADIUS = 0.0133;

/**
 * Creates a high-precision front-projected portrait eye texture:
 * muted warm sclera with natural corner shading, curved upper-eyelid occlusion,
 * dark limbal ring, fibrous slate-hazel iris, and velvety deep pupil.
 * Paired with planar +Z UVs so there is ZERO pole pinching at the pupil.
 */
function createEyeTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const rSphere = size / 2;

  // Muted warm sclera (never glows artificial white)
  const scleraGrad = ctx.createRadialGradient(cx, cy, rSphere * 0.14, cx, cy, rSphere);
  scleraGrad.addColorStop(0, '#d2cac1');
  scleraGrad.addColorStop(0.50, '#c4bbb1');
  scleraGrad.addColorStop(0.76, '#a49990');
  scleraGrad.addColorStop(1, '#756b64');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle sclera vascular warmth at outer corners
  for (const dir of [-1, 1]) {
    const corner = ctx.createRadialGradient(
      cx + dir * rSphere * 0.72,
      cy,
      rSphere * 0.04,
      cx + dir * rSphere * 0.72,
      cy,
      rSphere * 0.42,
    );
    corner.addColorStop(0, 'rgba(130, 96, 90, 0.24)');
    corner.addColorStop(1, 'rgba(130, 96, 90, 0)');
    ctx.fillStyle = corner;
    ctx.fillRect(0, 0, size, size);
  }

  // Human iris diameter ~11.4 mm on ~26-27 mm cornea fit
  const irisR = rSphere * 0.445;
  const pupilR = rSphere * 0.178;

  // Soft corneal edge transition into sclera
  const rimGrad = ctx.createRadialGradient(cx, cy, irisR * 0.88, cx, cy, irisR * 1.09);
  rimGrad.addColorStop(0, 'rgba(16, 20, 24, 0.94)');
  rimGrad.addColorStop(0.55, 'rgba(30, 35, 38, 0.42)');
  rimGrad.addColorStop(1, 'rgba(30, 35, 38, 0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 1.09, 0, Math.PI * 2);
  ctx.fill();

  // Dark slate-hazel iris base (deep tone so catchlights & caustics read authentically)
  const irisGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.9, cx, cy, irisR);
  irisGrad.addColorStop(0, '#4c463d');
  irisGrad.addColorStop(0.24, '#3f4746');
  irisGrad.addColorStop(0.72, '#273138');
  irisGrad.addColorStop(0.92, '#141a20');
  irisGrad.addColorStop(1, '#0d1216');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris crypts / stroma fibers
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const wobble = Math.sin(i * 7.3) * 0.028;
    const lenInner = pupilR * (1.06 + 0.10 * Math.sin(i * 5.1));
    const lenOuter = irisR * (0.85 + 0.09 * Math.cos(i * 3.7));
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(148, 152, 138, 0.16)'
        : i % 2 === 0
          ? 'rgba(92, 108, 112, 0.15)'
          : 'rgba(14, 18, 22, 0.28)';
    ctx.lineWidth = i % 4 === 0 ? 1.9 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * lenInner, Math.sin(a) * lenInner);
    ctx.lineTo(Math.cos(a + wobble) * lenOuter, Math.sin(a + wobble) * lenOuter);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp limbal ring
  ctx.strokeStyle = 'rgba(10, 14, 18, 0.80)';
  ctx.lineWidth = rSphere * 0.036;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.985, 0, Math.PI * 2);
  ctx.stroke();

  // Deep velvety pupil
  const pupGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, pupilR * 1.12);
  pupGrad.addColorStop(0, '#020304');
  pupGrad.addColorStop(0.84, '#040507');
  pupGrad.addColorStop(1, 'rgba(4, 5, 7, 0)');
  ctx.fillStyle = pupGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, pupilR * 1.12, 0, Math.PI * 2);
  ctx.fill();

  // Curved natural upper-eyelid cast shadow (top ~28% of sclera & upper iris)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.clip();
  const upperLid = ctx.createRadialGradient(cx, cy + rSphere * 0.34, rSphere * 0.38, cx, cy - rSphere * 0.42, rSphere * 1.05);
  upperLid.addColorStop(0, 'rgba(20, 16, 14, 0)');
  upperLid.addColorStop(0.62, 'rgba(20, 16, 14, 0.14)');
  upperLid.addColorStop(0.80, 'rgba(18, 14, 12, 0.46)');
  upperLid.addColorStop(1, 'rgba(16, 12, 10, 0.72)');
  ctx.fillStyle = upperLid;
  ctx.fillRect(0, 0, size, cy + rSphere * 0.05);

  // Subtle lower-lid contact rim shadow
  const lowerLid = ctx.createLinearGradient(0, cy + rSphere * 0.25, 0, size);
  lowerLid.addColorStop(0, 'rgba(18, 14, 12, 0)');
  lowerLid.addColorStop(0.55, 'rgba(18, 14, 12, 0.16)');
  lowerLid.addColorStop(1, 'rgba(18, 14, 12, 0.48)');
  ctx.fillStyle = lowerLid;
  ctx.fillRect(0, cy + rSphere * 0.25, size, size);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates an eye sphere with planar front (+Z) UVs so iris/pupil never pinch at poles.
 */
function createPlanarEyeGeometry(radius: number): THREE.SphereGeometry {
  const geom = new THREE.SphereGeometry(radius, 48, 36);
  const pos = geom.getAttribute('position');
  const uv = geom.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z >= -radius * 0.15) {
      uv.setXY(i, 0.5 + x / (radius * 2), 0.5 + y / (radius * 2));
    } else {
      uv.setXY(i, 0.04, 0.04);
    }
  }
  uv.needsUpdate = true;
  return geom;
}

const CATCHLIGHT_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalNormal;
  void main() {
    vLocalNormal = normalize(normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CATCHLIGHT_FRAG = /* glsl */ `
  uniform int uCount;
  uniform vec3 uPos[${MAX_CATCHLIGHT_SOURCES}];
  uniform vec3 uColor[${MAX_CATCHLIGHT_SOURCES}];
  uniform float uAngRad[${MAX_CATCHLIGHT_SOURCES}];
  uniform float uShape[${MAX_CATCHLIGHT_SOURCES}];
  uniform float uIntensity[${MAX_CATCHLIGHT_SOURCES}];
  uniform vec3 uWinRight[${MAX_CATCHLIGHT_SOURCES}];
  uniform vec3 uWinUp[${MAX_CATCHLIGHT_SOURCES}];
  uniform vec2 uWinHalf[${MAX_CATCHLIGHT_SOURCES}];
  uniform vec3 uKeyDir;
  uniform float uHasKey;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalNormal;

  void main() {
    vec3 lN = normalize(vLocalNormal);
    float corneaMask = smoothstep(0.38, 0.60, lN.z);
    if (corneaMask <= 0.001) discard;

    // Curved upper-eyelid & lower-eyelid occlusion across the corneal dome
    float lidCurve = 0.24 - 0.18 * lN.x * lN.x;
    float upperLidClip = 1.0 - smoothstep(lidCurve - 0.04, lidCurve + 0.08, lN.y);
    float lowerLidClip = smoothstep(-0.34, -0.22, lN.y);
    float lidMask = upperLidClip * lowerLidClip;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, N);
    float ndotv = max(dot(N, V), 0.0);

    // Physical Schlick Fresnel (cornea F0 = 0.032)
    float fresnel = 0.032 + 0.968 * pow(1.0 - ndotv, 5.0);
    float reflBoost = 0.34 + 0.66 * pow(1.0 - ndotv, 3.0);

    vec3 col = vec3(0.0);

    // Subtle dim room/horizon sheen across wet corneal dome so dark eyes still read alive
    float skyBias = smoothstep(-0.2, 0.65, R.y);
    vec3 envSheen = mix(vec3(0.015, 0.015, 0.018), vec3(0.085, 0.095, 0.115), skyBias);
    col += envSheen * fresnel * 1.45 * lidMask;

    // Opposite-side warm internal iris caustic crescent (real concave cornea focusing!)
    if (uHasKey > 0.5) {
      float radial = length(lN.xy);
      float irisRing = smoothstep(0.15, 0.24, radial) * (1.0 - smoothstep(0.36, 0.46, radial));
      vec2 key2D = normalize(vec2(uKeyDir.x, uKeyDir.y) + vec2(0.0001));
      vec2 p2D = normalize(lN.xy + vec2(0.0001));
      float opp = max(0.0, dot(p2D, -key2D));
      float caustic = irisRing * pow(opp, 2.4) * smoothstep(0.75, 0.92, lN.z) * 0.22;
      col += vec3(0.55, 0.46, 0.34) * caustic * lidMask;
    }

    for (int i = 0; i < ${MAX_CATCHLIGHT_SOURCES}; i++) {
      if (i >= uCount) break;
      vec3 toL = uPos[i] - vWorldPos;
      float d = length(toL);
      vec3 L = toL / max(d, 0.001);

      // Physical brow-ridge & upper-lid occlusion above ~40-52 deg overhead
      float elev = asin(clamp(L.y, -1.0, 1.0));
      float browMask = 1.0 - smoothstep(0.68, 0.92, elev);

      float hit = 0.0;
      if (uShape[i] < 0.5) {
        // Round direct strobe / diffuser / compact flash catchlight
        float ang = acos(clamp(dot(R, L), -1.0, 1.0));
        float r = clamp(uAngRad[i] * 0.52, 0.042, 0.38);
        hit = 1.0 - smoothstep(r * 0.72, r * 1.06, ang);
      } else if (uShape[i] < 1.5) {
        // Perspective-projected rectangular window reflection via ray-plane intersection
        vec3 winN = normalize(cross(uWinRight[i], uWinUp[i]));
        if (dot(winN, vWorldPos - uPos[i]) < 0.0) winN = -winN;
        float denom = dot(R, winN);
        if (abs(denom) > 0.001) {
          float t = dot(uPos[i] - vWorldPos, winN) / denom;
          if (t > 0.05) {
            vec3 p = vWorldPos + R * t;
            vec3 rel = p - uPos[i];
            float u = abs(dot(rel, uWinRight[i])) / max(uWinHalf[i].x, 0.05);
            float v = abs(dot(rel, uWinUp[i])) / max(uWinHalf[i].y, 0.05);
            float rectHit = (1.0 - smoothstep(0.84, 1.04, u)) * (1.0 - smoothstep(0.84, 1.04, v));
            // Subtle dark window mullion cross-bar for unmistakable realistic window reflection
            float mullion = smoothstep(0.018, 0.055, u) * smoothstep(0.018, 0.055, v);
            hit = rectHit * mix(0.45, 1.0, mullion);
          }
        }
      } else {
        // Soft virtual wall/ceiling bounce patch (wider Gaussian-feathered arc)
        float ang = acos(clamp(dot(R, L), -1.0, 1.0));
        float r = clamp(uAngRad[i] * 0.62, 0.13, 0.52);
        hit = exp(-pow(ang / max(r, 0.01), 2.15)) * 0.85;
      }

      col += uColor[i] * hit * uIntensity[i] * browMask * reflBoost * lidMask;
    }

    vec3 outCol = col * corneaMask;
    float peak = max(outCol.r, max(outCol.g, outCol.b));
    if (peak <= 0.004) discard;
    gl_FragColor = vec4(outCol, 1.0);
  }
`;

/**
 * Loads the MakeHuman hm08 CC0 portrait bust (`./models/bust.glb`) with baked 256-ray
 * vertex ambient occlusion (`COLOR_0`), warm gallery clay + subsurface terminator scatter,
 * custom planar-UV eyes, and a physical wet-cornea catchlight & caustic shader.
 * Eye midpoint is aligned to local (0, 0, +0.072).
 */
export function createPortraitBust(onLoaded?: () => void): HeadAssembly {
  const root = new THREE.Group();
  root.name = 'PortraitBust';

  const disposables: Array<{ dispose: () => void }> = [];

  // Sleek gallery bust socle sitting cleanly beneath MakeHuman bust sternum (y_min = -0.3582)
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x16161b,
    roughness: 0.72,
    metalness: 0.12,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x222228,
    roughness: 0.52,
    metalness: 0.28,
  });
  disposables.push(plinthMat, collarMat);

  // Recessed inner support stem tucked cleanly inside flat museum bust base
  const stemGeom = new THREE.CylinderGeometry(0.044, 0.048, 0.14, 40);
  const stem = new THREE.Mesh(stemGeom, collarMat);
  stem.position.set(0, -0.345, -0.016);
  stem.castShadow = true;
  stem.receiveShadow = true;

  const collarGeom = new THREE.CylinderGeometry(0.072, 0.080, 0.026, 48);
  const collar = new THREE.Mesh(collarGeom, collarMat);
  collar.position.set(0, -0.425, -0.016);
  collar.castShadow = true;
  collar.receiveShadow = true;

  const columnGeom = new THREE.CylinderGeometry(0.058, 0.066, 1.50, 36);
  const column = new THREE.Mesh(columnGeom, plinthMat);
  column.position.set(0, -1.185, -0.016);
  column.receiveShadow = true;

  root.add(stem, collar, column);
  disposables.push(stemGeom, collarGeom, columnGeom);

  // High-precision optical eyeballs + additive wet-cornea catchlight shells
  const eyeTex = createEyeTexture();
  const eyeGeom = createPlanarEyeGeometry(EYE_RADIUS);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.20,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.04,
  });
  const corneaGeom = new THREE.SphereGeometry(EYE_RADIUS + 0.00022, 48, 36);
  const catchlightUniforms = {
    uCount: { value: 0 },
    uPos: {
      value: Array.from({ length: MAX_CATCHLIGHT_SOURCES }, () => new THREE.Vector3()),
    },
    uColor: {
      value: Array.from({ length: MAX_CATCHLIGHT_SOURCES }, () => new THREE.Color(0xffffff)),
    },
    uAngRad: { value: new Float32Array(MAX_CATCHLIGHT_SOURCES) },
    uShape: { value: new Float32Array(MAX_CATCHLIGHT_SOURCES) },
    uIntensity: { value: new Float32Array(MAX_CATCHLIGHT_SOURCES) },
    uWinRight: {
      value: Array.from({ length: MAX_CATCHLIGHT_SOURCES }, () => new THREE.Vector3(1, 0, 0)),
    },
    uWinUp: {
      value: Array.from({ length: MAX_CATCHLIGHT_SOURCES }, () => new THREE.Vector3(0, 1, 0)),
    },
    uWinHalf: {
      value: Array.from({ length: MAX_CATCHLIGHT_SOURCES }, () => new THREE.Vector2(0.5, 0.5)),
    },
    uKeyDir: { value: new THREE.Vector3(-0.5, 0.4, 0.7).normalize() },
    uHasKey: { value: 0.0 },
  };
  const corneaMat = new THREE.ShaderMaterial({
    vertexShader: CATCHLIGHT_VERT,
    fragmentShader: CATCHLIGHT_FRAG,
    uniforms: catchlightUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(eyeTex, eyeGeom, eyeMat, corneaGeom, corneaMat);

  for (const ex of [-EYE_HALF_SEP, EYE_HALF_SEP]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.0, EYE_Z);
    const ball = new THREE.Mesh(eyeGeom, eyeMat);
    ball.castShadow = false;
    ball.receiveShadow = true;
    const cornea = new THREE.Mesh(corneaGeom, corneaMat);
    cornea.castShadow = false;
    cornea.receiveShadow = false;
    cornea.renderOrder = 3;
    eyeGroup.add(ball, cornea);
    root.add(eyeGroup);
  }

  // Eyeglasses fitted precisely to MakeHuman hm08 nose bridge (max z = 0.1037) and eye planes
  const glassesGroup = new THREE.Group();
  glassesGroup.name = 'Eyeglasses';

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x18181d,
    roughness: 0.34,
    metalness: 0.65,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce7f5,
    transparent: true,
    opacity: 0.13,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    depthWrite: false,
  });
  disposables.push(frameMat, lensMat);

  const rimGeom = new THREE.TorusGeometry(0.0215, 0.0016, 12, 36);
  rimGeom.scale(1.12, 0.88, 1.0);
  const lensGeom = new THREE.CircleGeometry(0.0208, 32);
  lensGeom.scale(1.12, 0.88, 1.0);
  const bridgeGeom = new THREE.CylinderGeometry(0.0014, 0.0014, 0.015, 10);
  bridgeGeom.rotateZ(Math.PI / 2);
  const templeGeom = new THREE.CylinderGeometry(0.0012, 0.0012, 0.128, 10);
  templeGeom.rotateX(Math.PI / 2);
  disposables.push(rimGeom, lensGeom, bridgeGeom, templeGeom);

  const leftGlass = new THREE.Group();
  leftGlass.position.set(-0.0295, -0.001, 0.109);
  leftGlass.rotation.set(0.06, -0.087, 0);
  leftGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const rightGlass = new THREE.Group();
  rightGlass.position.set(0.0295, -0.001, 0.109);
  rightGlass.rotation.set(0.06, 0.087, 0);
  rightGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const bridge = new THREE.Mesh(bridgeGeom, frameMat);
  bridge.position.set(0, 0.004, 0.111);

  const templeL = new THREE.Mesh(templeGeom, frameMat);
  templeL.position.set(-0.059, 0.002, 0.047);
  templeL.rotation.y = -0.10;
  const templeR = templeL.clone();
  templeR.position.x = 0.059;
  templeR.rotation.y = 0.10;

  glassesGroup.add(leftGlass, rightGlass, bridge, templeL, templeR);
  glassesGroup.visible = false;
  root.add(glassesGroup);

  // Warm gallery clay with raytraced cavity AO (baked in COLOR_0) & subtle subsurface terminator scatter
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9b9a9,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.20,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xdca58d),
    vertexColors: false,
  });
  skinMat.customProgramCacheKey = () => 'light-v4-bust-ao-sss';
  skinMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 color;
varying float vBustAo;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vBustAo = color.r;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vBustAo;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
{
  float ao = clamp(vBustAo, 0.02, 1.0);
  // Darken ambient & bounce lights deeply inside nostrils, ear concha, eyelid rims
  reflectedLight.indirectDiffuse *= mix(0.05, 1.0, ao);
  // Prevent unshadowed RectAreaLight and fill lights from lighting deep occluded cavities!
  float cavityDirect = smoothstep(0.05, 0.36, ao);
  reflectedLight.directDiffuse *= mix(0.05, 1.0, cavityDirect);
  reflectedLight.directSpecular *= cavityDirect;
  // Subtle warm subsurface terminator wrap across soft shadow boundaries
  float directLum = dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722));
  float sssBand = smoothstep(0.015, 0.14, directLum) * (1.0 - smoothstep(0.18, 0.55, directLum));
  reflectedLight.directDiffuse += vec3(0.09, 0.036, 0.022) * sssBand * cavityDirect;
}`,
      );
  };
  disposables.push(skinMat);

  let disposed = false;

  const loadBust = async () => {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync('./models/bust.glb');
      if (disposed) return;

      const model = gltf.scene;
      model.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.geometry) {
          disposables.push(obj.geometry);
        }
        obj.material = skinMat;
        obj.castShadow = true;
        obj.receiveShadow = true;
      });

      root.add(model);
      onLoaded?.();
    } catch (err) {
      console.error('Failed to load bust.glb:', err);
    }
  };

  void loadBust();

  const updateCatchlights = (sceneCfg: SceneConfig, evalRes: SceneEvaluation) => {
    let idx = 0;
    let hasKey = false;
    const headWorldY = evalRes.eyeHeightM;

    // 1. Active strobes
    for (const lt of evalRes.lights) {
      if (!lt.enabled || idx >= MAX_CATCHLIGHT_SOURCES) continue;
      catchlightUniforms.uPos.value[idx].set(
        lt.effectivePos.x,
        lt.effectivePos.y,
        lt.effectivePos.z,
      );
      catchlightUniforms.uColor.value[idx].set(lt.colorHex);
      catchlightUniforms.uAngRad.value[idx] = (lt.apparentAngleDeg * Math.PI) / 180;
      catchlightUniforms.uShape.value[idx] = lt.bounce ? 2.0 : 0.0;
      const rel = Math.min(1.45, Math.max(0.35, Math.pow(2, lt.powerOffsetEv * 0.35)));
      catchlightUniforms.uIntensity.value[idx] = (lt.bounce ? 0.92 : 1.38) * rel;
      if (!hasKey) {
        catchlightUniforms.uKeyDir.value
          .set(lt.effectivePos.x, lt.effectivePos.y - headWorldY, lt.effectivePos.z - EYE_Z)
          .normalize();
        hasKey = true;
      }
      idx++;
    }

    // 2. Active window (crisp perspective rectangular corneal reflection with mullion hint)
    if (evalRes.window?.enabled && idx < MAX_CATCHLIGHT_SOURCES) {
      const w = sceneCfg.window;
      const wp = evalRes.window.centerPos;
      catchlightUniforms.uPos.value[idx].set(wp.x, wp.y, wp.z);
      catchlightUniforms.uColor.value[idx].set(evalRes.window.colorHex);
      catchlightUniforms.uAngRad.value[idx] = (evalRes.window.apparentAngleDeg * Math.PI) / 180;
      catchlightUniforms.uShape.value[idx] = 1.0;
      catchlightUniforms.uIntensity.value[idx] =
        w.skyMode === 'direct-sun' ? 1.55 : w.skyMode === 'open-shade' ? 1.12 : 1.28;
      if (w.wall === 'left' || w.wall === 'right') {
        catchlightUniforms.uWinRight.value[idx].set(0, 0, 1);
      } else {
        catchlightUniforms.uWinRight.value[idx].set(1, 0, 0);
      }
      catchlightUniforms.uWinUp.value[idx].set(0, 1, 0);
      catchlightUniforms.uWinHalf.value[idx].set(w.widthM / 2, w.heightM / 2);
      if (!hasKey) {
        catchlightUniforms.uKeyDir.value
          .set(wp.x, wp.y - headWorldY, wp.z - EYE_Z)
          .normalize();
        hasKey = true;
      }
      idx++;
    }

    catchlightUniforms.uHasKey.value = hasKey ? 1.0 : 0.0;
    catchlightUniforms.uCount.value = idx;
  };

  return {
    root,
    setGlassesVisible: (visible: boolean) => {
      glassesGroup.visible = visible;
    },
    updateCatchlights,
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}
