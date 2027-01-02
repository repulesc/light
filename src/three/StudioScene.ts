import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { focalLengthToVerticalFovDeg } from '../lib/physics/optics';
import { getReflectorPosition } from '../lib/physics/radiosity';
import type { RoomConfig, SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';
import { BUST_BASE_Y, BUST_BASE_Z, createPortraitBust, type HeadAssembly } from './headGeometry';
import { createLightingRig, type LightingRigHandle } from './lightingRig';
import { createOverlays, type OverlaysHandle } from './overlays';
import { createPedestal } from './studioProps';
import {
  createPlasterTextures,
  createStudioEnvMap,
  type ProceduralSurfaceSet,
} from './studioTextures';

export interface StudioSceneOptions {
  container: HTMLElement;
  isMobile?: boolean;
}

export class StudioScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private studioEnv: { envMap: THREE.Texture; dispose: () => void };
  private plasterTex: ProceduralSurfaceSet;
  private orbitCamera: THREE.PerspectiveCamera;
  private povCamera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private head: HeadAssembly;
  private pedestal: { group: THREE.Group; dispose: () => void } | null = null;
  private lastPedestalEyeY = -1;
  private rig: LightingRigHandle;
  private overlays: OverlaysHandle;
  private roomGroup: THREE.Group;
  private wallMats: THREE.MeshStandardMaterial[] = [];
  private wallMeshes: Array<THREE.Mesh | THREE.LineSegments> = [];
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

    // Subtle grounded architectural PMREM gradient for metals, lens glass & clay sheen
    this.studioEnv = createStudioEnvMap(this.renderer);
    this.scene.environment = this.studioEnv.envMap;
    this.scene.environmentIntensity = 0.24;

    this.plasterTex = createPlasterTextures();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.orbitCamera = new THREE.PerspectiveCamera(40, w / h, 0.08, 30);
    this.orbitCamera.position.set(1.75, 2.05, 3.05);

    this.povCamera = new THREE.PerspectiveCamera(32, 1.33, 0.08, 20);

    this.controls = new OrbitControls(this.orbitCamera, this.renderer.domElement);
    this.controls.enableDamping = false;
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

  private ensurePedestal(eyeHeightM: number) {
    if (this.pedestal && Math.abs(eyeHeightM - this.lastPedestalEyeY) < 0.008) return;
    if (this.pedestal) {
      this.scene.remove(this.pedestal.group);
      this.pedestal.dispose();
    }
    // Flush strictly beneath bust bottom (-0.25302) -> ZERO upward clipping into chest!
    const topY = Math.max(0.35, eyeHeightM + BUST_BASE_Y - 0.0005);
    this.pedestal = createPedestal(topY);
    this.pedestal.group.position.set(0, 0, BUST_BASE_Z);
    this.scene.add(this.pedestal.group);
    this.lastPedestalEyeY = eyeHeightM;
  }

  private buildRoomBox(room: RoomConfig) {
    const sig = `${room.widthM}|${room.lengthM}|${room.heightM}|${room.subjectToBackWallM}|${room.wallColor}|${room.wallClutter}|${room.ceilingColor}|${room.floorColor}`;
    if (sig === this.currentRoomSig) return;
    this.currentRoomSig = sig;

    this.wallMeshes.forEach((m) => {
      m.geometry.dispose();
      if (m instanceof THREE.LineSegments) {
        (m.material as THREE.Material).dispose();
      }
    });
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
      roughness: room.wallClutter === 'glossy' ? 0.30 : 1.0,
      roughnessMap: room.wallClutter === 'glossy' ? null : this.plasterTex.roughnessMap,
      normalMap: this.plasterTex.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      metalness: 0.0,
      side: THREE.FrontSide,
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(room.ceilingColor),
      roughness: 1.0,
      roughnessMap: this.plasterTex.roughnessMap,
      normalMap: this.plasterTex.normalMap,
      normalScale: new THREE.Vector2(0.14, 0.14),
      side: THREE.FrontSide,
    });
    // Minimalist homogeneous neutral matte studio floor (zero wood grain / planks!)
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(room.floorColor).lerp(new THREE.Color('#3c3d42'), 0.68),
      roughness: 0.92,
      roughnessMap: this.plasterTex.roughnessMap,
      metalness: 0.0,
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
      new THREE.LineBasicMaterial({ color: 0x2c2c32, transparent: true, opacity: 0.42 }),
    );
    edgeLines.position.set(0, h / 2, centerZ);
    this.roomGroup.add(edgeLines);
    this.wallMeshes.push(edgeLines);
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
    this.ensurePedestal(evalRes.eyeHeightM);

    // Position bust at exact eye-line height + apply static head pose
    this.head.root.position.set(0, evalRes.eyeHeightM, 0);
    const pose = sceneCfg.headPose;
    this.head.setPose(pose?.yawDeg ?? 0, pose?.pitchDeg ?? 0, pose?.rollDeg ?? 0);
    this.head.updateCatchlights(sceneCfg, evalRes);

    // Update Camera POV to match focal length (40 mm, 24–70 mm)
    this.povCamera.position.set(evalRes.cameraPos.x, evalRes.cameraPos.y, evalRes.cameraPos.z);
    this.povCamera.lookAt(0, evalRes.eyeHeightM - 0.03, 0);

    // Shift BOTH controls.target.y AND orbitCamera.position.y together on standing<->seated switch
    // (fixes Lindbergh AK-R14 45° overhead camera jump bug!)
    if (Math.abs(this.controls.target.y - evalRes.eyeHeightM) > 0.015) {
      const dy = evalRes.eyeHeightM - this.controls.target.y;
      this.controls.target.y += dy;
      this.orbitCamera.position.y += dy;
      this.controls.update();
    }

    this.rig.update(sceneCfg, evalRes, this.showOverlays);
    this.overlays.update(sceneCfg, evalRes, this.showOverlays);

    this.scheduleRender();
  }

  public frameForScene(sceneCfg: SceneConfig, evalRes: SceneEvaluation) {
    const eyeY = evalRes.eyeHeightM;
    const target = new THREE.Vector3(0, eyeY + 0.04, 0);
    const enabledLights = evalRes.lights.filter((l) => l.enabled);
    const hasHighOrBig = enabledLights.some(
      (l) => l.sourcePos.y > eyeY + 0.80 || l.effectiveDiameterM >= 1.5,
    );
    const radius = hasHighOrBig ? 3.80 : 3.40;
    const camY = eyeY + (hasHighOrBig ? 1.15 : 0.90);

    const blockers: Array<{ pos: THREE.Vector3; rad: number }> = enabledLights.map((lt) => ({
      pos: new THREE.Vector3(lt.sourcePos.x, lt.sourcePos.y, lt.sourcePos.z),
      rad: Math.max(0.24, lt.effectiveDiameterM * 0.42),
    }));
    if (sceneCfg.reflector.enabled) {
      const keyAz = evalRes.primaryKey
        ? evalRes.primaryKey.effectiveAzimuthDeg
        : (evalRes.window?.azimuthDeg ?? 0);
      const rp = getReflectorPosition(sceneCfg.reflector, evalRes.headPos, keyAz);
      blockers.push({ pos: new THREE.Vector3(rp.x, rp.y, rp.z), rad: 0.52 });
    }

    const hasOppositePair =
      enabledLights.length >= 2 &&
      enabledLights.some((l) => l.sourcePos.x < -0.25) &&
      enabledLights.some((l) => l.sourcePos.x > 0.25);

    const candidatesDeg = [30, -35, 0, 54, -54];
    let bestScore = -Infinity;
    let bestPos = new THREE.Vector3(1.75, camY, 3.05);
    const seg = new THREE.Vector3();
    const toB = new THREE.Vector3();
    const closest = new THREE.Vector3();

    for (const deg of candidatesDeg) {
      const rad = (deg * Math.PI) / 180;
      const cand = new THREE.Vector3(Math.sin(rad) * radius, camY, Math.cos(rad) * radius);
      seg.subVectors(target, cand);
      const segLenSq = seg.lengthSq();
      let minClear = 2.0;
      for (const b of blockers) {
        toB.subVectors(b.pos, cand);
        const t = segLenSq > 1e-6 ? toB.dot(seg) / segLenSq : 0;
        if (t > 0.05 && t < 0.95) {
          closest.copy(cand).addScaledVector(seg, t);
          const clear = closest.distanceTo(b.pos) - b.rad;
          if (clear < minClear) minClear = clear;
        }
      }
      let score = minClear;
      if (deg === 30) score += 0.08;
      if (deg === 0 && hasOppositePair) score += 0.10;
      if (score > bestScore) {
        bestScore = score;
        bestPos = cand;
      }
    }

    this.orbitCamera.position.copy(bestPos);
    this.controls.target.copy(target);
    this.controls.update();
    this.scheduleRender();
  }

  public resetOrbit() {
    if (this.lastSceneCfg && this.lastEval) {
      this.frameForScene(this.lastSceneCfg, this.lastEval);
      return;
    }
    const eyeY = this.lastEval?.eyeHeightM ?? 1.15;
    this.orbitCamera.position.set(1.75, eyeY + 0.90, 3.05);
    this.controls.target.set(0, eyeY + 0.04, 0);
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
    if (this.pedestal) this.pedestal.dispose();
    this.rig.dispose();
    this.overlays.dispose();
    this.wallMeshes.forEach((m) => {
      m.geometry.dispose();
      if (m instanceof THREE.LineSegments) {
        (m.material as THREE.Material).dispose();
      }
    });
    this.wallMats.forEach((m) => m.dispose());
    this.plasterTex.dispose();
    this.studioEnv.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
