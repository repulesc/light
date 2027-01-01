import { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { APP_NAME } from '../config/app';
import { useAppState } from '../context/AppStateContext';
import { getRoomDisplayName, getSetupText } from '../data/localize';
import { LIGHTING_SETUPS } from '../data/setups';
import { evaluateScene } from '../lib/physics';
import type { SetupCategory } from '../types/lighting';
import { SetupDetailSheet } from './SetupDetailSheet';
import { SetupRow } from './SetupRow';

interface AtlasViewProps {
  onNavigateStudio: () => void;
}

export function AtlasView({ onNavigateStudio }: AtlasViewProps) {
  const { state, locale, t, setLocale, activeRoom, openSetupInStudio, toggleBookmark, toggleCompare } =
    useAppState();
  const [category, setCategory] = useState<'all' | SetupCategory | 'saved'>('all');
  const [myGearOnly, setMyGearOnly] = useState(true);
  const [query, setQuery] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);

  const evaluated = useMemo(() => {
    return LIGHTING_SETUPS.map((setup) => {
      const sceneWithRoom = {
        ...setup.scene,
        room: { ...activeRoom, posture: setup.scene.room.posture },
        camera: { ...setup.scene.camera, aperture: state.kit.defaultAperture },
      };
      return {
        setup,
        eval: evaluateScene(sceneWithRoom, state.kit, setup),
      };
    });
  }, [activeRoom, state.kit]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ownedStrobes = (state.kit.primaryStrobe ? 1 : 0) + (state.kit.secondaryStrobe ? 1 : 0);

    return evaluated.filter(({ setup }) => {
      if (category === 'saved' && !state.bookmarkedIds.includes(setup.id)) return false;
      if (category !== 'all' && category !== 'saved' && setup.category !== category) return false;
      if (myGearOnly) {
        if (setup.requiresReflector && !state.kit.hasReflectorBoard) return false;
        if (setup.requiresDiffuserMount && !state.kit.hasDiffuserMount) return false;
        const activeLights = setup.scene.lights.filter((l) => l.enabled).length;
        if (activeLights > ownedStrobes) return false;
      }
      if (q) {
        const txt = getSetupText(setup, locale);
        const hay = `${txt.name} ${txt.tagline} ${setup.name} ${setup.intentTags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluated, category, myGearOnly, query, state.bookmarkedIds, state.kit, locale]);

  const categoryTabs: Array<{ id: 'all' | SetupCategory | 'saved'; label: string }> = [
    { id: 'all', label: t.atlas.all },
    { id: 'window', label: t.categories.window },
    { id: 'bounce', label: t.categories.bounce },
    { id: 'single-strobe', label: t.categories['single-strobe'] },
    { id: 'two-source', label: t.categories['two-source'] },
    { id: 'saved', label: t.atlas.saved },
  ];

  const detailItem = detailId ? evaluated.find((x) => x.setup.id === detailId) ?? null : null;

  return (
    <div className="min-h-dvh bg-[#000000]">
      {/* Refined Swiss OLED top header: LIGHT dominates, quiet monochrome My Kit & inline EN/HU, flush hairline tab rail */}
      <header className="pt-safe sticky top-0 z-20 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-3 px-4 pb-2.5 pt-3.5">
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-mono-tech text-[15px] font-semibold tracking-[0.20em] text-[#F5F5F7]">
                {APP_NAME}
              </h1>
              <span className="font-mono-tech text-[12px] text-[#8E8E93]">
                {rows.length}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMyGearOnly((prev) => !prev)}
                aria-pressed={myGearOnly}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[12px] font-medium transition-colors ${
                  myGearOnly
                    ? 'text-[#F5F5F7] underline decoration-[#5C5C62] underline-offset-4'
                    : 'text-[#8E8E93] hover:text-[#D1D1D6]'
                }`}
              >
                {myGearOnly ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : null}
                <span>{t.atlas.myKitShort}</span>
              </button>

              <span className="h-3 w-px bg-[#2C2C2E]" aria-hidden="true" />

              <div
                className="font-mono-tech flex shrink-0 items-center gap-1 text-[11.5px] tracking-[0.06em]"
                role="group"
                aria-label="Language"
              >
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  aria-pressed={locale === 'en'}
                  className={
                    locale === 'en'
                      ? 'font-semibold text-[#F5F5F7]'
                      : 'text-[#6E6E73] hover:text-[#A1A1A6]'
                  }
                >
                  EN
                </button>
                <span className="text-[#3A3A3E]" aria-hidden="true">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => setLocale('hu')}
                  aria-pressed={locale === 'hu'}
                  className={
                    locale === 'hu'
                      ? 'font-semibold text-[#F5F5F7]'
                      : 'text-[#6E6E73] hover:text-[#A1A1A6]'
                  }
                >
                  HU
                </button>
              </div>
            </div>
          </div>

          <div className="px-4 pb-2">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#8E8E93]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.atlas.searchPlaceholder}
                aria-label={t.atlas.searchPlaceholder}
                className="h-[38px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] pl-9 pr-9 text-[14px] text-[#F5F5F7] placeholder:text-[#8E8E93] focus:border-[#F5F5F7] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t.atlas.clearSearch}
                  className="absolute right-0 flex h-[38px] w-9 items-center justify-center text-[#8E8E93] hover:text-[#F5F5F7]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              ) : null}
            </div>
          </div>

          {/* Flush Swiss hairline tab rail */}
          <nav
            aria-label="Categories"
            className="scroll-rail flex items-center gap-5 overflow-x-auto px-4"
          >
            {categoryTabs.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`relative shrink-0 whitespace-nowrap py-2.5 text-[13px] font-medium transition-colors ${
                    active ? 'text-[#F5F5F7]' : 'text-[#8E8E93] hover:text-[#D1D1D6]'
                  }`}
                >
                  {tab.label}
                  {active ? (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#F5F5F7]"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Hairline list (zero cards, zero mystery dots!) */}
      <main
        className={`mx-auto max-w-2xl ${
          state.compareIds.length > 0
            ? 'pb-[calc(150px+env(safe-area-inset-bottom,0px))]'
            : 'pb-[calc(84px+env(safe-area-inset-bottom,0px))]'
        }`}
      >
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <p className="text-[14px] text-[#A1A1A6]">{t.atlas.noResults}</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setMyGearOnly(false);
              }}
              className="h-[38px] rounded-[8px] border border-[#2C2C2E] px-4 text-[13px] text-[#F5F5F7] hover:border-[#6E6E73]"
            >
              {t.atlas.resetFilters}
            </button>
          </div>
        ) : (
          rows.map(({ setup, eval: ev }) => (
            <SetupRow
              key={setup.id}
              setup={setup}
              evaluation={ev}
              selected={state.compareIds.includes(setup.id)}
              onOpenDetail={(id) => setDetailId(id)}
              onToggleCompare={toggleCompare}
            />
          ))
        )}
      </main>

      {detailItem ? (
        <SetupDetailSheet
          setup={detailItem.setup}
          evaluation={detailItem.eval}
          activeRoomName={getRoomDisplayName(activeRoom, locale)}
          bookmarked={state.bookmarkedIds.includes(detailItem.setup.id)}
          inCompare={state.compareIds.includes(detailItem.setup.id)}
          onClose={() => setDetailId(null)}
          onToggleBookmark={() => toggleBookmark(detailItem.setup.id)}
          onToggleCompare={() => toggleCompare(detailItem.setup.id)}
          onOpenStudio={(useActiveRoom) => {
            openSetupInStudio(detailItem.setup.id, useActiveRoom);
            setDetailId(null);
            onNavigateStudio();
          }}
        />
      ) : null}
    </div>
  );
}
