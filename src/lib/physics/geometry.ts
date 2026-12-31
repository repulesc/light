import type { LightSourceConfig, RoomConfig, SubjectPosture, Vec3, WindowConfig } from '../../types/lighting';
import type { MountCheck } from '../../types/physics';
import type { UserKit } from '../../types/user';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function getEyeHeightM(posture: SubjectPosture): number {
  return posture === 'seated' ? 1.15 : 1.65;
}

export function getRoomBounds(room: RoomConfig) {
  const halfW = room.widthM / 2;
  const backZ = -room.subjectToBackWallM;
  const frontZ = room.lengthM - room.subjectToBackWallM;
  return {
    minX: -halfW,
    maxX: halfW,
    minY: 0,
    maxY: room.heightM,
    backZ,
    frontZ,
  };
}

export function vecAdd(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function vecSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function vecScale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function vecDot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function vecLen(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

export function vecNorm(a: Vec3): Vec3 {
  const l = vecLen(a);
  if (l < 1e-6) return { x: 0, y: 0, z: 1 };
  return { x: a.x / l, y: a.y / l, z: a.z / l };
}

export function vecDist(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Reflect incident vector pointing *from surface to eye* or *from light to surface*.
 * Given incoming direction `inc` heading INTO surface and unit normal `n`:
 * r = inc - 2 * dot(inc, n) * n
 */
export function vecReflect(inc: Vec3, n: Vec3): Vec3 {
  const d = vecDot(inc, n);
  return vecNorm({
    x: inc.x - 2 * d * n.x,
    y: inc.y - 2 * d * n.y,
    z: inc.z - 2 * d * n.z,
  });
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * Converts photographer spherical coordinates centered at head `(0, eyeY, 0)`:
 * - azimuthDeg: 0 = camera axis (+Z), +90 = camera-right (+X), -90 = camera-left (-X), ±180 = behind (-Z)
 * - elevationDeg: 0 = eye level, +90 = zenith (+Y), -90 = nadir (-Y)
 */
export function sphericalToWorld(
  azimuthDeg: number,
  elevationDeg: number,
  distanceM: number,
  eyeY: number,
): Vec3 {
  const az = azimuthDeg * DEG2RAD;
  const el = elevationDeg * DEG2RAD;
  const cosEl = Math.cos(el);
  return {
    x: Math.sin(az) * cosEl * distanceM,
    y: eyeY + Math.sin(el) * distanceM,
    z: Math.cos(az) * cosEl * distanceM,
  };
}

/** Inverse of sphericalToWorld relative to `(0, eyeY, 0)`. */
export function worldToSpherical(
  pos: Vec3,
  eyeY: number,
): { azimuthDeg: number; elevationDeg: number; distanceM: number } {
  const dx = pos.x;
  const dy = pos.y - eyeY;
  const dz = pos.z;
  const distanceM = Math.max(0.05, Math.hypot(dx, dy, dz));
  const horiz = Math.hypot(dx, dz);
  const azimuthDeg = Math.atan2(dx, dz) * RAD2DEG;
  const elevationDeg = Math.atan2(dy, Math.max(1e-5, horiz)) * RAD2DEG;
  return { azimuthDeg, elevationDeg, distanceM };
}

export function clampPositionToRoom(pos: Vec3, room: RoomConfig, marginM = 0.14): Vec3 {
  const b = getRoomBounds(room);
  return {
    x: clamp(pos.x, b.minX + marginM, b.maxX - marginM),
    y: clamp(pos.y, 0.25, b.maxY - 0.12),
    z: clamp(pos.z, b.backZ + marginM, b.frontZ - marginM),
  };
}

export function getCameraWorldPosition(room: RoomConfig, focalLengthMm: number): Vec3 {
  const eyeY = getEyeHeightM(room.posture);
  // Head-and-shoulders portrait distance scales naturally with focal length (40mm ≈ 1.45m, 70mm ≈ 2.25m, 24mm ≈ 1.0m)
  const idealDist = clamp(0.028 * focalLengthMm + 0.35, 0.9, 3.2);
  const bounds = getRoomBounds(room);
  const maxDist = Math.max(0.95, bounds.frontZ - 0.25);
  return {
    x: 0,
    y: eyeY - 0.03,
    z: clamp(idealDist, 0.9, maxDist),
  };
}

export function getLightWorldPosition(
  light: LightSourceConfig,
  room: RoomConfig,
  cameraPos: Vec3,
): Vec3 {
  const eyeY = getEyeHeightM(room.posture);
  if (light.mount === 'on-camera') {
    return clampPositionToRoom(
      {
        x: cameraPos.x + 0.03,
        y: cameraPos.y + 0.16,
        z: cameraPos.z - 0.02,
      },
      room,
      0.1,
    );
  }
  const raw = sphericalToWorld(light.azimuthDeg, light.elevationDeg, light.distanceM, eyeY);
  if (light.mount === 'shelf-table') {
    // Shelf/table props typically rest between 0.75 m and 1.35 m height
    raw.y = clamp(raw.y, 0.75, Math.min(1.5, room.heightM - 0.2));
  } else if (light.mount === 'floor') {
    raw.y = clamp(raw.y, 0.25, 0.55);
  }
  return clampPositionToRoom(raw, room, 0.14);
}

export function getWindowWorldPosition(win: WindowConfig, room: RoomConfig): Vec3 {
  const b = getRoomBounds(room);
  const centerY = clamp(win.sillHeightM + win.heightM / 2, 0.6, room.heightM - 0.25);
  switch (win.wall) {
    case 'left':
      return { x: b.minX + 0.03, y: centerY, z: clamp(win.distanceM * 0.35, -0.8, 1.4) };
    case 'right':
      return { x: b.maxX - 0.03, y: centerY, z: clamp(win.distanceM * 0.35, -0.8, 1.4) };
    case 'front':
      return { x: 0, y: centerY, z: b.frontZ - 0.03 };
    case 'back':
      return { x: 0, y: centerY, z: b.backZ + 0.03 };
  }
}

export function checkMountReach(
  light: LightSourceConfig,
  pos: Vec3,
  room: RoomConfig,
  kit: UserKit,
): MountCheck {
  if (light.mount === 'on-camera') {
    return { feasible: true, requiredHeightM: pos.y };
  }
  if (light.mount === 'floor') {
    return { feasible: true, requiredHeightM: pos.y };
  }
  if (light.mount === 'shelf-table') {
    const feasible = pos.y >= 0.7 && pos.y <= 1.65;
    return {
      feasible,
      requiredHeightM: pos.y,
      reason: feasible
        ? undefined
        : `Needs a ${pos.y.toFixed(1)} m shelf/table; typical furniture sits 0.75–1.5 m.`,
    };
  }
  // Light stand
  if (pos.y > room.heightM - 0.1) {
    return {
      feasible: false,
      requiredHeightM: pos.y,
      reason: `Light height (${pos.y.toFixed(2)} m) collides with ${room.heightM.toFixed(1)} m ceiling.`,
    };
  }
  if (pos.y > kit.standMaxHeightM) {
    return {
      feasible: false,
      requiredHeightM: pos.y,
      reason: `Requires ${pos.y.toFixed(2)} m stand height, above your ${kit.standMaxHeightM.toFixed(1)} m stand limit.`,
    };
  }
  return { feasible: true, requiredHeightM: pos.y };
}
