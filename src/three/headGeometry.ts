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

/**
 * Extracts only the largest connected vertex component from the single merged mesh
 * inside Blender Studio's `bust.glb` (drops the 2 low-poly eyeball spheres cleanly
 * while keeping head, open eyelids, neck, collarbones, and shoulders intact).
 */
function keepLargestComponent(geometry: THREE.BufferGeometry): void {
  const indexAttr = geometry.getIndex();
  const posAttr = geometry.getAttribute('position');
  if (!indexAttr || !posAttr) return;

  const vertCount = posAttr.count;
  const parent = new Int32Array(vertCount);
  const rank = new Uint8Array(vertCount);
  for (let i = 0; i < vertCount; i++) parent[i] = i;

  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return;
    if (rank[ra] < rank[rb]) {
      parent[ra] = rb;
    } else if (rank[ra] > rank[rb]) {
      parent[rb] = ra;
    } else {
      parent[rb] = ra;
      rank[ra]++;
    }
  };

  const idx = indexAttr.array;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i];
    const b = idx[i + 1];
    const c = idx[i + 2];
    union(a, b);
    union(b, c);
  }

  const counts = new Map<number, number>();
  let bestRoot = 0;
  let bestCount = -1;
  for (let i = 0; i < vertCount; i++) {
    const r = find(i);
    const n = (counts.get(r) ?? 0) + 1;
    counts.set(r, n);
    if (n > bestCount) {
      bestCount = n;
      bestRoot = r;
    }
  }

  const kept: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (find(idx[i]) === bestRoot) {
      kept.push(idx[i], idx[i + 1], idx[i + 2]);
    }
  }
  geometry.setIndex(kept);
  geometry.computeVertexNormals();
}

/**
 * Creates a high-precision front-projected eye texture (warm sclera, subtle lid shadow,
 * dark limbal ring, fibrous slate-hazel iris, and velvety deep-black pupil).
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

  // Base warm sclera
  const scleraGrad = ctx.createRadialGradient(cx, cy, rSphere * 0.12, cx, cy, rSphere);
  scleraGrad.addColorStop(0, '#dad4cc');
  scleraGrad.addColorStop(0.58, '#cbc4ba');
  scleraGrad.addColorStop(0.84, '#afa69c');
  scleraGrad.addColorStop(1, '#857b72');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle sclera ambient shadow under upper eyelid
  const lidShadow = ctx.createLinearGradient(0, cy - rSphere * 0.85, 0, cy - rSphere * 0.15);
  lidShadow.addColorStop(0, 'rgba(32, 26, 22, 0.42)');
  lidShadow.addColorStop(0.55, 'rgba(38, 32, 28, 0.16)');
  lidShadow.addColorStop(1, 'rgba(38, 32, 28, 0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(0, 0, size, size);

  // Human iris diameter ~11.2 mm on 24 mm eyeball => sin(asin) ~0.467 of sphere radius
  const irisR = rSphere * 0.485;
  const pupilR = rSphere * 0.195;

  // Soft corneal edge transition
  const rimGrad = ctx.createRadialGradient(cx, cy, irisR * 0.9, cx, cy, irisR * 1.07);
  rimGrad.addColorStop(0, 'rgba(20, 26, 30, 0.9)');
  rimGrad.addColorStop(0.6, 'rgba(32, 38, 42, 0.35)');
  rimGrad.addColorStop(1, 'rgba(32, 38, 42, 0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 1.07, 0, Math.PI * 2);
  ctx.fill();

  // Dark slate-hazel iris base (dark enough for catchlights to pop crisply)
  const irisGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.95, cx, cy, irisR);
  irisGrad.addColorStop(0, '#4f544e');
  irisGrad.addColorStop(0.28, '#41494a');
  irisGrad.addColorStop(0.76, '#2a333b');
  irisGrad.addColorStop(0.93, '#171e24');
  irisGrad.addColorStop(1, '#11161b');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle radial iris crypts / fibers
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const wobble = Math.sin(i * 7.3) * 0.03;
    const lenInner = pupilR * (1.06 + 0.08 * Math.sin(i * 5.1));
    const lenOuter = irisR * (0.86 + 0.08 * Math.cos(i * 3.7));
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(130, 140, 134, 0.14)' : 'rgba(18, 22, 26, 0.22)';
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * lenInner, Math.sin(a) * lenInner);
    ctx.lineTo(Math.cos(a + wobble) * lenOuter, Math.sin(a + wobble) * lenOuter);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp limbal ring
  ctx.strokeStyle = 'rgba(14, 18, 22, 0.72)';
  ctx.lineWidth = rSphere * 0.032;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.985, 0, Math.PI * 2);
  ctx.stroke();

  // Deep velvety pupil
  const pupGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, pupilR * 1.12);
  pupGrad.addColorStop(0, '#030405');
  pupGrad.addColorStop(0.84, '#050608');
  pupGrad.addColorStop(1, 'rgba(5, 6, 8, 0)');
  ctx.fillStyle = pupGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, pupilR * 1.12, 0, Math.PI * 2);
  ctx.fill();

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
      // Push rear vertices to sclera edge color
      uv.setXY(i, 0.05, 0.05);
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

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalNormal;

  void main() {
    vec3 lN = normalize(vLocalNormal);
    float corneaMask = smoothstep(0.42, 0.62, lN.z);
    if (corneaMask <= 0.001) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, N);
    float fresnel = 0.38 + 0.62 * pow(1.0 - max(dot(N, V), 0.0), 3.0);

    vec3 col = vec3(0.0);
    for (int i = 0; i < ${MAX_CATCHLIGHT_SOURCES}; i++) {
      if (i >= uCount) break;
      vec3 toL = uPos[i] - vWorldPos;
      float d = length(toL);
      vec3 L = toL / max(d, 0.001);

      // Physical brow-ridge occlusion above ~44-58 deg overhead
      float elev = asin(clamp(L.y, -1.0, 1.0));
      float browMask = 1.0 - smoothstep(0.76, 1.02, elev);

      float hit = 0.0;
      if (uShape[i] < 0.5) {
        // Round direct strobe / diffuser / compact flash catchlight
        float ang = acos(clamp(dot(R, L), -1.0, 1.0));
        float r = clamp(uAngRad[i] * 0.58, 0.06, 0.42);
        hit = 1.0 - smoothstep(r * 0.78, r * 1.06, ang);
      } else if (uShape[i] < 1.5) {
        // Rectangular window reflection via ray-plane intersection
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
            float rectHit = (1.0 - smoothstep(0.84, 1.05, u)) * (1.0 - smoothstep(0.84, 1.05, v));
            hit = rectHit;
          }
        }
      } else {
        // Soft virtual wall/ceiling bounce patch (wider Gaussian-feathered arc)
        float ang = acos(clamp(dot(R, L), -1.0, 1.0));
        float r = clamp(uAngRad[i] * 0.65, 0.14, 0.58);
        hit = exp(-pow(ang / max(r, 0.01), 2.2)) * 0.85;
      }

      col += uColor[i] * hit * uIntensity[i] * browMask;
    }

    vec3 outCol = col * corneaMask * fresnel;
    float peak = max(outCol.r, max(outCol.g, outCol.b));
    if (peak <= 0.005) discard;
    gl_FragColor = vec4(outCol, 1.0);
  }
`;

/**
 * Loads the Blender Studio Human Base Meshes v1.4.1 CC0 bust (`./models/bust.glb`),
 * strips low-poly baked eyeball spheres, replaces them with high-precision planar-UV eyes
 * plus a physical additive corneal catchlight shader driven directly by SceneEvaluation.
 * Eye midpoint is aligned to local (0, 0, +0.072).
 */
export function createPortraitBust(onLoaded?: () => void): HeadAssembly {
  const root = new THREE.Group();
  root.name = 'PortraitBust';

  const disposables: Array<{ dispose: () => void }> = [];

  // Sleek gallery bust socle sitting cleanly below bust.glb's chest base (y_min = -0.253)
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

  // Recessed inner support stem tucked cleanly inside hollow lower chest (top y = -0.225)
  const stemGeom = new THREE.CylinderGeometry(0.044, 0.048, 0.14, 40);
  const stem = new THREE.Mesh(stemGeom, collarMat);
  stem.position.set(0, -0.295, -0.024);
  stem.castShadow = true;
  stem.receiveShadow = true;

  const collarGeom = new THREE.CylinderGeometry(0.072, 0.080, 0.026, 48);
  const collar = new THREE.Mesh(collarGeom, collarMat);
  collar.position.set(0, -0.375, -0.024);
  collar.castShadow = true;
  collar.receiveShadow = true;

  const columnGeom = new THREE.CylinderGeometry(0.058, 0.066, 1.55, 36);
  const column = new THREE.Mesh(columnGeom, plinthMat);
  column.position.set(0, -1.16, -0.024);
  column.receiveShadow = true;

  root.add(stem, collar, column);
  disposables.push(stemGeom, collarGeom, columnGeom);

  // High-precision optical eyeballs + additive corneal catchlight shells
  const eyeTex = createEyeTexture();
  const eyeGeom = createPlanarEyeGeometry(0.0120);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.05,
  });
  const corneaGeom = new THREE.SphereGeometry(0.01225, 48, 36);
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

  const eyeOffsets = [-0.03285, 0.03285];
  for (const ex of eyeOffsets) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.0, 0.072);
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

  // Eyeglasses fitted precisely to bust.glb nose bridge and eye planes (aligned with glare.ts normals)
  const glassesGroup = new THREE.Group();
  glassesGroup.name = 'Eyeglasses';

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1f,
    roughness: 0.34,
    metalness: 0.65,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce7f5,
    transparent: true,
    opacity: 0.14,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    depthWrite: false,
  });
  disposables.push(frameMat, lensMat);

  const rimGeom = new THREE.TorusGeometry(0.0245, 0.0018, 12, 36);
  rimGeom.scale(1.12, 0.88, 1.0);
  const lensGeom = new THREE.CircleGeometry(0.0238, 32);
  lensGeom.scale(1.12, 0.88, 1.0);
  const bridgeGeom = new THREE.CylinderGeometry(0.0016, 0.0016, 0.017, 10);
  bridgeGeom.rotateZ(Math.PI / 2);
  const templeGeom = new THREE.CylinderGeometry(0.0014, 0.0014, 0.125, 10);
  templeGeom.rotateX(Math.PI / 2);
  disposables.push(rimGeom, lensGeom, bridgeGeom, templeGeom);

  const leftGlass = new THREE.Group();
  leftGlass.position.set(-0.033, 0.001, 0.104);
  leftGlass.rotation.set(0.07, -0.087, 0);
  leftGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const rightGlass = new THREE.Group();
  rightGlass.position.set(0.033, 0.001, 0.104);
  rightGlass.rotation.set(0.07, 0.087, 0);
  rightGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const bridge = new THREE.Mesh(bridgeGeom, frameMat);
  bridge.position.set(0, 0.006, 0.106);

  const templeL = new THREE.Mesh(templeGeom, frameMat);
  templeL.position.set(-0.065, 0.005, 0.044);
  templeL.rotation.y = -0.09;
  const templeR = templeL.clone();
  templeR.position.x = 0.065;
  templeR.rotation.y = 0.09;

  glassesGroup.add(leftGlass, rightGlass, bridge, templeL, templeR);
  glassesGroup.visible = false;
  root.add(glassesGroup);

  // Refined warm-neutral gallery stone clay material
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc4b5a7,
    roughness: 0.60,
    metalness: 0.01,
  });
  disposables.push(skinMat);

  let disposed = false;

  const loadBust = async () => {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync('./models/bust.glb');
      if (disposed) return;

      const model = gltf.scene;
      // Align verified bust.glb eye midpoint (-1.34005, 1.5344, 0.12153) to local (0, 0, +0.072)
      model.position.set(1.34005, -1.5344, -0.04953);

      model.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.geometry) {
          keepLargestComponent(obj.geometry);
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
      catchlightUniforms.uIntensity.value[idx] = (lt.bounce ? 0.95 : 1.35) * rel;
      idx++;
    }

    // 2. Active window (crisp rectangular corneal reflection!)
    if (evalRes.window?.enabled && idx < MAX_CATCHLIGHT_SOURCES) {
      const w = sceneCfg.window;
      const wp = evalRes.window.centerPos;
      catchlightUniforms.uPos.value[idx].set(wp.x, wp.y, wp.z);
      catchlightUniforms.uColor.value[idx].set(evalRes.window.colorHex);
      catchlightUniforms.uAngRad.value[idx] = (evalRes.window.apparentAngleDeg * Math.PI) / 180;
      catchlightUniforms.uShape.value[idx] = 1.0;
      catchlightUniforms.uIntensity.value[idx] =
        w.skyMode === 'direct-sun' ? 1.55 : w.skyMode === 'open-shade' ? 1.1 : 1.25;
      if (w.wall === 'left' || w.wall === 'right') {
        catchlightUniforms.uWinRight.value[idx].set(0, 0, 1);
      } else {
        catchlightUniforms.uWinRight.value[idx].set(1, 0, 0);
      }
      catchlightUniforms.uWinUp.value[idx].set(0, 1, 0);
      catchlightUniforms.uWinHalf.value[idx].set(w.widthM / 2, w.heightM / 2);
      idx++;
    }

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
