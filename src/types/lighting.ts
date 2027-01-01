export type ModifierId =
  | 'bare'
  | 'ak-r11-dome'
  | 'ak-r12-bounce-card'
  | 'ak-r13-diffuser-plate'
  | 'ak-r14-barn-doors'
  | 'ak-r15-grid-30'
  | 'ak-r1-snoot'
  | 'round-diffuser-60'
  | 'round-diffuser-80'
  | 'umbrella-shoot-105'
  | 'umbrella-bounce-105'
  | 'octabox-90'
  | 'softbox-grid-80';

export type GelId =
  | 'none'
  | 'cto-full'
  | 'cto-half'
  | 'cto-quarter'
  | 'ctb-full'
  | 'ctb-half'
  | 'green-fluor'
  | 'amber'
  | 'teal'
  | 'magenta'
  | 'red';

export type MountType = 'stand' | 'shelf-table' | 'on-camera' | 'floor';

export type BounceTarget = 'none' | 'ceiling' | 'left-wall' | 'right-wall' | 'rear-wall';

export type StrobeUnitCategory = 'speedlight' | 'portable' | 'monolight' | 'led' | 'custom';

export type StrobeUnitId =
  | 'godox-v1-mid'
  | 'godox-v1'
  | 'godox-it32'
  | 'speedlight-gn60'
  | 'profoto-a10'
  | 'godox-ad100pro'
  | 'studio-200ws'
  | 'profoto-b10x'
  | 'studio-400ws'
  | 'godox-ad600pro'
  | 'profoto-d2-500'
  | 'studio-1000ws'
  | 'led-cob-60w'
  | 'led-cob-150w'
  | 'led-cob-300w'
  | 'custom';

export interface LightSourceConfig {
  id: string;
  label: string;
  role: 'key' | 'fill' | 'rim' | 'background' | 'accent';
  enabled: boolean;
  unitId: StrobeUnitId;
  mount: MountType;
  modifier: ModifierId;
  gel: GelId;
  bounceTarget: BounceTarget;
  /**
   * Shifts the bounce aim point relative to default geometry (meters).
   * - ceiling: +Z shifts bounce patch forward behind camera; -Z toward subject.
   * - left/right wall: +Z shifts patch forward toward camera wall; -Z toward back wall.
   * - rear-wall: +X shifts right; -X shifts left.
   */
  bounceAimOffsetM: number;
  /** Flash head zoom in mm (24–105 mm on V1 Mid). Controls beam spread & bounce patch size. */
  zoomMm: number;
  /** 0° = camera axis (+Z), +90° = camera-right (+X), -90° = camera-left (-X), ±180° = behind subject (-Z). */
  azimuthDeg: number;
  /** 0° = eye level, +45° = 45° above eye level, -25° = below eye level. */
  elevationDeg: number;
  /** Distance from subject's head center (m). Ignored for on-camera mount when using camera distance. */
  distanceM: number;
  /** Off-axis feather angle in degrees (0° = aimed directly at face; +30° = feathered in front of face). */
  featherDeg: number;
  /** Relative exposure offset in EV (0 = baseline key level; -1 = half as bright; -2 = quarter). */
  powerOffsetEv: number;
}

export type ReflectorType = 'white' | 'silver' | 'gold' | 'black-negative';
export type ReflectorPlacement = 'opposite-key' | 'clamshell-below' | 'camera-left' | 'camera-right';

export interface ReflectorConfig {
  enabled: boolean;
  type: ReflectorType;
  placement: ReflectorPlacement;
  distanceM: number;
  diameterM: number;
}

export type WindowWall = 'left' | 'right' | 'front' | 'back';
export type WindowSkyMode = 'overcast' | 'open-shade' | 'direct-sun';

export interface WindowConfig {
  enabled: boolean;
  wall: WindowWall;
  widthM: number;
  heightM: number;
  sillHeightM: number;
  distanceM: number;
  skyMode: WindowSkyMode;
  powerOffsetEv: number;
}

export type WallClutter = 'clean-matte' | 'art-cluttered' | 'dark-absorbing' | 'glossy';
export type EnvironmentMode = 'indoor' | 'outdoor' | 'night';
export type SubjectPosture = 'seated' | 'standing';

export interface RoomConfig {
  id: string;
  name: string;
  /** V2-ready mode field; V1 focuses on indoor rooms + windows. */
  mode: EnvironmentMode;
  widthM: number;
  lengthM: number;
  heightM: number;
  subjectToBackWallM: number;
  posture: SubjectPosture;
  wallColor: string;
  wallAlbedo: number;
  wallClutter: WallClutter;
  ceilingColor: string;
  ceilingAlbedo: number;
  ceilingClutter: WallClutter;
  floorColor: string;
  floorAlbedo: number;
  ambientEv: number;
  ambientKelvin: number;
}

export interface CameraConfig {
  focalLengthMm: number;
  aperture: number;
  iso: number;
  shutterSpeedDenom: number;
}

export interface HeadPoseConfig {
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
}

export interface SceneConfig {
  lights: LightSourceConfig[];
  reflector: ReflectorConfig;
  window: WindowConfig;
  room: RoomConfig;
  camera: CameraConfig;
  headModel: 'asaro' | 'sculpted';
  headPose?: HeadPoseConfig;
  glasses?: boolean;
}

export type SetupCategory = 'window' | 'bounce' | 'single-strobe' | 'two-source';
export type ForgivenessTier = 'forgiving' | 'moderate' | 'finicky';

export interface SetupMetrics {
  /** 1 = very flat, 10 = deep dramatic chiaroscuro */
  contrast: number;
  /** 1 = razor hard bare flash, 10 = ultra-soft wrap */
  softness: number;
  /** 1 = subject merges with wall, 10 = strong separation/falloff */
  bgSeparation: number;
  /** 1 = room walls dominate color/fill, 10 = minimal room bounce interference */
  spillImmunity: number;
  /** 1 = slow/fiddly to position, 10 = fast run-and-gun setup */
  setupSpeed: number;
  /** 1 = tiny error breaks it, 10 = very forgiving across faces/rooms */
  forgiveness: number;
}

export interface SetupBreakdown {
  whatItIs: string;
  targetResult: string;
  mistakesAndTells: string[];
  objectivePhysics: string;
  subjectiveCraft: string;
  whenBreakingWorks: string;
}

export interface LightingSetup {
  id: string;
  name: string;
  tagline: string;
  category: SetupCategory;
  lightCount: 0 | 1 | 2;
  forgiveness: ForgivenessTier;
  fastestWayToRuin: string;
  intentTags: string[];
  requiresWindow: boolean;
  requiresReflector?: boolean;
  requiresDiffuserMount?: boolean;
  requiredStandsMin: number;
  standWorkaroundNote: string;
  metrics: SetupMetrics;
  breakdown: SetupBreakdown;
  scene: SceneConfig;
  recommendedTraits: string[];
  avoidTraits: string[];
}

export interface SubjectTraitGuide {
  id: string;
  title: string;
  subtitle: string;
  opticalCause: string;
  recommendedAdjustments: string[];
  avoidActions: string[];
  linkedSetupIds: string[];
  quickTip: string;
  /** If true, suggests toggling eyeglasses in Studio 3D when previewing. */
  previewGlasses?: boolean;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  aliases?: string[];
  category: 'optics' | 'geometry' | 'exposure' | 'craft' | 'gear';
  short: string;
  detail: string;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}
