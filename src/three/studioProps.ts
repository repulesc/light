import * as THREE from 'three';
import type { ModifierId, MountType } from '../types/lighting';

export interface StrobeRigProp {
  root: THREE.Group;
  headPivot: THREE.Group;
  standGroup: THREE.Group;
  shelfProp: THREE.Mesh;
  floorBase: THREE.Mesh;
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
 * Architectural ribbed gallery pedestal supporting the portrait bust cleanly
 * from floor (y = 0) up to the base of the bust (topY).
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

  const baseH = 0.042;
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.21, baseH, 48)), matteObsidian);
  base.position.y = baseH / 2;
  base.castShadow = true;
  base.receiveShadow = true;

  const capH = 0.038;
  const shaftH = Math.max(0.25, topY - baseH - capH);
  const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.082, 0.102, shaftH, 40)), matteObsidian);
  shaft.position.y = baseH + shaftH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const ribGeom = track(new THREE.BoxGeometry(0.010, shaftH * 0.96, 0.010));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeom, satinGraphite);
    rib.position.set(Math.cos(a) * 0.090, baseH + shaftH / 2, Math.sin(a) * 0.090);
    rib.rotation.y = -a;
    rib.castShadow = true;
    rib.receiveShadow = true;
    group.add(rib);
  }

  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.096, 0.0040, 12, 48)), brassTrim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = topY - capH;

  const topPlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.108, 0.092, capH, 48)), satinGraphite);
  topPlate.position.y = topY - capH / 2;
  topPlate.castShadow = true;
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
 * control dials, copper accent ring, front glass element, ball-head, and 3-leg tripod.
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
  chassis.castShadow = true;
  chassis.receiveShadow = true;

  const grip = new THREE.Mesh(t(new THREE.BoxGeometry(0.032, 0.086, 0.062)), gripMat);
  grip.position.set(-0.056, -0.001, 0.014);
  grip.castShadow = true;

  const evf = new THREE.Mesh(t(new THREE.BoxGeometry(0.048, 0.032, 0.058)), bodyMat);
  evf.position.set(0.004, 0.056, -0.002);
  evf.castShadow = true;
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
  barrelBack.castShadow = true;

  const zoomRing = new THREE.Mesh(t(new THREE.CylinderGeometry(0.0385, 0.0385, 0.028, 28)), gripMat);
  zoomRing.rotation.x = Math.PI / 2;
  zoomRing.position.set(0.006, -0.002, 0.088);

  const barrelFront = new THREE.Mesh(t(new THREE.CylinderGeometry(0.0365, 0.0375, 0.032, 28)), bodyMat);
  barrelFront.rotation.x = Math.PI / 2;
  barrelFront.position.set(0.006, -0.002, 0.114);
  barrelFront.castShadow = true;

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
  pole.castShadow = true;
  root.add(pole);

  const legGroup = new THREE.Group();
  const legGeom = t(new THREE.CylinderGeometry(0.009, 0.0065, 1, 12));
  const legs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(legGeom, metalMat);
    leg.castShadow = true;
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
 * Detailed Godox V1-inspired round-head strobe on a telescoping 3-leg studio stand
 * (plus shelf/table pedestal and floor puck mounts) supporting ALL ModifierId shapes.
 */
export function createStrobeRigProp(name: string): StrobeRigProp {
  const root = new THREE.Group();
  root.name = name;

  const matteBlack = new THREE.MeshStandardMaterial({ color: 0x1d1e22, roughness: 0.52, metalness: 0.42 });
  const anodized = new THREE.MeshStandardMaterial({ color: 0x454952, roughness: 0.34, metalness: 0.80 });
  const copperRing = new THREE.MeshStandardMaterial({ color: 0xc2773e, roughness: 0.30, metalness: 0.86 });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x17181c,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const cardMat = new THREE.MeshStandardMaterial({
    color: 0xf1f1f4,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const shelfMat = new THREE.MeshStandardMaterial({
    color: 0x24252a,
    roughness: 0.76,
    metalness: 0.14,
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
    opacity: 0.78,
    side: THREE.DoubleSide,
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

  const headPivot = new THREE.Group();

  // Round flash head + copper magnetic bezel + body pack + yoke
  const headCyl = new THREE.Mesh(t(new THREE.CylinderGeometry(0.044, 0.044, 0.115, 28)), matteBlack);
  headCyl.rotation.x = Math.PI / 2;
  headCyl.position.set(0, 0, -0.058);
  headCyl.castShadow = true;

  const bezel = new THREE.Mesh(t(new THREE.TorusGeometry(0.0445, 0.0032, 12, 32)), copperRing);
  bezel.position.set(0, 0, -0.006);

  const batteryPack = new THREE.Mesh(t(new THREE.BoxGeometry(0.072, 0.14, 0.056)), matteBlack);
  batteryPack.position.set(0, -0.088, -0.078);
  batteryPack.castShadow = true;

  const yokeBracket = new THREE.Mesh(t(new THREE.BoxGeometry(0.022, 0.09, 0.03)), anodized);
  yokeBracket.position.set(0, -0.17, -0.072);

  const emitterDisc = new THREE.Mesh(t(new THREE.CircleGeometry(0.040, 28)), emitterMat);
  emitterDisc.position.set(0, 0, 0.002);

  // AK-R11 frosted dome
  const domeGeom = t(new THREE.SphereGeometry(0.048, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2));
  domeGeom.rotateX(Math.PI / 2);
  const domeMesh = new THREE.Mesh(domeGeom, domeMat);
  domeMesh.position.set(0, 0, 0.001);
  domeMesh.visible = false;

  // AK-R12 bounce card
  const bounceCard = new THREE.Mesh(t(new THREE.PlaneGeometry(0.096, 0.125)), cardMat);
  bounceCard.position.set(0, 0.088, -0.015);
  bounceCard.rotation.x = -0.24;
  bounceCard.visible = false;

  // AK-R13 wide diffuser plate
  const diffPlate = new THREE.Mesh(t(new THREE.CylinderGeometry(0.047, 0.047, 0.016, 24)), domeMat);
  diffPlate.rotation.x = Math.PI / 2;
  diffPlate.position.set(0, 0, 0.009);
  diffPlate.visible = false;

  // AK-R14 4-way barn doors
  const barnGroup = new THREE.Group();
  const flapGeom = t(new THREE.BoxGeometry(0.078, 0.068, 0.004));
  const flapPositions: Array<[number, number, number, number, number]> = [
    [0, 0.056, 0.032, -0.45, 0],
    [0, -0.056, 0.032, 0.45, 0],
    [0.056, 0, 0.032, 0, 0.45],
    [-0.056, 0, 0.032, 0, -0.45],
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
  barnCollar.position.set(0, 0, 0.010);
  barnGroup.add(barnCollar);
  barnGroup.visible = false;

  // AK-R15 honeycomb grid
  const gridGroup = new THREE.Group();
  const gridRing = new THREE.Mesh(t(new THREE.CylinderGeometry(0.046, 0.046, 0.032, 24, 1, true)), matteBlack);
  gridRing.rotation.x = Math.PI / 2;
  gridRing.position.set(0, 0, 0.016);
  const gridFace = new THREE.Mesh(t(new THREE.CircleGeometry(0.043, 24)), anodized);
  gridFace.position.set(0, 0, 0.029);
  gridGroup.add(gridRing, gridFace);
  gridGroup.visible = false;

  // AK-R1 snoot
  const snootMesh = new THREE.Mesh(t(new THREE.CylinderGeometry(0.026, 0.045, 0.13, 24, 1, true)), matteBlack);
  snootMesh.rotation.x = Math.PI / 2;
  snootMesh.position.set(0, 0, 0.065);
  snootMesh.visible = false;

  // Round shoot-through diffuser (unit diameter scaled dynamically to 0.60 / 0.80 m)
  const diffuserGroup = new THREE.Group();
  const diffDisc = new THREE.Mesh(t(new THREE.CircleGeometry(0.5, 44)), diffuserMat);
  diffDisc.position.set(0, 0, 0.22);
  diffDisc.renderOrder = 2;
  const diffHoop = new THREE.Mesh(t(new THREE.TorusGeometry(0.5, 0.012, 10, 48)), anodized);
  diffHoop.position.set(0, 0, 0.22);
  const diffArm = new THREE.Mesh(t(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 8)), anodized);
  diffArm.rotation.x = Math.PI / 2;
  diffArm.position.set(0, -0.15, 0.11);
  diffuserGroup.add(diffDisc, diffHoop, diffArm);
  diffuserGroup.visible = false;

  // Umbrella (shoot-through / reflective)
  const umbrellaGroup = new THREE.Group();
  const umbCanopyGeom = t(new THREE.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42));
  umbCanopyGeom.rotateX(-Math.PI / 2);
  const umbCanopy = new THREE.Mesh(umbCanopyGeom, umbrellaMat);
  umbCanopy.position.set(0, 0, -0.02);
  const umbShaft = new THREE.Mesh(t(new THREE.CylinderGeometry(0.0045, 0.0045, 0.46, 8)), anodized);
  umbShaft.rotation.x = Math.PI / 2;
  umbShaft.position.set(0, 0, 0.04);
  umbrellaGroup.add(umbCanopy, umbShaft);
  umbrellaGroup.visible = false;

  // Octabox / gridded softbox (unit radius scaled dynamically to diameterM)
  const octaboxGroup = new THREE.Group();
  const octaCone = new THREE.Mesh(t(new THREE.CylinderGeometry(0.5, 0.085, 0.38, 8, 1, true)), fabricMat);
  octaCone.rotation.x = Math.PI / 2;
  octaCone.position.set(0, 0, -0.02);
  octaCone.castShadow = true;
  const octaRim = new THREE.Mesh(t(new THREE.TorusGeometry(0.5, 0.010, 8, 8)), matteBlack);
  octaRim.rotation.z = Math.PI / 8;
  octaRim.position.set(0, 0, 0.17);
  const octaBaffle = new THREE.Mesh(t(new THREE.CircleGeometry(0.49, 8)), softboxBaffleMat);
  octaBaffle.rotation.z = Math.PI / 8;
  octaBaffle.position.set(0, 0, 0.16);
  const eggcrateGroup = new THREE.Group();
  for (const offset of [-0.26, -0.10, 0.10, 0.26]) {
    const barH = new THREE.Mesh(t(new THREE.BoxGeometry(0.86, 0.008, 0.042)), matteBlack);
    barH.position.set(0, offset, 0.175);
    const barV = new THREE.Mesh(t(new THREE.BoxGeometry(0.008, 0.86, 0.042)), matteBlack);
    barV.position.set(offset, 0, 0.175);
    eggcrateGroup.add(barH, barV);
  }
  eggcrateGroup.visible = false;
  octaboxGroup.add(octaCone, octaRim, octaBaffle, eggcrateGroup);
  octaboxGroup.visible = false;

  headPivot.add(
    headCyl,
    bezel,
    batteryPack,
    yokeBracket,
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
  );
  root.add(headPivot);

  // Telescoping studio light stand
  const standGroup = new THREE.Group();
  const poleLower = new THREE.Mesh(t(new THREE.CylinderGeometry(0.015, 0.015, 1, 14)), matteBlack);
  poleLower.castShadow = true;
  const poleUpper = new THREE.Mesh(t(new THREE.CylinderGeometry(0.011, 0.011, 1, 14)), anodized);
  poleUpper.castShadow = true;
  const lockCollar = new THREE.Mesh(t(new THREE.CylinderGeometry(0.021, 0.021, 0.045, 16)), matteBlack);
  standGroup.add(poleLower, poleUpper, lockCollar);

  const legGeom = t(new THREE.CylinderGeometry(0.009, 0.008, 1, 10));
  const legs: THREE.Mesh[] = [];
  const struts: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(legGeom, matteBlack);
    leg.castShadow = true;
    const strut = new THREE.Mesh(legGeom, anodized);
    standGroup.add(leg, strut);
    legs.push(leg);
    struts.push(strut);
  }
  const spreaderHub = new THREE.Mesh(t(new THREE.CylinderGeometry(0.028, 0.028, 0.036, 16)), anodized);
  standGroup.add(spreaderHub);
  root.add(standGroup);

  // Shelf / table prop box (1-stand workaround!)
  const shelfProp = new THREE.Mesh(t(new THREE.BoxGeometry(1, 1, 1)), shelfMat);
  shelfProp.castShadow = true;
  shelfProp.receiveShadow = true;
  shelfProp.visible = false;
  root.add(shelfProp);

  // Floor base puck
  const floorBase = new THREE.Mesh(t(new THREE.CylinderGeometry(0.085, 0.095, 0.038, 24)), matteBlack);
  floorBase.castShadow = true;
  floorBase.visible = false;
  root.add(floorBase);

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

    const isDiff = mod === 'round-diffuser-60' || mod === 'round-diffuser-80';
    const isUmb = mod === 'umbrella-shoot-105' || mod === 'umbrella-bounce-105';
    const isSoft = mod === 'octabox-90' || mod === 'softbox-grid-80';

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
      const s = Math.max(0.65, Math.min(1.05, diameterM));
      umbCanopy.scale.set(s, s, s);
    }

    octaboxGroup.visible = isSoft;
    eggcrateGroup.visible = mod === 'softbox-grid-80';
    if (isSoft) {
      const s = Math.max(0.65, Math.min(0.98, diameterM));
      octaCone.scale.set(s, s, 1);
      octaRim.scale.set(s, s, 1);
      octaBaffle.scale.set(s, s, 1);
      eggcrateGroup.scale.set(s, s, 1);
    }

    emitterDisc.visible = mod === 'bare' || mod === 'ak-r12-bounce-card' || mod === 'ak-r14-barn-doors' || isDiff;
  };

  const setMount = (mount: MountType, srcPos: THREE.Vector3, visible: boolean) => {
    standGroup.visible = visible && mount === 'stand';
    shelfProp.visible = visible && mount === 'shelf-table';
    floorBase.visible = visible && mount === 'floor';

    if (!visible) return;

    if (mount === 'stand') {
      const topY = Math.max(0.42, srcPos.y - 0.19);
      const splitY = topY * 0.56;
      poleLower.scale.set(1, Math.max(0.15, splitY), 1);
      poleLower.position.set(srcPos.x, splitY / 2, srcPos.z);

      poleUpper.scale.set(1, Math.max(0.15, topY - splitY), 1);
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
      const boxH = Math.max(0.24, srcPos.y - 0.15);
      shelfProp.scale.set(0.28, boxH, 0.24);
      shelfProp.position.set(srcPos.x, boxH / 2, srcPos.z);
    } else if (mount === 'floor') {
      floorBase.position.set(srcPos.x, 0.019, srcPos.z);
    }
  };

  return {
    root,
    headPivot,
    standGroup,
    shelfProp,
    floorBase,
    setModifier,
    setMount,
    dispose: () => {
      geoms.forEach((g) => g.dispose());
      matteBlack.dispose();
      anodized.dispose();
      copperRing.dispose();
      fabricMat.dispose();
      cardMat.dispose();
      shelfMat.dispose();
      emitterMat.dispose();
      domeMat.dispose();
      diffuserMat.dispose();
      umbrellaMat.dispose();
      softboxBaffleMat.dispose();
    },
  };
}
