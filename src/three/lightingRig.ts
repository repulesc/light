import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { MODIFIERS } from '../data/gear';
import type { SceneConfig } from '../types/lighting';
import type { LightTelemetry, SceneEvaluation } from '../types/physics';
import { createStrobeRigProp, type StrobeRigProp } from './studioProps';

let rectAreaInitialized = false;
function ensureRectAreaInit() {
  if (!rectAreaInitialized) {
    RectAreaLightUniformsLib.init();
    rectAreaInitialized = true;
  }
}

interface LightRigChannel {
  spot: THREE.SpotLight;
  bounceWallSpot: THREE.SpotLight;
  rect: THREE.RectAreaLight;
  prop: StrobeRigProp;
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

    // Physical feathered wall/ceiling glow for bounce setups (replaces old flat white CircleGeometry!)
    const bounceWallSpot = new THREE.SpotLight(0xffffff, 0, 7.5, Math.PI / 3.8, 0.96, 2);
    bounceWallSpot.name = `BounceWallSpot_${idx}`;
    bounceWallSpot.castShadow = false;
    group.add(bounceWallSpot, bounceWallSpot.target);

    const rect = new THREE.RectAreaLight(0xffffff, 0, 0.6, 0.6);
    group.add(rect);

    const prop = createStrobeRigProp(`StrobeProp_${idx}`);
    group.add(prop.root);

    return { spot, bounceWallSpot, rect, prop };
  }

  const channels = [buildChannel(0), buildChannel(1)];

  // Window rig (RectAreaLight + soft shadow SpotLight + architectural mullioned recessed frame)
  const winSpot = new THREE.SpotLight(0xf4f7ff, 0, 14, Math.PI / 2.2, 0.65, 2);
  winSpot.castShadow = true;
  winSpot.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  winSpot.shadow.bias = -0.00028;
  winSpot.shadow.normalBias = 0.0028;
  winSpot.shadow.radius = 6;
  group.add(winSpot, winSpot.target);

  const winRect = new THREE.RectAreaLight(0xf4f7ff, 0, 1.5, 1.6);
  group.add(winRect);

  const winGroup = new THREE.Group();
  winGroup.name = 'WindowAssembly';

  const winPaneMat = new THREE.MeshBasicMaterial({
    color: 0xeef4ff,
    side: THREE.DoubleSide,
  });
  const winFrameMat = new THREE.MeshStandardMaterial({
    color: 0x202227,
    roughness: 0.45,
    metalness: 0.62,
  });
  const winGeomUnitPlane = new THREE.PlaneGeometry(1, 1);
  const winGeomUnitBox = new THREE.BoxGeometry(1, 1, 1);

  const winPane = new THREE.Mesh(winGeomUnitPlane, winPaneMat);
  const frameTop = new THREE.Mesh(winGeomUnitBox, winFrameMat);
  const frameBot = new THREE.Mesh(winGeomUnitBox, winFrameMat);
  const frameLeft = new THREE.Mesh(winGeomUnitBox, winFrameMat);
  const frameRight = new THREE.Mesh(winGeomUnitBox, winFrameMat);
  const mullionV = new THREE.Mesh(winGeomUnitBox, winFrameMat);
  const mullionH = new THREE.Mesh(winGeomUnitBox, winFrameMat);

  winGroup.add(winPane, frameTop, frameBot, frameLeft, frameRight, mullionV, mullionH);
  winGroup.visible = false;
  group.add(winGroup);

  // Subtle radiosity room-bounce fill lights (unshadowed, tinted by room walls/ceiling/floor)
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
      ch.bounceWallSpot.intensity = 0;
      ch.rect.intensity = 0;
      ch.prop.root.visible = false;
      return;
    }

    const srcCfg = sceneCfg.lights.find((x) => x.id === lt.lightId);
    const modSpec = MODIFIERS[lt.modifier];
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

    // Soft feathered pool on actual textured plaster wall/ceiling when bouncing
    if (lt.bounce) {
      const hitPos = new THREE.Vector3(lt.bounce.hitPoint.x, lt.bounce.hitPoint.y, lt.bounce.hitPoint.z);
      const dSrcToHit = Math.max(0.35, srcPos.distanceTo(hitPos));
      ch.bounceWallSpot.position.copy(srcPos);
      ch.bounceWallSpot.target.position.copy(hitPos);
      ch.bounceWallSpot.color.copy(color);
      ch.bounceWallSpot.angle = Math.min(
        Math.PI / 2.4,
        Math.max(0.38, Math.atan2(lt.bounce.virtualPatchDiameterM * 0.72, dSrcToHit)),
      );
      ch.bounceWallSpot.penumbra = 0.96;
      ch.bounceWallSpot.intensity = Math.min(18, 2.4 * dSrcToHit * dSrcToHit * 0.48 * evMult);
    } else {
      ch.bounceWallSpot.intensity = 0;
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

    // Detailed Godox V1 strobe prop + stand + modifier (hidden during Camera POV & PiP)
    ch.prop.root.visible = showOverlays;
    if (showOverlays) {
      ch.prop.headPivot.position.copy(srcPos);
      if (lt.bounce) {
        ch.prop.headPivot.lookAt(lt.bounce.hitPoint.x, lt.bounce.hitPoint.y, lt.bounce.hitPoint.z);
      } else {
        ch.prop.headPivot.lookAt(spotTargetPos);
      }
      const visualMod = lt.bounce ? 'bare' : lt.modifier;
      ch.prop.setModifier(visualMod, modSpec.diameterM, lt.colorHex, true);
      const mount = srcCfg?.mount ?? 'stand';
      ch.prop.setMount(mount, srcPos, true);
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

      // Architectural recessed window assembly with mullions
      winGroup.visible = true;
      const offsetIn = 0.012;
      let ox = wp.x;
      const oy = wp.y;
      let oz = wp.z;
      if (w.wall === 'left') {
        ox += offsetIn;
        winGroup.rotation.set(0, Math.PI / 2, 0);
      } else if (w.wall === 'right') {
        ox -= offsetIn;
        winGroup.rotation.set(0, -Math.PI / 2, 0);
      } else if (w.wall === 'front') {
        oz -= offsetIn;
        winGroup.rotation.set(0, Math.PI, 0);
      } else {
        oz += offsetIn;
        winGroup.rotation.set(0, 0, 0);
      }
      winGroup.position.set(ox, oy, oz);

      const ww = w.widthM;
      const wh = w.heightM;
      const frameT = 0.048;
      const frameD = 0.042;
      winPane.scale.set(ww, wh, 1);
      winPane.position.set(0, 0, -0.006);
      winPaneMat.color.copy(wc);

      frameTop.scale.set(ww + frameT * 2, frameT, frameD);
      frameTop.position.set(0, wh / 2 + frameT / 2, 0.008);
      frameBot.scale.set(ww + frameT * 2, frameT * 1.15, frameD * 1.4);
      frameBot.position.set(0, -wh / 2 - frameT / 2, 0.014);
      frameLeft.scale.set(frameT, wh, frameD);
      frameLeft.position.set(-ww / 2 - frameT / 2, 0, 0.008);
      frameRight.scale.set(frameT, wh, frameD);
      frameRight.position.set(ww / 2 + frameT / 2, 0, 0.008);

      mullionV.scale.set(0.022, wh, 0.022);
      mullionV.position.set(0, 0, 0.004);
      mullionH.scale.set(ww, 0.022, 0.022);
      mullionH.position.set(0, 0.05 * wh, 0.004);
    } else {
      winSpot.intensity = 0;
      winRect.intensity = 0;
      winGroup.visible = false;
    }

    const sf = evalRes.radiosity.surfaceFills;
    const room = sceneCfg.room;
    const halfW = room.widthM / 2;
    const backZ = -room.subjectToBackWallM;
    const frontZ = room.lengthM - room.subjectToBackWallM;

    fillLeft.position.set(Math.min(-0.65, -halfW + 0.85), headPos.y, 0.25);
    fillLeft.color.set(sf.leftWall.color);
    fillLeft.intensity = sf.leftWall.intensity * 0.95;

    fillRight.position.set(Math.max(0.65, halfW - 0.85), headPos.y, 0.25);
    fillRight.color.set(sf.rightWall.color);
    fillRight.intensity = sf.rightWall.intensity * 0.95;

    fillCeil.position.set(0, Math.max(headPos.y + 0.65, room.heightM - 0.55), 0.25);
    fillCeil.color.set(sf.ceiling.color);
    fillCeil.intensity = sf.ceiling.intensity * 0.95;

    fillBack.position.set(0, headPos.y, Math.min(-0.45, backZ + 1.05));
    fillBack.color.set(sf.backWall.color);
    fillBack.intensity = sf.backWall.intensity * 0.65;

    fillFront.position.set(0, headPos.y + 0.2, Math.max(0.95, frontZ - 0.85));
    fillFront.color.set(sf.frontWall.color);
    fillFront.intensity = sf.frontWall.intensity * 0.95;

    hemi.color.set(sf.ceiling.color);
    hemi.groundColor.set(sf.floor.color);
    hemi.intensity = 0.14 + Math.min(0.28, (room.wallAlbedo + room.ceilingAlbedo) * 0.14);
  };

  const dispose = () => {
    channels.forEach((ch) => ch.prop.dispose());
    winGeomUnitPlane.dispose();
    winGeomUnitBox.dispose();
    winPaneMat.dispose();
    winFrameMat.dispose();
  };

  return { group, update, dispose };
}
