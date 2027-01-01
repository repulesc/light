import { useAppState } from '../context/AppStateContext';
import { useGlossary } from '../context/GlossaryContext';
import type { SceneEvaluation } from '../types/physics';

interface TelemetryHudProps {
  evaluation: SceneEvaluation;
  glassesOn: boolean;
}

export function TelemetryHud({ evaluation, glassesOn }: TelemetryHudProps) {
  const { t } = useAppState();
  const { openGlossary } = useGlossary();

  const pk = evaluation.primaryKey;
  const win = evaluation.window;
  const effAngle = pk ? pk.apparentAngleDeg : win ? win.apparentAngleDeg : 0;
  const softBand = pk ? pk.softnessBand : win ? win.softnessBand : 'soft';
  const worstGlare =
    evaluation.glare.find((g) => g.severity === 'direct-glare') ??
    evaluation.glare.find((g) => g.severity === 'risk') ??
    null;

  const activeLights = evaluation.lights.filter((l) => l.enabled);

  return (
    <div className="overflow-hidden border-t border-[#1C1C1E] bg-[#000000]">
      <div className="-mb-px flex flex-wrap">
        <button
          type="button"
          onClick={() => openGlossary('key-fill-ratio')}
          className="shrink-0 border-b border-r border-[#1C1C1E] px-3 py-2 text-left hover:bg-[#0A0A0C] sm:px-3.5 sm:py-2.5"
        >
          <span className="font-mono-tech block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
            {t.studio.metricRatio}
          </span>
          <span className="font-mono-tech text-[13.5px] font-medium text-[#F5F5F7]">
            {evaluation.radiosity.keyFillRatioLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={() => openGlossary('angular-size')}
          className="shrink-0 border-b border-r border-[#1C1C1E] px-3 py-2 text-left hover:bg-[#0A0A0C] sm:px-3.5 sm:py-2.5"
        >
          <span className="font-mono-tech block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
            {t.studio.metricSoftness}
          </span>
          <span className="font-mono-tech text-[13.5px] font-medium text-[#F5F5F7]">
            {effAngle.toFixed(0)}° <span className="font-normal text-[#A1A1A6]">{t.softnessLabels[softBand]}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => openGlossary('inverse-square-law')}
          className="shrink-0 border-b border-r border-[#1C1C1E] px-3 py-2 text-left hover:bg-[#0A0A0C] sm:px-3.5 sm:py-2.5"
        >
          <span className="font-mono-tech block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
            {t.studio.metricFalloff}
          </span>
          <span
            className={`font-mono-tech text-[13.5px] font-medium ${
              evaluation.backgroundFalloffEv >= 2.2
                ? 'text-[#5CC994]'
                : evaluation.backgroundFalloffEv >= 1.0
                  ? 'text-[#F5F5F7]'
                  : 'text-[#E09F5A]'
            }`}
          >
            {evaluation.backgroundFalloffEv >= 0
              ? `−${evaluation.backgroundFalloffEv.toFixed(1)}`
              : `+${Math.abs(evaluation.backgroundFalloffEv).toFixed(1)}`}{' '}
            EV
          </span>
        </button>

        {activeLights.map((l) => (
          <button
            key={l.lightId}
            type="button"
            onClick={() => openGlossary('guide-number')}
            className="shrink-0 border-b border-r border-[#1C1C1E] px-3 py-2 text-left hover:bg-[#0A0A0C] sm:px-3.5 sm:py-2.5"
          >
            <span className="font-mono-tech block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
              {t.studio.metricPower(l.lightId)}
            </span>
            <span
              className={`font-mono-tech text-[13.5px] font-medium ${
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

        {pk?.bounce ? (
          <button
            type="button"
            onClick={() => openGlossary('bounce-patch')}
            className="shrink-0 border-b border-r border-[#1C1C1E] px-3 py-2 text-left hover:bg-[#0A0A0C] sm:px-3.5 sm:py-2.5"
          >
            <span className="font-mono-tech block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
              {t.studio.metricBounce}
            </span>
            <span
              className={`font-mono-tech text-[13.5px] font-medium ${
                pk.bounce.steepOverhead ? 'text-[#E06C65]' : 'text-[#5CC994]'
              }`}
            >
              {Math.round(pk.bounce.arrivalElevationDeg)}° · −{pk.bounce.totalLossEv.toFixed(1)} EV
            </span>
          </button>
        ) : null}

        {glassesOn ? (
          <button
            type="button"
            onClick={() => openGlossary('family-of-angles')}
            className="shrink-0 border-b border-r border-[#1C1C1E] px-3 py-2 text-left hover:bg-[#0A0A0C] sm:px-3.5 sm:py-2.5"
          >
            <span className="font-mono-tech block text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
              {t.studio.metricGlare}
            </span>
            <span
              className={`font-mono-tech text-[13.5px] font-medium ${
                !worstGlare
                  ? 'text-[#5CC994]'
                  : worstGlare.severity === 'direct-glare'
                    ? 'text-[#E06C65]'
                    : 'text-[#E09F5A]'
              }`}
            >
              {!worstGlare
                ? t.studio.glareClear
                : worstGlare.severity === 'direct-glare'
                  ? t.studio.glareHit
                  : t.studio.glareTight(worstGlare.angleMarginDeg)}
            </span>
          </button>
        ) : null}
      </div>

      {evaluation.warnings.length > 0 ? (
        <div className="border-t border-[#1C1C1E] px-3.5 py-2 text-[12.5px] leading-snug text-[#D1D1D6]">
          {evaluation.warnings.slice(0, 1).map((w) => (
            <div key={w.code}>
              <span className={w.severity === 'warn' ? 'text-[#E06C65]' : 'text-[#D89B58]'}>
                {w.title}
              </span>
              {w.fix ? <span className="text-[#A1A1A6]"> — {w.fix}</span> : null}
            </div>
          ))}
          {evaluation.warnings.length > 1 ? (
            <span className="font-mono-tech mt-0.5 inline-block text-[11px] text-[#8E8E93]">
              {t.studio.moreWarnings(evaluation.warnings.length - 1)}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
