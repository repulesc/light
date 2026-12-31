import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useGlossary } from '../context/GlossaryContext';
import type { SceneEvaluation } from '../types/physics';

interface TelemetryHudProps {
  evaluation: SceneEvaluation;
  glassesOn: boolean;
}

export function TelemetryHud({ evaluation, glassesOn }: TelemetryHudProps) {
  const { openGlossary } = useGlossary();
  const pk = evaluation.primaryKey;
  const win = evaluation.window;
  const effAngle = pk ? pk.apparentAngleDeg : win ? win.apparentAngleDeg : 0;
  const softLabel = pk ? pk.softnessLabel : win ? win.softnessLabel : 'Ambient';
  const worstGlare = evaluation.glare.find((g) => g.severity === 'direct-glare')
    ?? evaluation.glare.find((g) => g.severity === 'risk')
    ?? null;
  const activeExposures = evaluation.lights.filter((l) => l.enabled);

  return (
    <div className="space-y-2 border-t border-[#1C1C1E] bg-[#070709] px-3 py-2.5 md:px-4">
      <div className="scroll-rail flex items-stretch gap-2 overflow-x-auto pb-0.5">
        {/* Key:Fill Ratio */}
        <button
          type="button"
          onClick={() => openGlossary('key-fill-ratio')}
          className="shrink-0 rounded-lg border border-[#1C1C1E] bg-[#111114] px-2.5 py-1.5 text-left hover:border-[#2C2C2E]"
        >
          <span className="font-mono-tech block text-[9px] uppercase tracking-[0.12em] text-[#6E6E73]">
            Key:Fill Ratio
          </span>
          <span className="font-mono-tech text-xs font-semibold text-[#F5F5F7]">
            {evaluation.radiosity.keyFillRatioLabel}{' '}
            <span className="font-normal text-[#A1A1A6]">({evaluation.radiosity.contrastBand})</span>
          </span>
        </button>

        {/* Softness angular size */}
        <button
          type="button"
          onClick={() => openGlossary('angular-size')}
          className="shrink-0 rounded-lg border border-[#1C1C1E] bg-[#111114] px-2.5 py-1.5 text-left hover:border-[#2C2C2E]"
        >
          <span className="font-mono-tech block text-[9px] uppercase tracking-[0.12em] text-[#6E6E73]">
            Angular Softness
          </span>
          <span className="font-mono-tech text-xs font-semibold text-[#F5F5F7]">
            {effAngle.toFixed(0)}° <span className="font-normal text-[#A1A1A6]">{softLabel}</span>
          </span>
        </button>

        {/* BG Falloff */}
        <button
          type="button"
          onClick={() => openGlossary('inverse-square-law')}
          className="shrink-0 rounded-lg border border-[#1C1C1E] bg-[#111114] px-2.5 py-1.5 text-left hover:border-[#2C2C2E]"
        >
          <span className="font-mono-tech block text-[9px] uppercase tracking-[0.12em] text-[#6E6E73]">
            BG Falloff
          </span>
          <span
            className={`font-mono-tech text-xs font-semibold ${
              evaluation.backgroundFalloffEv >= 2.2
                ? 'text-[#5CC994]'
                : evaluation.backgroundFalloffEv >= 1.0
                  ? 'text-[#F5F5F7]'
                  : 'text-[#E09F5A]'
            }`}
          >
            {evaluation.backgroundFalloffEv >= 0 ? `−${evaluation.backgroundFalloffEv.toFixed(1)}` : `+${Math.abs(evaluation.backgroundFalloffEv).toFixed(1)}`} EV
          </span>
        </button>

        {/* Wall color cast / spill */}
        <button
          type="button"
          onClick={() => openGlossary('color-cast')}
          className="shrink-0 rounded-lg border border-[#1C1C1E] bg-[#111114] px-2.5 py-1.5 text-left hover:border-[#2C2C2E]"
        >
          <span className="font-mono-tech block text-[9px] uppercase tracking-[0.12em] text-[#6E6E73]">
            Room Spill
          </span>
          <span className="font-mono-tech flex items-center gap-1.5 text-xs font-semibold">
            <span
              className="inline-block h-2 w-2 rounded-full border border-white/20"
              style={{ backgroundColor: evaluation.radiosity.wallContamination.dominantCastHex }}
            />
            <span
              className={
                evaluation.radiosity.wallContamination.risk === 'strong'
                  ? 'text-[#E06C65]'
                  : evaluation.radiosity.wallContamination.risk === 'mild'
                    ? 'text-[#E09F5A]'
                    : 'text-[#5CC994]'
              }
            >
              {evaluation.radiosity.wallContamination.risk} ({evaluation.radiosity.wallContamination.score})
            </span>
          </span>
        </button>

        {/* Bounce angle readout if active */}
        {pk?.bounce ? (
          <button
            type="button"
            onClick={() => openGlossary('bounce-patch')}
            className="shrink-0 rounded-lg border border-[#1C1C1E] bg-[#111114] px-2.5 py-1.5 text-left hover:border-[#2C2C2E]"
          >
            <span className="font-mono-tech block text-[9px] uppercase tracking-[0.12em] text-[#6E6E73]">
              Bounce Patch
            </span>
            <span
              className={`font-mono-tech text-xs font-semibold ${
                pk.bounce.steepOverhead ? 'text-[#E06C65]' : 'text-[#5CC994]'
              }`}
            >
              {pk.bounce.virtualPatchDiameterM.toFixed(2)}m · {Math.round(pk.bounce.arrivalElevationDeg)}° el · −{pk.bounce.totalLossEv.toFixed(1)}EV
            </span>
          </button>
        ) : null}

        {/* Glasses glare readout */}
        {glassesOn ? (
          <button
            type="button"
            onClick={() => openGlossary('family-of-angles')}
            className="shrink-0 rounded-lg border border-[#1C1C1E] bg-[#111114] px-2.5 py-1.5 text-left hover:border-[#2C2C2E]"
          >
            <span className="font-mono-tech block text-[9px] uppercase tracking-[0.12em] text-[#6E6E73]">
              Glasses Glare
            </span>
            <span
              className={`font-mono-tech text-xs font-semibold ${
                !worstGlare
                  ? 'text-[#5CC994]'
                  : worstGlare.severity === 'direct-glare'
                    ? 'text-[#E06C65]'
                    : 'text-[#E09F5A]'
              }`}
            >
              {!worstGlare
                ? 'CLEAR'
                : worstGlare.severity === 'direct-glare'
                  ? `GLARE (${worstGlare.sourceLabel})`
                  : `TIGHT (${worstGlare.angleMarginDeg}°)`}
            </span>
          </button>
        ) : null}

        {/* Strobe power headroom pills */}
        {activeExposures.map((l) => (
          <button
            key={l.lightId}
            type="button"
            onClick={() => openGlossary('guide-number')}
            className="shrink-0 rounded-lg border border-[#1C1C1E] bg-[#111114] px-2.5 py-1.5 text-left hover:border-[#2C2C2E]"
          >
            <span className="font-mono-tech block text-[9px] uppercase tracking-[0.12em] text-[#6E6E73]">
              {l.lightId === 'a' ? 'Strobe A' : 'Strobe B'} Power
            </span>
            <span
              className={`font-mono-tech text-xs font-semibold ${
                l.exposure.status === 'optimal'
                  ? 'text-[#5CC994]'
                  : l.exposure.status === 'underpowered'
                    ? 'text-[#E06C65]'
                    : 'text-[#E09F5A]'
              }`}
            >
              {l.exposure.powerLabel}
            </span>
          </button>
        ))}
      </div>

      {/* Top concise diagnostic warning strip */}
      {evaluation.warnings.length > 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-[#1C1C1E] bg-[#111114] px-3 py-1.5 text-[11px] leading-snug">
          {evaluation.warnings[0].severity === 'warn' ? (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E06C65]" />
          ) : evaluation.warnings[0].severity === 'caution' ? (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E09F5A]" />
          ) : (
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A1A1A6]" />
          )}
          <div className="min-w-0 flex-1 text-[#D1D1D6]">
            <span className="font-semibold text-[#F5F5F7]">{evaluation.warnings[0].title}: </span>
            {evaluation.warnings[0].fix ?? evaluation.warnings[0].detail}
            {evaluation.warnings.length > 1 ? (
              <span className="font-mono-tech ml-2 text-[10px] text-[#6E6E73]">
                +{evaluation.warnings.length - 1} more
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[11px] text-[#5CC994]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Clean optical geometry — no critical warnings in this room.</span>
        </div>
      )}
    </div>
  );
}
