import { getSetupText } from '../data/localize';
import type { LightingSetup } from '../types/lighting';
import type { Locale } from '../types/user';

export interface CompareInsight {
  label: string;
  winnerId?: string;
  summary: string;
}

export function buildCompareInsights(setups: LightingSetup[], locale: Locale): CompareInsight[] {
  if (setups.length < 2) return [];
  const insights: CompareInsight[] = [];
  const hu = locale === 'hu';
  const nameOf = (s: LightingSetup) => getSetupText(s, locale).name;

  const maxContrast = [...setups].sort((a, b) => b.metrics.contrast - a.metrics.contrast);
  const minContrast = maxContrast[maxContrast.length - 1];
  if (maxContrast[0].metrics.contrast - minContrast.metrics.contrast >= 2) {
    insights.push({
      label: hu ? 'Kontraszt' : 'Contrast',
      winnerId: maxContrast[0].id,
      summary: hu
        ? `${nameOf(maxContrast[0])} mélyebb árnyékot ad (${maxContrast[0].metrics.contrast}/10), mint ${nameOf(minContrast)} (${minContrast.metrics.contrast}/10).`
        : `${nameOf(maxContrast[0])} sculpts deeper contrast (${maxContrast[0].metrics.contrast}/10) than ${nameOf(minContrast)} (${minContrast.metrics.contrast}/10).`,
    });
  }

  const maxSoft = [...setups].sort((a, b) => b.metrics.softness - a.metrics.softness);
  const minSoft = maxSoft[maxSoft.length - 1];
  if (maxSoft[0].metrics.softness - minSoft.metrics.softness >= 2) {
    insights.push({
      label: hu ? 'Lágyság' : 'Softness',
      winnerId: maxSoft[0].id,
      summary: hu
        ? `${nameOf(maxSoft[0])} lágyabb bőrátmenetet ad (${maxSoft[0].metrics.softness}/10) vs ${nameOf(minSoft)} (${minSoft.metrics.softness}/10).`
        : `${nameOf(maxSoft[0])} delivers softer transitions (${maxSoft[0].metrics.softness}/10) vs ${nameOf(minSoft)} (${minSoft.metrics.softness}/10).`,
    });
  }

  const maxSpill = [...setups].sort((a, b) => b.metrics.spillImmunity - a.metrics.spillImmunity);
  const minSpill = maxSpill[maxSpill.length - 1];
  if (maxSpill[0].metrics.spillImmunity - minSpill.metrics.spillImmunity >= 2) {
    insights.push({
      label: hu ? 'Színes falak' : 'Colored Rooms',
      winnerId: maxSpill[0].id,
      summary: hu
        ? `${nameOf(maxSpill[0])} jobban ellenáll a falfénynek (${maxSpill[0].metrics.spillImmunity}/10 vs ${minSpill.metrics.spillImmunity}/10).`
        : `${nameOf(maxSpill[0])} resists wall spill better (${maxSpill[0].metrics.spillImmunity}/10 vs ${minSpill.metrics.spillImmunity}/10).`,
    });
  }

  const maxForgive = [...setups].sort((a, b) => b.metrics.forgiveness - a.metrics.forgiveness);
  const minForgive = maxForgive[maxForgive.length - 1];
  insights.push({
    label: hu ? 'Megbocsátás' : 'Forgiveness',
    winnerId: maxForgive[0].id,
    summary: hu
      ? `${nameOf(maxForgive[0])} könnyebben sikerül elsőre (${maxForgive[0].metrics.forgiveness}/10 vs ${minForgive.metrics.forgiveness}/10).`
      : `${nameOf(maxForgive[0])} is easier to nail cleanly (${maxForgive[0].metrics.forgiveness}/10 vs ${minForgive.metrics.forgiveness}/10).`,
  });

  return insights;
}
