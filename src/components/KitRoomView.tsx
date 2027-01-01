import { useRef, useState } from 'react';
import { Check, ChevronDown, Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { MODIFIER_LIST, STROBE_UNIT_LIST, STROBE_UNITS } from '../data/gear';
import { getRoomDisplayName } from '../data/localize';
import { hexToAlbedo } from '../data/rooms';
import type {
  ModifierId,
  RoomConfig,
  StrobeUnitCategory,
  StrobeUnitId,
  WallClutter,
} from '../types/lighting';
import type { CustomPreset } from '../types/user';
import { LocaleSwitch } from './LocaleSwitch';

interface KitRoomViewProps {
  onNavigateStudio: () => void;
}

function ChipGroup<T extends string | number>({
  label,
  value,
  options,
  mono = false,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  mono?: boolean;
  onChange: (next: T) => void;
}) {
  return (
    <div>
      <div className="font-mono-tech mb-2 text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
        {label}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={`min-h-[38px] rounded-[8px] border ${mono ? 'px-2.5' : 'px-3'} text-[12.5px] font-medium transition-colors ${
                mono ? 'font-mono-tech' : ''
              } ${
                active
                  ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                  : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  on,
  onToggle,
  onText,
  offText,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onToggle: () => void;
  onText: string;
  offText: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium text-[#F5F5F7]">{label}</div>
        {hint ? <p className="mt-0.5 text-[12px] leading-snug text-[#8E8E93]">{hint}</p> : null}
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={on}
        className={`font-mono-tech h-[32px] shrink-0 rounded-[8px] border px-3 text-[11.5px] font-medium transition-colors ${
          on
            ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
            : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#8E8E93] hover:text-[#A1A1A6]'
        }`}
      >
        {on ? onText : offText}
      </button>
    </div>
  );
}

export function KitRoomView({ onNavigateStudio }: KitRoomViewProps) {
  const {
    state,
    locale,
    t,
    activeRoom,
    updateKit,
    resetKit,
    setActiveRoomId,
    updateRoom,
    addRoom,
    deleteRoom,
    openCustomPresetInStudio,
    deleteCustomPreset,
    importCustomPresets,
    showToast,
  } = useAppState();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newRoomName, setNewRoomName] = useState('');
  const [modsOpen, setModsOpen] = useState(false);
  const [roomEditOpen, setRoomEditOpen] = useState(false);

  const toggleModifier = (id: ModifierId) => {
    updateKit((prev) => {
      const has = prev.ownedModifiers.includes(id);
      return {
        ...prev,
        ownedModifiers: has
          ? prev.ownedModifiers.filter((m) => m !== id)
          : [...prev.ownedModifiers, id],
      };
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state.customPresets, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'light-custom-presets.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(t.toasts.exportedJson);
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as CustomPreset[];
      if (Array.isArray(parsed)) {
        importCustomPresets(parsed);
      } else {
        showToast(t.toasts.invalidJson);
      }
    } catch {
      showToast(t.toasts.parseError);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const createRoom = () => {
    const clean = newRoomName.trim() || t.kit.defaultRoomName(state.rooms.length + 1);
    const room: RoomConfig = { ...activeRoom, id: `room-${Date.now()}`, name: clean };
    addRoom(room);
    setNewRoomName('');
  };

  const strobeCategories: StrobeUnitCategory[] = [
    'speedlight',
    'portable',
    'monolight',
    'led',
    'custom',
  ];

  const renderStrobeSpecs = (unitId: StrobeUnitId | null) => {
    if (!unitId) return null;
    const spec = STROBE_UNITS[unitId] ?? STROBE_UNITS.custom;
    const powerText = spec.category === 'led' ? `${spec.shortName} · eq. GN ${spec.guideNumber50m}` : `${spec.wattSeconds} Ws · GN ${spec.guideNumber50m}`;
    const minText = spec.category === 'led' ? `min ${spec.minPowerLabel}` : `min ${spec.minPowerLabel} · ${spec.recycleSec.toFixed(1)}s`;
    return (
      <p className="font-mono-tech mt-1.5 text-[11px] text-[#8E8E93]">
        {powerText} · {minText} · {spec.mountSystem}
      </p>
    );
  };

  return (
    <div className="min-h-dvh bg-[#000000] pb-[calc(88px+env(safe-area-inset-bottom,0px))]">
      {/* Consistent header with universal top-right EN/HU switch */}
      <header className="pt-safe sticky top-0 z-20 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-start justify-between gap-3 px-4 py-3.5">
          <div>
            <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-[#F5F5F7]">
              {t.kit.title}
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#8E8E93]">{t.kit.subtitle}</p>
          </div>
          <div className="flex items-center gap-3 pt-0.5">
            <button
              type="button"
              onClick={resetKit}
              className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[12px] text-[#A1A1A6] hover:text-[#F5F5F7]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              {t.kit.resetKit}
            </button>
            <LocaleSwitch />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl divide-y divide-[#1C1C1E]">
        {/* Section 1: Gear & Mounting */}
        <section className="flex flex-col gap-5 px-4 py-5">
          <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-[#F5F5F7]">
            {t.kit.gearTitle}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="primary-light-select"
                className="font-mono-tech mb-2 block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]"
              >
                {t.kit.primaryStrobe}
              </label>
              <select
                id="primary-light-select"
                value={state.kit.primaryStrobe}
                onChange={(e) =>
                  updateKit((prev) => ({
                    ...prev,
                    primaryStrobe: e.target.value as StrobeUnitId,
                  }))
                }
                className="h-[40px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3 text-[13px] text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none"
              >
                {strobeCategories.map((cat) => (
                  <optgroup key={cat} label={t.kit.strobeGroups[cat]}>
                    {STROBE_UNIT_LIST.filter((u) => u.category === cat).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {renderStrobeSpecs(state.kit.primaryStrobe)}
            </div>

            <div>
              <label
                htmlFor="secondary-light-select"
                className="font-mono-tech mb-2 block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]"
              >
                {t.kit.secondaryStrobe}
              </label>
              <select
                id="secondary-light-select"
                value={state.kit.secondaryStrobe ?? 'none'}
                onChange={(e) =>
                  updateKit((prev) => ({
                    ...prev,
                    secondaryStrobe:
                      e.target.value === 'none' ? null : (e.target.value as StrobeUnitId),
                  }))
                }
                className="h-[40px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3 text-[13px] text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none"
              >
                <option value="none">{t.kit.none}</option>
                {strobeCategories.map((cat) => (
                  <optgroup key={cat} label={t.kit.strobeGroups[cat]}>
                    {STROBE_UNIT_LIST.filter((u) => u.category === cat).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {renderStrobeSpecs(state.kit.secondaryStrobe)}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[auto_1fr]">
            <ChipGroup<number>
              label={t.kit.stands}
              value={state.kit.standCount}
              mono
              options={[0, 1, 2, 3].map((n) => ({ value: n, label: t.kit.standOption(n) }))}
              onChange={(standCount) => updateKit((prev) => ({ ...prev, standCount }))}
            />
            <ChipGroup<number>
              label={t.kit.maxHeight}
              value={state.kit.standMaxHeightM}
              mono
              options={[1.8, 2.0, 2.2, 2.6, 3.0].map((h) => ({
                value: h,
                label: `${h.toFixed(1)}m`,
              }))}
              onChange={(standMaxHeightM) => updateKit((prev) => ({ ...prev, standMaxHeightM }))}
            />
          </div>

          <ChipGroup<number>
            label={t.kit.baseAperture}
            value={state.kit.defaultAperture}
            mono
            options={[2.0, 2.8, 4.0, 5.6, 8.0].map((f) => ({ value: f, label: `f/${f}` }))}
            onChange={(defaultAperture) => updateKit((prev) => ({ ...prev, defaultAperture }))}
          />

          <div>
            <ChipGroup<string>
              label={t.kit.diffuserMountTitle}
              value={state.kit.hasDiffuserMount ? 'stand' : 'handheld'}
              options={[
                { value: 'handheld', label: t.kit.diffuserMountHandheld },
                { value: 'stand', label: t.kit.diffuserMountStand },
              ]}
              onChange={(mode) =>
                updateKit((prev) => ({ ...prev, hasDiffuserMount: mode === 'stand' }))
              }
            />
            <p className="mt-2 text-[12px] leading-snug text-[#8E8E93]">
              {t.kit.diffuserMountHint}
            </p>
          </div>

          <div className="divide-y divide-[#1C1C1E] border-t border-[#1C1C1E] pt-1">
            <div className="font-mono-tech pb-1 pt-3 text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
              {t.kit.accessoriesTitle}
            </div>
            <ToggleRow
              label={t.kit.akR1Label}
              on={state.kit.hasAkR1Kit}
              onToggle={() => updateKit((prev) => ({ ...prev, hasAkR1Kit: !prev.hasAkR1Kit }))}
              onText={t.studio.on}
              offText={t.studio.off}
            />
            <ToggleRow
              label={t.kit.gelsLabel}
              on={state.kit.hasColorGels}
              onToggle={() => updateKit((prev) => ({ ...prev, hasColorGels: !prev.hasColorGels }))}
              onText={t.studio.on}
              offText={t.studio.off}
            />
            <ToggleRow
              label={t.kit.triggerLabel}
              on={state.kit.hasX5WirelessTrigger}
              onToggle={() =>
                updateKit((prev) => ({
                  ...prev,
                  hasX5WirelessTrigger: !prev.hasX5WirelessTrigger,
                }))
              }
              onText={t.studio.on}
              offText={t.studio.off}
            />
            <ToggleRow
              label={t.kit.reflectorLabel}
              hint={t.kit.reflectorHint}
              on={state.kit.hasReflectorBoard}
              onToggle={() =>
                updateKit((prev) => ({ ...prev, hasReflectorBoard: !prev.hasReflectorBoard }))
              }
              onText={t.studio.on}
              offText={t.studio.off}
            />
          </div>

          {/* Collapsible Owned Modifiers */}
          <div className="border-t border-[#1C1C1E] pt-3">
            <button
              type="button"
              onClick={() => setModsOpen((v) => !v)}
              aria-expanded={modsOpen}
              className="flex w-full items-center justify-between py-1 text-left text-[13px] font-medium text-[#A1A1A6] hover:text-[#F5F5F7]"
            >
              <span>{t.kit.modifiersTitle(state.kit.ownedModifiers.length)}</span>
              <ChevronDown
                className={`h-4 w-4 text-[#8E8E93] transition-transform ${modsOpen ? 'rotate-180' : ''}`}
                strokeWidth={1.5}
              />
            </button>
            {modsOpen ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {MODIFIER_LIST.map((m) => {
                  const owned = state.kit.ownedModifiers.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleModifier(m.id)}
                      className={`min-h-[34px] rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors ${
                        owned
                          ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                          : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#8E8E93] hover:text-[#A1A1A6]'
                      }`}
                    >
                      {t.modifierLabels[m.id]}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </section>

        {/* Section 2: Rooms */}
        <section className="flex flex-col gap-3.5 px-4 py-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-[#F5F5F7]">
              {t.kit.roomsTitle}
            </h2>
            {state.rooms.length > 1 ? (
              <button
                type="button"
                onClick={() => deleteRoom(activeRoom.id)}
                className="p-1.5 text-[#8E8E93] hover:text-[#E06C65]"
                aria-label={t.kit.deleteRoom}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              </button>
            ) : null}
          </div>

          <div className="divide-y divide-[#1C1C1E] overflow-hidden rounded-[8px] border border-[#1C1C1E]">
            {state.rooms.map((r) => {
              const active = r.id === activeRoom.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveRoomId(r.id)}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors ${
                    active ? 'bg-[#0C0C10]' : 'bg-[#000000] hover:bg-[#08080A]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-medium text-[#F5F5F7]">
                      {getRoomDisplayName(r, locale)}
                    </div>
                    <div className="font-mono-tech mt-0.5 text-[11px] text-[#8E8E93]">
                      {r.widthM.toFixed(1)} × {r.lengthM.toFixed(1)} × {r.heightM.toFixed(1)} m ·{' '}
                      {t.clutterLabels[r.wallClutter]}
                    </div>
                  </div>
                  {active ? (
                    <Check className="h-4 w-4 shrink-0 text-[#F5F5F7]" strokeWidth={2} />
                  ) : null}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setRoomEditOpen((v) => !v)}
            aria-expanded={roomEditOpen}
            className="flex w-full items-center justify-between pt-1 text-left text-[12.5px] font-medium text-[#A1A1A6] hover:text-[#F5F5F7]"
          >
            <span>{t.kit.editActiveRoom}</span>
            <ChevronDown
              className={`h-4 w-4 text-[#8E8E93] transition-transform ${roomEditOpen ? 'rotate-180' : ''}`}
              strokeWidth={1.5}
            />
          </button>

          {roomEditOpen ? (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[11.5px] text-[#8E8E93]">{t.kit.width}</span>
                  <input
                    type="number"
                    step="0.1"
                    min="2"
                    max="10"
                    value={activeRoom.widthM}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        widthM: Math.max(2, Number(e.target.value) || 3),
                      })
                    }
                    className="font-mono-tech h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] text-[#8E8E93]">{t.kit.length}</span>
                  <input
                    type="number"
                    step="0.1"
                    min="2.5"
                    max="12"
                    value={activeRoom.lengthM}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        lengthM: Math.max(2.5, Number(e.target.value) || 4),
                      })
                    }
                    className="font-mono-tech h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] text-[#8E8E93]">{t.kit.ceiling}</span>
                  <input
                    type="number"
                    step="0.1"
                    min="2.1"
                    max="5"
                    value={activeRoom.heightM}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        heightM: Math.max(2.1, Number(e.target.value) || 2.7),
                      })
                    }
                    className="font-mono-tech h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11.5px] text-[#8E8E93]">{t.kit.wallColor}</span>
                  <input
                    type="color"
                    value={activeRoom.wallColor}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        wallColor: e.target.value,
                        wallAlbedo: hexToAlbedo(e.target.value),
                      })
                    }
                    className="h-9 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] text-[#8E8E93]">{t.kit.ceilColor}</span>
                  <input
                    type="color"
                    value={activeRoom.ceilingColor}
                    onChange={(e) =>
                      updateRoom({
                        ...activeRoom,
                        ceilingColor: e.target.value,
                        ceilingAlbedo: hexToAlbedo(e.target.value),
                      })
                    }
                    className="h-9 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11.5px] text-[#8E8E93]">
                    {t.kit.wallSurface}
                  </span>
                  <select
                    value={activeRoom.wallClutter}
                    onChange={(e) =>
                      updateRoom({ ...activeRoom, wallClutter: e.target.value as WallClutter })
                    }
                    className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                  >
                    {(Object.keys(t.clutterLabels) as WallClutter[]).map((c) => (
                      <option key={c} value={c}>
                        {t.clutterLabels[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] text-[#8E8E93]">
                    {t.kit.ceilSurface}
                  </span>
                  <select
                    value={activeRoom.ceilingClutter}
                    onChange={(e) =>
                      updateRoom({ ...activeRoom, ceilingClutter: e.target.value as WallClutter })
                    }
                    className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
                  >
                    {(Object.keys(t.clutterLabels) as WallClutter[]).map((c) => (
                      <option key={c} value={c}>
                        {t.clutterLabels[c]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder={t.kit.newRoomPlaceholder}
              className="h-[40px] flex-1 rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3 text-[13px] text-[#F5F5F7] placeholder:text-[#8E8E93]"
            />
            <button
              type="button"
              onClick={createRoom}
              className="inline-flex h-[40px] shrink-0 items-center gap-1 rounded-[8px] bg-[#F5F5F7] px-3.5 text-[13px] font-medium text-[#000000]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              {t.kit.add}
            </button>
          </div>
        </section>

        {/* Section 3: Saved Presets & Backup */}
        <section className="flex flex-col gap-4 px-4 py-5">
          <div>
            <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-[#F5F5F7]">
              {t.kit.presetsTitle(state.customPresets.length)}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#8E8E93]">{t.kit.presetsDesc}</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => handleImport(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={handleExport}
              disabled={state.customPresets.length === 0}
              className="inline-flex h-[42px] items-center justify-center gap-2 rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] text-[13px] text-[#F5F5F7] hover:border-[#8E8E93] disabled:opacity-40"
            >
              <Download className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
              <span>{t.kit.exportJson}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-[42px] items-center justify-center gap-2 rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] text-[13px] text-[#F5F5F7] hover:border-[#8E8E93]"
            >
              <Upload className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
              <span>{t.kit.importJson}</span>
            </button>
          </div>

          {state.customPresets.length === 0 ? (
            <p className="text-[12.5px] text-[#8E8E93]">{t.kit.noPresets}</p>
          ) : (
            <div className="divide-y divide-[#1C1C1E] border-t border-[#1C1C1E]">
              {state.customPresets.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      openCustomPresetInStudio(p);
                      onNavigateStudio();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-[14px] font-medium text-[#F5F5F7]">{p.name}</div>
                    <div className="font-mono-tech mt-0.5 text-[11px] text-[#8E8E93]">
                      {getRoomDisplayName(p.scene.room, locale)} · {p.scene.camera.focalLengthMm}mm
                      f/{p.scene.camera.aperture}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCustomPreset(p.id)}
                    aria-label={t.kit.deletePreset}
                    className="p-2 text-[#8E8E93] hover:text-[#E06C65]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
