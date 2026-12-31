import { useRef, useState } from 'react';
import { Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { MODIFIER_LIST, STROBE_UNIT_LIST } from '../data/gear';
import { getRoomDisplayName } from '../data/localize';
import { hexToAlbedo } from '../data/rooms';
import type { ModifierId, RoomConfig, StrobeUnitId, WallClutter } from '../types/lighting';
import type { CustomPreset, Locale } from '../types/user';

interface KitRoomViewProps {
  onNavigateStudio: () => void;
}

export function KitRoomView({ onNavigateStudio }: KitRoomViewProps) {
  const {
    state,
    locale,
    t,
    setLocale,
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
  };

  const createRoom = () => {
    const clean = newRoomName.trim() || t.kit.defaultRoomName(state.rooms.length + 1);
    const room: RoomConfig = { ...activeRoom, id: `room-${Date.now()}`, name: clean };
    addRoom(room);
    setNewRoomName('');
  };

  const locales: Array<{ id: Locale; label: string }> = [
    { id: 'en', label: 'EN' },
    { id: 'hu', label: 'HU' },
  ];

  return (
    <div className="min-h-dvh bg-[#000000] pb-[calc(88px+env(safe-area-inset-bottom,0px))]">
      {/* Exact Emulsion ProfileView sticky header */}
      <header className="pt-safe sticky top-0 z-20 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-start justify-between gap-3 px-4 py-3.5">
          <div>
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#F5F5F7]">
              {t.kit.title}
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#6E6E73]">{t.kit.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={resetKit}
            className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-[6px] border border-[#2C2C2E] px-2.5 text-[12px] text-[#A1A1A6] hover:text-[#F5F5F7]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            {t.kit.resetKit}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl divide-y divide-[#1C1C1E]">
        {/* Section 1: Language */}
        <section className="flex items-center justify-between gap-4 px-4 py-5">
          <div>
            <h2 className="text-[14px] font-medium text-[#F5F5F7]">{t.kit.langTitle}</h2>
            <p className="mt-0.5 text-[12.5px] text-[#6E6E73]">{t.kit.langDesc}</p>
          </div>
          <div className="flex shrink-0 overflow-hidden rounded-[8px] border border-[#2C2C2E]">
            {locales.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLocale(l.id)}
                className={`font-mono-tech h-[36px] px-3.5 text-[12px] font-medium transition-colors ${
                  locale === l.id
                    ? 'bg-[#F5F5F7] text-[#000000]'
                    : 'bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </section>

        {/* Section 2: Owned Gear */}
        <section className="space-y-4 px-4 py-5">
          <h2 className="text-[14px] font-medium text-[#F5F5F7]">{t.kit.gearTitle}</h2>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.primaryStrobe}</span>
              <select
                value={state.kit.primaryStrobe}
                onChange={(e) => updateKit((prev) => ({ ...prev, primaryStrobe: e.target.value as StrobeUnitId }))}
                className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              >
                {STROBE_UNIT_LIST.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.shortName} ({u.wattSeconds} Ws)
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.secondaryStrobe}</span>
              <select
                value={state.kit.secondaryStrobe ?? 'none'}
                onChange={(e) =>
                  updateKit((prev) => ({
                    ...prev,
                    secondaryStrobe: e.target.value === 'none' ? null : (e.target.value as StrobeUnitId),
                  }))
                }
                className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              >
                <option value="none">{t.kit.none}</option>
                {STROBE_UNIT_LIST.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.shortName} ({u.wattSeconds} Ws)
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.stands}</span>
              <select
                value={state.kit.standCount}
                onChange={(e) => updateKit((prev) => ({ ...prev, standCount: Number(e.target.value) }))}
                className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              >
                {[0, 1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {t.kit.standOption(n)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.maxHeight}</span>
              <select
                value={state.kit.standMaxHeightM}
                onChange={(e) => updateKit((prev) => ({ ...prev, standMaxHeightM: Number(e.target.value) }))}
                className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              >
                {[1.8, 2.0, 2.2, 2.6, 3.0].map((h) => (
                  <option key={h} value={h}>
                    {h.toFixed(1)} m
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2 block sm:col-span-1">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.baseAperture}</span>
              <select
                value={state.kit.defaultAperture}
                onChange={(e) => updateKit((prev) => ({ ...prev, defaultAperture: Number(e.target.value) }))}
                className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              >
                {[2.0, 2.8, 4.0, 5.6, 8.0].map((f) => (
                  <option key={f} value={f}>
                    f/{f}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'hasAkR1Kit', label: t.kit.akR1Label },
                { key: 'hasColorGels', label: t.kit.gelsLabel },
                { key: 'hasX5WirelessTrigger', label: t.kit.triggerLabel },
              ] as const
            ).map((item) => {
              const on = state.kit[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => updateKit((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className={`h-[34px] rounded-full border px-3.5 text-[12.5px] font-medium ${
                    on
                      ? 'border-[#5CC994] bg-[#102119] text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-transparent text-[#6E6E73]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#1C1C1E] pt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[13.5px] font-medium text-[#F5F5F7]">{t.kit.reflectorLabel}</span>
                <p className="mt-0.5 text-[12.5px] text-[#6E6E73]">{t.kit.reflectorHint}</p>
              </div>
              <button
                type="button"
                onClick={() => updateKit((prev) => ({ ...prev, hasReflectorBoard: !prev.hasReflectorBoard }))}
                className={`h-[32px] shrink-0 rounded-full border px-3.5 text-[12px] font-medium ${
                  state.kit.hasReflectorBoard
                    ? 'border-[#5CC994] bg-[#102119] text-[#5CC994]'
                    : 'border-[#2C2C2E] bg-transparent text-[#6E6E73]'
                }`}
              >
                {state.kit.hasReflectorBoard ? t.studio.on : t.studio.off}
              </button>
            </div>
          </div>

          <div className="border-t border-[#1C1C1E] pt-4">
            <span className="mb-2.5 block text-[12px] text-[#6E6E73]">{t.kit.modifiersTitle}</span>
            <div className="flex flex-wrap gap-1.5">
              {MODIFIER_LIST.map((m) => {
                const owned = state.kit.ownedModifiers.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModifier(m.id)}
                    className={`rounded-full border px-3 py-1 text-[12px] ${
                      owned
                        ? 'border-[#F5F5F7] bg-[#1C1C1E] text-[#F5F5F7]'
                        : 'border-[#1C1C1E] bg-transparent text-[#6E6E73]'
                    }`}
                  >
                    {t.modifierLabels[m.id]}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: Rooms */}
        <section className="space-y-4 px-4 py-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-medium text-[#F5F5F7]">{t.kit.roomsTitle}</h2>
            {state.rooms.length > 1 ? (
              <button
                type="button"
                onClick={() => deleteRoom(activeRoom.id)}
                className="p-1.5 text-[#6E6E73] hover:text-[#E06C65]"
                aria-label={t.kit.deleteRoom}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {state.rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRoomId(r.id)}
                className={`h-[32px] rounded-full border px-3 text-[12px] font-medium ${
                  r.id === activeRoom.id
                    ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                    : 'border-[#2C2C2E] bg-transparent text-[#A1A1A6]'
                }`}
              >
                {getRoomDisplayName(r, locale)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.width}</span>
              <input
                type="number"
                step="0.1"
                min="2"
                max="10"
                value={activeRoom.widthM}
                onChange={(e) => updateRoom({ ...activeRoom, widthM: Math.max(2, Number(e.target.value) || 3) })}
                className="font-mono-tech h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.length}</span>
              <input
                type="number"
                step="0.1"
                min="2.5"
                max="12"
                value={activeRoom.lengthM}
                onChange={(e) => updateRoom({ ...activeRoom, lengthM: Math.max(2.5, Number(e.target.value) || 4) })}
                className="font-mono-tech h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.ceiling}</span>
              <input
                type="number"
                step="0.1"
                min="2.1"
                max="5"
                value={activeRoom.heightM}
                onChange={(e) => updateRoom({ ...activeRoom, heightM: Math.max(2.1, Number(e.target.value) || 2.7) })}
                className="font-mono-tech h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[13px] text-[#F5F5F7]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.wallColor}</span>
              <input
                type="color"
                value={activeRoom.wallColor}
                onChange={(e) =>
                  updateRoom({ ...activeRoom, wallColor: e.target.value, wallAlbedo: hexToAlbedo(e.target.value) })
                }
                className="h-9 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.ceilColor}</span>
              <input
                type="color"
                value={activeRoom.ceilingColor}
                onChange={(e) =>
                  updateRoom({ ...activeRoom, ceilingColor: e.target.value, ceilingAlbedo: hexToAlbedo(e.target.value) })
                }
                className="h-9 w-full cursor-pointer rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] p-0.5"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.wallSurface}</span>
              <select
                value={activeRoom.wallClutter}
                onChange={(e) => updateRoom({ ...activeRoom, wallClutter: e.target.value as WallClutter })}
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
              <span className="mb-1 block text-[12px] text-[#6E6E73]">{t.kit.ceilSurface}</span>
              <select
                value={activeRoom.ceilingClutter}
                onChange={(e) => updateRoom({ ...activeRoom, ceilingClutter: e.target.value as WallClutter })}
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

          <div className="flex gap-2">
            <input
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder={t.kit.newRoomPlaceholder}
              className="h-[38px] flex-1 rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3 text-[13px] text-[#F5F5F7] placeholder:text-[#6E6E73]"
            />
            <button
              type="button"
              onClick={createRoom}
              className="inline-flex h-[38px] shrink-0 items-center gap-1 rounded-[8px] bg-[#F5F5F7] px-3.5 text-[13px] font-medium text-[#000000]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              {t.kit.add}
            </button>
          </div>
        </section>

        {/* Section 4: Saved Custom Presets */}
        <section className="space-y-4 px-4 py-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-medium text-[#F5F5F7]">
                {t.kit.presetsTitle(state.customPresets.length)}
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#6E6E73]">{t.kit.presetsDesc}</p>
            </div>
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => handleImport(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-[34px] items-center gap-1 rounded-[8px] border border-[#2C2C2E] px-2.5 text-[12px] text-[#F5F5F7]"
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                {t.kit.importJson}
              </button>
              <button
                type="button"
                disabled={state.customPresets.length === 0}
                onClick={handleExport}
                className="inline-flex h-[34px] items-center gap-1 rounded-[8px] border border-[#2C2C2E] px-2.5 text-[12px] text-[#F5F5F7] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                {t.kit.exportJson}
              </button>
            </div>
          </div>

          {state.customPresets.length === 0 ? (
            <p className="py-4 text-[13.5px] text-[#6E6E73]">{t.kit.noPresets}</p>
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
                    <div className="truncate text-[14.5px] font-medium text-[#F5F5F7]">{p.name}</div>
                    <div className="font-mono-tech mt-0.5 text-[11.5px] text-[#6E6E73]">
                      {getRoomDisplayName(p.scene.room, locale)} · {p.scene.camera.focalLengthMm}mm f/{p.scene.camera.aperture}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCustomPreset(p.id)}
                    aria-label={t.kit.deletePreset}
                    className="p-2 text-[#6E6E73] hover:text-[#E06C65]"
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
