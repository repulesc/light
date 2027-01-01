import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { HybridStudioEngine, type EngineStatus } from './HybridEngine';
import {
  DEFAULT_SANDBOX_STATE,
  SANDBOX_PRESETS,
  WALL_PRESETS,
  type SandboxLightBRole,
  type SandboxMode,
  type SandboxSourceMode,
  type SandboxState,
  type SandboxView,
} from './presets';
import type { SandboxModifier } from './studioProps';

type Locale = 'hu' | 'en';

const COPY = {
  hu: {
    back: 'Fő app',
    sandboxTag: 'SANDBOX',
    modePbr: 'PBR',
    modeHybrid: 'Hibrid',
    modePt: 'Path Trace',
    viewCam: 'Kamera',
    viewRoom: 'Szoba',
    resetOrbit: 'Nézet alaphelyzet',
    loading: '3D fej-szken betöltése…',
    pbrLive: 'PBR · 60 fps',
    ptTracing: (s: number, t: number) => `Path Trace · ${s}/${t}`,
    ptDone: (s: number, sec: string) => `Kész · ${s} minta · ${sec} s`,
    compareToPbr: 'PBR összehasonlítás',
    compareToPt: 'Path Trace',
    hqBoost: '128 HQ',
    secPresets: 'Presettek',
    secLight: 'Fénybeállítás',
    secPose: 'Alany & Póz',
    secRoom: 'Szoba & Kamera',
    sourceLabel: 'Forrás / Mód',
    sources: {
      direct: 'Közvetlen',
      'left-wall': 'Bal fal',
      ceiling: 'Plafon',
      window: 'Ablak',
    } as Record<SandboxSourceMode, string>,
    modLabel: 'Fényformáló',
    mods: {
      bare: 'Csupasz',
      'ak-r11-dome': 'AK-R11 Dóm',
      'ak-r15-grid': 'AK-R15 Grid',
      'diffuser-60': '60 cm Diff.',
      'octabox-90': '90 cm Octa',
    } as Record<SandboxModifier, string>,
    azimuth: 'Irány (bal ↔ jobb)',
    elevation: 'Magasság',
    distance: 'Távolság',
    power: 'Erősség',
    kelvin: 'Színhőmérséklet',
    lightB: 'B fény (iT32)',
    roles: { background: 'Háttér', rim: 'Kontúr', fill: 'Derítés' } as Record<SandboxLightBRole, string>,
    lightBPower: 'B fény erősség',
    poseLabel: 'Gyors póz',
    poses: {
      front: 'Szemből',
      qLeft: '3/4 balra',
      qRight: '3/4 jobbra',
      chinDown: 'Áll le',
      profile: 'Profil',
    },
    yaw: 'Fordítás (Yaw)',
    pitch: 'Bólintás (Pitch)',
    roll: 'Billentés (Roll)',
    liveMotion: 'Élő modell (finom mozgás)',
    liveMotionHint: 'Mozgás közben 60 fps PBR; megállítva Path Trace-re fagyaszt.',
    wallLabel: 'Falszín (valódi bounce színezés)',
    focalLabel: 'Gyújtótávolság',
    apertureLabel: 'Rekesz (valódi bokeh Path Trace-ben)',
    on: 'BE',
    off: 'KI',
    credit: '3D fej-szken: Lee Perry-Smith (Infinite-Realities / triplegangers.com), CC-BY 3.0. Zárt szemhéjas fotogrammetria (nincs CGI-szem / műhaj).',
  },
  en: {
    back: 'Main App',
    sandboxTag: 'SANDBOX',
    modePbr: 'PBR',
    modeHybrid: 'Hybrid',
    modePt: 'Path Trace',
    viewCam: 'Camera',
    viewRoom: 'Room',
    resetOrbit: 'Reset orbit',
    loading: 'Loading 3D head scan…',
    pbrLive: 'PBR · 60 fps',
    ptTracing: (s: number, t: number) => `Path Trace · ${s}/${t}`,
    ptDone: (s: number, sec: string) => `Done · ${s} spp · ${sec} s`,
    compareToPbr: 'Compare PBR',
    compareToPt: 'Path Trace',
    hqBoost: '128 HQ',
    secPresets: 'Presets',
    secLight: 'Key & Fill',
    secPose: 'Subject & Pose',
    secRoom: 'Room & Camera',
    sourceLabel: 'Source / Bounce',
    sources: {
      direct: 'Direct',
      'left-wall': 'Left Wall',
      ceiling: 'Ceiling',
      window: 'Window',
    } as Record<SandboxSourceMode, string>,
    modLabel: 'Modifier',
    mods: {
      bare: 'Bare',
      'ak-r11-dome': 'AK-R11 Dome',
      'ak-r15-grid': 'AK-R15 Grid',
      'diffuser-60': '60 cm Diff.',
      'octabox-90': '90 cm Octa',
    } as Record<SandboxModifier, string>,
    azimuth: 'Azimuth (L ↔ R)',
    elevation: 'Elevation',
    distance: 'Distance',
    power: 'Exposure EV',
    kelvin: 'Color Temp',
    lightB: 'Light B (iT32)',
    roles: { background: 'Back Wall', rim: 'Rim', fill: 'Fill' } as Record<SandboxLightBRole, string>,
    lightBPower: 'Light B EV',
    poseLabel: 'Quick Pose',
    poses: {
      front: 'Front',
      qLeft: '3/4 Left',
      qRight: '3/4 Right',
      chinDown: 'Chin Down',
      profile: 'Profile',
    },
    yaw: 'Yaw',
    pitch: 'Pitch',
    roll: 'Roll',
    liveMotion: 'Live Subject (Subtle Sway)',
    liveMotionHint: 'Runs 60 fps PBR; pauses automatically when Path Trace accumulates.',
    wallLabel: 'Wall Paint (true bounce tint)',
    focalLabel: 'Focal Length',
    apertureLabel: 'Aperture (true bokeh in Path Trace)',
    on: 'ON',
    off: 'OFF',
    credit: '3D head scan: Lee Perry-Smith (Infinite-Realities / triplegangers.com), CC-BY 3.0. Closed-eye photogrammetry (no CGI eyes / hair).',
  },
};

function Slider({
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
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[12.5px]">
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

export function SandboxApp() {
  const [locale, setLocale] = useState<Locale>('hu');
  const [mode, setMode] = useState<SandboxMode>('hybrid');
  const [view, setView] = useState<SandboxView>('camera');
  const [state, setState] = useState<SandboxState>(DEFAULT_SANDBOX_STATE);
  const [status, setStatus] = useState<EngineStatus>({
    loading: true,
    error: null,
    activeRenderer: 'pbr',
    samples: 0,
    targetSamples: 48,
    renderMs: 0,
    converged: false,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HybridStudioEngine | null>(null);
  const t = COPY[locale];

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new HybridStudioEngine(el, state, (nextStatus) => {
      setStatus(nextStatus);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setState(state, mode, view);
  }, [state, mode, view]);

  const patch = (p: Partial<SandboxState>) => setState((prev) => ({ ...prev, ...p }));
  const selectPreset = (id: string) => {
    const preset = SANDBOX_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setState((prev) => ({
      ...preset.state,
      presetId: preset.id,
      liveMotion: prev.liveMotion,
    }));
  };

  const statusText = status.loading
    ? t.loading
    : status.error
      ? status.error
      : status.activeRenderer === 'pbr'
        ? t.pbrLive
        : status.converged
          ? t.ptDone(status.samples, (status.renderMs / 1000).toFixed(1))
          : t.ptTracing(status.samples, status.targetSamples);

  const progressPct =
    status.activeRenderer === 'pathtrace' && status.targetSamples > 0
      ? Math.min(100, Math.round((status.samples / status.targetSamples) * 100))
      : 0;

  return (
    <div className="flex min-h-dvh flex-col bg-[#000000] text-[#F5F5F7] lg:h-dvh lg:overflow-hidden">
      {/* Consistent Top Bar with permanent EN / HU toggle */}
      <header className="pt-safe sticky top-0 z-30 shrink-0 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="flex h-[52px] items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-4">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <a
              href="./"
              aria-label={t.back}
              className="inline-flex h-8 items-center gap-1 rounded-[7px] px-1.5 text-[12px] text-[#A1A1A6] transition-colors hover:bg-[#141418] hover:text-[#F5F5F7] sm:px-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">{t.back}</span>
            </a>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-tech text-[13.5px] font-semibold tracking-[0.18em] text-[#F5F5F7] sm:text-[14px] sm:tracking-[0.20em]">
                LIGHT
              </span>
              <span className="font-mono-tech hidden rounded-[4px] border border-[#2C2C2E] bg-[#0E0E12] px-1.5 py-[2px] text-[10px] tracking-[0.10em] text-[#8E8E93] sm:inline-flex">
                {t.sandboxTag}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Render mode switcher */}
            <div
              className="flex items-center rounded-[7px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5 text-[11px] font-medium sm:text-[11.5px]"
              role="group"
              aria-label="Render mode"
            >
              {(
                [
                  ['pbr', t.modePbr],
                  ['hybrid', t.modeHybrid],
                  ['pathtrace', t.modePt],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`whitespace-nowrap rounded-[5px] px-1.5 py-1 transition-colors sm:px-2 ${
                    mode === m ? 'bg-[#F5F5F7] text-[#000000]' : 'text-[#8E8E93] hover:text-[#E5E5EA]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Permanent unboxed EN / HU switcher */}
            <div className="font-mono-tech flex shrink-0 items-center gap-1 text-[11px] tracking-[0.06em] sm:text-[11.5px]">
              <button
                type="button"
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                className={locale === 'en' ? 'font-semibold text-[#F5F5F7]' : 'text-[#6E6E73] hover:text-[#A1A1A6]'}
              >
                EN
              </button>
              <span className="text-[#3A3A3E]">/</span>
              <button
                type="button"
                onClick={() => setLocale('hu')}
                aria-pressed={locale === 'hu'}
                className={locale === 'hu' ? 'font-semibold text-[#F5F5F7]' : 'text-[#6E6E73] hover:text-[#A1A1A6]'}
              >
                HU
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main split workspace */}
      <div className="flex flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-[1fr_384px]">
        {/* 3D Viewport */}
        <section className="relative h-[52vh] min-h-[340px] w-full overflow-hidden border-b border-[#1C1C1E] bg-[#050507] lg:h-full lg:border-b-0 lg:border-r">
          <div ref={mountRef} className="h-full w-full" />

          {/* Top-left View switcher */}
          <div className="pointer-events-auto absolute left-3 top-3 flex items-center gap-1.5">
            <div className="flex items-center rounded-full border border-[#2C2C2E] bg-[#09090C]/85 p-0.5 text-[12px] font-medium backdrop-blur-md">
              <button
                type="button"
                onClick={() => setView('camera')}
                aria-pressed={view === 'camera'}
                className={`rounded-full px-3 py-1 transition-colors ${
                  view === 'camera' ? 'bg-[#F5F5F7] text-[#000000]' : 'text-[#A1A1A6] hover:text-[#F5F5F7]'
                }`}
              >
                {t.viewCam}
              </button>
              <button
                type="button"
                onClick={() => setView('room')}
                aria-pressed={view === 'room'}
                className={`rounded-full px-3 py-1 transition-colors ${
                  view === 'room' ? 'bg-[#F5F5F7] text-[#000000]' : 'text-[#A1A1A6] hover:text-[#F5F5F7]'
                }`}
              >
                {t.viewRoom}
              </button>
            </div>
            {view === 'room' ? (
              <button
                type="button"
                onClick={() => engineRef.current?.resetOrbit()}
                aria-label={t.resetOrbit}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2C2C2E] bg-[#09090C]/85 text-[#A1A1A6] backdrop-blur-md hover:text-[#F5F5F7]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
            ) : null}
          </div>

          {/* Bottom-left live engine telemetry pill + quick actions */}
          <div className="pointer-events-auto absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex min-w-[180px] flex-col overflow-hidden rounded-[8px] border border-[#2C2C2E] bg-[#09090C]/88 px-3 py-1.5 backdrop-blur-md"
              data-testid="engine-status"
              data-samples={status.samples}
              data-renderer={status.activeRenderer}
            >
              <span className="font-mono-tech text-[11.5px] text-[#F5F5F7]">{statusText}</span>
              {status.activeRenderer === 'pathtrace' ? (
                <div className="mt-1 h-[2px] w-full overflow-hidden rounded-full bg-[#242429]">
                  <div
                    className="h-full bg-[#F5F5F7] transition-[width] duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMode((m) => (m === 'pbr' ? 'pathtrace' : 'pbr'))}
                className="rounded-[7px] border border-[#2C2C2E] bg-[#09090C]/88 px-2.5 py-1.5 text-[11.5px] font-medium text-[#E5E5EA] backdrop-blur-md hover:border-[#6E6E73]"
              >
                {status.activeRenderer === 'pbr' ? t.compareToPt : t.compareToPbr}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.boostHQ(128)}
                className="inline-flex items-center gap-1 rounded-[7px] border border-[#2C2C2E] bg-[#09090C]/88 px-2.5 py-1.5 text-[11.5px] font-medium text-[#F5F5F7] backdrop-blur-md hover:border-[#F5F5F7]"
              >
                <Sparkles className="h-3 w-3" strokeWidth={1.8} />
                <span>{t.hqBoost}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Controls Rail */}
        <aside className="divide-y divide-[#1C1C1E] overflow-y-auto bg-[#000000] lg:h-full">
          {/* 1. Numbered Presets */}
          <section className="px-4 py-4">
            <h2 className="font-mono-tech mb-2.5 text-[11px] uppercase tracking-[0.08em] text-[#8E8E93]">
              {t.secPresets}
            </h2>
            <div className="divide-y divide-[#1C1C1E] overflow-hidden rounded-[8px] border border-[#1C1C1E]">
              {SANDBOX_PRESETS.map((p) => {
                const active = state.presetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p.id)}
                    aria-pressed={active}
                    className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors ${
                      active ? 'bg-[#15151A] text-[#F5F5F7]' : 'bg-[#040406] text-[#C7C7CC] hover:bg-[#0C0C10]'
                    }`}
                  >
                    <span className="font-mono-tech pt-0.5 text-[11px] text-[#8E8E93]">{p.index}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium leading-snug text-[#F5F5F7]">
                        {p.name[locale]}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-[#8E8E93]">
                        {p.tagline[locale]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Lighting Controls */}
          <section className="space-y-4 px-4 py-4">
            <h2 className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#8E8E93]">
              {t.secLight}
            </h2>

            <div>
              <div className="mb-1.5 text-[12px] text-[#8E8E93]">{t.sourceLabel}</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['direct', 'left-wall', 'ceiling', 'window'] as SandboxSourceMode[]).map((sm) => (
                  <button
                    key={sm}
                    type="button"
                    onClick={() => patch({ sourceMode: sm })}
                    aria-pressed={state.sourceMode === sm}
                    className={`whitespace-nowrap rounded-[6px] border px-1 py-1.5 text-[11px] font-medium transition-colors ${
                      state.sourceMode === sm
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
                    }`}
                  >
                    {t.sources[sm]}
                  </button>
                ))}
              </div>
            </div>

            {state.sourceMode === 'direct' ? (
              <div>
                <div className="mb-1.5 text-[12px] text-[#8E8E93]">{t.modLabel}</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['bare', 'ak-r11-dome', 'ak-r15-grid', 'diffuser-60', 'octabox-90'] as SandboxModifier[]).map(
                    (mod) => (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => patch({ modifier: mod })}
                        aria-pressed={state.modifier === mod}
                        className={`rounded-[6px] border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                          state.modifier === mod
                            ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                            : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
                        }`}
                      >
                        {t.mods[mod]}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              {state.sourceMode === 'direct' ? (
                <>
                  <Slider
                    label={t.azimuth}
                    value={state.azimuthDeg}
                    display={`${state.azimuthDeg > 0 ? '+' : ''}${Math.round(state.azimuthDeg)}°`}
                    min={-120}
                    max={120}
                    step={1}
                    onChange={(azimuthDeg) => patch({ azimuthDeg })}
                  />
                  <Slider
                    label={t.elevation}
                    value={state.elevationDeg}
                    display={`${state.elevationDeg > 0 ? '+' : ''}${Math.round(state.elevationDeg)}°`}
                    min={-25}
                    max={70}
                    step={1}
                    onChange={(elevationDeg) => patch({ elevationDeg })}
                  />
                  <Slider
                    label={t.distance}
                    value={state.distanceM}
                    display={`${state.distanceM.toFixed(2)} m`}
                    min={0.5}
                    max={2.4}
                    step={0.05}
                    onChange={(distanceM) => patch({ distanceM })}
                  />
                </>
              ) : null}
              <Slider
                label={t.power}
                value={state.powerEv}
                display={`${state.powerEv > 0 ? '+' : ''}${state.powerEv.toFixed(1)} EV`}
                min={-1.5}
                max={1.5}
                step={0.1}
                onChange={(powerEv) => patch({ powerEv })}
              />
              <Slider
                label={t.kelvin}
                value={state.kelvin}
                display={`${Math.round(state.kelvin)} K`}
                min={3200}
                max={7500}
                step={100}
                onChange={(kelvin) => patch({ kelvin })}
              />
            </div>

            <div className="border-t border-[#1C1C1E] pt-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#E5E5EA]">{t.lightB}</span>
                <button
                  type="button"
                  onClick={() => patch({ lightBEnabled: !state.lightBEnabled })}
                  aria-pressed={state.lightBEnabled}
                  className={`font-mono-tech rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${
                    state.lightBEnabled
                      ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                      : 'border-[#2C2C2E] text-[#8E8E93]'
                  }`}
                >
                  {state.lightBEnabled ? t.on : t.off}
                </button>
              </div>
              {state.lightBEnabled ? (
                <div className="mt-2.5 space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['background', 'rim', 'fill'] as SandboxLightBRole[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => patch({ lightBRole: r })}
                        aria-pressed={state.lightBRole === r}
                        className={`rounded-[6px] border py-1 text-[11.5px] ${
                          state.lightBRole === r
                            ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                            : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                        }`}
                      >
                        {t.roles[r]}
                      </button>
                    ))}
                  </div>
                  <Slider
                    label={t.lightBPower}
                    value={state.lightBPowerEv}
                    display={`${state.lightBPowerEv > 0 ? '+' : ''}${state.lightBPowerEv.toFixed(1)} EV`}
                    min={-2.5}
                    max={1.0}
                    step={0.1}
                    onChange={(lightBPowerEv) => patch({ lightBPowerEv })}
                  />
                </div>
              ) : null}
            </div>
          </section>

          {/* 3. Subject & Pose */}
          <section className="space-y-3.5 px-4 py-4">
            <h2 className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#8E8E93]">
              {t.secPose}
            </h2>

            <div>
              <div className="mb-1.5 text-[12px] text-[#8E8E93]">{t.poseLabel}</div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    [t.poses.front, { yawDeg: 0, pitchDeg: 0, rollDeg: 0 }],
                    [t.poses.qLeft, { yawDeg: -26, pitchDeg: -2, rollDeg: 2 }],
                    [t.poses.qRight, { yawDeg: 26, pitchDeg: -2, rollDeg: -2 }],
                    [t.poses.chinDown, { yawDeg: 0, pitchDeg: 10, rollDeg: 0 }],
                    [t.poses.profile, { yawDeg: -68, pitchDeg: 0, rollDeg: 0 }],
                  ] as const
                ).map(([label, pose]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => patch(pose)}
                    className="rounded-[6px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 py-1.5 text-[11.5px] text-[#C7C7CC] hover:border-[#8E8E93] hover:text-[#F5F5F7]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <Slider
                label={t.yaw}
                value={state.yawDeg}
                display={`${state.yawDeg > 0 ? '+' : ''}${Math.round(state.yawDeg)}°`}
                min={-70}
                max={70}
                step={1}
                onChange={(yawDeg) => patch({ yawDeg })}
              />
              <Slider
                label={t.pitch}
                value={state.pitchDeg}
                display={`${state.pitchDeg > 0 ? '+' : ''}${Math.round(state.pitchDeg)}°`}
                min={-18}
                max={18}
                step={1}
                onChange={(pitchDeg) => patch({ pitchDeg })}
              />
              <Slider
                label={t.roll}
                value={state.rollDeg}
                display={`${state.rollDeg > 0 ? '+' : ''}${Math.round(state.rollDeg)}°`}
                min={-14}
                max={14}
                step={1}
                onChange={(rollDeg) => patch({ rollDeg })}
              />
            </div>

            <div className="border-t border-[#1C1C1E] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] text-[#E5E5EA]">{t.liveMotion}</span>
                <button
                  type="button"
                  onClick={() => patch({ liveMotion: !state.liveMotion })}
                  aria-pressed={state.liveMotion}
                  className={`font-mono-tech rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${
                    state.liveMotion
                      ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                      : 'border-[#2C2C2E] text-[#8E8E93]'
                  }`}
                >
                  {state.liveMotion ? t.on : t.off}
                </button>
              </div>
              <p className="mt-1 text-[11.5px] leading-snug text-[#8E8E93]">{t.liveMotionHint}</p>
            </div>
          </section>

          {/* 4. Room & Camera */}
          <section className="space-y-3.5 px-4 py-4">
            <h2 className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#8E8E93]">
              {t.secRoom}
            </h2>

            <div>
              <div className="mb-1.5 text-[12px] text-[#8E8E93]">{t.wallLabel}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {WALL_PRESETS.map((wp) => (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => patch({ wallPreset: wp.id })}
                    aria-pressed={state.wallPreset === wp.id}
                    className={`flex items-center gap-2 rounded-[6px] border px-2.5 py-1.5 text-left text-[11.5px] transition-colors ${
                      state.wallPreset === wp.id
                        ? 'border-[#F5F5F7] bg-[#141418] text-[#F5F5F7]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                      style={{ backgroundColor: wp.hex }}
                    />
                    <span className="truncate">{wp.label[locale]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[12px] text-[#8E8E93]">{t.focalLabel}</div>
              <div className="grid grid-cols-4 gap-1.5">
                {([35, 50, 70, 85] as const).map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => patch({ focalLengthMm: mm })}
                    aria-pressed={state.focalLengthMm === mm}
                    className={`font-mono-tech rounded-[6px] border py-1.5 text-[12px] ${
                      state.focalLengthMm === mm
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                    }`}
                  >
                    {mm}mm
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[12px] text-[#8E8E93]">{t.apertureLabel}</div>
              <div className="grid grid-cols-5 gap-1.5">
                {([2, 2.8, 4, 5.6, 8] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => patch({ aperture: f })}
                    aria-pressed={state.aperture === f}
                    className={`font-mono-tech rounded-[6px] border py-1.5 text-[11.5px] ${
                      state.aperture === f
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                    }`}
                  >
                    f/{f}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Attribution */}
          <footer className="px-4 py-4 text-[11px] leading-relaxed text-[#6E6E73]">{t.credit}</footer>
        </aside>
      </div>
    </div>
  );
}
