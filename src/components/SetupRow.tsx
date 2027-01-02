import { Check, Plus } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { getSetupText } from '../data/localize';
import { MASTER_STUDIES } from '../data/setupVariants';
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
  const { state, locale, t } = useAppState();
  const txt = getSetupText(setup, locale);
  const compat = evaluation.compatibility;
  const isStudioRig = MASTER_STUDIES[setup.id]?.defaultRigMode === 'studio';

  const showNote = compat.status !== 'ready';
  const noteColor = compat.status === 'conflict' ? 'text-[#E06C65]' : 'text-[#D89B58]';

  let noteText = '';
  if (showNote) {
    const steepCeiling = evaluation.lights.some((l) => l.enabled && l.bounce?.steepOverhead);
    const activeLights = setup.scene.lights.filter((l) => l.enabled);
    const standLights = activeLights.filter((l) => l.mount === 'stand').length;
    const needsStandAdapt = standLights > state.kit.standCount || setup.requiredStandsMin > state.kit.standCount;
    const strongWallCast = evaluation.radiosity.wallContamination.risk === 'strong';

    if (steepCeiling) {
      noteText = t.atlas.reasonCeilingSteep;
    } else if (compat.status === 'conflict') {
      noteText = t.atlas.roomNoteConflict;
    } else if (needsStandAdapt) {
      noteText = t.atlas.reasonStandAdapt;
    } else if (strongWallCast) {
      noteText = t.atlas.reasonWallCast;
    } else {
      noteText = t.atlas.roomNoteAdapt;
    }
  }

  return (
    <div className="flex items-center border-b border-[#1C1C1E] transition-colors active:bg-[#0A0A0C]">
      <button
        type="button"
        onClick={() => onOpenDetail(setup.id)}
        className="flex min-w-0 flex-1 flex-col gap-1 py-3.5 pl-4 pr-2 text-left focus-visible:bg-[#0A0A0C] focus-visible:outline-none"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate text-[15.5px] font-medium leading-snug tracking-[-0.015em] text-[#F5F5F7]">
            {txt.name}
          </span>
          <span className="font-mono-tech shrink-0 rounded-[3px] border border-[#26262A] bg-[#0D0D10] px-1.5 py-[2px] text-[11.5px] leading-none text-[#8E8E93]">
            {t.atlas.lightCount(setup.lightCount)}
          </span>
          {isStudioRig ? (
            <span className="font-mono-tech shrink-0 rounded-[3px] border border-[#3A3A3F] bg-[#141418] px-1.5 py-[2px] text-[10.5px] leading-none text-[#C7C7CC]">
              {t.atlas.studioTag}
            </span>
          ) : null}
        </div>

        <p className="line-clamp-1 pr-1 text-[13.5px] leading-[1.4] text-[#A1A1A6]">
          {txt.tagline}
        </p>

        {showNote ? (
          <p className={`mt-0.5 line-clamp-1 text-[12px] leading-snug ${noteColor}`}>
            {noteText}
          </p>
        ) : null}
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
              : 'border-[#2C2C2E] bg-transparent text-[#8E8E93] hover:border-[#6E6E73] hover:text-[#F5F5F7]'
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
