import * as THREE from 'three';
import type { ModifierId, MountType } from '../types/lighting';

export interface StrobeRigProp {
  root: THREE.Group;
  yawGroup: THREE.Group;
  tiltPivot: THREE.Group;
  standGroup: THREE.Group;
  tableGroup: THREE.Group;
  floorBase: THREE.Mesh;
  aimAt: (srcPos: THREE.Vector3, targetPos: THREE.Vector3) => void;
  setModifier: (mod: ModifierId, diameterM: number, colorHex: string, active: boolean) => void;
  setMount: (mount: MountType, srcPos: THREE.Vector3, visible: boolean) => void;
  dispose: () => void;
}

export interface CameraTripodProp {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  setPositionAndTarget: (camPos: THREE.Vector3, target: THREE.Vector3) => void;
  dispose: () => void;
}

/**
 * Sleek museum pedestal strictly narrower than the solid bust chest base
 * so the bust rests cleanly ON TOP with zero black collar rim protruding.
 */
export function createPedestal(topY: number): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  group.name = 'GalleryPedestal';

  const matteObsidian = new THREE.MeshStandardMaterial({
    color: 0x1e1f23,
    roughness: 0.72,
    metalness: 0.08,
  });
  const satinGraphite = new THREE.MeshStandardMaterial({
    color: 0x2b2d34,
    roughness: 0.42,
    metalness: 0.55,
  });
  const brassTrim = new THREE.MeshStandardMaterial({
    color: 0x9c8256,
    roughness: 0.34,
    metalness: 0.82,
  });

  const geoms: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geoms.push(g);
    return g;
  };

  const baseH = 0.038;
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.165, 0.185, baseH, 48)), matteObsidian);
  base.position.y = baseH / 2;
  base.receiveShadow = true;

  const capH = 0.032;
  const shaftH = Math.max(0.25, topY - baseH - capH);
  const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.086, shaftH, 40)), matteObsidian);
  shaft.position.y = baseH + shaftH / 2;
  shaft.receiveShadow = true;

  const ribGeom = track(new THREE.BoxGeometry(0.0085, shaftH * 0.96, 0.0085));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeom, satinGraphite);
    rib.position.set(Math.cos(a) * 0.075, baseH + shaftH / 2, Math.sin(a) * 0.075);
    rib.rotation.y = -a;
    rib.receiveShadow = true;
    group.add(rib);
  }

  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.078, 0.0036, 12, 48)), brassTrim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = topY - capH;

  const topPlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.082, 0.076, capH, 48)), satinGraphite);
  topPlate.position.y = topY - capH / 2;
  topPlate.receiveShadow = true;

  group.add(base, shaft, ring, topPlate);

  return {
    group,
    dispose: () => {
      geoms.forEach((g) => g.dispose());
      matteObsidian.dispose();
      satinGraphite.dispose();
      brassTrim.dispose();
    },
  };
}

/**
 * Multi-part mirrorless camera with 24–70 mm f/4 lens barrel, EVF prism, grip,
 * dials, copper accent ring, ball-head, and 3-leg tripod.
 * castShadow is strictly FALSE on all studio prop meshes so equipment never
 * casts distracting fake shadows across the portrait subject!
 */
export function createCameraTripodProp(): CameraTripodProp {
  const root = new THREE.Group();
  root.name = 'CameraTripodProp';

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d1e22, roughness: 0.56, metalness: 0.35 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9, metalness: 0.04 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x5c606a, roughness: 0.32, metalness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xb8743c, roughness: 0.35, metalness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1018,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const geoms: THREE.BufferGeometry[] = [];
  const t = <T extends THREE.BufferGeometry>(g: T): T => {
    geoms.push(g);
    return g;
  };

  const bodyGroup = new THREE.Group();

  const chassis = new THREE.Mesh(t(new THREE.BoxGeometry(0.135, 0.088, 0.052)), bodyMat);
  const grip = new THREE.Mesh(t(new THREE.BoxGeometry(0.032, 0.086, 0.062)), gripMat);
  grip.position.set(-0.056, -0.001, 0.014);

  const evf = new THREE.Mesh(t(new THREE.BoxGeometry(0.048, 0.032, 0.058)), bodyMat);
  evf.position.set(0.004, 0.056, -0.002);
  const hotShoe = new THREE.Mesh(t(new THREE.BoxGeometry(0.022, 0.006, 0.022)), metalMat);
  hotShoe.position.set(0.004, 0.075, -0.004);

  const dialL = new THREE.Mesh(t(new THREE.CylinderGeometry(0.012, 0.012, 0.011, 20)), metalMat);
  dialL.position.set(0.046, 0.049, -0.002);
  const dialR = new THREE.Mesh(t(new THREE.CylinderGeometry(0.011, 0.011, 0.011, 20)), metalMat);
  dialR.position.set(-0.044, 0.049, 0.0);

  const mountRing = new THREE.Mesh(t(new THREE.CylinderGeometry(0.036, 0.038, 0.012, 28)), metalMat);
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.set(0.006, -0.002, 0.032);

  const barrelBack = new THREE.Mesh(t(new THREE.CylinderGeometry(0.037, 0.035, 0.042, 28)), bodyMat);
  barrelBack.rotation.x = Math.PI / 2;
  barrelBack.position.set(0.006, -0.002, 0.058);

  const zoomRing = new THREE.Mesh(t(new THREE.CylinderGeometry(0.0385, 0.0385, 0.028, 28)), gripMat);
  zoomRing.rotation.x = Math.PI / 2;
  zoomRing.position.set(0.006, -0.002, 0.088);

  const barrelFront = new THREE.Mesh(t(new THREE.CylinderGeometry(0.0365, 0.0375, 0.032, 28)), bodyMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0.006, -0.002, 0.114);

  const accentRing = new THREE.Mesh(t(new THREE.TorusGeometry(0.0368, 0.0018, 10, 32)), accentMat);
  accentRing.position.set(0.006, -0.002, 0.104);

  const frontGlass = new THREE.Mesh(t(new THREE.CircleGeometry(0.031, 32)), glassMat);
  frontGlass.position.set(0.006, -0.002, 0.1305);

  const qrPlate = new THREE.Mesh(t(new THREE.BoxGeometry(0.048, 0.012, 0.046)), metalMat);
  qrPlate.position.set(0, -0.05, 0);
  const ball = new THREE.Mesh(t(new THREE.SphereGeometry(0.024, 20, 16)), bodyMat);
  ball.position.set(0, -0.075, 0);
  const neck = new THREE.Mesh(t(new THREE.CylinderGeometry(0.026, 0.030, 0.038, 20)), metalMat);
  neck.position.set(0, -0.105, 0);

  bodyGroup.add(
    chassis,
    grip,
    evf,
    hotShoe,
    dialL,
    dialR,
    mountRing,
    barrelBack,
    zoomRing,
    barrelFront,
    accentRing,
    frontGlass,
    qrPlate,
    ball,
    neck,
  );
  root.add(bodyGroup);

  const pole = new THREE.Mesh(t(new THREE.CylinderGeometry(0.013, 0.013, 1, 16)), bodyMat);
  root.add(pole);

  const legGroup = new THREE.Group();
  const legGeom = t(new THREE.CylinderGeometry(0.009, 0.0065, 1, 12));
  const legs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(legGeom, metalMat);
    legGroup.add(leg);
    legs.push(leg);
  }
  const hub = new THREE.Mesh(t(new THREE.CylinderGeometry(0.034, 0.038, 0.042, 20)), bodyMat);
  legGroup.add(hub);
  root.add(legGroup);

  const setPositionAndTarget = (camPos: THREE.Vector3, target: THREE.Vector3) => {
    bodyGroup.position.copy(camPos);
    bodyGroup.lookAt(target);

    const hubY = Math.max(0.28, camPos.y - 0.14);
    const poleTop = camPos.y - 0.12;
    const poleLen = Math.max(0.08, poleTop - hubY * 0.45);
    pole.scale.set(1, poleLen, 1);
    pole.position.set(camPos.x, poleTop - poleLen / 2, camPos.z);

    hub.position.set(camPos.x, hubY, camPos.z);
    const spread = 0.34;
    const legVec = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.35;
      const start = new THREE.Vector3(
        camPos.x + Math.cos(a) * 0.025,
        hubY - 0.01,
        camPos.z + Math.sin(a) * 0.025,
      );
      const end = new THREE.Vector3(camPos.x + Math.cos(a) * spread, 0.005, camPos.z + Math.sin(a) * spread);
      legVec.subVectors(end, start);
      const len = legVec.length();
      const leg = legs[i];
      leg.scale.set(1, len, 1);
      leg.position.copy(start).addScaledVector(legVec, 0.5);
      leg.quaternion.setFromUnitVectors(up, legVec.normalize());
    }
  };

  return {
    root,
    bodyGroup,
    setPositionAndTarget,
    dispose: () => {
      geoms.forEach((g) => g.dispose());
      bodyMat.dispose();
      gripMat.dispose();
      metalMat.dispose();
      accentMat.dispose();
      glassMat.dispose();
    },
  };
}

/**
 * Detailed Godox V1-inspired round-head strobe on a REAL 2-AXIS GIMBAL:
 * - `yawGroup`: stays strictly VERTICAL & locked onto the stand spigot / hotshoe / table
 *   (rotates ONLY around world Y axis — zero floating air gaps at any elevation!).
 * - `tiltPivot`: mounted directly on top of the vertical battery hinge joint, tilting
 *   the round flash head + copper bezel + modifiers smoothly around local X axis!
 * - `tableGroup`: sleek open-frame 4-leg minimalist studio side table (replaces monolith box).
 * castShadow is strictly FALSE on all prop meshes so gear never casts fake shadows.
 */
export function createStrobeRigProp(name: string): StrobeRigProp {
  const root = new THREE.Group();
  root.name = name;

  const matteBlack = new THREE.MeshStandardMaterial({ color: 0x2c2f38, roughness: 0.52, metalness: 0.42 });
  const anodized = new THREE.MeshStandardMaterial({ color: 0x454952, roughness: 0.34, metalness: 0.80 });
  const copperRing = new THREE.MeshStandardMaterial({ color: 0xc2773e, roughness: 0.30, metalness: 0.86 });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x2a2d36,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const cardMat = new THREE.MeshStandardMaterial({
    color: 0xf1f1f4,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const tableTopMat = new THREE.MeshStandardMaterial({
    color: 0x26282e,
    roughness: 0.65,
    metalness: 0.18,
  });
  const emitterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f4f6,
    emissive: 0xffffff,
    emissiveIntensity: 1.15,
    roughness: 0.35,
    transparent: true,
    opacity: 0.86,
  });
  const diffuserMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.9,
    roughness: 0.55,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const umbrellaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.65,
    roughness: 0.5,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const softboxBaffleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1.15,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  const geoms: THREE.BufferGeometry[] = [];
  const t = <T extends THREE.BufferGeometry>(g: T): T => {
    geoms.push(g);
    return g;
  };

  // ── 1. Vertical YAW body (locked upright directly atop stand spigot!) ──
  const yawGroup = new THREE.Group();

  // Hinge barrel at (0, 0, 0) linking vertical battery neck to tilting flash head
  const hingeBarrel = new THREE.Mesh(t(new THREE.CylinderGeometry(0.022, 0.022, 0.072, 20)), anodized);
  hingeBarrel.rotation.z = Math.PI / 2;

  // Vertical battery pack directly below hinge (y = -0.02..-0.145)
  const batteryPack = new THREE.Mesh(t(new THREE.BoxGeometry(0.068, 0.125, 0.052)), matteBlack);
  batteryPack.position.set(0, -0.082, 0);

  // Spigot clamp collar at y = -0.155 directly receiving stand pole!
  const spigotCollar = new THREE.Mesh(t(new THREE.CylinderGeometry(0.020, 0.022, 0.044, 18)), anodized);
  spigotCollar.position.set(0, -0.155, 0);

  yawGroup.add(hingeBarrel, batteryPack, spigotCollar);

  // ── 2. Tilting round flash head + modifiers (pivots cleanly around X at (0, 0, 0)) ──
  const tiltPivot = new THREE.Group();

  const headCyl = new THREE.Mesh(t(new THREE.CylinderGeometry(0.044, 0.044, 0.115, 28)), matteBlack);
  headCyl.rotation.x = Math.PI / 2;
  headCyl.position.set(0, 0, 0.012);

  const bezel = new THREE.Mesh(t(new THREE.TorusGeometry(0.0445, 0.0032, 12, 32)), copperRing);
  bezel.position.set(0, 0, 0.064);

  const emitterDisc = new THREE.Mesh(t(new THREE.CircleGeometry(0.040, 28)), emitterMat);
  emitterDisc.position.set(0, 0, 0.071);

  // AK-R11 frosted dome
  const domeGeom = t(new THREE.SphereGeometry(0.048, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2));
  domeGeom.rotateX(Math.PI / 2);
  const domeMesh = new THREE.Mesh(domeGeom, domeMat);
  domeMesh.position.set(0, 0, 0.070);
  domeMesh.visible = false;

  // AK-R12 bounce card
  const bounceCard = new THREE.Mesh(t(new THREE.PlaneGeometry(0.096, 0.125)), cardMat);
  bounceCard.position.set(0, 0.088, 0.055);
  bounceCard.rotation.x = -0.24;
  bounceCard.visible = false;

  // AK-R13 wide diffuser plate
  const diffPlate = new THREE.Mesh(t(new THREE.CylinderGeometry(0.047, 0.047, 0.016, 24)), domeMat);
  diffPlate.rotation.x = Math.PI / 2;
  diffPlate.position.set(0, 0, 0.078);
  diffPlate.visible = false;

  // AK-R14 4-way barn doors
  const barnGroup = new THREE.Group();
  const flapGeom = t(new THREE.BoxGeometry(0.078, 0.068, 0.004));
  const flapPositions: Array<[number, number, number, number, number]> = [
    [0, 0.056, 0.101, -0.45, 0],
    [0, -0.056, 0.101, 0.45, 0],
    [0.056, 0, 0.101, 0, 0.45],
    [-0.056, 0, 0.101, 0, -0.45],
  ];
  for (const [fx, fy, fz, rx, ry] of flapPositions) {
    const flap = new THREE.Mesh(flapGeom, matteBlack);
    flap.position.set(fx, fy, fz);
    if (rx) flap.rotation.x = rx;
    if (ry) {
      flap.rotation.z = Math.PI / 2;
      flap.rotation.y = ry;
    }
    barnGroup.add(flap);
  }
  const barnCollar = new THREE.Mesh(t(new THREE.CylinderGeometry(0.047, 0.047, 0.022, 24, 1, true)), matteBlack);
  barnCollar.rotation.x = Math.PI / 2;
  barnCollar.position.set(0, 0, 0.079);
  barnGroup.add(barnCollar);
  barnGroup.visible = false;

  // AK-R15 honeycomb grid
  const gridGroup = new THREE.Group();
  const gridRing = new THREE.Mesh(t(new THREE.CylinderGeometry(0.046, 0.046, 0.032, 24, 1, true)), matteBlack);
  gridRing.rotation.x = Math.PI / 2;
  gridRing.position.set(0, 0, 0.085);
  const gridFace = new THREE.Mesh(t(new THREE.CircleGeometry(0.043, 24)), anodized);
  gridFace.position.set(0, 0, 0.098);
  gridGroup.add(gridRing, gridFace);
  gridGroup.visible = false;

  // AK-R1 snoot
  const snootMesh = new THREE.Mesh(t(new THREE.CylinderGeometry(0.026, 0.045, 0.13, 24, 1, true)), matteBlack);
  snootMesh.rotation.x = Math.PI / 2;
  snootMesh.position.set(0, 0, 0.134);
  snootMesh.visible = false;

  // Round shoot-through diffuser
  const diffuserGroup = new THREE.Group();
  const diffDisc = new THREE.Mesh(t(new THREE.CircleGeometry(0.5, 44)), diffuserMat);
  diffDisc.position.set(0, 0, 0.28);
  diffDisc.renderOrder = 2;
  const diffHoop = new THREE.Mesh(t(new THREE.TorusGeometry(0.5, 0.012, 10, 48)), anodized);
  diffHoop.position.set(0, 0, 0.28);
  const diffArm = new THREE.Mesh(t(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 8)), anodized);
  diffArm.rotation.x = Math.PI / 2;
  diffArm.position.set(0, -0.15, 0.17);
  diffuserGroup.add(diffDisc, diffHoop, diffArm);
  diffuserGroup.visible = false;

  // Umbrella
  const umbrellaGroup = new THREE.Group();
  const umbCanopyGeom = t(new THREE.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42));
  umbCanopyGeom.rotateX(-Math.PI / 2);
  const umbCanopy = new THREE.Mesh(umbCanopyGeom, umbrellaMat);
  umbCanopy.position.set(0, 0, 0.05);
  const umbShaft = new THREE.Mesh(t(new THREE.CylinderGeometry(0.0045, 0.0045, 0.46, 8)), anodized);
  umbShaft.rotation.x = Math.PI / 2;
  umbShaft.position.set(0, 0, 0.11);
  umbrellaGroup.add(umbCanopy, umbShaft);
  umbrellaGroup.visible = false;

  // Octabox / gridded softbox
  const octaboxGroup = new THREE.Group();
  const octaCone = new THREE.Mesh(t(new THREE.CylinderGeometry(0.5, 0.085, 0.38, 8, 1, true)), fabricMat);
  octaCone.rotation.x = Math.PI / 2;
  octaCone.position.set(0, 0, 0.05);
  const octaRim = new THREE.Mesh(t(new THREE.TorusGeometry(0.5, 0.010, 8, 8)), matteBlack);
  octaRim.rotation.z = Math.PI / 8;
  octaRim.position.set(0, 0, 0.24);
  const octaBaffle = new THREE.Mesh(t(new THREE.CircleGeometry(0.49, 8)), softboxBaffleMat);
  octaBaffle.rotation.z = Math.PI / 8;
  octaBaffle.position.set(0, 0, 0.23);
  const eggcrateGroup = new THREE.Group();
  for (const offset of [-0.26, -0.10, 0.10, 0.26]) {
    const barH = new THREE.Mesh(t(new THREE.BoxGeometry(0.86, 0.008, 0.042)), matteBlack);
    barH.position.set(0, offset, 0.245);
    const barV = new THREE.Mesh(t(new THREE.BoxGeometry(0.008, 0.86, 0.042)), matteBlack);
    barV.position.set(offset, 0, 0.245);
    eggcrateGroup.add(barH, barV);
  }
  eggcrateGroup.visible = false;
  octaboxGroup.add(octaCone, octaRim, octaBaffle, eggcrateGroup);
  octaboxGroup.visible = false;

  const bowlMat = new THREE.MeshStandardMaterial({
    color: 0xd0d3da,
    roughness: 0.30,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });
  const dishBackMat = new THREE.MeshStandardMaterial({
    color: 0x26282e,
    roughness: 0.44,
    metalness: 0.65,
    side: THREE.DoubleSide,
  });
  const dishSockMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.95,
    roughness: 0.55,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const scrimSilkMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.85,
    roughness: 0.58,
    transparent: true,
    opacity: 0.50,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Beauty Dish (42 cm / 56 cm + optional diffusion sock)
  const beautyDishGroup = new THREE.Group();
  const bdBowl = new THREE.Mesh(t(new THREE.CylinderGeometry(0.5, 0.14, 0.18, 32, 1, true)), dishBackMat);
  bdBowl.rotation.x = Math.PI / 2;
  bdBowl.position.set(0, 0, 0.10);
  const bdInner = new THREE.Mesh(t(new THREE.CircleGeometry(0.47, 32)), softboxBaffleMat);
  bdInner.position.set(0, 0, 0.08);
  const bdRim = new THREE.Mesh(t(new THREE.TorusGeometry(0.5, 0.012, 10, 32)), anodized);
  bdRim.position.set(0, 0, 0.19);
  const bdCap = new THREE.Mesh(t(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 24)), anodized);
  bdCap.rotation.x = Math.PI / 2;
  bdCap.position.set(0, 0, 0.155);
  const bdSock = new THREE.Mesh(t(new THREE.CircleGeometry(0.495, 32)), dishSockMat);
  bdSock.position.set(0, 0, 0.195);
  bdSock.visible = false;
  beautyDishGroup.add(bdBowl, bdInner, bdRim, bdCap, bdSock);
  beautyDishGroup.visible = false;

  // Vertical Stripbox / Kino Flo 4-Bank (0.30 × 1.20 m)
  const stripboxGroup = new THREE.Group();
  const sbFront = new THREE.Mesh(t(new THREE.PlaneGeometry(0.30, 1.20)), softboxBaffleMat);
  sbFront.position.set(0, 0, 0.24);
  const sbBack = new THREE.Mesh(t(new THREE.BoxGeometry(0.30, 1.20, 0.18)), fabricMat);
  sbBack.position.set(0, 0, 0.14);
  const sbRimL = new THREE.Mesh(t(new THREE.BoxGeometry(0.014, 1.22, 0.022)), anodized);
  sbRimL.position.set(-0.152, 0, 0.238);
  const sbRimR = new THREE.Mesh(t(new THREE.BoxGeometry(0.014, 1.22, 0.022)), anodized);
  sbRimR.position.set(0.152, 0, 0.238);
  const sbRimT = new THREE.Mesh(t(new THREE.BoxGeometry(0.318, 0.014, 0.022)), anodized);
  sbRimT.position.set(0, 0.602, 0.238);
  const sbRimB = new THREE.Mesh(t(new THREE.BoxGeometry(0.318, 0.014, 0.022)), anodized);
  sbRimB.position.set(0, -0.602, 0.238);
  stripboxGroup.add(sbBack, sbFront, sbRimL, sbRimR, sbRimT, sbRimB);
  stripboxGroup.visible = false;

  // Silk Scrim Butterfly Frame (1.65 × 1.65 m)
  const scrimGroup = new THREE.Group();
  const scSilk = new THREE.Mesh(t(new THREE.PlaneGeometry(1.65, 1.65)), scrimSilkMat);
  scSilk.position.set(0, 0, 0.34);
  scSilk.renderOrder = 2;
  const scBarH = t(new THREE.BoxGeometry(1.69, 0.022, 0.022));
  const scBarV = t(new THREE.BoxGeometry(0.022, 1.69, 0.022));
  const scTop = new THREE.Mesh(scBarH, anodized);
  scTop.position.set(0, 0.835, 0.34);
  const scBot = new THREE.Mesh(scBarH, anodized);
  scBot.position.set(0, -0.835, 0.34);
  const scLeft = new THREE.Mesh(scBarV, anodized);
  scLeft.position.set(-0.835, 0, 0.34);
  const scRight = new THREE.Mesh(scBarV, anodized);
  scRight.position.set(0.835, 0, 0.34);
  scrimGroup.add(scSilk, scTop, scBot, scLeft, scRight);
  scrimGroup.visible = false;

  // Classic Cinema Fresnel Spot (stepped housing + barn doors)
  const fresnelGroup = new THREE.Group();
  const frBody = new THREE.Mesh(t(new THREE.CylinderGeometry(0.082, 0.082, 0.18, 24)), matteBlack);
  frBody.rotation.x = Math.PI / 2;
  frBody.position.set(0, 0, 0.03);
  const frBezel = new THREE.Mesh(t(new THREE.TorusGeometry(0.083, 0.008, 10, 28)), anodized);
  frBezel.position.set(0, 0, 0.118);
  const frLensRing = new THREE.Mesh(t(new THREE.TorusGeometry(0.056, 0.004, 8, 24)), anodized);
  frLensRing.position.set(0, 0, 0.123);
  const frGlass = new THREE.Mesh(t(new THREE.CircleGeometry(0.075, 24)), emitterMat);
  frGlass.position.set(0, 0, 0.121);
  const frFlapGeom = t(new THREE.BoxGeometry(0.145, 0.11, 0.005));
  const frFlaps: Array<[number, number, number, number, number]> = [
    [0, 0.098, 0.168, -0.45, 0],
    [0, -0.098, 0.168, 0.45, 0],
    [0.098, 0, 0.168, 0, 0.45],
    [-0.098, 0, 0.168, 0, -0.45],
  ];
  for (const [fx, fy, fz, rx, ry] of frFlaps) {
    const flap = new THREE.Mesh(frFlapGeom, matteBlack);
    flap.position.set(fx, fy, fz);
    if (rx) flap.rotation.x = rx;
    if (ry) {
      flap.rotation.z = Math.PI / 2;
      flap.rotation.y = ry;
    }
    fresnelGroup.add(flap);
  }
  fresnelGroup.add(frBody, frBezel, frLensRing, frGlass);
  fresnelGroup.visible = false;

  // Magnum Hard Parabolic Reflector Bell
  const magnumGroup = new THREE.Group();
  const mgBell = new THREE.Mesh(t(new THREE.CylinderGeometry(0.145, 0.052, 0.17, 28, 1, true)), bowlMat);
  mgBell.rotation.x = Math.PI / 2;
  mgBell.position.set(0, 0, 0.13);
  const mgRim = new THREE.Mesh(t(new THREE.TorusGeometry(0.146, 0.006, 10, 28)), anodized);
  mgRim.position.set(0, 0, 0.215);
  const mgGlow = new THREE.Mesh(t(new THREE.CircleGeometry(0.115, 24)), emitterMat);
  mgGlow.position.set(0, 0, 0.11);
  magnumGroup.add(mgBell, mgRim, mgGlow);
  magnumGroup.visible = false;

  tiltPivot.add(
    headCyl,
    bezel,
    emitterDisc,
    domeMesh,
    bounceCard,
    diffPlate,
    barnGroup,
    gridGroup,
    snootMesh,
    diffuserGroup,
    umbrellaGroup,
    octaboxGroup,
    beautyDishGroup,
    stripboxGroup,
    scrimGroup,
    fresnelGroup,
    magnumGroup,
  );
  yawGroup.add(tiltPivot);
  root.add(yawGroup);

  // Telescoping studio light stand (pole enters directly into spigotCollar at srcPos.y - 0.155!)
  const standGroup = new THREE.Group();
  const poleLower = new THREE.Mesh(t(new THREE.CylinderGeometry(0.014, 0.014, 1, 14)), matteBlack);
  const poleUpper = new THREE.Mesh(t(new THREE.CylinderGeometry(0.010, 0.010, 1, 14)), anodized);
  const lockCollar = new THREE.Mesh(t(new THREE.CylinderGeometry(0.020, 0.020, 0.042, 16)), matteBlack);
  standGroup.add(poleLower, poleUpper, lockCollar);

  const legGeom = t(new THREE.CylinderGeometry(0.009, 0.008, 1, 10));
  const legs: THREE.Mesh[] = [];
  const struts: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(legGeom, matteBlack);
    const strut = new THREE.Mesh(legGeom, anodized);
    standGroup.add(leg, strut);
    legs.push(leg);
    struts.push(strut);
  }
  const spreaderHub = new THREE.Mesh(t(new THREE.CylinderGeometry(0.028, 0.028, 0.036, 16)), anodized);
  standGroup.add(spreaderHub);
  root.add(standGroup);

  // Sleek open-frame 4-leg minimalist studio side table (replaces giant black monolith box!)
  const tableGroup = new THREE.Group();
  const tableSlab = new THREE.Mesh(t(new THREE.BoxGeometry(0.32, 0.018, 0.24)), tableTopMat);
  tableGroup.add(tableSlab);
  const tableLegGeom = t(new THREE.CylinderGeometry(0.006, 0.006, 1, 10));
  const tableLegs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Mesh(tableLegGeom, anodized);
    tableGroup.add(leg);
    tableLegs.push(leg);
  }
  tableGroup.visible = false;
  root.add(tableGroup);

  // Floor base puck + mini riser connecting to spigotCollar
  const floorBase = new THREE.Mesh(t(new THREE.CylinderGeometry(0.085, 0.095, 0.032, 24)), matteBlack);
  floorBase.visible = false;
  const floorRiser = new THREE.Mesh(t(new THREE.CylinderGeometry(0.011, 0.011, 1, 12)), anodized);
  floorRiser.visible = false;
  root.add(floorBase, floorRiser);

  const aimAt = (srcPos: THREE.Vector3, targetPos: THREE.Vector3) => {
    yawGroup.position.copy(srcPos);
    const dx = targetPos.x - srcPos.x;
    const dy = targetPos.y - srcPos.y;
    const dz = targetPos.z - srcPos.z;
    const horiz = Math.hypot(dx, dz);
    if (horiz > 0.01) {
      yawGroup.rotation.y = Math.atan2(dx, dz);
    }
    const pitchUp = Math.atan2(dy, Math.max(0.001, horiz));
    // Local +Z rotates upward around local -X
    tiltPivot.rotation.x = -pitchUp;
  };

  const setModifier = (mod: ModifierId, diameterM: number, colorHex: string, active: boolean) => {
    const col = new THREE.Color(colorHex);
    emitterMat.color.copy(col);
    emitterMat.emissive.copy(col);
    emitterMat.emissiveIntensity = active ? 2.2 : 0.0;
    domeMat.emissive.copy(col);
    domeMat.emissiveIntensity = active ? 1.15 : 0.0;
    diffuserMat.color.copy(col);
    diffuserMat.emissive.copy(col);
    diffuserMat.emissiveIntensity = active ? 0.9 : 0.0;
    umbrellaMat.color.copy(mod === 'umbrella-bounce-105' ? new THREE.Color(0x202227) : col);
    umbrellaMat.emissive.copy(col);
    umbrellaMat.emissiveIntensity = active ? (mod === 'umbrella-bounce-105' ? 0.2 : 0.72) : 0.0;
    softboxBaffleMat.color.copy(col);
    softboxBaffleMat.emissive.copy(col);
    softboxBaffleMat.emissiveIntensity = active ? 1.15 : 0.0;
    dishSockMat.color.copy(col);
    dishSockMat.emissive.copy(col);
    dishSockMat.emissiveIntensity = active ? 0.95 : 0.0;
    scrimSilkMat.color.copy(col);
    scrimSilkMat.emissive.copy(col);
    scrimSilkMat.emissiveIntensity = active ? 0.85 : 0.0;

    const isDiff = mod === 'round-diffuser-60' || mod === 'round-diffuser-80';
    const isUmb =
      mod === 'umbrella-shoot-105' ||
      mod === 'umbrella-bounce-105' ||
      mod === 'umbrella-giant-210';
    const isSoft =
      mod === 'octabox-90' || mod === 'softbox-grid-80' || mod === 'octabox-150';
    const isDish = mod === 'beauty-dish-42' || mod === 'beauty-dish-56-sock';
    const isScrim = mod === 'scrim-silk-180';

    domeMesh.visible = mod === 'ak-r11-dome';
    bounceCard.visible = mod === 'ak-r12-bounce-card';
    diffPlate.visible = mod === 'ak-r13-diffuser-plate';
    barnGroup.visible = mod === 'ak-r14-barn-doors';
    gridGroup.visible = mod === 'ak-r15-grid-30';
    snootMesh.visible = mod === 'ak-r1-snoot';

    diffuserGroup.visible = isDiff;
    if (isDiff) {
      const s = Math.max(0.45, Math.min(0.95, diameterM));
      diffDisc.scale.set(s, s, 1);
      diffHoop.scale.set(s, s, 1);
    }

    umbrellaGroup.visible = isUmb;
    if (isUmb) {
      const s = Math.max(0.65, Math.min(1.85, diameterM));
      umbCanopy.scale.set(s, s, s);
    }

    octaboxGroup.visible = isSoft;
    eggcrateGroup.visible = mod === 'softbox-grid-80';
    if (isSoft) {
      const s = Math.max(0.65, Math.min(1.45, diameterM));
      octaCone.scale.set(s, s, 1);
      octaRim.scale.set(s, s, 1);
      octaBaffle.scale.set(s, s, 1);
      eggcrateGroup.scale.set(s, s, 1);
    }

    beautyDishGroup.visible = isDish;
    bdSock.visible = mod === 'beauty-dish-56-sock';
    if (isDish) {
      const s = Math.max(0.40, Math.min(0.62, diameterM));
      beautyDishGroup.scale.set(s, s, 1);
    }

    stripboxGroup.visible = mod === 'stripbox-30x120';
    scrimGroup.visible = isScrim;
    fresnelGroup.visible = mod === 'fresnel-spot';
    magnumGroup.visible = mod === 'magnum-reflector';

    emitterDisc.visible =
      mod === 'bare' ||
      mod === 'ak-r12-bounce-card' ||
      mod === 'ak-r14-barn-doors' ||
      isDiff ||
      isScrim;
  };

  const setMount = (mount: MountType, srcPos: THREE.Vector3, visible: boolean) => {
    standGroup.visible = visible && mount === 'stand';
    tableGroup.visible = visible && mount === 'shelf-table';
    floorBase.visible = visible && mount === 'floor';
    floorRiser.visible = visible && mount === 'floor';
    spigotCollar.visible = visible && mount !== 'on-camera';

    if (!visible) return;

    if (mount === 'stand') {
      // Pole enters directly into spigotCollar at srcPos.y - 0.145 -> ZERO air gap!
      const topY = Math.max(0.18, srcPos.y - 0.145);
      const splitY = topY * 0.56;
      poleLower.scale.set(1, Math.max(0.08, splitY), 1);
      poleLower.position.set(srcPos.x, splitY / 2, srcPos.z);

      poleUpper.scale.set(1, Math.max(0.08, topY - splitY), 1);
      poleUpper.position.set(srcPos.x, splitY + (topY - splitY) / 2, srcPos.z);

      lockCollar.position.set(srcPos.x, splitY, srcPos.z);

      const hubY = 0.30;
      spreaderHub.position.set(srcPos.x, hubY, srcPos.z);
      const spread = 0.38;
      const up = new THREE.Vector3(0, 1, 0);
      const v = new THREE.Vector3();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const top = new THREE.Vector3(srcPos.x, hubY + 0.16, srcPos.z);
        const foot = new THREE.Vector3(srcPos.x + Math.cos(a) * spread, 0.008, srcPos.z + Math.sin(a) * spread);
        v.subVectors(foot, top);
        const l = v.length();
        legs[i].scale.set(1, l, 1);
        legs[i].position.copy(top).addScaledVector(v, 0.5);
        legs[i].quaternion.setFromUnitVectors(up, v.normalize());

        const mid = new THREE.Vector3().lerpVectors(top, foot, 0.55);
        const sp = new THREE.Vector3(srcPos.x, 0.11, srcPos.z);
        v.subVectors(mid, sp);
        const sl = v.length();
        struts[i].scale.set(0.65, sl, 0.65);
        struts[i].position.copy(sp).addScaledVector(v, 0.5);
        struts[i].quaternion.setFromUnitVectors(up, v.normalize());
      }
    } else if (mount === 'shelf-table') {
      const tableTopY = Math.max(0.16, srcPos.y - 0.186);
      tableSlab.position.set(srcPos.x, tableTopY, srcPos.z);
      const legOffsets: Array<[number, number]> = [
        [-0.135, -0.095],
        [0.135, -0.095],
        [-0.135, 0.095],
        [0.135, 0.095],
      ];
      for (let i = 0; i < 4; i++) {
        const [ox, oz] = legOffsets[i];
        tableLegs[i].scale.set(1, tableTopY, 1);
        tableLegs[i].position.set(srcPos.x + ox, tableTopY / 2, srcPos.z + oz);
      }
    } else if (mount === 'floor') {
      floorBase.position.set(srcPos.x, 0.016, srcPos.z);
      const riserTop = Math.max(0.06, srcPos.y - 0.145);
      const riserBottom = 0.02;
      const riserLen = Math.max(0.04, riserTop - riserBottom);
      floorRiser.scale.set(1, riserLen, 1);
      floorRiser.position.set(srcPos.x, riserBottom + riserLen / 2, srcPos.z);
    }
  };

  return {
    root,
    yawGroup,
    tiltPivot,
    standGroup,
    tableGroup,
    floorBase,
    aimAt,
    setModifier,
    setMount,
    dispose: () => {
      geoms.forEach((g) => g.dispose());
      matteBlack.dispose();
      anodized.dispose();
      copperRing.dispose();
      fabricMat.dispose();
      cardMat.dispose();
      tableTopMat.dispose();
      emitterMat.dispose();
      domeMat.dispose();
      diffuserMat.dispose();
      umbrellaMat.dispose();
      softboxBaffleMat.dispose();
      bowlMat.dispose();
      dishBackMat.dispose();
      dishSockMat.dispose();
      scrimSilkMat.dispose();
    },
  };
}
