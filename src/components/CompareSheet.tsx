import { Box, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/setups';
import { buildCompareInsights } from '../lib/compareInsights';
import type { LightingSetup, SetupMetrics } from '../types/lighting';
import { SegmentBar } from './SegmentBar';

interface CompareSheetProps {
  setups: LightingSetup[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onOpenStudio: (id: string) => void;
}

const METRIC_ROWS: Array<{ key: keyof SetupMetrics; label: string }> = [
  { key: 'contrast', label: 'Contrast' },
  { key: 'softness', label: 'Softness' },
  { key: 'bgSeparation', label: 'BG Separation' },
  { key: 'spillImmunity', label: 'Spill Immunity' },
  { key: 'setupSpeed', label: 'Setup Speed' },
  { key: 'forgiveness', label: 'Forgiveness' },
];

export function CompareSheet({ setups, onClose, onRemove, onOpenStudio }: CompareSheetProps) {
  const insights = buildCompareInsights(setups);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/80 backdrop-blur-xs sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-t-2xl border border-[#2C2C2E] bg-[#0A0A0C] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#1C1C1E] bg-[#0A0A0C]/95 px-5 py-4 backdrop-blur-md">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
              Side-by-side optical comparison
            </p>
            <h2 className="text-lg font-semibold text-[#F5F5F7]">Compare Setups</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="rounded-lg border border-[#2C2C2E] p-1.5 text-[#A1A1A6] hover:bg-[#1C1C1E] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {insights.length > 0 ? (
            <div className="rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
              <h3 className="font-mono-tech mb-2.5 text-[10px] uppercase tracking-[0.14em] text-[#5CC994]">
                Key Differences
              </h3>
              <ul className="space-y-2 text-xs leading-relaxed text-[#A1A1A6]">
                {insights.map((ins) => (
                  <li key={ins.label}>
                    <span className="font-semibold text-[#F5F5F7]">{ins.label}: </span>
                    {ins.summary}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className={`grid gap-4 ${setups.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {setups.map((s) => (
              <div key={s.id} className="flex flex-col rounded-xl border border-[#1C1C1E] bg-[#111114] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#6E6E73]">
                      {CATEGORY_LABELS[s.category].short} · {s.lightCount === 0 ? 'Window' : `${s.lightCount}-Light`}
                    </span>
                    <h3 className="mt-0.5 text-sm font-semibold text-[#F5F5F7]">{s.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(s.id)}
                    className="text-[#6E6E73] hover:text-[#F5F5F7]"
                    aria-label="Remove from compare"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 space-y-2 border-t border-[#1C1C1E] pt-3">
                  {METRIC_ROWS.map((r) => (
                    <SegmentBar
                      key={r.key}
                      label={r.label}
                      value={s.metrics[r.key]}
                      tone={r.key === 'forgiveness' ? (s.metrics[r.key] >= 7 ? 'pro' : s.metrics[r.key] >= 5 ? 'caution' : 'warn') : 'neutral'}
                    />
                  ))}
                </div>

                <div className="mt-4 space-y-2 border-t border-[#1C1C1E] pt-3 text-xs leading-relaxed">
                  <div>
                    <span className="font-mono-tech text-[10px] uppercase text-[#6E6E73]">Fastest way to ruin</span>
                    <p className="mt-0.5 text-[#E09F5A]">{s.fastestWayToRuin}</p>
                  </div>
                  <div>
                    <span className="font-mono-tech text-[10px] uppercase text-[#6E6E73]">When breaking works</span>
                    <p className="mt-0.5 text-[#A1A1A6]">{s.breakdown.whenBreakingWorks}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onOpenStudio(s.id);
                    onClose();
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#18181C] px-3 py-2 text-xs font-medium text-[#F5F5F7] hover:bg-[#232327]"
                >
                  <Box className="h-3.5 w-3.5" />
                  Open in 3D Studio
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
