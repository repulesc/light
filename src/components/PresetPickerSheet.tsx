import { X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { PresetListPanel } from './PresetListPanel';

interface PresetPickerSheetProps {
  activeSetupId: string | null;
  myGearOnly: boolean;
  onToggleMyGear: () => void;
  onSelect: (setupId: string) => void;
  onClose: () => void;
}

export function PresetPickerSheet({
  activeSetupId,
  myGearOnly,
  onToggleMyGear,
  onSelect,
  onClose,
}: PresetPickerSheetProps) {
  const { t } = useAppState();

  return (
    <div
      className="fixed inset-0 z-[65] flex flex-col bg-[#000000]"
      role="dialog"
      aria-modal="true"
      aria-label={t.studio.pickerTitle}
    >
      <header className="pt-safe shrink-0 border-b border-[#1C1C1E] bg-[#000000]/96 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-2xl items-center justify-between px-4">
          <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[#F5F5F7]">
            {t.studio.pickerTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.atlas.detailClose}
            className="-mr-2 flex h-9 w-9 items-center justify-center text-[#A1A1A6] hover:text-[#F5F5F7]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col pb-[env(safe-area-inset-bottom,0px)]">
        <PresetListPanel
          activeSetupId={activeSetupId}
          myGearOnly={myGearOnly}
          onToggleMyGear={onToggleMyGear}
          onSelect={onSelect}
          autoFocusSearch
          scrollTrigger={1}
        />
      </div>
    </div>
  );
}
