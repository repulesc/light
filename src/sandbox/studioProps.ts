import * as THREE from 'three';

export type SandboxModifier = 'bare' | 'ak-r11-dome' | 'ak-r15-grid' | 'diffuser-60' | 'octabox-90';

export interface StrobeRigProp {
  root: THREE.Group;
  headPivot: THREE.Group;
  standGroup: THREE.Group;
  poleUpper: THREE.Mesh;
  poleLower: THREE.Mesh;
  lockCollar: THREE.Mesh;
  emitterMat: THREE.MeshStandardMaterial;
  domeMesh: THREE.Mesh;
  gridGroup: THREE.Group;
  diffuserGroup: THREE.Group;
  diffuserMat: THREE.MeshPhysicalMaterial;
  octaboxGroup: THREE.Group;
  octaboxBaffleMat: THREE.MeshPhysicalMaterial;
  setModifier: (mod: SandboxModifier, colorHex: string, active: boolean) => void;
  setStandHeight: (srcPos: THREE.Vector3) => void;
  dispose: () => void;
}

export interface CameraTripodProp {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  pole: THREE.Mesh;
  setPositionAndTarget: (camPos: THREE.Vector3, target: THREE.Vector3) => void;
  dispose: () => void;
}

/**
 * Architectural stepped gallery pedestal supporting the portrait scan bust cleanly
 * from floor (y = 0) up to the base of the neck (topY).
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

  // Wide floor plinth
  const baseH = 0.045;
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.26, baseH, 48)), matteObsidian);
  base.position.y = baseH / 2;
  base.castShadow = true;
  base.receiveShadow = true;

  // Main column shaft
  const capH = 0.055;
  const shaftH = Math.max(0.25, topY - baseH - capH);
  const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.115, 0.135, shaftH, 40)), matteObsidian);
  shaft.position.y = baseH + shaftH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // Subtle vertical ribs for architectural presence under side light
  const ribGeom = track(new THREE.BoxGeometry(0.012, shaftH * 0.96, 0.012));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeom, satinGraphite);
    rib.position.set(Math.cos(a) * 0.123, baseH + shaftH / 2, Math.sin(a) * 0.123);
    rib.rotation.y = -a;
    rib.castShadow = true;
    rib.receiveShadow = true;
    group.add(rib);
  }

  // Brass collar ring just below top plate
  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.132, 0.0045, 12, 48)), brassTrim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = topY - capH;

  // Machined top plate meeting neck cleanly
  const topPlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.155, 0.132, capH, 48)), satinGraphite);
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
 * Multi-part mirrorless camera with 24–70mm lens, EVF prism, grip, dials,
 * glass front element, ball-head, and 3-leg studio tripod.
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

  // Camera body facing +Z in local space (lookAt points +Z toward subject!)
  const chassis = new THREE.Mesh(t(new THREE.BoxGeometry(0.135, 0.088, 0.052)), bodyMat);
  chassis.castShadow = true;
  chassis.receiveShadow = true;

  // Handgrip on camera's right side (-X when looking from behind facing +Z)
  const grip = new THREE.Mesh(t(new THREE.BoxGeometry(0.032, 0.086, 0.062)), gripMat);
  grip.position.set(-0.056, -0.001, 0.014);
  grip.castShadow = true;

  // EVF viewfinder prism hump + hot shoe
  const evf = new THREE.Mesh(t(new THREE.BoxGeometry(0.048, 0.032, 0.058)), bodyMat);
  evf.position.set(0.004, 0.056, -0.002);
  evf.castShadow = true;
  const hotShoe = new THREE.Mesh(t(new THREE.BoxGeometry(0.022, 0.006, 0.022)), metalMat);
  hotShoe.position.set(0.004, 0.075, -0.004);

  // Mode & shutter dials
  const dialL = new THREE.Mesh(t(new THREE.CylinderGeometry(0.012, 0.012, 0.011, 20)), metalMat);
  dialL.position.set(0.046, 0.049, -0.002);
  const dialR = new THREE.Mesh(t(new THREE.CylinderGeometry(0.011, 0.011, 0.011, 20)), metalMat);
  dialR.position.set(-0.044, 0.049, 0.0);

  // 24–70mm f/4 stepped lens barrel protruding along +Z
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

  // Quick-release plate + ball-head
  const qrPlate = new THREE.Mesh(t(new THREE.BoxGeometry(0.048, 0.012, 0.046)), metalMat);
  qrPlate.position.set(0, -0.05, 0);
  const ball = new THREE.Mesh(t(new THREE.SphereGeometry(0.024, 20, 16)), bodyMat);
  ball.position.set(0, -0.075, 0);
  const neck = new THREE.Mesh(t(new THREE.CylinderGeometry(0.026, 0.030, 0.038, 20)), metalMat);
  neck.position.set(0, -0.105, 0);

  bodyGroup.add(chassis, grip, evf, hotShoe, dialL, dialR, mountRing, barrelBack, zoomRing, barrelFront, accentRing, frontGlass, qrPlate, ball, neck);
  root.add(bodyGroup);

  // Tripod column + 3 splayed legs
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
      const start = new THREE.Vector3(camPos.x + Math.cos(a) * 0.025, hubY - 0.01, camPos.z + Math.sin(a) * 0.025);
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
    pole,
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
 * Detailed Godox V1-inspired round-head strobe on a telescoping 3-leg light stand
 * with physically proportioned AK-R11 dome, AK-R15 grid collar, 60 cm shoot-through
 * diffuser hoop, and 90 cm octagonal parabolic softbox housing.
 */
export function createStrobeRigProp(name: string): StrobeRigProp {
  const root = new THREE.Group();
  root.name = name;

  const matteBlack = new THREE.MeshStandardMaterial({ color: 0x1d1e22, roughness: 0.52, metalness: 0.42 });
  const anodized = new THREE.MeshStandardMaterial({ color: 0x3b3e46, roughness: 0.34, metalness: 0.80 });
  const copperRing = new THREE.MeshStandardMaterial({ color: 0xc2773e, roughness: 0.30, metalness: 0.86 });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x17181c,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const emitterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 3.5,
    roughness: 0.18,
  });
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f4f6,
    emissive: 0xffffff,
    emissiveIntensity: 1.4,
    roughness: 0.35,
    transparent: true,
    opacity: 0.88,
  });
  const diffuserMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1.25,
    roughness: 0.55,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const octaboxBaffleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1.65,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  const geoms: THREE.BufferGeometry[] = [];
  const t = <T extends THREE.BufferGeometry>(g: T): T => {
    geoms.push(g);
    return g;
  };

  // Head assembly (+Z points toward target)
  const headPivot = new THREE.Group();

  // Round flash head + body pack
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

  // AK-R11 frosted diffusion dome
  const domeGeom = t(new THREE.SphereGeometry(0.048, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2));
  domeGeom.rotateX(Math.PI / 2);
  const domeMesh = new THREE.Mesh(domeGeom, domeMat);
  domeMesh.position.set(0, 0, 0.001);
  domeMesh.visible = false;

  // AK-R15 honeycomb grid collar
  const gridGroup = new THREE.Group();
  const gridRing = new THREE.Mesh(t(new THREE.CylinderGeometry(0.046, 0.046, 0.028, 24, 1, true)), matteBlack);
  gridRing.rotation.x = Math.PI / 2;
  gridRing.position.set(0, 0, 0.015);
  const gridFace = new THREE.Mesh(t(new THREE.CircleGeometry(0.043, 24)), anodized);
  gridFace.position.set(0, 0, 0.026);
  gridGroup.add(gridRing, gridFace);
  gridGroup.visible = false;

  // 60 cm shoot-through circular diffuser hoop held 22 cm ahead of head
  const diffuserGroup = new THREE.Group();
  const diffDisc = new THREE.Mesh(t(new THREE.CircleGeometry(0.30, 40)), diffuserMat);
  diffDisc.position.set(0, 0, 0.22);
  const diffHoop = new THREE.Mesh(t(new THREE.TorusGeometry(0.302, 0.007, 10, 48)), anodized);
  diffHoop.position.set(0, 0, 0.22);
  const diffArm = new THREE.Mesh(t(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 8)), anodized);
  diffArm.rotation.x = Math.PI / 2;
  diffArm.position.set(0, -0.15, 0.11);
  diffuserGroup.add(diffDisc, diffHoop, diffArm);
  diffuserGroup.visible = false;

  // 90 cm deep parabolic octagonal softbox
  const octaboxGroup = new THREE.Group();
  const octaCone = new THREE.Mesh(t(new THREE.CylinderGeometry(0.45, 0.08, 0.38, 8, 1, true)), fabricMat);
  octaCone.rotation.x = Math.PI / 2;
  octaCone.position.set(0, 0, -0.02);
  octaCone.castShadow = true;
  const octaRim = new THREE.Mesh(t(new THREE.TorusGeometry(0.45, 0.009, 8, 8)), matteBlack);
  octaRim.rotation.z = Math.PI / 8;
  octaRim.position.set(0, 0, 0.17);
  const octaBaffle = new THREE.Mesh(t(new THREE.CircleGeometry(0.445, 8)), octaboxBaffleMat);
  octaBaffle.rotation.z = Math.PI / 8;
  octaBaffle.position.set(0, 0, 0.16);
  octaboxGroup.add(octaCone, octaRim, octaBaffle);
  octaboxGroup.visible = false;

  headPivot.add(headCyl, bezel, batteryPack, yokeBracket, emitterDisc, domeMesh, gridGroup, diffuserGroup, octaboxGroup);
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

  const setModifier = (mod: SandboxModifier, colorHex: string, active: boolean) => {
    const col = new THREE.Color(colorHex);
    emitterMat.color.copy(col);
    emitterMat.emissive.copy(col);
    emitterMat.emissiveIntensity = active ? 3.2 : 0.0;
    domeMat.emissive.copy(col);
    domeMat.emissiveIntensity = active ? 1.6 : 0.0;
    diffuserMat.emissive.copy(col);
    diffuserMat.emissiveIntensity = active ? 1.35 : 0.0;
    octaboxBaffleMat.emissive.copy(col);
    octaboxBaffleMat.emissiveIntensity = active ? 1.8 : 0.0;

    domeMesh.visible = mod === 'ak-r11-dome';
    gridGroup.visible = mod === 'ak-r15-grid';
    diffuserGroup.visible = mod === 'diffuser-60';
    octaboxGroup.visible = mod === 'octabox-90';
    emitterDisc.visible = mod === 'bare' || mod === 'diffuser-60';
  };

  const setStandHeight = (srcPos: THREE.Vector3) => {
    const topY = Math.max(0.45, srcPos.y - 0.19);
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
  };

  return {
    root,
    headPivot,
    standGroup,
    poleUpper,
    poleLower,
    lockCollar,
    emitterMat,
    domeMesh,
    gridGroup,
    diffuserGroup,
    diffuserMat,
    octaboxGroup,
    octaboxBaffleMat,
    setModifier,
    setStandHeight,
    dispose: () => {
      geoms.forEach((g) => g.dispose());
      matteBlack.dispose();
      anodized.dispose();
      copperRing.dispose();
      fabricMat.dispose();
      emitterMat.dispose();
      domeMat.dispose();
      diffuserMat.dispose();
      octaboxBaffleMat.dispose();
    },
  };
}
