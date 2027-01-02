import { GELS, MODIFIERS, STROBE_UNITS } from '../../data/gear';
import type { LightingSetup, SceneConfig, Vec3 } from '../../types/lighting';
import type {
  LightTelemetry,
  SceneEvaluation,
  SceneWarning,
  WindowTelemetry,
} from '../../types/physics';
import type { UserKit } from '../../types/user';
import { solveBounce } from './bounce';
import { evaluateSetupCompatibility } from './compatibility';
import { computeExposure } from './exposure';
import {
  checkMountReach,
  getCameraWorldPosition,
  getEyeHeightM,
  getLightWorldPosition,
  getRoomBounds,
  getWindowWorldPosition,
  vecDist,
  worldToSpherical,
} from './geometry';
import { evaluateGlassesGlare } from './glare';
import {
  classifySoftness,
  computeApparentAngleDeg,
  computeBackgroundFalloffEv,
  computeFeatherEffect,
} from './optics';
import { computeRadiosity } from './radiosity';

function buildWindowTelemetry(scene: SceneConfig, headPos: Vec3): WindowTelemetry | null {
  if (!scene.window.enabled) return null;
  const centerPos = getWindowWorldPosition(scene.window, scene.room);
  const d = Math.max(0.4, vecDist(centerPos, headPos));
  // Effective circular aperture matching rectangular window area
  const eqDiam = Math.sqrt((4 * scene.window.widthM * scene.window.heightM) / Math.PI);
  const angleDeg = computeApparentAngleDeg(eqDiam, d);
  const softness = classifySoftness(angleDeg);
  const sph = worldToSpherical(centerPos, headPos.y);

  let colorHex = '#F4F7FF';
  let relativeIntensity = 0.95;
  if (scene.window.skyMode === 'open-shade') {
    colorHex = '#DDEAFF';
    relativeIntensity = 0.78;
  } else if (scene.window.skyMode === 'direct-sun') {
    colorHex = '#FFE9CC';
    relativeIntensity = 1.35;
  }

  return {
    enabled: true,
    centerPos,
    effectiveDiameterM: eqDiam,
    effectiveDistanceM: d,
    apparentAngleDeg: angleDeg,
    softnessBand: softness.band,
    softnessLabel: softness.label,
    azimuthDeg: sph.azimuthDeg,
    elevationDeg: sph.elevationDeg,
    colorHex,
    relativeIntensity,
  };
}

function getCameraLensHint(focalLengthMm: number, cameraPos: Vec3, headPos: Vec3): string {
  const dist = vecDist(cameraPos, headPos);
  if (focalLengthMm <= 32) {
    return `${focalLengthMm} mm at ${dist.toFixed(2)} m — wide working distance exaggerates nose/chin size on close headshots; step back slightly for classic proportions.`;
  }
  if (focalLengthMm <= 45) {
    return `${focalLengthMm} mm at ${dist.toFixed(2)} m — natural documentary framing; keep nose-to-head distance >1.2 m for balanced features.`;
  }
  return `${focalLengthMm} mm at ${dist.toFixed(2)} m — flattering mild portrait compression; narrows visible background clutter nicely.`;
}

export function evaluateScene(scene: SceneConfig, kit: UserKit, setupRef?: LightingSetup): SceneEvaluation {
  const eyeHeightM = getEyeHeightM(scene.room.posture);
  const headPos: Vec3 = { x: 0, y: eyeHeightM, z: 0 };
  const bounds = getRoomBounds(scene.room);
  const cameraPos = getCameraWorldPosition(scene.room, scene.camera.focalLengthMm);

  const lights: LightTelemetry[] = scene.lights.map((l) => {
    const sourcePos = getLightWorldPosition(l, scene.room, cameraPos);
    const mod = MODIFIERS[l.modifier];
    const gel = GELS[l.gel];
    const bounce = l.enabled ? solveBounce(l, sourcePos, headPos, scene.room) : null;

    const effectivePos = bounce ? bounce.hitPoint : sourcePos;
    const effectiveDiameterM = bounce ? bounce.virtualPatchDiameterM : mod.diameterM;
    const directDist = Math.max(0.2, vecDist(sourcePos, headPos));
    const effectiveDistanceM = bounce ? bounce.patchToSubjectM : directDist;
    const sph = worldToSpherical(effectivePos, eyeHeightM);
    const apparentAngleDeg = computeApparentAngleDeg(effectiveDiameterM, effectiveDistanceM);
    const softness = classifySoftness(apparentAngleDeg);
    const feather = computeFeatherEffect(l.featherDeg);
    const bgFalloff = computeBackgroundFalloffEv(effectivePos, headPos, bounds.backZ, bounce ? 0.92 : mod.spillFactor);
    const mountCheck = checkMountReach(l, sourcePos, scene.room, kit);
    const exposure = computeExposure(l, directDist, bounce, scene.camera, kit.customLight);

    const unitShort =
      l.unitId === 'custom' && kit.customLight?.name.trim()
        ? kit.customLight.name.trim()
        : (STROBE_UNITS[l.unitId]?.shortName ?? l.label);
    const displayLabel = `${l.id === 'a' ? 'A' : 'B'} (${unitShort})`;

    return {
      lightId: l.id,
      label: displayLabel,
      role: l.role,
      enabled: l.enabled,
      sourcePos,
      effectivePos,
      effectiveDiameterM,
      effectiveDistanceM,
      distanceM: directDist,
      powerOffsetEv: l.powerOffsetEv,
      effectiveAzimuthDeg: bounce ? bounce.arrivalAzimuthDeg : sph.azimuthDeg,
      effectiveElevationDeg: bounce ? bounce.arrivalElevationDeg : sph.elevationDeg,
      apparentAngleDeg,
      softnessBand: softness.band,
      softnessLabel: softness.label,
      backgroundFalloffEv: bgFalloff,
      featherWrapBonus: feather.wrapBonus,
      modifier: l.modifier,
      gel: l.gel,
      colorHex: gel.hex,
      spillFactor: bounce ? 0.9 : mod.spillFactor,
      bounce,
      mountCheck,
      exposure,
    };
  });

  const primaryKey =
    lights.find((l) => l.enabled && l.role === 'key') ??
    lights.find((l) => l.enabled && l.role !== 'background' && l.role !== 'rim') ??
    lights.find((l) => l.enabled) ??
    null;

  const windowTelemetry = buildWindowTelemetry(scene, headPos);
  const radiosity = computeRadiosity(lights, windowTelemetry, scene.reflector, scene.window, scene.room, headPos);
  const glare = scene.glasses ? evaluateGlassesGlare(lights, windowTelemetry, headPos, cameraPos) : [];

  const backgroundFalloffEv = primaryKey
    ? primaryKey.backgroundFalloffEv
    : windowTelemetry
      ? computeBackgroundFalloffEv(windowTelemetry.centerPos, headPos, bounds.backZ, 0.85)
      : 0;

  // Synthesize actionable optical warnings
  const warnings: SceneWarning[] = [];

  for (const l of lights) {
    if (!l.enabled) continue;
    if (l.bounce?.steepOverhead) {
      warnings.push({
        severity: 'warn',
        code: 'STEEP_OVERHEAD',
        title: `Steep overhead bounce (${Math.round(l.bounce.arrivalElevationDeg)}°)`,
        detail: `${l.label} reflects almost straight down from the ${scene.room.heightM.toFixed(1)} m ceiling, deepening eye-socket ("raccoon") shadows.`,
        fix: 'Shift bounce aim behind the camera or switch bounce target to a side wall.',
      });
    }
    if (l.bounce?.patchyClutter) {
      warnings.push({
        severity: 'caution',
        code: 'BOUNCE_CLUTTER',
        title: `Uneven bounce surface (${l.label})`,
        detail: l.bounce.notes.find((n) => n.includes('eating')) ?? 'Cluttered or dark surface weakens bounce efficiency.',
        fix: 'Pick a clean matte wall or switch to direct light + 60 cm diffuser.',
      });
    }
    if (l.exposure.status === 'underpowered') {
      warnings.push({
        severity: 'warn',
        code: 'UNDERPOWERED',
        title: `${l.label} out of power`,
        detail: l.exposure.tip,
      });
    } else if (l.exposure.status === 'near-limit') {
      warnings.push({
        severity: 'caution',
        code: 'NEAR_LIMIT',
        title: `${l.label} near full power (${l.exposure.powerLabel})`,
        detail: l.exposure.tip,
      });
    }
    if (!l.mountCheck.feasible && l.mountCheck.reason) {
      warnings.push({
        severity: 'caution',
        code: 'MOUNT_LIMIT',
        title: `Mount limit on ${l.label}`,
        detail: l.mountCheck.reason,
      });
    }
    if (l.modifier === 'ak-r11-dome' && !l.bounce && l.effectiveDistanceM > 1.2) {
      warnings.push({
        severity: 'info',
        code: 'DOME_MYTH',
        title: 'AK-R11 dome stays small directly',
        detail: 'At only ~11 cm wide, the dome only softens light by bouncing off nearby white walls — at >1.2 m direct distance it is still a hard source.',
        fix: 'Swap to 60 cm Round Diffuser (close) or bounce off a side wall.',
      });
    }
  }

  if (radiosity.wallContamination.risk === 'strong') {
    warnings.push({
      severity: 'warn',
      code: 'WALL_SPILL',
      title: 'Heavy room color spill',
      detail: radiosity.wallContamination.summary,
      fix: radiosity.wallContamination.suggestedCloserDistanceM
        ? `Cut key distance to ~${radiosity.wallContamination.suggestedCloserDistanceM} m or attach AK-R15 30° Grid.`
        : 'Attach AK-R15 30° Grid or AK-R14 Barn Doors.',
    });
  } else if (radiosity.wallContamination.risk === 'mild') {
    warnings.push({
      severity: 'caution',
      code: 'WALL_SPILL_MILD',
      title: 'Mild room spill / color cast',
      detail: radiosity.wallContamination.summary,
    });
  }

  for (const g of glare) {
    if (g.severity === 'direct-glare') {
      warnings.push({
        severity: 'warn',
        code: 'GLASSES_GLARE',
        title: `Glasses glare from ${g.sourceLabel}`,
        detail: g.fix,
      });
    } else if (g.severity === 'risk') {
      warnings.push({
        severity: 'caution',
        code: 'GLASSES_RISK',
        title: `Glare margin tight (${g.sourceLabel})`,
        detail: g.fix,
      });
    }
  }

  if (backgroundFalloffEv < 1.2 && (primaryKey || windowTelemetry)) {
    warnings.push({
      severity: 'info',
      code: 'BG_CLOSE',
      title: `Background only −${Math.max(0, backgroundFalloffEv).toFixed(1)} EV behind face`,
      detail: `Subject is ${scene.room.subjectToBackWallM.toFixed(1)} m from the back wall — room clutter stays well-lit.`,
      fix: 'Move subject further from the back wall and move the key closer to the face.',
    });
  }

  const baseEval: SceneEvaluation = {
    eyeHeightM,
    headPos,
    cameraPos,
    backWallZ: bounds.backZ,
    lights,
    primaryKey,
    window: windowTelemetry,
    radiosity,
    backgroundFalloffEv,
    glare,
    warnings,
    cameraLensDofHint: getCameraLensHint(scene.camera.focalLengthMm, cameraPos, headPos),
    compatibility: { status: 'ready', badge: 'Ready', reasons: [], workarounds: [] },
  };

  if (setupRef) {
    baseEval.compatibility = evaluateSetupCompatibility(setupRef, kit, scene.room, baseEval);
  } else {
    // Generic check for custom Studio 3D scene
    const activeCount = lights.filter((l) => l.enabled).length;
    const standCount = scene.lights.filter((l) => l.enabled && l.mount === 'stand').length;
    const reasons: string[] = [];
    const workarounds: string[] = [];
    let status: SceneEvaluation['compatibility']['status'] = 'ready';
    if (standCount > kit.standCount) {
      status = 'adapt';
      reasons.push(`Using ${standCount} stands; kit has ${kit.standCount}.`);
      workarounds.push('Mount 2nd flash (iT32) on a shelf/table or camera hotshoe.');
    }
    if (activeCount > (kit.primaryStrobe ? 1 : 0) + (kit.secondaryStrobe ? 1 : 0)) {
      status = 'conflict';
      reasons.push(`Active lights (${activeCount}) exceed saved strobes.`);
    }
    baseEval.compatibility = {
      status,
      badge: status === 'ready' ? 'Ready' : status === 'adapt' ? 'Adapt' : 'Conflict',
      reasons,
      workarounds,
    };
  }

  return baseEval;
}

export { evaluateSetupCompatibility };
