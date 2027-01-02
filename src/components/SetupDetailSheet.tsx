import { Bookmark, Check, Plus, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getSetupText, getSubjectText } from '../data/localize';
import { MASTER_STUDIES } from '../data/setupVariants';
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

function DatasheetCell({
  label,
  value,
  borderTop,
  borderLeft,
}: {
  label: string;
  value: string;
  borderTop?: boolean;
  borderLeft?: boolean;
}) {
  return (
    <div
      className={`px-3.5 py-2.5 ${borderTop ? 'border-t border-[#1C1C1E]' : ''} ${
        borderLeft ? 'border-l border-[#1C1C1E]' : ''
      }`}
    >
      <div className="font-mono-tech text-[10.5px] uppercase tracking-[0.06em] text-[#6E6E73]">
        {label}
      </div>
      <div className="font-mono-tech mt-0.5 text-[13.5px] font-medium text-[#F5F5F7]">
        {value}
      </div>
    </div>
  );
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
  const { locale, t } = useAppState();
  const txt = getSetupText(setup, locale);
  const compat = evaluation.compatibility;

  const forgiveLabel =
    setup.forgiveness === 'forgiving'
      ? t.atlas.forgiving
      : setup.forgiveness === 'moderate'
        ? t.atlas.moderate
        : t.atlas.finicky;

  const roomFitLabel =
    compat.status === 'ready'
      ? t.atlas.ready
      : compat.status === 'adapt'
        ? t.atlas.adapt
        : t.atlas.conflict;

  const recTraits = setup.recommendedTraits
    .map((id) => {
      const g = SUBJECT_TRAIT_GUIDES.find((x) => x.id === id);
      return g ? getSubjectText(g, locale).title : null;
    })
    .filter(Boolean);

  const avoidTraits = setup.avoidTraits
    .map((id) => {
      const g = SUBJECT_TRAIT_GUIDES.find((x) => x.id === id);
      return g ? getSubjectText(g, locale).title : null;
    })
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-[#000000]"
      role="dialog"
      aria-modal="true"
      aria-label={txt.name}
    >
      {/* Clean Emulsion sticky header */}
      <header className="pt-safe shrink-0 border-b border-[#1C1C1E] bg-[#000000]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-2xl items-center justify-between px-4">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
            {t.categories[setup.category]}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-label={t.atlas.bookmarkAria}
              className={`flex h-10 w-10 items-center justify-center ${
                bookmarked ? 'text-[#5CC994]' : 'text-[#A1A1A6] hover:text-[#F5F5F7]'
              }`}
            >
              <Bookmark className="h-[18px] w-[18px]" fill={bookmarked ? 'currentColor' : 'none'} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.atlas.detailClose}
              className="-mr-2 flex h-10 w-10 items-center justify-center text-[#A1A1A6] hover:text-[#F5F5F7]"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto pb-[calc(3rem+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto max-w-2xl divide-y divide-[#1C1C1E]">
          {/* Layer 1: Overview */}
          <section className="px-4 py-5">
            <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.025em] text-[#F5F5F7]">
              {txt.name}
            </h2>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="font-mono-tech rounded-[4px] border border-[#2C2C2E] bg-[#141416] px-2 py-[3px] text-[12px] leading-none text-[#F5F5F7]">
                {t.atlas.lightCount(setup.lightCount)}
              </span>
              <span className="font-mono-tech text-[12px] text-[#A1A1A6]">{forgiveLabel}</span>
              <span className="text-[#2C2C2E]">·</span>
              <span
                className="font-mono-tech text-[12px]"
                style={{
                  color:
                    compat.status === 'ready'
                      ? '#5CC994'
                      : compat.status === 'conflict'
                        ? '#E06C65'
                        : '#E09F5A',
                }}
              >
                {roomFitLabel}
              </span>
            </div>

            <p className="mt-3.5 text-[14.5px] leading-[1.52] text-[#D1D1D6]">
              <GlossaryText text={txt.tagline} />
            </p>

            {/* Emulsion 2-button primary action row */}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenStudio(false)}
                className="flex h-[44px] items-center justify-center rounded-[8px] bg-[#F5F5F7] text-[13.5px] font-semibold text-[#000000] hover:bg-white"
              >
                {t.atlas.openStudio}
              </button>
              <button
                type="button"
                onClick={onToggleCompare}
                className={`flex h-[44px] items-center justify-center gap-1.5 rounded-[8px] border text-[13.5px] font-medium transition-colors ${
                  inCompare
                    ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                    : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#F5F5F7] hover:border-[#6E6E73]'
                }`}
              >
                {inCompare ? (
                  <>
                    <Check className="h-4 w-4" strokeWidth={2} />
                    <span>{t.atlas.compared}</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>{t.atlas.compare}</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Documented Master Reference (if applicable) */}
          {MASTER_STUDIES[setup.id] ? (() => {
            const master = MASTER_STUDIES[setup.id];
            const mt = locale === 'hu' ? master.hu : master.en;
            return (
              <section className="px-4 py-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
                    {t.atlas.provenanceTitle}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#8E8E93]">
                    {master.era}
                  </span>
                </div>
                <div className="text-[15px] font-medium text-[#F5F5F7]">
                  {master.creator} — <span className="font-normal text-[#D1D1D6]">{mt.work}</span>
                </div>
                <p className="mt-1 text-[12.5px] leading-snug text-[#8E8E93]">
                  <span className="font-mono-tech uppercase tracking-[0.05em] text-[#6E6E73]">
                    {t.atlas.provenanceSource}:{' '}
                  </span>
                  {mt.source}
                </p>
                <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#1C1C1E] pt-3 sm:grid-cols-2">
                  <div>
                    <div className="font-mono-tech text-[10.5px] uppercase tracking-[0.06em] text-[#6E6E73]">
                      {t.atlas.provenanceOriginalRig}
                    </div>
                    <p className="mt-0.5 text-[13px] leading-[1.45] text-[#E5E5EA]">
                      {mt.originalRig}
                    </p>
                  </div>
                  <div>
                    <div className="font-mono-tech text-[10.5px] uppercase tracking-[0.06em] text-[#6E6E73]">
                      {t.atlas.provenanceHomeAdapt}
                    </div>
                    <p className="mt-0.5 text-[13px] leading-[1.45] text-[#A1A1A6]">
                      {mt.homeAdaptation}
                    </p>
                  </div>
                </div>
              </section>
            );
          })() : null}

          {/* Layer 2: Datasheet Grid & Stand Note */}
          <section className="px-4 py-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
                {t.atlas.metricsTitle}
              </span>
              <button
                type="button"
                onClick={() => onOpenStudio(true)}
                className="text-[12px] text-[#A1A1A6] underline decoration-[#2C2C2E] underline-offset-4 hover:text-[#F5F5F7]"
              >
                {t.atlas.testMyRoom}: {activeRoomName}
              </button>
            </div>

            <div className="grid grid-cols-2 overflow-hidden rounded-[8px] border border-[#1C1C1E] bg-[#08080A]">
              <DatasheetCell label={t.atlas.ratio} value={evaluation.radiosity.keyFillRatioLabel} />
              <DatasheetCell
                label={t.atlas.softness}
                value={`${(evaluation.primaryKey?.apparentAngleDeg ?? evaluation.window?.apparentAngleDeg ?? 0).toFixed(0)}°`}
                borderLeft
              />
              <DatasheetCell
                label={t.atlas.bgFalloff}
                value={`${evaluation.backgroundFalloffEv >= 0 ? '−' : '+'}${Math.abs(evaluation.backgroundFalloffEv).toFixed(1)} EV`}
                borderTop
              />
              <DatasheetCell label={t.atlas.roomFit} value={roomFitLabel} borderTop borderLeft />
            </div>

            <div className="mt-4 space-y-2.5">
              <SegmentBar label={t.atlas.ratio} value={setup.metrics.contrast} />
              <SegmentBar label={t.atlas.softness} value={setup.metrics.softness} />
              <SegmentBar label={t.atlas.bgSeparation} value={setup.metrics.bgSeparation} />
              <SegmentBar label={t.atlas.spillImmunity} value={setup.metrics.spillImmunity} />
              <SegmentBar label={t.atlas.setupSpeed} value={setup.metrics.setupSpeed} />
              <SegmentBar
                label={t.atlas.forgiveness}
                value={setup.metrics.forgiveness}
                tone={setup.metrics.forgiveness >= 7 ? 'pro' : setup.metrics.forgiveness >= 5 ? 'caution' : 'warn'}
              />
            </div>

            <p className="mt-4 text-[13.5px] leading-[1.48] text-[#A1A1A6]">
              <span className="font-medium text-[#F5F5F7]">{t.atlas.standNote}: </span>
              {txt.standWorkaroundNote}
            </p>
          </section>

          {/* Layer 3: Hairline-divided 5-part prose breakdown (zero nested boxes!) */}
          <section className="px-4 py-5">
            <h3 className="font-mono-tech mb-2 text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
              {t.atlas.partWhat}
            </h3>
            <p className="text-[14.5px] leading-[1.58] text-[#E5E5EA]">
              <GlossaryText text={txt.breakdown.whatItIs} />
            </p>
          </section>

          <section className="px-4 py-5">
            <h3 className="font-mono-tech mb-2 text-[11px] uppercase tracking-[0.08em] text-[#5CC994]">
              {t.atlas.partTarget}
            </h3>
            <p className="text-[14.5px] leading-[1.58] text-[#E5E5EA]">
              <GlossaryText text={txt.breakdown.targetResult} />
            </p>
          </section>

          <section className="px-4 py-5">
            <h3 className="font-mono-tech mb-2 text-[11px] uppercase tracking-[0.08em] text-[#E09F5A]">
              {t.atlas.partMistakes}
            </h3>
            <ul className="space-y-2 text-[14.5px] leading-[1.55] text-[#D1D1D6]">
              {txt.breakdown.mistakesAndTells.map((m, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="text-[#E09F5A]">—</span>
                  <span>
                    <GlossaryText text={m} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3.5 border-l-2 border-[#E06C65] pl-3 text-[13.5px] leading-[1.5] text-[#E06C65]">
              <span className="font-medium">{t.atlas.fastestRuin}: </span>
              {txt.fastestWayToRuin}
            </p>
          </section>

          <section className="px-4 py-5">
            <h3 className="font-mono-tech mb-2 text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
              {t.atlas.partObjective}
            </h3>
            <p className="text-[14.5px] leading-[1.58] text-[#D1D1D6]">
              <GlossaryText text={txt.breakdown.objectivePhysics} />
            </p>

            <h3 className="font-mono-tech mb-2 mt-5 text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
              {t.atlas.partSubjective}
            </h3>
            <p className="text-[14.5px] leading-[1.58] text-[#D1D1D6]">
              <GlossaryText text={txt.breakdown.subjectiveCraft} />
            </p>
          </section>

          <section className="px-4 py-5">
            <h3 className="font-mono-tech mb-2 text-[11px] uppercase tracking-[0.08em] text-[#F5F5F7]">
              {t.atlas.partBreaking}
            </h3>
            <p className="text-[14.5px] leading-[1.58] text-[#A1A1A6]">
              <GlossaryText text={txt.breakdown.whenBreakingWorks} />
            </p>
          </section>

          {recTraits.length > 0 || avoidTraits.length > 0 ? (
            <section className="space-y-2.5 px-4 py-5 text-[13.5px]">
              {recTraits.length > 0 ? (
                <p>
                  <span className="font-medium text-[#5CC994]">{t.atlas.shinesOn}: </span>
                  <span className="text-[#D1D1D6]">{recTraits.join(', ')}</span>
                </p>
              ) : null}
              {avoidTraits.length > 0 ? (
                <p>
                  <span className="font-medium text-[#E06C65]">{t.atlas.watchOut}: </span>
                  <span className="text-[#A1A1A6]">{avoidTraits.join(', ')}</span>
                </p>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
