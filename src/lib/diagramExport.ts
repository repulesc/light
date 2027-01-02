import { GELS, MODIFIERS, STROBE_UNITS } from '../data/gear';
import { getRoomDisplayName } from '../data/localize';
import { TRANSLATIONS } from '../data/i18n';
import { getReflectorPosition } from './physics/radiosity';
import type { SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';
import type { Locale, UserKit } from '../types/user';

export type DiagramTheme = 'dark' | 'light';

export interface DiagramExportInput {
  scene: SceneConfig;
  evaluation: SceneEvaluation;
  kit: UserKit;
  locale: Locale;
  title: string;
  subtitle?: string;
  provenance?: string;
  theme: DiagramTheme;
}

function esc(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(raw: string, max: number): string {
  return raw.length > max ? `${raw.slice(0, max - 1)}…` : raw;
}

/**
 * Generates a crisp 900×1240 Swiss-editorial SVG lighting floorplan & shoot cheat-sheet.
 * Projects exact physical world (x, z) meter coordinates onto a scaled top-down room plan.
 */
export function buildLightingDiagramSvg(input: DiagramExportInput): string {
  const { scene, evaluation, kit, locale, title, subtitle, provenance, theme } = input;
  const t = TRANSLATIONS[locale];
  const isDark = theme === 'dark';

  const palette = isDark
    ? {
        bg: '#060608',
        panel: '#0D0D11',
        border: '#242429',
        roomBg: '#09090C',
        wall: '#6E6E78',
        grid: '#1D1D22',
        text: '#F5F5F7',
        muted: '#A1A1A6',
        dim: '#6E6E73',
        accentA: '#5CC994',
        accentB: '#E09F5A',
        win: '#E8F0FF',
        cam: '#C7C7CC',
      }
    : {
        bg: '#FFFFFF',
        panel: '#F6F6F4',
        border: '#D6D6D0',
        roomBg: '#FFFFFF',
        wall: '#1D1D20',
        grid: '#E6E6E0',
        text: '#111114',
        muted: '#4A4A52',
        dim: '#75757E',
        accentA: '#137A50',
        accentB: '#A65E14',
        win: '#2A63C9',
        cam: '#202026',
      };

  const W = 900;
  const H = 1240;

  // Room coordinate bounds
  const room = scene.room;
  const roomW = Math.max(1.8, room.widthM);
  const roomL = Math.max(2.2, room.lengthM);
  const backZ = -room.subjectToBackWallM;
  const frontZ = roomL - room.subjectToBackWallM;

  // Floorplan viewport box (y: 128..640)
  const boxX = 76;
  const boxY = 148;
  const boxW = W - 152;
  const boxH = 474;

  const scale = Math.min((boxW - 76) / roomW, (boxH - 76) / roomL);
  const drawW = roomW * scale;
  const drawH = roomL * scale;
  const rx0 = boxX + (boxW - drawW) / 2;
  const ry0 = boxY + (boxH - drawH) / 2;

  const toPx = (wx: number, wz: number): [number, number] => [
    rx0 + (wx + roomW / 2) * scale,
    ry0 + (wz - backZ) * scale,
  ];

  const [sx, sy] = toPx(0, 0);
  const [cx, cy] = toPx(evaluation.cameraPos.x, evaluation.cameraPos.z);

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Helvetica Neue', Arial, sans-serif">`,
  );
  parts.push(`<rect width="${W}" height="${H}" fill="${palette.bg}" />`);

  // Header
  const roomName = getRoomDisplayName(room, locale);
  parts.push(
    `<text x="44" y="54" fill="${palette.dim}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="3.2">LIGHT</text>`,
  );
  parts.push(
    `<text x="${W - 44}" y="54" text-anchor="end" fill="${palette.muted}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="12">${esc(roomName)} · ${roomW.toFixed(1)} × ${roomL.toFixed(1)} × ${room.heightM.toFixed(1)} m</text>`,
  );
  parts.push(
    `<circle cx="${W - 44}" cy="76" r="6" fill="${esc(room.ceilingColor)}" stroke="${palette.border}" stroke-width="1.2" />`,
  );
  parts.push(
    `<circle cx="${W - 62}" cy="76" r="6" fill="${esc(room.wallColor)}" stroke="${palette.border}" stroke-width="1.2" />`,
  );
  parts.push(
    `<text x="${W - 76}" y="80" text-anchor="end" fill="${palette.dim}" font-size="11">${locale === 'hu' ? 'fal / plafon' : 'wall / ceiling'}</text>`,
  );
  parts.push(
    `<text x="44" y="90" fill="${palette.text}" font-size="25" font-weight="650" letter-spacing="-0.5">${esc(truncate(title, 54))}</text>`,
  );
  if (subtitle) {
    parts.push(
      `<text x="44" y="114" fill="${palette.muted}" font-size="13.5">${esc(truncate(subtitle, 82))}</text>`,
    );
  }
  parts.push(`<line x1="44" y1="130" x2="${W - 44}" y2="130" stroke="${palette.border}" stroke-width="1" />`);

  // Floorplan frame & room perimeter
  parts.push(
    `<rect x="${rx0.toFixed(1)}" y="${ry0.toFixed(1)}" width="${drawW.toFixed(1)}" height="${drawH.toFixed(1)}" fill="${palette.roomBg}" stroke="${palette.wall}" stroke-width="2.2" />`,
  );

  // Subtle wall orientation labels
  parts.push(
    `<text x="${(rx0 + drawW / 2).toFixed(1)}" y="${(ry0 - 12).toFixed(1)}" text-anchor="middle" fill="${palette.dim}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="10.5" letter-spacing="1.2">${locale === 'hu' ? 'HÁTSÓ FAL' : 'BACK WALL'} (${Math.abs(backZ).toFixed(1)} m)</text>`,
  );
  parts.push(
    `<text x="${(rx0 + drawW / 2).toFixed(1)}" y="${(ry0 + drawH + 20).toFixed(1)}" text-anchor="middle" fill="${palette.dim}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="10.5" letter-spacing="1.2">${locale === 'hu' ? 'KAMERA OLDALI FAL' : 'CAMERA WALL'} (${frontZ.toFixed(1)} m)</text>`,
  );

  // Distance rings centered on subject (clipped inside room)
  const clipId = `room-clip-${theme}`;
  parts.push(`<defs><clipPath id="${clipId}"><rect x="${rx0.toFixed(1)}" y="${ry0.toFixed(1)}" width="${drawW.toFixed(1)}" height="${drawH.toFixed(1)}" /></clipPath></defs>`);
  parts.push(`<g clip-path="url(#${clipId})">`);
  for (const rM of [0.5, 1.0, 2.0]) {
    const rp = rM * scale;
    parts.push(
      `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${rp.toFixed(1)}" fill="none" stroke="${palette.grid}" stroke-width="1" stroke-dasharray="4 4" />`,
    );
    if (rM >= 1.0) {
      parts.push(
        `<text x="${(sx + rp * 0.707 + 4).toFixed(1)}" y="${(sy - rp * 0.707).toFixed(1)}" text-anchor="start" fill="${palette.dim}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="9.5">${rM.toFixed(1)}m</text>`,
      );
    }
  }

  // Camera FOV cone
  const fovHalfRad = Math.atan(18 / Math.max(18, scene.camera.focalLengthMm));
  const coneLen = Math.max(1.2, Math.hypot(evaluation.cameraPos.x, evaluation.cameraPos.z) + 0.35) * scale;
  const xL = cx - Math.sin(fovHalfRad) * coneLen;
  const yL = cy - Math.cos(fovHalfRad) * coneLen;
  const xR = cx + Math.sin(fovHalfRad) * coneLen;
  const yR = cy - Math.cos(fovHalfRad) * coneLen;
  parts.push(
    `<polygon points="${cx.toFixed(1)},${cy.toFixed(1)} ${xL.toFixed(1)},${yL.toFixed(1)} ${xR.toFixed(1)},${yR.toFixed(1)}" fill="${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'}" stroke="${palette.grid}" stroke-width="1" />`,
  );
  parts.push(`</g>`);

  // Active Window bar on perimeter wall
  if (scene.window.enabled && evaluation.window) {
    const w = scene.window;
    const wp = evaluation.window.centerPos;
    const [wx, wy] = toPx(wp.x, wp.z);
    const halfSpan = (w.widthM / 2) * scale;
    const skyText =
      w.skyMode === 'direct-sun'
        ? t.studio.skySun
        : w.skyMode === 'open-shade'
          ? t.studio.skyShade
          : t.studio.skyOvercast;
    if (w.wall === 'left' || w.wall === 'right') {
      const px = w.wall === 'left' ? rx0 : rx0 + drawW;
      parts.push(
        `<line x1="${px.toFixed(1)}" y1="${(wy - halfSpan).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(wy + halfSpan).toFixed(1)}" stroke="${palette.win}" stroke-width="8" stroke-linecap="butt" />`,
      );
      const lx = w.wall === 'left' ? px - 12 : px + 12;
      const anchor = w.wall === 'left' ? 'end' : 'start';
      parts.push(
        `<text x="${lx.toFixed(1)}" y="${(wy - 4).toFixed(1)}" text-anchor="${anchor}" fill="${palette.win}" font-size="11" font-weight="600">${w.widthM.toFixed(1)}m</text>`,
      );
      parts.push(
        `<text x="${lx.toFixed(1)}" y="${(wy + 10).toFixed(1)}" text-anchor="${anchor}" fill="${palette.muted}" font-size="10">${esc(skyText)}</text>`,
      );
    } else {
      const py = w.wall === 'back' ? ry0 : ry0 + drawH;
      parts.push(
        `<line x1="${(wx - halfSpan).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(wx + halfSpan).toFixed(1)}" y2="${py.toFixed(1)}" stroke="${palette.win}" stroke-width="8" />`,
      );
      parts.push(
        `<text x="${wx.toFixed(1)}" y="${(py + (w.wall === 'back' ? 18 : -10)).toFixed(1)}" text-anchor="middle" fill="${palette.win}" font-size="11" font-weight="600">${locale === 'hu' ? 'Ablak' : 'Window'} ${w.widthM.toFixed(1)} m · ${esc(skyText)}</text>`,
      );
    }
  }

  // Reflector / Negative Fill board
  if (scene.reflector.enabled) {
    const keyAz = evaluation.primaryKey
      ? evaluation.primaryKey.effectiveAzimuthDeg
      : evaluation.window?.azimuthDeg ?? 0;
    const rp = getReflectorPosition(scene.reflector, evaluation.headPos, keyAz);
    const [fx, fy] = toPx(rp.x, rp.z);
    const ang = Math.atan2(sy - fy, sx - fx);
    const tangX = -Math.sin(ang);
    const tangY = Math.cos(ang);
    const halfLen = Math.max(18, (scene.reflector.diameterM / 2) * scale);
    const isNeg = scene.reflector.type === 'black-negative';
    const boardCol = isNeg
      ? isDark
        ? '#141418'
        : '#141418'
      : scene.reflector.type === 'gold'
        ? '#D4A548'
        : scene.reflector.type === 'silver'
          ? '#BCC2CC'
          : '#F2F2F0';
    parts.push(
      `<line x1="${(fx - tangX * halfLen).toFixed(1)}" y1="${(fy - tangY * halfLen).toFixed(1)}" x2="${(fx + tangX * halfLen).toFixed(1)}" y2="${(fy + tangY * halfLen).toFixed(1)}" stroke="${boardCol}" stroke-width="7" stroke-linecap="round" />`,
    );
    parts.push(
      `<line x1="${(fx - tangX * halfLen).toFixed(1)}" y1="${(fy - tangY * halfLen).toFixed(1)}" x2="${(fx + tangX * halfLen).toFixed(1)}" y2="${(fy + tangY * halfLen).toFixed(1)}" stroke="${palette.wall}" stroke-width="1.2" stroke-linecap="round" />`,
    );
    parts.push(
      `<text x="${fx.toFixed(1)}" y="${(fy + 18).toFixed(1)}" text-anchor="middle" fill="${palette.muted}" font-size="10">${isNeg ? (locale === 'hu' ? 'Fekete lap' : 'Neg. Fill') : t.studio.reflTypes[scene.reflector.type]}</text>`,
    );
  }

  // Light rays & modifier glyphs
  for (const lt of evaluation.lights) {
    if (!lt.enabled) continue;
    const srcCfg = scene.lights.find((x) => x.id === lt.lightId);
    const accent = lt.lightId === 'a' ? palette.accentA : palette.accentB;
    const [lx, ly] = toPx(lt.sourcePos.x, lt.sourcePos.z);
    const targetX = lt.role === 'background' ? 0 : 0;
    const targetZ = lt.role === 'background' ? backZ : 0;
    const [tx, ty] = toPx(targetX, targetZ);

    let aimPxX = tx;
    let aimPxY = ty;
    if (lt.bounce) {
      const [hx, hy] = toPx(lt.bounce.hitPoint.x, lt.bounce.hitPoint.z);
      aimPxX = hx;
      aimPxY = hy;
      parts.push(
        `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="${accent}" stroke-width="1.8" opacity="0.9" />`,
      );
      parts.push(
        `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="10" fill="${accent}" opacity="0.22" stroke="${accent}" stroke-width="1.5" />`,
      );
      parts.push(
        `<line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${accent}" stroke-width="1.5" stroke-dasharray="5 5" opacity="0.8" />`,
      );
    } else {
      parts.push(
        `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${accent}" stroke-width="1.6" stroke-dasharray="6 5" opacity="0.85" />`,
      );
    }

    // Modifier-specific top-down vector glyph oriented toward aim target
    const rotDeg = (Math.atan2(aimPxY - ly, aimPxX - lx) * 180) / Math.PI;
    const modShape = MODIFIERS[lt.modifier]?.shape ?? 'bare';
    parts.push(`<g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${rotDeg.toFixed(1)})">`);
    if (modShape === 'umbrella') {
      const rU = Math.min(28, Math.max(15, (MODIFIERS[lt.modifier].diameterM / 2) * scale * 0.45));
      parts.push(`<path d="M ${-rU * 0.2} ${-rU} Q ${rU * 0.65} 0 ${-rU * 0.2} ${rU}" fill="none" stroke="${accent}" stroke-width="3" />`);
      parts.push(`<circle cx="0" cy="0" r="5.5" fill="${accent}" />`);
    } else if (modShape === 'octabox' || modShape === 'softbox-grid') {
      parts.push(`<polygon points="-6,-10 10,-15 10,15 -6,10" fill="${palette.panel}" stroke="${accent}" stroke-width="2" />`);
      parts.push(`<circle cx="0" cy="0" r="3.5" fill="${accent}" />`);
    } else if (modShape === 'stripbox') {
      parts.push(`<rect x="-3" y="-15" width="11" height="30" rx="2" fill="${palette.panel}" stroke="${accent}" stroke-width="2.2" />`);
    } else if (modShape === 'scrim') {
      parts.push(`<line x1="8" y1="-22" x2="8" y2="22" stroke="${accent}" stroke-width="4" stroke-linecap="round" />`);
      parts.push(`<circle cx="-4" cy="0" r="5" fill="${accent}" />`);
    } else if (modShape === 'beauty-dish') {
      parts.push(`<path d="M -4,-13 L 8,-15 L 8,15 L -4,13 Z" fill="${palette.panel}" stroke="${accent}" stroke-width="2" />`);
      parts.push(`<line x1="4" y1="-6" x2="4" y2="6" stroke="${accent}" stroke-width="2" />`);
    } else if (modShape === 'fresnel' || modShape === 'magnum' || modShape === 'snoot') {
      parts.push(`<polygon points="-8,-7 9,-11 9,11 -8,7" fill="${accent}" opacity="0.9" />`);
    } else {
      parts.push(`<circle cx="0" cy="0" r="7.5" fill="${accent}" />`);
      parts.push(`<line x1="0" y1="0" x2="12" y2="0" stroke="${accent}" stroke-width="2.2" />`);
    }
    parts.push(`</g>`);

    // Light callout badge (anchored outward for symmetric separation, flipped inward near side walls)
    let calloutX = lx;
    let calloutY = ly < sy ? ly - 24 : ly + 28;
    let anchor: 'start' | 'middle' | 'end' = 'middle';
    const nearLeftWall = lx - rx0 < 95;
    const nearRightWall = rx0 + drawW - lx < 95;
    if (lt.sourcePos.x < -0.18) {
      calloutX = nearLeftWall ? lx + 18 : lx - 18;
      calloutY = nearLeftWall ? ly + 26 : ly + 4;
      anchor = nearLeftWall ? 'start' : 'end';
    } else if (lt.sourcePos.x > 0.18) {
      calloutX = nearRightWall ? lx - 18 : lx + 18;
      calloutY = nearRightWall ? ly + 26 : ly + 4;
      anchor = nearRightWall ? 'end' : 'start';
    }
    const labelStr = `${lt.lightId.toUpperCase()}: ${lt.exposure.powerLabel}`;
    const metaStr = `${lt.distanceM.toFixed(2)}m · h ${lt.sourcePos.y.toFixed(2)}m`;
    parts.push(
      `<text x="${calloutX.toFixed(1)}" y="${calloutY.toFixed(1)}" text-anchor="${anchor}" fill="${accent}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="11.5" font-weight="700">${esc(labelStr)}</text>`,
    );
    parts.push(
      `<text x="${calloutX.toFixed(1)}" y="${(calloutY + 13).toFixed(1)}" text-anchor="${anchor}" fill="${palette.muted}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="10">${esc(metaStr)}${srcCfg?.gel && srcCfg.gel !== 'none' ? ` · ${esc(GELS[srcCfg.gel].shortName)}` : ''}</text>`,
    );
  }

  // Subject head & shoulders (with yaw nose pointer)
  const yawRad = ((scene.headPose?.yawDeg ?? 0) * Math.PI) / 180;
  parts.push(`<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${((-yawRad * 180) / Math.PI).toFixed(1)})">`);
  parts.push(`<ellipse cx="0" cy="2" rx="26" ry="12" fill="${palette.panel}" stroke="${palette.text}" stroke-width="1.8" />`);
  parts.push(`<circle cx="0" cy="0" r="11" fill="${palette.bg}" stroke="${palette.text}" stroke-width="2" />`);
  parts.push(`<polygon points="-4,10 4,10 0,18" fill="${palette.text}" />`);
  parts.push(`</g>`);
  parts.push(
    `<text x="${sx.toFixed(1)}" y="${(sy - 24).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="10.5" font-weight="600">${locale === 'hu' ? 'ALANY' : 'SUBJECT'}</text>`,
  );

  // Camera glyph
  const camDist = Math.hypot(evaluation.cameraPos.x, evaluation.cameraPos.z);
  parts.push(`<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">`);
  parts.push(`<rect x="-12" y="-6" width="24" height="15" rx="3" fill="${palette.cam}" />`);
  parts.push(`<rect x="-6" y="-13" width="12" height="8" rx="1.5" fill="${palette.cam}" />`);
  parts.push(`</g>`);
  parts.push(
    `<text x="${cx.toFixed(1)}" y="${(cy + 25).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="11" font-weight="600">${scene.camera.focalLengthMm}mm · f/${scene.camera.aperture.toFixed(1).replace('.0', '')} · ISO ${scene.camera.iso}</text>`,
  );
  parts.push(
    `<text x="${cx.toFixed(1)}" y="${(cy + 39).toFixed(1)}" text-anchor="middle" fill="${palette.dim}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="10">${camDist.toFixed(2)} m</text>`,
  );

  // KPI strip
  const kpiY = 652;
  const kpiH = 74;
  parts.push(
    `<rect x="44" y="${kpiY}" width="${W - 88}" height="${kpiH}" rx="8" fill="${palette.panel}" stroke="${palette.border}" stroke-width="1" />`,
  );
  const pk = evaluation.primaryKey;
  const effAngle = pk ? pk.apparentAngleDeg : evaluation.window?.apparentAngleDeg ?? 0;
  const softBand = pk ? pk.softnessBand : evaluation.window?.softnessBand ?? 'soft';
  const kpis = [
    { label: t.studio.metricRatio, val: evaluation.radiosity.keyFillRatioLabel },
    { label: t.studio.metricSoftness, val: `${effAngle.toFixed(0)}° ${t.softnessLabels[softBand]}` },
    {
      label: t.studio.metricFalloff,
      val: `${evaluation.backgroundFalloffEv >= 0 ? '−' : '+'}${Math.abs(evaluation.backgroundFalloffEv).toFixed(1)} EV`,
    },
    { label: t.studio.metricSpill, val: t.riskLabels[evaluation.radiosity.wallContamination.risk] },
    { label: t.studio.camTitle, val: `${scene.camera.focalLengthMm}mm f/${scene.camera.aperture.toFixed(1).replace('.0', '')}` },
  ];
  const cellW = (W - 88) / kpis.length;
  kpis.forEach((k, i) => {
    const x0 = 44 + i * cellW;
    if (i > 0) {
      parts.push(`<line x1="${x0.toFixed(1)}" y1="${kpiY + 12}" x2="${x0.toFixed(1)}" y2="${kpiY + kpiH - 12}" stroke="${palette.border}" stroke-width="1" />`);
    }
    parts.push(
      `<text x="${(x0 + 16).toFixed(1)}" y="${kpiY + 28}" fill="${palette.dim}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="10" letter-spacing="0.9">${esc(k.label.toUpperCase())}</text>`,
    );
    parts.push(
      `<text x="${(x0 + 16).toFixed(1)}" y="${kpiY + 54}" fill="${palette.text}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="16" font-weight="650">${esc(k.val)}</text>`,
    );
  });

  // Per-source cheat-sheet cards (2-column grid)
  const cardTop = 748;
  const colW = (W - 88 - 18) / 2;
  const cardH = 176;
  const sourceCards: Array<{ badge: string; accent: string; title: string; rows: Array<[string, string]> }> = [];

  for (const lt of evaluation.lights) {
    if (!lt.enabled) continue;
    const cfg = scene.lights.find((x) => x.id === lt.lightId);
    const unitId = cfg?.unitId ?? lt.exposure.unitId;
    const baseSpec = STROBE_UNITS[unitId] ?? STROBE_UNITS.custom;
    const unitName =
      unitId === 'custom' && kit.customLight?.name.trim()
        ? kit.customLight.name.trim()
        : baseSpec.name;
    const mountTxt = cfg
      ? cfg.mount === 'on-camera'
        ? t.studio.mountCamera
        : cfg.mount === 'shelf-table'
          ? t.studio.mountShelf
          : cfg.mount === 'floor'
            ? t.studio.mountFloor
            : t.studio.mountStand
      : t.studio.mountStand;
    const rows: Array<[string, string]> = [
      [locale === 'hu' ? 'Teljesítmény' : 'Target Power', lt.exposure.powerLabel],
      [t.studio.modifier, t.modifierLabels[lt.modifier]],
      [t.studio.mount, mountTxt],
      [
        locale === 'hu' ? 'Pozíció' : 'Position',
        `${lt.distanceM.toFixed(2)} m · h ${lt.sourcePos.y.toFixed(2)} m · ${Math.round(cfg?.azimuthDeg ?? 0)}°/${Math.round(cfg?.elevationDeg ?? 0)}°`,
      ],
    ];
    if (cfg && cfg.gel !== 'none') {
      rows.push([t.studio.gel, t.gelLabels[cfg.gel]]);
    } else if (lt.bounce) {
      rows.push([
        t.studio.bounceTarget,
        `${t.bounceLabels[cfg?.bounceTarget ?? 'none']} (${Math.round(lt.bounce.arrivalElevationDeg)}°, −${lt.bounce.totalLossEv.toFixed(1)} EV)`,
      ]);
    } else {
      rows.push([t.studio.metricSoftness, `${Math.round(lt.apparentAngleDeg)}° ${t.softnessLabels[lt.softnessBand]}`]);
    }
    sourceCards.push({
      badge: lt.lightId === 'a' ? (locale === 'hu' ? 'FŐFÉNY A' : 'KEY LIGHT A') : (locale === 'hu' ? 'FÉNY B' : 'LIGHT B'),
      accent: lt.lightId === 'a' ? palette.accentA : palette.accentB,
      title: truncate(unitName, 36),
      rows,
    });
  }

  if (scene.window.enabled && evaluation.window) {
    const w = scene.window;
    const wallLbl =
      w.wall === 'left'
        ? t.studio.wallLeft
        : w.wall === 'right'
          ? t.studio.wallRight
          : w.wall === 'front'
            ? t.studio.wallFront
            : t.studio.wallBack;
    sourceCards.push({
      badge: locale === 'hu' ? 'ABLAKFÉNY' : 'WINDOW',
      accent: palette.win,
      title: `${wallLbl} · ${w.widthM.toFixed(1)} × ${w.heightM.toFixed(1)} m`,
      rows: [
        [t.studio.windowSky, w.skyMode === 'direct-sun' ? t.studio.skySun : w.skyMode === 'open-shade' ? t.studio.skyShade : t.studio.skyOvercast],
        [t.studio.distance, `${evaluation.window.effectiveDistanceM.toFixed(2)} m`],
        [t.studio.metricSoftness, `${Math.round(evaluation.window.apparentAngleDeg)}° ${t.softnessLabels[evaluation.window.softnessBand]}`],
        [t.studio.windowBalance, `${w.powerOffsetEv >= 0 ? '+' : ''}${w.powerOffsetEv.toFixed(1)} EV`],
      ],
    });
  }

  if (scene.reflector.enabled) {
    const r = scene.reflector;
    sourceCards.push({
      badge: locale === 'hu' ? 'DERÍTŐ / ZÁSZLÓ' : 'REFLECTOR / FLAG',
      accent: palette.muted,
      title: `${t.studio.reflTypes[r.type]} (${Math.round(r.diameterM * 100)} cm)`,
      rows: [
        [t.studio.reflPlacement, t.studio.reflPlacements[r.placement]],
        [t.studio.distance, `${r.distanceM.toFixed(2)} m`],
      ],
    });
  }

  sourceCards.slice(0, 4).forEach((card, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x0 = 44 + col * (colW + 18);
    const y0 = cardTop + row * (cardH + 16);
    parts.push(
      `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${colW.toFixed(1)}" height="${cardH}" rx="8" fill="${palette.panel}" stroke="${palette.border}" stroke-width="1" />`,
    );
    parts.push(
      `<circle cx="${(x0 + 20).toFixed(1)}" cy="${y0 + 24}" r="4.5" fill="${card.accent}" />`,
    );
    parts.push(
      `<text x="${(x0 + 32).toFixed(1)}" y="${y0 + 28}" fill="${card.accent}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="10.5" font-weight="700" letter-spacing="0.8">${esc(card.badge)}</text>`,
    );
    parts.push(
      `<text x="${(x0 + 18).toFixed(1)}" y="${y0 + 50}" fill="${palette.text}" font-size="14" font-weight="600">${esc(card.title)}</text>`,
    );
    parts.push(
      `<line x1="${(x0 + 18).toFixed(1)}" y1="${y0 + 62}" x2="${(x0 + colW - 18).toFixed(1)}" y2="${y0 + 62}" stroke="${palette.border}" stroke-width="1" />`,
    );
    card.rows.forEach(([k, v], rIdx) => {
      const ry = y0 + 82 + rIdx * 21;
      parts.push(`<text x="${(x0 + 18).toFixed(1)}" y="${ry}" fill="${palette.dim}" font-size="11.5">${esc(k)}</text>`);
      parts.push(
        `<text x="${(x0 + colW - 18).toFixed(1)}" y="${ry}" text-anchor="end" fill="${palette.text}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="11.5" font-weight="500">${esc(truncate(v, 30))}</text>`,
      );
    });
  });

  // Footer note
  const footerNote =
    provenance ||
    (locale === 'en' ? evaluation.warnings[0]?.title : undefined) ||
    (locale === 'hu'
      ? 'A teljesítményértékek az aktív szoba és rekesz/ISO alapján számoltak (ISO 100 kulcsszám).'
      : 'Flash powers computed from active room dimensions, aperture, and ISO.');
  parts.push(`<line x1="44" y1="${H - 68}" x2="${W - 44}" y2="${H - 68}" stroke="${palette.border}" stroke-width="1" />`);
  parts.push(
    `<text x="44" y="${H - 40}" fill="${palette.muted}" font-size="12">${esc(truncate(footerNote, 92))}</text>`,
  );
  parts.push(
    `<text x="${W - 44}" y="${H - 40}" text-anchor="end" fill="${palette.dim}" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="11">repulesc.github.io/light</text>`,
  );

  parts.push(`</svg>`);
  return parts.join('\n');
}

export function downloadSvg(svg: string, filename: string): void {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvgAsPng(svg: string, filename: string, scale = 2): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      try {
        const w = (img.naturalWidth || 900) * scale;
        const h = (img.naturalHeight || 1240) * scale;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            reject(new Error('PNG export failed'));
            return;
          }
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
          a.click();
          window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
          resolve();
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
