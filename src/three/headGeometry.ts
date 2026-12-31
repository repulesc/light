import * as THREE from 'three';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function gauss2(x: number, y: number, cx: number, cy: number, sx: number, sy: number): number {
  const dx = (x - cx) / sx;
  const dy = (y - cy) / sy;
  return Math.exp(-(dx * dx + dy * dy));
}

function gauss1(x: number, cx: number, s: number): number {
  const d = (x - cx) / s;
  return Math.exp(-d * d);
}

/**
 * Evaluates an anatomically proportioned portrait head centered at eye-line `(0, 0, 0)`.
 * Nose projects forward toward `+Z`; right ear sits at `+X`; top of cranium near `+0.13 m`.
 * Carefully sculpted brow overhang, recessed orbital sockets, protruding nasal pyramid,
 * zygomatic cheekbones, upper/lower lips, chin, and tapered jaw ensure crisp Rembrandt,
 * Loop, Butterfly, and Split shadows.
 */
function buildHeadBufferGeometry(latSegs: number, lonSegs: number, planar: boolean): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, lonSegs, latSegs);
  const pos = geom.attributes.position as THREE.BufferAttribute;

  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    // Base cranial egg dimensions (real adult meters, slightly idealized proportions)
    let x = nx * 0.079;
    let y = ny * 0.118;
    let z = nz * 0.098;

    // Cranium broader in upper-back, narrower toward chin and temples
    if (ny < 0) {
      const taper = 1 - 0.34 * Math.pow(-ny, 1.35);
      x *= taper;
      z *= 1 - 0.22 * Math.pow(-ny, 1.7);
      // Slight jaw elongation
      y *= 1.08;
    } else {
      // Back of skull pushes out slightly
      if (nz < 0) {
        z -= 0.012 * Math.sin(ny * Math.PI);
      }
      // Subtle cranium crown fullness
      x *= 1 + 0.04 * Math.sin(ny * Math.PI * 0.85);
    }

    // Flatten side temples gently
    const temple = gauss2(Math.abs(nx), ny, 0.82, 0.22, 0.24, 0.32);
    x *= 1 - 0.07 * temple;

    // Front face shaping mask
    if (nz > -0.1) {
      const frontMask = smoothstep(-0.08, 0.38, nz);

      // Slightly flatten general front facial plane so features carve crisp shadows
      z -= 0.008 * frontMask * Math.pow(Math.max(0, nz), 0.7) * (1 - 0.3 * Math.abs(nx));

      // Forehead plane
      const forehead = gauss2(Math.abs(nx), ny, 0.18, 0.56, 0.55, 0.26);
      z += 0.008 * forehead * frontMask;

      // Supraorbital brow ridge overhang (key for raccoon-eye shadows!)
      const brow =
        (gauss2(Math.abs(nx), ny, 0.31, 0.145, 0.23, 0.068) +
          0.55 * gauss2(nx, ny, 0, 0.135, 0.18, 0.055)) *
        frontMask;
      z += 0.0135 * brow;

      // Recessed orbital eye sockets (deep enough for clear catchlight/brow shadow contrast)
      const eyeSocket = gauss2(Math.abs(nx), ny, 0.33, 0.025, 0.175, 0.115) * frontMask;
      z -= 0.0195 * eyeSocket;

      // Glabella slight recess right between brows
      const glabella = gauss2(nx, ny, 0, 0.07, 0.09, 0.06) * frontMask;
      z -= 0.0045 * glabella;

      // Nose bridge + tip + nostrils (must project sharply to throw loop/butterfly/Rembrandt nose shadows!)
      if (ny < 0.16 && ny > -0.34) {
        const noseVertical = smoothstep(-0.33, -0.19, ny) * (1 - smoothstep(0.05, 0.17, ny));
        // Narrow upper bridge, wider lower wings
        const bridgeWidth = 0.082 + 0.042 * smoothstep(0.05, -0.22, ny);
        const noseBridge = gauss1(nx, 0, bridgeWidth) * noseVertical;
        const slope = 0.017 + 0.029 * Math.pow(smoothstep(0.11, -0.22, ny), 1.05);
        z += slope * noseBridge * frontMask;

        // Crisp nose tip apex
        const noseTip = gauss2(nx, ny, 0, -0.215, 0.092, 0.056) * frontMask;
        z += 0.013 * noseTip;
        y -= 0.003 * noseTip;

        // Underside cut of nose (sharp plane for butterfly shadow!)
        const underNose = gauss2(nx, ny, 0, -0.285, 0.125, 0.045) * frontMask;
        z -= 0.011 * underNose;

        // Nose wings (alae)
        const alae = gauss2(Math.abs(nx), ny, 0.145, -0.225, 0.068, 0.048) * frontMask;
        z += 0.0095 * alae;
        x += Math.sign(nx) * 0.004 * alae;
      }

      // Zygomatic cheekbones (classic highlight shelf)
      const cheek = gauss2(Math.abs(nx), ny, 0.50, -0.12, 0.21, 0.14) * frontMask;
      z += 0.012 * cheek;
      x += Math.sign(nx) * 0.0045 * cheek;

      // Hollow slightly below cheekbone for sculptural falloff
      const cheekHollow = gauss2(Math.abs(nx), ny, 0.54, -0.34, 0.19, 0.14) * frontMask;
      x -= Math.sign(nx) * 0.004 * cheekHollow;
      z -= 0.004 * cheekHollow;

      // Mouth mound + upper/lower lips
      const mouthMound = gauss2(nx, ny, 0, -0.45, 0.24, 0.14) * frontMask;
      z += 0.009 * mouthMound;
      const upperLip = gauss2(nx, ny, 0, -0.39, 0.19, 0.036) * frontMask;
      const lipPart = gauss2(nx, ny, 0, -0.435, 0.20, 0.017) * frontMask;
      const lowerLip = gauss2(nx, ny, 0, -0.485, 0.175, 0.038) * frontMask;
      z += 0.0095 * upperLip + 0.0085 * lowerLip - 0.0085 * lipPart;

      // Mentolabial groove (above chin)
      const chinGroove = gauss2(nx, ny, 0, -0.57, 0.18, 0.045) * frontMask;
      z -= 0.007 * chinGroove;

      // Chin projection
      const chin = gauss2(nx, ny, 0, -0.68, 0.185, 0.105) * frontMask;
      z += 0.013 * chin;
      y -= 0.003 * chin;

      // Jawline corner angles
      const jawCorner = gauss2(Math.abs(nx), ny, 0.62, -0.44, 0.18, 0.17) * smoothstep(-0.2, 0.25, nz);
      x += Math.sign(nx) * 0.005 * jawCorner;
    }

    pos.setXYZ(i, x, y, z);
  }

  if (planar) {
    // Convert to non-indexed so every triangle displays crisp anatomical Asaro planes.
    const nonIdx = geom.toNonIndexed();
    geom.dispose();
    nonIdx.computeVertexNormals();
    return nonIdx;
  }

  geom.computeVertexNormals();
  return geom;
}

function buildEyeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // Slightly warm matte sclera
  ctx.fillStyle = '#EAE6DF';
  ctx.fillRect(0, 0, size, size);

  // Subtle shading around outer edge
  const edge = ctx.createRadialGradient(c, c, size * 0.18, c, c, size * 0.5);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(40,32,28,0.35)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);

  // Limbal ring + realistic neutral hazel-slate iris
  ctx.beginPath();
  ctx.arc(c, c, size * 0.19, 0, Math.PI * 2);
  ctx.fillStyle = '#25292E';
  ctx.fill();

  const irisGrad = ctx.createRadialGradient(c, c, size * 0.05, c, c, size * 0.175);
  irisGrad.addColorStop(0, '#4E5860');
  irisGrad.addColorStop(0.55, '#3D4850');
  irisGrad.addColorStop(1, '#1E2429');
  ctx.beginPath();
  ctx.arc(c, c, size * 0.172, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Deep pupil
  ctx.beginPath();
  ctx.arc(c, c, size * 0.088, 0, Math.PI * 2);
  ctx.fillStyle = '#07080A';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface HeadAssembly {
  root: THREE.Group;
  setMode: (mode: 'asaro' | 'sculpted') => void;
  setGlassesVisible: (visible: boolean) => void;
  dispose: () => void;
}

/**
 * Builds the portrait study bust assembly centered so eye level sits at local y = 0.
 * Parent positions `root.position.y = eyeHeightM` (`1.15 m` seated / `1.65 m` standing).
 */
export function createPortraitBust(): HeadAssembly {
  const root = new THREE.Group();
  root.name = 'PortraitBust';

  const sculptedGeom = buildHeadBufferGeometry(44, 52, false);
  const asaroGeom = buildHeadBufferGeometry(18, 22, true);
  const asaroEdgesGeom = new THREE.EdgesGeometry(asaroGeom, 14);

  const sculptedMat = new THREE.MeshStandardMaterial({
    color: 0xd0c9bf,
    roughness: 0.56,
    metalness: 0.02,
  });

  const asaroMat = new THREE.MeshStandardMaterial({
    color: 0xd6d1c9,
    roughness: 0.64,
    metalness: 0.02,
    flatShading: true,
  });

  const asaroEdgeMat = new THREE.LineBasicMaterial({
    color: 0x3b3834,
    transparent: true,
    opacity: 0.32,
  });

  const sculptedHead = new THREE.Mesh(sculptedGeom, sculptedMat);
  sculptedHead.castShadow = true;
  sculptedHead.receiveShadow = true;

  const asaroHead = new THREE.Mesh(asaroGeom, asaroMat);
  asaroHead.castShadow = true;
  asaroHead.receiveShadow = true;
  const asaroWire = new THREE.LineSegments(asaroEdgesGeom, asaroEdgeMat);
  asaroHead.add(asaroWire);

  root.add(sculptedHead);
  root.add(asaroHead);

  // Subtle sculpted ears tucked naturally along the side temple line
  const earGeom = new THREE.SphereGeometry(0.017, 16, 16);
  earGeom.scale(0.36, 1.38, 0.72);
  const earL = new THREE.Mesh(earGeom, sculptedMat);
  earL.position.set(-0.074, -0.008, -0.012);
  earL.rotation.set(-0.1, -0.32, 0.14);
  earL.castShadow = true;
  earL.receiveShadow = true;

  const earR = earL.clone();
  earR.position.x = 0.074;
  earR.rotation.set(-0.1, 0.32, -0.14);
  root.add(earL, earR);

  // Glossy cornea eyeballs seated deeper with subtle eyelid shading rim for natural catchlights
  const eyeTex = buildEyeTexture();
  const eyeGeom = new THREE.SphereGeometry(0.0128, 20, 20);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
  });

  const eyeL = new THREE.Mesh(eyeGeom, eyeMat);
  eyeL.position.set(-0.0265, 0.004, 0.071);
  eyeL.rotation.y = -Math.PI / 2;

  const eyeR = eyeL.clone();
  eyeR.position.x = 0.0265;
  root.add(eyeL, eyeR);

  // Shorter, wider tapered neck flowing naturally into upper trapezius/shoulders
  const neckGeom = new THREE.CylinderGeometry(0.046, 0.062, 0.115, 24);
  const neck = new THREE.Mesh(neckGeom, sculptedMat);
  neck.position.set(0, -0.13, -0.014);
  neck.castShadow = true;
  neck.receiveShadow = true;
  root.add(neck);

  // Rounded clavicles/shoulders with smoother slope
  const shoulderGeom = new THREE.CapsuleGeometry(0.078, 0.21, 14, 24);
  shoulderGeom.rotateZ(Math.PI / 2);
  shoulderGeom.scale(1.0, 0.96, 0.82);
  const shoulders = new THREE.Mesh(shoulderGeom, sculptedMat);
  shoulders.position.set(0, -0.228, -0.016);
  shoulders.castShadow = true;
  shoulders.receiveShadow = true;
  root.add(shoulders);

  // Matte dark museum torso plinth below shoulders (stretches cleanly toward floor pedestal)
  const bustCutGeom = new THREE.CylinderGeometry(0.112, 0.072, 0.22, 24);
  const darkPlinthMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1d,
    roughness: 0.72,
    metalness: 0.15,
  });
  const bustBase = new THREE.Mesh(bustCutGeom, darkPlinthMat);
  bustBase.position.set(0, -0.365, -0.016);
  bustBase.castShadow = true;
  bustBase.receiveShadow = true;
  root.add(bustBase);

  const standPoleGeom = new THREE.CylinderGeometry(0.028, 0.036, 0.9, 16);
  const standPole = new THREE.Mesh(standPoleGeom, darkPlinthMat);
  standPole.position.set(0, -0.82, -0.018);
  standPole.receiveShadow = true;
  root.add(standPole);

  // Eyeglasses assembly (aligned precisely to src/lib/physics/glare.ts lens normals!)
  const glassesGroup = new THREE.Group();
  glassesGroup.name = 'Eyeglasses';

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x161618,
    roughness: 0.35,
    metalness: 0.55,
  });

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce7f5,
    transparent: true,
    opacity: 0.16,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    depthWrite: false,
  });

  const rimGeom = new THREE.TorusGeometry(0.0235, 0.0024, 10, 32);
  rimGeom.scale(1.12, 0.92, 1.0);
  const lensGeom = new THREE.CircleGeometry(0.0225, 28);
  lensGeom.scale(1.12, 0.92, 1.0);

  const leftGlass = new THREE.Group();
  leftGlass.position.set(-0.031, 0.006, 0.114);
  leftGlass.rotation.set(0.07, -0.087, 0); // -4° tilt, ±5° wrap matching glare.ts
  leftGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const rightGlass = new THREE.Group();
  rightGlass.position.set(0.031, 0.006, 0.114);
  rightGlass.rotation.set(0.07, 0.087, 0);
  rightGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const bridgeGeom = new THREE.CylinderGeometry(0.002, 0.002, 0.018, 8);
  bridgeGeom.rotateZ(Math.PI / 2);
  const bridge = new THREE.Mesh(bridgeGeom, frameMat);
  bridge.position.set(0, 0.012, 0.115);

  const templeGeom = new THREE.CylinderGeometry(0.0018, 0.0018, 0.12, 8);
  templeGeom.rotateX(Math.PI / 2);
  const templeL = new THREE.Mesh(templeGeom, frameMat);
  templeL.position.set(-0.058, 0.012, 0.054);
  templeL.rotation.y = -0.14;
  const templeR = templeL.clone();
  templeR.position.x = 0.058;
  templeR.rotation.y = 0.14;

  glassesGroup.add(leftGlass, rightGlass, bridge, templeL, templeR);
  glassesGroup.visible = false;
  root.add(glassesGroup);

  // Store geometries/materials for clean disposal
  const disposables: Array<{ dispose: () => void }> = [
    sculptedGeom,
    asaroGeom,
    asaroEdgesGeom,
    earGeom,
    eyeGeom,
    eyeTex,
    neckGeom,
    shoulderGeom,
    bustCutGeom,
    standPoleGeom,
    rimGeom,
    lensGeom,
    bridgeGeom,
    templeGeom,
    sculptedMat,
    asaroMat,
    asaroEdgeMat,
    eyeMat,
    darkPlinthMat,
    frameMat,
    lensMat,
  ];

  const setMode = (mode: 'asaro' | 'sculpted') => {
    const isAsaro = mode === 'asaro';
    asaroHead.visible = isAsaro;
    sculptedHead.visible = !isAsaro;
    earL.material = isAsaro ? asaroMat : sculptedMat;
    earR.material = isAsaro ? asaroMat : sculptedMat;
    neck.material = isAsaro ? asaroMat : sculptedMat;
    shoulders.material = isAsaro ? asaroMat : sculptedMat;
  };

  setMode('asaro');

  return {
    root,
    setMode,
    setGlassesVisible: (visible: boolean) => {
      glassesGroup.visible = visible;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
