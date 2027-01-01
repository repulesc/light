import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  PhysicalCamera,
  PhysicalSpotLight,
  ShapedAreaLight,
  WebGLPathTracer,
} from 'three-gpu-pathtracer';
import { focalLengthToVerticalFovDeg } from '../lib/physics/optics';
import {
  kelvinToHex,
  WALL_PRESETS,
  type SandboxMode,
  type SandboxState,
  type SandboxView,
} from './presets';
import {
  createCameraTripodProp,
  createPedestal,
  createStrobeRigProp,
  type CameraTripodProp,
  type StrobeRigProp,
} from './studioProps';
import {
  applyPTTextureFlags,
  buildSkinMapsFromSpec,
  createOakFloorTextures,
  createPlasterTextures,
  createStudioEnvironment,
  type ProceduralSurfaceSet,
} from './textures';

export interface EngineStatus {
  loading: boolean;
  error: string | null;
  activeRenderer: 'pbr' | 'pathtrace';
  samples: number;
  targetSamples: number;
  renderMs: number;
  converged: boolean;
}

const ROOM_W = 4.4;
const ROOM_L = 5.2;
const ROOM_H = 2.85;
const BACK_Z = -1.95;
const FRONT_Z = ROOM_L + BACK_Z; // 3.25
const CENTER_Z = (BACK_Z + FRONT_Z) / 2; // 0.65
const LEFT_X = -ROOM_W / 2; // -2.2
const RIGHT_X = ROOM_W / 2; // +2.2
const EYE_Y = 1.22;

const WIN_CENTER_Z = 0.42;
const WIN_CENTER_Y = 1.54;
const WIN_W = 1.5;
const WIN_H = 1.55;

function orientLightNegZ(obj: THREE.Object3D, pos: THREE.Vector3, target: THREE.Vector3) {
  obj.position.copy(pos);
  const m = new THREE.Matrix4().lookAt(pos, target, new THREE.Vector3(0, 1, 0));
  obj.quaternion.setFromRotationMatrix(m);
}

function sphericalToPos(azDeg: number, elDeg: number, dist: number, origin: THREE.Vector3): THREE.Vector3 {
  const az = (azDeg * Math.PI) / 180;
  const el = (elDeg * Math.PI) / 180;
  const cosEl = Math.cos(el);
  return new THREE.Vector3(
    origin.x + Math.sin(az) * cosEl * dist,
    Math.max(0.28, origin.y + Math.sin(el) * dist),
    origin.z + Math.cos(az) * cosEl * dist,
  );
}

function clampToRoom(p: THREE.Vector3): THREE.Vector3 {
  return new THREE.Vector3(
    Math.max(LEFT_X + 0.18, Math.min(RIGHT_X - 0.18, p.x)),
    Math.max(0.25, Math.min(ROOM_H - 0.18, p.y)),
    Math.max(BACK_Z + 0.2, Math.min(FRONT_Z - 0.2, p.z)),
  );
}

function modifierDiameter(mod: SandboxState['modifier']): number {
  if (mod === 'octabox-90') return 0.9;
  if (mod === 'diffuser-60') return 0.6;
  if (mod === 'ak-r11-dome') return 0.13;
  return 0.085;
}

export class HybridStudioEngine {
  private container: HTMLElement;
  private isMobile: boolean;
  private onStatus: (s: EngineStatus) => void;

  private renderer: THREE.WebGLRenderer;
  private pmrem: THREE.PMREMGenerator;
  private envEquirect: ReturnType<typeof createStudioEnvironment>;
  private envPMREM: THREE.WebGLRenderTarget;

  private scene: THREE.Scene;
  private orbitCamera: THREE.PerspectiveCamera;
  private povCamera: PhysicalCamera;
  private controls: OrbitControls;

  private pathTracer: WebGLPathTracer | null = null;
  private ptSceneDirty = true;
  private ptLightsDirty = true;
  private ptCameraDirty = true;
  private ptMaterialsDirty = true;

  private headPivot: THREE.Group;
  private headMesh: THREE.Mesh | null = null;
  private skinMat: THREE.MeshPhysicalMaterial | null = null;
  private skinTextures: THREE.Texture[] = [];
  private pedestalHandle: { group: THREE.Group; dispose: () => void } | null = null;

  private roomGroup: THREE.Group;
  private wallMat: THREE.MeshStandardMaterial;
  private ceilMat: THREE.MeshStandardMaterial;
  private floorMat: THREE.MeshStandardMaterial;
  private trimMat: THREE.MeshStandardMaterial;
  private plasterTex: ProceduralSurfaceSet;
  private oakTex: ProceduralSurfaceSet;
  private roomGeoms: THREE.BufferGeometry[] = [];
  private roomWallMeshes: THREE.Mesh[] = [];
  private roomCeilMeshes: THREE.Mesh[] = [];
  private roomFloorMesh!: THREE.Mesh;

  private strobeA: StrobeRigProp;
  private strobeB: StrobeRigProp;
  private camProp: CameraTripodProp;

  // Dual lighting rigs: PBR++ vs WebGLPathTracer
  private pbrGroup: THREE.Group;
  private ptGroup: THREE.Group;

  private pbrKeySpot: THREE.SpotLight;
  private pbrKeyRect: THREE.RectAreaLight;
  private pbrBounceFillRect: THREE.RectAreaLight;
  private pbrBounceFillSpot: THREE.SpotLight;
  private pbrLightBSpot: THREE.SpotLight;
  private pbrWinRect: THREE.RectAreaLight;
  private pbrWinSpot: THREE.SpotLight;
  private pbrHemi: THREE.HemisphereLight;

  private ptKeySpot: PhysicalSpotLight;
  private ptKeyArea: ShapedAreaLight;
  private ptWinArea: ShapedAreaLight;
  private ptLightBSpot: PhysicalSpotLight;
  private ptLightBArea: ShapedAreaLight;

  private state: SandboxState;
  private mode: SandboxMode = 'hybrid';
  private view: SandboxView = 'camera';
  private defaultTargetSamples: number;
  private targetSamples: number;
  private activeRenderer: 'pbr' | 'pathtrace' = 'pbr';

  private settleTimer: number | null = null;
  private rafId: number | null = null;
  private gpuFence: WebGLSync | null = null;
  private ptStartTime = 0;
  private lastRenderMs = 0;
  private liveStartMs = performance.now();
  private lastGeomSig = '';
  private lastMatSig = '';
  private headLoaded = false;
  private disposed = false;
  private resizeObs: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialState: SandboxState,
    onStatus: (s: EngineStatus) => void,
  ) {
    this.container = container;
    this.state = { ...initialState };
    this.onStatus = onStatus;
    this.isMobile = window.innerWidth < 768 || navigator.maxTouchPoints > 2;
    this.defaultTargetSamples = this.isMobile ? 32 : 48;
    this.targetSamples = this.defaultTargetSamples;

    RectAreaLightUniformsLib.init();

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    const dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2.0);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x050507, 1);

    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070709);

    this.envEquirect = createStudioEnvironment();
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envPMREM = this.pmrem.fromEquirectangular(this.envEquirect);
    this.scene.environment = this.envPMREM.texture;
    this.scene.environmentIntensity = 0.24;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.orbitCamera = new THREE.PerspectiveCamera(42, w / h, 0.08, 25);
    this.orbitCamera.position.set(1.95, 1.85, 2.75);

    this.povCamera = new PhysicalCamera(32, w / h, 0.08, 20);
    this.povCamera.apertureBlades = 9;
    this.povCamera.fStop = initialState.aperture;

    this.controls = new OrbitControls(this.orbitCamera, this.renderer.domElement);
    this.controls.target.set(0, EYE_Y - 0.08, 0);
    this.controls.minDistance = 0.7;
    this.controls.maxDistance = 8.0;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.addEventListener('change', () => {
      if (this.view === 'room') {
        this.ptCameraDirty = true;
        this.handleInteraction();
      }
    });

    // Procedural architectural surfaces (ClampToEdge + LinearFilter matching skin maps)
    this.plasterTex = createPlasterTextures();
    this.oakTex = createOakFloorTextures();

    this.wallMat = new THREE.MeshStandardMaterial({
      color: 0xcfc2b0,
      roughness: 1.0,
      roughnessMap: this.plasterTex.roughnessMap,
      normalMap: this.plasterTex.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    this.ceilMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd5,
      roughness: 0.92,
      roughnessMap: this.plasterTex.roughnessMap,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    this.floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.oakTex.map,
      roughness: 1.0,
      roughnessMap: this.oakTex.roughnessMap,
      normalMap: this.oakTex.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: 0xd8d3ca,
      roughness: 0.55,
      metalness: 0.02,
    });

    this.roomGroup = new THREE.Group();
    this.roomGroup.name = 'StudioRoom';
    this.buildRoom();
    this.scene.add(this.roomGroup);

    this.headPivot = new THREE.Group();
    this.headPivot.name = 'HeadPivot';
    this.headPivot.position.set(0, EYE_Y, 0);
    this.scene.add(this.headPivot);

    // Multi-part studio props (pure PBR materials, zero Basic/Line materials)
    this.strobeA = createStrobeRigProp('StrobeA');
    this.strobeB = createStrobeRigProp('StrobeB');
    this.camProp = createCameraTripodProp();
    this.scene.add(this.strobeA.root, this.strobeB.root, this.camProp.root);

    // PBR++ real-time lights
    this.pbrGroup = new THREE.Group();
    this.pbrGroup.name = 'PBR_Lights';
    const shRes = this.isMobile ? 1024 : 2048;

    this.pbrKeySpot = new THREE.SpotLight(0xffffff, 0, 14, Math.PI / 3, 0.6, 2);
    this.pbrKeySpot.castShadow = true;
    this.pbrKeySpot.shadow.mapSize.set(shRes, shRes);
    this.pbrKeySpot.shadow.bias = -0.00025;
    this.pbrKeySpot.shadow.normalBias = 0.0025;
    this.pbrKeySpot.shadow.camera.near = 0.25;
    this.pbrKeySpot.shadow.camera.far = 9.0;
    this.pbrKeySpot.shadow.radius = 4.5;

    this.pbrKeyRect = new THREE.RectAreaLight(0xffffff, 0, 0.6, 0.6);

    this.pbrBounceFillRect = new THREE.RectAreaLight(0xffffff, 0, 1.4, 1.4);
    this.pbrBounceFillSpot = new THREE.SpotLight(0xffffff, 0, 10, Math.PI / 2.05, 0.96, 2);
    this.pbrBounceFillSpot.castShadow = true;
    this.pbrBounceFillSpot.shadow.mapSize.set(1024, 1024);
    this.pbrBounceFillSpot.shadow.bias = -0.0004;
    this.pbrBounceFillSpot.shadow.normalBias = 0.004;
    this.pbrBounceFillSpot.shadow.radius = 8.0;

    this.pbrLightBSpot = new THREE.SpotLight(0xffffff, 0, 10, Math.PI / 3.2, 0.72, 2);
    this.pbrLightBSpot.castShadow = false;

    this.pbrWinRect = new THREE.RectAreaLight(0xdce8ff, 0, WIN_W, WIN_H);
    this.pbrWinSpot = new THREE.SpotLight(0xdce8ff, 0, 12, Math.PI / 2.1, 0.85, 2);
    this.pbrWinSpot.castShadow = true;
    this.pbrWinSpot.shadow.mapSize.set(shRes, shRes);
    this.pbrWinSpot.shadow.bias = -0.0003;
    this.pbrWinSpot.shadow.normalBias = 0.003;
    this.pbrWinSpot.shadow.radius = 7.5;

    this.pbrHemi = new THREE.HemisphereLight(0xf2efe9, 0x3b3028, 0.14);

    this.pbrGroup.add(
      this.pbrKeySpot,
      this.pbrKeySpot.target,
      this.pbrKeyRect,
      this.pbrBounceFillRect,
      this.pbrBounceFillSpot,
      this.pbrBounceFillSpot.target,
      this.pbrLightBSpot,
      this.pbrLightBSpot.target,
      this.pbrWinRect,
      this.pbrWinSpot,
      this.pbrWinSpot.target,
      this.pbrHemi,
    );
    this.scene.add(this.pbrGroup);

    // Real GPU Path Tracer physical lights (ZERO fake bounce fill!)
    this.ptGroup = new THREE.Group();
    this.ptGroup.name = 'PT_Lights';

    this.ptKeySpot = new PhysicalSpotLight(0xffffff, 0, 14, Math.PI / 3, 0.55, 2);
    this.ptKeySpot.radius = 0.04;
    this.ptKeyArea = new ShapedAreaLight(0xffffff, 0, 0.6, 0.6);
    this.ptKeyArea.isCircular = true;

    this.ptWinArea = new ShapedAreaLight(0xdce8ff, 0, WIN_W, WIN_H);
    this.ptWinArea.isCircular = false;

    this.ptLightBSpot = new PhysicalSpotLight(0xffffff, 0, 10, Math.PI / 3.0, 0.68, 2);
    this.ptLightBSpot.radius = 0.035;
    this.ptLightBArea = new ShapedAreaLight(0xffffff, 0, 0.5, 0.5);
    this.ptLightBArea.isCircular = true;

    this.ptGroup.add(
      this.ptKeySpot,
      this.ptKeySpot.target,
      this.ptKeyArea,
      this.ptWinArea,
      this.ptLightBSpot,
      this.ptLightBSpot.target,
      this.ptLightBArea,
    );
    this.ptGroup.visible = false;
    this.scene.add(this.ptGroup);

    this.syncSceneFromState(true);
    this.resize();
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.emitStatus();
    void this.loadLeePerrySmith();
  }

  private buildRoom() {
    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      this.roomGeoms.push(g);
      return g;
    };

    const addWall = (
      w: number,
      h: number,
      pos: [number, number, number],
      rot: [number, number, number],
      mat: THREE.MeshStandardMaterial,
      targetArr: THREE.Mesh[],
    ) => {
      const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.receiveShadow = true;
      this.roomGroup.add(m);
      targetArr.push(m);
      return m;
    };

    // Floor (+Y)
    this.roomFloorMesh = addWall(ROOM_W, ROOM_L, [0, 0, CENTER_Z], [-Math.PI / 2, 0, 0], this.floorMat, []);
    // Ceiling (-Y)
    addWall(ROOM_W, ROOM_L, [0, ROOM_H, CENTER_Z], [Math.PI / 2, 0, 0], this.ceilMat, this.roomCeilMeshes);
    // Back wall (+Z)
    addWall(ROOM_W, ROOM_H, [0, ROOM_H / 2, BACK_Z], [0, 0, 0], this.wallMat, this.roomWallMeshes);
    // Front wall behind camera (-Z)
    addWall(ROOM_W, ROOM_H, [0, ROOM_H / 2, FRONT_Z], [0, Math.PI, 0], this.wallMat, this.roomWallMeshes);
    // Right wall (-X)
    addWall(ROOM_L, ROOM_H, [RIGHT_X, ROOM_H / 2, CENTER_Z], [0, -Math.PI / 2, 0], this.wallMat, this.roomWallMeshes);

    // Left wall constructed around a REAL recessed architectural window opening
    const winMinZ = WIN_CENTER_Z - WIN_W / 2;
    const winMaxZ = WIN_CENTER_Z + WIN_W / 2;
    const winMinY = WIN_CENTER_Y - WIN_H / 2;
    const winMaxY = WIN_CENTER_Y + WIN_H / 2;

    const addLeftSeg = (z0: number, z1: number, y0: number, y1: number) => {
      const segW = z1 - z0;
      const segH = y1 - y0;
      if (segW <= 0.01 || segH <= 0.01) return;
      addWall(segW, segH, [LEFT_X, (y0 + y1) / 2, (z0 + z1) / 2], [0, Math.PI / 2, 0], this.wallMat, this.roomWallMeshes);
    };

    // Around window opening
    addLeftSeg(BACK_Z, winMinZ, 0, ROOM_H);
    addLeftSeg(winMaxZ, FRONT_Z, 0, ROOM_H);
    addLeftSeg(winMinZ, winMaxZ, 0, winMinY);
    addLeftSeg(winMinZ, winMaxZ, winMaxY, ROOM_H);

    // Deep window casing, sill, and cross-bar mullions
    const frameDepth = 0.16;
    const fx = LEFT_X - frameDepth / 2 + 0.01;
    const addBox = (bw: number, bh: number, bd: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(bw, bh, bd)), this.trimMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.roomGroup.add(m);
    };
    // Jambs + head + deep sill
    addBox(frameDepth, WIN_H + 0.08, 0.05, fx, WIN_CENTER_Y, winMinZ);
    addBox(frameDepth, WIN_H + 0.08, 0.05, fx, WIN_CENTER_Y, winMaxZ);
    addBox(frameDepth, 0.05, WIN_W + 0.10, fx, winMaxY, WIN_CENTER_Z);
    addBox(frameDepth + 0.06, 0.045, WIN_W + 0.14, fx + 0.03, winMinY, WIN_CENTER_Z);
    // Subtle cross-bar mullions (creates real window mullion catchlights!)
    addBox(0.035, WIN_H, 0.032, LEFT_X - 0.04, WIN_CENTER_Y, WIN_CENTER_Z);
    addBox(0.035, 0.032, WIN_W, LEFT_X - 0.04, WIN_CENTER_Y + 0.12, WIN_CENTER_Z);

    // Dark recessed exterior backing behind the window area light when window is off
    const extBacking = new THREE.Mesh(
      track(new THREE.PlaneGeometry(WIN_W + 0.2, WIN_H + 0.2)),
      new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.95, side: THREE.DoubleSide }),
    );
    extBacking.position.set(LEFT_X - 0.22, WIN_CENTER_Y, WIN_CENTER_Z);
    extBacking.rotation.y = Math.PI / 2;
    this.roomGroup.add(extBacking);
    // Track extra backing material for disposal via roomWallMeshes? Cleanly attach to roomGroup disposal below.

    // Subtle baseboards around room perimeter
    const bbH = 0.095;
    addBox(ROOM_W, bbH, 0.02, 0, bbH / 2, BACK_Z + 0.01);
    addBox(ROOM_W, bbH, 0.02, 0, bbH / 2, FRONT_Z - 0.01);
    addBox(0.02, bbH, ROOM_L, RIGHT_X - 0.01, bbH / 2, CENTER_Z);
    addBox(0.02, bbH, ROOM_L, LEFT_X + 0.01, bbH / 2, CENTER_Z);
  }

  private async loadLeePerrySmith() {
    try {
      const base = './models/lee-perry-smith';
      const loader = new GLTFLoader();
      const texLoader = new THREE.TextureLoader();

      const [gltf, colTex, normTex, specTex] = await Promise.all([
        loader.loadAsync(`${base}/LeePerrySmith.glb`),
        texLoader.loadAsync(`${base}/Map-COL.jpg`),
        texLoader.loadAsync(`${base}/Infinite-Level_02_Tangent_SmoothUV.jpg`),
        texLoader.loadAsync(`${base}/Map-SPEC.jpg`),
      ]);
      if (this.disposed) return;

      applyPTTextureFlags(colTex, true);
      applyPTTextureFlags(normTex, false);
      const { roughnessMap, clearcoatMap } = buildSkinMapsFromSpec(specTex.image as HTMLImageElement);
      specTex.dispose();

      this.skinTextures.push(colTex, normTex, roughnessMap, clearcoatMap);

      let mesh: THREE.Mesh | null = null;
      gltf.scene.traverse((c) => {
        if (!mesh && (c as THREE.Mesh).isMesh) {
          mesh = c as THREE.Mesh;
        }
      });
      if (!mesh) throw new Error('No mesh found in LeePerrySmith.glb');

      const geom = (mesh as THREE.Mesh).geometry.clone();
      geom.computeBoundingBox();
      const bb = geom.boundingBox!;
      const rawH = bb.max.y - bb.min.y;

      // Normalize bust to realistic adult height (neck base to crown ~0.41 m)
      const targetH = 0.41;
      const scale = targetH / rawH;
      geom.scale(scale, scale, scale);
      geom.computeBoundingBox();
      const sbb = geom.boundingBox!;

      // Compute exact eye-line Y from vertices near closed eyelid UV coordinates
      const posAttr = geom.getAttribute('position');
      const uvAttr = geom.getAttribute('uv');
      let eyeSum = 0;
      let eyeCount = 0;
      for (let i = 0; i < posAttr.count; i++) {
        const u = uvAttr.getX(i);
        const v = uvAttr.getY(i);
        if (Math.abs(v - 0.70) < 0.025 && (Math.abs(u - 0.43) < 0.025 || Math.abs(u - 0.57) < 0.025)) {
          eyeSum += posAttr.getY(i);
          eyeCount++;
        }
      }
      const eyeOffsetY = eyeCount > 0 ? eyeSum / eyeCount : sbb.min.y + targetH * 0.62;
      // Shift so eye-line sits cleanly at y = 0 inside headPivot and center X = 0
      const cx = (sbb.min.x + sbb.max.x) / 2;
      geom.translate(-cx, -eyeOffsetY, -0.015);
      geom.computeVertexNormals();
      geom.computeBoundingBox();

      const finalBb = geom.boundingBox!;
      const pedestalTopY = EYE_Y + finalBb.min.y + 0.012;

      this.skinMat = new THREE.MeshPhysicalMaterial({
        map: colTex,
        normalMap: normTex,
        normalScale: new THREE.Vector2(0.72, 0.72),
        roughness: 1.0,
        roughnessMap,
        metalness: 0.0,
        ior: 1.42,
        specularIntensity: 0.36,
        clearcoat: 0.08,
        clearcoatRoughness: 0.42,
      });

      this.headMesh = new THREE.Mesh(geom, this.skinMat);
      this.headMesh.name = 'LeePerrySmithHead';
      this.headMesh.castShadow = true;
      this.headMesh.receiveShadow = true;
      this.headPivot.add(this.headMesh);

      this.pedestalHandle = createPedestal(pedestalTopY);
      this.scene.add(this.pedestalHandle.group);

      this.headLoaded = true;
      this.ptSceneDirty = true;
      this.syncSceneFromState(true);
      this.emitStatus();
      this.renderPBR();
      this.maybeSchedulePathTrace();
    } catch (err) {
      if (this.disposed) return;
      this.onStatus({
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load photogrammetry scan',
        activeRenderer: 'pbr',
        samples: 0,
        targetSamples: this.targetSamples,
        renderMs: 0,
        converged: false,
      });
    }
  }

  public setState(next: SandboxState, mode: SandboxMode, view: SandboxView) {
    const prevView = this.view;
    this.state = { ...next };
    this.mode = mode;
    this.view = view;
    this.targetSamples = this.defaultTargetSamples;

    const geomChanged =
      prevView !== view ||
      `${next.modifier}|${next.sourceMode}|${next.lightBEnabled}|${next.lightBRole}|${next.yawDeg}|${next.pitchDeg}|${next.rollDeg}` !==
        this.lastGeomSig;
    const matChanged = next.wallPreset !== this.lastMatSig;

    this.syncSceneFromState(false);

    if (geomChanged) this.ptSceneDirty = true;
    if (matChanged) this.ptMaterialsDirty = true;
    this.ptLightsDirty = true;
    this.ptCameraDirty = true;

    if (mode === 'pbr') {
      this.cancelTimers();
      this.activeRenderer = 'pbr';
      this.renderPBR();
      this.emitStatus();
      if (next.liveMotion) this.ensureLiveLoop();
      return;
    }

    if (mode === 'pathtrace') {
      this.cancelTimers();
      this.startPathTrace(true);
      return;
    }

    this.handleInteraction();
  }

  public boostHQ(samples = 128) {
    if (!this.headLoaded) return;
    this.targetSamples = samples;
    if (this.mode === 'pbr') {
      this.mode = 'hybrid';
    }
    this.cancelTimers();
    this.startPathTrace(true);
  }

  public resetOrbit() {
    this.orbitCamera.position.set(1.95, 1.85, 2.75);
    this.controls.target.set(0, EYE_Y - 0.08, 0);
    this.controls.update();
    this.ptCameraDirty = true;
    this.handleInteraction();
  }

  private getActiveCamera(): THREE.PerspectiveCamera {
    return this.view === 'camera' ? this.povCamera : this.orbitCamera;
  }

  private syncSceneFromState(initial: boolean) {
    const s = this.state;
    const eyeWorld = new THREE.Vector3(0, EYE_Y, 0);

    // Wall palette
    const wallPreset = WALL_PRESETS.find((w) => w.id === s.wallPreset) ?? WALL_PRESETS[1];
    this.wallMat.color.set(wallPreset.hex);
    this.ceilMat.color.set(wallPreset.ceilHex);
    const wallColorObj = new THREE.Color(wallPreset.hex);
    const ceilColorObj = new THREE.Color(wallPreset.ceilHex);
    this.lastMatSig = s.wallPreset;

    // Head pose (Yaw -> Pitch -> Roll portrait convention)
    this.headPivot.rotation.set(
      (s.pitchDeg * Math.PI) / 180,
      (s.yawDeg * Math.PI) / 180,
      (s.rollDeg * Math.PI) / 180,
      'YXZ',
    );

    // Camera POV focal length & working distance (classic portrait framing)
    const camDist = s.focalLengthMm >= 85 ? 1.55 : s.focalLengthMm >= 70 ? 1.40 : s.focalLengthMm >= 50 ? 1.25 : 1.05;
    const camPos = new THREE.Vector3(0, EYE_Y + 0.01, camDist);
    const aspect = Math.max(0.25, this.container.clientWidth / Math.max(1, this.container.clientHeight));
    this.povCamera.position.copy(camPos);
    this.povCamera.lookAt(0, EYE_Y - 0.055, 0);
    this.povCamera.aspect = aspect;
    this.povCamera.fov = focalLengthToVerticalFovDeg(s.focalLengthMm, aspect);
    this.povCamera.fStop = s.aperture;
    this.povCamera.focusDistance = camPos.distanceTo(eyeWorld);
    this.povCamera.updateProjectionMatrix();

    // Update room wall culling: FrontSide in PBR++ room orbit view so camera sees inside,
    // DoubleSide inside path tracing / Camera POV so bounce light stays trapped!
    const wallSide = this.view === 'room' && this.activeRenderer === 'pbr' ? THREE.FrontSide : THREE.DoubleSide;
    this.wallMat.side = wallSide;
    this.ceilMat.side = wallSide;
    this.floorMat.side = THREE.DoubleSide;

    // Toggle camera/strobe visibility cleanly (Camera POV hides tripod + distracting gear)
    const showProps = this.view === 'room';
    this.camProp.root.visible = showProps;
    this.camProp.setPositionAndTarget(camPos, new THREE.Vector3(0, EYE_Y - 0.04, 0));

    // Light A coordinates
    const keyColor = new THREE.Color(kelvinToHex(s.kelvin));
    const evMult = Math.pow(2, s.powerEv);

    const srcA = clampToRoom(sphericalToPos(s.azimuthDeg, s.elevationDeg, s.distanceM, eyeWorld));
    let aimA = eyeWorld.clone();
    let isWindow = s.sourceMode === 'window';
    let isBounce = s.sourceMode === 'left-wall' || s.sourceMode === 'ceiling';

    if (s.sourceMode === 'left-wall') {
      // Aim strobe straight at clean left wall just forward of the subject
      aimA.set(LEFT_X + 0.02, EYE_Y + 0.14, 0.35);
      srcA.set(Math.max(LEFT_X + 0.55, srcA.x + 0.65), EYE_Y + 0.02, Math.max(0.15, srcA.z));
    } else if (s.sourceMode === 'ceiling') {
      aimA.set(0.0, ROOM_H - 0.02, 0.55);
      srcA.set(0.0, 1.38, 1.05);
    }

    // Visual Strobe A prop
    this.strobeA.root.visible = showProps && !isWindow;
    if (this.strobeA.root.visible) {
      this.strobeA.headPivot.position.copy(srcA);
      this.strobeA.headPivot.lookAt(aimA);
      this.strobeA.setModifier(isBounce ? 'bare' : s.modifier, `#${keyColor.getHexString()}`, true);
      this.strobeA.setStandHeight(srcA);
    }

    // Light B coordinates
    const posB = new THREE.Vector3(
      s.lightBRole === 'background' ? 0.0 : s.lightBRole === 'rim' ? 1.15 : 0.25,
      s.lightBRole === 'background' ? 0.42 : s.lightBRole === 'rim' ? 1.85 : 1.05,
      s.lightBRole === 'background' ? -0.95 : s.lightBRole === 'rim' ? -1.05 : 1.35,
    );
    const targetB =
      s.lightBRole === 'background' ? new THREE.Vector3(0, EYE_Y + 0.05, BACK_Z + 0.02) : eyeWorld.clone();
    const colorB = new THREE.Color(s.lightBRole === 'background' ? '#ffd5a8' : '#f4f6ff');
    const evB = Math.pow(2, s.lightBPowerEv);

    this.strobeB.root.visible = showProps && s.lightBEnabled;
    if (this.strobeB.root.visible) {
      this.strobeB.headPivot.position.copy(posB);
      this.strobeB.headPivot.lookAt(targetB);
      this.strobeB.setModifier('bare', `#${colorB.getHexString()}`, true);
      this.strobeB.setStandHeight(posB);
    }

    // Reset all PBR lights first
    this.pbrKeySpot.intensity = 0;
    this.pbrKeyRect.intensity = 0;
    this.pbrBounceFillRect.intensity = 0;
    this.pbrBounceFillSpot.intensity = 0;
    this.pbrWinRect.intensity = 0;
    this.pbrWinSpot.intensity = 0;
    this.pbrLightBSpot.intensity = 0;

    // Reset all PT lights first
    this.ptKeySpot.intensity = 0;
    this.ptKeyArea.intensity = 0;
    this.ptWinArea.intensity = 0;
    this.ptLightBSpot.intensity = 0;
    this.ptLightBArea.intensity = 0;

    // Calibrated unified lighting energy so PBR++ and Path Trace match tightly!
    if (isWindow) {
      const winPos = new THREE.Vector3(LEFT_X - 0.14, WIN_CENTER_Y, WIN_CENTER_Z);
      // PBR window
      orientLightNegZ(this.pbrWinRect, winPos, eyeWorld);
      this.pbrWinRect.color.copy(keyColor);
      this.pbrWinRect.intensity = 5.2 * evMult;

      this.pbrWinSpot.position.copy(winPos);
      this.pbrWinSpot.target.position.copy(eyeWorld);
      this.pbrWinSpot.color.copy(keyColor);
      this.pbrWinSpot.intensity = 10.5 * evMult;

      // Path Trace window: real rectangular area light OUTSIDE recessed window frame!
      orientLightNegZ(this.ptWinArea, winPos, new THREE.Vector3(0.4, WIN_CENTER_Y - 0.18, WIN_CENTER_Z - 0.15));
      this.ptWinArea.width = WIN_W + 0.08;
      this.ptWinArea.height = WIN_H + 0.08;
      this.ptWinArea.color.copy(keyColor);
      this.ptWinArea.intensity = 6.2 * evMult;
    } else if (isBounce) {
      const bounceWallColor = s.sourceMode === 'left-wall' ? wallColorObj : ceilColorObj;
      const hitPos = aimA.clone();
      const virtualPos =
        s.sourceMode === 'left-wall'
          ? new THREE.Vector3(LEFT_X + 0.12, EYE_Y + 0.14, 0.35)
          : new THREE.Vector3(0.0, ROOM_H - 0.12, 0.55);

      // PBR real wall illumination spot (NO white sticker circle!)
      this.pbrKeySpot.position.copy(srcA);
      this.pbrKeySpot.target.position.copy(hitPos);
      this.pbrKeySpot.color.copy(keyColor);
      this.pbrKeySpot.angle = Math.PI / 2.6;
      this.pbrKeySpot.penumbra = 0.85;
      this.pbrKeySpot.intensity = 14.0 * evMult;

      // PBR calibrated virtual bounce source tinted by wall paint
      orientLightNegZ(this.pbrBounceFillRect, virtualPos, eyeWorld);
      this.pbrBounceFillRect.width = 1.6;
      this.pbrBounceFillRect.height = 1.4;
      this.pbrBounceFillRect.color.copy(keyColor).multiply(bounceWallColor);
      this.pbrBounceFillRect.intensity = (s.sourceMode === 'left-wall' ? 4.8 : 3.4) * evMult;

      this.pbrBounceFillSpot.position.copy(virtualPos);
      this.pbrBounceFillSpot.target.position.copy(eyeWorld);
      this.pbrBounceFillSpot.color.copy(keyColor).multiply(bounceWallColor);
      this.pbrBounceFillSpot.intensity = (s.sourceMode === 'left-wall' ? 11.5 : 8.5) * evMult;

      // PATH TRACE: ONLY the real strobe aimed at the wall/ceiling — 100% genuine multi-bounce GI!
      this.ptKeySpot.position.copy(srcA);
      this.ptKeySpot.target.position.copy(hitPos);
      this.ptKeySpot.color.copy(keyColor);
      this.ptKeySpot.angle = Math.PI / 2.3;
      this.ptKeySpot.penumbra = 0.78;
      this.ptKeySpot.radius = 0.045;
      this.ptKeySpot.intensity = 115.0 * evMult;
    } else {
      // Direct strobe with chosen modifier
      const diam = modifierDiameter(s.modifier);
      const isSoftArea = s.modifier === 'octabox-90' || s.modifier === 'diffuser-60' || s.modifier === 'ak-r11-dome';
      const dist = srcA.distanceTo(eyeWorld);

      // PBR direct
      this.pbrKeySpot.position.copy(srcA);
      this.pbrKeySpot.target.position.copy(eyeWorld);
      this.pbrKeySpot.color.copy(keyColor);
      this.pbrKeySpot.angle = s.modifier === 'ak-r15-grid' ? 0.34 : Math.PI / 3.1;
      this.pbrKeySpot.penumbra = isSoftArea ? Math.min(0.95, 0.45 + diam * 0.55) : 0.32;
      this.pbrKeySpot.shadow.radius = isSoftArea ? Math.min(11, 2.5 + diam * 9.5) : 1.5;
      this.pbrKeySpot.intensity = 3.5 * dist * dist * evMult;

      if (isSoftArea) {
        orientLightNegZ(this.pbrKeyRect, srcA, eyeWorld);
        this.pbrKeyRect.width = diam;
        this.pbrKeyRect.height = diam;
        this.pbrKeyRect.color.copy(keyColor);
        this.pbrKeyRect.intensity = (1.85 / Math.max(0.18, diam)) * evMult;
      }

      // Path Trace direct
      if (isSoftArea) {
        const area = (Math.PI / 4) * diam * diam;
        orientLightNegZ(this.ptKeyArea, srcA, eyeWorld);
        this.ptKeyArea.isCircular = true;
        this.ptKeyArea.width = diam;
        this.ptKeyArea.height = diam;
        this.ptKeyArea.color.copy(keyColor);
        // Constant radiant flux scaling across modifier diameters!
        this.ptKeyArea.intensity = (10.5 / Math.max(0.025, area)) * evMult;
      } else {
        this.ptKeySpot.position.copy(srcA);
        this.ptKeySpot.target.position.copy(eyeWorld);
        this.ptKeySpot.color.copy(keyColor);
        this.ptKeySpot.angle = s.modifier === 'ak-r15-grid' ? 0.30 : 0.72;
        this.ptKeySpot.penumbra = s.modifier === 'ak-r15-grid' ? 0.42 : 0.35;
        this.ptKeySpot.radius = 0.04;
        this.ptKeySpot.intensity = 11.2 * dist * dist * evMult;
      }
    }

    // Light B (background wall lift, rim, or axial fill)
    if (s.lightBEnabled) {
      this.pbrLightBSpot.position.copy(posB);
      this.pbrLightBSpot.target.position.copy(targetB);
      this.pbrLightBSpot.color.copy(colorB);
      this.pbrLightBSpot.angle = s.lightBRole === 'background' ? Math.PI / 2.6 : Math.PI / 3.4;
      this.pbrLightBSpot.intensity = (s.lightBRole === 'background' ? 12.0 : 4.6) * evB;

      this.ptLightBSpot.position.copy(posB);
      this.ptLightBSpot.target.position.copy(targetB);
      this.ptLightBSpot.color.copy(colorB);
      this.ptLightBSpot.angle = s.lightBRole === 'background' ? Math.PI / 2.4 : 0.65;
      this.ptLightBSpot.penumbra = 0.85;
      this.ptLightBSpot.radius = 0.045;
      this.ptLightBSpot.intensity = (s.lightBRole === 'background' ? 24.0 : 10.0) * evB;
    }

    this.pbrHemi.color.copy(ceilColorObj).lerp(new THREE.Color(0xffffff), 0.3);
    this.pbrHemi.intensity = wallPreset.id === 'charcoal' ? (this.view === 'room' ? 0.24 : 0.08) : 0.16;

    this.lastGeomSig = `${s.modifier}|${s.sourceMode}|${s.lightBEnabled}|${s.lightBRole}|${s.yawDeg}|${s.pitchDeg}|${s.rollDeg}`;

    if (initial) {
      this.scene.updateMatrixWorld(true);
    }
  }

  private setActiveLightRig(target: 'pbr' | 'pathtrace') {
    const pbrActive = target === 'pbr';
    this.pbrGroup.visible = pbrActive;
    this.pbrKeySpot.visible = pbrActive && this.pbrKeySpot.intensity > 0;
    this.pbrKeyRect.visible = pbrActive && this.pbrKeyRect.intensity > 0;
    this.pbrBounceFillRect.visible = pbrActive && this.pbrBounceFillRect.intensity > 0;
    this.pbrBounceFillSpot.visible = pbrActive && this.pbrBounceFillSpot.intensity > 0;
    this.pbrLightBSpot.visible = pbrActive && this.pbrLightBSpot.intensity > 0;
    this.pbrWinRect.visible = pbrActive && this.pbrWinRect.intensity > 0;
    this.pbrWinSpot.visible = pbrActive && this.pbrWinSpot.intensity > 0;
    this.pbrHemi.visible = pbrActive;

    const ptActive = !pbrActive;
    this.ptGroup.visible = ptActive;
    this.ptKeySpot.visible = ptActive && this.ptKeySpot.intensity > 0;
    this.ptKeyArea.visible = ptActive && this.ptKeyArea.intensity > 0;
    this.ptWinArea.visible = ptActive && this.ptWinArea.intensity > 0;
    this.ptLightBSpot.visible = ptActive && this.ptLightBSpot.intensity > 0;
    this.ptLightBArea.visible = ptActive && this.ptLightBArea.intensity > 0;
  }

  private isSoftwareRenderer(): boolean {
    try {
      const gl = this.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (!dbg) return false;
      const r = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      return /swiftshader|llvmpipe|software/i.test(r);
    } catch {
      return false;
    }
  }

  private cancelTimers() {
    if (this.settleTimer !== null) {
      window.clearTimeout(this.settleTimer);
      this.settleTimer = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.gpuFence) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      gl.deleteSync?.(this.gpuFence);
      this.gpuFence = null;
    }
  }

  private handleInteraction() {
    this.cancelTimers();
    this.activeRenderer = 'pbr';
    this.renderPBR();
    this.emitStatus();

    if (this.state.liveMotion) {
      this.ensureLiveLoop();
      return;
    }
    this.maybeSchedulePathTrace();
  }

  private maybeSchedulePathTrace() {
    if (this.disposed || !this.headLoaded || this.mode === 'pbr') return;
    if (this.state.liveMotion && this.mode === 'hybrid') return;

    this.settleTimer = window.setTimeout(() => {
      this.settleTimer = null;
      this.startPathTrace();
    }, 240);
  }

  private ensureLiveLoop() {
    if (this.disposed || !this.state.liveMotion || this.activeRenderer !== 'pbr') return;
    if (this.rafId !== null) return;

    const tick = () => {
      if (this.disposed || !this.state.liveMotion || this.activeRenderer !== 'pbr') {
        this.rafId = null;
        return;
      }
      const t = (performance.now() - this.liveStartMs) / 1000;
      const swayYaw = Math.sin(t * 0.72) * 1.4 + Math.sin(t * 0.31) * 0.7;
      const swayPitch = Math.sin(t * 1.05 + 0.8) * 0.9;
      const swayRoll = Math.sin(t * 0.55 + 1.9) * 0.6;
      this.headPivot.rotation.set(
        ((this.state.pitchDeg + swayPitch) * Math.PI) / 180,
        ((this.state.yawDeg + swayYaw) * Math.PI) / 180,
        ((this.state.rollDeg + swayRoll) * Math.PI) / 180,
        'YXZ',
      );
      this.renderPBR();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private renderPBR() {
    if (this.disposed) return;
    this.activeRenderer = 'pbr';
    this.setActiveLightRig('pbr');
    this.scene.environment = this.envPMREM.texture;
    this.scene.environmentIntensity = 0.24;
    this.renderer.toneMappingExposure = 1.05;

    // Ensure walls cull toward orbit camera in Room view
    const wallSide = this.view === 'room' ? THREE.FrontSide : THREE.DoubleSide;
    this.wallMat.side = wallSide;
    this.ceilMat.side = wallSide;

    const cam = this.getActiveCamera();
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    cam.aspect = w / h;
    if (this.view === 'camera') {
      cam.fov = focalLengthToVerticalFovDeg(this.state.focalLengthMm, w / h);
    }
    cam.updateProjectionMatrix();
    this.renderer.render(this.scene, cam);
  }

  private ensurePathTracer(): WebGLPathTracer {
    if (!this.pathTracer) {
      const pt = new WebGLPathTracer(this.renderer);
      const isSw = this.isSoftwareRenderer();
      pt.bounces = isSw ? 4 : 5;
      pt.multipleImportanceSampling = true;
      pt.filterGlossyFactor = 0.85;
      pt.renderDelay = 0;
      pt.minSamples = 1;
      pt.fadeDuration = 0;
      pt.dynamicLowRes = false;
      pt.rasterizeScene = false;
      pt.renderToCanvas = true;
      pt.textureSize.set(1024, 1024);
      pt.renderScale = isSw
        ? 0.45
        : this.isMobile
          ? 0.62
          : Math.min(1.0, 1.25 / Math.min(window.devicePixelRatio || 1, 2));
      pt.tiles.set(this.isMobile ? 3 : 2, this.isMobile ? 3 : 2);
      this.pathTracer = pt;
    }
    return this.pathTracer;
  }

  private startPathTrace(forceReset = false) {
    if (this.disposed || !this.headLoaded) return;
    this.cancelTimers();
    this.activeRenderer = 'pathtrace';
    this.ptStartTime = performance.now();

    // Freeze head cleanly at exact pose during path trace
    this.headPivot.rotation.set(
      (this.state.pitchDeg * Math.PI) / 180,
      (this.state.yawDeg * Math.PI) / 180,
      (this.state.rollDeg * Math.PI) / 180,
      'YXZ',
    );

    // Explicitly toggle every individual light.visible so three-gpu-pathtracer's
    // getLights() (which ignores parent.visible!) only samples active PT lights!
    this.setActiveLightRig('pathtrace');
    this.wallMat.side = THREE.DoubleSide;
    this.ceilMat.side = THREE.DoubleSide;
    this.scene.environment = this.envEquirect;
    this.scene.environmentIntensity = 0.06;
    this.renderer.toneMappingExposure = 1.05;

    const cam = this.getActiveCamera();
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    cam.aspect = w / h;
    if (this.view === 'camera') {
      cam.fov = focalLengthToVerticalFovDeg(this.state.focalLengthMm, w / h);
    }
    cam.updateProjectionMatrix();
    this.scene.updateMatrixWorld(true);

    const pt = this.ensurePathTracer();
    try {
      if (this.ptSceneDirty || pt.scene !== this.scene) {
        pt.setScene(this.scene, cam);
        this.ptSceneDirty = false;
        this.ptLightsDirty = false;
        this.ptCameraDirty = false;
        this.ptMaterialsDirty = false;
      } else {
        if (this.ptMaterialsDirty) {
          pt.updateMaterials();
          this.ptMaterialsDirty = false;
        }
        if (this.ptLightsDirty) {
          pt.updateLights();
          this.ptLightsDirty = false;
        }
        if (this.ptCameraDirty || pt.camera !== cam) {
          pt.setCamera(cam);
          pt.updateCamera();
          this.ptCameraDirty = false;
        }
        if (forceReset) pt.reset();
      }
    } catch (err) {
      this.activeRenderer = 'pbr';
      this.renderPBR();
      this.onStatus({
        loading: false,
        error: err instanceof Error ? err.message : 'Path tracer initialization failed',
        activeRenderer: 'pbr',
        samples: 0,
        targetSamples: this.targetSamples,
        renderMs: 0,
        converged: false,
      });
      return;
    }

    this.emitStatus();
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const canFence = typeof gl.fenceSync === 'function' && typeof gl.clientWaitSync === 'function';

    const step = () => {
      if (this.disposed || this.activeRenderer !== 'pathtrace' || !this.pathTracer) {
        this.rafId = null;
        return;
      }

      if (canFence && this.gpuFence) {
        const waitRes = gl.clientWaitSync(this.gpuFence, 0, 0);
        if (waitRes === gl.TIMEOUT_EXPIRED) {
          this.rafId = requestAnimationFrame(step);
          return;
        }
        gl.deleteSync(this.gpuFence);
        this.gpuFence = null;
      }

      this.pathTracer.renderSample();
      if (canFence) {
        this.gpuFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      }

      this.lastRenderMs = Math.round(performance.now() - this.ptStartTime);
      const spp = Math.floor(this.pathTracer.samples);

      if (spp <= 4 || spp % 4 === 0 || spp >= this.targetSamples) {
        this.emitStatus();
      }

      if (spp < this.targetSamples) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
        this.emitStatus();
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  private emitStatus() {
    const spp = this.activeRenderer === 'pathtrace' && this.pathTracer ? Math.floor(this.pathTracer.samples) : 0;
    this.onStatus({
      loading: !this.headLoaded,
      error: null,
      activeRenderer: this.activeRenderer,
      samples: spp,
      targetSamples: this.targetSamples,
      renderMs: this.lastRenderMs,
      converged: this.activeRenderer === 'pathtrace' && spp >= this.targetSamples,
    });
  }

  public resize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.orbitCamera.aspect = w / h;
    this.orbitCamera.updateProjectionMatrix();
    this.povCamera.aspect = w / h;
    this.povCamera.fov = focalLengthToVerticalFovDeg(this.state.focalLengthMm, w / h);
    this.povCamera.updateProjectionMatrix();
    this.ptCameraDirty = true;

    if (this.activeRenderer === 'pathtrace') {
      this.renderPBR();
      this.maybeSchedulePathTrace();
    } else {
      this.renderPBR();
    }
  }

  public dispose() {
    this.disposed = true;
    this.cancelTimers();
    this.resizeObs.disconnect();
    this.controls.dispose();
    this.pathTracer?.dispose();
    this.strobeA.dispose();
    this.strobeB.dispose();
    this.camProp.dispose();
    this.pedestalHandle?.dispose();
    this.headMesh?.geometry.dispose();
    this.skinMat?.dispose();
    this.skinTextures.forEach((t) => t.dispose());
    this.plasterTex.dispose();
    this.oakTex.dispose();
    this.roomGeoms.forEach((g) => g.dispose());
    this.wallMat.dispose();
    this.ceilMat.dispose();
    this.floorMat.dispose();
    this.trimMat.dispose();
    this.envPMREM.dispose();
    this.pmrem.dispose();
    this.envEquirect.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    // Keep unused references silenced cleanly
    void this.roomWallMeshes;
    void this.roomCeilMeshes;
    void this.roomFloorMesh;
  }
}
