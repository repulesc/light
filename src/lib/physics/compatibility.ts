import { AK_R1_MODIFIER_IDS, MODIFIERS } from '../../data/gear';
import type { LightingSetup, RoomConfig } from '../../types/lighting';
import type { CompatibilityResult, SceneEvaluation } from '../../types/physics';
import type { UserKit } from '../../types/user';

/**
 * Evaluates whether a given Atlas lighting setup works out-of-the-box with the
 * user's saved gear kit and active room preset, explicitly surfacing 1-stand workarounds
 * and room-specific optical hazards.
 */
export function evaluateSetupCompatibility(
  setup: LightingSetup,
  kit: UserKit,
  room: RoomConfig,
  evaluation: SceneEvaluation,
): CompatibilityResult {
  const reasons: string[] = [];
  const workarounds: string[] = [];
  let hasConflict = false;
  let hasAdapt = false;

  const activeLights = setup.scene.lights.filter((l) => l.enabled);
  const ownedStrobeCount = (kit.primaryStrobe ? 1 : 0) + (kit.secondaryStrobe ? 1 : 0);

  // Strobe count check
  if (activeLights.length > ownedStrobeCount) {
    hasConflict = true;
    reasons.push(`Needs ${activeLights.length} flashes; your kit has ${ownedStrobeCount}.`);
  }

  // Stand count check
  const standLights = activeLights.filter((l) => l.mount === 'stand');
  if (standLights.length > kit.standCount) {
    hasAdapt = true;
    reasons.push(`Uses ${standLights.length} light stands; your kit has ${kit.standCount}.`);
    if (setup.standWorkaroundNote) {
      workarounds.push(setup.standWorkaroundNote);
    }
  } else if (setup.requiredStandsMin > kit.standCount) {
    hasAdapt = true;
    reasons.push(`Ideal with ${setup.requiredStandsMin} stands; you have ${kit.standCount}.`);
    if (setup.standWorkaroundNote) workarounds.push(setup.standWorkaroundNote);
  }

  // Wireless trigger check for off-camera 2nd strobe
  if (activeLights.some((l) => l.mount !== 'on-camera') && !kit.hasX5WirelessTrigger && activeLights.length > 1) {
    hasAdapt = true;
    reasons.push('Multiple off-camera lights require radio triggering (X5 / Godox X).');
  }

  // Modifiers & AK-R1 check
  for (const l of activeLights) {
    const mod = MODIFIERS[l.modifier];
    if (mod.isAkR1 && !kit.hasAkR1Kit && !kit.ownedModifiers.includes(l.modifier)) {
      hasAdapt = true;
      reasons.push(`Uses ${mod.shortName} (AK-R1 kit not enabled in My Kit).`);
      workarounds.push('Swap to bare head or zoom to narrow/widen the beam.');
    } else if (!kit.ownedModifiers.includes(l.modifier) && l.modifier !== 'bare') {
      const isAkOwned = AK_R1_MODIFIER_IDS.includes(l.modifier) && kit.hasAkR1Kit;
      if (!isAkOwned) {
        hasAdapt = true;
        reasons.push(`Modifier "${mod.shortName}" not in My Kit.`);
        if (kit.ownedModifiers.includes('round-diffuser-60')) {
          workarounds.push('Adapt with your 60 cm round white diffuser moved slightly closer (~0.6–0.8 m).');
        }
      }
    }
    if (l.gel !== 'none' && !kit.hasColorGels) {
      hasAdapt = true;
      reasons.push('Uses color gel filters (disabled in My Kit).');
    }
  }

  // Reflector check
  if (setup.scene.reflector.enabled && !kit.hasReflectorBoard) {
    hasAdapt = true;
    reasons.push('Uses a reflector / negative-fill board.');
    workarounds.push('Use a nearby white wall for bounce fill or a dark coat/blanket for negative fill.');
  }

  // Diffuser stand/bracket check
  const usesStandDiffuser = activeLights.some(
    (l) =>
      (l.modifier === 'round-diffuser-60' || l.modifier === 'round-diffuser-80') &&
      l.mount === 'stand',
  );
  if ((usesStandDiffuser || setup.requiresDiffuserMount) && !kit.hasDiffuserMount) {
    hasAdapt = true;
    reasons.push('Uses a stand-mounted diffuser (no diffuser bracket enabled in Profile).');
    workarounds.push(
      'Have someone hold it, prop it inside a window frame, or bounce your flash off a side wall.',
    );
  }

  // Optical room warnings from physics evaluation
  for (const l of evaluation.lights) {
    if (!l.enabled) continue;
    if (l.bounce?.steepOverhead) {
      hasConflict = true;
      reasons.push(`In "${room.name}" (${room.heightM.toFixed(1)} m ceiling), bounce arrives at ${Math.round(l.bounce.arrivalElevationDeg)}° overhead.`);
      workarounds.push('Aim further behind camera or bounce off a side wall at eye height.');
    }
    if (l.exposure.status === 'underpowered') {
      hasAdapt = true;
      reasons.push(`${l.exposure.label} underpowered at ISO ${setup.scene.camera.iso}, f/${setup.scene.camera.aperture}.`);
      workarounds.push(l.exposure.tip);
    }
    if (!l.mountCheck.feasible && l.mountCheck.reason) {
      hasAdapt = true;
      reasons.push(l.mountCheck.reason);
    }
  }

  if (evaluation.radiosity.wallContamination.risk === 'strong') {
    hasAdapt = true;
    reasons.push(evaluation.radiosity.wallContamination.summary);
    if (evaluation.radiosity.wallContamination.suggestedCloserDistanceM) {
      workarounds.push(
        `Move key closer (~${evaluation.radiosity.wallContamination.suggestedCloserDistanceM} m) or snap on AK-R15 30° Grid.`,
      );
    }
  }

  if (hasConflict) {
    return {
      status: 'conflict',
      badge: 'Room Conflict',
      reasons: Array.from(new Set(reasons)),
      workarounds: Array.from(new Set(workarounds)),
    };
  }
  if (hasAdapt) {
    return {
      status: 'adapt',
      badge: 'Adapt',
      reasons: Array.from(new Set(reasons)),
      workarounds: Array.from(new Set(workarounds)),
    };
  }
  return {
    status: 'ready',
    badge: 'Ready',
    reasons: [`Fits your ${kit.standCount}-stand kit and "${room.name}" cleanly.`],
    workarounds: [],
  };
}
