import { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getSetupText } from '../data/localize';
import { LIGHTING_SETUPS } from '../data/setups';
import { evaluateScene } from '../lib/physics';
import type { SetupCategory } from '../types/lighting';

interface PresetPickerSheetProps {
  activeSetupId: string | null;
  onSelect: (setupId: string) => void;
  onClose: () => void;
}

const CATEGORY_ORDER: SetupCategory[] = [
  'window',
  'bounce',
  'single-strobe',
  'two-source',
];

export function PresetPickerSheet({ activeSetupId, onSelect, onClose }: PresetPickerSheetProps) {
  const { state, locale, t, activeRoom } = useAppState();
  const [query, setQuery] = useState('');
  const [myGearOnly, setMyGearOnly] = useState(true);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ownedStrobes = (state.kit.primaryStrobe ? 1 : 0) + (state.kit.secondaryStrobe ? 1 : 0);

    const filtered = LIGHTING_SETUPS.filter((s) => {
      if (myGearOnly) {
        if (s.requiresReflector && !state.kit.hasReflectorBoard) return false;
        if (s.requiresDiffuserMount && !state.kit.hasDiffuserMount) return false;
        if (s.scene.lights.filter((l) => l.enabled).length > ownedStrobes) return false;
      }
      if (q) {
        const txt = getSetupText(s, locale);
        const hay = `${txt.name} ${txt.tagline} ${s.name} ${s.intentTags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return CATEGORY_ORDER.map((cat) => ({
      cat,
      items: filtered
        .filter((s) => s.category === cat)
        .map((setup) => {
          const ev = evaluateScene(
            {
              ...setup.scene,
              room: { ...activeRoom, posture: setup.scene.room.posture },
              camera: { ...setup.scene.camera, aperture: state.kit.defaultAperture },
            },
            state.kit,
            setup,
          );
          return { setup, ev };
        }),
    })).filter((g) => g.items.length > 0);
  }, [query, myGearOnly, state.kit, locale, activeRoom]);

  return (
    <div
      className="fixed inset-0 z-[65] flex flex-col bg-[#000000]"
      role="dialog"
      aria-modal="true"
      aria-label={t.studio.pickerTitle}
    >
      <header className="pt-safe shrink-0 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <div className="flex h-[54px] items-center justify-between px-4">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[#F5F5F7]">
              {t.studio.pickerTitle}
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMyGearOnly((prev) => !prev)}
                aria-pressed={myGearOnly}
                className={`inline-flex items-center gap-1 text-[12px] font-medium transition-colors ${
                  myGearOnly
                    ? 'text-[#F5F5F7] underline decoration-[#5C5C62] underline-offset-4'
                    : 'text-[#8E8E93] hover:text-[#D1D1D6]'
                }`}
              >
                {myGearOnly ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : null}
                <span>{t.atlas.myKitShort}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.atlas.detailClose}
                className="-mr-2 flex h-9 w-9 items-center justify-center text-[#A1A1A6] hover:text-[#F5F5F7]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="px-4 pb-3">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#8E8E93]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.studio.pickerSearch}
                aria-label={t.studio.pickerSearch}
                autoFocus
                className="h-[40px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] pl-9 pr-9 text-[14px] text-[#F5F5F7] placeholder:text-[#8E8E93] focus:border-[#F5F5F7] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t.atlas.clearSearch}
                  className="absolute right-0 flex h-10 w-9 items-center justify-center text-[#8E8E93] hover:text-[#F5F5F7]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto pb-[calc(2rem+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto max-w-2xl">
          {grouped.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <p className="text-[14px] text-[#A1A1A6]">{t.atlas.noResults}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setMyGearOnly(false);
                }}
                className="h-[38px] rounded-[8px] border border-[#2C2C2E] px-4 text-[13.5px] text-[#F5F5F7]"
              >
                {t.atlas.resetFilters}
              </button>
            </div>
          ) : (
            grouped.map(({ cat, items }) => (
              <section key={cat}>
                <div className="sticky top-0 z-10 border-b border-[#1C1C1E] bg-[#060608]/95 px-4 py-2.5 backdrop-blur-sm">
                  <span className="font-mono-tech text-[12px] uppercase tracking-[0.07em] text-[#8E8E93]">
                    {t.categoryHeadings[cat]} · {items.length}
                  </span>
                </div>
                <div className="divide-y divide-[#1C1C1E]">
                  {items.map(({ setup, ev }) => {
                    const txt = getSetupText(setup, locale);
                    const isActive = setup.id === activeSetupId;
                    return (
                      <button
                        key={setup.id}
                        type="button"
                        onClick={() => onSelect(setup.id)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#0A0A0C] active:bg-[#0E0E12] ${
                          isActive ? 'bg-[#0C0C0F]' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[15px] font-medium tracking-[-0.015em] text-[#F5F5F7]">
                              {txt.name}
                            </span>
                            <span className="font-mono-tech shrink-0 rounded-[3px] border border-[#26262A] bg-[#0D0D10] px-1.5 py-[2px] text-[12px] leading-none text-[#8E8E93]">
                              {t.atlas.lightCount(setup.lightCount)}
                            </span>
                            <span className="font-mono-tech shrink-0 text-[12px] text-[#8E8E93]">
                              {ev.radiosity.keyFillRatioLabel}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-1 text-[13.5px] leading-[1.4] text-[#A1A1A6]">
                            {txt.tagline}
                          </p>
                        </div>
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                          {isActive ? (
                            <Check className="h-4 w-4 text-[#F5F5F7]" strokeWidth={2} />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
