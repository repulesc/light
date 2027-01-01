import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, List, MoreHorizontal } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { GEL_LIST, MODIFIER_LIST, STROBE_UNIT_LIST, STROBE_UNITS } from '../data/gear';
import { getRoomDisplayName, getSetupText } from '../data/localize';
import { hexToAlbedo } from '../data/rooms';
import { SETUP_BY_ID } from '../data/setups';
import { evaluateScene } from '../lib/physics';
import { StudioScene } from '../three/StudioScene';
import type {
  BounceTarget,
  LightSourceConfig,
  ReflectorPlacement,
  ReflectorType,
  StrobeUnitCategory,
  WallClutter,
  WindowSkyMode,
  WindowWall,
} from '../types/lighting';
import { LocaleSwitch } from './LocaleSwitch';
import { getOrderedStudioSetups, PresetListPanel } from './PresetListPanel';
import { PresetPickerSheet } from './PresetPickerSheet';
import { TelemetryHud } from './TelemetryHud';

interface StudioViewProps {
  onBackToAtlas: () => void;
}

type AccordionKey = 'a' | 'b' | 'window' | 'reflector' | 'pose' | 'room' | 'camera';

const STROBE_CATS: StrobeUnitCategory[] = ['speedlight', 'portable', 'monolight', 'led', 'custom'];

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
        <span className="text-[#C7C7CC]">{label}</span>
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

function AccordionHeader({
  title,
  summary,
  open,
  onToggleOpen,
  enabled,
  onToggleEnabled,
  onLabel,
  offLabel,
}: {
  title: string;
  summary: string;
  open: boolean;
  onToggleOpen: () => void;
  enabled?: boolean;
  onToggleEnabled?: () => void;
  onLabel?: string;
  offLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#8E8E93] transition-transform ${open ? 'rotate-180' : ''}`}
          strokeWidth={1.6}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-medium text-[#F5F5F7]">{title}</div>
          <div className="font-mono-tech truncate text-[12px] text-[#8E8E93]">{summary}</div>
        </div>
      </button>

      {typeof enabled === 'boolean' && onToggleEnabled ? (
        <button
          type="button"
          onClick={onToggleEnabled}
          aria-pressed={enabled}
          className={`font-mono-tech h-[26px] shrink-0 rounded-full border px-2.5 text-[10.5px] font-medium transition-colors ${
            enabled
              ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
              : 'border-[#2C2C2E] bg-transparent text-[#8E8E93] hover:text-[#A1A1A6]'
          }`}
        >
          {enabled ? onLabel : offLabel}
        </button>
      ) : null}
    </div>
  );
}

export function StudioView({ onBackToAtlas }: StudioViewProps) {
  const {
    state,
    locale,
    t,
    studioScene,
    activeSetupId,
    studioSubjectFilter,
    openStudioPresetsTab,
    setOpenStudioPresetsTab,
    setStudioScene,
    openSetupInStudio,
    saveCustomPreset,
  } = useAppState();

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<StudioScene | null>(null);

  const [viewMode, setViewMode] = useState<'room' | 'camera'>('room');
  const [showOverlays, setShowOverlays] = useState(true);
  const [showPip, setShowPip] = useState(true);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [railTab, setRailTab] = useState<'controls' | 'presets'>(() =>
    openStudioPresetsTab ? 'presets' : 'controls',
  );
  const [myGearOnly, setMyGearOnly] = useState(true);
  const [scrollTrigger, setScrollTrigger] = useState(0);
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [presetNote, setPresetNote] = useState('');

  useEffect(() => {
    if (openStudioPresetsTab) {
      setRailTab('presets');
      setScrollTrigger((n) => n + 1);
      setOpenStudioPresetsTab(false);
    }
  }, [openStudioPresetsTab, setOpenStudioPresetsTab]);

  const [openSections, setOpenSections] = useState<Record<AccordionKey, boolean>>(() => ({
    a: studioScene.lights[0]?.enabled ?? true,
    b: studioScene.lights[1]?.enabled ?? false,
    window: studioScene.window.enabled,
    reflector: false,
    pose: false,
    room: false,
    camera: false,
  }));
  const [moreOpen, setMoreOpen] = useState<Record<string, boolean>>({});

  // Sync accordion expansion when switching presets
  useEffect(() => {
    setOpenSections((prev) => ({
      a: studioScene.lights[0]?.enabled ?? false,
      b: studioScene.lights[1]?.enabled ?? false,
      window: studioScene.window.enabled,
      reflector: studioScene.reflector.enabled && state.kit.hasReflectorBoard,
      pose: prev.pose,
      room: false,
      camera: false,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSetupId]);

  const toggleSection = (key: AccordionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const visibleSetups = useMemo(
    () => getOrderedStudioSetups(state.kit, myGearOnly, studioSubjectFilter).ordered,
    [state.kit, myGearOnly, studioSubjectFilter],
  );

  const activeIndex = activeSetupId ? visibleSetups.findIndex((s) => s.id === activeSetupId) : -1;
  const stepSetup = (delta: -1 | 1) => {
    if (visibleSetups.length === 0) return;
    const base = activeIndex >= 0 ? activeIndex : delta > 0 ? -1 : 0;
    const nextIdx = (base + delta + visibleSetups.length) % visibleSetups.length;
    openSetupInStudio(visibleSetups[nextIdx].id, false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pickerOpen || saveOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepSetup(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepSetup(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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

  const renderLightSection = (light: LightSourceConfig) => {
    const key = light.id as AccordionKey;
    const ev = evaluation.lights.find((l) => l.lightId === light.id) ?? null;
    const isOpen = openSections[key];
    const extraOpen = Boolean(moreOpen[light.id]);
    const summary = light.enabled && ev
      ? `${t.softnessLabels[ev.softnessBand]} ${Math.round(ev.apparentAngleDeg)}° · ${t.modifierLabels[light.modifier]} · ${ev.exposure.powerLabel}`
      : t.studio.off;

    return (
      <section key={light.id}>
        <AccordionHeader
          title={t.studio.lightTitle(light.id, (STROBE_UNITS[light.unitId] ?? STROBE_UNITS.custom).shortName)}
          summary={summary}
          open={isOpen}
          onToggleOpen={() => toggleSection(key)}
          enabled={light.enabled}
          onToggleEnabled={() => {
            const next = !light.enabled;
            updateLight(light.id, { enabled: next });
            setOpenSections((prev) => ({ ...prev, [key]: next }));
          }}
          onLabel={t.studio.on}
          offLabel={t.studio.off}
        />

        {isOpen ? (
          <div className="space-y-3.5 px-4 pb-4 pt-0.5">
            {light.enabled ? (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[12px] text-[#8E8E93]">
                      {t.studio.bounceTarget}
                    </span>
                    <select
                      value={light.bounceTarget}
                      onChange={(e) =>
                        updateLight(light.id, { bounceTarget: e.target.value as BounceTarget })
                      }
                      className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12.5px] text-[#F5F5F7]"
                    >
                      {(Object.keys(t.bounceLabels) as BounceTarget[]).map((b) => (
                        <option key={b} value={b}>
                          {t.bounceLabels[b]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[12px] text-[#8E8E93]">
                      {t.studio.modifier}
                    </span>
                    <select
                      value={light.modifier}
                      onChange={(e) =>
                        updateLight(light.id, {
                          modifier: e.target.value as LightSourceConfig['modifier'],
                        })
                      }
                      className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12.5px] text-[#F5F5F7]"
                    >
                      {MODIFIER_LIST.map((m) => (
                        <option key={m.id} value={m.id}>
                          {t.modifierLabels[m.id]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {light.mount !== 'on-camera' ? (
                  <>
                    <SliderField
                      label={t.studio.azimuth}
                      value={light.azimuthDeg}
                      display={`${light.azimuthDeg}°`}
                      min={-180}
                      max={180}
                      step={2}
                      onChange={(v) => updateLight(light.id, { azimuthDeg: v })}
                    />
                    <SliderField
                      label={t.studio.elevation}
                      value={light.elevationDeg}
                      display={`${light.elevationDeg > 0 ? '+' : ''}${light.elevationDeg}°`}
                      min={-40}
                      max={80}
                      step={2}
                      onChange={(v) => updateLight(light.id, { elevationDeg: v })}
                    />
                    <SliderField
                      label={t.studio.distance}
                      value={light.distanceM}
                      display={`${light.distanceM.toFixed(2)} m`}
                      min={0.45}
                      max={3.0}
                      step={0.05}
                      onChange={(v) => updateLight(light.id, { distanceM: v })}
                    />
                  </>
                ) : null}

                {light.bounceTarget !== 'none' ? (
                  <SliderField
                    label={t.studio.bounceShift}
                    value={light.bounceAimOffsetM}
                    display={`${light.bounceAimOffsetM >= 0 ? '+' : ''}${light.bounceAimOffsetM.toFixed(1)} m`}
                    min={-1.2}
                    max={1.5}
                    step={0.1}
                    onChange={(v) => updateLight(light.id, { bounceAimOffsetM: v })}
                  />
                ) : null}

                <SliderField
                  label={t.studio.relPower}
                  value={light.powerOffsetEv}
                  display={`${light.powerOffsetEv > 0 ? '+' : ''}${light.powerOffsetEv.toFixed(1)} EV`}
                  min={-3.5}
                  max={2.0}
                  step={0.1}
                  onChange={(v) => updateLight(light.id, { powerOffsetEv: v })}
                />

                {/* Quiet progressive disclosure for secondary hardware parameters */}
                <button
                  type="button"
                  onClick={() =>
                    setMoreOpen((prev) => ({ ...prev, [light.id]: !prev[light.id] }))
                  }
                  className="flex w-full items-center justify-between border-t border-[#1C1C1E] pt-2.5 text-[12px] text-[#8E8E93] hover:text-[#D1D1D6]"
                >
                  <span>{extraOpen ? t.studio.lessControls : t.studio.moreControls}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${extraOpen ? 'rotate-180' : ''}`}
                    strokeWidth={1.5}
                  />
                </button>

                {extraOpen ? (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="mb-1 block text-[12px] text-[#8E8E93]">
                          {t.studio.unit}
                        </span>
                        <select
                          value={light.unitId}
                          onChange={(e) =>
                            updateLight(light.id, {
                              unitId: e.target.value as LightSourceConfig['unitId'],
                            })
                          }
                          className="h-[34px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2 text-[12.5px] text-[#F5F5F7]"
                        >
                          {STROBE_CATS.map((cat) => (
                            <optgroup key={cat} label={t.kit.strobeGroups[cat]}>
                              {STROBE_UNIT_LIST.filter((u) => u.category === cat).map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.shortName}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[12px] text-[#8E8E93]">
                          {t.studio.role}
                        </span>
                        <select
                          value={light.role}
                          onChange={(e) =>
                            updateLight(light.id, {
                              role: e.target.value as LightSourceConfig['role'],
                            })
                          }
                          className="h-[34px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2 text-[12.5px] text-[#F5F5F7]"
                        >
                          <option value="key">{t.studio.roleKey}</option>
                          <option value="fill">{t.studio.roleFill}</option>
                          <option value="rim">{t.studio.roleRim}</option>
                          <option value="background">{t.studio.roleBg}</option>
                          <option value="accent">{t.studio.roleAccent}</option>
                        </select>
                      </label>
                    </div>

                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#8E8E93]">
                        {t.studio.mount}
                      </span>
                      <select
                        value={light.mount}
                        onChange={(e) =>
                          updateLight(light.id, {
                            mount: e.target.value as LightSourceConfig['mount'],
                          })
                        }
                        className="h-[34px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2 text-[12.5px] text-[#F5F5F7]"
                      >
                        <option value="stand">{t.studio.mountStand}</option>
                        <option value="shelf-table">{t.studio.mountShelf}</option>
                        <option value="on-camera">{t.studio.mountCamera}</option>
                        <option value="floor">{t.studio.mountFloor}</option>
                      </select>
                    </label>

                    <div>
                      <span className="mb-1.5 block text-[12px] text-[#8E8E93]">
                        {t.studio.gel}:{' '}
                        <span className="text-[#D1D1D6]">{t.gelLabels[light.gel]}</span>
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {GEL_LIST.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => updateLight(light.id, { gel: g.id })}
                            title={t.gelLabels[g.id]}
                            className={`h-5 w-5 rounded-full border-2 transition-transform ${
                              light.gel === g.id
                                ? 'scale-110 border-white'
                                : 'border-white/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: g.hex }}
                          />
                        ))}
                      </div>
                    </div>

                    {light.bounceTarget !== 'none' ? (
                      <SliderField
                        label={t.studio.zoomHead}
                        value={light.zoomMm}
                        display={`${light.zoomMm} mm`}
                        min={24}
                        max={105}
                        step={1}
                        onChange={(v) => updateLight(light.id, { zoomMm: v })}
                      />
                    ) : (
                      <SliderField
                        label={t.studio.feather}
                        value={light.featherDeg}
                        display={`${light.featherDeg}°`}
                        min={0}
                        max={50}
                        step={2}
                        onChange={(v) => updateLight(light.id, { featherDeg: v })}
                      />
                    )}
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-[12.5px] leading-relaxed text-[#8E8E93]">
                {t.studio.lightOffHint}
              </p>
            )}
          </div>
        ) : null}
      </section>
    );
  };

  const presetLabel = setupRef ? getSetupText(setupRef, locale).name : t.studio.customScene;

  const winSummary = studioScene.window.enabled
    ? `${studioScene.window.wall === 'left' ? t.studio.wallLeft : studioScene.window.wall === 'right' ? t.studio.wallRight : studioScene.window.wall === 'front' ? t.studio.wallFront : t.studio.wallBack} · ${studioScene.window.widthM.toFixed(1)} m`
    : t.studio.off;

  const roomSummary = `${getRoomDisplayName(studioScene.room, locale)} · ${studioScene.room.heightM.toFixed(1)} m`;
  const camSummary = `${studioScene.camera.focalLengthMm} mm · f/${studioScene.camera.aperture.toFixed(1).replace('.0', '')} · ISO ${studioScene.camera.iso}`;

  const pose = studioScene.headPose ?? { yawDeg: 0, pitchDeg: 0, rollDeg: 0 };
  const poseSummary = `${pose.yawDeg >= 0 ? `+${pose.yawDeg}` : pose.yawDeg}° / ${pose.pitchDeg >= 0 ? `+${pose.pitchDeg}` : pose.pitchDeg}°`;

  return (
    <main className="flex min-h-dvh flex-col bg-[#000000] pb-[calc(60px+env(safe-area-inset-bottom,0px))] lg:grid lg:h-dvh lg:min-h-0 lg:grid-cols-[1fr_368px]">
      {/* Main 3D Stage */}
      <div className="flex min-w-0 flex-col lg:overflow-hidden">
        {/* Compact top bar: ← Back, < | Title idx List | > pager, Save, EN/HU */}
        <header className="pt-safe flex shrink-0 items-center gap-2 border-b border-[#1C1C1E] bg-[#000000] px-3 py-2 md:px-4">
          <button
            type="button"
            onClick={onBackToAtlas}
            aria-label={t.studio.backToAtlas}
            className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] text-[#D1D1D6] hover:border-[#8E8E93] hover:text-[#F5F5F7]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <div className="flex min-w-0 max-w-[460px] flex-1 items-center overflow-hidden rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C]">
            <button
              type="button"
              onClick={() => stepSetup(-1)}
              aria-label={t.studio.prevSetup}
              className="flex h-[36px] w-[32px] shrink-0 items-center justify-center border-r border-[#1C1C1E] text-[#A1A1A6] hover:bg-[#141418] hover:text-[#F5F5F7]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setRailTab((prev) => {
                    const next = prev === 'presets' ? 'controls' : 'presets';
                    if (next === 'presets') setScrollTrigger((n) => n + 1);
                    return next;
                  });
                } else {
                  setPickerOpen(true);
                }
              }}
              aria-label={t.studio.presetAria}
              className="flex h-[36px] min-w-0 flex-1 items-center justify-between gap-2 px-3 text-left transition-colors hover:bg-[#141418]"
            >
              <span className="truncate text-[13.5px] font-medium text-[#F5F5F7]">
                {presetLabel}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {activeIndex >= 0 ? (
                  <span className="font-mono-tech hidden text-[11.5px] text-[#8E8E93] sm:inline">
                    {String(activeIndex + 1).padStart(2, '0')}/{visibleSetups.length}
                  </span>
                ) : null}
                <List className="h-3.5 w-3.5 text-[#8E8E93]" strokeWidth={1.6} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => stepSetup(1)}
              aria-label={t.studio.nextSetup}
              className="flex h-[36px] w-[32px] shrink-0 items-center justify-center border-l border-[#1C1C1E] text-[#A1A1A6] hover:bg-[#141418] hover:text-[#F5F5F7]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setPresetName(`${presetLabel} (${t.studio.modSuffix})`);
                setPresetNote('');
                setSaveOpen(true);
              }}
              className="inline-flex h-[36px] shrink-0 items-center rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3 text-[13px] font-medium text-[#F5F5F7] hover:border-[#8E8E93]"
            >
              {t.studio.save}
            </button>
            <LocaleSwitch />
          </div>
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
                  viewMode === 'room'
                    ? 'bg-[#F5F5F7] text-[#000000]'
                    : 'text-[#D1D1D6] hover:text-white'
                }`}
              >
                {t.studio.room}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('camera')}
                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                  viewMode === 'camera'
                    ? 'bg-[#F5F5F7] text-[#000000]'
                    : 'text-[#D1D1D6] hover:text-white'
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

          {/* Top-right single "..." View popover (Guides & Reset Orbit only) */}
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
                  onClick={() => setShowOverlays((v) => !v)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[#F5F5F7] hover:bg-[#141418]"
                >
                  <span>{t.studio.guides}</span>
                  <span
                    className={`font-mono-tech text-[11px] ${
                      showOverlays ? 'text-[#5CC994]' : 'text-[#8E8E93]'
                    }`}
                  >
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

          {viewMode === 'room' && showPip ? (
            <div className="font-mono-tech pointer-events-none absolute bottom-[22px] right-[24px] hidden rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-[#F5F5F7] lg:block">
              {studioScene.camera.focalLengthMm}mm · f/{studioScene.camera.aperture}
            </div>
          ) : null}
        </div>

        <TelemetryHud evaluation={evaluation} />
      </div>

      {/* Right Sidebar: Hairline 2-tab rail on desktop (Controls | Presets); Controls accordion on mobile */}
      <aside className="flex flex-col border-t border-[#1C1C1E] bg-[#000000] lg:h-full lg:min-h-0 lg:overflow-hidden lg:border-l lg:border-t-0">
        <div
          role="tablist"
          aria-label="Studio panel"
          className="hidden shrink-0 grid-cols-2 border-b border-[#1C1C1E] lg:grid"
        >
          <button
            type="button"
            role="tab"
            aria-selected={railTab === 'controls'}
            onClick={() => setRailTab('controls')}
            className={`relative py-3 text-[12.5px] font-medium transition-colors ${
              railTab === 'controls' ? 'text-[#F5F5F7]' : 'text-[#8E8E93] hover:text-[#D1D1D6]'
            }`}
          >
            {t.studio.tabControls}
            {railTab === 'controls' ? (
              <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#F5F5F7]" aria-hidden="true" />
            ) : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={railTab === 'presets'}
            onClick={() => {
              setRailTab('presets');
              setScrollTrigger((n) => n + 1);
            }}
            className={`relative inline-flex items-center justify-center gap-1.5 py-3 text-[12.5px] font-medium transition-colors ${
              railTab === 'presets' ? 'text-[#F5F5F7]' : 'text-[#8E8E93] hover:text-[#D1D1D6]'
            }`}
          >
            <span>{t.studio.tabPresets}</span>
            <span className="font-mono-tech text-[11px] text-[#6E6E73]">
              {visibleSetups.length}
            </span>
            {studioSubjectFilter ? (
              <span className="h-1.5 w-1.5 rounded-full bg-[#5CC994]" aria-hidden="true" />
            ) : null}
            {railTab === 'presets' ? (
              <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#F5F5F7]" aria-hidden="true" />
            ) : null}
          </button>
        </div>

        {/* Desktop Presets panel */}
        {railTab === 'presets' ? (
          <div className="hidden min-h-0 flex-1 flex-col lg:flex">
            <PresetListPanel
              activeSetupId={activeSetupId}
              myGearOnly={myGearOnly}
              onToggleMyGear={() => setMyGearOnly((v) => !v)}
              onSelect={(id) => openSetupInStudio(id, false)}
              scrollTrigger={scrollTrigger}
            />
          </div>
        ) : null}

        {/* Controls accordion (always visible on mobile; active when railTab === 'controls' on desktop) */}
        <div
          className={`thin-scroll divide-y divide-[#1C1C1E] lg:min-h-0 lg:flex-1 lg:overflow-y-auto ${
            railTab === 'presets' ? 'lg:hidden' : ''
          }`}
        >
          {studioScene.lights.map((l) => renderLightSection(l))}

        {/* Window */}
        <section>
          <AccordionHeader
            title={t.studio.windowTitle}
            summary={winSummary}
            open={openSections.window}
            onToggleOpen={() => toggleSection('window')}
            enabled={studioScene.window.enabled}
            onToggleEnabled={() => {
              const next = !studioScene.window.enabled;
              setStudioScene((prev) => ({
                ...prev,
                window: { ...prev.window, enabled: next },
              }));
              setOpenSections((prev) => ({ ...prev, window: next }));
            }}
            onLabel={t.studio.on}
            offLabel={t.studio.off}
          />
          {openSections.window ? (
            <div className="space-y-3.5 px-4 pb-4 pt-0.5">
              {studioScene.window.enabled ? (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#8E8E93]">
                        {t.studio.windowWall}
                      </span>
                      <select
                        value={studioScene.window.wall}
                        onChange={(e) =>
                          setStudioScene((prev) => ({
                            ...prev,
                            window: { ...prev.window, wall: e.target.value as WindowWall },
                          }))
                        }
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12.5px] text-[#F5F5F7]"
                      >
                        <option value="left">{t.studio.wallLeft}</option>
                        <option value="right">{t.studio.wallRight}</option>
                        <option value="front">{t.studio.wallFront}</option>
                        <option value="back">{t.studio.wallBack}</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[12px] text-[#8E8E93]">
                        {t.studio.windowSky}
                      </span>
                      <select
                        value={studioScene.window.skyMode}
                        onChange={(e) =>
                          setStudioScene((prev) => ({
                            ...prev,
                            window: { ...prev.window, skyMode: e.target.value as WindowSkyMode },
                          }))
                        }
                        className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12.5px] text-[#F5F5F7]"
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
                    onChange={(v) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        window: { ...prev.window, widthM: v },
                      }))
                    }
                  />
                  <SliderField
                    label={t.studio.windowHeight}
                    value={studioScene.window.heightM}
                    display={`${studioScene.window.heightM.toFixed(1)} m`}
                    min={0.8}
                    max={2.2}
                    step={0.1}
                    onChange={(v) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        window: { ...prev.window, heightM: v },
                      }))
                    }
                  />
                  <SliderField
                    label={t.studio.windowBalance}
                    value={studioScene.window.powerOffsetEv}
                    display={`${studioScene.window.powerOffsetEv > 0 ? '+' : ''}${studioScene.window.powerOffsetEv.toFixed(1)} EV`}
                    min={-2.5}
                    max={2.0}
                    step={0.1}
                    onChange={(v) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        window: { ...prev.window, powerOffsetEv: v },
                      }))
                    }
                  />
                </>
              ) : (
                <p className="text-[12.5px] leading-relaxed text-[#8E8E93]">
                  {t.studio.windowOffHint}
                </p>
              )}
            </div>
          ) : null}
        </section>

        {/* Optional Reflector (only shown if enabled in Profile) */}
        {state.kit.hasReflectorBoard ? (
          <section>
            <AccordionHeader
              title={t.studio.reflTitle}
              summary={
                studioScene.reflector.enabled
                  ? `${t.studio.reflTypes[studioScene.reflector.type]} · ${t.studio.reflPlacements[studioScene.reflector.placement]}`
                  : t.studio.off
              }
              open={openSections.reflector}
              onToggleOpen={() => toggleSection('reflector')}
              enabled={studioScene.reflector.enabled}
              onToggleEnabled={() => {
                const next = !studioScene.reflector.enabled;
                setStudioScene((prev) => ({
                  ...prev,
                  reflector: { ...prev.reflector, enabled: next },
                }));
                setOpenSections((prev) => ({ ...prev, reflector: next }));
              }}
              onLabel={t.studio.on}
              offLabel={t.studio.off}
            />
            {openSections.reflector && studioScene.reflector.enabled ? (
              <div className="space-y-3.5 px-4 pb-4 pt-0.5">
                <div className="grid grid-cols-2 gap-1.5">
                  {(['white', 'silver', 'gold', 'black-negative'] as ReflectorType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setStudioScene((prev) => ({
                          ...prev,
                          reflector: { ...prev.reflector, type },
                        }))
                      }
                      className={`h-[34px] rounded-[8px] border text-[12px] font-medium ${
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
                  <span className="mb-1 block text-[12px] text-[#8E8E93]">
                    {t.studio.reflPlacement}
                  </span>
                  <select
                    value={studioScene.reflector.placement}
                    onChange={(e) =>
                      setStudioScene((prev) => ({
                        ...prev,
                        reflector: {
                          ...prev.reflector,
                          placement: e.target.value as ReflectorPlacement,
                        },
                      }))
                    }
                    className="h-[36px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12.5px] text-[#F5F5F7]"
                  >
                    <option value="opposite-key">{t.studio.reflPlacements['opposite-key']}</option>
                    <option value="clamshell-below">
                      {t.studio.reflPlacements['clamshell-below']}
                    </option>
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
                    setStudioScene((prev) => ({
                      ...prev,
                      reflector: { ...prev.reflector, distanceM: v },
                    }))
                  }
                />
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Static Head Pose (zero live animation!) */}
        <section>
          <AccordionHeader
            title={t.studio.poseTitle}
            summary={poseSummary}
            open={openSections.pose}
            onToggleOpen={() => toggleSection('pose')}
          />
          {openSections.pose ? (
            <div className="space-y-3.5 px-4 pb-4 pt-0.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: t.studio.poseFront, yaw: 0, pitch: 0 },
                  { label: t.studio.poseThreeQuarterL, yaw: -25, pitch: -2 },
                  { label: t.studio.poseThreeQuarterR, yaw: 25, pitch: -2 },
                  { label: t.studio.poseChinDown, yaw: 0, pitch: 12 },
                  { label: t.studio.poseProfile, yaw: -62, pitch: 0 },
                ].map((preset) => {
                  const active = pose.yawDeg === preset.yaw && pose.pitchDeg === preset.pitch;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setStudioScene((prev) => ({
                          ...prev,
                          headPose: { yawDeg: preset.yaw, pitchDeg: preset.pitch, rollDeg: 0 },
                        }))
                      }
                      className={`h-[30px] rounded-[7px] border px-2.5 text-[11.5px] font-medium transition-colors ${
                        active
                          ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                          : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <SliderField
                label={t.studio.poseYaw}
                value={pose.yawDeg}
                display={`${pose.yawDeg > 0 ? `+${pose.yawDeg}` : pose.yawDeg}°`}
                min={-75}
                max={75}
                step={1}
                onChange={(v) =>
                  setStudioScene((prev) => ({
                    ...prev,
                    headPose: { ...(prev.headPose ?? { yawDeg: 0, pitchDeg: 0, rollDeg: 0 }), yawDeg: v },
                  }))
                }
              />
              <SliderField
                label={t.studio.posePitch}
                value={pose.pitchDeg}
                display={`${pose.pitchDeg > 0 ? `+${pose.pitchDeg}` : pose.pitchDeg}°`}
                min={-20}
                max={20}
                step={1}
                onChange={(v) =>
                  setStudioScene((prev) => ({
                    ...prev,
                    headPose: { ...(prev.headPose ?? { yawDeg: 0, pitchDeg: 0, rollDeg: 0 }), pitchDeg: v },
                  }))
                }
              />
            </div>
          ) : null}
        </section>

        {/* Room */}
        <section>
          <AccordionHeader
            title={t.studio.roomTitle}
            summary={roomSummary}
            open={openSections.room}
            onToggleOpen={() => toggleSection('room')}
          />
          {openSections.room ? (
            <div className="space-y-3.5 px-4 pb-4 pt-0.5">
              <div className="flex flex-wrap gap-1.5">
                {state.rooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setStudioScene((prev) => ({ ...prev, room: { ...r } }))}
                    className={`rounded-[8px] border px-2.5 py-1.5 text-[11.5px] font-medium ${
                      studioScene.room.id === r.id
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                    }`}
                  >
                    {getRoomDisplayName(r, locale)}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['seated', 'standing'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() =>
                      setStudioScene((prev) => ({ ...prev, room: { ...prev.room, posture: p } }))
                    }
                    className={`h-[34px] rounded-[8px] border text-[12px] font-medium ${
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
                onChange={(v) =>
                  setStudioScene((prev) => ({ ...prev, room: { ...prev.room, widthM: v } }))
                }
              />
              <SliderField
                label={t.studio.roomHeight}
                value={studioScene.room.heightM}
                display={`${studioScene.room.heightM.toFixed(1)} m`}
                min={2.2}
                max={4.6}
                step={0.1}
                onChange={(v) =>
                  setStudioScene((prev) => ({ ...prev, room: { ...prev.room, heightM: v } }))
                }
              />
              <SliderField
                label={t.studio.subjToWall}
                value={studioScene.room.subjectToBackWallM}
                display={`${studioScene.room.subjectToBackWallM.toFixed(1)} m`}
                min={0.5}
                max={4.0}
                step={0.1}
                onChange={(v) =>
                  setStudioScene((prev) => ({
                    ...prev,
                    room: { ...prev.room, subjectToBackWallM: v },
                  }))
                }
              />
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[12px] text-[#8E8E93]">
                    {t.studio.wallColor}
                  </span>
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
                    className="h-8 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] text-[#8E8E93]">
                    {t.studio.ceilColor}
                  </span>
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
                    className="h-8 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-[12px] text-[#8E8E93]">
                  {t.studio.wallSurface}
                </span>
                <select
                  value={studioScene.room.wallClutter}
                  onChange={(e) =>
                    setStudioScene((prev) => ({
                      ...prev,
                      room: { ...prev.room, wallClutter: e.target.value as WallClutter },
                    }))
                  }
                  className="h-[34px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12.5px] text-[#F5F5F7]"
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
        </section>

        {/* Camera */}
        <section>
          <AccordionHeader
            title={t.studio.camTitle}
            summary={camSummary}
            open={openSections.camera}
            onToggleOpen={() => toggleSection('camera')}
          />
          {openSections.camera ? (
            <div className="space-y-3.5 px-4 pb-5 pt-0.5">
              <div>
                <span className="mb-1.5 block text-[12px] text-[#8E8E93]">{t.studio.lenses}</span>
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
                      className={`font-mono-tech h-[32px] rounded-[8px] border px-2.5 text-[12px] font-medium ${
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
                <span className="mb-1.5 block text-[12px] text-[#8E8E93]">{t.studio.iso}</span>
                <div className="flex flex-wrap gap-1.5">
                  {[100, 200, 400, 800, 1600].map((iso) => (
                    <button
                      key={iso}
                      type="button"
                      onClick={() =>
                        setStudioScene((prev) => ({ ...prev, camera: { ...prev.camera, iso } }))
                      }
                      className={`font-mono-tech h-[32px] rounded-[8px] border px-2.5 text-[12px] font-medium ${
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
        </section>
        </div>
      </aside>

      {pickerOpen ? (
        <PresetPickerSheet
          activeSetupId={activeSetupId}
          myGearOnly={myGearOnly}
          onToggleMyGear={() => setMyGearOnly((v) => !v)}
          onSelect={(id) => {
            openSetupInStudio(id, false);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}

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
