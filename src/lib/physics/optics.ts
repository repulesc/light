import type { Vec3 } from '../../types/lighting';
import type { SoftnessBand } from '../../types/physics';
import { clamp, vecDist } from './geometry';

const RAD2DEG = 180 / Math.PI;

/**
 * Exact angular diameter (subtense) in degrees of a light source of effective
 * diameter `diameterM` viewed from distance `distanceM`:
 *   alpha = 2 * atan(D / (2 * d))
 */
export function computeApparentAngleDeg(diameterM: number, distanceM: number): number {
  const safeD = Math.max(0.01, diameterM);
  const safeDist = Math.max(0.05, distanceM);
  return 2 * Math.atan(safeD / (2 * safeDist)) * RAD2DEG;
}

export function classifySoftness(angleDeg: number): { band: SoftnessBand; label: string } {
  if (angleDeg < 8) return { band: 'hard', label: 'Hard' };
  if (angleDeg < 18) return { band: 'crisp', label: 'Crisp' };
  if (angleDeg < 35) return { band: 'medium-soft', label: 'Medium-Soft' };
  if (angleDeg < 60) return { band: 'soft', label: 'Soft' };
  return { band: 'wrap', label: 'Ultra-Soft Wrap' };
}

/**
 * Computes true inverse-square falloff in stops (EV) between the subject's head
 * and the back wall directly behind them.
 * Higher positive EV = darker background wall relative to the face.
 */
export function computeBackgroundFalloffEv(
  effectiveSourcePos: Vec3,
  headPos: Vec3,
  backWallZ: number,
  spillFactor: number,
): number {
  const dSubject = Math.max(0.15, vecDist(effectiveSourcePos, headPos));
  // Reference point on the background wall directly behind subject at eye height.
  const bgPoint: Vec3 = { x: 0, y: headPos.y, z: backWallZ };
  const dBackground = Math.max(0.15, vecDist(effectiveSourcePos, bgPoint));
  const rawEv = 2 * Math.log2(dBackground / dSubject);
  // Tight grids/snoots drop even faster off-axis on the background; clamp modestly.
  const beamBonus = spillFactor < 0.3 ? (0.3 - spillFactor) * 4.5 : 0;
  return clamp(rawEv + beamBonus, -3.5, 7.5);
}

/**
 * Feathering rotates the beam axis off the subject so the subject sits in the
 * soft edge roll-off rather than the hot center.
 * Returns a gentle wrap/gradient factor (0..0.35) and light loss in EV.
 */
export function computeFeatherEffect(featherDeg: number): { wrapBonus: number; lossEv: number } {
  const absF = Math.min(60, Math.abs(featherDeg));
  const wrapBonus = (absF / 60) * 0.25;
  // Moving from center toward edge of a softbox/diffuser loses ~0.0 to 1.4 EV.
  const lossEv = (absF / 45) * 0.85;
  return { wrapBonus, lossEv };
}

/** Converts horizontal focal length (full-frame mm) to vertical FOV in degrees for 16:9 / 3:2. */
export function focalLengthToVerticalFovDeg(focalLengthMm: number, aspect = 1.5): number {
  const sensorW = 36;
  const sensorH = sensorW / Math.max(0.5, aspect);
  return 2 * Math.atan(sensorH / (2 * Math.max(12, focalLengthMm))) * RAD2DEG;
}
