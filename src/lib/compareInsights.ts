import type { LightingSetup } from '../types/lighting';

export interface CompareInsight {
  label: string;
  winnerId?: string;
  summary: string;
}

export function buildCompareInsights(setups: LightingSetup[]): CompareInsight[] {
  if (setups.length < 2) return [];
  const insights: CompareInsight[] = [];

  const maxContrast = [...setups].sort((a, b) => b.metrics.contrast - a.metrics.contrast);
  const minContrast = maxContrast[maxContrast.length - 1];
  if (maxContrast[0].metrics.contrast - minContrast.metrics.contrast >= 2) {
    insights.push({
      label: 'Contrast',
      winnerId: maxContrast[0].id,
      summary: `${maxContrast[0].name} sculpts far deeper shadow ratios (${maxContrast[0].metrics.contrast}/10) than ${minContrast.name} (${minContrast.metrics.contrast}/10).`,
    });
  }

  const maxSoft = [...setups].sort((a, b) => b.metrics.softness - a.metrics.softness);
  const minSoft = maxSoft[maxSoft.length - 1];
  if (maxSoft[0].metrics.softness - minSoft.metrics.softness >= 2) {
    insights.push({
      label: 'Softness',
      winnerId: maxSoft[0].id,
      summary: `${maxSoft[0].name} gives smoother skin transitions (${maxSoft[0].metrics.softness}/10) vs. ${minSoft.name} (${minSoft.metrics.softness}/10).`,
    });
  }

  const maxSpill = [...setups].sort((a, b) => b.metrics.spillImmunity - a.metrics.spillImmunity);
  const minSpill = maxSpill[maxSpill.length - 1];
  if (maxSpill[0].metrics.spillImmunity - minSpill.metrics.spillImmunity >= 2) {
    insights.push({
      label: 'Colored Rooms',
      winnerId: maxSpill[0].id,
      summary: `${maxSpill[0].name} resists wall color spill better (${maxSpill[0].metrics.spillImmunity}/10 vs. ${minSpill.metrics.spillImmunity}/10).`,
    });
  }

  const maxForgive = [...setups].sort((a, b) => b.metrics.forgiveness - a.metrics.forgiveness);
  const minForgive = maxForgive[maxForgive.length - 1];
  insights.push({
    label: 'Forgiveness',
    winnerId: maxForgive[0].id,
    summary: `${maxForgive[0].name} is easier to nail quickly (${maxForgive[0].metrics.forgiveness}/10 vs. ${minForgive.metrics.forgiveness}/10).`,
  });

  const maxBg = [...setups].sort((a, b) => b.metrics.bgSeparation - a.metrics.bgSeparation);
  const minBg = maxBg[maxBg.length - 1];
  if (maxBg[0].metrics.bgSeparation - minBg.metrics.bgSeparation >= 2) {
    insights.push({
      label: 'BG Separation',
      winnerId: maxBg[0].id,
      summary: `${maxBg[0].name} separates subject from cluttered rooms much stronger (${maxBg[0].metrics.bgSeparation}/10 vs. ${minBg.metrics.bgSeparation}/10).`,
    });
  }

  return insights;
}
