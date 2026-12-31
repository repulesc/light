import { X } from 'lucide-react';
import { useGlossary } from '../context/GlossaryContext';

export function GlossaryPopover() {
  const { activeEntry, closeGlossary } = useGlossary();
  if (!activeEntry) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-xs sm:items-center"
      onClick={closeGlossary}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#2C2C2E] bg-[#111114] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div>
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#6E6E73]">
              {activeEntry.category}
            </span>
            <h3 className="mt-0.5 text-lg font-semibold capitalize text-[#F5F5F7]">
              {activeEntry.term}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeGlossary}
            className="rounded-lg border border-[#2C2C2E] p-1.5 text-[#A1A1A6] hover:bg-[#1C1C1E] hover:text-[#F5F5F7]"
            aria-label="Close glossary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm font-medium leading-relaxed text-[#F5F5F7]">{activeEntry.short}</p>
        <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1A6]">{activeEntry.detail}</p>
      </div>
    </div>
  );
}
