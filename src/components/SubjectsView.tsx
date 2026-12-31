import { useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getChecklistText, getSetupText, getSubjectText } from '../data/localize';
import { SETUP_BY_ID } from '../data/setups';
import { NON_LIGHTING_CHECKLIST, SUBJECT_TRAIT_GUIDES } from '../data/subjects';
import { GlossaryText } from './GlossaryText';

interface SubjectsViewProps {
  onNavigateStudio: () => void;
}

export function SubjectsView({ onNavigateStudio }: SubjectsViewProps) {
  const { locale, t, setLocale, openSetupInStudio, setStudioScene } = useAppState();
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const activeGuide = detailId ? SUBJECT_TRAIT_GUIDES.find((g) => g.id === detailId) ?? null : null;
  const activeTxt = activeGuide ? getSubjectText(activeGuide, locale) : null;

  const openLinkedInStudio = (setupId: string, enableGlasses?: boolean) => {
    openSetupInStudio(setupId, false);
    if (enableGlasses) {
      setStudioScene((prev) => ({ ...prev, glasses: true }));
    }
    setDetailId(null);
    onNavigateStudio();
  };

  return (
    <div className="min-h-dvh bg-[#000000]">
      {/* Exact Emulsion sticky header */}
      <header className="pt-safe sticky top-0 z-20 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-baseline justify-between gap-3 px-4 py-3.5">
          <div>
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#F5F5F7]">
              {t.subjects.title}
            </h1>
            <p className="mt-0.5 text-[13px] text-[#6E6E73]">{t.subjects.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setLocale(locale === 'en' ? 'hu' : 'en')}
            className="font-mono-tech shrink-0 rounded-[5px] border border-[#2C2C2E] bg-[#0A0A0C] px-2 py-0.5 text-[11px] font-medium text-[#F5F5F7] hover:border-[#6E6E73]"
          >
            {locale === 'en' ? 'HU' : 'EN'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl pb-[calc(88px+env(safe-area-inset-bottom,0px))]">
        {/* Quiet collapsible non-lighting checklist */}
        <section className="border-b border-[#1C1C1E]">
          <button
            type="button"
            onClick={() => setChecklistOpen((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[#0A0A0C]"
          >
            <div>
              <span className="text-[14px] font-medium text-[#E09F5A]">{t.subjects.checklistTitle}</span>
              <span className="ml-2 text-[12.5px] text-[#6E6E73]">(4)</span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#6E6E73] transition-transform ${checklistOpen ? 'rotate-180' : ''}`}
              strokeWidth={1.5}
            />
          </button>
          {checklistOpen ? (
            <div className="space-y-3 px-4 pb-4">
              <p className="text-[13px] text-[#A1A1A6]">{t.subjects.checklistIntro}</p>
              <ul className="space-y-2.5 text-[13.5px] leading-[1.48] text-[#D1D1D6]">
                {NON_LIGHTING_CHECKLIST.map((item) => {
                  const ct = getChecklistText(item, locale);
                  return (
                    <li key={item.id}>
                      <span className="font-medium text-[#F5F5F7]">{ct.title}: </span>
                      <GlossaryText text={ct.detail} />
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </section>

        {/* Zero-card pure hairline list of 10 optical face/trait guides */}
        {SUBJECT_TRAIT_GUIDES.map((guide) => {
          const gt = getSubjectText(guide, locale);
          return (
            <button
              key={guide.id}
              type="button"
              onClick={() => setDetailId(guide.id)}
              className="flex w-full items-center justify-between gap-3 border-b border-[#1C1C1E] px-4 py-4 text-left transition-colors hover:bg-[#0A0A0C] active:bg-[#0A0A0C]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[15px] font-medium tracking-[-0.015em] text-[#F5F5F7]">
                    {gt.title}
                  </span>
                  {guide.previewGlasses ? (
                    <span className="font-mono-tech shrink-0 rounded-[3px] border border-[#5CC994]/30 bg-[#102119] px-1.5 py-[2px] text-[10.5px] leading-none text-[#5CC994]">
                      {t.subjects.glareBadge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-1 text-[13px] text-[#A1A1A6]">{gt.subtitle}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#6E6E73]" strokeWidth={1.5} />
            </button>
          );
        })}
      </main>

      {/* Clean Emulsion full-screen Subject Detail Sheet */}
      {activeGuide && activeTxt ? (
        <div className="fixed inset-0 z-[60] flex flex-col bg-[#000000]" role="dialog" aria-modal="true">
          <header className="pt-safe shrink-0 border-b border-[#1C1C1E] bg-[#000000]/95 backdrop-blur-md">
            <div className="mx-auto flex h-[52px] max-w-2xl items-center justify-between px-4">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
                {t.subjects.title}
              </span>
              <button
                type="button"
                onClick={() => setDetailId(null)}
                aria-label={t.subjects.close}
                className="-mr-2 flex h-10 w-10 items-center justify-center text-[#A1A1A6] hover:text-[#F5F5F7]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto pb-[calc(3rem+env(safe-area-inset-bottom,0px))]">
            <div className="mx-auto max-w-2xl divide-y divide-[#1C1C1E]">
              <section className="px-4 py-5">
                <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[#F5F5F7]">
                  {activeTxt.title}
                </h2>
                <p className="mt-1.5 text-[14px] text-[#A1A1A6]">{activeTxt.subtitle}</p>
                <p className="mt-4 border-l-2 border-[#5CC994] pl-3 text-[14px] leading-[1.52] text-[#F5F5F7]">
                  <span className="font-medium text-[#5CC994]">{t.subjects.ruleOfThumb}: </span>
                  {activeTxt.quickTip}
                </p>
              </section>

              <section className="px-4 py-5">
                <h3 className="font-mono-tech mb-2 text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
                  {t.subjects.opticalCause}
                </h3>
                <p className="text-[14.5px] leading-[1.58] text-[#D1D1D6]">
                  <GlossaryText text={activeTxt.opticalCause} />
                </p>
              </section>

              <section className="px-4 py-5">
                <h3 className="font-mono-tech mb-2.5 text-[11px] uppercase tracking-[0.08em] text-[#5CC994]">
                  {t.subjects.doThis}
                </h3>
                <ul className="space-y-2 text-[14.5px] leading-[1.55] text-[#E5E5EA]">
                  {activeTxt.recommendedAdjustments.map((adj, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="text-[#5CC994]">+</span>
                      <span>
                        <GlossaryText text={adj} />
                      </span>
                    </li>
                  ))}
                </ul>

                <h3 className="font-mono-tech mb-2.5 mt-6 text-[11px] uppercase tracking-[0.08em] text-[#E06C65]">
                  {t.subjects.avoid}
                </h3>
                <ul className="space-y-2 text-[14.5px] leading-[1.55] text-[#A1A1A6]">
                  {activeTxt.avoidActions.map((av, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="text-[#E06C65]">−</span>
                      <span>{av}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="px-4 py-5">
                <h3 className="font-mono-tech mb-3 text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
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
                        onClick={() => openLinkedInStudio(sid, activeGuide.previewGlasses)}
                        className="flex h-[44px] w-full items-center justify-between rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-3.5 text-[13.5px] font-medium text-[#F5F5F7] hover:border-[#6E6E73]"
                      >
                        <span>{getSetupText(s, locale).name}</span>
                        <ChevronRight className="h-4 w-4 text-[#6E6E73]" strokeWidth={1.5} />
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
