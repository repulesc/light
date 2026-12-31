import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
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

  const categoryPills: Array<{ id: 'all' | SetupCategory | 'saved'; label: string }> = [
    { id: 'all', label: t.atlas.all },
    { id: 'window', label: t.categories.window },
    { id: 'bounce', label: t.categories.bounce },
    { id: 'editorial', label: t.categories.editorial },
    { id: 'classical', label: t.categories.classical },
    { id: 'two-light', label: t.categories['two-light'] },
    { id: 'saved', label: t.atlas.saved },
  ];

  const detailItem = detailId ? evaluated.find((x) => x.setup.id === detailId) ?? null : null;

  return (
    <div className="min-h-dvh bg-[#000000]">
      {/* Exact Emulsion sticky top header: Title + My Gear + count + EN/HU, Search, ONE clean pill row */}
      <header className="pt-safe sticky top-0 z-20 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
            <h1 className="font-mono-tech text-[13px] font-semibold tracking-[0.16em] text-[#F5F5F7]">
              {APP_NAME}
            </h1>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setMyGearOnly((prev) => !prev)}
                aria-pressed={myGearOnly}
                className={`h-[26px] shrink-0 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                  myGearOnly
                    ? 'border-[#5CC994] bg-[#102119] text-[#5CC994]'
                    : 'border-[#2C2C2E] bg-transparent text-[#A1A1A6] hover:text-[#F5F5F7]'
                }`}
              >
                {t.atlas.myGear}
              </button>
              <span className="font-mono-tech shrink-0 text-[11px] text-[#6E6E73]">
                <span className="sm:hidden">{rows.length}</span>
                <span className="hidden sm:inline">{t.atlas.resultsCount(rows.length)}</span>
              </span>
              <button
                type="button"
                onClick={() => setLocale(locale === 'en' ? 'hu' : 'en')}
                className="font-mono-tech h-[26px] shrink-0 rounded-[5px] border border-[#2C2C2E] bg-[#0A0A0C] px-2 text-[11px] font-medium text-[#F5F5F7] hover:border-[#6E6E73]"
                aria-label="Toggle language"
              >
                {locale === 'en' ? 'HU' : 'EN'}
              </button>
            </div>
          </div>

          <div className="px-4 pb-2.5">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#6E6E73]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.atlas.searchPlaceholder}
                aria-label={t.atlas.searchPlaceholder}
                className="h-[40px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] pl-9 pr-9 text-[14px] text-[#F5F5F7] placeholder:text-[#6E6E73] focus:border-[#F5F5F7] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t.atlas.clearSearch}
                  className="absolute right-0 flex h-10 w-9 items-center justify-center text-[#6E6E73] hover:text-[#F5F5F7]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              ) : null}
            </div>
          </div>

          <div className="scroll-rail flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5">
            {categoryPills.map((pill) => {
              const active = category === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setCategory(pill.id)}
                  className={`h-[31px] shrink-0 whitespace-nowrap rounded-full border px-2.5 text-[12px] font-medium transition-colors ${
                    active
                      ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                      : 'border-[#2C2C2E] bg-transparent text-[#A1A1A6] hover:text-[#F5F5F7]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Hairline list (zero cards!) */}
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
