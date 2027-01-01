import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getSetupText, getSubjectText } from '../data/localize';
import { LIGHTING_SETUPS } from '../data/setups';
import { SUBJECT_TRAIT_GUIDES } from '../data/subjects';
import { evaluateScene } from '../lib/physics';
import type { LightingSetup, SetupCategory } from '../types/lighting';
import type { UserKit } from '../types/user';

export const CATEGORY_ORDER: SetupCategory[] = [
  'window',
  'bounce',
  'single-strobe',
  'two-source',
];

export type SubjectTier = 'recommended' | 'adaptable' | 'avoid';

/**
 * Shared ordered setup list so Studio `<` / `>` paging matches the exact
 * numbered order visible inside PresetListPanel (both grouped by category
 * and 3-tier ranked when a Subject / Arcvonás filter is active).
 */
export function getOrderedStudioSetups(
  kit: UserKit,
  myGearOnly: boolean,
  subjectTraitId: string | null,
): {
  ordered: LightingSetup[];
  groups: Array<{
    key: string;
    labelKey: SetupCategory | SubjectTier;
    tone: 'neutral' | 'good' | 'muted' | 'bad';
    items: LightingSetup[];
  }>;
} {
  const ownedStrobes = (kit.primaryStrobe ? 1 : 0) + (kit.secondaryStrobe ? 1 : 0);

  const filtered = LIGHTING_SETUPS.filter((s) => {
    if (myGearOnly) {
      if (s.requiresReflector && !kit.hasReflectorBoard) return false;
      if (s.requiresDiffuserMount && !kit.hasDiffuserMount) return false;
      if (s.scene.lights.filter((l) => l.enabled).length > ownedStrobes) return false;
    }
    return true;
  });

  if (subjectTraitId) {
    const guide = SUBJECT_TRAIT_GUIDES.find((g) => g.id === subjectTraitId);
    const linked = new Set(guide?.linkedSetupIds ?? []);
    const recommended: LightingSetup[] = [];
    const adaptable: LightingSetup[] = [];
    const avoid: LightingSetup[] = [];

    for (const s of filtered) {
      if (s.avoidTraits.includes(subjectTraitId)) {
        avoid.push(s);
      } else if (s.recommendedTraits.includes(subjectTraitId) || linked.has(s.id)) {
        recommended.push(s);
      } else {
        adaptable.push(s);
      }
    }

    const groups = (
      [
        { key: 'recommended', labelKey: 'recommended' as const, tone: 'good' as const, items: recommended },
        { key: 'adaptable', labelKey: 'adaptable' as const, tone: 'muted' as const, items: adaptable },
        { key: 'avoid', labelKey: 'avoid' as const, tone: 'bad' as const, items: avoid },
      ]
    ).filter((g) => g.items.length > 0);

    return { ordered: groups.flatMap((g) => g.items), groups };
  }

  const groups = CATEGORY_ORDER.map((cat) => ({
    key: cat,
    labelKey: cat,
    tone: 'neutral' as const,
    items: filtered.filter((s) => s.category === cat),
  })).filter((g) => g.items.length > 0);

  return { ordered: groups.flatMap((g) => g.items), groups };
}

interface PresetListPanelProps {
  activeSetupId: string | null;
  myGearOnly: boolean;
  onToggleMyGear: () => void;
  onSelect: (setupId: string) => void;
  autoFocusSearch?: boolean;
  /** Increment to force scrolling back to activeSetupId (e.g. when switching to Presets tab). */
  scrollTrigger?: number;
}

export function PresetListPanel({
  activeSetupId,
  myGearOnly,
  onToggleMyGear,
  onSelect,
  autoFocusSearch = false,
  scrollTrigger = 0,
}: PresetListPanelProps) {
  const {
    state,
    locale,
    t,
    activeRoom,
    studioSubjectFilter,
    setStudioSubjectFilter,
  } = useAppState();
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  const { ordered, groups } = useMemo(
    () => getOrderedStudioSetups(state.kit, myGearOnly, studioSubjectFilter),
    [state.kit, myGearOnly, studioSubjectFilter],
  );

  // Numbering always matches the full ordered pager index (01..N)
  const indexMap = useMemo(() => {
    const m = new Map<string, number>();
    ordered.forEach((s, i) => m.set(s.id, i + 1));
    return m;
  }, [ordered]);

  const evalMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const setup of ordered) {
      const ev = evaluateScene(
        {
          ...setup.scene,
          room: { ...activeRoom, posture: setup.scene.room.posture },
          camera: { ...setup.scene.camera, aperture: state.kit.defaultAperture },
        },
        state.kit,
        setup,
      );
      m.set(setup.id, ev.radiosity.keyFillRatioLabel);
    }
    return m;
  }, [ordered, activeRoom, state.kit]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((s) => {
          const txt = getSetupText(s, locale);
          const hay = `${txt.name} ${txt.tagline} ${s.name} ${s.intentTags.join(' ')}`.toLowerCase();
          return hay.includes(q);
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, query, locale]);

  // Smoothly center the currently active preset whenever panel opens or preset changes
  useEffect(() => {
    if (!activeSetupId || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-setup-id="${activeSetupId}"]`);
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'auto' });
    }
  }, [activeSetupId, scrollTrigger, studioSubjectFilter]);

  const getGroupHeading = (labelKey: SetupCategory | SubjectTier) => {
    if (labelKey === 'recommended') return t.studio.tierRecommended;
    if (labelKey === 'adaptable') return t.studio.tierAdaptable;
    if (labelKey === 'avoid') return t.studio.tierAvoid;
    return t.categoryHeadings[labelKey];
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Compact filter strip: Search + My Kit toggle + Subject 3-tier dropdown */}
      <div className="shrink-0 space-y-2 border-b border-[#1C1C1E] bg-[#000000] px-3 py-2.5">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8E8E93]"
            strokeWidth={1.6}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.studio.pickerSearch}
            aria-label={t.studio.pickerSearch}
            autoFocus={autoFocusSearch}
            className="h-[34px] w-full rounded-[7px] border border-[#2C2C2E] bg-[#0A0A0C] pl-8 pr-8 text-[13px] text-[#F5F5F7] placeholder:text-[#8E8E93] focus:border-[#F5F5F7] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.atlas.clearSearch}
              className="absolute right-0 flex h-[34px] w-8 items-center justify-center text-[#8E8E93] hover:text-[#F5F5F7]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-1.5">
            <span className="font-mono-tech shrink-0 text-[10.5px] uppercase tracking-[0.06em] text-[#8E8E93]">
              {t.studio.subjectFilterLabel}
            </span>
            <select
              value={studioSubjectFilter ?? ''}
              onChange={(e) => setStudioSubjectFilter(e.target.value || null)}
              aria-label={t.studio.subjectFilterLabel}
              className="h-[32px] min-w-0 flex-1 truncate rounded-[7px] border border-[#2C2C2E] bg-[#0A0A0C] px-2 text-[12px] text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none"
            >
              <option value="">{t.studio.subjectFilterAll}</option>
              {SUBJECT_TRAIT_GUIDES.map((g) => (
                <option key={g.id} value={g.id}>
                  {getSubjectText(g, locale).title}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleMyGear}
            aria-pressed={myGearOnly}
            className={`inline-flex h-[32px] shrink-0 items-center gap-1 rounded-[7px] border px-2 text-[11.5px] font-medium transition-colors ${
              myGearOnly
                ? 'border-[#5C5C62] bg-[#141418] text-[#F5F5F7]'
                : 'border-[#2C2C2E] bg-transparent text-[#8E8E93] hover:text-[#D1D1D6]'
            }`}
          >
            {myGearOnly ? <Check className="h-3 w-3" strokeWidth={2} /> : null}
            <span>{t.atlas.myKitShort}</span>
          </button>
        </div>
      </div>

      {/* Scrollable numbered list */}
      <div ref={listRef} className="thin-scroll min-h-0 flex-1 overflow-y-auto">
        {filteredGroups.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 px-5 py-12 text-center">
            <p className="text-[13px] text-[#A1A1A6]">{t.atlas.noResults}</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setStudioSubjectFilter(null);
                if (myGearOnly) onToggleMyGear();
              }}
              className="h-[34px] rounded-[7px] border border-[#2C2C2E] px-3.5 text-[12.5px] text-[#F5F5F7]"
            >
              {t.atlas.resetFilters}
            </button>
          </div>
        ) : (
          filteredGroups.map((g) => (
            <section key={g.key}>
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#1C1C1E] bg-[#060608]/95 px-3.5 py-2 backdrop-blur-sm">
                <span
                  className={`font-mono-tech text-[11px] uppercase tracking-[0.07em] ${
                    g.tone === 'good'
                      ? 'text-[#5CC994]'
                      : g.tone === 'bad'
                        ? 'text-[#E06C65]'
                        : 'text-[#8E8E93]'
                  }`}
                >
                  {getGroupHeading(g.labelKey)}
                </span>
                <span className="font-mono-tech text-[11px] text-[#6E6E73]">
                  {g.items.length}
                </span>
              </div>
              <div className="divide-y divide-[#1C1C1E]">
                {g.items.map((setup) => {
                  const txt = getSetupText(setup, locale);
                  const isActive = setup.id === activeSetupId;
                  const num = indexMap.get(setup.id) ?? 0;
                  const ratio = evalMap.get(setup.id) ?? '';
                  return (
                    <button
                      key={setup.id}
                      data-setup-id={setup.id}
                      type="button"
                      onClick={() => onSelect(setup.id)}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-[#0D0D11] ${
                        isActive ? 'border-l-2 border-[#F5F5F7] bg-[#121216] pl-3' : ''
                      }`}
                    >
                      <span className="font-mono-tech shrink-0 pt-0.5 text-[11px] text-[#6E6E73]">
                        {String(num).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`truncate text-[13.5px] tracking-[-0.01em] ${
                              isActive ? 'font-semibold text-[#F5F5F7]' : 'font-medium text-[#E5E5EA]'
                            }`}
                          >
                            {txt.name}
                          </span>
                          <span className="font-mono-tech shrink-0 text-[11px] text-[#8E8E93]">
                            {ratio}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[12px] leading-snug text-[#8E8E93]">
                          {txt.tagline}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
