import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Glasses,
  Layers,
  RotateCcw,
  Save,
  Sun,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { GEL_LIST, MODIFIER_LIST, STROBE_UNIT_LIST } from '../data/gear';
import { CLUTTER_LABELS, hexToAlbedo } from '../data/rooms';
import { LIGHTING_SETUPS, SETUP_BY_ID } from '../data/setups';
import { evaluateScene } from '../lib/physics';
import { StudioScene } from '../three/StudioScene';
import type {
  BounceTarget,
  LightSourceConfig,
  ReflectorPlacement,
  ReflectorType,
  WallClutter,
  WindowSkyMode,
  WindowWall,
} from '../types/lighting';
import { TelemetryHud } from './TelemetryHud';

type ControlTab = 'a' | 'b' | 'reflector' | 'window' | 'room' | 'camera';

function SliderField({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between text-[11px]">
        <span className="text-[#A1A1A6]">{label}</span>
        <span className="font-mono-tech text-[#F5F5F7]">{display}</span>
      </div>
      <input
        type="range"
        className="oled-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

export function StudioView() {
  const {
    state,
    studioScene,
    activeSetupId,
    setStudioScene,
    openSetupInStudio,
    saveCustomPreset,
  } = useAppState();

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<StudioScene | null>(null);

  const [ctrlTab, setCtrlTab] = useState<ControlTab>('a');
  const [viewMode, setViewMode] = useState<'room' | 'camera'>('room');
  const [showOverlays, setShowOverlays] = useState(true);
  const [showPip, setShowPip] = useState(true);
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [presetNote, setPresetNote] = useState('');

  const setupRef = activeSetupId ? SETUP_BY_ID[activeSetupId] : undefined;
  const evaluation = useMemo(
    () => evaluateScene(studioScene, state.kit, setupRef),
    [studioScene, state.kit, setupRef],
  );

  // Mount Three.js engine once
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const isMobile = window.innerWidth < 768 || navigator.maxTouchPoints > 2;
    const studio = new StudioScene({ container: el, isMobile });
    sceneRef.current = studio;
    studio.setState(studioScene, evaluation, { viewMode, showOverlays, showPip });

    return () => {
      studio.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push live state updates into Three.js on-demand renderer
  useEffect(() => {
    sceneRef.current?.setState(studioScene, evaluation, {
      viewMode,
      showOverlays,
      showPip,
    });
  }, [studioScene, evaluation, viewMode, showOverlays, showPip]);

  const updateLight = (id: string, patch: Partial<LightSourceConfig>) => {
    setStudioScene((prev) => ({
      ...prev,
      lights: prev.lights.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const lightA = studioScene.lights[0];
  const lightB = studioScene.lights[1];
  const activeLight = ctrlTab === 'a' ? lightA : ctrlTab === 'b' ? lightB : null;
  const activeLightEval = activeLight
    ? evaluation.lights.find((l) => l.lightId === activeLight.id) ?? null
    : null;

  return (
    <main className="flex min-h-[calc(100dvh-60px)] flex-col bg-black pb-20 md:h-[calc(100dvh-56px)] md:min-h-0 md:pb-0 lg:grid lg:grid-cols-[1fr_360px]">
      {/* Left / Main 3D Stage */}
      <div className="flex min-w-0 flex-col md:overflow-hidden">
        {/* Top toolbar */}
        <div className="flex flex-col gap-2 border-b border-[#1C1C1E] bg-[#070709] px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between md:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:flex-1">
            <select
              value={activeSetupId ?? ''}
              onChange={(e) => {
                if (e.target.value) openSetupInStudio(e.target.value, false);
              }}
              aria-label="Select lighting preset"
              className="min-w-0 flex-1 truncate rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-1.5 text-xs text-[#F5F5F7] focus:outline-none sm:max-w-[260px]"
            >
              <option value="" disabled>
                Custom Scene
              </option>
              {LIGHTING_SETUPS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setPresetName(setupRef ? `${setupRef.name} (Mod)` : 'My Custom Light');
                setPresetNote('');
                setSaveOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-1.5 text-xs text-[#F5F5F7] hover:bg-[#1C1C1E]"
              title="Save custom preset"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-1 sm:justify-end">
            {/* Room vs Camera POV toggle */}
            <div className="flex rounded-lg border border-[#2C2C2E] bg-[#111114] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('room')}
                className={`rounded-md px-2 py-1 font-medium ${viewMode === 'room' ? 'bg-[#F5F5F7] text-black' : 'text-[#A1A1A6]'}`}
              >
                Room
              </button>
              <button
                type="button"
                onClick={() => setViewMode('camera')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${viewMode === 'camera' ? 'bg-[#F5F5F7] text-black' : 'text-[#A1A1A6]'}`}
              >
                <Camera className="h-3 w-3" />
                {studioScene.camera.focalLengthMm}mm
              </button>
            </div>

            <div className="flex items-center gap-1">
              {/* Asaro / Sculpted */}
              <button
                type="button"
                onClick={() =>
                  setStudioScene((prev) => ({
                    ...prev,
                    headModel: prev.headModel === 'asaro' ? 'sculpted' : 'asaro',
                  }))
                }
                className="rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-[11px] text-[#F5F5F7] hover:bg-[#1C1C1E]"
                title="Toggle Asaro planar head vs smooth sculpted bust"
              >
                {studioScene.headModel === 'asaro' ? 'Asaro' : 'Bust'}
              </button>

              {/* Glasses */}
              <button
                type="button"
                onClick={() => setStudioScene((prev) => ({ ...prev, glasses: !prev.glasses }))}
                className={`rounded-lg border p-1.5 ${
                  studioScene.glasses
                    ? 'border-[#5CC994]/50 bg-[#5CC994]/15 text-[#5CC994]'
                    : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6] hover:text-[#F5F5F7]'
                }`}
                aria-label="Toggle eyeglasses glare check"
                title="Eyeglasses glare check"
              >
                <Glasses className="h-3.5 w-3.5" />
              </button>

              {/* Overlays */}
              <button
                type="button"
                onClick={() => setShowOverlays((v) => !v)}
                className="rounded-lg border border-[#2C2C2E] bg-[#111114] p-1.5 text-[#A1A1A6] hover:text-[#F5F5F7]"
                aria-label="Toggle rays and stands"
                title="Toggle stands, rings & rays"
              >
                {showOverlays ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>

              {/* Top View & Reset */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('room');
                  sceneRef.current?.setTopView();
                }}
                className="hidden rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-[11px] text-[#A1A1A6] hover:text-[#F5F5F7] sm:inline-block"
                title="Overhead floorplan view"
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => setShowPip((v) => !v)}
                className="hidden rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-[11px] text-[#A1A1A6] hover:text-[#F5F5F7] lg:inline-block"
                title="Toggle Camera POV Picture-in-Picture"
              >
                PiP
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('room');
                  sceneRef.current?.resetOrbit();
                }}
                className="rounded-lg border border-[#2C2C2E] bg-[#111114] p-1.5 text-[#A1A1A6] hover:text-[#F5F5F7]"
                aria-label="Reset camera orbit"
                title="Reset view"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 3D WebGL Canvas */}
        <div className="relative h-[320px] w-full shrink-0 bg-[#050507] sm:h-[380px] md:h-auto md:min-h-[360px] md:flex-1">
          <div ref={canvasWrapRef} className="absolute inset-0 h-full w-full" />

          {/* PiP label on wide screens */}
          {viewMode === 'room' && showPip ? (
            <div className="font-mono-tech pointer-events-none absolute bottom-[22px] right-[24px] hidden rounded bg-black/70 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-[#F5F5F7] ring-1 ring-white/20 md:block">
              Camera POV · {studioScene.camera.focalLengthMm}mm f/{studioScene.camera.aperture}
            </div>
          ) : null}

          {/* Quick posture/mode legend */}
          <div className="font-mono-tech pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/65 px-2 py-1 text-[10px] text-[#D1D1D6] backdrop-blur-sm">
            <Layers className="h-3 w-3 text-[#5CC994]" />
            <span>
              {studioScene.room.widthM.toFixed(1)}×{studioScene.room.lengthM.toFixed(1)}×{studioScene.room.heightM.toFixed(1)} m · {studioScene.room.posture}
            </span>
          </div>
        </div>

        {/* Live Optical Telemetry Strip */}
        <TelemetryHud evaluation={evaluation} glassesOn={studioScene.glasses} />
      </div>

      {/* Right Control Rail (Desktop) / Below-HUD Drawer (Mobile) */}
      <aside className="thin-scroll flex flex-col border-t border-[#1C1C1E] bg-[#0A0A0C] lg:h-full lg:overflow-y-auto lg:border-l lg:border-t-0">
        {/* Control Tabs */}
        <div className="grid grid-cols-6 border-b border-[#1C1C1E] bg-[#070709] p-1 text-[10px] font-medium">
          {(
            [
              { id: 'a', label: 'Key A' },
              { id: 'b', label: 'Light B' },
              { id: 'reflector', label: 'Board' },
              { id: 'window', label: 'Window' },
              { id: 'room', label: 'Room' },
              { id: 'camera', label: 'Cam' },
            ] as const
          ).map((t) => {
            const active = ctrlTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setCtrlTab(t.id)}
                className={`rounded-md py-1.5 transition-colors ${
                  active ? 'bg-[#1C1C1E] text-[#F5F5F7]' : 'text-[#6E6E73] hover:text-[#A1A1A6]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 p-4">
          {/* Strobe A or B Controls */}
          {activeLight ? (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#F5F5F7]">{activeLight.label}</h2>
                  {activeLightEval?.enabled ? (
                    <p className="font-mono-tech text-[10px] text-[#A1A1A6]">
                      {activeLightEval.softnessLabel} ({Math.round(activeLightEval.apparentAngleDeg)}°) · {activeLightEval.exposure.powerLabel}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => updateLight(activeLight.id, { enabled: !activeLight.enabled })}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                    activeLight.enabled
                      ? 'border-[#5CC994]/50 bg-[#5CC994]/15 text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-[#141418] text-[#6E6E73]'
                  }`}
                >
                  {activeLight.enabled ? 'ON' : 'OFF'}
                </button>
              </div>

              {activeLight.enabled ? (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Unit</span>
                      <select
                        value={activeLight.unitId}
                        onChange={(e) => updateLight(activeLight.id, { unitId: e.target.value as LightSourceConfig['unitId'] })}
                        className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                      >
                        {STROBE_UNIT_LIST.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.shortName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Role</span>
                      <select
                        value={activeLight.role}
                        onChange={(e) => updateLight(activeLight.id, { role: e.target.value as LightSourceConfig['role'] })}
                        className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                      >
                        <option value="key">Key</option>
                        <option value="fill">Fill</option>
                        <option value="rim">Rim / Hair</option>
                        <option value="background">Background</option>
                        <option value="accent">Accent</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Mount</span>
                      <select
                        value={activeLight.mount}
                        onChange={(e) => updateLight(activeLight.id, { mount: e.target.value as LightSourceConfig['mount'] })}
                        className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                      >
                        <option value="stand">Light Stand</option>
                        <option value="shelf-table">Shelf / Table</option>
                        <option value="on-camera">On-Camera</option>
                        <option value="floor">Floor</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Bounce Target</span>
                      <select
                        value={activeLight.bounceTarget}
                        onChange={(e) => updateLight(activeLight.id, { bounceTarget: e.target.value as BounceTarget })}
                        className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                      >
                        <option value="none">Direct</option>
                        <option value="ceiling">Ceiling</option>
                        <option value="left-wall">Left Wall</option>
                        <option value="right-wall">Right Wall</option>
                        <option value="rear-wall">Rear Wall</option>
                      </select>
                    </label>
                  </div>

                  <label className="block">
                    <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Modifier / AK-R1</span>
                    <select
                      value={activeLight.modifier}
                      onChange={(e) => updateLight(activeLight.id, { modifier: e.target.value as LightSourceConfig['modifier'] })}
                      className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                    >
                      {MODIFIER_LIST.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.shortName} (−{m.lightLossEv} EV)
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Color Gel swatches */}
                  <div>
                    <span className="font-mono-tech mb-1.5 block text-[9px] uppercase text-[#6E6E73]">
                      Color Gel ({GEL_LIST.find((g) => g.id === activeLight.gel)?.shortName})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {GEL_LIST.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => updateLight(activeLight.id, { gel: g.id })}
                          title={`${g.name} (−${g.lightLossEv} EV)`}
                          className={`h-6 w-6 rounded-full border-2 transition-transform ${
                            activeLight.gel === g.id ? 'scale-110 border-white' : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ backgroundColor: g.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {activeLight.mount !== 'on-camera' ? (
                    <>
                      <SliderField
                        label="Azimuth (L ↔ R)"
                        value={activeLight.azimuthDeg}
                        display={`${activeLight.azimuthDeg}°`}
                        min={-180}
                        max={180}
                        step={2}
                        onChange={(v) => updateLight(activeLight.id, { azimuthDeg: v })}
                      />
                      <SliderField
                        label="Elevation"
                        value={activeLight.elevationDeg}
                        display={`${activeLight.elevationDeg > 0 ? '+' : ''}${activeLight.elevationDeg}°`}
                        min={-40}
                        max={80}
                        step={2}
                        onChange={(v) => updateLight(activeLight.id, { elevationDeg: v })}
                      />
                      <SliderField
                        label="Distance to Subject"
                        value={activeLight.distanceM}
                        display={`${activeLight.distanceM.toFixed(2)} m`}
                        min={0.45}
                        max={3.0}
                        step={0.05}
                        onChange={(v) => updateLight(activeLight.id, { distanceM: v })}
                      />
                    </>
                  ) : null}

                  {activeLight.bounceTarget !== 'none' ? (
                    <>
                      <SliderField
                        label="Bounce Aim Shift"
                        value={activeLight.bounceAimOffsetM}
                        display={`${activeLight.bounceAimOffsetM >= 0 ? '+' : ''}${activeLight.bounceAimOffsetM.toFixed(1)} m`}
                        min={-1.2}
                        max={1.5}
                        step={0.1}
                        onChange={(v) => updateLight(activeLight.id, { bounceAimOffsetM: v })}
                      />
                      <SliderField
                        label="Flash Head Zoom"
                        value={activeLight.zoomMm}
                        display={`${activeLight.zoomMm} mm`}
                        min={24}
                        max={105}
                        step={1}
                        onChange={(v) => updateLight(activeLight.id, { zoomMm: v })}
                      />
                    </>
                  ) : (
                    <SliderField
                      label="Feather Off-Axis"
                      value={activeLight.featherDeg}
                      display={`${activeLight.featherDeg}°`}
                      min={0}
                      max={50}
                      step={2}
                      onChange={(v) => updateLight(activeLight.id, { featherDeg: v })}
                    />
                  )}

                  <SliderField
                    label="Relative Power"
                    value={activeLight.powerOffsetEv}
                    display={`${activeLight.powerOffsetEv > 0 ? '+' : ''}${activeLight.powerOffsetEv.toFixed(1)} EV`}
                    min={-3.5}
                    max={2.0}
                    step={0.1}
                    onChange={(v) => updateLight(activeLight.id, { powerOffsetEv: v })}
                  />

                  {activeLightEval?.bounce?.notes.length ? (
                    <div className="space-y-1.5 rounded-xl border border-[#1C1C1E] bg-[#111114] p-3 text-[11px] leading-relaxed text-[#A1A1A6]">
                      <span className="font-mono-tech block text-[9px] uppercase text-[#6E6E73]">
                        Bounce Physics Notes
                      </span>
                      {activeLightEval.bounce.notes.map((n, i) => (
                        <p key={i}>• {n}</p>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-[#6E6E73]">
                  Toggle ON to add this flash to the study room and live exposure calculator.
                </p>
              )}
            </>
          ) : null}

          {/* Reflector / Negative Fill */}
          {ctrlTab === 'reflector' ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F5F5F7]">Reflector / Black Flag</h2>
                <button
                  type="button"
                  onClick={() =>
                    setStudioScene((prev) => ({
                      ...prev,
                      reflector: { ...prev.reflector, enabled: !prev.reflector.enabled },
                    }))
                  }
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                    studioScene.reflector.enabled
                      ? 'border-[#5CC994]/50 bg-[#5CC994]/15 text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-[#141418] text-[#6E6E73]'
                  }`}
                >
                  {studioScene.reflector.enabled ? 'ON' : 'OFF'}
                </button>
              </div>
              {studioScene.reflector.enabled ? (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['white', 'silver', 'gold', 'black-negative'] as ReflectorType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          setStudioScene((prev) => ({ ...prev, reflector: { ...prev.reflector, type: t } }))
                        }
                        className={`rounded-lg border px-2 py-2 text-[11px] font-medium ${
                          studioScene.reflector.type === t
                            ? 'border-[#F5F5F7] bg-[#F5F5F7] text-black'
                            : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6]'
                        }`}
                      >
                        {t === 'black-negative' ? 'Black Negative Fill' : `${t[0].toUpperCase()}${t.slice(1)}`}
                      </button>
                    ))}
                  </div>
                  <label className="block">
                    <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Placement</span>
                    <select
                      value={studioScene.reflector.placement}
                      onChange={(e) =>
                        setStudioScene((prev) => ({
                          ...prev,
                          reflector: { ...prev.reflector, placement: e.target.value as ReflectorPlacement },
                        }))
                      }
                      className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                    >
                      <option value="opposite-key">Opposite Key Cheek</option>
                      <option value="clamshell-below">Below Chin (Clamshell)</option>
                      <option value="camera-left">Camera Left</option>
                      <option value="camera-right">Camera Right</option>
                    </select>
                  </label>
                  <SliderField
                    label="Distance to Face"
                    value={studioScene.reflector.distanceM}
                    display={`${studioScene.reflector.distanceM.toFixed(2)} m`}
                    min={0.4}
                    max={1.6}
                    step={0.05}
                    onChange={(v) =>
                      setStudioScene((prev) => ({ ...prev, reflector: { ...prev.reflector, distanceM: v } }))
                    }
                  />
                  <SliderField
                    label="Board Diameter"
                    value={studioScene.reflector.diameterM}
                    display={`${Math.round(studioScene.reflector.diameterM * 100)} cm`}
                    min={0.45}
                    max={1.2}
                    step={0.05}
                    onChange={(v) =>
                      setStudioScene((prev) => ({ ...prev, reflector: { ...prev.reflector, diameterM: v } }))
                    }
                  />
                </>
              ) : (
                <p className="text-xs text-[#6E6E73]">
                  Add a white/silver bounce board for soft fill or black negative fill to carve deeper shadow ratio inside bright rooms.
                </p>
              )}
            </div>
          ) : null}

          {/* Window */}
          {ctrlTab === 'window' ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F5F7]">
                  <Sun className="h-4 w-4 text-[#A1A1A6]" /> Daylight Window
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setStudioScene((prev) => ({
                      ...prev,
                      window: { ...prev.window, enabled: !prev.window.enabled },
                    }))
                  }
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                    studioScene.window.enabled
                      ? 'border-[#5CC994]/50 bg-[#5CC994]/15 text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-[#141418] text-[#6E6E73]'
                  }`}
                >
                  {studioScene.window.enabled ? 'ON' : 'OFF'}
                </button>
              </div>
              {studioScene.window.enabled ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Wall</span>
                      <select
                        value={studioScene.window.wall}
                        onChange={(e) =>
                          setStudioScene((prev) => ({
                            ...prev,
                            window: { ...prev.window, wall: e.target.value as WindowWall },
                          }))
                        }
                        className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                      >
                        <option value="left">Left Wall</option>
                        <option value="right">Right Wall</option>
                        <option value="front">Behind Camera</option>
                        <option value="back">Behind Subject</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Sky Mode</span>
                      <select
                        value={studioScene.window.skyMode}
                        onChange={(e) =>
                          setStudioScene((prev) => ({
                            ...prev,
                            window: { ...prev.window, skyMode: e.target.value as WindowSkyMode },
                          }))
                        }
                        className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                      >
                        <option value="overcast">Overcast Soft</option>
                        <option value="open-shade">Open Shade (Cool)</option>
                        <option value="direct-sun">Direct Sun (Hard)</option>
                      </select>
                    </label>
                  </div>
                  <SliderField
                    label="Window Width"
                    value={studioScene.window.widthM}
                    display={`${studioScene.window.widthM.toFixed(1)} m`}
                    min={0.6}
                    max={2.6}
                    step={0.1}
                    onChange={(v) =>
                      setStudioScene((prev) => ({ ...prev, window: { ...prev.window, widthM: v } }))
                    }
                  />
                  <SliderField
                    label="Window Height"
                    value={studioScene.window.heightM}
                    display={`${studioScene.window.heightM.toFixed(1)} m`}
                    min={0.8}
                    max={2.2}
                    step={0.1}
                    onChange={(v) =>
                      setStudioScene((prev) => ({ ...prev, window: { ...prev.window, heightM: v } }))
                    }
                  />
                  <SliderField
                    label="Exposure Balance"
                    value={studioScene.window.powerOffsetEv}
                    display={`${studioScene.window.powerOffsetEv > 0 ? '+' : ''}${studioScene.window.powerOffsetEv.toFixed(1)} EV`}
                    min={-2.5}
                    max={2.0}
                    step={0.1}
                    onChange={(v) =>
                      setStudioScene((prev) => ({ ...prev, window: { ...prev.window, powerOffsetEv: v } }))
                    }
                  />
                </>
              ) : (
                <p className="text-xs text-[#6E6E73]">
                  Enable a window to study pure natural daylight or blend window ambient with Godox strobes.
                </p>
              )}
            </div>
          ) : null}

          {/* Room */}
          {ctrlTab === 'room' ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F5F5F7]">Study Room</h2>
                <select
                  value={studioScene.room.id}
                  onChange={(e) => {
                    const picked = state.rooms.find((r) => r.id === e.target.value);
                    if (picked) setStudioScene((prev) => ({ ...prev, room: { ...picked } }));
                  }}
                  className="rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1 text-[11px] text-[#F5F5F7]"
                >
                  {state.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['seated', 'standing'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setStudioScene((prev) => ({ ...prev, room: { ...prev.room, posture: p } }))}
                    className={`rounded-lg border py-1.5 text-xs capitalize ${
                      studioScene.room.posture === p
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] font-semibold text-black'
                        : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6]'
                    }`}
                  >
                    {p} ({p === 'seated' ? '1.15m' : '1.65m'})
                  </button>
                ))}
              </div>
              <SliderField
                label="Room Width"
                value={studioScene.room.widthM}
                display={`${studioScene.room.widthM.toFixed(1)} m`}
                min={2.4}
                max={8.0}
                step={0.1}
                onChange={(v) => setStudioScene((prev) => ({ ...prev, room: { ...prev.room, widthM: v } }))}
              />
              <SliderField
                label="Ceiling Height"
                value={studioScene.room.heightM}
                display={`${studioScene.room.heightM.toFixed(1)} m`}
                min={2.2}
                max={4.6}
                step={0.1}
                onChange={(v) => setStudioScene((prev) => ({ ...prev, room: { ...prev.room, heightM: v } }))}
              />
              <SliderField
                label="Subject → Back Wall"
                value={studioScene.room.subjectToBackWallM}
                display={`${studioScene.room.subjectToBackWallM.toFixed(1)} m`}
                min={0.5}
                max={4.0}
                step={0.1}
                onChange={(v) =>
                  setStudioScene((prev) => ({ ...prev, room: { ...prev.room, subjectToBackWallM: v } }))
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Wall Color</span>
                  <input
                    type="color"
                    value={studioScene.room.wallColor}
                    onChange={(e) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        room: {
                          ...prev.room,
                          wallColor: e.target.value,
                          wallAlbedo: hexToAlbedo(e.target.value),
                        },
                      }))
                    }
                    className="h-9 w-full cursor-pointer rounded-lg border border-[#2C2C2E] bg-[#111114] p-0.5"
                  />
                </label>
                <label className="block">
                  <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Ceiling Color</span>
                  <input
                    type="color"
                    value={studioScene.room.ceilingColor}
                    onChange={(e) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        room: {
                          ...prev.room,
                          ceilingColor: e.target.value,
                          ceilingAlbedo: hexToAlbedo(e.target.value),
                        },
                      }))
                    }
                    className="h-9 w-full cursor-pointer rounded-lg border border-[#2C2C2E] bg-[#111114] p-0.5"
                  />
                </label>
              </div>
              <label className="block">
                <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Wall Surface / Clutter</span>
                <select
                  value={studioScene.room.wallClutter}
                  onChange={(e) =>
                    setStudioScene((prev) => ({
                      ...prev,
                      room: { ...prev.room, wallClutter: e.target.value as WallClutter },
                    }))
                  }
                  className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                >
                  {(Object.keys(CLUTTER_LABELS) as WallClutter[]).map((c) => (
                    <option key={c} value={c}>
                      {CLUTTER_LABELS[c].label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-mono-tech mb-1 block text-[9px] uppercase text-[#6E6E73]">Ceiling Surface</span>
                <select
                  value={studioScene.room.ceilingClutter}
                  onChange={(e) =>
                    setStudioScene((prev) => ({
                      ...prev,
                      room: { ...prev.room, ceilingClutter: e.target.value as WallClutter },
                    }))
                  }
                  className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2 py-1.5 text-xs text-[#F5F5F7]"
                >
                  {(Object.keys(CLUTTER_LABELS) as WallClutter[]).map((c) => (
                    <option key={c} value={c}>
                      {CLUTTER_LABELS[c].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}

          {/* Camera */}
          {ctrlTab === 'camera' ? (
            <div className="space-y-3.5">
              <h2 className="text-sm font-semibold text-[#F5F5F7]">Camera & Exposure</h2>
              <div>
                <span className="font-mono-tech mb-1.5 block text-[9px] uppercase text-[#6E6E73]">
                  Your Lenses (Quick Switch)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[24, 35, 40, 50, 70].map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      onClick={() =>
                        setStudioScene((prev) => ({
                          ...prev,
                          camera: { ...prev.camera, focalLengthMm: fl },
                        }))
                      }
                      className={`font-mono-tech rounded-lg border px-2.5 py-1 text-xs ${
                        studioScene.camera.focalLengthMm === fl
                          ? 'border-[#F5F5F7] bg-[#F5F5F7] font-semibold text-black'
                          : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6]'
                      }`}
                    >
                      {fl}mm
                    </button>
                  ))}
                </div>
              </div>
              <SliderField
                label="Aperture (f-stop)"
                value={studioScene.camera.aperture}
                display={`f/${studioScene.camera.aperture.toFixed(1).replace('.0', '')}`}
                min={2.0}
                max={11}
                step={0.5}
                onChange={(v) =>
                  setStudioScene((prev) => ({ ...prev, camera: { ...prev.camera, aperture: v } }))
                }
              />
              <div>
                <span className="font-mono-tech mb-1.5 block text-[9px] uppercase text-[#6E6E73]">ISO</span>
                <div className="flex flex-wrap gap-1.5">
                  {[100, 200, 400, 800, 1600].map((iso) => (
                    <button
                      key={iso}
                      type="button"
                      onClick={() =>
                        setStudioScene((prev) => ({ ...prev, camera: { ...prev.camera, iso } }))
                      }
                      className={`font-mono-tech rounded-lg border px-2.5 py-1 text-xs ${
                        studioScene.camera.iso === iso
                          ? 'border-[#F5F5F7] bg-[#F5F5F7] font-semibold text-black'
                          : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6]'
                      }`}
                    >
                      {iso}
                    </button>
                  ))}
                </div>
              </div>
              <p className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-3 text-[11px] leading-relaxed text-[#A1A1A6]">
                {evaluation.cameraLensDofHint}
              </p>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Save custom preset modal */}
      {saveOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setSaveOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#2C2C2E] bg-[#111114] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[#F5F5F7]">Save Custom Preset</h3>
            <p className="mt-0.5 text-xs text-[#A1A1A6]">
              Stores all light angles, gels, room dimensions, and camera settings locally on this device.
            </p>
            <div className="mt-3 space-y-2.5">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name"
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#0A0A0C] px-3 py-2 text-xs text-[#F5F5F7] focus:outline-none"
              />
              <textarea
                value={presetNote}
                onChange={(e) => setPresetNote(e.target.value)}
                placeholder="Notes (optional — e.g. worked great with kids by living room window)"
                rows={3}
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#0A0A0C] px-3 py-2 text-xs text-[#F5F5F7] focus:outline-none"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveOpen(false)}
                className="rounded-lg border border-[#2C2C2E] px-3 py-1.5 text-xs text-[#A1A1A6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  saveCustomPreset(presetName, presetNote);
                  setSaveOpen(false);
                }}
                className="rounded-lg bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-semibold text-black"
              >
                Save Preset
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
