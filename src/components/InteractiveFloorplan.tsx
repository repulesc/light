import { useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { clamp, getRoomBounds } from '../lib/physics/geometry';
import { getReflectorPosition } from '../lib/physics/radiosity';
import type { ReflectorPlacement, SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';

interface InteractiveFloorplanProps {
  scene: SceneConfig;
  evaluation: SceneEvaluation;
  onMoveLight: (id: 'a' | 'b', azimuthDeg: number, distanceM: number, ensureStand?: boolean) => void;
  onMoveReflector: (placement: ReflectorPlacement, distanceM: number) => void;
  onSetHeadYaw: (yawDeg: number) => void;
  onSelectPosePreset: (yaw: number, pitch: number) => void;
  onToggleSource: (source: 'a' | 'b' | 'window' | 'reflector') => void;
}

type DragTarget = 'a' | 'b' | 'reflector' | 'head';

/**
 * Pure coordinate helper mapping top-down room meters `(wx, wz)` into spherical
 * photographer coordinates `(azimuthDeg, distanceM)` preserving elevation.
 */
export function floorplanPointToPolar(
  wx: number,
  wz: number,
  elevationDeg: number,
): { azimuthDeg: number; distanceM: number } {
  const horiz = Math.hypot(wx, wz);
  const rawAz = Math.round(Math.atan2(wx, wz) * (180 / Math.PI));
  const azimuthDeg = clamp(rawAz, -180, 180);
  const cosEl = Math.max(0.2, Math.cos((elevationDeg * Math.PI) / 180));
  const distanceM = clamp(Math.round((horiz / cosEl) * 20) / 20, 0.45, 3.0);
  return { azimuthDeg, distanceM };
}

const SVG_W = 340;
const SVG_H = 240;

export function InteractiveFloorplan({
  scene,
  evaluation,
  onMoveLight,
  onMoveReflector,
  onSetHeadYaw,
  onSelectPosePreset,
  onToggleSource,
}: InteractiveFloorplanProps) {
  const { locale, t } = useAppState();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<DragTarget | null>(null);
  const [liveChip, setLiveChip] = useState<string | null>(null);

  const room = scene.room;
  const bounds = getRoomBounds(room);
  const roomW = room.widthM;
  const roomL = room.lengthM;
  const backZ = bounds.backZ;

  const padX = 28;
  const padY = 20;
  const maxDrawW = SVG_W - padX * 2;
  const maxDrawH = SVG_H - padY * 2;
  const scale = Math.min(maxDrawW / Math.max(1.5, roomW), maxDrawH / Math.max(1.5, roomL));
  const drawW = roomW * scale;
  const drawH = roomL * scale;
  const rx0 = (SVG_W - drawW) / 2;
  const ry0 = (SVG_H - drawH) / 2;

  const toPx = (wx: number, wz: number): [number, number] => [
    rx0 + (wx + roomW / 2) * scale,
    ry0 + (wz - backZ) * scale,
  ];

  const toWorld = (clientX: number, clientY: number): { wx: number; wz: number } | null => {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const px = ((clientX - rect.left) / rect.width) * SVG_W;
    const py = ((clientY - rect.top) / rect.height) * SVG_H;
    const rawWx = (px - rx0) / scale - roomW / 2;
    const rawWz = (py - ry0) / scale + backZ;
    return {
      wx: clamp(rawWx, bounds.minX + 0.16, bounds.maxX - 0.16),
      wz: clamp(rawWz, bounds.backZ + 0.16, bounds.frontZ - 0.16),
    };
  };

  const applyDrag = (target: DragTarget, clientX: number, clientY: number) => {
    const world = toWorld(clientX, clientY);
    if (!world) return;
    if (target === 'a' || target === 'b') {
      const cfg = scene.lights.find((l) => l.id === target);
      const elDeg = cfg?.elevationDeg ?? 20;
      const { azimuthDeg, distanceM } = floorplanPointToPolar(world.wx, world.wz, elDeg);
      onMoveLight(target, azimuthDeg, distanceM, cfg?.mount === 'on-camera');
      setLiveChip(`${target.toUpperCase()} · ${distanceM.toFixed(2)} m · ${azimuthDeg > 0 ? `+${azimuthDeg}` : azimuthDeg}°`);
    } else if (target === 'reflector') {
      const dist = clamp(Math.round(Math.hypot(world.wx, world.wz) * 20) / 20, 0.4, 1.6);
      const placement: ReflectorPlacement =
        world.wx < -0.22 ? 'camera-left' : world.wx > 0.22 ? 'camera-right' : 'clamshell-below';
      onMoveReflector(placement, dist);
      setLiveChip(`${locale === 'hu' ? 'Lap' : 'Flag'} · ${dist.toFixed(2)} m`);
    } else if (target === 'head') {
      const rawYaw = Math.round(Math.atan2(world.wx, Math.max(-0.2, world.wz)) * (180 / Math.PI));
      const yawDeg = clamp(rawYaw, -85, 85);
      onSetHeadYaw(yawDeg);
      setLiveChip(`${locale === 'hu' ? 'Fej' : 'Head'} · ${yawDeg > 0 ? `+${yawDeg}` : yawDeg}°`);
    }
  };

  const startDrag = (target: DragTarget) => (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(target);
    e.currentTarget.setPointerCapture(e.pointerId);
    applyDrag(target, e.clientX, e.clientY);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    e.preventDefault();
    applyDrag(dragging, e.clientX, e.clientY);
  };

  const endDrag = () => {
    setDragging(null);
    setLiveChip(null);
  };

  const [sx, sy] = toPx(0, 0);
  const [cx, cy] = toPx(evaluation.cameraPos.x, evaluation.cameraPos.z);

  const yawDeg = scene.headPose?.yawDeg ?? 0;
  const pitchDeg = scene.headPose?.pitchDeg ?? 0;
  const yawRad = (yawDeg * Math.PI) / 180;
  const noseDistPx = 24;
  const noseX = sx + Math.sin(yawRad) * noseDistPx;
  const noseY = sy + Math.cos(yawRad) * noseDistPx;

  const lightA = scene.lights.find((l) => l.id === 'a');
  const lightB = scene.lights.find((l) => l.id === 'b');
  const evalA = evaluation.lights.find((l) => l.lightId === 'a');
  const evalB = evaluation.lights.find((l) => l.lightId === 'b');

  const keyAz = evaluation.primaryKey
    ? evaluation.primaryKey.effectiveAzimuthDeg
    : (evaluation.window?.azimuthDeg ?? 0);
  const reflPos = scene.reflector.enabled
    ? getReflectorPosition(scene.reflector, evaluation.headPos, keyAz)
    : null;
  const reflPx = reflPos ? toPx(reflPos.x, reflPos.z) : null;

  const fovHalfRad = Math.atan(18 / Math.max(18, scene.camera.focalLengthMm));
  const coneLen = Math.max(0.8, Math.hypot(evaluation.cameraPos.x, evaluation.cameraPos.z) + 0.25) * scale;
  const coneLx = cx - Math.sin(fovHalfRad) * coneLen;
  const coneLy = cy - Math.cos(fovHalfRad) * coneLen;
  const coneRx = cx + Math.sin(fovHalfRad) * coneLen;
  const coneRy = cy - Math.cos(fovHalfRad) * coneLen;

  const sourceChips: Array<{ id: 'a' | 'b' | 'window' | 'reflector'; label: string; active: boolean }> = [
    { id: 'a', label: 'A', active: Boolean(lightA?.enabled) },
    { id: 'b', label: 'B', active: Boolean(lightB?.enabled) },
    { id: 'window', label: locale === 'hu' ? 'Ablak' : 'Win', active: scene.window.enabled },
    { id: 'reflector', label: locale === 'hu' ? 'Lap' : 'Flag', active: scene.reflector.enabled },
  ];

  const posePresets = [
    { label: t.studio.poseProfileL, yaw: -72, pitch: 0 },
    { label: t.studio.poseThreeQuarterL, yaw: -30, pitch: 0 },
    { label: t.studio.poseFront, yaw: 0, pitch: 0 },
    { label: t.studio.poseThreeQuarterR, yaw: 30, pitch: 0 },
    { label: t.studio.poseProfileR, yaw: 72, pitch: 0 },
  ];

  return (
    <div className="flex flex-col border-b border-[#1C1C1E] bg-[#000000] px-3.5 py-2.5">
      {/* Header + 1-tap source toggle chips */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="truncate text-[11.5px] font-medium text-[#A1A1A6]">
          {t.studio.floorplanDragTitle}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {sourceChips.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onToggleSource(ch.id)}
              aria-pressed={ch.active}
              className={`font-mono-tech h-[22px] rounded-[6px] border px-1.5 text-[10px] font-semibold transition-colors ${
                ch.active
                  ? ch.id === 'a'
                    ? 'border-[#5CC994] bg-[#5CC994]/20 text-[#5CC994]'
                    : ch.id === 'b'
                      ? 'border-[#E09F5A] bg-[#E09F5A]/20 text-[#E09F5A]'
                      : 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                  : 'border-[#2C2C2E] bg-transparent text-[#8E8E93] hover:border-[#6E6E73] hover:text-[#D1D1D6]'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG top-down room canvas */}
      <div className="relative overflow-hidden rounded-[10px] border border-[#1E1E22] bg-[#060608]">
        <div className="font-mono-tech pointer-events-none absolute right-2 top-2 z-10 rounded bg-black/80 px-1.5 py-0.5 text-[10px] text-[#A1A1A6] ring-1 ring-white/10">
          {liveChip ?? `${yawDeg > 0 ? `+${yawDeg}` : yawDeg}°`}
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="block aspect-[340/240] w-full touch-none select-none"
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {/* Room boundary */}
          <rect
            x={rx0}
            y={ry0}
            width={drawW}
            height={drawH}
            fill="#09090C"
            stroke="#48484F"
            strokeWidth="1.5"
          />

          {/* Distance rings */}
          <defs>
            <clipPath id="fp-room-clip">
              <rect x={rx0} y={ry0} width={drawW} height={drawH} />
            </clipPath>
          </defs>
          <g clipPath="url(#fp-room-clip)">
            {[1.0, 2.0].map((rM) => {
              const rp = rM * scale;
              return (
                <g key={rM}>
                  <circle
                    cx={sx}
                    cy={sy}
                    r={rp}
                    fill="none"
                    stroke="#1D1D24"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={sx + rp * 0.707 + 2}
                    y={sy - rp * 0.707}
                    fill="#5C5C64"
                    fontSize="8.5"
                    fontFamily="'SF Mono', ui-monospace, monospace"
                  >
                    {rM}m
                  </text>
                </g>
              );
            })}

            {/* Camera FOV cone */}
            <polygon
              points={`${cx},${cy} ${coneLx},${coneLy} ${coneRx},${coneRy}`}
              fill="rgba(255,255,255,0.035)"
              stroke="#22222A"
              strokeWidth="0.9"
            />
          </g>

          {/* Back wall label */}
          <text
            x={rx0 + drawW / 2}
            y={ry0 - 6}
            textAnchor="middle"
            fill="#5C5C64"
            fontSize="8.5"
            fontFamily="'SF Mono', ui-monospace, monospace"
          >
            {locale === 'hu' ? 'HÁTSÓ FAL' : 'BACK WALL'} · {Math.abs(backZ).toFixed(1)}m
          </text>

          {/* Active Window bar */}
          {scene.window.enabled && evaluation.window ? (() => {
            const w = scene.window;
            const wp = evaluation.window.centerPos;
            const [wx, wy] = toPx(wp.x, wp.z);
            const halfSpan = Math.max(12, (w.widthM / 2) * scale);
            if (w.wall === 'left' || w.wall === 'right') {
              const px = w.wall === 'left' ? rx0 : rx0 + drawW;
              return <line x1={px} y1={wy - halfSpan} x2={px} y2={wy + halfSpan} stroke="#DCE8FF" strokeWidth="5" />;
            }
            const py = w.wall === 'back' ? ry0 : ry0 + drawH;
            return <line x1={wx - halfSpan} y1={py} x2={wx + halfSpan} y2={py} stroke="#DCE8FF" strokeWidth="5" />;
          })() : null}

          {/* Camera glyph */}
          <g transform={`translate(${cx} ${cy})`}>
            <rect x="-8" y="-4" width="16" height="10" rx="2" fill="#8E8E93" />
            <rect x="-4" y="-8.5" width="8" height="5" rx="1" fill="#8E8E93" />
          </g>

          {/* Aim / bounce rays */}
          {[evalA, evalB].map((lt) => {
            if (!lt || !lt.enabled) return null;
            const [lx, ly] = toPx(lt.sourcePos.x, lt.sourcePos.z);
            const accent = lt.lightId === 'a' ? '#5CC994' : '#E09F5A';
            if (lt.bounce) {
              const [hx, hy] = toPx(lt.bounce.hitPoint.x, lt.bounce.hitPoint.z);
              return (
                <g key={`ray-${lt.lightId}`} className="pointer-events-none">
                  <line x1={lx} y1={ly} x2={hx} y2={hy} stroke={accent} strokeWidth="1.2" opacity="0.8" />
                  <circle cx={hx} cy={hy} r="4.5" fill={accent} opacity="0.3" stroke={accent} strokeWidth="1" />
                  <line x1={hx} y1={hy} x2={sx} y2={sy} stroke={accent} strokeWidth="1" strokeDasharray="3 3" opacity="0.7" />
                </g>
              );
            }
            return (
              <line
                key={`ray-${lt.lightId}`}
                x1={lx}
                y1={ly}
                x2={sx}
                y2={sy}
                stroke={accent}
                strokeWidth="1.2"
                strokeDasharray="4 3"
                opacity="0.75"
                className="pointer-events-none"
              />
            );
          })}

          {/* Reflector / V-flat draggable grip */}
          {scene.reflector.enabled && reflPx ? (() => {
            const [fx, fy] = reflPx;
            const ang = Math.atan2(sy - fy, sx - fx);
            const tangX = -Math.sin(ang);
            const tangY = Math.cos(ang);
            const halfLen = 14;
            const isNeg = scene.reflector.type === 'black-negative';
            const col = isNeg ? '#3A3D45' : scene.reflector.type === 'gold' ? '#D4A548' : scene.reflector.type === 'silver' ? '#C2C8D1' : '#F2F2F0';
            return (
              <g
                onPointerDown={startDrag('reflector')}
                className="cursor-grab active:cursor-grabbing"
                data-testid="floorplan-drag-reflector"
              >
                <circle cx={fx} cy={fy} r="14" fill="transparent" />
                <line
                  x1={fx - tangX * halfLen}
                  y1={fy - tangY * halfLen}
                  x2={fx + tangX * halfLen}
                  y2={fy + tangY * halfLen}
                  stroke={col}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <circle cx={fx} cy={fy} r="3.2" fill={isNeg ? '#9EA3AE' : '#000000'} />
              </g>
            );
          })() : null}

          {/* Subject bust + nose rotation handle */}
          <g transform={`translate(${sx} ${sy})`}>
            <g transform={`rotate(${-yawDeg})`} className="pointer-events-none">
              <ellipse cx="0" cy="1" rx="15" ry="7" fill="#131317" stroke="#A1A1A6" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="7" fill="#060608" stroke="#F5F5F7" strokeWidth="1.5" />
              <polygon points="-3,6.5 3,6.5 0,12" fill="#F5F5F7" />
            </g>
          </g>
          <g
            onPointerDown={startDrag('head')}
            className="cursor-grab active:cursor-grabbing"
            data-testid="floorplan-drag-head"
          >
            <line x1={sx} y1={sy} x2={noseX} y2={noseY} stroke="#F5F5F7" strokeWidth="1" opacity="0.45" />
            <circle cx={noseX} cy={noseY} r="11" fill="transparent" />
            <circle
              cx={noseX}
              cy={noseY}
              r={dragging === 'head' ? 5.5 : 4.2}
              fill="#F5F5F7"
              stroke="#000000"
              strokeWidth="1.4"
            />
          </g>

          {/* Draggable Light A & B handles */}
          {[evalA, evalB].map((lt) => {
            if (!lt || !lt.enabled) return null;
            const [lx, ly] = toPx(lt.sourcePos.x, lt.sourcePos.z);
            const isA = lt.lightId === 'a';
            const col = isA ? '#5CC994' : '#E09F5A';
            const active = dragging === lt.lightId;
            return (
              <g
                key={`handle-${lt.lightId}`}
                onPointerDown={startDrag(isA ? 'a' : 'b')}
                className="cursor-grab active:cursor-grabbing"
                data-testid={`floorplan-drag-${lt.lightId}`}
              >
                <circle cx={lx} cy={ly} r="18" fill="transparent" />
                <circle
                  cx={lx}
                  cy={ly}
                  r={active ? 12 : 10}
                  fill={col}
                  stroke="#000000"
                  strokeWidth="2"
                />
                <text
                  x={lx}
                  y={ly + 3.5}
                  textAnchor="middle"
                  fill="#000000"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="'SF Mono', ui-monospace, monospace"
                  className="pointer-events-none"
                >
                  {isA ? 'A' : 'B'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Instant 1-tap head-turn / side-profile strip */}
      <div className="mt-2 flex items-center gap-1">
        {posePresets.map((p) => {
          const active = Math.abs(yawDeg - p.yaw) <= 2 && Math.abs(pitchDeg - p.pitch) <= 2;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => onSelectPosePreset(p.yaw, p.pitch)}
              className={`h-[26px] flex-auto rounded-[6px] border px-1.5 text-center text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                  : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
