import type { GelId, ModifierId, StrobeUnitId } from '../types/lighting';
import type { UserKit } from '../types/user';

export interface StrobeUnitSpec {
  id: StrobeUnitId;
  name: string;
  shortName: string;
  wattSeconds: number;
  /** Effective guide number in meters at ISO 100, 50mm equiv bare beam. */
  guideNumber50m: number;
  minPowerFraction: number; // e.g. 1/256
  minPowerLabel: string;
  zoomRangeMm: [number, number];
  hasHss: boolean;
  hasMagneticAkR1Mount: boolean;
  recycleSec: number;
  weightG: number;
  note: string;
}

export const STROBE_UNITS: Record<StrobeUnitId, StrobeUnitSpec> = {
  'godox-v1-mid': {
    id: 'godox-v1-mid',
    name: 'Godox V1 Mid',
    shortName: 'V1 Mid',
    wattSeconds: 55,
    guideNumber50m: 32,
    minPowerFraction: 1 / 256,
    minPowerLabel: '1/256',
    zoomRangeMm: [24, 105],
    hasHss: true,
    hasMagneticAkR1Mount: true,
    recycleSec: 1.7,
    weightG: 413,
    note: '55 Ws round magnetic head (AK-R1 native), 24–105 mm zoom, 2.4 GHz Godox X master/receiver.',
  },
  'godox-it32': {
    id: 'godox-it32',
    name: 'Godox iT32 (+ X5)',
    shortName: 'iT32',
    wattSeconds: 18,
    guideNumber50m: 18,
    minPowerFraction: 1 / 128,
    minPowerLabel: '1/128',
    zoomRangeMm: [28, 28],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    recycleSec: 1.5,
    weightG: 170,
    note: 'Ultra-compact GN 18 m mini flash with detachable magnetic X5 trigger. Ideal off-camera rim/accent/shelf light.',
  },
  'studio-200ws': {
    id: 'studio-200ws',
    name: 'Studio Strobe 200 Ws',
    shortName: '200 Ws',
    wattSeconds: 200,
    guideNumber50m: 56,
    minPowerFraction: 1 / 64,
    minPowerLabel: '1/64',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    recycleSec: 1.2,
    weightG: 1100,
    note: 'Mid-power reference strobe (e.g. AD200 Pro class) for comparison when bouncing or shooting heavy modifiers.',
  },
  'studio-400ws': {
    id: 'studio-400ws',
    name: 'Studio Strobe 400 Ws',
    shortName: '400 Ws',
    wattSeconds: 400,
    guideNumber50m: 80,
    minPowerFraction: 1 / 128,
    minPowerLabel: '1/128',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    recycleSec: 0.9,
    weightG: 2100,
    note: 'Full studio reference strobe for headroom comparison.',
  },
  custom: {
    id: 'custom',
    name: 'Custom Flash (GN 36)',
    shortName: 'Custom',
    wattSeconds: 60,
    guideNumber50m: 36,
    minPowerFraction: 1 / 128,
    minPowerLabel: '1/128',
    zoomRangeMm: [24, 105],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    recycleSec: 1.5,
    weightG: 450,
    note: 'Generic speedlite baseline (GN 36 m at 50 mm, ISO 100).',
  },
};

export interface ModifierSpec {
  id: ModifierId;
  name: string;
  shortName: string;
  /** Effective emitting aperture diameter in meters. */
  diameterM: number;
  /** Light loss in stops (EV). Positive = consumes light. */
  lightLossEv: number;
  /** Fraction of emitted energy that spills onto side/rear room surfaces (0..1). */
  spillFactor: number;
  /** Optional beam half-angle override (deg) when not controlled purely by flash zoom. */
  beamHalfAngleDeg?: number;
  isAkR1?: boolean;
  /** Physical silhouette category for 3D rendering. */
  shape: 'bare' | 'dome' | 'card' | 'plate' | 'barn-doors' | 'grid' | 'snoot' | 'round-panel' | 'umbrella' | 'octabox' | 'softbox-grid';
  description: string;
}

export const MODIFIERS: Record<ModifierId, ModifierSpec> = {
  bare: {
    id: 'bare',
    name: 'Bare Flash Head',
    shortName: 'Bare',
    diameterM: 0.075,
    lightLossEv: 0,
    spillFactor: 0.85,
    shape: 'bare',
    description: 'Smallest direct source (~7.5 cm). Crisp hard shadows directly; best choice when zooming tightly into a bounce wall or shooting bare editorial flash.',
  },
  'ak-r11-dome': {
    id: 'ak-r11-dome',
    name: 'AK-R11 Dome Diffuser',
    shortName: 'AK-R11 Dome',
    diameterM: 0.11,
    lightLossEv: 0.7,
    spillFactor: 0.98,
    beamHalfAngleDeg: 72,
    isAkR1: true,
    shape: 'dome',
    description: 'Hemispherical frosted dome. Does NOT make direct flash soft outdoors (still only ~11 cm!) — it works by throwing 180° light onto nearby white walls/ceilings for fill.',
  },
  'ak-r12-bounce-card': {
    id: 'ak-r12-bounce-card',
    name: 'AK-R12 Bounce Card',
    shortName: 'AK-R12 Card',
    diameterM: 0.13,
    lightLossEv: 0.6,
    spillFactor: 0.82,
    isAkR1: true,
    shape: 'card',
    description: 'Magnetic kick card used while bouncing off a ceiling or wall. Sends a small fraction forward to lift eye-socket shadows and add catchlights.',
  },
  'ak-r13-diffuser-plate': {
    id: 'ak-r13-diffuser-plate',
    name: 'AK-R13 Wide Diffuser Plate',
    shortName: 'AK-R13 Plate',
    diameterM: 0.095,
    lightLossEv: 0.5,
    spillFactor: 0.92,
    beamHalfAngleDeg: 56,
    isAkR1: true,
    shape: 'plate',
    description: 'Widens the V1 Mid beam pattern for even coverage on close walls, wide lenses (24 mm), or large bounce patches.',
  },
  'ak-r14-barn-doors': {
    id: 'ak-r14-barn-doors',
    name: 'AK-R14 4-Way Barn Doors',
    shortName: 'AK-R14 Doors',
    diameterM: 0.085,
    lightLossEv: 0.25,
    spillFactor: 0.34,
    beamHalfAngleDeg: 26,
    isAkR1: true,
    shape: 'barn-doors',
    description: 'Four adjustable black flaps that flag light off nearby walls, background, or camera lens without heavy diffusion loss.',
  },
  'ak-r15-grid-30': {
    id: 'ak-r15-grid-30',
    name: 'AK-R15 30° Honeycomb Grid',
    shortName: 'AK-R15 Grid',
    diameterM: 0.075,
    lightLossEv: 1.0,
    spillFactor: 0.18,
    beamHalfAngleDeg: 15,
    isAkR1: true,
    shape: 'grid',
    description: 'Game-changer in colored/cluttered rooms: restricts beam to ~30° cone so dramatically less light hits walls and ceiling. Tight, theatrical falloff.',
  },
  'ak-r1-snoot': {
    id: 'ak-r1-snoot',
    name: 'AK-R1 Snoot',
    shortName: 'AK-R1 Snoot',
    diameterM: 0.045,
    lightLossEv: 1.2,
    spillFactor: 0.1,
    beamHalfAngleDeg: 10,
    isAkR1: true,
    shape: 'snoot',
    description: 'Flexible rubber beam tube for razor-tight accents on hair, shoulder, or background spotlight circles.',
  },
  'round-diffuser-60': {
    id: 'round-diffuser-60',
    name: '60 cm Round White Diffuser',
    shortName: '60cm Diffuser',
    diameterM: 0.6,
    lightLossEv: 1.2,
    spillFactor: 0.72,
    beamHalfAngleDeg: 52,
    shape: 'round-panel',
    description: 'Shoot-through translucent disc (5-in-1 diffuser core). At 0.6–0.8 m from the face it spans 40–53° — genuinely soft portrait light!',
  },
  'round-diffuser-80': {
    id: 'round-diffuser-80',
    name: '80 cm Round White Diffuser',
    shortName: '80cm Diffuser',
    diameterM: 0.8,
    lightLossEv: 1.3,
    spillFactor: 0.74,
    beamHalfAngleDeg: 55,
    shape: 'round-panel',
    description: 'Large collapsible translucent disc. Extremely flattering wrap when placed within arm’s reach (0.8–1.0 m).',
  },
  'umbrella-shoot-105': {
    id: 'umbrella-shoot-105',
    name: '105 cm Shoot-Through Umbrella',
    shortName: '105cm Umbrella',
    diameterM: 1.0,
    lightLossEv: 1.3,
    spillFactor: 0.9,
    beamHalfAngleDeg: 64,
    shape: 'umbrella',
    description: 'Fast, soft, forgiving key light — but spills light everywhere behind and around it, lighting up cluttered or colored walls.',
  },
  'umbrella-bounce-105': {
    id: 'umbrella-bounce-105',
    name: '105 cm Reflective Umbrella',
    shortName: '105cm Bounce',
    diameterM: 1.0,
    lightLossEv: 1.1,
    spillFactor: 0.68,
    beamHalfAngleDeg: 50,
    shape: 'umbrella',
    description: 'More directional than shoot-through because the black backing prevents rear spill into the room.',
  },
  'octabox-90': {
    id: 'octabox-90',
    name: '90 cm Octabox',
    shortName: '90cm Octa',
    diameterM: 0.9,
    lightLossEv: 1.6,
    spillFactor: 0.52,
    beamHalfAngleDeg: 42,
    shape: 'octabox',
    description: 'Classic round catchlight portrait softbox with double diffusion and contained side spill.',
  },
  'softbox-grid-80': {
    id: 'softbox-grid-80',
    name: '80 cm Softbox + Eggcrate Grid',
    shortName: '80cm Gridded',
    diameterM: 0.8,
    lightLossEv: 2.0,
    spillFactor: 0.22,
    beamHalfAngleDeg: 24,
    shape: 'softbox-grid',
    description: 'Soft facial transitions paired with tight directional control — ideal for isolating a subject in a small or bright room.',
  },
};

export interface GelSpec {
  id: GelId;
  name: string;
  shortName: string;
  hex: string;
  kelvinShift: number;
  lightLossEv: number;
  note: string;
}

export const GELS: Record<GelId, GelSpec> = {
  none: { id: 'none', name: 'No Gel (5600 K)', shortName: 'Clean', hex: '#FFFDF7', kelvinShift: 0, lightLossEv: 0, note: 'Neutral daylight flash (~5600 K).' },
  'cto-quarter': { id: 'cto-quarter', name: '1/4 CTO (Warm Kiss)', shortName: '1/4 CTO', hex: '#FFE7C2', kelvinShift: -1000, lightLossEv: 0.3, note: 'Subtle golden skin warmth.' },
  'cto-half': { id: 'cto-half', name: '1/2 CTO (Golden Hour)', shortName: '1/2 CTO', hex: '#FFD093', kelvinShift: -1800, lightLossEv: 0.5, note: 'Warm afternoon sunlight tone.' },
  'cto-full': { id: 'cto-full', name: 'Full CTO (Tungsten 3200 K)', shortName: 'Full CTO', hex: '#FFA854', kelvinShift: -2400, lightLossEv: 0.8, note: 'Matches incandescent room lamps or adds dramatic warm rim.' },
  'ctb-half': { id: 'ctb-half', name: '1/2 CTB (Cool Daylight)', shortName: '1/2 CTB', hex: '#C2DCFF', kelvinShift: 1800, lightLossEv: 0.6, note: 'Crisp cool accent or shadow-side fill.' },
  'ctb-full': { id: 'ctb-full', name: 'Full CTB (Deep Blue)', shortName: 'Full CTB', hex: '#7FAFFF', kelvinShift: 4000, lightLossEv: 1.0, note: 'Moonlight / cool editorial rim contrast.' },
  'green-fluor': { id: 'green-fluor', name: 'Plus Green (Fluorescent)', shortName: '+Green', hex: '#B8F2C4', kelvinShift: -400, lightLossEv: 0.6, note: 'Matches office fluorescent tubes before WB correction.' },
  amber: { id: 'amber', name: 'Creative Amber', shortName: 'Amber', hex: '#FF922E', kelvinShift: -2800, lightLossEv: 1.0, note: 'High-impact warm accent for teal/amber splits.' },
  teal: { id: 'teal', name: 'Creative Teal / Cyan', shortName: 'Teal', hex: '#38CFC8', kelvinShift: 5000, lightLossEv: 1.4, note: 'Modern cyan background wash or edge rim.' },
  magenta: { id: 'magenta', name: 'Creative Magenta', shortName: 'Magenta', hex: '#E85CB8', kelvinShift: 0, lightLossEv: 1.3, note: 'Bold editorial split color.' },
  red: { id: 'red', name: 'Creative Deep Red', shortName: 'Red', hex: '#F04848', kelvinShift: 0, lightLossEv: 1.8, note: 'High saturation drama; eats almost 2 stops of flash power.' },
};

export const AK_R1_MODIFIER_IDS: ModifierId[] = [
  'ak-r11-dome',
  'ak-r12-bounce-card',
  'ak-r13-diffuser-plate',
  'ak-r14-barn-doors',
  'ak-r15-grid-30',
  'ak-r1-snoot',
];

export const DEFAULT_USER_KIT: UserKit = {
  primaryStrobe: 'godox-v1-mid',
  secondaryStrobe: 'godox-it32',
  hasX5WirelessTrigger: true,
  hasAkR1Kit: true,
  hasColorGels: true,
  standCount: 1,
  standMaxHeightM: 2.2,
  ownedModifiers: [
    'bare',
    ...AK_R1_MODIFIER_IDS,
    'round-diffuser-60',
  ],
  hasDiffuserMount: false,
  hasReflectorBoard: false,
  lensesMm: [40, 24, 35, 50, 70],
  defaultAperture: 4,
  defaultIso: 100,
};

export const MODIFIER_LIST: ModifierSpec[] = Object.values(MODIFIERS);
export const GEL_LIST: GelSpec[] = Object.values(GELS);
export const STROBE_UNIT_LIST: StrobeUnitSpec[] = Object.values(STROBE_UNITS);

export const ZOOM_BEAM_HALF_ANGLE_DEG = (zoomMm: number): number => {
  // Approximate horizontal-equivalent full-frame half-angle for zoomable flash head (24–105 mm).
  const clamped = Math.min(105, Math.max(24, zoomMm));
  const halfAngleRad = Math.atan(36 / (2 * clamped));
  // Round Fresnel heads emit slightly narrower cone than rect sensor diagonal (~0.88x).
  return (halfAngleRad * 180) / Math.PI * 0.88;
};
