import type { RoomConfig, WallClutter } from '../types/lighting';

export const CLUTTER_LABELS: Record<WallClutter, { label: string; short: string; lossEv: number; fillMultiplier: number; note: string }> = {
  'clean-matte': {
    label: 'Clean Matte Surface',
    short: 'Clean matte',
    lossEv: 0,
    fillMultiplier: 1.0,
    note: 'Smooth painted drywall or foam board — predictable diffuse reflection.',
  },
  'art-cluttered': {
    label: 'Art / Shelves / Cluttered',
    short: 'Art & shelves',
    lossEv: 0.7,
    fillMultiplier: 0.68,
    note: 'Framed paintings, bookshelves, and furniture break up bounce patches, absorb light, and introduce uneven reflections.',
  },
  'dark-absorbing': {
    label: 'Dark / Heavy Fabric',
    short: 'Dark/absorbing',
    lossEv: 1.5,
    fillMultiplier: 0.35,
    note: 'Curtains, wood paneling, or dark paint soak up stray spill — great for contrast, terrible for bounce.',
  },
  glossy: {
    label: 'Glossy / Glass / Tile',
    short: 'Glossy',
    lossEv: 0.25,
    fillMultiplier: 0.9,
    note: 'Creates crisp specular hotspots and unpredictable glare streaks on bounce and background.',
  },
};

export const ROOM_PRESETS: RoomConfig[] = [
  {
    id: 'living-room',
    name: 'Typical Living Room',
    mode: 'indoor',
    widthM: 4.2,
    lengthM: 5.0,
    heightM: 2.7,
    subjectToBackWallM: 1.8,
    posture: 'seated',
    wallColor: '#E5DDD0',
    wallAlbedo: 0.62,
    wallClutter: 'art-cluttered',
    ceilingColor: '#F2F0EB',
    ceilingAlbedo: 0.78,
    ceilingClutter: 'clean-matte',
    floorColor: '#6B5642',
    floorAlbedo: 0.25,
    ambientEv: 5,
    ambientKelvin: 3200,
  },
  {
    id: 'high-ceiling',
    name: 'High-Ceiling Warm Room',
    mode: 'indoor',
    widthM: 4.5,
    lengthM: 5.5,
    heightM: 3.6,
    subjectToBackWallM: 2.0,
    posture: 'seated',
    wallColor: '#D6B99B',
    wallAlbedo: 0.48,
    wallClutter: 'art-cluttered',
    ceilingColor: '#EDE6DA',
    ceilingAlbedo: 0.68,
    ceilingClutter: 'clean-matte',
    floorColor: '#5B4534',
    floorAlbedo: 0.22,
    ambientEv: 4,
    ambientKelvin: 3000,
  },
  {
    id: 'small-bedroom',
    name: 'Small Tight Bedroom',
    mode: 'indoor',
    widthM: 3.0,
    lengthM: 3.8,
    heightM: 2.5,
    subjectToBackWallM: 1.2,
    posture: 'seated',
    wallColor: '#EAE8E4',
    wallAlbedo: 0.7,
    wallClutter: 'art-cluttered',
    ceilingColor: '#F4F4F2',
    ceilingAlbedo: 0.82,
    ceilingClutter: 'clean-matte',
    floorColor: '#7A6856',
    floorAlbedo: 0.3,
    ambientEv: 5,
    ambientKelvin: 3800,
  },
  {
    id: 'neutral-studio',
    name: 'Clean Neutral Studio',
    mode: 'indoor',
    widthM: 5.2,
    lengthM: 6.5,
    heightM: 3.5,
    subjectToBackWallM: 2.6,
    posture: 'standing',
    wallColor: '#3A3A3E',
    wallAlbedo: 0.16,
    wallClutter: 'clean-matte',
    ceilingColor: '#2B2B2E',
    ceilingAlbedo: 0.14,
    ceilingClutter: 'clean-matte',
    floorColor: '#262629',
    floorAlbedo: 0.12,
    ambientEv: 2,
    ambientKelvin: 5600,
  },
];

export const ROOM_BY_ID: Record<string, RoomConfig> = Object.fromEntries(
  ROOM_PRESETS.map((r) => [r.id, r]),
);

export function cloneRoom(room: RoomConfig): RoomConfig {
  return { ...room };
}

export function hexToAlbedo(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  // Relative luminance (sRGB linearized approx)
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return Math.max(0.05, Math.min(0.92, y * 0.88 + 0.04));
}
