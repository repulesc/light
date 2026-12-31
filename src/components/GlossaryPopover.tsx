import { X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useGlossary } from '../context/GlossaryContext';
import { getGlossaryEntry } from '../data/localize';

export function GlossaryPopover() {
  const { activeEntry, closeGlossary } = useGlossary();
  const { locale, t } = useAppState();
  if (!activeEntry) return null;

  const localized = getGlossaryEntry(activeEntry.id, locale) ?? activeEntry;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 p-4 backdrop-blur-xs sm:items-center"
      onClick={closeGlossary}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#2C2C2E] bg-[#0A0A0C] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#6E6E73]">
              {localized.category}
            </span>
            <h3 className="mt-0.5 text-[18px] font-semibold text-[#F5F5F7]">
              {localized.term}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeGlossary}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1A6] hover:text-[#F5F5F7]"
            aria-label={t.atlas.detailClose}
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
        <p className="text-[14px] font-medium leading-relaxed text-[#F5F5F7]">{localized.short}</p>
        <p className="mt-2.5 text-[14px] leading-relaxed text-[#A1A1A6]">{localized.detail}</p>
      </div>
    </div>
  );
}
