import * as THREE from 'three';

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

function configureTexture(tex: THREE.Texture, isColor = false, repeat = 1): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightFieldToNormalTexture(
  height: Float32Array,
  size: number,
  strength: number,
  repeat = 1,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => {
    const cx = ((x % size) + size) % size;
    const cy = ((y % size) + size) % size;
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
  return configureTexture(tex, false, repeat) as THREE.DataTexture;
}

export interface ProceduralSurfaceSet {
  roughnessMap: THREE.Texture;
  normalMap: THREE.Texture;
  map?: THREE.Texture;
  dispose: () => void;
}

/**
 * Pure Three.js matte painted drywall/plaster texture so walls catch grazing
 * strobe & bounce light like real architectural rooms (zero path-tracer dependency).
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
  configureTexture(roughnessMap, false, 2);
  const normalMap = heightFieldToNormalTexture(height, size, 1.8, 2);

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
 * Multi-plank matte European oak floor texture with mipmaps & anisotropic filtering.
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
      const tone = 0.80 + plankTint * 0.24 + (grain - 0.5) * 0.14 + (streaks - 0.5) * 0.07;

      const baseR = 132 * tone;
      const baseG = 104 * tone;
      const baseB = 78 * tone;
      const shade = groove > 0.5 ? 1.0 : 0.44;

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(baseR * shade)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(baseG * shade)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(baseB * shade)));
      aImg.data[idx + 3] = 255;

      const rough =
        groove > 0.5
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
  configureTexture(map, true, 2);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.flipY = true;
  configureTexture(roughnessMap, false, 2);
  const normalMap = heightFieldToNormalTexture(height, size, 2.8, 2);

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
 * Pure Three.js PMREM dark architectural vertical gradient environment so metals,
 * camera glass, and gallery clay stay grounded without overpowering key ratios.
 */
export function createStudioEnvMap(renderer: THREE.WebGLRenderer): {
  envMap: THREE.Texture;
  dispose: () => void;
} {
  const width = 64;
  const height = 32;
  const data = new Uint8Array(width * height * 4);
  const top = new THREE.Color('#2d323c');
  const bottom = new THREE.Color('#121110');
  const mid = new THREE.Color('#1b1c20');
  const tmp = new THREE.Color();

  for (let y = 0; y < height; y++) {
    const v = 1 - y / (height - 1); // 1 = top zenith, 0 = floor nadir
    if (v >= 0.5) {
      tmp.lerpColors(mid, top, Math.pow((v - 0.5) * 2, 1.3));
    } else {
      tmp.lerpColors(bottom, mid, Math.pow(v * 2, 0.9));
    }
    const r = Math.round(tmp.r * 255);
    const g = Math.round(tmp.g * 255);
    const b = Math.round(tmp.b * 255);
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }

  const equirect = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  equirect.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();

  return {
    envMap: rt.texture,
    dispose: () => rt.dispose(),
  };
}
