import { GELS } from '../../data/gear';
import { CLUTTER_LABELS } from '../../data/rooms';
import type { ReflectorConfig, RoomConfig, Vec3, WindowConfig } from '../../types/lighting';
import type { LightTelemetry, RadiositySummary, WindowTelemetry } from '../../types/physics';
import { clamp, getRoomBounds, vecDist, vecDot, vecNorm, vecSub } from './geometry';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.7, 0.7, 0.7];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function colorSaturation(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max < 1e-4 ? 0 : (max - min) / max;
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const m = clamp(t, 0, 1);
  const toHex = (v: number) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r1 + (r2 - r1) * m)}${toHex(g1 + (g2 - g1) * m)}${toHex(b1 + (b2 - b1) * m)}`;
}

export function getReflectorPosition(
  reflector: ReflectorConfig,
  headPos: Vec3,
  keyAzimuthDeg: number,
): Vec3 {
  const rad = Math.PI / 180;
  let azDeg = 0;
  let elDeg = -8;
  switch (reflector.placement) {
    case 'opposite-key':
      azDeg = keyAzimuthDeg >= 0 ? -Math.min(72, Math.max(30, keyAzimuthDeg + 5)) : Math.min(72, Math.max(30, -keyAzimuthDeg + 5));
      elDeg = -6;
      break;
    case 'clamshell-below':
      azDeg = 0;
      elDeg = -46;
      break;
    case 'camera-left':
      azDeg = -55;
      elDeg = -4;
      break;
    case 'camera-right':
      azDeg = 55;
      elDeg = -4;
      break;
  }
  const az = azDeg * rad;
  const el = elDeg * rad;
  return {
    x: headPos.x + Math.sin(az) * Math.cos(el) * reflector.distanceM,
    y: Math.max(0.45, headPos.y + Math.sin(el) * reflector.distanceM),
    z: headPos.z + Math.cos(az) * Math.cos(el) * reflector.distanceM,
  };
}

/**
 * First-bounce radiosity room spill & Key:Fill ratio integrator.
 * Computes how strongly room walls/ceiling/floor flood the shadow side of the face
 * based on source spill factor, inverse-square distance to walls vs. subject, surface
 * albedo, clutter tier, reflector / negative-fill board, and window ambient.
 */
export function computeRadiosity(
  lights: LightTelemetry[],
  windowTelemetry: WindowTelemetry | null,
  reflector: ReflectorConfig,
  winConfig: WindowConfig,
  room: RoomConfig,
  headPos: Vec3,
): RadiositySummary {
  const b = getRoomBounds(room);
  const activeLights = lights.filter((l) => l.enabled);

  const wallClutterMult = CLUTTER_LABELS[room.wallClutter].fillMultiplier;
  const ceilClutterMult = CLUTTER_LABELS[room.ceilingClutter].fillMultiplier;

  const dLeftWall = Math.max(0.5, headPos.x - b.minX);
  const dRightWall = Math.max(0.5, b.maxX - headPos.x);
  const dBackWall = Math.max(0.4, headPos.z - b.backZ);
  const dFrontWall = Math.max(0.6, b.frontZ - headPos.z);
  const dCeiling = Math.max(0.5, b.maxY - headPos.y);
  const dFloor = Math.max(0.5, headPos.y);

  // Accumulate spill energy hitting the room walls relative to subject illuminance.
  let totalWallSpill = 0;
  let totalCeilSpill = 0;
  let keySubjectRef = 0;
  let spillLeftWall = 0;
  let spillRightWall = 0;
  let spillBackWall = 0;
  let spillFrontWall = 0;
  let spillCeiling = 0;
  let spillFloor = 0;

  // Approximate key-side vs shadow-side cheek normals (±45° yaw, slight upward tilt).
  const leftCheekNormal = vecNorm({ x: -0.72, y: 0.14, z: 0.68 });
  const rightCheekNormal = vecNorm({ x: 0.72, y: 0.14, z: 0.68 });

  let leftCheekDirect = 0;
  let rightCheekDirect = 0;

  // Choose primary key direction (strobe or window) for reference ratio/side.
  const keyLight = activeLights.find((l) => l.role === 'key') ?? activeLights[0] ?? null;

  for (const l of activeLights) {
    const dirToLight = vecNorm(vecSub(l.effectivePos, headPos));
    const dSubj = Math.max(0.25, l.effectiveDistanceM);
    const relPower = Math.pow(2, l.powerOffsetEv);
    const dFactor = 1.44 / (dSubj * dSubj);
    const subjIrr = dFactor * relPower * (l.gel !== 'none' ? 1 / Math.pow(2, GELS[l.gel].lightLossEv * 0.25) : 1);

    const ndlLeft = Math.max(0, vecDot(leftCheekNormal, dirToLight));
    const ndlRight = Math.max(0, vecDot(rightCheekNormal, dirToLight));
    const softWrap = clamp((l.apparentAngleDeg - 12) / 100, 0, 0.28) + l.featherWrapBonus * 0.35;

    if (l.role !== 'background') {
      leftCheekDirect += subjIrr * (ndlLeft + (ndlLeft < 0.08 ? softWrap * 0.14 : softWrap * 0.08));
      rightCheekDirect += subjIrr * (ndlRight + (ndlRight < 0.08 ? softWrap * 0.14 : softWrap * 0.08));
    }

    // AK-R12 bounce card sends a small front fill kick
    if (l.bounce?.hasForwardCatchlightCard) {
      leftCheekDirect += subjIrr * 0.16;
      rightCheekDirect += subjIrr * 0.16;
    }

    if (l.role === 'key') {
      keySubjectRef = Math.max(keySubjectRef, subjIrr);
    }

    // Inverse-square proximity factor: lights closer to the subject leave the walls far dimmer!
    const spill = l.spillFactor;
    const bounceBoost = l.bounce ? 1.45 : 1.0;

    const wallFactor = Math.pow(dSubj / Math.min(dLeftWall, dRightWall), 1.35);
    const leftHit = subjIrr * spill * bounceBoost * room.wallAlbedo * wallClutterMult * (0.28 * wallFactor) * (l.effectivePos.x > 0 ? 1.25 : 0.72);
    const rightHit = subjIrr * spill * bounceBoost * room.wallAlbedo * wallClutterMult * (0.28 * wallFactor) * (l.effectivePos.x < 0 ? 1.25 : 0.72);
    const backHit = subjIrr * spill * bounceBoost * room.wallAlbedo * wallClutterMult * 0.22 * Math.pow(dSubj / dBackWall, 1.2) * (l.role === 'background' ? 2.1 : 1.0);
    const frontHit = subjIrr * spill * bounceBoost * room.wallAlbedo * wallClutterMult * 0.16 * Math.pow(dSubj / dFrontWall, 1.1);
    const ceilHit = subjIrr * spill * bounceBoost * room.ceilingAlbedo * ceilClutterMult * 0.24 * Math.pow(dSubj / dCeiling, 1.2);
    const floorHit = subjIrr * spill * room.floorAlbedo * 0.14 * Math.pow(dSubj / dFloor, 1.1);

    spillLeftWall += leftHit;
    spillRightWall += rightHit;
    spillBackWall += backHit;
    spillFrontWall += frontHit;
    spillCeiling += ceilHit;
    spillFloor += floorHit;

    totalWallSpill += (leftHit + rightHit + backHit + frontHit) * 0.35;
    totalCeilSpill += ceilHit * 0.5;
  }

  // Add window light contribution
  if (windowTelemetry?.enabled) {
    const dirToWin = vecNorm(vecSub(windowTelemetry.centerPos, headPos));
    const dWin = Math.max(0.36, windowTelemetry.effectiveDistanceM);
    const winIrr = (1.44 / (dWin * dWin)) * Math.pow(2, winConfig.powerOffsetEv) * windowTelemetry.relativeIntensity;
    const softWrap = clamp((windowTelemetry.apparentAngleDeg - 15) / 95, 0, 0.32);

    leftCheekDirect += winIrr * (Math.max(0, vecDot(leftCheekNormal, dirToWin)) + softWrap * 0.12);
    rightCheekDirect += winIrr * (Math.max(0, vecDot(rightCheekNormal, dirToWin)) + softWrap * 0.12);
    keySubjectRef = Math.max(keySubjectRef, winIrr);

    const winSpill = winConfig.skyMode === 'direct-sun' ? 0.55 : 0.85;
    const wBounce = winIrr * winSpill * room.wallAlbedo * wallClutterMult * 0.22;
    spillLeftWall += wBounce * (winConfig.wall === 'right' ? 1.3 : 0.7);
    spillRightWall += wBounce * (winConfig.wall === 'left' ? 1.3 : 0.7);
    spillCeiling += winIrr * winSpill * room.ceilingAlbedo * ceilClutterMult * 0.18;
    spillFloor += winIrr * winSpill * room.floorAlbedo * 0.12;
    totalWallSpill += wBounce * 0.75;
    totalCeilSpill += winIrr * winSpill * room.ceilingAlbedo * 0.12;
  }

  const refScale = Math.max(0.05, keySubjectRef);
  // Ambient room bounce floor scaled gently so negative fill & reflectors visibly change Key:Fill
  const roomBounceFillBase = clamp((totalWallSpill + totalCeilSpill + spillFloor * 0.4) * 0.55, 0.015, refScale * 0.85);

  // Reflector or Negative Fill adjustment on the shadow side
  let negFillMultLeft = 1;
  let negFillMultRight = 1;
  let reflectorFillLeft = 0;
  let reflectorFillRight = 0;

  const keyAz = keyLight ? keyLight.effectiveAzimuthDeg : windowTelemetry ? windowTelemetry.azimuthDeg : 0;

  if (reflector.enabled) {
    const reflPos = getReflectorPosition(reflector, headPos, keyAz);
    const dRefl = Math.max(0.3, vecDist(reflPos, headPos));
    const sizeFactor = clamp(reflector.diameterM / 0.85, 0.5, 1.5);
    const proxFactor = clamp((0.85 / dRefl) ** 1.35, 0.25, 2.0);
    const sideLeft = reflPos.x < -0.08;
    const sideRight = reflPos.x > 0.08;

    if (reflector.type === 'black-negative') {
      // Negative fill cuts ambient bounce on the side where the black board stands.
      const cut = clamp(0.62 * sizeFactor * proxFactor, 0.25, 0.82);
      if (sideLeft) negFillMultLeft = 1 - cut;
      if (sideRight) negFillMultRight = 1 - cut;
      if (!sideLeft && !sideRight) {
        negFillMultLeft = 1 - cut * 0.5;
        negFillMultRight = 1 - cut * 0.5;
      }
    } else {
      const reflGain = reflector.type === 'silver' ? 0.52 : reflector.type === 'gold' ? 0.46 : 0.34;
      const fillAmount = refScale * reflGain * sizeFactor * proxFactor * 0.45;
      if (reflector.placement === 'clamshell-below') {
        reflectorFillLeft += fillAmount * 0.85;
        reflectorFillRight += fillAmount * 0.85;
      } else if (sideLeft) {
        reflectorFillLeft += fillAmount;
      } else if (sideRight) {
        reflectorFillRight += fillAmount;
      }
    }
  }

  // Combine cheek illuminance with room bounce fill + negative fill + reflector
  const leftTotal = leftCheekDirect + roomBounceFillBase * negFillMultLeft * (0.75 + spillLeftWall * 0.35) + reflectorFillLeft;
  const rightTotal = rightCheekDirect + roomBounceFillBase * negFillMultRight * (0.75 + spillRightWall * 0.35) + reflectorFillRight;

  // Handle pure rim/backlit case gracefully
  const maxCheek = Math.max(0.01, leftTotal, rightTotal);
  const minCheek = Math.max(0.005, Math.min(leftTotal, rightTotal));
  const keyFillRatio = clamp(maxCheek / minCheek, 1.0, 24.0);
  const keyFillEv = Math.log2(keyFillRatio);

  const keySide: RadiositySummary['keySide'] =
    Math.abs(leftTotal - rightTotal) / maxCheek < 0.14
      ? 'axial'
      : leftTotal > rightTotal
        ? 'left'
        : 'right';

  const contrastBand: RadiositySummary['contrastBand'] =
    keyFillEv < 0.7
      ? 'flat'
      : keyFillEv < 1.5
        ? 'moderate'
        : keyFillEv < 2.6
          ? 'sculpted'
          : keyFillEv < 3.8
            ? 'dramatic'
            : 'chiaroscuro';

  // Color contamination analysis
  const wallSat = colorSaturation(room.wallColor);
  const ceilSat = colorSaturation(room.ceilingColor);
  const floorSat = colorSaturation(room.floorColor);

  const wallCastRaw = (spillLeftWall + spillRightWall + spillBackWall * 0.6) * (wallSat * 2.2 + 0.18) / Math.max(0.15, refScale);
  const ceilCastRaw = spillCeiling * (ceilSat * 2.4 + 0.12) / Math.max(0.15, refScale);
  const floorCastRaw = spillFloor * (floorSat * 1.8) / Math.max(0.15, refScale);

  const dominantSurface: RadiositySummary['wallContamination']['dominantSurface'] =
    wallCastRaw < 0.08 && ceilCastRaw < 0.08 && floorCastRaw < 0.08
      ? 'none'
      : ceilCastRaw >= wallCastRaw && ceilCastRaw >= floorCastRaw
        ? 'ceiling'
        : wallCastRaw >= floorCastRaw
          ? 'walls'
          : 'floor';

  const maxCast = Math.max(wallCastRaw, ceilCastRaw, floorCastRaw);
  const score = Math.round(clamp(maxCast * 115, 0, 100));
  const risk: RadiositySummary['wallContamination']['risk'] =
    score >= 52 ? 'strong' : score >= 24 ? 'mild' : 'negligible';

  const dominantCastHex =
    dominantSurface === 'ceiling'
      ? room.ceilingColor
      : dominantSurface === 'floor'
        ? room.floorColor
        : room.wallColor;

  let suggestedCloserDistanceM: number | null = null;
  if (risk !== 'negligible' && keyLight && !keyLight.bounce) {
    suggestedCloserDistanceM = Number(clamp(keyLight.distanceM * 0.62, 0.55, 1.4).toFixed(2));
  }

  let summary = 'Minimal room spill — subject tones stay neutral.';
  if (risk === 'strong') {
    summary =
      dominantSurface === 'ceiling'
        ? `Heavy ceiling bounce spill (${room.ceilingColor.toUpperCase()}) tinting shadows. Add AK-R15 grid or move key closer.`
        : `Strong ${dominantSurface} spill (${dominantCastHex.toUpperCase()}) polluting shadows. Move key closer (~${suggestedCloserDistanceM ?? 0.8} m) or flag/grid it.`;
  } else if (risk === 'mild') {
    summary = `Mild ${dominantSurface} tint & fill lift. Gridding (AK-R15) or moving closer deepens clean contrast.`;
  }

  const indirectFillEv = Math.log2(Math.max(0.02, roomBounceFillBase / refScale));

  // Build normalized fill proxy values for the Three.js lighting rig (tinted by room colors!)
  const norm = (val: number) => clamp((val / Math.max(0.25, totalWallSpill + totalCeilSpill + 0.1)) * 0.65, 0.04, 1.15);

  return {
    indirectFillEv,
    keyCheekIlluminance: maxCheek,
    shadowCheekIlluminance: minCheek,
    keySide,
    keyFillRatio,
    keyFillRatioLabel: `${keyFillRatio.toFixed(1)}:1`,
    keyFillEv,
    contrastBand,
    wallContamination: {
      risk,
      score,
      dominantCastHex,
      dominantSurface,
      suggestedCloserDistanceM,
      summary,
    },
    surfaceFills: {
      ceiling: { color: mixHex('#FFFFFF', room.ceilingColor, 0.72), intensity: norm(spillCeiling) * room.ceilingAlbedo * ceilClutterMult * 1.1 },
      leftWall: { color: mixHex('#FFFFFF', room.wallColor, 0.82), intensity: norm(spillLeftWall) * room.wallAlbedo * wallClutterMult * 1.25 * negFillMultLeft },
      rightWall: { color: mixHex('#FFFFFF', room.wallColor, 0.82), intensity: norm(spillRightWall) * room.wallAlbedo * wallClutterMult * 1.25 * negFillMultRight },
      frontWall: { color: mixHex('#FFFFFF', room.wallColor, 0.68), intensity: norm(spillFrontWall) * room.wallAlbedo * wallClutterMult * 0.8 },
      backWall: { color: mixHex('#FFFFFF', room.wallColor, 0.75), intensity: norm(spillBackWall) * room.wallAlbedo * wallClutterMult * 0.9 },
      floor: { color: mixHex('#FFFFFF', room.floorColor, 0.7), intensity: norm(spillFloor) * room.floorAlbedo * 0.65 },
    },
  };
}
