import { AlertTriangle, Bookmark, Box, CheckCircle2, GitCompare, Info, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/setups';
import { SUBJECT_TRAIT_GUIDES } from '../data/subjects';
import type { LightingSetup } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';
import { GlossaryText } from './GlossaryText';
import { SegmentBar } from './SegmentBar';

interface SetupDetailSheetProps {
  setup: LightingSetup;
  evaluation: SceneEvaluation;
  activeRoomName: string;
  bookmarked: boolean;
  inCompare: boolean;
  onClose: () => void;
  onToggleBookmark: () => void;
  onToggleCompare: () => void;
  onOpenStudio: (useActiveRoom: boolean) => void;
}

export function SetupDetailSheet({
  setup,
  evaluation,
  activeRoomName,
  bookmarked,
  inCompare,
  onClose,
  onToggleBookmark,
  onToggleCompare,
  onOpenStudio,
}: SetupDetailSheetProps) {
  const compat = evaluation.compatibility;
  const compatStyle =
    compat.status === 'ready'
      ? 'border-[#5CC994]/30 bg-[#5CC994]/10 text-[#5CC994]'
      : compat.status === 'adapt'
        ? 'border-[#E09F5A]/30 bg-[#E09F5A]/10 text-[#E09F5A]'
        : 'border-[#E06C65]/30 bg-[#E06C65]/10 text-[#E06C65]';

  const forgivenessTone =
    setup.forgiveness === 'forgiving'
      ? 'text-[#5CC994]'
      : setup.forgiveness === 'moderate'
        ? 'text-[#E09F5A]'
        : 'text-[#E06C65]';

  const recTraits = setup.recommendedTraits
    .map((id) => SUBJECT_TRAIT_GUIDES.find((t) => t.id === id)?.title)
    .filter(Boolean);
  const avoidTraits = setup.avoidTraits
    .map((id) => SUBJECT_TRAIT_GUIDES.find((t) => t.id === id)?.title)
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/80 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="thin-scroll max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[#2C2C2E] bg-[#0A0A0C] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#1C1C1E] bg-[#0A0A0C]/95 px-5 py-4 backdrop-blur-md">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                {CATEGORY_LABELS[setup.category].label}
              </span>
              <span className="text-[#2C2C2E]">•</span>
              <span className={`font-mono-tech text-[10px] uppercase ${forgivenessTone}`}>
                {setup.forgiveness}
              </span>
            </div>
            <h2 className="mt-1 text-xl font-semibold text-[#F5F5F7]">{setup.name}</h2>
            <p className="mt-0.5 text-xs text-[#A1A1A6]">{setup.tagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-[#2C2C2E] p-1.5 text-[#A1A1A6] hover:bg-[#1C1C1E] hover:text-[#F5F5F7]"
            aria-label="Close detail"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Primary action row */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenStudio(false)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#F5F5F7] px-4 py-2.5 text-xs font-semibold text-black hover:bg-white"
            >
              <Box className="h-4 w-4" />
              Open in 3D Studio
            </button>
            <button
              type="button"
              onClick={() => onOpenStudio(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2C2C2E] bg-[#111114] px-3.5 py-2.5 text-xs font-medium text-[#F5F5F7] hover:bg-[#1C1C1E]"
              title={`Load geometry inside "${activeRoomName}"`}
            >
              Test in My Room
            </button>
            <button
              type="button"
              onClick={onToggleCompare}
              className={`inline-flex items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-medium ${
                inCompare
                  ? 'border-[#F5F5F7] bg-[#F5F5F7] text-black'
                  : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6] hover:text-[#F5F5F7]'
              }`}
              aria-label="Toggle compare"
            >
              <GitCompare className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleBookmark}
              className={`inline-flex items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-medium ${
                bookmarked
                  ? 'border-[#5CC994]/50 bg-[#5CC994]/15 text-[#5CC994]'
                  : 'border-[#2C2C2E] bg-[#111114] text-[#A1A1A6] hover:text-[#F5F5F7]'
              }`}
              aria-label="Toggle bookmark"
            >
              <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Compatibility & 1-stand workaround */}
          <div className={`rounded-xl border p-3.5 ${compatStyle}`}>
            <div className="flex items-center gap-2 text-xs font-semibold">
              {compat.status === 'ready' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : compat.status === 'adapt' ? (
                <Info className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              <span>
                {compat.badge} · Tested in "{activeRoomName}"
              </span>
            </div>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed opacity-90">
              {compat.reasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
            {compat.workarounds.length > 0 ? (
              <div className="mt-2 border-t border-current/20 pt-2 text-xs">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider opacity-80">
                  Workaround
                </span>
                <p className="mt-0.5 opacity-95">{compat.workarounds[0]}</p>
              </div>
            ) : null}
            <p className="mt-2 text-[11px] text-[#A1A1A6]">
              <span className="text-[#F5F5F7]">Stand note: </span>
              {setup.standWorkaroundNote}
            </p>
          </div>

          {/* Metrics grid */}
          <div className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                Optical Profile (1–10)
              </span>
              <span className="font-mono-tech text-[11px] text-[#A1A1A6]">
                Ratio {evaluation.radiosity.keyFillRatioLabel} · BG −{Math.max(0, evaluation.backgroundFalloffEv).toFixed(1)} EV
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <SegmentBar label="Contrast" value={setup.metrics.contrast} />
              <SegmentBar label="Softness" value={setup.metrics.softness} />
              <SegmentBar label="BG Separation" value={setup.metrics.bgSeparation} />
              <SegmentBar label="Spill Immunity" value={setup.metrics.spillImmunity} />
              <SegmentBar label="Setup Speed" value={setup.metrics.setupSpeed} />
              <SegmentBar
                label="Forgiveness"
                value={setup.metrics.forgiveness}
                tone={setup.metrics.forgiveness >= 7 ? 'pro' : setup.metrics.forgiveness >= 5 ? 'caution' : 'warn'}
              />
            </div>
          </div>

          {/* 5-part academic breakdown */}
          <div className="space-y-4">
            <section className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
              <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                1 · What It Is
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E5E5EA]">
                <GlossaryText text={setup.breakdown.whatItIs} />
              </p>
            </section>

            <section className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
              <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#5CC994]">
                2 · Target Result
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E5E5EA]">
                <GlossaryText text={setup.breakdown.targetResult} />
              </p>
            </section>

            <section className="rounded-xl border border-[#E09F5A]/25 bg-[#111114] p-4">
              <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#E09F5A]">
                3 · Mistakes & Visual Tells
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#D1D1D6]">
                {setup.breakdown.mistakesAndTells.map((m, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1 text-[#E09F5A]">•</span>
                    <span>
                      <GlossaryText text={m} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-lg bg-[#E06C65]/10 px-3 py-2 text-xs text-[#E06C65]">
                <strong>Fastest way to ruin it: </strong>
                {setup.fastestWayToRuin}
              </p>
            </section>

            <section className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
                <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                  4a · Objective Physics
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D1D1D6]">
                  <GlossaryText text={setup.breakdown.objectivePhysics} />
                </p>
              </div>
              <div className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
                <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
                  4b · Subjective Craft
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D1D1D6]">
                  <GlossaryText text={setup.breakdown.subjectiveCraft} />
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
              <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#F5F5F7]">
                5 · When Breaking The Rule Works
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1A6]">
                <GlossaryText text={setup.breakdown.whenBreakingWorks} />
              </p>
            </section>
          </div>

          {/* Subject traits quick tags */}
          {recTraits.length > 0 || avoidTraits.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {recTraits.length > 0 ? (
                <div className="rounded-xl border border-[#1C1C1E] bg-[#0F1210] p-3.5">
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#5CC994]">
                    Shines on
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {recTraits.map((t) => (
                      <span key={t} className="rounded-md bg-[#5CC994]/12 px-2 py-0.5 text-[11px] text-[#5CC994]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              {avoidTraits.length > 0 ? (
                <div className="rounded-xl border border-[#1C1C1E] bg-[#141010] p-3.5">
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#E06C65]">
                    Watch out on
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {avoidTraits.map((t) => (
                      <span key={t} className="rounded-md bg-[#E06C65]/12 px-2 py-0.5 text-[11px] text-[#E06C65]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
