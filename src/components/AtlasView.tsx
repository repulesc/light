import { useMemo, useState } from 'react';
import { Bookmark, Box, GitCompare, Search } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { CATEGORY_LABELS, LIGHTING_SETUPS } from '../data/setups';
import { evaluateScene } from '../lib/physics';
import type { ForgivenessTier, LightingSetup, SetupCategory } from '../types/lighting';
import { SetupDetailSheet } from './SetupDetailSheet';

interface AtlasViewProps {
  onNavigateStudio: () => void;
}

const CATEGORIES: Array<{ id: 'all' | SetupCategory | 'saved'; label: string }> = [
  { id: 'all', label: 'All (28)' },
  { id: 'window', label: 'Window' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'one-light', label: '1-Light' },
  { id: 'two-light', label: '2-Light' },
  { id: 'experimental', label: 'Experimental' },
  { id: 'saved', label: 'Saved' },
];

export function AtlasView({ onNavigateStudio }: AtlasViewProps) {
  const { state, activeRoom, openSetupInStudio, toggleBookmark, toggleCompare } = useAppState();
  const [category, setCategory] = useState<'all' | SetupCategory | 'saved'>('all');
  const [forgiveness, setForgiveness] = useState<'all' | ForgivenessTier>('all');
  const [onlyReady, setOnlyReady] = useState(false);
  const [query, setQuery] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);

  // Live evaluate every setup inside the user's ACTIVE room and kit!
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return evaluated.filter(({ setup, eval: ev }) => {
      if (category === 'saved' && !state.bookmarkedIds.includes(setup.id)) return false;
      if (category !== 'all' && category !== 'saved' && setup.category !== category) return false;
      if (forgiveness !== 'all' && setup.forgiveness !== forgiveness) return false;
      if (onlyReady && ev.compatibility.status === 'conflict') return false;
      if (q) {
        const hay = `${setup.name} ${setup.tagline} ${setup.intentTags.join(' ')} ${setup.breakdown.whatItIs}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluated, category, forgiveness, onlyReady, query, state.bookmarkedIds]);

  const detailItem = detailId ? evaluated.find((x) => x.setup.id === detailId) ?? null : null;

  const compatBadge = (status: 'ready' | 'adapt' | 'conflict') =>
    status === 'ready'
      ? { cls: 'text-[#5CC994] bg-[#5CC994]/12 border-[#5CC994]/25', text: 'Ready' }
      : status === 'adapt'
        ? { cls: 'text-[#E09F5A] bg-[#E09F5A]/12 border-[#E09F5A]/25', text: 'Adapt' }
        : { cls: 'text-[#E06C65] bg-[#E06C65]/12 border-[#E06C65]/25', text: 'Conflict' };

  return (
    <main className="mx-auto min-h-dvh max-w-[1440px] px-4 pb-28 pt-5 md:px-6 md:pb-16 md:pt-7">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#6E6E73]">
            Optical Atlas · Active room: <span className="text-[#A1A1A6]">{activeRoom.name}</span>
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F5F5F7] md:text-3xl">
            Portrait Lighting Setups
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A1A1A6] md:text-sm">
            28 canonical, modern, and rule-breaking setups scored deterministically against your{' '}
            <span className="text-[#F5F5F7]">{state.kit.standCount}-stand</span> kit and room physics.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E73]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search setups, traits…"
            className="w-full rounded-xl border border-[#2C2C2E] bg-[#0A0A0C] py-2 pl-9 pr-3 text-xs text-[#F5F5F7] placeholder:text-[#6E6E73] focus:border-[#48484A] focus:outline-none"
          />
        </div>
      </div>

      {/* Category & filter rails */}
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="scroll-rail flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#F5F5F7] bg-[#F5F5F7] text-black'
                    : 'border-[#1C1C1E] bg-[#0A0A0C] text-[#A1A1A6] hover:border-[#2C2C2E] hover:text-[#F5F5F7]'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'forgiving', 'moderate', 'finicky'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setForgiveness(tier)}
              className={`rounded-md border px-2 py-1 text-[11px] capitalize ${
                forgiveness === tier
                  ? 'border-[#48484A] bg-[#1C1C1E] text-[#F5F5F7]'
                  : 'border-[#1C1C1E] bg-transparent text-[#6E6E73] hover:text-[#A1A1A6]'
              }`}
            >
              {tier === 'all' ? 'Any difficulty' : tier}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOnlyReady((v) => !v)}
            className={`rounded-md border px-2.5 py-1 text-[11px] ${
              onlyReady
                ? 'border-[#5CC994]/40 bg-[#5CC994]/15 text-[#5CC994]'
                : 'border-[#1C1C1E] text-[#6E6E73] hover:text-[#A1A1A6]'
            }`}
          >
            Hide conflicts
          </button>
        </div>
      </div>

      {/* Cards grid */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(({ setup, eval: ev }) => {
          const badge = compatBadge(ev.compatibility.status);
          const inComp = state.compareIds.includes(setup.id);
          const isSaved = state.bookmarkedIds.includes(setup.id);
          return (
            <article
              key={setup.id}
              onClick={() => setDetailId(setup.id)}
              className="group flex cursor-pointer flex-col rounded-2xl border border-[#1C1C1E] bg-[#0A0A0C] p-4 transition-colors hover:border-[#2C2C2E] hover:bg-[#111114]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#6E6E73]">
                  {CATEGORY_LABELS[setup.category].short} ·{' '}
                  {setup.lightCount === 0 ? 'Natural' : `${setup.lightCount}-Light`}
                </span>
                <span className={`font-mono-tech rounded border px-1.5 py-0.5 text-[10px] ${badge.cls}`}>
                  {badge.text}
                </span>
              </div>

              <h2 className="mt-2 text-base font-semibold text-[#F5F5F7] group-hover:text-white">
                {setup.name}
              </h2>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A1A1A6]">
                {setup.tagline}
              </p>

              {/* Micro optical metrics */}
              <div className="font-mono-tech mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#1C1C1E] bg-black/50 px-2.5 py-2 text-[10px]">
                <div>
                  <span className="block text-[#6E6E73]">RATIO</span>
                  <span className="text-[#F5F5F7]">{ev.radiosity.keyFillRatioLabel}</span>
                </div>
                <div>
                  <span className="block text-[#6E6E73]">SOFTNESS</span>
                  <span className="text-[#F5F5F7]">{setup.metrics.softness}/10</span>
                </div>
                <div>
                  <span className="block text-[#6E6E73]">FORGIVE</span>
                  <span
                    className={
                      setup.forgiveness === 'forgiving'
                        ? 'text-[#5CC994]'
                        : setup.forgiveness === 'moderate'
                          ? 'text-[#E09F5A]'
                          : 'text-[#E06C65]'
                    }
                  >
                    {setup.forgiveness}
                  </span>
                </div>
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openSetupInStudio(setup.id, false);
                    onNavigateStudio();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#141418] px-2.5 py-1.5 text-[11px] font-medium text-[#F5F5F7] hover:bg-[#1C1C1E]"
                >
                  <Box className="h-3.5 w-3.5" />
                  3D Study Room
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCompare(setup.id);
                    }}
                    className={`rounded-lg border p-1.5 transition-colors ${
                      inComp
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-black'
                        : 'border-[#1C1C1E] text-[#6E6E73] hover:border-[#2C2C2E] hover:text-[#F5F5F7]'
                    }`}
                    aria-label={`Compare ${setup.name}`}
                    title="Add to side-by-side compare"
                  >
                    <GitCompare className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBookmark(setup.id);
                    }}
                    className={`rounded-lg border p-1.5 transition-colors ${
                      isSaved
                        ? 'border-[#5CC994]/40 bg-[#5CC994]/15 text-[#5CC994]'
                        : 'border-[#1C1C1E] text-[#6E6E73] hover:border-[#2C2C2E] hover:text-[#F5F5F7]'
                    }`}
                    aria-label={`Bookmark ${setup.name}`}
                  >
                    <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#1C1C1E] bg-[#0A0A0C] p-10 text-center">
          <p className="text-sm text-[#A1A1A6]">No setups match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setForgiveness('all');
              setOnlyReady(false);
              setQuery('');
            }}
            className="mt-3 rounded-lg border border-[#2C2C2E] px-3 py-1.5 text-xs text-[#F5F5F7] hover:bg-[#1C1C1E]"
          >
            Reset filters
          </button>
        </div>
      ) : null}

      {detailItem ? (
        <SetupDetailSheet
          setup={detailItem.setup as LightingSetup}
          evaluation={detailItem.eval}
          activeRoomName={activeRoom.name}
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
    </main>
  );
}
