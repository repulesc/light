import type { Vec3 } from '../../types/lighting';
import type { GlareAlert, LightTelemetry, WindowTelemetry } from '../../types/physics';
import { vecDot, vecNorm, vecReflect, vecSub } from './geometry';

const RAD2DEG = 180 / Math.PI;
const SAFETY_MARGIN_DEG = 6;

interface LensSpec {
  eye: 'left' | 'right';
  center: Vec3;
  normal: Vec3;
}

function getLensSpecs(headPos: Vec3): LensSpec[] {
  // Eyeglass lenses sit ~2.6 cm in front of corneal center, with ±5° wrap and -4° pantoscopic tilt.
  const wrap = 5 * (Math.PI / 180);
  const tilt = -4 * (Math.PI / 180);
  return [
    {
      eye: 'left',
      center: { x: headPos.x - 0.032, y: headPos.y + 0.008, z: headPos.z + 0.115 },
      normal: vecNorm({ x: -Math.sin(wrap), y: Math.sin(tilt), z: Math.cos(wrap) * Math.cos(tilt) }),
    },
    {
      eye: 'right',
      center: { x: headPos.x + 0.032, y: headPos.y + 0.008, z: headPos.z + 0.115 },
      normal: vecNorm({ x: Math.sin(wrap), y: Math.sin(tilt), z: Math.cos(wrap) * Math.cos(tilt) }),
    },
  ];
}

function checkSourceAgainstLens(
  sourceId: string,
  sourceLabel: string,
  sourcePos: Vec3,
  apparentAngleDeg: number,
  lenses: LensSpec[],
  cameraPos: Vec3,
): GlareAlert {
  const halfAngle = apparentAngleDeg / 2;
  let worstMargin = 999;
  let hitEyes: Array<'left' | 'right'> = [];

  for (const lens of lenses) {
    // Incoming ray from camera to lens
    const inc = vecNorm(vecSub(lens.center, cameraPos));
    const reflDir = vecReflect(inc, lens.normal);
    const toSource = vecNorm(vecSub(sourcePos, lens.center));
    const dot = Math.min(1, Math.max(-1, vecDot(reflDir, toSource)));
    const angleDeg = Math.acos(dot) * RAD2DEG;
    const margin = angleDeg - halfAngle;
    if (margin < worstMargin) worstMargin = margin;
    if (margin <= SAFETY_MARGIN_DEG) hitEyes.push(lens.eye);
  }

  const eye: GlareAlert['eye'] =
    hitEyes.length === 2 ? 'both' : hitEyes[0] ?? 'both';

  let severity: GlareAlert['severity'] = 'clear';
  let fix = 'Outside the Family of Angles for both lenses.';
  if (worstMargin <= 0) {
    severity = 'direct-glare';
    fix = 'Direct glare in glasses! Raise light +15–20°, swing wider off-axis, or slightly lower chin / lift camera.';
  } else if (worstMargin <= SAFETY_MARGIN_DEG) {
    severity = 'risk';
    fix = `Grazes the lens reflection edge (${Math.round(worstMargin)}° margin). Move light higher or ~10° wider.`;
  }

  return {
    sourceId,
    sourceLabel,
    eye,
    angleMarginDeg: Math.round(worstMargin),
    severity,
    fix,
  };
}

/**
 * Family of Angles evaluator for eyeglass lens glare (θ_i = θ_r).
 */
export function evaluateGlassesGlare(
  lights: LightTelemetry[],
  windowTelemetry: WindowTelemetry | null,
  headPos: Vec3,
  cameraPos: Vec3,
): GlareAlert[] {
  const lenses = getLensSpecs(headPos);
  const alerts: GlareAlert[] = [];

  for (const l of lights) {
    if (!l.enabled || l.role === 'background' || l.role === 'rim') continue;
    // Skip sources strictly behind subject
    if (l.effectivePos.z < headPos.z - 0.1) continue;
    alerts.push(
      checkSourceAgainstLens(
        l.lightId,
        l.label,
        l.effectivePos,
        l.apparentAngleDeg,
        lenses,
        cameraPos,
      ),
    );
  }

  if (windowTelemetry?.enabled && windowTelemetry.centerPos.z >= headPos.z - 0.25) {
    alerts.push(
      checkSourceAgainstLens(
        'window',
        'Window',
        windowTelemetry.centerPos,
        windowTelemetry.apparentAngleDeg,
        lenses,
        cameraPos,
      ),
    );
  }

  return alerts;
}
