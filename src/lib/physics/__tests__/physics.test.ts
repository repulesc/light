import { describe, expect, it } from 'vitest';
import { DEFAULT_USER_KIT } from '../../../data/gear';
import { ROOM_BY_ID } from '../../../data/rooms';
import type { LightSourceConfig, SceneConfig } from '../../../types/lighting';
import { evaluateScene } from '../index';
import { solveBounce } from '../bounce';
import { computeApparentAngleDeg, computeBackgroundFalloffEv } from '../optics';
import { sphericalToWorld, worldToSpherical } from '../geometry';

function baseLight(overrides: Partial<LightSourceConfig> = {}): LightSourceConfig {
  return {
    id: 'key',
    label: 'Strobe A (Key)',
    role: 'key',
    enabled: true,
    unitId: 'godox-v1-mid',
    mount: 'stand',
    modifier: 'round-diffuser-60',
    gel: 'none',
    bounceTarget: 'none',
    bounceAimOffsetM: 0,
    zoomMm: 50,
    azimuthDeg: -38,
    elevationDeg: 28,
    distanceM: 0.9,
    featherDeg: 0,
    powerOffsetEv: 0,
    ...overrides,
  };
}

function baseScene(overrides: Partial<SceneConfig> = {}): SceneConfig {
  return {
    lights: [baseLight()],
    reflector: {
      enabled: false,
      type: 'white',
      placement: 'opposite-key',
      distanceM: 0.9,
      diameterM: 0.8,
    },
    window: {
      enabled: false,
      wall: 'left',
      widthM: 1.4,
      heightM: 1.6,
      sillHeightM: 0.85,
      distanceM: 1.2,
      skyMode: 'overcast',
      powerOffsetEv: 0,
    },
    room: { ...ROOM_BY_ID['living-room'] },
    camera: {
      focalLengthMm: 40,
      aperture: 4,
      iso: 100,
      shutterSpeedDenom: 160,
    },
    headModel: 'asaro',
    glasses: false,
    ...overrides,
  };
}

describe('Optical Physics Engine', () => {
  it('round-trips spherical <-> world coordinates accurately', () => {
    const pos = sphericalToWorld(-45, 30, 1.5, 1.15);
    const sph = worldToSpherical(pos, 1.15);
    expect(sph.azimuthDeg).toBeCloseTo(-45, 3);
    expect(sph.elevationDeg).toBeCloseTo(30, 3);
    expect(sph.distanceM).toBeCloseTo(1.5, 3);
  });

  it('proves 60 cm diffuser at 0.7 m is softer than 120 cm octabox at 3.0 m', () => {
    const closeSmall = computeApparentAngleDeg(0.6, 0.7);
    const farLarge = computeApparentAngleDeg(1.2, 3.0);
    expect(closeSmall).toBeGreaterThan(farLarge);
    expect(closeSmall).toBeGreaterThan(45);
    expect(farLarge).toBeLessThan(25);
  });

  it('computes steeper background falloff when key moves closer (inverse-square law)', () => {
    const head = { x: 0, y: 1.15, z: 0 };
    const closeEv = computeBackgroundFalloffEv({ x: -0.4, y: 1.4, z: 0.6 }, head, -2.0, 0.72);
    const farEv = computeBackgroundFalloffEv({ x: -1.1, y: 1.8, z: 1.9 }, head, -2.0, 0.72);
    expect(closeEv).toBeGreaterThan(farEv + 1.0);
  });

  it('flags steep overhead ceiling bounce in 3.6 m room while side-wall bounce stays horizontal', () => {
    const highRoom = { ...ROOM_BY_ID['high-ceiling'] };
    const ceilLight = baseLight({
      mount: 'on-camera',
      modifier: 'bare',
      bounceTarget: 'ceiling',
      bounceAimOffsetM: -0.6,
      zoomMm: 24,
    });
    const sideLight = baseLight({
      mount: 'stand',
      modifier: 'bare',
      bounceTarget: 'left-wall',
      azimuthDeg: -45,
      elevationDeg: 10,
      distanceM: 1.2,
      zoomMm: 24,
    });

    const head = { x: 0, y: 1.15, z: 0 };
    const ceilRes = solveBounce(ceilLight, { x: 0, y: 1.3, z: 1.4 }, head, highRoom);
    const sideRes = solveBounce(sideLight, { x: -1.0, y: 1.25, z: 0.8 }, head, highRoom);

    expect(ceilRes).not.toBeNull();
    expect(sideRes).not.toBeNull();
    expect(ceilRes!.steepOverhead).toBe(true);
    expect(ceilRes!.arrivalElevationDeg).toBeGreaterThan(55);
    expect(sideRes!.steepOverhead).toBe(false);
    expect(Math.abs(sideRes!.arrivalElevationDeg)).toBeLessThan(30);
  });

  it('shrinks virtual bounce patch when zooming V1 Mid from 24 mm to 105 mm', () => {
    const room = { ...ROOM_BY_ID['living-room'] };
    const head = { x: 0, y: 1.15, z: 0 };
    const wide = solveBounce(baseLight({ bounceTarget: 'left-wall', zoomMm: 24, modifier: 'bare' }), { x: -0.9, y: 1.3, z: 0.7 }, head, room);
    const tight = solveBounce(baseLight({ bounceTarget: 'left-wall', zoomMm: 105, modifier: 'bare' }), { x: -0.9, y: 1.3, z: 0.7 }, head, room);

    expect(wide!.virtualPatchDiameterM).toBeGreaterThan(tight!.virtualPatchDiameterM * 1.5);
  });

  it('drops colored wall contamination sharply when moving key closer OR adding AK-R15 30° Grid', () => {
    const warmRoom = {
      ...ROOM_BY_ID['high-ceiling'],
      wallColor: '#C9895B',
      wallAlbedo: 0.55,
      wallClutter: 'clean-matte' as const,
      widthM: 3.4,
    };

    const farBare = evaluateScene(
      baseScene({
        room: warmRoom,
        lights: [baseLight({ modifier: 'ak-r11-dome', distanceM: 1.8 })],
      }),
      DEFAULT_USER_KIT,
    );
    const closeDiffuser = evaluateScene(
      baseScene({
        room: warmRoom,
        lights: [baseLight({ modifier: 'round-diffuser-60', distanceM: 0.7 })],
      }),
      DEFAULT_USER_KIT,
    );
    const grid = evaluateScene(
      baseScene({
        room: warmRoom,
        lights: [baseLight({ modifier: 'ak-r15-grid-30', distanceM: 1.8 })],
      }),
      DEFAULT_USER_KIT,
    );

    expect(closeDiffuser.radiosity.wallContamination.score).toBeLessThan(
      farBare.radiosity.wallContamination.score,
    );
    expect(grid.radiosity.wallContamination.score).toBeLessThan(
      farBare.radiosity.wallContamination.score,
    );
  });

  it('detects eyeglasses glare on axial eye-level light and clears it when raised & angled', () => {
    const glareScene = baseScene({
      glasses: true,
      lights: [baseLight({ azimuthDeg: 4, elevationDeg: -2, distanceM: 1.1, modifier: 'round-diffuser-60' })],
    });
    const cleanScene = baseScene({
      glasses: true,
      lights: [baseLight({ azimuthDeg: -50, elevationDeg: 38, distanceM: 1.0, modifier: 'round-diffuser-60' })],
    });

    const gEval = evaluateScene(glareScene, DEFAULT_USER_KIT);
    const cEval = evaluateScene(cleanScene, DEFAULT_USER_KIT);

    expect(gEval.glare.some((g) => g.severity === 'direct-glare')).toBe(true);
    expect(cEval.glare.every((g) => g.severity === 'clear')).toBe(true);
  });

  it('reports Godox V1 Mid optimal direct at f/4 ISO 100 and flags weak iT32 high-ceiling bounce', () => {
    const v1Direct = evaluateScene(
      baseScene({
        lights: [baseLight({ unitId: 'godox-v1-mid', distanceM: 0.9, modifier: 'round-diffuser-60' })],
      }),
      DEFAULT_USER_KIT,
    );
    expect(v1Direct.primaryKey!.exposure.status).toBe('optimal');

    const it32Bounce = evaluateScene(
      baseScene({
        room: { ...ROOM_BY_ID['high-ceiling'], ceilingAlbedo: 0.45, ceilingClutter: 'art-cluttered' },
        camera: { focalLengthMm: 40, aperture: 8, iso: 100, shutterSpeedDenom: 160 },
        lights: [
          baseLight({
            unitId: 'godox-it32',
            mount: 'on-camera',
            modifier: 'bare',
            bounceTarget: 'ceiling',
            distanceM: 1.5,
          }),
        ],
      }),
      DEFAULT_USER_KIT,
    );
    expect(it32Bounce.primaryKey!.exposure.status).toBe('underpowered');
  });

  it('evaluates negative fill board increasing Key:Fill ratio vs white reflector', () => {
    const whiteRefl = evaluateScene(
      baseScene({
        lights: [baseLight({ azimuthDeg: -45, elevationDeg: 25, distanceM: 1.0, modifier: 'ak-r11-dome' })],
        reflector: { enabled: true, type: 'white', placement: 'opposite-key', distanceM: 0.7, diameterM: 0.9 },
      }),
      DEFAULT_USER_KIT,
    );
    const blackNeg = evaluateScene(
      baseScene({
        lights: [baseLight({ azimuthDeg: -45, elevationDeg: 25, distanceM: 1.0, modifier: 'ak-r11-dome' })],
        reflector: { enabled: true, type: 'black-negative', placement: 'opposite-key', distanceM: 0.7, diameterM: 0.9 },
      }),
      DEFAULT_USER_KIT,
    );

    expect(blackNeg.radiosity.keyFillRatio).toBeGreaterThan(whiteRefl.radiosity.keyFillRatio);
  });

  it('excludes unowned reflectors & stand-diffusers from default Profile and verifies links + HU coverage', async () => {
    const { LIGHTING_SETUPS, SETUP_BY_ID } = await import('../../../data/setups');
    const { SETUPS_HU } = await import('../../../data/setupsHu');
    const { SUBJECT_TRAIT_GUIDES } = await import('../../../data/subjects');

    expect(DEFAULT_USER_KIT.hasReflectorBoard).toBe(false);
    expect(DEFAULT_USER_KIT.hasDiffuserMount).toBe(false);

    const defaultVisible = LIGHTING_SETUPS.filter(
      (s) => !s.requiresReflector && !s.requiresDiffuserMount,
    );
    expect(defaultVisible.length).toBe(33);
    for (const s of defaultVisible) {
      if (s.id !== 'studio-avedon-umbrella-neg') {
        expect(s.scene.reflector.enabled).toBe(false);
      }
      const standDiffuser = s.scene.lights.some(
        (l) =>
          l.enabled &&
          l.mount === 'stand' &&
          (l.modifier === 'round-diffuser-60' || l.modifier === 'round-diffuser-80'),
      );
      expect(standDiffuser).toBe(false);
    }

    const allowedCats = new Set(['window', 'bounce', 'single-strobe', 'two-source']);
    const catCounts: Record<string, number> = {};
    for (const s of LIGHTING_SETUPS) {
      expect(allowedCats.has(s.category)).toBe(true);
      catCounts[s.category] = (catCounts[s.category] ?? 0) + 1;
      expect(SETUPS_HU[s.id]).toBeDefined();
    }
    expect(catCounts).toEqual({
      window: 7,
      bounce: 4,
      'single-strobe': 15,
      'two-source': 9,
    });

    for (const g of SUBJECT_TRAIT_GUIDES) {
      for (const sid of g.linkedSetupIds) {
        expect(SETUP_BY_ID[sid]).toBeDefined();
      }
    }

    const clamshell = SETUP_BY_ID['two-clamshell'];
    expect(clamshell).toBeDefined();
    expect(clamshell.scene.lights.filter((l) => l.enabled).length).toBe(2);
    expect(clamshell.scene.lights.filter((l) => l.enabled && l.mount === 'stand').length).toBe(1);
  });

  it('supports universal strobe catalog, continuous LED % output, headPose, and expanded subject links', async () => {
    const { SETUP_BY_ID } = await import('../../../data/setups');
    const { SUBJECT_TRAIT_GUIDES } = await import('../../../data/subjects');
    const { LIGHT_BRANDS, MODIFIER_LIST, STROBE_UNIT_LIST } = await import('../../../data/gear');

    expect(STROBE_UNIT_LIST.length).toBeGreaterThanOrEqual(55);
    expect(LIGHT_BRANDS.length).toBe(9);
    expect(MODIFIER_LIST.length).toBeGreaterThanOrEqual(21);
    for (const b of LIGHT_BRANDS) {
      expect(STROBE_UNIT_LIST.some((u) => u.brand === b)).toBe(true);
    }

    const b10xEval = evaluateScene(
      baseScene({ lights: [baseLight({ unitId: 'profoto-b10x', distanceM: 1.5, modifier: 'octabox-90' })] }),
      DEFAULT_USER_KIT,
    );
    const ad600Eval = evaluateScene(
      baseScene({ lights: [baseLight({ unitId: 'godox-ad600pro', distanceM: 1.5, modifier: 'octabox-90' })] }),
      DEFAULT_USER_KIT,
    );
    expect(ad600Eval.primaryKey!.exposure.headroomEv).toBeGreaterThan(b10xEval.primaryKey!.exposure.headroomEv);

    const customWeakEval = evaluateScene(
      baseScene({ lights: [baseLight({ unitId: 'custom', distanceM: 1.2, modifier: 'bare' })] }),
      { ...DEFAULT_USER_KIT, customLight: { name: 'Mini Test', wattSeconds: 20, guideNumber50m: 20, isLed: false } },
    );
    const customStrongEval = evaluateScene(
      baseScene({ lights: [baseLight({ unitId: 'custom', distanceM: 1.2, modifier: 'bare' })] }),
      { ...DEFAULT_USER_KIT, customLight: { name: 'Big Test', wattSeconds: 600, guideNumber50m: 90, isLed: false } },
    );
    expect(customStrongEval.primaryKey!.exposure.headroomEv).toBeGreaterThan(
      customWeakEval.primaryKey!.exposure.headroomEv + 3,
    );

    const customLedEval = evaluateScene(
      baseScene({
        camera: { focalLengthMm: 50, aperture: 2.8, iso: 800, shutterSpeedDenom: 125 },
        lights: [baseLight({ unitId: 'custom', distanceM: 1.2, modifier: 'bare' })],
      }),
      { ...DEFAULT_USER_KIT, customLight: { name: 'My COB', wattSeconds: 0, guideNumber50m: 14, isLed: true } },
    );
    expect(customLedEval.primaryKey!.exposure.powerLabel).toMatch(/%$/);

    const ledEval = evaluateScene(
      baseScene({
        camera: { focalLengthMm: 50, aperture: 2.8, iso: 800, shutterSpeedDenom: 125 },
        lights: [baseLight({ unitId: 'led-cob-150w', distanceM: 1.2, modifier: 'bare' })],
      }),
      DEFAULT_USER_KIT,
    );
    expect(ledEval.primaryKey!.exposure.powerLabel).toMatch(/%$/);

    expect(SETUP_BY_ID['bounce-behind-shoulder'].scene.lights[0].bounceAimOffsetM).toBeLessThan(0);
    expect(SETUP_BY_ID['one-short-broad'].scene.headPose?.yawDeg).toBeLessThan(0);
    expect(SETUP_BY_ID['one-rembrandt'].scene.headPose?.yawDeg).toBeLessThan(0);
    for (const g of SUBJECT_TRAIT_GUIDES) {
      expect(g.linkedSetupIds.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('validates V6 master study provenance, mistake variants for all 35 setups, and SVG floorplan export', async () => {
    const { LIGHTING_SETUPS, SETUP_BY_ID } = await import('../../../data/setups');
    const { MASTER_STUDIES, getMistakeVariant } = await import('../../../data/setupVariants');
    const { MODIFIERS, STROBE_UNITS } = await import('../../../data/gear');
    const { buildLightingDiagramSvg } = await import('../../diagramExport');

    const masterKeys = Object.keys(MASTER_STUDIES);
    expect(masterKeys.length).toBe(16);
    for (const id of masterKeys) {
      expect(SETUP_BY_ID[id]).toBeDefined();
      const meta = MASTER_STUDIES[id];
      for (const variantScene of [meta.studioScene, meta.kitScene]) {
        if (!variantScene) continue;
        for (const l of variantScene.lights) {
          expect(STROBE_UNITS[l.unitId]).toBeDefined();
          expect(MODIFIERS[l.modifier]).toBeDefined();
        }
      }
    }

    for (const s of LIGHTING_SETUPS) {
      const m = getMistakeVariant(s);
      expect(m.en.explanation.length).toBeGreaterThan(5);
      expect(m.hu.explanation.length).toBeGreaterThan(5);
      const mutated = m.apply(s.scene);
      const ev = evaluateScene(mutated, DEFAULT_USER_KIT, s);
      expect(ev.radiosity.keyFillRatio).toBeGreaterThan(0);
    }

    const schoeller = SETUP_BY_ID['studio-schoeller-closeup'];
    const schoellerEval = evaluateScene(schoeller.scene, DEFAULT_USER_KIT, schoeller);
    const powerLabel = schoellerEval.primaryKey!.exposure.powerLabel;
    const roomDims = `${schoeller.scene.room.widthM.toFixed(1)} × ${schoeller.scene.room.lengthM.toFixed(1)}`;
    for (const theme of ['dark', 'light'] as const) {
      const svg = buildLightingDiagramSvg({
        scene: schoeller.scene,
        evaluation: schoellerEval,
        kit: DEFAULT_USER_KIT,
        locale: 'hu',
        title: 'Schoeller-közeli',
        subtitle: 'Martin Schoeller · Close Up',
        provenance: '2× Kino Flo 4-Bank',
        theme,
      });
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg.trim().endsWith('</svg>')).toBe(true);
      expect(svg).toContain('Schoeller-közeli');
      expect(svg).toContain(roomDims);
      expect(svg).toContain(`${schoeller.scene.camera.focalLengthMm}mm`);
      expect(svg).toContain('Kino Flo 4-Bank 4ft Fluorescent');
      expect(svg).toContain(powerLabel);
    }
  });

  it('round-trips InteractiveFloorplan coordinates and exports custom Session shoot cards cleanly', async () => {
    const { floorplanPointToPolar } = await import('../../../components/InteractiveFloorplan');
    const { sphericalToWorld } = await import('../geometry');
    const { buildLightingDiagramSvg } = await import('../../diagramExport');

    const eyeY = 1.15;
    const cases: Array<[number, number, number]> = [
      [-1.1, 1.2, 18],
      [1.35, 0.95, 32],
      [-0.85, -1.1, 40],
      [0.45, 1.85, 0],
    ];
    for (const [wx, wz, elDeg] of cases) {
      const { azimuthDeg, distanceM } = floorplanPointToPolar(wx, wz, elDeg);
      const back = sphericalToWorld(azimuthDeg, elDeg, distanceM, eyeY);
      expect(Math.hypot(back.x - wx, back.z - wz)).toBeLessThan(0.06);
    }

    const customScene = baseScene({
      headPose: { yawDeg: -72, pitchDeg: 0, rollDeg: 0 },
      lights: [baseLight({ azimuthDeg: -50, elevationDeg: 22, distanceM: 1.25 })],
    });
    const ev = evaluateScene(customScene, DEFAULT_USER_KIT);
    for (const theme of ['dark', 'light'] as const) {
      const svg = buildLightingDiagramSvg({
        scene: customScene,
        evaluation: ev,
        kit: DEFAULT_USER_KIT,
        locale: 'hu',
        title: 'Esti oldalprofil próba',
        subtitle: 'Próba 02',
        provenance: undefined,
        theme,
      });
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain('Esti oldalprofil próba');
      expect(svg).toContain('Próba 02');
      expect(svg).not.toContain('Avedon');
      expect(svg).not.toContain('Schoeller');
    }
  });
});
