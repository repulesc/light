import * as THREE from 'three';
import { GradientEquirectTexture } from 'three-gpu-pathtracer';

/**
 * Shared sampler flags required by three-gpu-pathtracer@0.0.23 so every
 * texture packed into the GPU texture array stays consistent.
 */
export function applyPTTextureFlags(tex: THREE.Texture, isColor = false): THREE.Texture {
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return sum;
}

function heightFieldToNormalTexture(height: Float32Array, size: number, strength: number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(size - 1, x));
    const cy = Math.max(0, Math.min(size - 1, y));
    return height[cy * size + cx];
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.flipY = true;
  return applyPTTextureFlags(tex, false) as THREE.DataTexture;
}

/**
 * Converts LeePerrySmith's specular map into physically calibrated PBR
 * roughness and subtle clearcoat maps. Lips stay naturally satin instead of
 * wet plastic, while beard/eyebrows stay matte and T-zone carries subtle oil sheen.
 */
export function buildSkinMapsFromSpec(specImg: HTMLImageElement): {
  roughnessMap: THREE.Texture;
  clearcoatMap: THREE.Texture;
} {
  const size = 1024;
  const specCanvas = document.createElement('canvas');
  specCanvas.width = size;
  specCanvas.height = size;
  const sCtx = specCanvas.getContext('2d')!;
  sCtx.drawImage(specImg, 0, 0, size, size);
  const src = sCtx.getImageData(0, 0, size, size).data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rOut = rCtx.createImageData(size, size);

  const coatCanvas = document.createElement('canvas');
  coatCanvas.width = size;
  coatCanvas.height = size;
  const cCtx = coatCanvas.getContext('2d')!;
  const cOut = cCtx.createImageData(size, size);

  for (let i = 0; i < src.length; i += 4) {
    // Perceived luminance of specular map [0..1]
    const s = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
    // Matte skin/stubble ~0.76, forehead/nose sheen ~0.38, lips soft satin >=0.27
    const rough = Math.max(0.27, Math.min(0.80, 0.78 - Math.pow(s, 0.85) * 0.48));
    const rv = Math.round(rough * 255);
    rOut.data[i] = rv;
    rOut.data[i + 1] = rv;
    rOut.data[i + 2] = rv;
    rOut.data[i + 3] = 255;

    // Gentle T-zone/lip micro-oil clearcoat
    const coat = Math.max(0, Math.min(1, (s - 0.35) * 1.15));
    const cv = Math.round(coat * 255);
    cOut.data[i] = cv;
    cOut.data[i + 1] = cv;
    cOut.data[i + 2] = cv;
    cOut.data[i + 3] = 255;
  }

  rCtx.putImageData(rOut, 0, 0);
  cCtx.putImageData(cOut, 0, 0);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.flipY = true;
  applyPTTextureFlags(roughnessMap, false);

  const clearcoatMap = new THREE.CanvasTexture(coatCanvas);
  clearcoatMap.flipY = true;
  applyPTTextureFlags(clearcoatMap, false);

  return { roughnessMap, clearcoatMap };
}

export interface ProceduralSurfaceSet {
  roughnessMap: THREE.Texture;
  normalMap: THREE.Texture;
  map?: THREE.Texture;
  dispose: () => void;
}

/**
 * Subtle matte painted drywall/plaster texture so walls catch grazing light
 * like real architectural rooms instead of flat CG planes.
 */
export function createPlasterTextures(): ProceduralSurfaceSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const roller = fbm(nx * 24, ny * 24, 3);
      const broad = fbm(nx * 6 + 11.3, ny * 6 + 4.7, 3);
      const grain = hash2d(x, y) * 0.14;
      const h = broad * 0.55 + roller * 0.35 + grain;
      height[y * size + x] = h;

      // Painted matte plaster roughness ~0.78..0.93
      const rough = Math.max(0.76, Math.min(0.95, 0.80 + (roller - 0.5) * 0.14 + (broad - 0.5) * 0.08));
      const rv = Math.round(rough * 255);
      const idx = (y * size + x) * 4;
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  rCtx.putImageData(rImg, 0, 0);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.flipY = true;
  applyPTTextureFlags(roughnessMap, false);
  const normalMap = heightFieldToNormalTexture(height, size, 1.8);

  return {
    roughnessMap,
    normalMap,
    dispose: () => {
      roughnessMap.dispose();
      normalMap.dispose();
    },
  };
}

/**
 * Baked multi-plank warm matte European oak floor (self-contained in a single
 * clamped texture so it stays 100% compatible with three-gpu-pathtracer).
 */
export function createOakFloorTextures(): ProceduralSurfaceSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const plankRows = 12;
  const rowH = size / plankRows;

  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / rowH);
    const localY = y - row * rowH;
    const rowSeed = hash2d(row * 17.3, 3.1);
    const seamOffset = Math.floor(rowSeed * size);

    for (let x = 0; x < size; x++) {
      const shiftedX = (x + seamOffset) % size;
      const plankIdx = Math.floor(shiftedX / 256);
      const localX = shiftedX % 256;
      const plankTint = hash2d(row * 13.7 + plankIdx * 41.1, 9.7);

      const grooveH = localY < 2 || localY > rowH - 2 ? 0.0 : 1.0;
      const grooveV = localX < 2 || localX > 254 ? 0.0 : 1.0;
      const groove = grooveH * grooveV;

      const grain = fbm(x * 0.012 + plankIdx * 7.2, y * 0.24 + row * 3.5, 4);
      const streaks = Math.sin((y * 0.45 + grain * 10.5) * 0.7) * 0.5 + 0.5;
      const tone = 0.78 + plankTint * 0.24 + (grain - 0.5) * 0.14 + (streaks - 0.5) * 0.07;

      const baseR = 96 * tone;
      const baseG = 72 * tone;
      const baseB = 52 * tone;
      const shade = groove > 0.5 ? 1.0 : 0.42;

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(baseR * shade)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(baseG * shade)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(baseB * shade)));
      aImg.data[idx + 3] = 255;

      const rough = groove > 0.5
        ? Math.max(0.50, Math.min(0.84, 0.62 + (1 - streaks) * 0.14 + (plankTint - 0.5) * 0.08))
        : 0.92;
      const rv = Math.round(rough * 255);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;

      height[y * size + x] = groove > 0.5 ? 0.5 + grain * 0.28 + streaks * 0.12 : 0.05;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const map = new THREE.CanvasTexture(aCanvas);
  map.flipY = true;
  applyPTTextureFlags(map, true);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.flipY = true;
  applyPTTextureFlags(roughnessMap, false);
  const normalMap = heightFieldToNormalTexture(height, size, 3.0);

  return {
    map,
    roughnessMap,
    normalMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
    },
  };
}

/**
 * Low-level dark neutral interior gradient environment so metals, lens glass,
 * and skin specular lobes stay grounded without overpowering portrait key ratios.
 */
export function createStudioEnvironment(): GradientEquirectTexture {
  const env = new GradientEquirectTexture(256);
  env.topColor.set('#2c303a');
  env.bottomColor.set('#141210');
  env.exponent = 1.4;
  env.update();
  applyPTTextureFlags(env, false);
  env.mapping = THREE.EquirectangularReflectionMapping;
  return env;
}
