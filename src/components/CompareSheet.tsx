import { X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getSetupText } from '../data/localize';
import { buildCompareInsights } from '../lib/compareInsights';
import type { LightingSetup, SetupMetrics } from '../types/lighting';
import { SegmentBar } from './SegmentBar';

interface CompareSheetProps {
  setups: LightingSetup[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onOpenStudio: (id: string) => void;
}

export function CompareSheet({ setups, onClose, onRemove, onOpenStudio }: CompareSheetProps) {
  const { locale, t } = useAppState();
  const insights = buildCompareInsights(setups, locale);

  const metricRows: Array<{ key: keyof SetupMetrics; label: string }> = [
    { key: 'contrast', label: t.atlas.ratio },
    { key: 'softness', label: t.atlas.softness },
    { key: 'bgSeparation', label: t.atlas.bgSeparation },
    { key: 'spillImmunity', label: t.atlas.spillImmunity },
    { key: 'setupSpeed', label: t.atlas.setupSpeed },
    { key: 'forgiveness', label: t.atlas.forgiveness },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#000000]" role="dialog" aria-modal="true">
      <header className="pt-safe shrink-0 border-b border-[#1C1C1E] bg-[#000000]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-2xl items-center justify-between px-4">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
            {t.atlas.compareSubtitle(setups.length)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.atlas.detailClose}
            className="-mr-2 flex h-10 w-10 items-center justify-center text-[#A1A1A6] hover:text-[#F5F5F7]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto max-w-2xl divide-y divide-[#1C1C1E]">
          {insights.length > 0 ? (
            <section className="px-4 py-5">
              <h2 className="font-mono-tech mb-2.5 text-[11px] uppercase tracking-[0.08em] text-[#5CC994]">
                {t.atlas.keyDifferences}
              </h2>
              <ul className="space-y-2 text-[13.5px] leading-[1.45] text-[#D1D1D6]">
                {insights.map((ins) => (
                  <li key={ins.label}>
                    <span className="font-medium text-[#F5F5F7]">{ins.label}: </span>
                    {ins.summary}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {setups.map((s) => {
            const txt = getSetupText(s, locale);
            return (
              <section key={s.id} className="px-4 py-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono-tech text-[11px] text-[#6E6E73]">
                      {t.categories[s.category]} · {t.atlas.lightCount(s.lightCount)}
                    </span>
                    <h3 className="mt-0.5 text-[18px] font-semibold text-[#F5F5F7]">{txt.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(s.id)}
                    aria-label={t.atlas.detailClose}
                    className="p-1 text-[#6E6E73] hover:text-[#F5F5F7]"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>

                <div className="mt-4 space-y-2.5">
                  {metricRows.map((r) => (
                    <SegmentBar
                      key={r.key}
                      label={r.label}
                      value={s.metrics[r.key]}
                      tone={r.key === 'forgiveness' ? (s.metrics[r.key] >= 7 ? 'pro' : s.metrics[r.key] >= 5 ? 'caution' : 'warn') : 'neutral'}
                    />
                  ))}
                </div>

                <p className="mt-4 text-[13.5px] leading-[1.45] text-[#E09F5A]">
                  <span className="font-medium">{t.atlas.fastestRuin}: </span>
                  {txt.fastestWayToRuin}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onOpenStudio(s.id);
                    onClose();
                  }}
                  className="mt-4 h-[42px] w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] text-[13.5px] font-medium text-[#F5F5F7] hover:border-[#6E6E73]"
                >
                  {t.atlas.openStudio}
                </button>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
