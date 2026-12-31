import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface HeadAssembly {
  root: THREE.Group;
  setGlassesVisible: (visible: boolean) => void;
  dispose: () => void;
}

/**
 * Loads the Google GNM Head v3.0 (Apache License 2.0) neutral androgynous sculpted bust
 * bundled offline at `./models/head.glb` using GLTFLoader + MeshoptDecoder.
 * Eye-line is aligned cleanly to local `(0, 0, 0)` so StudioScene positions `root.position.y = eyeHeightM`.
 */
export function createPortraitBust(onLoaded?: () => void): HeadAssembly {
  const root = new THREE.Group();
  root.name = 'PortraitBust';

  const disposables: Array<{ dispose: () => void }> = [];

  // Refined gallery bust socle narrower than the shoulders (aligned skin bounds: y=[-0.2376, 0.104], z=[-0.1191, 0.1196])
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

  // Recessed inner support stem tucked cleanly inside hollow lower chest (top y=-0.210, front z=+0.020)
  const stemGeom = new THREE.CylinderGeometry(0.042, 0.046, 0.13, 40);
  const stem = new THREE.Mesh(stemGeom, collarMat);
  stem.position.set(0, -0.275, -0.026);
  stem.castShadow = true;
  stem.receiveShadow = true;

  // Subtle stepped plinth collar cleanly below y=-0.2376
  const collarGeom = new THREE.CylinderGeometry(0.068, 0.076, 0.026, 48);
  const collar = new THREE.Mesh(collarGeom, collarMat);
  collar.position.set(0, -0.352, -0.026);
  collar.castShadow = true;
  collar.receiveShadow = true;

  // Slim gallery column descending past seated/standing floor planes
  const columnGeom = new THREE.CylinderGeometry(0.056, 0.064, 1.55, 36);
  const column = new THREE.Mesh(columnGeom, plinthMat);
  column.position.set(0, -1.14, -0.026);
  column.receiveShadow = true;

  root.add(stem, collar, column);
  disposables.push(stemGeom, collarGeom, columnGeom);

  // Eyeglasses fitted precisely to GNM nose bridge and eye planes (aligned with glare.ts normals)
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
  leftGlass.position.set(-0.0315, 0.002, 0.104);
  leftGlass.rotation.set(0.07, -0.087, 0);
  leftGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const rightGlass = new THREE.Group();
  rightGlass.position.set(0.0315, 0.002, 0.104);
  rightGlass.rotation.set(0.07, 0.087, 0);
  rightGlass.add(new THREE.Mesh(rimGeom, frameMat), new THREE.Mesh(lensGeom, lensMat));

  const bridge = new THREE.Mesh(bridgeGeom, frameMat);
  bridge.position.set(0, 0.007, 0.106);

  const templeL = new THREE.Mesh(templeGeom, frameMat);
  templeL.position.set(-0.064, 0.006, 0.044);
  templeL.rotation.y = -0.1;
  const templeR = templeL.clone();
  templeR.position.x = 0.064;
  templeR.rotation.y = 0.1;

  glassesGroup.add(leftGlass, rightGlass, bridge, templeL, templeR);
  glassesGroup.visible = false;
  root.add(glassesGroup);

  // Calibrated gallery sculpture materials for GNM Head v3.0 (rich Zone V–VII clay, crisp corneal catchlights)
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xbdaea0,
    roughness: 0.62,
    metalness: 0.01,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xd6d0c8,
    roughness: 0.28,
    metalness: 0.0,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x363d44,
    roughness: 0.24,
    metalness: 0.06,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x060709,
    roughness: 0.14,
    metalness: 0.0,
  });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.06,
    roughness: 0.01,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    reflectivity: 1.0,
    depthWrite: false,
  });
  disposables.push(skinMat, scleraMat, irisMat, pupilMat, corneaMat);

  let disposed = false;

  const loadGnmHead = async () => {
    try {
      await MeshoptDecoder.ready;
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync('./models/head.glb');
      if (disposed) return;

      const model = gltf.scene;
      // Align verified GNM eye center [±0.0308, 0.30314, 0.0989] to local (0, 0, +0.072)
      model.position.set(0, -0.30314, -0.0269);

      model.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const rawMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const matName = (rawMat && 'name' in rawMat ? rawMat.name : '') || '';
        const tag = `${obj.name} ${obj.parent?.name ?? ''} ${matName}`.toLowerCase();

        // Hide internal mouth meshes so neutral closed lips stay crisp and glitch-free
        if (
          tag.includes('tongue') ||
          tag.includes('teeth') ||
          tag.includes('gums') ||
          tag.includes('mouth')
        ) {
          obj.visible = false;
          return;
        }

        // Ensure neutral mean androgynous head (zero morph targets)
        if (obj.morphTargetInfluences) {
          obj.morphTargetInfluences.fill(0);
        }

        if (tag.includes('cornea')) {
          obj.material = corneaMat;
          obj.castShadow = false;
          obj.receiveShadow = false;
          obj.renderOrder = 2;
        } else if (tag.includes('pupil')) {
          obj.material = pupilMat;
          obj.castShadow = false;
          obj.receiveShadow = false;
        } else if (tag.includes('iris')) {
          obj.material = irisMat;
          obj.castShadow = false;
          obj.receiveShadow = false;
        } else if (tag.includes('sclera')) {
          obj.material = scleraMat;
          obj.castShadow = false;
          obj.receiveShadow = true;
        } else {
          // Primary sculpted skin surface
          obj.material = skinMat;
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.geometry && !obj.geometry.attributes.normal) {
            obj.geometry.computeVertexNormals();
          }
        }

        if (obj.geometry) {
          disposables.push(obj.geometry);
        }
      });

      root.add(model);
      onLoaded?.();
    } catch (err) {
      console.error('Failed to load GNM head.glb:', err);
    }
  };

  void loadGnmHead();

  return {
    root,
    setGlassesVisible: (visible: boolean) => {
      glassesGroup.visible = visible;
    },
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}
