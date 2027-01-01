import type { SandboxModifier } from './studioProps';

export type SandboxMode = 'pbr' | 'hybrid' | 'pathtrace';
export type SandboxView = 'camera' | 'room';
export type SandboxSourceMode = 'direct' | 'left-wall' | 'ceiling' | 'window';
export type SandboxLightBRole = 'background' | 'rim' | 'fill';
export type SandboxWallPresetId = 'white' | 'beige' | 'terracotta' | 'charcoal';

export interface SandboxState {
  presetId: string;
  sourceMode: SandboxSourceMode;
  modifier: SandboxModifier;
  azimuthDeg: number;
  elevationDeg: number;
  distanceM: number;
  powerEv: number;
  kelvin: number;
  lightBEnabled: boolean;
  lightBRole: SandboxLightBRole;
  lightBPowerEv: number;
  wallPreset: SandboxWallPresetId;
  focalLengthMm: 35 | 50 | 70 | 85;
  aperture: 2 | 2.8 | 4 | 5.6 | 8;
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  liveMotion: boolean;
}

export interface SandboxWallPreset {
  id: SandboxWallPresetId;
  hex: string;
  ceilHex: string;
  label: { en: string; hu: string };
}

export const WALL_PRESETS: SandboxWallPreset[] = [
  { id: 'white', hex: '#e6e4df', ceilHex: '#eeece8', label: { en: 'White Studio', hu: 'Fehér stúdió' } },
  { id: 'beige', hex: '#cfc2b0', ceilHex: '#e6dfd5', label: { en: 'Beige Room', hu: 'Bézs lakás' } },
  { id: 'terracotta', hex: '#a65c42', ceilHex: '#d8c3b4', label: { en: 'Terracotta Wall', hu: 'Terrakotta fal' } },
  { id: 'charcoal', hex: '#383a40', ceilHex: '#2e3035', label: { en: 'Charcoal Studio', hu: 'Antracit sötét' } },
];

export interface SandboxPreset {
  id: string;
  index: string;
  name: { en: string; hu: string };
  tagline: { en: string; hu: string };
  state: Omit<SandboxState, 'presetId' | 'liveMotion'>;
}

export const SANDBOX_PRESETS: SandboxPreset[] = [
  {
    id: 'window-45',
    index: '01',
    name: { en: '45° Window (Vermeer)', hu: '45° Ablakfény (Vermeer)' },
    tagline: {
      en: 'Recessed left window with mullions casting soft directional daylight.',
      hu: 'Mélyített bal oldali osztott ablak lágy, festői nappali fénnyel.',
    },
    state: {
      sourceMode: 'window',
      modifier: 'diffuser-60',
      azimuthDeg: -75,
      elevationDeg: 18,
      distanceM: 1.8,
      powerEv: 0.35,
      kelvin: 6200,
      lightBEnabled: false,
      lightBRole: 'fill',
      lightBPowerEv: -1.8,
      wallPreset: 'beige',
      focalLengthMm: 50,
      aperture: 4,
      yawDeg: 14,
      pitchDeg: -2,
      rollDeg: 0,
    },
  },
  {
    id: 'bounce-sidewall',
    index: '02',
    name: { en: 'Side-Wall Bounce (V1 Mid)', hu: 'Oldalfal-visszaverés (V1 Mid)' },
    tagline: {
      en: 'Real multi-bounce GPU light off the left wall — zero fake disc.',
      hu: 'Valódi többszörös fényvisszaverés a bal falról — kör-matrica nélkül.',
    },
    state: {
      sourceMode: 'left-wall',
      modifier: 'bare',
      azimuthDeg: -52,
      elevationDeg: 10,
      distanceM: 1.15,
      powerEv: 0.25,
      kelvin: 5600,
      lightBEnabled: false,
      lightBRole: 'background',
      lightBPowerEv: -1.2,
      wallPreset: 'white',
      focalLengthMm: 50,
      aperture: 4,
      yawDeg: 0,
      pitchDeg: 0,
      rollDeg: 0,
    },
  },
  {
    id: 'bounce-ceiling',
    index: '03',
    name: { en: 'Ceiling Bounce Compare', hu: 'Plafon-visszaverés (Összehasonlítás)' },
    tagline: {
      en: 'Notice deep eye-socket shadows vs. side-wall bounce.',
      hu: 'Jól látszanak a mély szemgödör-árnyékok az oldalfalhoz képest.',
    },
    state: {
      sourceMode: 'ceiling',
      modifier: 'bare',
      azimuthDeg: 0,
      elevationDeg: 58,
      distanceM: 1.35,
      powerEv: 0.55,
      kelvin: 5600,
      lightBEnabled: false,
      lightBRole: 'fill',
      lightBPowerEv: -2.0,
      wallPreset: 'white',
      focalLengthMm: 50,
      aperture: 4,
      yawDeg: 0,
      pitchDeg: 0,
      rollDeg: 0,
    },
  },
  {
    id: 'rembrandt-60',
    index: '04',
    name: { en: 'Rembrandt (60 cm Diffuser)', hu: 'Rembrandt (60 cm diffúzor)' },
    tagline: {
      en: 'Soft 60 cm circular diffuser with classic 3/4 head pose.',
      hu: 'Lágy 60 cm-es kördiffúzor klasszikus 3/4-es fejpózzal.',
    },
    state: {
      sourceMode: 'direct',
      modifier: 'diffuser-60',
      azimuthDeg: -42,
      elevationDeg: 28,
      distanceM: 0.95,
      powerEv: 0.15,
      kelvin: 5600,
      lightBEnabled: false,
      lightBRole: 'fill',
      lightBPowerEv: -2.2,
      wallPreset: 'charcoal',
      focalLengthMm: 70,
      aperture: 2.8,
      yawDeg: -24,
      pitchDeg: -3,
      rollDeg: 2,
    },
  },
  {
    id: 'loop-akr11',
    index: '05',
    name: { en: 'Loop Key (AK-R11 Dome)', hu: 'Hurokfény / Loop (AK-R11 Dóm)' },
    tagline: {
      en: 'Crisp sculpted key highlighting real skin pores and nose shadow.',
      hu: 'Határozott plasztikus fény a valódi bőrtextúrára és orrárnyékra.',
    },
    state: {
      sourceMode: 'direct',
      modifier: 'ak-r11-dome',
      azimuthDeg: -32,
      elevationDeg: 26,
      distanceM: 0.92,
      powerEv: 0.0,
      kelvin: 5500,
      lightBEnabled: false,
      lightBRole: 'fill',
      lightBPowerEv: -2.2,
      wallPreset: 'beige',
      focalLengthMm: 70,
      aperture: 4,
      yawDeg: 0,
      pitchDeg: 0,
      rollDeg: 0,
    },
  },
  {
    id: 'two-light-editorial',
    index: '06',
    name: { en: '2-Light: Key + Back Wall Lift', hu: 'Két fény: Kulcs + Háttér (V1 + iT32)' },
    tagline: {
      en: '90 cm octabox key with gentle warm wall separation behind.',
      hu: '90 cm-es octabox főfény + finom meleg háttér-elválasztás.',
    },
    state: {
      sourceMode: 'direct',
      modifier: 'octabox-90',
      azimuthDeg: -36,
      elevationDeg: 22,
      distanceM: 1.15,
      powerEv: 0.1,
      kelvin: 5600,
      lightBEnabled: true,
      lightBRole: 'background',
      lightBPowerEv: -0.4,
      wallPreset: 'charcoal',
      focalLengthMm: 85,
      aperture: 2,
      yawDeg: 18,
      pitchDeg: -2,
      rollDeg: 0,
    },
  },
];

export const DEFAULT_SANDBOX_STATE: SandboxState = {
  presetId: 'rembrandt-60',
  ...SANDBOX_PRESETS[3].state,
  liveMotion: false,
};

export function kelvinToHex(kelvin: number): string {
  const temp = Math.max(2500, Math.min(8500, kelvin)) / 100;
  let r: number;
  let g: number;
  let b: number;
  if (temp <= 66) {
    r = 255;
    g = Math.max(0, Math.min(255, 99.4708025861 * Math.log(temp) - 161.1195681661));
    b = temp <= 19 ? 0 : Math.max(0, Math.min(255, 138.5177312231 * Math.log(temp - 10) - 305.0447927307));
  } else {
    r = Math.max(0, Math.min(255, 329.698727446 * Math.pow(temp - 60, -0.1332047592)));
    g = Math.max(0, Math.min(255, 288.1221695283 * Math.pow(temp - 60, -0.0755148492)));
    b = 255;
  }
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
