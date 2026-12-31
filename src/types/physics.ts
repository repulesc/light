import type { BounceTarget, GelId, ModifierId, StrobeUnitId, Vec3 } from './lighting';

export type SoftnessBand = 'hard' | 'crisp' | 'medium-soft' | 'soft' | 'wrap';

export interface BounceSolution {
  target: BounceTarget;
  hitPoint: Vec3;
  surfaceNormal: Vec3;
  flashToPatchM: number;
  patchToSubjectM: number;
  totalPathM: number;
  virtualPatchDiameterM: number;
  beamHalfAngleDeg: number;
  arrivalAzimuthDeg: number;
  arrivalElevationDeg: number;
  inverseSquareLossEv: number;
  albedoLossEv: number;
  clutterLossEv: number;
  totalLossEv: number;
  steepOverhead: boolean;
  patchyClutter: boolean;
  colorCastHex: string | null;
  colorCastRisk: 'negligible' | 'mild' | 'strong';
  hasForwardCatchlightCard: boolean;
  notes: string[];
}

export type ExposureStatus = 'optimal' | 'near-limit' | 'underpowered' | 'too-bright';

export interface ExposureReadout {
  lightId: string;
  label: string;
  unitId: StrobeUnitId;
  requiredPowerFraction: number;
  powerLabel: string;
  headroomEv: number;
  status: ExposureStatus;
  tip: string;
}

export interface MountCheck {
  feasible: boolean;
  requiredHeightM: number;
  reason?: string;
}

export interface LightTelemetry {
  lightId: string;
  label: string;
  role: 'key' | 'fill' | 'rim' | 'background' | 'accent';
  enabled: boolean;
  sourcePos: Vec3;
  effectivePos: Vec3;
  effectiveDiameterM: number;
  effectiveDistanceM: number;
  distanceM: number;
  powerOffsetEv: number;
  effectiveAzimuthDeg: number;
  effectiveElevationDeg: number;
  apparentAngleDeg: number;
  softnessBand: SoftnessBand;
  softnessLabel: string;
  backgroundFalloffEv: number;
  featherWrapBonus: number;
  modifier: ModifierId;
  gel: GelId;
  colorHex: string;
  spillFactor: number;
  bounce: BounceSolution | null;
  mountCheck: MountCheck;
  exposure: ExposureReadout;
}

export interface RadiositySummary {
  indirectFillEv: number;
  keyCheekIlluminance: number;
  shadowCheekIlluminance: number;
  keySide: 'left' | 'right' | 'axial';
  keyFillRatio: number;
  keyFillRatioLabel: string;
  keyFillEv: number;
  contrastBand: 'flat' | 'moderate' | 'sculpted' | 'dramatic' | 'chiaroscuro';
  wallContamination: {
    risk: 'negligible' | 'mild' | 'strong';
    score: number;
    dominantCastHex: string;
    dominantSurface: 'walls' | 'ceiling' | 'floor' | 'none';
    suggestedCloserDistanceM: number | null;
    summary: string;
  };
  /** Indirect bounce tint & relative intensity for the 5 room fill proxies in Three.js. */
  surfaceFills: {
    ceiling: { color: string; intensity: number };
    leftWall: { color: string; intensity: number };
    rightWall: { color: string; intensity: number };
    frontWall: { color: string; intensity: number };
    backWall: { color: string; intensity: number };
    floor: { color: string; intensity: number };
  };
}

export interface GlareAlert {
  sourceId: string;
  sourceLabel: string;
  eye: 'left' | 'right' | 'both';
  angleMarginDeg: number;
  severity: 'clear' | 'risk' | 'direct-glare';
  fix: string;
}

export type CompatibilityStatus = 'ready' | 'adapt' | 'conflict';

export interface CompatibilityResult {
  status: CompatibilityStatus;
  badge: string;
  reasons: string[];
  workarounds: string[];
}

export interface SceneWarning {
  severity: 'info' | 'caution' | 'warn';
  code: string;
  title: string;
  detail: string;
  fix?: string;
}

export interface WindowTelemetry {
  enabled: boolean;
  centerPos: Vec3;
  effectiveDiameterM: number;
  effectiveDistanceM: number;
  apparentAngleDeg: number;
  softnessBand: SoftnessBand;
  softnessLabel: string;
  azimuthDeg: number;
  elevationDeg: number;
  colorHex: string;
  relativeIntensity: number;
}

export interface SceneEvaluation {
  eyeHeightM: number;
  headPos: Vec3;
  cameraPos: Vec3;
  backWallZ: number;
  lights: LightTelemetry[];
  primaryKey: LightTelemetry | null;
  window: WindowTelemetry | null;
  radiosity: RadiositySummary;
  backgroundFalloffEv: number;
  glare: GlareAlert[];
  warnings: SceneWarning[];
  cameraLensDofHint: string;
  compatibility: CompatibilityResult;
}
