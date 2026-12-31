import { X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getSetupText } from '../data/localize';
import type { LightingSetup } from '../types/lighting';

interface CompareTrayProps {
  setups: LightingSetup[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CompareTray({ setups, onRemove, onClear, onOpenCompare }: CompareTrayProps) {
  const { locale, t } = useAppState();
  if (setups.length === 0) return null;

  return (
    <div className="bottom-nav-offset fixed inset-x-0 z-30 border-t border-[#1C1C1E] bg-[#0A0A0C]/95 px-4 py-2.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <div className="scroll-rail flex flex-1 items-center gap-1.5 overflow-x-auto">
          {setups.map((s) => (
            <span
              key={s.id}
              className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#2C2C2E] bg-[#141416] px-2 py-1 text-[12px] text-[#F5F5F7]"
            >
              <span className="max-w-[140px] truncate">{getSetupText(s, locale).name}</span>
              <button
                type="button"
                onClick={() => onRemove(s.id)}
                className="text-[#6E6E73] hover:text-[#F5F5F7]"
                aria-label={t.atlas.detailClose}
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onClear}
            className="text-[12px] text-[#6E6E73] hover:text-[#F5F5F7]"
          >
            {t.atlas.clear}
          </button>
          <button
            type="button"
            disabled={setups.length < 2}
            onClick={onOpenCompare}
            className="h-[34px] rounded-[8px] bg-[#F5F5F7] px-3 text-[12.5px] font-medium text-[#000000] disabled:opacity-40"
          >
            {t.atlas.compareBtn(setups.length)}
          </button>
        </div>
      </div>
    </div>
  );
}
