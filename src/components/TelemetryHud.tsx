import { useAppState } from '../context/AppStateContext';
import { useGlossary } from '../context/GlossaryContext';
import type { SceneEvaluation, SceneWarning } from '../types/physics';

interface TelemetryHudProps {
  evaluation: SceneEvaluation;
}

function localizeWarning(w: SceneWarning, locale: 'en' | 'hu'): { title: string; fix?: string } {
  if (locale !== 'hu') return { title: w.title, fix: w.fix };
  switch (w.code) {
    case 'MOUNT_LIMIT':
      return {
        title: w.title.replace(/^Mount limit on /, 'Állványmagasság-limit: '),
        fix: 'Emeld a max. magasságot a Profilban vagy engedd lejjebb a fényt.',
      };
    case 'BG_CLOSE':
      return {
        title: w.title
          .replace(/^Background only /, 'A háttér csak ')
          .replace(/ behind face$/, ' a modell mögött'),
        fix: 'Távolítsd a modellt a hátsó faltól és vidd közelebb a főfényt.',
      };
    case 'WALL_SPILL':
      return {
        title: 'Erős falfény / színelszíneződés',
        fix: 'Vidd közelebb a fényt vagy tegyél fel méhsejtrácsot / fényterelő ajtót.',
      };
    case 'WALL_SPILL_MILD':
      return {
        title: 'Enyhe falfény / színhatás',
        fix: w.fix,
      };
    case 'UNDERPOWERED':
      return {
        title: w.title.replace(/ out of power$/, ' — kevés a teljesítmény'),
        fix: 'Emelj ISO-t, nyiss rekeszt vagy vidd közelebb a fényt.',
      };
    case 'NEAR_LIMIT':
      return {
        title: w.title.replace(/ near full power /, ' közel a maximumhoz '),
        fix: 'Kicsit közelebb vagy +1 Fé ISO-val hosszabb élettartam és gyorsabb töltés.',
      };
    case 'STEEP_OVERHEAD':
      return {
        title: w.title.replace(/^Steep overhead bounce /, 'Meredek plafon-visszaverés '),
        fix: 'Told hátrébb a célpontot vagy válts oldalfalra.',
      };
    case 'BOUNCE_CLUTTER':
      return {
        title: w.title.replace(/^Uneven bounce surface /, 'Egyenetlen visszaverő felület '),
        fix: 'Válassz sima matt falat vagy közvetlen diffúzort.',
      };
    case 'DOME_MYTH':
      return {
        title: 'Az AK-R11 búra közvetlenül kicsi marad',
        fix: '1,2 m fölött inkább fali visszaverés vagy 60 cm diffúzor lágyít.',
      };
    default:
      return { title: w.title, fix: w.fix };
  }
}

export function TelemetryHud({ evaluation }: TelemetryHudProps) {
  const { locale, t } = useAppState();
  const { openGlossary } = useGlossary();

  const pk = evaluation.primaryKey;
  const win = evaluation.window;
  const effAngle = pk ? pk.apparentAngleDeg : win ? win.apparentAngleDeg : 0;
  const softBand = pk ? pk.softnessBand : win ? win.softnessBand : 'soft';

  const activeLights = evaluation.lights.filter((l) => l.enabled);

  return (
    <div className="overflow-hidden border-t border-[#1C1C1E] bg-[#000000]">
      <div className="-mb-px flex flex-wrap">
        <button
          type="button"
          onClick={() => openGlossary('key-fill-ratio')}
          className="min-w-[82px] flex-1 border-b border-r border-[#1C1C1E] px-2.5 py-2 text-left hover:bg-[#0A0A0C] sm:flex-none sm:px-3.5 sm:py-2.5"
        >
          <span className="font-mono-tech block text-[10.5px] uppercase tracking-[0.06em] text-[#8E8E93] sm:text-[11px]">
            {t.studio.metricRatio}
          </span>
          <span className="font-mono-tech text-[13px] font-medium text-[#F5F5F7] sm:text-[13.5px]">
            {evaluation.radiosity.keyFillRatioLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={() => openGlossary('angular-size')}
          className="min-w-[92px] flex-1 border-b border-r border-[#1C1C1E] px-2.5 py-2 text-left hover:bg-[#0A0A0C] sm:flex-none sm:px-3.5 sm:py-2.5"
        >
          <span className="font-mono-tech block text-[10.5px] uppercase tracking-[0.06em] text-[#8E8E93] sm:text-[11px]">
            {t.studio.metricSoftness}
          </span>
          <span className="font-mono-tech whitespace-nowrap text-[13px] font-medium text-[#F5F5F7] sm:text-[13.5px]">
            {effAngle.toFixed(0)}° <span className="font-normal text-[#A1A1A6]">{t.softnessLabels[softBand]}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => openGlossary('inverse-square-law')}
          className="min-w-[82px] flex-1 border-b border-r border-[#1C1C1E] px-2.5 py-2 text-left hover:bg-[#0A0A0C] sm:flex-none sm:px-3.5 sm:py-2.5"
        >
          <span className="font-mono-tech block text-[10.5px] uppercase tracking-[0.06em] text-[#8E8E93] sm:text-[11px]">
            {t.studio.metricFalloff}
          </span>
          <span
            className={`font-mono-tech whitespace-nowrap text-[13px] font-medium sm:text-[13.5px] ${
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
            className="min-w-[82px] flex-1 border-b border-r border-[#1C1C1E] px-2.5 py-2 text-left hover:bg-[#0A0A0C] sm:flex-none sm:px-3.5 sm:py-2.5"
          >
            <span className="font-mono-tech block text-[10.5px] uppercase tracking-[0.06em] text-[#8E8E93] sm:text-[11px]">
              {t.studio.metricPower(l.lightId)}
            </span>
            <span
              className={`font-mono-tech whitespace-nowrap text-[13px] font-medium sm:text-[13.5px] ${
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
            className="min-w-[100px] flex-1 border-b border-r border-[#1C1C1E] px-2.5 py-2 text-left hover:bg-[#0A0A0C] sm:flex-none sm:px-3.5 sm:py-2.5"
          >
            <span className="font-mono-tech block text-[10.5px] uppercase tracking-[0.06em] text-[#8E8E93] sm:text-[11px]">
              {t.studio.metricBounce}
            </span>
            <span
              className={`font-mono-tech whitespace-nowrap text-[13px] font-medium sm:text-[13.5px] ${
                pk.bounce.steepOverhead ? 'text-[#E06C65]' : 'text-[#5CC994]'
              }`}
            >
              {Math.round(pk.bounce.arrivalElevationDeg)}° · −{pk.bounce.totalLossEv.toFixed(1)} EV
            </span>
          </button>
        ) : null}
      </div>

      {evaluation.warnings.length > 0 ? (
        <div className="border-t border-[#1C1C1E] px-3.5 py-2 text-[12.5px] leading-snug text-[#D1D1D6]">
          {evaluation.warnings.slice(0, 1).map((w) => {
            const loc = localizeWarning(w, locale);
            return (
              <div key={w.code}>
                <span className={w.severity === 'warn' ? 'text-[#E06C65]' : 'text-[#D89B58]'}>
                  {loc.title}
                </span>
                {loc.fix ? <span className="text-[#A1A1A6]"> — {loc.fix}</span> : null}
              </div>
            );
          })}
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
