import { MODIFIERS, ZOOM_BEAM_HALF_ANGLE_DEG } from '../../data/gear';
import { CLUTTER_LABELS } from '../../data/rooms';
import type { LightSourceConfig, RoomConfig, Vec3, WallClutter } from '../../types/lighting';
import type { BounceSolution } from '../../types/physics';
import { clamp, getRoomBounds, vecDist, worldToSpherical } from './geometry';

const DEG2RAD = Math.PI / 180;

function hexSaturation(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max < 1e-4 ? 0 : (max - min) / max;
}

/**
 * Exact bounce geometry solver for ceiling, left wall, right wall, or rear (camera-side) wall.
 * Computes the real illuminated virtual patch position, size (governed by flash zoom & distance),
 * arrival angle at the subject's eyes, and stop loss from round-trip distance + albedo + clutter.
 */
export function solveBounce(
  light: LightSourceConfig,
  flashPos: Vec3,
  headPos: Vec3,
  room: RoomConfig,
): BounceSolution | null {
  if (light.bounceTarget === 'none') return null;

  const b = getRoomBounds(room);
  const mod = MODIFIERS[light.modifier];
  const offset = light.bounceAimOffsetM;

  let hitPoint: Vec3;
  let surfaceNormal: Vec3;
  let albedo: number;
  let clutter: WallClutter;
  let colorHex: string;
  let surfaceLabel: string;
  let spanLimitM: number;

  switch (light.bounceTarget) {
    case 'ceiling': {
      // By default, aim slightly in front of the subject (+Z) unless user shifts offset.
      const defaultZ = clamp(flashPos.z * 0.48 + 0.32 + offset, b.backZ + 0.35, b.frontZ - 0.3);
      const defaultX = clamp(flashPos.x * 0.55, b.minX + 0.35, b.maxX - 0.35);
      hitPoint = { x: defaultX, y: b.maxY - 0.02, z: defaultZ };
      surfaceNormal = { x: 0, y: -1, z: 0 };
      albedo = room.ceilingAlbedo;
      clutter = room.ceilingClutter;
      colorHex = room.ceilingColor;
      surfaceLabel = 'ceiling';
      spanLimitM = Math.min(room.widthM, room.lengthM) * 0.72;
      break;
    }
    case 'left-wall': {
      const z = clamp(flashPos.z * 0.35 + 0.45 + offset, b.backZ + 0.4, b.frontZ - 0.35);
      const y = clamp(headPos.y + 0.25, 0.9, b.maxY - 0.35);
      hitPoint = { x: b.minX + 0.02, y, z };
      surfaceNormal = { x: 1, y: 0, z: 0 };
      albedo = room.wallAlbedo;
      clutter = room.wallClutter;
      colorHex = room.wallColor;
      surfaceLabel = 'left wall';
      spanLimitM = Math.min(room.heightM, room.lengthM) * 0.68;
      break;
    }
    case 'right-wall': {
      const z = clamp(flashPos.z * 0.35 + 0.45 + offset, b.backZ + 0.4, b.frontZ - 0.35);
      const y = clamp(headPos.y + 0.25, 0.9, b.maxY - 0.35);
      hitPoint = { x: b.maxX - 0.02, y, z };
      surfaceNormal = { x: -1, y: 0, z: 0 };
      albedo = room.wallAlbedo;
      clutter = room.wallClutter;
      colorHex = room.wallColor;
      surfaceLabel = 'right wall';
      spanLimitM = Math.min(room.heightM, room.lengthM) * 0.68;
      break;
    }
    case 'rear-wall': {
      const x = clamp(flashPos.x * 0.6 + offset, b.minX + 0.4, b.maxX - 0.4);
      const y = clamp(headPos.y + 0.35, 1.0, b.maxY - 0.3);
      hitPoint = { x, y, z: b.frontZ - 0.02 };
      surfaceNormal = { x: 0, y: 0, z: -1 };
      albedo = room.wallAlbedo;
      clutter = room.wallClutter;
      colorHex = room.wallColor;
      surfaceLabel = 'wall behind camera';
      spanLimitM = Math.min(room.widthM, room.heightM) * 0.72;
      break;
    }
  }

  const flashToPatchM = Math.max(0.25, vecDist(flashPos, hitPoint));
  const patchToSubjectM = Math.max(0.35, vecDist(hitPoint, headPos));
  const totalPathM = flashToPatchM + patchToSubjectM;

  // Flash zoom head controls how wide the virtual bounce patch grows.
  const beamHalfAngleDeg = mod.beamHalfAngleDeg ?? ZOOM_BEAM_HALF_ANGLE_DEG(light.zoomMm);
  const rawPatchDiameter = 2 * flashToPatchM * Math.tan(beamHalfAngleDeg * DEG2RAD);
  const virtualPatchDiameterM = clamp(rawPatchDiameter, 0.28, Math.min(spanLimitM, 3.0));

  const arrival = worldToSpherical(hitPoint, headPos.y);

  // Inverse-square penalty compared to pointing straight from the flash directly at the subject.
  const directRefM = Math.max(0.5, vecDist(flashPos, headPos));
  const inverseSquareLossEv = Math.max(0, 2 * Math.log2(totalPathM / directRefM));
  // Diffuse surface bounce reflection loss (Lambertian loss + albedo absorption)
  const albedoLossEv = Math.max(0.15, -Math.log2(clamp(albedo, 0.06, 0.96)) + 0.5);
  const clutterLossEv = CLUTTER_LABELS[clutter].lossEv;
  const totalLossEv = inverseSquareLossEv + albedoLossEv + clutterLossEv;

  const steepOverhead = arrival.elevationDeg > 55;
  const patchyClutter = clutter === 'art-cluttered' || clutter === 'dark-absorbing';
  const sat = hexSaturation(colorHex);
  const colorCastRisk: BounceSolution['colorCastRisk'] =
    sat > 0.24 ? 'strong' : sat > 0.12 ? 'mild' : 'negligible';

  const hasForwardCatchlightCard = light.modifier === 'ak-r12-bounce-card';

  const notes: string[] = [];
  if (steepOverhead) {
    notes.push(
      `Steep ${Math.round(arrival.elevationDeg)}° overhead bounce angle — risks raccoon eye sockets and long nose shadow. Shift aim forward behind camera or bounce off a side wall instead.`,
    );
  }
  if (patchyClutter) {
    notes.push(
      `The ${surfaceLabel} is ${CLUTTER_LABELS[clutter].short.toLowerCase()}, eating ~${clutterLossEv.toFixed(1)} EV and breaking up soft light uniformity.`,
    );
  }
  if (colorCastRisk !== 'negligible') {
    notes.push(
      `Bouncing off tinted ${surfaceLabel} (${colorHex.toUpperCase()}) pushes a ${colorCastRisk} color cast into skin tones.`,
    );
  }
  if (flashToPatchM < 0.6) {
    notes.push(
      `Flash is very close to the ${surfaceLabel} (${flashToPatchM.toFixed(2)} m), creating a smaller, punchier ${virtualPatchDiameterM.toFixed(2)} m patch — pull back or widen zoom to 24 mm for softer wrap.`,
    );
  } else if (flashToPatchM > 2.0) {
    notes.push(
      `Long throw to ${surfaceLabel} (${flashToPatchM.toFixed(2)} m) creates a wide ${virtualPatchDiameterM.toFixed(2)} m wash but costs heavy power and lowers contrast.`,
    );
  }
  if (hasForwardCatchlightCard) {
    notes.push('AK-R12 bounce card kicks a small direct catchlight fill into the eyes.');
  }

  return {
    target: light.bounceTarget,
    hitPoint,
    surfaceNormal,
    flashToPatchM,
    patchToSubjectM,
    totalPathM,
    virtualPatchDiameterM,
    beamHalfAngleDeg,
    arrivalAzimuthDeg: arrival.azimuthDeg,
    arrivalElevationDeg: arrival.elevationDeg,
    inverseSquareLossEv,
    albedoLossEv,
    clutterLossEv,
    totalLossEv,
    steepOverhead,
    patchyClutter,
    colorCastHex: colorCastRisk === 'negligible' ? null : colorHex,
    colorCastRisk,
    hasForwardCatchlightCard,
    notes,
  };
}
