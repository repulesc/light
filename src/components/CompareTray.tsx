import { ArrowRight, X } from 'lucide-react';
import type { LightingSetup } from '../types/lighting';

interface CompareTrayProps {
  setups: LightingSetup[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CompareTray({ setups, onRemove, onClear, onOpenCompare }: CompareTrayProps) {
  if (setups.length === 0) return null;

  return (
    <div className="bottom-nav-offset fixed inset-x-0 z-20 flex justify-center px-3 md:bottom-5">
      <div className="flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl border border-[#2C2C2E] bg-[#111114]/95 px-3 py-2.5 shadow-2xl backdrop-blur-md">
        <div className="scroll-rail flex flex-1 items-center gap-1.5 overflow-x-auto">
          {setups.map((s) => (
            <span
              key={s.id}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2C2C2E] bg-[#18181C] px-2.5 py-1 text-xs text-[#F5F5F7]"
            >
              <span className="max-w-[130px] truncate">{s.name}</span>
              <button
                type="button"
                onClick={() => onRemove(s.id)}
                className="text-[#6E6E73] hover:text-[#F5F5F7]"
                aria-label={`Remove ${s.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] text-[#6E6E73] hover:text-[#F5F5F7]"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={setups.length < 2}
            onClick={onOpenCompare}
            className="inline-flex items-center gap-1 rounded-lg bg-[#F5F5F7] px-3 py-1.5 text-xs font-semibold text-black disabled:opacity-40"
          >
            <span>Compare {setups.length}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
