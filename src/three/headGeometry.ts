import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';

export interface HeadAssembly {
  root: THREE.Group;
  setPose: (yawDeg: number, pitchDeg: number, rollDeg?: number) => void;
  updateCatchlights: (sceneCfg: SceneConfig, evalRes: SceneEvaluation) => void;
  dispose: () => void;
}

const MAX_CATCHLIGHT_SOURCES = 4;

// Verified output metrics from V5.1 Porcelain-Smooth Bust Compiler (build_v5_bust.py)
const EYE_HALF_SEP = 0.03107;
const EYE_Z = 0.072;
const EYE_RADIUS = 0.01199;
export const BUST_BASE_Y = -0.25302;
export const BUST_BASE_Z = -0.03845;

/**
 * High-precision front-projected portrait eye texture:
 * natural warm sclera with gentle corner shading, curved upper-eyelid shadow,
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

  // Natural balanced warm-neutral sclera (clean without looking glowing white)
  const scleraGrad = ctx.createRadialGradient(cx, cy, rSphere * 0.14, cx, cy, rSphere);
  scleraGrad.addColorStop(0, '#dcd5cc');
  scleraGrad.addColorStop(0.50, '#cec5bc');
  scleraGrad.addColorStop(0.76, '#afa59b');
  scleraGrad.addColorStop(1, '#7e746d');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle sclera warmth at outer corners
  for (const dir of [-1, 1]) {
    const corner = ctx.createRadialGradient(
      cx + dir * rSphere * 0.72,
      cy,
      rSphere * 0.04,
      cx + dir * rSphere * 0.72,
      cy,
      rSphere * 0.42,
    );
    corner.addColorStop(0, 'rgba(134, 98, 92, 0.22)');
    corner.addColorStop(1, 'rgba(134, 98, 92, 0)');
    ctx.fillStyle = corner;
    ctx.fillRect(0, 0, size, size);
  }

  // Balanced human iris proportions on 24 mm eyeball
  const irisR = rSphere * 0.44;
  const pupilR = rSphere * 0.175;

  // Soft corneal edge transition into sclera
  const rimGrad = ctx.createRadialGradient(cx, cy, irisR * 0.88, cx, cy, irisR * 1.10);
  rimGrad.addColorStop(0, 'rgba(16, 20, 24, 0.94)');
  rimGrad.addColorStop(0.55, 'rgba(30, 35, 38, 0.40)');
  rimGrad.addColorStop(1, 'rgba(30, 35, 38, 0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 1.10, 0, Math.PI * 2);
  ctx.fill();

  // Serene slate-hazel iris base
  const irisGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.9, cx, cy, irisR);
  irisGrad.addColorStop(0, '#5a5042');
  irisGrad.addColorStop(0.24, '#465252');
  irisGrad.addColorStop(0.70, '#2a363e');
  irisGrad.addColorStop(0.92, '#141b21');
  irisGrad.addColorStop(1, '#0d1216');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris stroma fibers
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const wobble = Math.sin(i * 7.3) * 0.028;
    const lenInner = pupilR * (1.06 + 0.10 * Math.sin(i * 5.1));
    const lenOuter = irisR * (0.85 + 0.09 * Math.cos(i * 3.7));
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(164, 166, 150, 0.18)'
        : i % 2 === 0
          ? 'rgba(104, 122, 126, 0.17)'
          : 'rgba(14, 18, 22, 0.26)';
    ctx.lineWidth = i % 4 === 0 ? 1.9 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * lenInner, Math.sin(a) * lenInner);
    ctx.lineTo(Math.cos(a + wobble) * lenOuter, Math.sin(a + wobble) * lenOuter);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp limbal ring
  ctx.strokeStyle = 'rgba(10, 14, 18, 0.84)';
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

  // Curved natural upper-eyelid cast shadow
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.clip();
  const upperLid = ctx.createRadialGradient(
    cx,
    cy + rSphere * 0.34,
    rSphere * 0.38,
    cx,
    cy - rSphere * 0.42,
    rSphere * 1.05,
  );
  upperLid.addColorStop(0, 'rgba(20, 16, 14, 0)');
  upperLid.addColorStop(0.62, 'rgba(20, 16, 14, 0.14)');
  upperLid.addColorStop(0.80, 'rgba(18, 14, 12, 0.44)');
  upperLid.addColorStop(1, 'rgba(16, 12, 10, 0.68)');
  ctx.fillStyle = upperLid;
  ctx.fillRect(0, 0, size, cy + rSphere * 0.05);

  // Subtle lower-lid contact rim shadow
  const lowerLid = ctx.createLinearGradient(0, cy + rSphere * 0.25, 0, size);
  lowerLid.addColorStop(0, 'rgba(18, 14, 12, 0)');
  lowerLid.addColorStop(0.55, 'rgba(18, 14, 12, 0.14)');
  lowerLid.addColorStop(1, 'rgba(18, 14, 12, 0.42)');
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
    float reflBoost = 0.36 + 0.64 * pow(1.0 - ndotv, 3.0);

    vec3 col = vec3(0.0);

    // Subtle dim room/horizon sheen across wet corneal dome so eyes read alive
    float skyBias = smoothstep(-0.2, 0.65, R.y);
    vec3 envSheen = mix(vec3(0.015, 0.015, 0.018), vec3(0.085, 0.095, 0.115), skyBias);
    col += envSheen * fresnel * 1.45 * lidMask;

    // Opposite-side warm internal iris caustic crescent (local head space!)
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
            float rectHit = (1.0 - smoothstep(0.86, 1.03, u)) * (1.0 - smoothstep(0.86, 1.03, v));
            hit = rectHit;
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
 * Loads the V5 refined Blender Studio CC0 androgynous portrait bust (`./models/bust.glb`)
 * with 256-ray BVH vertex AO + zero-clamped nostril cavities (`COLOR_0`), warm alabaster
 * gallery clay shader, planar-UV optical eyes, wet-cornea catchlight shader, and static
 * head-pose rotation (`headPivot`).
 * Eye midpoint is aligned to local (0, 0, +0.072).
 */
export function createPortraitBust(onLoaded?: () => void): HeadAssembly {
  const root = new THREE.Group();
  root.name = 'PortraitBust';

  const headPivot = new THREE.Group();
  headPivot.name = 'HeadPivot';
  headPivot.rotation.order = 'YXZ';
  root.add(headPivot);

  const disposables: Array<{ dispose: () => void }> = [];

  // High-precision optical eyeballs + additive wet-cornea catchlight shells
  const eyeTex = createEyeTexture();
  const eyeGeom = createPlanarEyeGeometry(EYE_RADIUS);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.88,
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
    headPivot.add(eyeGroup);
  }

  // Neutral warm alabaster gallery clay with zero-clamped nostril cavities & subtle SSS terminator
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xcab9a8,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xd9a68f),
    envMapIntensity: 0.42,
    vertexColors: false,
  });
  skinMat.customProgramCacheKey = () => 'light-v5-bust-ao-sss';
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
  float ao = clamp(vBustAo, 0.0, 1.0);
  reflectedLight.indirectDiffuse *= pow(ao, 1.15);
  // Zero direct light & specular inside deep cavities (nostrils where ao == 0.0)!
  float cavityDirect = smoothstep(0.16, 0.52, ao);
  reflectedLight.directDiffuse *= cavityDirect;
  reflectedLight.directSpecular *= cavityDirect;
  // Subtle warm gallery subsurface scatter across terminator
  float directLum = dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722));
  float sssBand = smoothstep(0.015, 0.14, directLum) * (1.0 - smoothstep(0.18, 0.55, directLum));
  reflectedLight.directDiffuse += vec3(0.085, 0.034, 0.020) * sssBand * cavityDirect;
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

      headPivot.add(model);
      onLoaded?.();
    } catch (err) {
      console.error('Failed to load bust.glb:', err);
    }
  };

  void loadBust();

  const invQuat = new THREE.Quaternion();

  const setPose = (yawDeg: number, pitchDeg: number, rollDeg = 0) => {
    headPivot.rotation.set(
      THREE.MathUtils.degToRad(pitchDeg),
      THREE.MathUtils.degToRad(yawDeg),
      THREE.MathUtils.degToRad(rollDeg),
    );
  };

  const updateCatchlights = (sceneCfg: SceneConfig, evalRes: SceneEvaluation) => {
    let idx = 0;
    let hasKey = false;
    const headWorldY = evalRes.eyeHeightM;
    invQuat.copy(headPivot.quaternion).invert();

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
      const isRectMod = !lt.bounce && (lt.modifier === 'stripbox-30x120' || lt.modifier === 'scrim-silk-180');
      if (isRectMod) {
        const toEye = new THREE.Vector3(
          -lt.effectivePos.x,
          headWorldY - lt.effectivePos.y,
          EYE_Z - lt.effectivePos.z,
        ).normalize();
        const right = new THREE.Vector3(0, 1, 0).cross(toEye);
        if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
        right.normalize();
        const winUp = new THREE.Vector3().crossVectors(toEye, right).normalize();
        catchlightUniforms.uWinRight.value[idx].copy(right);
        catchlightUniforms.uWinUp.value[idx].copy(winUp);
        if (lt.modifier === 'stripbox-30x120') {
          catchlightUniforms.uWinHalf.value[idx].set(0.15, 0.60);
        } else {
          catchlightUniforms.uWinHalf.value[idx].set(0.85, 0.85);
        }
        catchlightUniforms.uShape.value[idx] = 1.0;
      } else {
        catchlightUniforms.uShape.value[idx] = lt.bounce ? 2.0 : 0.0;
      }
      const rel = Math.min(1.45, Math.max(0.35, Math.pow(2, lt.powerOffsetEv * 0.35)));
      catchlightUniforms.uIntensity.value[idx] = (lt.bounce ? 0.92 : 1.38) * rel;
      if (!hasKey) {
        catchlightUniforms.uKeyDir.value
          .set(lt.effectivePos.x, lt.effectivePos.y - headWorldY, lt.effectivePos.z - EYE_Z)
          .applyQuaternion(invQuat)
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
          .applyQuaternion(invQuat)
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
    setPose,
    updateCatchlights,
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}
