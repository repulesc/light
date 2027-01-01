import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { MODIFIERS } from '../data/gear';
import type { ModifierId, SceneConfig } from '../types/lighting';
import type { LightTelemetry, SceneEvaluation } from '../types/physics';

let rectAreaInitialized = false;
function ensureRectAreaInit() {
  if (!rectAreaInitialized) {
    RectAreaLightUniformsLib.init();
    rectAreaInitialized = true;
  }
}

interface LightRigChannel {
  spot: THREE.SpotLight;
  rect: THREE.RectAreaLight;
  housing: THREE.Group;
  compactBody: THREE.Mesh;
  compactEmitter: THREE.Mesh;
  compactEmitterMat: THREE.MeshBasicMaterial;
  domeCap: THREE.Mesh;
  bounceCard: THREE.Mesh;
  snootTube: THREE.Mesh;
  gridBezel: THREE.Mesh;
  diffuserGroup: THREE.Group;
  diffuserScrim: THREE.Mesh;
  diffuserMat: THREE.MeshBasicMaterial;
  diffuserHoop: THREE.Mesh;
  softboxGroup: THREE.Group;
  softboxCone: THREE.Mesh;
  softboxBaffle: THREE.Mesh;
  softboxBaffleMat: THREE.MeshBasicMaterial;
  patchMesh: THREE.Mesh;
  patchMat: THREE.MeshBasicMaterial;
  standGroup: THREE.Group;
  shelfProp: THREE.Mesh;
  floorBase: THREE.Mesh;
}

export interface LightingRigHandle {
  group: THREE.Group;
  update: (sceneCfg: SceneConfig, evalRes: SceneEvaluation, showOverlays: boolean) => void;
  dispose: () => void;
}

function classifyModifier(mod: ModifierId): 'compact' | 'diffuser' | 'softbox' {
  if (mod === 'round-diffuser-60' || mod === 'round-diffuser-80') return 'diffuser';
  if (
    mod === 'octabox-90' ||
    mod === 'softbox-grid-80' ||
    mod === 'umbrella-shoot-105' ||
    mod === 'umbrella-bounce-105'
  ) {
    return 'softbox';
  }
  return 'compact';
}

export function createLightingRig(isMobile: boolean): LightingRigHandle {
  ensureRectAreaInit();

  const group = new THREE.Group();
  group.name = 'LightingRig';

  const shadowSize = isMobile ? 1024 : 2048;

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x34363e,
    roughness: 0.45,
    metalness: 0.68,
  });
  const silverHoopMat = new THREE.MeshStandardMaterial({
    color: 0x9ea2aa,
    roughness: 0.36,
    metalness: 0.72,
  });
  const softboxFabricMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1f,
    roughness: 0.9,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f6,
    roughness: 0.25,
    transparent: true,
    opacity: 0.78,
  });
  const cardMat = new THREE.MeshStandardMaterial({
    color: 0xededf0,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const propMat = new THREE.MeshStandardMaterial({
    color: 0x202024,
    roughness: 0.78,
    metalness: 0.12,
  });

  const sharedBox = new THREE.BoxGeometry(1, 1, 1);
  const sharedCyl = new THREE.CylinderGeometry(1, 1, 1, 20);
  const sharedDisc = new THREE.CircleGeometry(0.5, 40);
  const sharedRim = new THREE.TorusGeometry(0.5, 0.015, 10, 48);
  const sharedDome = new THREE.SphereGeometry(0.052, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  sharedDome.rotateX(Math.PI / 2);
  const sharedCard = new THREE.PlaneGeometry(0.095, 0.12);
  const sharedSnoot = new THREE.CylinderGeometry(0.032, 0.044, 0.11, 20, 1, true);
  sharedSnoot.rotateX(Math.PI / 2);
  const sharedBezel = new THREE.CylinderGeometry(0.046, 0.046, 0.032, 20, 1, true);
  sharedBezel.rotateX(Math.PI / 2);
  const sharedHeadCyl = new THREE.CylinderGeometry(0.042, 0.042, 0.095, 24);
  sharedHeadCyl.rotateX(Math.PI / 2);
  const sharedSoftboxCone = new THREE.CylinderGeometry(0.06, 0.5, 0.36, 16, 1, true);
  sharedSoftboxCone.rotateX(Math.PI / 2);

  function buildChannel(idx: number): LightRigChannel {
    const spot = new THREE.SpotLight(0xffffff, 0, 12, Math.PI / 3, 0.55, 2);
    spot.name = `Spot_${idx}`;
    spot.castShadow = true;
    spot.shadow.mapSize.set(shadowSize, shadowSize);
    spot.shadow.bias = -0.00028;
    spot.shadow.normalBias = 0.0028;
    spot.shadow.camera.near = 0.22;
    spot.shadow.camera.far = 7.5;
    spot.shadow.radius = 4;
    group.add(spot, spot.target);

    const rect = new THREE.RectAreaLight(0xffffff, 0, 0.6, 0.6);
    group.add(rect);

    const housing = new THREE.Group();

    // 1. Sleek compact round strobe head (V1 Mid / iT32 / AK-R1)
    const compactBody = new THREE.Mesh(sharedHeadCyl, darkMetalMat);
    compactBody.position.set(0, 0, -0.048);
    housing.add(compactBody);

    const compactEmitterMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const compactEmitter = new THREE.Mesh(sharedDisc, compactEmitterMat);
    compactEmitter.scale.set(0.082, 0.082, 1);
    compactEmitter.position.set(0, 0, 0.002);
    housing.add(compactEmitter);

    const domeCap = new THREE.Mesh(sharedDome, domeMat);
    domeCap.position.set(0, 0, 0.002);
    domeCap.visible = false;
    housing.add(domeCap);

    const bounceCard = new THREE.Mesh(sharedCard, cardMat);
    bounceCard.position.set(0, 0.088, -0.015);
    bounceCard.rotation.x = -0.25;
    bounceCard.visible = false;
    housing.add(bounceCard);

    const snootTube = new THREE.Mesh(sharedSnoot, darkMetalMat);
    snootTube.position.set(0, 0, 0.055);
    snootTube.visible = false;
    housing.add(snootTube);

    const gridBezel = new THREE.Mesh(sharedBezel, darkMetalMat);
    gridBezel.position.set(0, 0, 0.016);
    gridBezel.visible = false;
    housing.add(gridBezel);

    // 2. Shoot-through round diffuser (semi-translucent frosted scrim + thin silver hoop, flash behind!)
    const diffuserGroup = new THREE.Group();
    const diffuserMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.30,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const diffuserScrim = new THREE.Mesh(sharedDisc, diffuserMat);
    diffuserScrim.position.set(0, 0, 0.004);
    diffuserScrim.renderOrder = 2;
    const diffuserHoop = new THREE.Mesh(sharedRim, silverHoopMat);
    diffuserHoop.position.set(0, 0, 0.004);
    diffuserGroup.add(diffuserScrim, diffuserHoop);
    diffuserGroup.visible = false;
    housing.add(diffuserGroup);

    // 3. True enclosed Softbox / Octabox / Umbrella (dark fabric cone + luminous front baffle)
    const softboxGroup = new THREE.Group();
    const softboxCone = new THREE.Mesh(sharedSoftboxCone, softboxFabricMat);
    softboxCone.position.set(0, 0, -0.18);
    const softboxBaffleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const softboxBaffle = new THREE.Mesh(sharedDisc, softboxBaffleMat);
    softboxBaffle.position.set(0, 0, 0.004);
    softboxGroup.add(softboxCone, softboxBaffle);
    softboxGroup.visible = false;
    housing.add(softboxGroup);

    group.add(housing);

    // Virtual bounce patch glowing disc placed on wall/ceiling
    const patchMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const patchMesh = new THREE.Mesh(sharedDisc, patchMat);
    patchMesh.visible = false;
    group.add(patchMesh);

    // Light stand assembly (pole scaled dynamically to light height)
    const standGroup = new THREE.Group();
    const pole = new THREE.Mesh(sharedCyl, darkMetalMat);
    pole.name = 'pole';
    standGroup.add(pole);
    for (let k = 0; k < 3; k++) {
      const leg = new THREE.Mesh(sharedCyl, darkMetalMat);
      const a = (k * Math.PI * 2) / 3;
      leg.scale.set(0.011, 0.48, 0.011);
      leg.position.set(Math.cos(a) * 0.17, 0.14, Math.sin(a) * 0.17);
      leg.rotation.z = -Math.cos(a) * 0.92;
      leg.rotation.x = Math.sin(a) * 0.92;
      standGroup.add(leg);
    }
    standGroup.visible = false;
    group.add(standGroup);

    // Shelf / table prop box (visually explains 1-stand workaround!)
    const shelfProp = new THREE.Mesh(sharedBox, propMat);
    shelfProp.castShadow = true;
    shelfProp.receiveShadow = true;
    shelfProp.visible = false;
    group.add(shelfProp);

    // Floor base puck for floor-mounted lights
    const floorBase = new THREE.Mesh(sharedCyl, darkMetalMat);
    floorBase.scale.set(0.09, 0.04, 0.09);
    floorBase.visible = false;
    group.add(floorBase);

    return {
      spot,
      rect,
      housing,
      compactBody,
      compactEmitter,
      compactEmitterMat,
      domeCap,
      bounceCard,
      snootTube,
      gridBezel,
      diffuserGroup,
      diffuserScrim,
      diffuserMat,
      diffuserHoop,
      softboxGroup,
      softboxCone,
      softboxBaffle,
      softboxBaffleMat,
      patchMesh,
      patchMat,
      standGroup,
      shelfProp,
      floorBase,
    };
  }

  const channels = [buildChannel(0), buildChannel(1)];

  // Window rig (RectAreaLight + soft shadow SpotLight + glowing frame mesh)
  const winSpot = new THREE.SpotLight(0xf4f7ff, 0, 14, Math.PI / 2.2, 0.65, 2);
  winSpot.castShadow = true;
  winSpot.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  winSpot.shadow.bias = -0.00028;
  winSpot.shadow.normalBias = 0.0028;
  winSpot.shadow.radius = 6;
  group.add(winSpot, winSpot.target);

  const winRect = new THREE.RectAreaLight(0xf4f7ff, 0, 1.5, 1.6);
  group.add(winRect);

  const winPaneMat = new THREE.MeshBasicMaterial({
    color: 0xeef4ff,
    side: THREE.DoubleSide,
  });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), winPaneMat);
  const winFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)),
    new THREE.LineBasicMaterial({ color: 0x6e7888 }),
  );
  winPane.add(winFrame);
  winPane.visible = false;
  group.add(winPane);

  // Subtle radiosity room-bounce fill lights (unshadowed, tinted by room walls/ceiling/floor!)
  const hemi = new THREE.HemisphereLight(0xeeeeee, 0x333333, 0.14);
  const fillLeft = new THREE.PointLight(0xffffff, 0, 10, 2);
  const fillRight = new THREE.PointLight(0xffffff, 0, 10, 2);
  const fillCeil = new THREE.PointLight(0xffffff, 0, 10, 2);
  const fillBack = new THREE.PointLight(0xffffff, 0, 10, 2);
  const fillFront = new THREE.PointLight(0xffffff, 0, 10, 2);
  group.add(hemi, fillLeft, fillRight, fillCeil, fillBack, fillFront);

  function updateChannel(
    ch: LightRigChannel,
    lt: LightTelemetry | undefined,
    sceneCfg: SceneConfig,
    headPos: THREE.Vector3,
    showOverlays: boolean,
  ) {
    if (!lt || !lt.enabled) {
      ch.spot.intensity = 0;
      ch.rect.intensity = 0;
      ch.housing.visible = false;
      ch.patchMesh.visible = false;
      ch.standGroup.visible = false;
      ch.shelfProp.visible = false;
      ch.floorBase.visible = false;
      return;
    }

    const srcCfg = sceneCfg.lights.find((x) => x.id === lt.lightId);
    const modSpec = MODIFIERS[lt.modifier];
    const kind = classifyModifier(lt.modifier);
    const color = new THREE.Color(lt.colorHex);
    const evMult = Math.pow(2, lt.powerOffsetEv);
    const dist = Math.max(0.35, lt.effectiveDistanceM);
    const srcPos = new THREE.Vector3(lt.sourcePos.x, lt.sourcePos.y, lt.sourcePos.z);
    const effPos = new THREE.Vector3(lt.effectivePos.x, lt.effectivePos.y, lt.effectivePos.z);

    const roleBoost = lt.role === 'background' ? 1.45 : lt.role === 'rim' ? 1.1 : 1.0;
    const spotTargetPos =
      lt.role === 'background'
        ? new THREE.Vector3(0, headPos.y, -sceneCfg.room.subjectToBackWallM)
        : headPos.clone();

    if (srcCfg && Math.abs(srcCfg.featherDeg) > 0.5 && lt.role !== 'background' && !lt.bounce) {
      const featherRad = (srcCfg.featherDeg * Math.PI) / 180;
      spotTargetPos.x += Math.sin(featherRad) * 0.45 * Math.sign(srcPos.x || 1);
      spotTargetPos.z += Math.cos(featherRad) * 0.28;
    }

    ch.spot.position.copy(effPos);
    ch.spot.target.position.copy(spotTargetPos);
    ch.spot.color.copy(color);
    ch.spot.castShadow = lt.role !== 'fill';
    ch.spot.intensity = (lt.bounce ? 3.8 : 4.6) * dist * dist * 0.54 * evMult * roleBoost;

    const coneRad = modSpec.beamHalfAngleDeg
      ? Math.min(Math.PI / 2.05, Math.max(0.24, (modSpec.beamHalfAngleDeg * 1.45 * Math.PI) / 180))
      : Math.PI / 3;
    ch.spot.angle = lt.bounce ? Math.PI / 2.2 : coneRad;
    ch.spot.penumbra = lt.bounce ? 0.92 : Math.min(0.95, 0.2 + lt.apparentAngleDeg / 75);
    ch.spot.shadow.radius = Math.max(1.2, Math.min(12, lt.apparentAngleDeg / 4.2));
    const nextFar = Math.min(7.5, dist + 3.8);
    if (Math.abs(ch.spot.shadow.camera.far - nextFar) > 0.15) {
      ch.spot.shadow.camera.far = nextFar;
      ch.spot.shadow.camera.updateProjectionMatrix();
    }

    const rectSize = Math.max(0.08, Math.min(2.4, lt.effectiveDiameterM));
    ch.rect.position.copy(effPos);
    ch.rect.width = rectSize;
    ch.rect.height = rectSize * (lt.bounce ? 0.85 : 1.0);
    ch.rect.color.copy(color);
    ch.rect.intensity =
      (lt.bounce ? 1.4 : 2.0) *
      Math.min(3.0, Math.pow(0.85 / Math.max(0.12, rectSize), 0.7)) *
      evMult *
      (lt.role === 'background' ? 0.5 : 1.0);
    ch.rect.lookAt(spotTargetPos);

    // Distinct 3D modifier silhouettes
    ch.housing.visible = showOverlays;
    ch.housing.position.copy(srcPos);
    if (lt.bounce) {
      ch.housing.lookAt(lt.bounce.hitPoint.x, lt.bounce.hitPoint.y, lt.bounce.hitPoint.z);
    } else {
      ch.housing.lookAt(spotTargetPos);
    }

    const visualDiam = Math.max(0.1, Math.min(1.05, modSpec.diameterM));
    ch.compactEmitterMat.color.copy(color);

    if (kind === 'diffuser' && !lt.bounce) {
      ch.compactBody.visible = true;
      ch.compactBody.position.set(0, 0, -0.24);
      ch.compactEmitter.visible = true;
      ch.compactEmitter.position.set(0, 0, -0.19);
      ch.domeCap.visible = false;
      ch.bounceCard.visible = false;
      ch.snootTube.visible = false;
      ch.gridBezel.visible = false;

      ch.diffuserGroup.visible = true;
      ch.diffuserScrim.scale.set(visualDiam, visualDiam, 1);
      ch.diffuserHoop.scale.set(visualDiam, visualDiam, 1);
      ch.diffuserMat.color.copy(color);

      ch.softboxGroup.visible = false;
    } else if (kind === 'softbox' && !lt.bounce) {
      ch.compactBody.visible = false;
      ch.compactEmitter.visible = false;
      ch.domeCap.visible = false;
      ch.bounceCard.visible = false;
      ch.snootTube.visible = false;
      ch.gridBezel.visible = false;
      ch.diffuserGroup.visible = false;

      ch.softboxGroup.visible = true;
      ch.softboxCone.scale.set(visualDiam, visualDiam, 1);
      ch.softboxBaffle.scale.set(visualDiam, visualDiam, 1);
      ch.softboxBaffleMat.color.copy(color);
    } else {
      // Compact strobe / AK-R1 magnetic modifier
      ch.compactBody.visible = true;
      ch.compactBody.position.set(0, 0, -0.048);
      ch.compactEmitter.visible = true;
      ch.compactEmitter.position.set(0, 0, 0.002);
      ch.domeCap.visible = lt.modifier === 'ak-r11-dome';
      ch.bounceCard.visible = lt.modifier === 'ak-r12-bounce-card';
      ch.snootTube.visible = lt.modifier === 'ak-r1-snoot';
      ch.gridBezel.visible = lt.modifier === 'ak-r15-grid-30' || lt.modifier === 'ak-r14-barn-doors';
      ch.diffuserGroup.visible = false;
      ch.softboxGroup.visible = false;
    }

    // Virtual bounce patch on wall/ceiling
    if (lt.bounce && showOverlays) {
      ch.patchMesh.visible = true;
      ch.patchMesh.position.set(lt.bounce.hitPoint.x, lt.bounce.hitPoint.y, lt.bounce.hitPoint.z);
      const look = new THREE.Vector3(
        lt.bounce.hitPoint.x + lt.bounce.surfaceNormal.x,
        lt.bounce.hitPoint.y + lt.bounce.surfaceNormal.y,
        lt.bounce.hitPoint.z + lt.bounce.surfaceNormal.z,
      );
      ch.patchMesh.lookAt(look);
      const pd = Math.max(0.35, Math.min(2.6, lt.bounce.virtualPatchDiameterM));
      ch.patchMesh.scale.set(pd, pd, 1);
      ch.patchMat.color.copy(color);
    } else {
      ch.patchMesh.visible = false;
    }

    const mount = srcCfg?.mount ?? 'stand';
    ch.standGroup.visible = showOverlays && mount === 'stand';
    ch.shelfProp.visible = showOverlays && mount === 'shelf-table';
    ch.floorBase.visible = showOverlays && mount === 'floor';

    if (mount === 'stand') {
      ch.standGroup.position.set(srcPos.x, 0, srcPos.z);
      const pole = ch.standGroup.getObjectByName('pole') as THREE.Mesh;
      const poleH = Math.max(0.3, srcPos.y - 0.06);
      pole.scale.set(0.009, poleH, 0.009);
      pole.position.set(0, poleH / 2, 0);
    } else if (mount === 'shelf-table') {
      const boxH = Math.max(0.25, srcPos.y - 0.08);
      ch.shelfProp.scale.set(0.26, boxH, 0.22);
      ch.shelfProp.position.set(srcPos.x, boxH / 2, srcPos.z);
    } else if (mount === 'floor') {
      ch.floorBase.position.set(srcPos.x, 0.02, srcPos.z);
    }
  }

  const update = (sceneCfg: SceneConfig, evalRes: SceneEvaluation, showOverlays: boolean) => {
    const headPos = new THREE.Vector3(evalRes.headPos.x, evalRes.headPos.y, evalRes.headPos.z);

    channels.forEach((ch, idx) => {
      updateChannel(ch, evalRes.lights[idx], sceneCfg, headPos, showOverlays);
    });

    if (evalRes.window?.enabled) {
      const w = sceneCfg.window;
      const wp = evalRes.window.centerPos;
      const wc = new THREE.Color(evalRes.window.colorHex);
      const evMult = Math.pow(2, w.powerOffsetEv);
      const d = Math.max(0.5, evalRes.window.effectiveDistanceM);

      winSpot.position.set(wp.x, wp.y, wp.z);
      winSpot.target.position.copy(headPos);
      winSpot.color.copy(wc);
      winSpot.intensity = 4.6 * d * d * 0.54 * evMult * evalRes.window.relativeIntensity;
      winSpot.shadow.radius = w.skyMode === 'direct-sun' ? 2.5 : 8.5;

      winRect.position.set(wp.x, wp.y, wp.z);
      winRect.width = w.widthM;
      winRect.height = w.heightM;
      winRect.color.copy(wc);
      winRect.intensity = 2.0 * evMult * evalRes.window.relativeIntensity;
      winRect.lookAt(headPos);

      winPane.visible = true;
      winPane.position.set(wp.x, wp.y, wp.z);
      winPane.scale.set(w.widthM, w.heightM, 1);
      winPaneMat.color.copy(wc);
      if (w.wall === 'left') {
        winPane.rotation.set(0, Math.PI / 2, 0);
      } else if (w.wall === 'right') {
        winPane.rotation.set(0, -Math.PI / 2, 0);
      } else if (w.wall === 'front') {
        winPane.rotation.set(0, Math.PI, 0);
      } else {
        winPane.rotation.set(0, 0, 0);
      }
    } else {
      winSpot.intensity = 0;
      winRect.intensity = 0;
      winPane.visible = false;
    }

    const sf = evalRes.radiosity.surfaceFills;
    const room = sceneCfg.room;
    const halfW = room.widthM / 2;
    const backZ = -room.subjectToBackWallM;
    const frontZ = room.lengthM - room.subjectToBackWallM;

    fillLeft.position.set(-halfW + 0.35, headPos.y, 0.2);
    fillLeft.color.set(sf.leftWall.color);
    fillLeft.intensity = sf.leftWall.intensity * 1.45;

    fillRight.position.set(halfW - 0.35, headPos.y, 0.2);
    fillRight.color.set(sf.rightWall.color);
    fillRight.intensity = sf.rightWall.intensity * 1.45;

    fillCeil.position.set(0, room.heightM - 0.25, 0.2);
    fillCeil.color.set(sf.ceiling.color);
    fillCeil.intensity = sf.ceiling.intensity * 1.35;

    fillBack.position.set(0, headPos.y, backZ + 0.3);
    fillBack.color.set(sf.backWall.color);
    fillBack.intensity = sf.backWall.intensity * 1.25;

    fillFront.position.set(0, headPos.y + 0.2, frontZ - 0.4);
    fillFront.color.set(sf.frontWall.color);
    fillFront.intensity = sf.frontWall.intensity * 1.25;

    hemi.color.set(sf.ceiling.color);
    hemi.groundColor.set(sf.floor.color);
    hemi.intensity = 0.14 + Math.min(0.28, (room.wallAlbedo + room.ceilingAlbedo) * 0.14);
  };

  const dispose = () => {
    darkMetalMat.dispose();
    silverHoopMat.dispose();
    softboxFabricMat.dispose();
    domeMat.dispose();
    cardMat.dispose();
    propMat.dispose();
    sharedBox.dispose();
    sharedCyl.dispose();
    sharedDisc.dispose();
    sharedRim.dispose();
    sharedDome.dispose();
    sharedCard.dispose();
    sharedSnoot.dispose();
    sharedBezel.dispose();
    sharedHeadCyl.dispose();
    sharedSoftboxCone.dispose();
    winPane.geometry.dispose();
    winPaneMat.dispose();
    winFrame.geometry.dispose();
    (winFrame.material as THREE.Material).dispose();
    channels.forEach((ch) => {
      ch.compactEmitterMat.dispose();
      ch.diffuserMat.dispose();
      ch.softboxBaffleMat.dispose();
      ch.patchMat.dispose();
    });
  };

  return { group, update, dispose };
}
