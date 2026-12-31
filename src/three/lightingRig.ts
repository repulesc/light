import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { MODIFIERS } from '../data/gear';
import type { SceneConfig } from '../types/lighting';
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
  emitter: THREE.Mesh;
  emitterMat: THREE.MeshBasicMaterial;
  rimMesh: THREE.Mesh;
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
  const propMat = new THREE.MeshStandardMaterial({
    color: 0x202024,
    roughness: 0.78,
    metalness: 0.12,
  });

  const sharedBox = new THREE.BoxGeometry(1, 1, 1);
  const sharedCyl = new THREE.CylinderGeometry(1, 1, 1, 16);
  const sharedDisc = new THREE.CircleGeometry(0.5, 32);
  const sharedRim = new THREE.TorusGeometry(0.5, 0.022, 10, 48);

  function buildChannel(idx: number): LightRigChannel {
    const spot = new THREE.SpotLight(0xffffff, 0, 12, Math.PI / 3, 0.55, 2);
    spot.name = `Spot_${idx}`;
    spot.castShadow = true;
    spot.shadow.mapSize.set(shadowSize, shadowSize);
    spot.shadow.bias = -0.00045;
    spot.shadow.normalBias = 0.009;
    spot.shadow.camera.near = 0.2;
    spot.shadow.camera.far = 10;
    spot.shadow.radius = 4;
    group.add(spot, spot.target);

    const rect = new THREE.RectAreaLight(0xffffff, 0, 0.6, 0.6);
    group.add(rect);

    // Modifier visual housing + luminous emitter face (local +Z faces subject)
    const housing = new THREE.Group();
    const body = new THREE.Mesh(sharedBox, darkMetalMat);
    body.scale.set(0.085, 0.085, 0.11);
    body.position.set(0, 0, -0.065);
    housing.add(body);

    const emitterMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const emitter = new THREE.Mesh(sharedDisc, emitterMat);
    emitter.position.set(0, 0, 0.005);
    housing.add(emitter);

    const rimMesh = new THREE.Mesh(sharedRim, darkMetalMat);
    rimMesh.position.set(0, 0, 0.004);
    housing.add(rimMesh);
    group.add(housing);

    // Virtual bounce patch glowing disc placed on wall/ceiling
    const patchMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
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

    return { spot, rect, housing, emitter, emitterMat, rimMesh, patchMesh, patchMat, standGroup, shelfProp, floorBase };
  }

  const channels = [buildChannel(0), buildChannel(1)];

  // Window rig (RectAreaLight + soft shadow SpotLight + glowing frame mesh)
  const winSpot = new THREE.SpotLight(0xf4f7ff, 0, 14, Math.PI / 2.2, 0.65, 2);
  winSpot.castShadow = true;
  winSpot.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  winSpot.shadow.bias = -0.0005;
  winSpot.shadow.normalBias = 0.012;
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
    const color = new THREE.Color(lt.colorHex);
    const evMult = Math.pow(2, lt.powerOffsetEv);
    const dist = Math.max(0.35, lt.effectiveDistanceM);
    const srcPos = new THREE.Vector3(lt.sourcePos.x, lt.sourcePos.y, lt.sourcePos.z);
    const effPos = new THREE.Vector3(lt.effectivePos.x, lt.effectivePos.y, lt.effectivePos.z);

    // Light calibration tuned for ACES Filmic exposure=1.0 with physical inverse-square decay.
    const roleBoost = lt.role === 'background' ? 1.5 : lt.role === 'rim' ? 1.15 : 1.0;
    const spotTargetPos = lt.role === 'background'
      ? new THREE.Vector3(0, headPos.y, -sceneCfg.room.subjectToBackWallM)
      : headPos.clone();

    // Compute subtle feather target shift perpendicular to source->head vector
    if (srcCfg && Math.abs(srcCfg.featherDeg) > 0.5 && lt.role !== 'background' && !lt.bounce) {
      const featherRad = (srcCfg.featherDeg * Math.PI) / 180;
      spotTargetPos.x += Math.sin(featherRad) * 0.45 * Math.sign(srcPos.x || 1);
      spotTargetPos.z += Math.cos(featherRad) * 0.28;
    }

    ch.spot.position.copy(effPos);
    ch.spot.target.position.copy(spotTargetPos);
    ch.spot.color.copy(color);
    // Keep subject illumination visually readable around 1.0x key even as distance changes subtly,
    // while accurately darkening the background wall when moving closer!
    ch.spot.intensity = (lt.bounce ? 3.8 : 4.6) * dist * dist * 0.54 * evMult * roleBoost;
    // Scale cone angle based on modifier spill
    const coneRad = modSpec.beamHalfAngleDeg
      ? Math.min(Math.PI / 2.05, Math.max(0.24, (modSpec.beamHalfAngleDeg * 1.45 * Math.PI) / 180))
      : Math.PI / 3;
    ch.spot.angle = lt.bounce ? Math.PI / 2.2 : coneRad;
    ch.spot.penumbra = lt.bounce ? 0.92 : Math.min(0.95, 0.2 + lt.apparentAngleDeg / 75);
    // Softness-coupled shadow radius (real angular size drives penumbra width!)
    ch.spot.shadow.radius = Math.max(1.2, Math.min(12, lt.apparentAngleDeg / 4.2));

    // Area light for genuine catchlights & specular wrap
    const rectSize = Math.max(0.08, Math.min(2.4, lt.effectiveDiameterM));
    ch.rect.position.copy(effPos);
    ch.rect.width = rectSize;
    ch.rect.height = rectSize * (lt.bounce ? 0.85 : 1.0);
    ch.rect.color.copy(color);
    ch.rect.intensity = (lt.bounce ? 1.4 : 2.0) * Math.min(3.0, Math.pow(0.85 / Math.max(0.12, rectSize), 0.7)) * evMult * (lt.role === 'background' ? 0.5 : 1.0);
    ch.rect.lookAt(spotTargetPos);

    // Physical flash/modifier visual silhouette
    ch.housing.visible = showOverlays;
    ch.housing.position.copy(srcPos);
    if (lt.bounce) {
      ch.housing.lookAt(lt.bounce.hitPoint.x, lt.bounce.hitPoint.y, lt.bounce.hitPoint.z);
    } else {
      ch.housing.lookAt(spotTargetPos);
    }
    const visualDiam = Math.max(0.1, Math.min(1.05, modSpec.diameterM));
    ch.emitter.scale.set(visualDiam, visualDiam, 1);
    ch.emitterMat.color.copy(color);
    ch.rimMesh.scale.set(visualDiam, visualDiam, 1);
    ch.rimMesh.visible = visualDiam > 0.25;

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

    // Mount visualization (stand vs shelf/table prop vs floor vs on-camera)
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

    // Window update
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

    // Radiosity-driven room bounce fill proxies (visibly tints shadow side!)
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
    // Keep neutral studio dramatic while preserving clean gallery sculpture readability
    hemi.intensity = 0.14 + Math.min(0.28, (room.wallAlbedo + room.ceilingAlbedo) * 0.14);
  };

  const dispose = () => {
    darkMetalMat.dispose();
    propMat.dispose();
    sharedBox.dispose();
    sharedCyl.dispose();
    sharedDisc.dispose();
    sharedRim.dispose();
    winPane.geometry.dispose();
    winPaneMat.dispose();
    winFrame.geometry.dispose();
    (winFrame.material as THREE.Material).dispose();
    channels.forEach((ch) => {
      ch.emitterMat.dispose();
      ch.patchMat.dispose();
    });
  };

  return { group, update, dispose };
}
