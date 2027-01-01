import { GELS, MODIFIERS, STROBE_UNITS } from '../../data/gear';
import type { CameraConfig, LightSourceConfig } from '../../types/lighting';
import type { BounceSolution, ExposureReadout, ExposureStatus } from '../../types/physics';
import type { CustomLightSpec } from '../../types/user';
import { computeFeatherEffect } from './optics';

const STANDARD_FRACTIONS = [1, 1 / 2, 1 / 4, 1 / 8, 1 / 16, 1 / 32, 1 / 64, 1 / 128, 1 / 256];

export function formatPowerFraction(fraction: number, minFraction: number): string {
  if (fraction > 1.05) return `OVER (+${Math.log2(fraction).toFixed(1)} EV)`;
  if (fraction >= 0.92) return '1/1';
  if (fraction < minFraction * 0.85) return `< ${formatSingleDenom(minFraction)}`;

  // Express nearest 1/3 stop matching Godox dials
  const stopsDown = Math.log2(1 / Math.max(fraction, 1 / 512));
  const roundedThird = Math.round(stopsDown * 3) / 3;
  const fullStop = Math.floor(roundedThird);
  const rem = Math.round((roundedThird - fullStop) * 3);
  const denom = Math.pow(2, fullStop);
  if (rem === 0) return `1/${denom}`;
  return `1/${denom} −0.${rem === 1 ? '3' : '7'}`;
}

function formatSingleDenom(minFraction: number): string {
  const nearest = STANDARD_FRACTIONS.reduce((prev, cur) =>
    Math.abs(cur - minFraction) < Math.abs(prev - minFraction) ? cur : prev,
  );
  return `1/${Math.round(1 / nearest)}`;
}

/**
 * Computes required flash output fraction at the user's aperture & ISO using real
 * strobe guide numbers (Godox V1 Mid GN 32 @ 50mm / 55 Ws; iT32 GN 18 @ 28mm).
 */
export function computeExposure(
  light: LightSourceConfig,
  directDistanceM: number,
  bounce: BounceSolution | null,
  camera: CameraConfig,
  customLight?: CustomLightSpec,
): ExposureReadout {
  const baseUnit = STROBE_UNITS[light.unitId] ?? STROBE_UNITS.custom;
  const isCustomOverride = light.unitId === 'custom' && customLight != null;
  const unit = isCustomOverride
    ? {
        ...baseUnit,
        name: customLight.name.trim() || baseUnit.name,
        shortName: customLight.name.trim() || baseUnit.shortName,
        category: customLight.isLed ? ('led' as const) : ('custom' as const),
        wattSeconds: customLight.isLed ? 0 : Math.max(0, customLight.wattSeconds),
        guideNumber50m: Math.max(1, customLight.guideNumber50m),
        minPowerFraction: customLight.isLed ? 1 / 100 : 1 / 128,
        minPowerLabel: customLight.isLed ? '1%' : '1/128',
        zoomRangeMm: customLight.isLed ? ([28, 28] as [number, number]) : baseUnit.zoomRangeMm,
      }
    : baseUnit;
  const mod = MODIFIERS[light.modifier];
  const gel = GELS[light.gel];

  // Adjust GN slightly when bare head zooms (e.g. V1 Mid 24–105 mm).
  let zoomGainEv = 0;
  if (unit.zoomRangeMm[1] > unit.zoomRangeMm[0] && light.modifier === 'bare') {
    const clampedZoom = Math.min(unit.zoomRangeMm[1], Math.max(unit.zoomRangeMm[0], light.zoomMm));
    zoomGainEv = Math.log2(clampedZoom / 50) * 0.65;
  }

  // Feather loss applies primarily on direct sources aimed off-center.
  const feather = bounce ? { lossEv: 0 } : computeFeatherEffect(light.featherDeg);
  const totalLossEv =
    mod.lightLossEv +
    gel.lightLossEv +
    feather.lossEv +
    (bounce ? bounce.totalLossEv : 0) -
    zoomGainEv;

  // At full power, EV-scaled guide number at user ISO: GN_iso = GN_100 * sqrt(ISO / 100)
  const effectiveGn100 = unit.guideNumber50m / Math.pow(2, totalLossEv / 2);
  const effectiveGnIso = effectiveGn100 * Math.sqrt(Math.max(50, camera.iso) / 100);

  // Target exposure offset relative to the chosen camera f-stop
  const targetFNumber = camera.aperture * Math.pow(2, light.powerOffsetEv / 2);
  const effDist = bounce ? bounce.totalPathM : Math.max(0.25, directDistanceM);
  const requiredGn = targetFNumber * effDist;

  const requiredPowerFraction = Math.pow(requiredGn / Math.max(0.1, effectiveGnIso), 2);
  const headroomEv = Math.log2(1 / Math.max(1e-4, requiredPowerFraction));
  const powerLabel =
    unit.category === 'led'
      ? requiredPowerFraction > 1.05
        ? `OVER (+${Math.log2(requiredPowerFraction).toFixed(1)} EV)`
        : `${Math.max(1, Math.min(100, Math.round(requiredPowerFraction * 100)))}%`
      : formatPowerFraction(requiredPowerFraction, unit.minPowerFraction);

  let status: ExposureStatus = 'optimal';
  let tip = `${unit.shortName} runs comfortably around ${powerLabel} at f/${camera.aperture}, ISO ${camera.iso}.`;

  if (requiredPowerFraction > 1.05) {
    status = 'underpowered';
    const stopsShort = Math.abs(headroomEv);
    tip = `Short by ${stopsShort.toFixed(1)} EV on ${unit.shortName}. Raise ISO to ${Math.min(3200, Math.round(camera.iso * Math.pow(2, Math.ceil(stopsShort))))}, open aperture, or move source closer.`;
  } else if (requiredPowerFraction > 0.65) {
    status = 'near-limit';
    tip =
      unit.category === 'led'
        ? `Near max dimmer output (${powerLabel}). Raise ISO or move fixture closer for headroom.`
        : `Near full power (${powerLabel}). Longer ~${unit.recycleSec.toFixed(1)}s recycle; bump ISO +1 stop for faster bursts.`;
  } else if (requiredPowerFraction < unit.minPowerFraction * 0.85) {
    status = 'too-bright';
    tip = `Exceeds minimum ${unit.minPowerLabel} power. Move source back, stop down aperture, or lower ISO.`;
  }

  return {
    lightId: light.id,
    label: light.label,
    unitId: light.unitId,
    requiredPowerFraction,
    powerLabel,
    headroomEv,
    status,
    tip,
  };
}
