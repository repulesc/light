import { useEffect, useMemo, useRef, useState } from 'react';
import { MoreHorizontal, Save } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { GEL_LIST, MODIFIER_LIST, STROBE_UNIT_LIST, STROBE_UNITS } from '../data/gear';
import { getRoomDisplayName, getSetupText } from '../data/localize';
import { hexToAlbedo } from '../data/rooms';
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
      <div className="mb-0.5 flex items-center justify-between text-[13px]">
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
    locale,
    t,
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
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [presetNote, setPresetNote] = useState('');

  // If user turns off Reflector in My Kit while reflector tab is selected, switch cleanly to Key A.
  useEffect(() => {
    if (ctrlTab === 'reflector' && !state.kit.hasReflectorBoard) {
      setCtrlTab('a');
    }
  }, [ctrlTab, state.kit.hasReflectorBoard]);

  const setupRef = activeSetupId ? SETUP_BY_ID[activeSetupId] : undefined;
  const evaluation = useMemo(
    () => evaluateScene(studioScene, state.kit, setupRef),
    [studioScene, state.kit, setupRef],
  );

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

  const availableTabs: Array<{ id: ControlTab; label: string }> = [
    { id: 'a', label: t.studio.tabKeyA },
    { id: 'b', label: t.studio.tabLightB },
    ...(state.kit.hasReflectorBoard ? [{ id: 'reflector' as const, label: t.studio.tabReflector }] : []),
    { id: 'window', label: t.studio.tabWindow },
    { id: 'room', label: t.studio.tabRoom },
    { id: 'camera', label: t.studio.tabCam },
  ];

  // Filter preset dropdown cleanly to respect user's reflector setting
  const dropdownSetups = LIGHTING_SETUPS.filter(
    (s) => !s.requiresReflector || state.kit.hasReflectorBoard,
  );

  return (
    <main className="flex min-h-dvh flex-col bg-[#000000] pb-[calc(60px+env(safe-area-inset-bottom,0px))] lg:h-dvh lg:min-h-0 lg:grid lg:grid-cols-[1fr_360px]">
      {/* Main 3D Stage */}
      <div className="flex min-w-0 flex-col lg:overflow-hidden">
        {/* Ultra-minimal 1-row top bar: Preset selector + Save ONLY */}
        <header className="pt-safe flex shrink-0 items-center gap-2 border-b border-[#1C1C1E] bg-[#000000] px-3 py-2 md:px-4">
          <select
            value={activeSetupId ?? ''}
            onChange={(e) => {
              if (e.target.value) openSetupInStudio(e.target.value, false);
            }}
            aria-label={t.studio.presetAria}
            className="h-[38px] min-w-0 flex-1 truncate rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3 text-[13.5px] font-medium text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none"
          >
            <option value="" disabled>
              {t.studio.customScene}
            </option>
            {dropdownSetups.map((s) => (
              <option key={s.id} value={s.id}>
                {getSetupText(s, locale).name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              const baseName = setupRef ? getSetupText(setupRef, locale).name : t.studio.customScene;
              setPresetName(`${baseName} (${t.studio.modSuffix})`);
              setPresetNote('');
              setSaveOpen(true);
            }}
            className="inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3 text-[13px] font-medium text-[#F5F5F7] hover:border-[#6E6E73]"
          >
            <Save className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">{t.studio.save}</span>
          </button>
        </header>

        {/* Clean 3D Canvas */}
        <div
          className="relative h-[380px] w-full shrink-0 bg-[#050507] sm:h-[420px] lg:h-auto lg:min-h-[360px] lg:flex-1"
          onClick={() => {
            if (viewMenuOpen) setViewMenuOpen(false);
          }}
        >
          <div ref={canvasWrapRef} className="absolute inset-0 h-full w-full" />

          {/* Top-left floating Room | Camera pill (+ PiP pill on desktop) */}
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <div className="flex rounded-full border border-white/15 bg-black/70 p-0.5 text-[12px] backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewMode('room')}
                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                  viewMode === 'room' ? 'bg-[#F5F5F7] text-[#000000]' : 'text-[#D1D1D6] hover:text-white'
                }`}
              >
                {t.studio.room}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('camera')}
                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                  viewMode === 'camera' ? 'bg-[#F5F5F7] text-[#000000]' : 'text-[#D1D1D6] hover:text-white'
                }`}
              >
                {t.studio.camera} · {studioScene.camera.focalLengthMm}mm
              </button>
            </div>

            {viewMode === 'room' ? (
              <button
                type="button"
                onClick={() => setShowPip((v) => !v)}
                className={`hidden rounded-full border px-2.5 py-1 text-[11.5px] font-medium backdrop-blur-md lg:inline-flex ${
                  showPip
                    ? 'border-white/30 bg-black/70 text-[#F5F5F7]'
                    : 'border-white/10 bg-black/50 text-[#A1A1A6]'
                }`}
              >
                {t.studio.pip}
              </button>
            ) : null}
          </div>

          {/* Top-right single "..." View popover */}
          <div className="absolute right-3 top-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setViewMenuOpen((v) => !v);
              }}
              aria-label={t.studio.viewMenu}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/70 text-[#F5F5F7] backdrop-blur-md hover:border-white/30"
            >
              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {viewMenuOpen ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-1.5 w-44 divide-y divide-[#1C1C1E] overflow-hidden rounded-[10px] border border-[#2C2C2E] bg-[#0A0A0C]/95 text-[13px] shadow-2xl backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => setStudioScene((prev) => ({ ...prev, glasses: !prev.glasses }))}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[#F5F5F7] hover:bg-[#141418]"
                >
                  <span>{t.studio.glasses}</span>
                  <span className={`font-mono-tech text-[11px] ${studioScene.glasses ? 'text-[#5CC994]' : 'text-[#6E6E73]'}`}>
                    {studioScene.glasses ? t.studio.on : t.studio.off}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowOverlays((v) => !v)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[#F5F5F7] hover:bg-[#141418]"
                >
                  <span>{t.studio.guides}</span>
                  <span className={`font-mono-tech text-[11px] ${showOverlays ? 'text-[#5CC994]' : 'text-[#6E6E73]'}`}>
                    {showOverlays ? t.studio.on : t.studio.off}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('room');
                    sceneRef.current?.resetOrbit();
                    setViewMenuOpen(false);
                  }}
                  className="flex w-full items-center px-3.5 py-2.5 text-left text-[#A1A1A6] hover:bg-[#141418] hover:text-[#F5F5F7]"
                >
                  {t.studio.resetOrbit}
                </button>
              </div>
            ) : null}
          </div>

          {/* Quiet PiP caption on wide screens */}
          {viewMode === 'room' && showPip ? (
            <div className="font-mono-tech pointer-events-none absolute bottom-[22px] right-[24px] hidden rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-[#F5F5F7] lg:block">
              {studioScene.camera.focalLengthMm}mm · f/{studioScene.camera.aperture}
            </div>
          ) : null}
        </div>

        {/* Calm hairline Telemetry bar */}
        <TelemetryHud evaluation={evaluation} glassesOn={studioScene.glasses} />
      </div>

      {/* Right Control Rail (Desktop) / Below-HUD Controls (Mobile) */}
      <aside className="thin-scroll flex flex-col border-t border-[#1C1C1E] bg-[#000000] lg:h-full lg:overflow-y-auto lg:border-l lg:border-t-0">
        {/* Clean segmented tab bar */}
        <div className="scroll-rail sticky top-0 z-10 flex shrink-0 items-stretch overflow-x-auto border-b border-[#1C1C1E] bg-[#000000]">
          {availableTabs.map((tab) => {
            const active = ctrlTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCtrlTab(tab.id)}
                className={`relative flex-1 shrink-0 whitespace-nowrap px-1.5 py-2.5 text-center text-[11.5px] font-medium transition-colors ${
                  active ? 'text-[#F5F5F7]' : 'text-[#6E6E73] hover:text-[#A1A1A6]'
                }`}
              >
                {tab.label}
                {active ? (
                  <span className="absolute inset-x-1.5 bottom-0 h-[1px] bg-[#F5F5F7]" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 px-4 py-4">
          {activeLight ? (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[15px] font-medium text-[#F5F5F7]">
                    {t.studio.lightTitle(activeLight.id, STROBE_UNITS[activeLight.unitId].shortName)}
                  </h2>
                  {activeLightEval?.enabled ? (
                    <p className="font-mono-tech text-[11.5px] text-[#A1A1A6]">
                      {t.softnessLabels[activeLightEval.softnessBand]} ({Math.round(activeLightEval.apparentAngleDeg)}°) · {activeLightEval.exposure.powerLabel}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => updateLight(activeLight.id, { enabled: !activeLight.enabled })}
                  className={`h-[32px] rounded-full border px-3.5 text-[12px] font-medium ${
                    activeLight.enabled
                      ? 'border-[#5CC994] bg-[#102119] text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-transparent text-[#6E6E73]'
                  }`}
                >
                  {activeLight.enabled ? t.studio.on : t.studio.off}
                </button>
              </div>

              {activeLight.enabled ? (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.unit}</span>
                      <select
                        value={activeLight.unitId}
                        onChange={(e) => updateLight(activeLight.id, { unitId: e.target.value as LightSourceConfig['unitId'] })}
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                      >
                        {STROBE_UNIT_LIST.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.shortName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.role}</span>
                      <select
                        value={activeLight.role}
                        onChange={(e) => updateLight(activeLight.id, { role: e.target.value as LightSourceConfig['role'] })}
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                      >
                        <option value="key">{t.studio.roleKey}</option>
                        <option value="fill">{t.studio.roleFill}</option>
                        <option value="rim">{t.studio.roleRim}</option>
                        <option value="background">{t.studio.roleBg}</option>
                        <option value="accent">{t.studio.roleAccent}</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.mount}</span>
                      <select
                        value={activeLight.mount}
                        onChange={(e) => updateLight(activeLight.id, { mount: e.target.value as LightSourceConfig['mount'] })}
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                      >
                        <option value="stand">{t.studio.mountStand}</option>
                        <option value="shelf-table">{t.studio.mountShelf}</option>
                        <option value="on-camera">{t.studio.mountCamera}</option>
                        <option value="floor">{t.studio.mountFloor}</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.bounceTarget}</span>
                      <select
                        value={activeLight.bounceTarget}
                        onChange={(e) => updateLight(activeLight.id, { bounceTarget: e.target.value as BounceTarget })}
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                      >
                        {(Object.keys(t.bounceLabels) as BounceTarget[]).map((b) => (
                          <option key={b} value={b}>
                            {t.bounceLabels[b]}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block">
                    <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.modifier}</span>
                    <select
                      value={activeLight.modifier}
                      onChange={(e) => updateLight(activeLight.id, { modifier: e.target.value as LightSourceConfig['modifier'] })}
                      className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                    >
                      {MODIFIER_LIST.map((m) => (
                        <option key={m.id} value={m.id}>
                          {t.modifierLabels[m.id]} (−{m.lightLossEv} EV)
                        </option>
                      ))}
                    </select>
                  </label>

                  <div>
                    <span className="mb-2 block text-[12px] text-[#6E6E73]">
                      {t.studio.gel}: <span className="text-[#D1D1D6]">{t.gelLabels[activeLight.gel]}</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {GEL_LIST.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => updateLight(activeLight.id, { gel: g.id })}
                          title={t.gelLabels[g.id]}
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
                        label={t.studio.azimuth}
                        value={activeLight.azimuthDeg}
                        display={`${activeLight.azimuthDeg}°`}
                        min={-180}
                        max={180}
                        step={2}
                        onChange={(v) => updateLight(activeLight.id, { azimuthDeg: v })}
                      />
                      <SliderField
                        label={t.studio.elevation}
                        value={activeLight.elevationDeg}
                        display={`${activeLight.elevationDeg > 0 ? '+' : ''}${activeLight.elevationDeg}°`}
                        min={-40}
                        max={80}
                        step={2}
                        onChange={(v) => updateLight(activeLight.id, { elevationDeg: v })}
                      />
                      <SliderField
                        label={t.studio.distance}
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
                        label={t.studio.bounceShift}
                        value={activeLight.bounceAimOffsetM}
                        display={`${activeLight.bounceAimOffsetM >= 0 ? '+' : ''}${activeLight.bounceAimOffsetM.toFixed(1)} m`}
                        min={-1.2}
                        max={1.5}
                        step={0.1}
                        onChange={(v) => updateLight(activeLight.id, { bounceAimOffsetM: v })}
                      />
                      <SliderField
                        label={t.studio.zoomHead}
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
                      label={t.studio.feather}
                      value={activeLight.featherDeg}
                      display={`${activeLight.featherDeg}°`}
                      min={0}
                      max={50}
                      step={2}
                      onChange={(v) => updateLight(activeLight.id, { featherDeg: v })}
                    />
                  )}

                  <SliderField
                    label={t.studio.relPower}
                    value={activeLight.powerOffsetEv}
                    display={`${activeLight.powerOffsetEv > 0 ? '+' : ''}${activeLight.powerOffsetEv.toFixed(1)} EV`}
                    min={-3.5}
                    max={2.0}
                    step={0.1}
                    onChange={(v) => updateLight(activeLight.id, { powerOffsetEv: v })}
                  />
                </div>
              ) : (
                <p className="text-[13.5px] leading-relaxed text-[#6E6E73]">
                  {t.studio.lightOffHint}
                </p>
              )}
            </>
          ) : null}

          {ctrlTab === 'reflector' && state.kit.hasReflectorBoard ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-medium text-[#F5F5F7]">{t.studio.reflTitle}</h2>
                <button
                  type="button"
                  onClick={() =>
                    setStudioScene((prev) => ({
                      ...prev,
                      reflector: { ...prev.reflector, enabled: !prev.reflector.enabled },
                    }))
                  }
                  className={`h-[32px] rounded-full border px-3.5 text-[12px] font-medium ${
                    studioScene.reflector.enabled
                      ? 'border-[#5CC994] bg-[#102119] text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-transparent text-[#6E6E73]'
                  }`}
                >
                  {studioScene.reflector.enabled ? t.studio.on : t.studio.off}
                </button>
              </div>
              {studioScene.reflector.enabled ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {(['white', 'silver', 'gold', 'black-negative'] as ReflectorType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() =>
                          setStudioScene((prev) => ({ ...prev, reflector: { ...prev.reflector, type } }))
                        }
                        className={`h-[36px] rounded-[8px] border text-[12.5px] font-medium ${
                          studioScene.reflector.type === type
                            ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                            : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                        }`}
                      >
                        {t.studio.reflTypes[type]}
                      </button>
                    ))}
                  </div>
                  <label className="block">
                    <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.reflPlacement}</span>
                    <select
                      value={studioScene.reflector.placement}
                      onChange={(e) =>
                        setStudioScene((prev) => ({
                          ...prev,
                          reflector: { ...prev.reflector, placement: e.target.value as ReflectorPlacement },
                        }))
                      }
                      className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                    >
                      <option value="opposite-key">{t.studio.reflPlacements['opposite-key']}</option>
                      <option value="clamshell-below">{t.studio.reflPlacements['clamshell-below']}</option>
                      <option value="camera-left">{t.studio.reflPlacements['camera-left']}</option>
                      <option value="camera-right">{t.studio.reflPlacements['camera-right']}</option>
                    </select>
                  </label>
                  <SliderField
                    label={t.studio.reflDist}
                    value={studioScene.reflector.distanceM}
                    display={`${studioScene.reflector.distanceM.toFixed(2)} m`}
                    min={0.4}
                    max={1.6}
                    step={0.05}
                    onChange={(v) =>
                      setStudioScene((prev) => ({ ...prev, reflector: { ...prev.reflector, distanceM: v } }))
                    }
                  />
                </>
              ) : (
                <p className="text-[13.5px] text-[#6E6E73]">{t.studio.reflOffHint}</p>
              )}
            </div>
          ) : null}

          {ctrlTab === 'window' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-medium text-[#F5F5F7]">{t.studio.windowTitle}</h2>
                <button
                  type="button"
                  onClick={() =>
                    setStudioScene((prev) => ({
                      ...prev,
                      window: { ...prev.window, enabled: !prev.window.enabled },
                    }))
                  }
                  className={`h-[32px] rounded-full border px-3.5 text-[12px] font-medium ${
                    studioScene.window.enabled
                      ? 'border-[#5CC994] bg-[#102119] text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-transparent text-[#6E6E73]'
                  }`}
                >
                  {studioScene.window.enabled ? t.studio.on : t.studio.off}
                </button>
              </div>
              {studioScene.window.enabled ? (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.windowWall}</span>
                      <select
                        value={studioScene.window.wall}
                        onChange={(e) =>
                          setStudioScene((prev) => ({
                            ...prev,
                            window: { ...prev.window, wall: e.target.value as WindowWall },
                          }))
                        }
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                      >
                        <option value="left">{t.studio.wallLeft}</option>
                        <option value="right">{t.studio.wallRight}</option>
                        <option value="front">{t.studio.wallFront}</option>
                        <option value="back">{t.studio.wallBack}</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.windowSky}</span>
                      <select
                        value={studioScene.window.skyMode}
                        onChange={(e) =>
                          setStudioScene((prev) => ({
                            ...prev,
                            window: { ...prev.window, skyMode: e.target.value as WindowSkyMode },
                          }))
                        }
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                      >
                        <option value="overcast">{t.studio.skyOvercast}</option>
                        <option value="open-shade">{t.studio.skyShade}</option>
                        <option value="direct-sun">{t.studio.skySun}</option>
                      </select>
                    </label>
                  </div>
                  <SliderField
                    label={t.studio.windowWidth}
                    value={studioScene.window.widthM}
                    display={`${studioScene.window.widthM.toFixed(1)} m`}
                    min={0.6}
                    max={2.6}
                    step={0.1}
                    onChange={(v) => setStudioScene((prev) => ({ ...prev, window: { ...prev.window, widthM: v } }))}
                  />
                  <SliderField
                    label={t.studio.windowHeight}
                    value={studioScene.window.heightM}
                    display={`${studioScene.window.heightM.toFixed(1)} m`}
                    min={0.8}
                    max={2.2}
                    step={0.1}
                    onChange={(v) => setStudioScene((prev) => ({ ...prev, window: { ...prev.window, heightM: v } }))}
                  />
                  <SliderField
                    label={t.studio.windowBalance}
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
                <p className="text-[13.5px] leading-relaxed text-[#6E6E73]">{t.studio.windowOffHint}</p>
              )}
            </div>
          ) : null}

          {ctrlTab === 'room' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-medium text-[#F5F5F7]">{t.studio.roomTitle}</h2>
                <select
                  value={studioScene.room.id}
                  onChange={(e) => {
                    const picked = state.rooms.find((r) => r.id === e.target.value);
                    if (picked) setStudioScene((prev) => ({ ...prev, room: { ...picked } }));
                  }}
                  className="h-[34px] rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12.5px] text-[#F5F5F7]"
                >
                  {state.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {getRoomDisplayName(r, locale)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['seated', 'standing'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setStudioScene((prev) => ({ ...prev, room: { ...prev.room, posture: p } }))}
                    className={`h-[36px] rounded-[8px] border text-[12.5px] font-medium ${
                      studioScene.room.posture === p
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                    }`}
                  >
                    {p === 'seated' ? t.studio.seated : t.studio.standing}
                  </button>
                ))}
              </div>
              <SliderField
                label={t.studio.roomWidth}
                value={studioScene.room.widthM}
                display={`${studioScene.room.widthM.toFixed(1)} m`}
                min={2.4}
                max={8.0}
                step={0.1}
                onChange={(v) => setStudioScene((prev) => ({ ...prev, room: { ...prev.room, widthM: v } }))}
              />
              <SliderField
                label={t.studio.roomHeight}
                value={studioScene.room.heightM}
                display={`${studioScene.room.heightM.toFixed(1)} m`}
                min={2.2}
                max={4.6}
                step={0.1}
                onChange={(v) => setStudioScene((prev) => ({ ...prev, room: { ...prev.room, heightM: v } }))}
              />
              <SliderField
                label={t.studio.subjToWall}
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
                  <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.wallColor}</span>
                  <input
                    type="color"
                    value={studioScene.room.wallColor}
                    onChange={(e) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        room: { ...prev.room, wallColor: e.target.value, wallAlbedo: hexToAlbedo(e.target.value) },
                      }))
                    }
                    className="h-9 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.ceilColor}</span>
                  <input
                    type="color"
                    value={studioScene.room.ceilingColor}
                    onChange={(e) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        room: { ...prev.room, ceilingColor: e.target.value, ceilingAlbedo: hexToAlbedo(e.target.value) },
                      }))
                    }
                    className="h-9 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.studio.wallSurface}</span>
                <select
                  value={studioScene.room.wallClutter}
                  onChange={(e) =>
                    setStudioScene((prev) => ({
                      ...prev,
                      room: { ...prev.room, wallClutter: e.target.value as WallClutter },
                    }))
                  }
                  className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                >
                  {(Object.keys(t.clutterLabels) as WallClutter[]).map((c) => (
                    <option key={c} value={c}>
                      {t.clutterLabels[c]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}

          {ctrlTab === 'camera' ? (
            <div className="space-y-4">
              <h2 className="text-[15px] font-medium text-[#F5F5F7]">{t.studio.camTitle}</h2>
              <div>
                <span className="mb-2 block text-[12px] text-[#6E6E73]">{t.studio.lenses}</span>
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
                      className={`font-mono-tech h-[34px] rounded-[8px] border px-3 text-[12.5px] font-medium ${
                        studioScene.camera.focalLengthMm === fl
                          ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                          : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                      }`}
                    >
                      {fl}mm
                    </button>
                  ))}
                </div>
              </div>
              <SliderField
                label={t.studio.aperture}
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
                <span className="mb-2 block text-[12px] text-[#6E6E73]">{t.studio.iso}</span>
                <div className="flex flex-wrap gap-1.5">
                  {[100, 200, 400, 800, 1600].map((iso) => (
                    <button
                      key={iso}
                      type="button"
                      onClick={() =>
                        setStudioScene((prev) => ({ ...prev, camera: { ...prev.camera, iso } }))
                      }
                      className={`font-mono-tech h-[34px] rounded-[8px] border px-3 text-[12.5px] font-medium ${
                        studioScene.camera.iso === iso
                          ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                          : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                      }`}
                    >
                      {iso}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </aside>

      {saveOpen ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setSaveOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-[12px] border border-[#2C2C2E] bg-[#0A0A0C] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[16px] font-semibold text-[#F5F5F7]">{t.studio.saveModalTitle}</h3>
            <p className="mt-1 text-[13px] text-[#A1A1A6]">{t.studio.saveModalDesc}</p>
            <div className="mt-3.5 space-y-2.5">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder={t.studio.presetNamePlaceholder}
                className="h-[40px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#000000] px-3 text-[14px] text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none"
              />
              <textarea
                value={presetNote}
                onChange={(e) => setPresetNote(e.target.value)}
                placeholder={t.studio.presetNotePlaceholder}
                rows={3}
                className="w-full rounded-[8px] border border-[#2C2C2E] bg-[#000000] px-3 py-2 text-[14px] text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveOpen(false)}
                className="h-[36px] rounded-[8px] border border-[#2C2C2E] px-3.5 text-[13px] text-[#A1A1A6]"
              >
                {t.studio.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  saveCustomPreset(presetName, presetNote);
                  setSaveOpen(false);
                }}
                className="h-[36px] rounded-[8px] bg-[#F5F5F7] px-4 text-[13px] font-semibold text-[#000000]"
              >
                {t.studio.savePreset}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
