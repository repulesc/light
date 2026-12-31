import { useState } from 'react';
import { AlertCircle, Box, Check, Eye } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SETUP_BY_ID } from '../data/setups';
import { NON_LIGHTING_CHECKLIST, SUBJECT_TRAIT_GUIDES } from '../data/subjects';
import { GlossaryText } from './GlossaryText';

interface SubjectsViewProps {
  onNavigateStudio: () => void;
}

export function SubjectsView({ onNavigateStudio }: SubjectsViewProps) {
  const { openSetupInStudio, setStudioScene } = useAppState();
  const [selectedId, setSelectedId] = useState<string>(SUBJECT_TRAIT_GUIDES[0].id);

  const openLinkedInStudio = (setupId: string, enableGlasses?: boolean) => {
    openSetupInStudio(setupId, false);
    if (enableGlasses) {
      setStudioScene((prev) => ({ ...prev, glasses: true }));
    }
    onNavigateStudio();
  };

  return (
    <main className="mx-auto min-h-dvh max-w-[1440px] px-4 pb-28 pt-5 md:px-6 md:pb-16 md:pt-7">
      <div>
        <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#6E6E73]">
          Subject & Optical Craft Matrix
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F5F5F7] md:text-3xl">
          Adapting Light to Real Faces
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A1A1A6] md:text-sm">
          Instead of fake 3D skin sliders, this matrix pairs optical geometry rules (grazing vs. axial angles,
          specular vs. diffuse contrast, Family of Angles) with real portrait traits.
        </p>
      </div>

      {/* Honest "Check Before Moving a Light" card */}
      <section className="mt-5 rounded-2xl border border-[#2C2C2E] bg-[#0D0D10] p-4 md:p-5">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#E09F5A]" />
          <h2 className="text-sm font-semibold text-[#F5F5F7]">Check Before Moving a Light</h2>
        </div>
        <p className="mt-1 text-xs text-[#A1A1A6]">
          Half of "bad lighting" breakdowns have nothing to do with strobes. Run these four checks first:
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {NON_LIGHTING_CHECKLIST.map((item) => (
            <div key={item.id} className="rounded-xl border border-[#1C1C1E] bg-[#141418] p-3">
              <h3 className="text-xs font-semibold text-[#F5F5F7]">{item.title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1A6]">
                <GlossaryText text={item.detail} />
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Trait Cards Grid */}
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {SUBJECT_TRAIT_GUIDES.map((guide) => {
          const isFocused = selectedId === guide.id;
          return (
            <article
              key={guide.id}
              onClick={() => setSelectedId(guide.id)}
              className={`rounded-2xl border p-4 transition-colors md:p-5 ${
                isFocused
                  ? 'border-[#3A3A40] bg-[#111114]'
                  : 'border-[#1C1C1E] bg-[#0A0A0C] hover:border-[#2C2C2E]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F5F5F7]">{guide.title}</h2>
                  <p className="text-xs text-[#6E6E73]">{guide.subtitle}</p>
                </div>
                {guide.previewGlasses ? (
                  <span className="font-mono-tech rounded border border-[#5CC994]/30 bg-[#5CC994]/10 px-2 py-0.5 text-[10px] text-[#5CC994]">
                    3D GLARE CHECK
                  </span>
                ) : null}
              </div>

              <div className="mt-3 rounded-xl border border-[#1C1C1E] bg-black/50 p-3">
                <span className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#6E6E73]">
                  Optical Cause
                </span>
                <p className="mt-1 text-xs leading-relaxed text-[#D1D1D6]">
                  <GlossaryText text={guide.opticalCause} />
                </p>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="font-mono-tech flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#5CC994]">
                    <Check className="h-3 w-3" /> Do this
                  </span>
                  <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#D1D1D6]">
                    {guide.recommendedAdjustments.map((adj, i) => (
                      <li key={i}>• <GlossaryText text={adj} /></li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-mono-tech flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#E06C65]">
                    <AlertCircle className="h-3 w-3" /> Avoid
                  </span>
                  <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#A1A1A6]">
                    {guide.avoidActions.map((av, i) => (
                      <li key={i}>• {av}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="mt-3 rounded-lg border border-[#1C1C1E] bg-[#16161B] px-3 py-2 text-xs text-[#F5F5F7]">
                <span className="font-semibold text-[#5CC994]">Rule of thumb: </span>
                {guide.quickTip}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {guide.linkedSetupIds.map((sid) => {
                  const s = SETUP_BY_ID[sid];
                  if (!s) return null;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openLinkedInStudio(sid, guide.previewGlasses);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#18181C] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F7] hover:bg-[#232327]"
                    >
                      <Box className="h-3 w-3 text-[#A1A1A6]" />
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
