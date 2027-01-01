import type { GelId, ModifierId, StrobeUnitCategory, StrobeUnitId } from '../types/lighting';
import type { UserKit } from '../types/user';

export interface StrobeUnitSpec {
  id: StrobeUnitId;
  category: StrobeUnitCategory;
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
  mountSystem: string;
  recycleSec: number;
  weightG: number;
  note: string;
}

export const STROBE_UNITS: Record<StrobeUnitId, StrobeUnitSpec> = {
  // ── Speedlights ──
  'godox-v1-mid': {
    id: 'godox-v1-mid',
    category: 'speedlight',
    name: 'Godox V1 Mid',
    shortName: 'V1 Mid',
    wattSeconds: 55,
    guideNumber50m: 32,
    minPowerFraction: 1 / 256,
    minPowerLabel: '1/256',
    zoomRangeMm: [24, 105],
    hasHss: true,
    hasMagneticAkR1Mount: true,
    mountSystem: 'AK-R1 Magnetic',
    recycleSec: 1.7,
    weightG: 413,
    note: '55 Ws round magnetic head (AK-R1 native), 24–105 mm zoom, 2.4 GHz Godox X master/receiver.',
  },
  'godox-v1': {
    id: 'godox-v1',
    category: 'speedlight',
    name: 'Godox V1 / V1 Pro',
    shortName: 'V1 / Pro',
    wattSeconds: 76,
    guideNumber50m: 38,
    minPowerFraction: 1 / 256,
    minPowerLabel: '1/256',
    zoomRangeMm: [28, 105],
    hasHss: true,
    hasMagneticAkR1Mount: true,
    mountSystem: 'AK-R1 Magnetic',
    recycleSec: 1.5,
    weightG: 530,
    note: 'Full-size 76 Ws round-head Li-ion speedlight with AK-R1 magnetic ecosystem and modeling lamp.',
  },
  'godox-it32': {
    id: 'godox-it32',
    category: 'speedlight',
    name: 'Godox iT32 (+ X5)',
    shortName: 'iT32',
    wattSeconds: 18,
    guideNumber50m: 18,
    minPowerFraction: 1 / 128,
    minPowerLabel: '1/128',
    zoomRangeMm: [28, 28],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Mini Shoe',
    recycleSec: 1.5,
    weightG: 170,
    note: 'Ultra-compact GN 18 m mini flash with detachable magnetic X5 trigger. Ideal off-camera rim/accent/shelf light.',
  },
  'speedlight-gn60': {
    id: 'speedlight-gn60',
    category: 'speedlight',
    name: 'Speedlight GN 60 (Canon / Nikon / Sony)',
    shortName: 'GN 60',
    wattSeconds: 75,
    guideNumber50m: 42,
    minPowerFraction: 1 / 128,
    minPowerLabel: '1/128',
    zoomRangeMm: [24, 200],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Speedlight',
    recycleSec: 2.0,
    weightG: 440,
    note: 'Classic flagship Fresnel speedlight (GN 60 @ 200 mm, ~GN 42 @ 50 mm, ISO 100).',
  },
  'profoto-a10': {
    id: 'profoto-a10',
    category: 'speedlight',
    name: 'Profoto A10',
    shortName: 'A10',
    wattSeconds: 76,
    guideNumber50m: 38,
    minPowerFraction: 1 / 1024,
    minPowerLabel: '1/1024',
    zoomRangeMm: [32, 105],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Profoto Clic',
    recycleSec: 1.0,
    weightG: 560,
    note: '76 Ws round studio-head flash with ultra-clean 10-stop range and Clic magnetic modifiers.',
  },

  // ── Portable Battery Strobes ──
  'godox-ad100pro': {
    id: 'godox-ad100pro',
    category: 'portable',
    name: 'Godox AD100Pro',
    shortName: 'AD100Pro',
    wattSeconds: 100,
    guideNumber50m: 44,
    minPowerFraction: 1 / 256,
    minPowerLabel: '1/256',
    zoomRangeMm: [28, 85],
    hasHss: true,
    hasMagneticAkR1Mount: true,
    mountSystem: 'AK-R1 Magnetic',
    recycleSec: 1.5,
    weightG: 524,
    note: 'Can-sized 100 Ws battery strobe taking native AK-R1 modifiers directly on the round head.',
  },
  'studio-200ws': {
    id: 'studio-200ws',
    category: 'portable',
    name: 'Godox AD200Pro II (200 Ws)',
    shortName: 'AD200Pro',
    wattSeconds: 200,
    guideNumber50m: 56,
    minPowerFraction: 1 / 512,
    minPowerLabel: '1/512',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Godox / S2 Bowens',
    recycleSec: 1.2,
    weightG: 1100,
    note: 'Workhorse 200 Ws pocket strobe with interchangeable bare-bulb & Fresnel heads (~2 stops above V1 Mid).',
  },
  'profoto-b10x': {
    id: 'profoto-b10x',
    category: 'portable',
    name: 'Profoto B10X (250 Ws)',
    shortName: 'B10X',
    wattSeconds: 250,
    guideNumber50m: 62,
    minPowerFraction: 1 / 1024,
    minPowerLabel: '1/1024',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Profoto',
    recycleSec: 1.3,
    weightG: 1500,
    note: 'Compact 250 Ws battery monolight with crisp color stability and built-in bi-color continuous LED.',
  },
  'godox-ad600pro': {
    id: 'godox-ad600pro',
    category: 'portable',
    name: 'Godox AD600Pro II (600 Ws)',
    shortName: 'AD600Pro',
    wattSeconds: 600,
    guideNumber50m: 92,
    minPowerFraction: 1 / 512,
    minPowerLabel: '1/512',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Bowens',
    recycleSec: 0.9,
    weightG: 3000,
    note: 'Heavy-duty 600 Ws battery strobe capable of overpowering midday sun or double-diffused octaboxes.',
  },

  // ── AC Studio Monolights ──
  'studio-400ws': {
    id: 'studio-400ws',
    category: 'monolight',
    name: 'Godox AD400Pro / Studio 400 Ws',
    shortName: '400 Ws',
    wattSeconds: 400,
    guideNumber50m: 80,
    minPowerFraction: 1 / 256,
    minPowerLabel: '1/256',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Bowens',
    recycleSec: 0.9,
    weightG: 2100,
    note: 'All-round studio 400 Ws monolight class with ample headroom for wall bounces and gridded softboxes.',
  },
  'profoto-d2-500': {
    id: 'profoto-d2-500',
    category: 'monolight',
    name: 'Profoto D2 500 AirTTL',
    shortName: 'D2 500',
    wattSeconds: 500,
    guideNumber50m: 86,
    minPowerFraction: 1 / 1024,
    minPowerLabel: '1/1024',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Profoto',
    recycleSec: 0.6,
    weightG: 3000,
    note: 'Ultra-fast AC studio monolight with action-freezing flash durations up to 1/63,000 s.',
  },
  'studio-1000ws': {
    id: 'studio-1000ws',
    category: 'monolight',
    name: 'Studio Monolight 1000 Ws',
    shortName: '1000 Ws',
    wattSeconds: 1000,
    guideNumber50m: 118,
    minPowerFraction: 1 / 256,
    minPowerLabel: '1/256',
    zoomRangeMm: [24, 70],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Bowens / Profoto',
    recycleSec: 1.1,
    weightG: 3600,
    note: 'High-output studio head for huge silk scrims, deep indirect bounces, or f/11–f/16 editorial work.',
  },

  // ── Continuous COB LEDs (rated approx. equiv. @ 1/125s, ISO 100) ──
  'led-cob-60w': {
    id: 'led-cob-60w',
    category: 'led',
    name: '60W COB LED (e.g. Amaran 60d)',
    shortName: '60W LED',
    wattSeconds: 0,
    guideNumber50m: 8,
    minPowerFraction: 1 / 100,
    minPowerLabel: '1%',
    zoomRangeMm: [28, 28],
    hasHss: false,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Bowens / Mini',
    recycleSec: 0,
    weightG: 675,
    note: 'Continuous daylight LED (~GN 8 eq. @ 1/125s, ISO 100). WYSIWYG preview; ~4 stops dimmer than V1 Mid.',
  },
  'led-cob-150w': {
    id: 'led-cob-150w',
    category: 'led',
    name: '150W COB LED (e.g. Aputure 120d/150c)',
    shortName: '150W LED',
    wattSeconds: 0,
    guideNumber50m: 12,
    minPowerFraction: 1 / 100,
    minPowerLabel: '1%',
    zoomRangeMm: [28, 28],
    hasHss: false,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Bowens',
    recycleSec: 0,
    weightG: 2200,
    note: 'Mid-output continuous LED (~GN 12 eq. @ 1/125s, ISO 100). Great for ISO 400–800 indoor softboxes.',
  },
  'led-cob-300w': {
    id: 'led-cob-300w',
    category: 'led',
    name: '300W COB LED (e.g. Aputure 300d II)',
    shortName: '300W LED',
    wattSeconds: 0,
    guideNumber50m: 17,
    minPowerFraction: 1 / 100,
    minPowerLabel: '1%',
    zoomRangeMm: [28, 28],
    hasHss: false,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Bowens',
    recycleSec: 0,
    weightG: 3000,
    note: 'Powerful continuous LED (~GN 17 eq. @ 1/125s, ISO 100). Matches a mini speedlight continuously.',
  },

  custom: {
    id: 'custom',
    category: 'custom',
    name: 'Custom Flash (GN 36)',
    shortName: 'Custom',
    wattSeconds: 60,
    guideNumber50m: 36,
    minPowerFraction: 1 / 128,
    minPowerLabel: '1/128',
    zoomRangeMm: [24, 105],
    hasHss: true,
    hasMagneticAkR1Mount: false,
    mountSystem: 'Universal',
    recycleSec: 1.5,
    weightG: 450,
    note: 'Generic speedlight baseline (GN 36 m at 50 mm, ISO 100).',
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
