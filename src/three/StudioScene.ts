import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { focalLengthToVerticalFovDeg } from '../lib/physics/optics';
import type { RoomConfig, SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';
import { createPortraitBust, type HeadAssembly } from './headGeometry';
import { createLightingRig, type LightingRigHandle } from './lightingRig';
import { createOverlays, type OverlaysHandle } from './overlays';

export interface StudioSceneOptions {
  container: HTMLElement;
  isMobile?: boolean;
}

export class StudioScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private orbitCamera: THREE.PerspectiveCamera;
  private povCamera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private head: HeadAssembly;
  private rig: LightingRigHandle;
  private overlays: OverlaysHandle;
  private roomGroup: THREE.Group;
  private wallMats: THREE.MeshStandardMaterial[] = [];
  private wallMeshes: THREE.Mesh[] = [];
  private currentRoomSig = '';
  private rafId: number | null = null;
  private resizeObs: ResizeObserver;
  private disposed = false;

  private activeMode: 'room' | 'camera' = 'room';
  private showPip = true;
  private showOverlays = true;
  private lastSceneCfg: SceneConfig | null = null;
  private lastEval: SceneEvaluation | null = null;

  constructor({ container, isMobile = false }: StudioSceneOptions) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const maxDpr = isMobile ? 1.5 : 2.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setScissorTest(false);
    this.renderer.setClearColor(0x050507, 1);

    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050507);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.orbitCamera = new THREE.PerspectiveCamera(40, w / h, 0.08, 30);
    this.orbitCamera.position.set(1.65, 1.7, 2.55);

    this.povCamera = new THREE.PerspectiveCamera(32, 1.33, 0.08, 20);

    this.controls = new OrbitControls(this.orbitCamera, this.renderer.domElement);
    this.controls.enableDamping = false; // Pure on-demand rendering: zero idle CPU/GPU drain!
    this.controls.target.set(0, 1.15, 0);
    this.controls.minDistance = 0.65;
    this.controls.maxDistance = 8.5;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.update();
    this.controls.addEventListener('change', () => this.scheduleRender());

    this.roomGroup = new THREE.Group();
    this.scene.add(this.roomGroup);

    this.head = createPortraitBust(() => this.scheduleRender());
    this.scene.add(this.head.root);

    this.rig = createLightingRig(isMobile);
    this.scene.add(this.rig.group);

    this.overlays = createOverlays();
    this.scene.add(this.overlays.group);

    this.resize();
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
  }

  private buildRoomBox(room: RoomConfig) {
    const sig = `${room.widthM}|${room.lengthM}|${room.heightM}|${room.subjectToBackWallM}|${room.wallColor}|${room.ceilingColor}|${room.floorColor}`;
    if (sig === this.currentRoomSig) return;
    this.currentRoomSig = sig;

    this.wallMeshes.forEach((m) => m.geometry.dispose());
    this.wallMats.forEach((m) => m.dispose());
    this.roomGroup.clear();
    this.wallMeshes = [];
    this.wallMats = [];

    const w = room.widthM;
    const l = room.lengthM;
    const h = room.heightM;
    const halfW = w / 2;
    const backZ = -room.subjectToBackWallM;
    const frontZ = l - room.subjectToBackWallM;
    const centerZ = (backZ + frontZ) / 2;

    const wallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(room.wallColor),
      roughness: room.wallClutter === 'glossy' ? 0.28 : 0.88,
      metalness: 0.0,
      side: THREE.FrontSide, // Automatically hides near walls when orbiting outside!
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(room.ceilingColor),
      roughness: 0.9,
      side: THREE.FrontSide,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(room.floorColor),
      roughness: 0.82,
      side: THREE.FrontSide,
    });

    this.wallMats.push(wallMat, ceilMat, floorMat);

    const makePlane = (
      pw: number,
      ph: number,
      mat: THREE.MeshStandardMaterial,
      pos: [number, number, number],
      rot: [number, number, number],
    ) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.receiveShadow = true;
      this.roomGroup.add(m);
      this.wallMeshes.push(m);
    };

    // Floor (+Y normal)
    makePlane(w, l, floorMat, [0, 0, centerZ], [-Math.PI / 2, 0, 0]);
    // Ceiling (-Y normal)
    makePlane(w, l, ceilMat, [0, h, centerZ], [Math.PI / 2, 0, 0]);
    // Back wall behind subject (+Z normal)
    makePlane(w, h, wallMat, [0, h / 2, backZ], [0, 0, 0]);
    // Front wall behind camera (-Z normal)
    makePlane(w, h, wallMat, [0, h / 2, frontZ], [0, Math.PI, 0]);
    // Left wall (+X normal)
    makePlane(l, h, wallMat, [-halfW, h / 2, centerZ], [0, Math.PI / 2, 0]);
    // Right wall (-X normal)
    makePlane(l, h, wallMat, [halfW, h / 2, centerZ], [0, -Math.PI / 2, 0]);

    // Subtle wireframe outline of room bounds
    const edgesGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, l));
    const edgeLines = new THREE.LineSegments(
      edgesGeom,
      new THREE.LineBasicMaterial({ color: 0x2c2c32, transparent: true, opacity: 0.55 }),
    );
    edgeLines.position.set(0, h / 2, centerZ);
    this.roomGroup.add(edgeLines);
    this.wallMeshes.push(edgeLines as unknown as THREE.Mesh);
  }

  public setState(
    sceneCfg: SceneConfig,
    evalRes: SceneEvaluation,
    opts?: { viewMode?: 'room' | 'camera'; showOverlays?: boolean; showPip?: boolean },
  ) {
    this.lastSceneCfg = sceneCfg;
    this.lastEval = evalRes;
    if (opts?.viewMode) this.activeMode = opts.viewMode;
    if (typeof opts?.showOverlays === 'boolean') this.showOverlays = opts.showOverlays;
    if (typeof opts?.showPip === 'boolean') this.showPip = opts.showPip;

    this.buildRoomBox(sceneCfg.room);

    // Position bust at exact eye-line height
    this.head.root.position.set(0, evalRes.eyeHeightM, 0);
    this.head.setGlassesVisible(sceneCfg.glasses);
    this.head.updateCatchlights(sceneCfg, evalRes);

    // Update Camera POV to match focal length (40 mm, 24–70 mm)
    this.povCamera.position.set(evalRes.cameraPos.x, evalRes.cameraPos.y, evalRes.cameraPos.z);
    this.povCamera.lookAt(0, evalRes.eyeHeightM - 0.03, 0);

    // Gently re-target orbit if posture changed dramatically
    if (Math.abs(this.controls.target.y - evalRes.eyeHeightM) > 0.25) {
      this.controls.target.y = evalRes.eyeHeightM;
      this.controls.update();
    }

    this.rig.update(sceneCfg, evalRes, this.showOverlays);
    this.overlays.update(sceneCfg, evalRes, this.showOverlays);

    this.scheduleRender();
  }

  public resetOrbit() {
    const eyeY = this.lastEval?.eyeHeightM ?? 1.15;
    this.orbitCamera.position.set(1.65, eyeY + 0.55, 2.55);
    this.controls.target.set(0, eyeY - 0.04, 0);
    this.controls.update();
    this.scheduleRender();
  }

  public setSideProfileView() {
    const eyeY = this.lastEval?.eyeHeightM ?? 1.15;
    this.orbitCamera.position.set(0.68, eyeY + 0.01, 0.08);
    this.controls.target.set(0, eyeY - 0.02, 0.02);
    this.controls.update();
    this.scheduleRender();
  }

  public setTopView() {
    const eyeY = this.lastEval?.eyeHeightM ?? 1.15;
    this.orbitCamera.position.set(0.01, eyeY + 4.2, 0.25);
    this.controls.target.set(0, eyeY, 0);
    this.controls.update();
    this.scheduleRender();
  }

  public resize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.orbitCamera.aspect = w / h;
    this.orbitCamera.updateProjectionMatrix();
    this.scheduleRender();
  }

  private scheduleRender() {
    if (this.disposed || this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.render();
    });
  }

  private render() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const focalMm = this.lastSceneCfg?.camera.focalLengthMm ?? 40;

    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);

    if (this.activeMode === 'camera') {
      // Full-frame Camera POV (hide studio stands, modifiers, floor rings, tripod, rays)
      const prevOv = this.overlays.group.visible;
      this.overlays.group.visible = false;
      if (this.lastSceneCfg && this.lastEval) {
        this.rig.update(this.lastSceneCfg, this.lastEval, false);
      }
      this.povCamera.aspect = w / h;
      this.povCamera.fov = focalLengthToVerticalFovDeg(focalMm, w / h);
      this.povCamera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.povCamera);
      this.overlays.group.visible = prevOv;
      if (this.lastSceneCfg && this.lastEval) {
        this.rig.update(this.lastSceneCfg, this.lastEval, this.showOverlays);
      }
      return;
    }

    // Room Orbit View
    this.renderer.render(this.scene, this.orbitCamera);

    // Live Camera POV Picture-in-Picture on wide screens inside the SAME single WebGL context
    if (this.showPip && w >= 720) {
      const pipW = Math.min(248, Math.round(w * 0.27));
      const pipH = Math.round(pipW * 0.72);
      const pad = 16;
      const x = w - pipW - pad;
      const y = pad;

      const prevOv = this.overlays.group.visible;
      this.overlays.group.visible = false;
      if (this.lastSceneCfg && this.lastEval) {
        this.rig.update(this.lastSceneCfg, this.lastEval, false);
      }

      this.renderer.setScissorTest(true);
      this.renderer.setScissor(x, y, pipW, pipH);
      this.renderer.setViewport(x, y, pipW, pipH);
      this.renderer.clearDepth();

      this.povCamera.aspect = pipW / pipH;
      this.povCamera.fov = focalLengthToVerticalFovDeg(focalMm, pipW / pipH);
      this.povCamera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.povCamera);

      this.renderer.setScissorTest(false);
      this.overlays.group.visible = prevOv;
      if (this.lastSceneCfg && this.lastEval) {
        this.rig.update(this.lastSceneCfg, this.lastEval, this.showOverlays);
      }
    }
  }

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObs.disconnect();
    this.controls.dispose();
    this.head.dispose();
    this.rig.dispose();
    this.overlays.dispose();
    this.wallMeshes.forEach((m) => m.geometry?.dispose?.());
    this.wallMats.forEach((m) => m.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
