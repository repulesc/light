import { Check, Plus } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getSetupText } from '../data/localize';
import type { LightingSetup } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';

interface SetupRowProps {
  setup: LightingSetup;
  evaluation: SceneEvaluation;
  selected: boolean;
  onOpenDetail: (setupId: string) => void;
  onToggleCompare: (setupId: string) => void;
}

export function SetupRow({
  setup,
  evaluation,
  selected,
  onOpenDetail,
  onToggleCompare,
}: SetupRowProps) {
  const { locale, t } = useAppState();
  const txt = getSetupText(setup, locale);
  const compat = evaluation.compatibility;

  const dotColor =
    compat.status === 'ready' ? '#5CC994' : compat.status === 'conflict' ? '#E06C65' : '#E09F5A';

  return (
    <div className="flex items-center border-b border-[#1C1C1E] transition-colors active:bg-[#0A0A0C]">
      <button
        type="button"
        onClick={() => onOpenDetail(setup.id)}
        className="flex min-w-0 flex-1 flex-col gap-1 py-3.5 pl-4 pr-2 text-left focus-visible:bg-[#0A0A0C] focus-visible:outline-none"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate text-[15px] font-medium leading-snug tracking-[-0.015em] text-[#F5F5F7]">
            {txt.name}
          </span>
          <span
            className="h-[6px] w-[6px] shrink-0 rounded-full"
            style={{ backgroundColor: dotColor }}
            title={
              compat.status === 'ready'
                ? t.atlas.ready
                : compat.status === 'conflict'
                  ? t.atlas.conflict
                  : t.atlas.adapt
            }
          />
          <span className="font-mono-tech shrink-0 rounded-[3px] border border-[#2C2C2E] bg-[#141416] px-1.5 py-[2px] text-[11px] leading-none text-[#F5F5F7]">
            {t.atlas.lightCount(setup.lightCount)}
          </span>
        </div>

        <p className="line-clamp-1 pr-1 text-[13px] leading-[1.35] text-[#A1A1A6]">
          {txt.tagline}
        </p>
      </button>

      <button
        type="button"
        onClick={() => onToggleCompare(setup.id)}
        aria-pressed={selected}
        aria-label={selected ? `${t.atlas.compared}: ${txt.name}` : `${t.atlas.compare}: ${txt.name}`}
        className="flex min-h-[56px] w-[52px] shrink-0 items-center justify-center pr-2"
      >
        <span
          className={`flex h-[32px] w-[32px] items-center justify-center rounded-full border transition-colors ${
            selected
              ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
              : 'border-[#2C2C2E] bg-transparent text-[#A1A1A6] hover:border-[#6E6E73] hover:text-[#F5F5F7]'
          }`}
        >
          {selected ? (
            <Check className="h-4 w-4" strokeWidth={2} />
          ) : (
            <Plus className="h-4 w-4" strokeWidth={1.5} />
          )}
        </span>
      </button>
    </div>
  );
}
