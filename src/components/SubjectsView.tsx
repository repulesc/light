import { ChevronRight } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getChecklistText, getSetupText, getSubjectText } from '../data/localize';
import { SETUP_BY_ID } from '../data/setups';
import { NON_LIGHTING_CHECKLIST, SUBJECT_TRAIT_GUIDES } from '../data/subjects';
import { GlossaryText } from './GlossaryText';
import { LocaleSwitch } from './LocaleSwitch';

interface SubjectsViewProps {
  onNavigateStudio: () => void;
}

const GEOMETRY_IDS = new Set([
  'eyeglasses',
  'prominent-nose',
  'deep-set-eyes',
  'wide-round-face',
  'narrow-angular',
  'bald-crown',
]);

const SKIN_IDS = new Set([
  'young-smooth',
  'mature-textured',
  'tired-eyes',
  'dark-skin',
]);

export function SubjectsView({ onNavigateStudio }: SubjectsViewProps) {
  const {
    locale,
    t,
    selectedSubjectId: selectedId,
    setSelectedSubjectId: setSelectedId,
    setStudioSubjectFilter,
    setOpenStudioPresetsTab,
    openSetupInStudio,
  } = useAppState();

  const geometryGuides = SUBJECT_TRAIT_GUIDES.filter((g) => GEOMETRY_IDS.has(g.id));
  const skinGuides = SUBJECT_TRAIT_GUIDES.filter((g) => SKIN_IDS.has(g.id));
  const extraGuides = SUBJECT_TRAIT_GUIDES.filter(
    (g) => !GEOMETRY_IDS.has(g.id) && !SKIN_IDS.has(g.id),
  );
  const allGeo = [...geometryGuides, ...extraGuides];

  const isChecklist = selectedId === 'checklist';
  const activeGuide = isChecklist
    ? null
    : SUBJECT_TRAIT_GUIDES.find((g) => g.id === selectedId) ?? SUBJECT_TRAIT_GUIDES[0];
  const activeTxt = activeGuide ? getSubjectText(activeGuide, locale) : null;

  const openLinkedInStudio = (setupId: string, openPresetsRail = false) => {
    if (activeGuide) setStudioSubjectFilter(activeGuide.id);
    setOpenStudioPresetsTab(openPresetsRail);
    openSetupInStudio(setupId, false);
    onNavigateStudio();
  };

  return (
    <div className="min-h-dvh bg-[#000000] pb-[calc(84px+env(safe-area-inset-bottom,0px))]">
      <header className="pt-safe sticky top-0 z-20 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-start justify-between gap-3 px-4 py-3.5 lg:px-6">
          <div>
            <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-[#F5F5F7]">
              {t.subjects.title}
            </h1>
            <p className="mt-0.5 text-[13px] text-[#8E8E93]">{t.subjects.subtitle}</p>
          </div>
          <div className="pt-1">
            <LocaleSwitch />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl lg:grid lg:grid-cols-[312px_1fr] lg:items-start">
        {/* Desktop left index rail */}
        <aside className="hidden border-r border-[#1C1C1E] py-4 lg:sticky lg:top-[73px] lg:block lg:max-h-[calc(100dvh-133px)] lg:overflow-y-auto">
          <div className="px-4 pb-1.5">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#8E8E93]">
              {t.subjects.groupGeometry}
            </span>
          </div>
          <div className="mb-4">
            {allGeo.map((g) => {
              const gt = getSubjectText(g, locale);
              const active = selectedId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedId(g.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex w-full items-center justify-between gap-2 border-l-2 px-4 py-2.5 text-left text-[13.5px] leading-snug transition-colors ${
                    active
                      ? 'border-[#F5F5F7] bg-[#141417] font-medium text-[#F5F5F7]'
                      : 'border-transparent text-[#A1A1A6] hover:bg-[#0A0A0D] hover:text-[#F5F5F7]'
                  }`}
                >
                  <span>{gt.title}</span>
                  {g.previewGlasses ? (
                    <span className="font-mono-tech shrink-0 text-[10.5px] text-[#8E8E93]">
                      {t.subjects.glareBadge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="px-4 pb-1.5">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#8E8E93]">
              {t.subjects.groupSkin}
            </span>
          </div>
          <div className="mb-4">
            {skinGuides.map((g) => {
              const gt = getSubjectText(g, locale);
              const active = selectedId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedId(g.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex w-full items-center justify-between gap-2 border-l-2 px-4 py-2.5 text-left text-[13.5px] leading-snug transition-colors ${
                    active
                      ? 'border-[#F5F5F7] bg-[#141417] font-medium text-[#F5F5F7]'
                      : 'border-transparent text-[#A1A1A6] hover:bg-[#0A0A0D] hover:text-[#F5F5F7]'
                  }`}
                >
                  <span>{gt.title}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#1C1C1E] pt-3">
            <button
              type="button"
              onClick={() => setSelectedId('checklist')}
              aria-current={isChecklist ? 'true' : undefined}
              className={`flex w-full items-center justify-between border-l-2 px-4 py-2.5 text-left text-[13.5px] transition-colors ${
                isChecklist
                  ? 'border-[#F5F5F7] bg-[#141417] font-medium text-[#F5F5F7]'
                  : 'border-transparent text-[#A1A1A6] hover:bg-[#0A0A0D] hover:text-[#F5F5F7]'
              }`}
            >
              <span>{t.subjects.checklistTitle}</span>
              <span className="font-mono-tech text-[11.5px] text-[#8E8E93]">4</span>
            </button>
          </div>
        </aside>

        {/* Mobile compact grouped monochrome trait selector */}
        <section className="space-y-3 border-b border-[#1C1C1E] px-4 py-4 lg:hidden">
          <div>
            <div className="font-mono-tech mb-1.5 text-[11px] uppercase tracking-[0.07em] text-[#8E8E93]">
              {t.subjects.groupGeometry}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allGeo.map((g) => {
                const active = selectedId === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedId(g.id)}
                    aria-pressed={active}
                    className={`rounded-[7px] border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                      active
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                    }`}
                  >
                    {getSubjectText(g, locale).title}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="font-mono-tech mb-1.5 text-[11px] uppercase tracking-[0.07em] text-[#8E8E93]">
              {t.subjects.groupSkin}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {skinGuides.map((g) => {
                const active = selectedId === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedId(g.id)}
                    aria-pressed={active}
                    className={`rounded-[7px] border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                      active
                        ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                        : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6]'
                    }`}
                  >
                    {getSubjectText(g, locale).title}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedId('checklist')}
                aria-pressed={isChecklist}
                className={`rounded-[7px] border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  isChecklist
                    ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                    : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#D89B58]'
                }`}
              >
                {t.subjects.checklistTitle}
              </button>
            </div>
          </div>
        </section>

        {/* Live Optical Diagnosis reading stage (always inline — zero modals!) */}
        <article className="px-4 py-6 lg:px-8 lg:py-7">
          {isChecklist ? (
            <div className="max-w-2xl space-y-5">
              <div className="border-b border-[#1C1C1E] pb-4">
                <span className="font-mono-tech text-[11.5px] uppercase tracking-[0.08em] text-[#8E8E93]">
                  {t.subjects.title}
                </span>
                <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-[#F5F5F7]">
                  {t.subjects.checklistTitle}
                </h2>
                <p className="mt-1.5 text-[14px] text-[#A1A1A6]">
                  {t.subjects.checklistIntro}
                </p>
              </div>
              <div className="divide-y divide-[#1C1C1E]">
                {NON_LIGHTING_CHECKLIST.map((item, idx) => {
                  const ct = getChecklistText(item, locale);
                  return (
                    <div key={item.id} className="flex gap-4 py-4">
                      <span className="font-mono-tech shrink-0 pt-0.5 text-[12px] text-[#8E8E93]">
                        0{idx + 1}
                      </span>
                      <div>
                        <h3 className="text-[15px] font-medium text-[#F5F5F7]">{ct.title}</h3>
                        <p className="mt-1 text-[14.5px] leading-[1.58] text-[#D1D1D6]">
                          <GlossaryText text={ct.detail} />
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeGuide && activeTxt ? (
            <div className="max-w-2xl divide-y divide-[#1C1C1E]">
              <section className="pb-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tech text-[11.5px] uppercase tracking-[0.08em] text-[#8E8E93]">
                    {GEOMETRY_IDS.has(activeGuide.id)
                      ? t.subjects.groupGeometry
                      : t.subjects.groupSkin}
                  </span>
                  {activeGuide.previewGlasses ? (
                    <span className="font-mono-tech rounded-[3px] border border-[#2C2C2E] bg-[#0D0D10] px-1.5 py-[2px] text-[11px] leading-none text-[#A1A1A6]">
                      {t.subjects.glareBadge}
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.025em] text-[#F5F5F7]">
                  {activeTxt.title}
                </h2>
                <p className="mt-1 text-[14px] text-[#A1A1A6]">{activeTxt.subtitle}</p>

                <p className="mt-4 border-l-2 border-[#F5F5F7] pl-3.5 text-[14.5px] leading-[1.55] text-[#F5F5F7]">
                  <span className="font-mono-tech mr-1.5 text-[11.5px] uppercase tracking-[0.06em] text-[#8E8E93]">
                    {t.subjects.ruleOfThumb}
                  </span>
                  {activeTxt.quickTip}
                </p>
              </section>

              <section className="py-5">
                <h3 className="font-mono-tech mb-2 text-[11.5px] uppercase tracking-[0.08em] text-[#8E8E93]">
                  {t.subjects.opticalCause}
                </h3>
                <p className="text-[14.5px] leading-[1.6] text-[#D1D1D6]">
                  <GlossaryText text={activeTxt.opticalCause} />
                </p>
              </section>

              <section className="grid grid-cols-1 gap-6 py-5 md:grid-cols-2">
                <div>
                  <h3 className="font-mono-tech mb-2.5 text-[11.5px] uppercase tracking-[0.08em] text-[#5CC994]">
                    {t.subjects.doThis}
                  </h3>
                  <ul className="space-y-2.5 text-[14px] leading-[1.55] text-[#E5E5EA]">
                    {activeTxt.recommendedAdjustments.map((adj, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="text-[#5CC994]">+</span>
                        <span>
                          <GlossaryText text={adj} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-mono-tech mb-2.5 text-[11.5px] uppercase tracking-[0.08em] text-[#E06C65]">
                    {t.subjects.avoid}
                  </h3>
                  <ul className="space-y-2.5 text-[14px] leading-[1.55] text-[#A1A1A6]">
                    {activeTxt.avoidActions.map((av, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="text-[#E06C65]">−</span>
                        <span>{av}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <section className="pt-5">
                <h3 className="font-mono-tech mb-3 text-[11.5px] uppercase tracking-[0.08em] text-[#8E8E93]">
                  {t.subjects.openInStudio}
                </h3>
                <div className="space-y-2">
                  {activeGuide.linkedSetupIds.map((sid) => {
                    const s = SETUP_BY_ID[sid];
                    if (!s) return null;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => openLinkedInStudio(sid, false)}
                        className="flex h-[44px] w-full items-center justify-between rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3.5 text-[14px] font-medium text-[#F5F5F7] transition-colors hover:border-[#6E6E73]"
                      >
                        <span>{getSetupText(s, locale).name}</span>
                        <ChevronRight className="h-4 w-4 text-[#8E8E93]" strokeWidth={1.5} />
                      </button>
                    );
                  })}
                  {activeGuide.linkedSetupIds[0] ? (
                    <button
                      type="button"
                      onClick={() => openLinkedInStudio(activeGuide.linkedSetupIds[0], true)}
                      className="mt-2 flex h-[40px] w-full items-center justify-center rounded-[8px] border border-dashed border-[#3A3A3E] bg-transparent px-3.5 text-[13px] font-medium text-[#A1A1A6] transition-colors hover:border-[#8E8E93] hover:text-[#F5F5F7]"
                    >
                      {t.subjects.rankAllInStudio}
                    </button>
                  ) : null}
                </div>
              </section>
            </div>
          ) : null}
        </article>
      </main>
    </div>
  );
}
