import { useRef, useState } from 'react';
import { Box, Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { MODIFIER_LIST, STROBE_UNIT_LIST, STROBE_UNITS } from '../data/gear';
import { CLUTTER_LABELS, hexToAlbedo } from '../data/rooms';
import type { ModifierId, RoomConfig, StrobeUnitId, WallClutter } from '../types/lighting';
import type { CustomPreset } from '../types/user';

interface KitRoomViewProps {
  onNavigateStudio: () => void;
}

export function KitRoomView({ onNavigateStudio }: KitRoomViewProps) {
  const {
    state,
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
    showToast('Exported custom presets JSON');
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as CustomPreset[];
      if (Array.isArray(parsed)) {
        importCustomPresets(parsed);
      } else {
        showToast('Invalid preset file');
      }
    } catch {
      showToast('Could not parse JSON file');
    }
  };

  const createRoom = () => {
    const clean = newRoomName.trim() || `Room ${state.rooms.length + 1}`;
    const room: RoomConfig = {
      ...activeRoom,
      id: `room-${Date.now()}`,
      name: clean,
    };
    addRoom(room);
    setNewRoomName('');
  };

  return (
    <main className="mx-auto min-h-dvh max-w-[1440px] space-y-6 px-4 pb-28 pt-5 md:px-6 md:pb-16 md:pt-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#6E6E73]">
            Equipment & Space Profile
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F5F5F7] md:text-3xl">
            My Kit & Saved Rooms
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A1A1A6] md:text-sm">
            Pre-loaded with your verified Godox V1 Mid, iT32 + X5, AK-R1 magnetic kit, gels, 1 stand,
            and 40 mm / 24–70 mm f/4 lenses. Every Atlas badge and power readout updates live.
          </p>
        </div>
        <button
          type="button"
          onClick={resetKit}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#111114] px-3 py-1.5 text-xs text-[#A1A1A6] hover:text-[#F5F5F7]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset default kit
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Gear Kit Card */}
        <section className="space-y-4 rounded-2xl border border-[#1C1C1E] bg-[#0A0A0C] p-5">
          <h2 className="text-base font-semibold text-[#F5F5F7]">Strobes & Stands</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">
                Primary Strobe
              </span>
              <select
                value={state.kit.primaryStrobe}
                onChange={(e) =>
                  updateKit((prev) => ({ ...prev, primaryStrobe: e.target.value as StrobeUnitId }))
                }
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              >
                {STROBE_UNIT_LIST.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.wattSeconds} Ws)
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-[10px] text-[#6E6E73]">
                {STROBE_UNITS[state.kit.primaryStrobe].note}
              </span>
            </label>

            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">
                Secondary Strobe
              </span>
              <select
                value={state.kit.secondaryStrobe ?? 'none'}
                onChange={(e) =>
                  updateKit((prev) => ({
                    ...prev,
                    secondaryStrobe: e.target.value === 'none' ? null : (e.target.value as StrobeUnitId),
                  }))
                }
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              >
                <option value="none">None</option>
                {STROBE_UNIT_LIST.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.wattSeconds} Ws)
                  </option>
                ))}
              </select>
              {state.kit.secondaryStrobe ? (
                <span className="mt-1 block text-[10px] text-[#6E6E73]">
                  {STROBE_UNITS[state.kit.secondaryStrobe].note}
                </span>
              ) : null}
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Stands</span>
              <select
                value={state.kit.standCount}
                onChange={(e) => updateKit((prev) => ({ ...prev, standCount: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              >
                {[0, 1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n} stand{n === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Max Height</span>
              <select
                value={state.kit.standMaxHeightM}
                onChange={(e) => updateKit((prev) => ({ ...prev, standMaxHeightM: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              >
                {[1.8, 2.0, 2.2, 2.6, 3.0].map((h) => (
                  <option key={h} value={h}>
                    {h.toFixed(1)} m
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2 block sm:col-span-1">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Base f-stop</span>
              <select
                value={state.kit.defaultAperture}
                onChange={(e) => updateKit((prev) => ({ ...prev, defaultAperture: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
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
                { key: 'hasAkR1Kit', label: 'Godox AK-R1 Kit' },
                { key: 'hasColorGels', label: 'Color Gels' },
                { key: 'hasX5WirelessTrigger', label: 'X5 / Radio Trigger' },
                { key: 'hasReflectorBoard', label: 'Foam Board / Reflector' },
              ] as const
            ).map((item) => {
              const on = state.kit[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => updateKit((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    on
                      ? 'border-[#5CC994]/50 bg-[#5CC994]/15 text-[#5CC994]'
                      : 'border-[#2C2C2E] bg-[#111114] text-[#6E6E73]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div>
            <span className="font-mono-tech mb-2 block text-[10px] uppercase text-[#6E6E73]">
              Owned Modifiers
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MODIFIER_LIST.map((m) => {
                const owned = state.kit.ownedModifiers.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModifier(m.id)}
                    className={`rounded-md border px-2 py-1 text-[11px] ${
                      owned
                        ? 'border-[#F5F5F7]/70 bg-[#1C1C1E] text-[#F5F5F7]'
                        : 'border-[#1C1C1E] bg-[#070709] text-[#6E6E73]'
                    }`}
                  >
                    {m.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Active Room Config */}
        <section className="space-y-4 rounded-2xl border border-[#1C1C1E] bg-[#0A0A0C] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#F5F5F7]">Rooms (Active Drives Atlas Badges)</h2>
            {state.rooms.length > 1 ? (
              <button
                type="button"
                onClick={() => deleteRoom(activeRoom.id)}
                className="rounded-lg border border-[#2C2C2E] p-1.5 text-[#6E6E73] hover:text-[#E06C65]"
                aria-label="Delete active room"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {state.rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRoomId(r.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs ${
                  r.id === activeRoom.id
                    ? 'border-[#F5F5F7] bg-[#F5F5F7] font-semibold text-black'
                    : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6]'
                }`}
              >
                {r.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Width (m)</span>
              <input
                type="number"
                step="0.1"
                min="2"
                max="10"
                value={activeRoom.widthM}
                onChange={(e) => updateRoom({ ...activeRoom, widthM: Math.max(2, Number(e.target.value) || 3) })}
                className="font-mono-tech w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              />
            </label>
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Length (m)</span>
              <input
                type="number"
                step="0.1"
                min="2.5"
                max="12"
                value={activeRoom.lengthM}
                onChange={(e) => updateRoom({ ...activeRoom, lengthM: Math.max(2.5, Number(e.target.value) || 4) })}
                className="font-mono-tech w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              />
            </label>
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Ceiling (m)</span>
              <input
                type="number"
                step="0.1"
                min="2.1"
                max="5"
                value={activeRoom.heightM}
                onChange={(e) => updateRoom({ ...activeRoom, heightM: Math.max(2.1, Number(e.target.value) || 2.7) })}
                className="font-mono-tech w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Wall Color</span>
              <div className="flex items-center gap-2">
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
                  className="h-9 w-12 cursor-pointer rounded-lg border border-[#2C2C2E] bg-[#111114] p-0.5"
                />
                <span className="font-mono-tech text-[11px] text-[#A1A1A6]">
                  ρ={activeRoom.wallAlbedo.toFixed(2)}
                </span>
              </div>
            </label>
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Ceiling Color</span>
              <div className="flex items-center gap-2">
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
                  className="h-9 w-12 cursor-pointer rounded-lg border border-[#2C2C2E] bg-[#111114] p-0.5"
                />
                <span className="font-mono-tech text-[11px] text-[#A1A1A6]">
                  ρ={activeRoom.ceilingAlbedo.toFixed(2)}
                </span>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Wall Surface</span>
              <select
                value={activeRoom.wallClutter}
                onChange={(e) => updateRoom({ ...activeRoom, wallClutter: e.target.value as WallClutter })}
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              >
                {(Object.keys(CLUTTER_LABELS) as WallClutter[]).map((c) => (
                  <option key={c} value={c}>
                    {CLUTTER_LABELS[c].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-mono-tech mb-1 block text-[10px] uppercase text-[#6E6E73]">Ceiling Surface</span>
              <select
                value={activeRoom.ceilingClutter}
                onChange={(e) => updateRoom({ ...activeRoom, ceilingClutter: e.target.value as WallClutter })}
                className="w-full rounded-lg border border-[#2C2C2E] bg-[#111114] px-2.5 py-2 text-xs text-[#F5F5F7]"
              >
                {(Object.keys(CLUTTER_LABELS) as WallClutter[]).map((c) => (
                  <option key={c} value={c}>
                    {CLUTTER_LABELS[c].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex gap-2 border-t border-[#1C1C1E] pt-3">
            <input
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="Duplicate as new room (e.g. Dining Room)"
              className="flex-1 rounded-lg border border-[#2C2C2E] bg-[#111114] px-3 py-1.5 text-xs text-[#F5F5F7] placeholder:text-[#6E6E73]"
            />
            <button
              type="button"
              onClick={createRoom}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F5F5F7] px-3 py-1.5 text-xs font-semibold text-black"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </section>
      </div>

      {/* Saved Custom Presets */}
      <section className="rounded-2xl border border-[#1C1C1E] bg-[#0A0A0C] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F5F5F7]">
              Custom Saved Presets ({state.customPresets.length})
            </h2>
            <p className="text-xs text-[#A1A1A6]">
              Tweaked lighting setups saved from Studio 3D. Back up or share via JSON anytime.
            </p>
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#111114] px-3 py-1.5 text-xs text-[#F5F5F7]"
            >
              <Upload className="h-3.5 w-3.5" /> Import JSON
            </button>
            <button
              type="button"
              disabled={state.customPresets.length === 0}
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#111114] px-3 py-1.5 text-xs text-[#F5F5F7] disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
          </div>
        </div>

        {state.customPresets.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-[#2C2C2E] py-8 text-center text-xs text-[#6E6E73]">
            No custom presets yet — open Studio 3D, tweak a light, and tap Save.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.customPresets.map((p) => (
              <div key={p.id} className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F5F5F7]">{p.name}</h3>
                  <button
                    type="button"
                    onClick={() => deleteCustomPreset(p.id)}
                    className="text-[#6E6E73] hover:text-[#E06C65]"
                    aria-label={`Delete ${p.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {p.note ? <p className="mt-1 text-xs text-[#A1A1A6]">{p.note}</p> : null}
                <p className="font-mono-tech mt-2 text-[10px] text-[#6E6E73]">
                  {p.scene.room.name} · {p.scene.camera.focalLengthMm}mm f/{p.scene.camera.aperture}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    openCustomPresetInStudio(p);
                    onNavigateStudio();
                  }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#18181C] py-1.5 text-xs font-medium text-[#F5F5F7] hover:bg-[#232327]"
                >
                  <Box className="h-3.5 w-3.5" />
                  Open in Studio 3D
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
