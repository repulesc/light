import { GLOSSARY_BY_ID } from './glossary';
import { GLOSSARY_HU } from './glossaryHu';
import { SETUPS_HU } from './setupsHu';
import { NON_LIGHTING_CHECKLIST_HU, SUBJECT_GUIDES_HU } from './subjectsHu';
import type { GlossaryEntry, LightingSetup, SetupBreakdown, SubjectTraitGuide } from '../types/lighting';
import type { Locale } from '../types/user';

export function getSetupText(
  setup: LightingSetup,
  locale: Locale,
): {
  name: string;
  tagline: string;
  fastestWayToRuin: string;
  standWorkaroundNote: string;
  breakdown: SetupBreakdown;
} {
  if (locale === 'hu' && SETUPS_HU[setup.id]) {
    return SETUPS_HU[setup.id];
  }
  return {
    name: setup.name,
    tagline: setup.tagline,
    fastestWayToRuin: setup.fastestWayToRuin,
    standWorkaroundNote: setup.standWorkaroundNote,
    breakdown: setup.breakdown,
  };
}

export function getSubjectText(guide: SubjectTraitGuide, locale: Locale) {
  if (locale === 'hu' && SUBJECT_GUIDES_HU[guide.id]) {
    return SUBJECT_GUIDES_HU[guide.id];
  }
  return {
    title: guide.title,
    subtitle: guide.subtitle,
    opticalCause: guide.opticalCause,
    recommendedAdjustments: guide.recommendedAdjustments,
    avoidActions: guide.avoidActions,
    quickTip: guide.quickTip,
  };
}

export function getChecklistText(
  item: { id: string; title: string; detail: string },
  locale: Locale,
): { title: string; detail: string } {
  if (locale === 'hu' && NON_LIGHTING_CHECKLIST_HU[item.id]) {
    return NON_LIGHTING_CHECKLIST_HU[item.id];
  }
  return { title: item.title, detail: item.detail };
}

export function getGlossaryEntry(id: string, locale: Locale): GlossaryEntry | null {
  const base = GLOSSARY_BY_ID[id];
  if (!base) return null;
  if (locale === 'hu' && GLOSSARY_HU[id]) {
    const hu = GLOSSARY_HU[id];
    return {
      ...base,
      term: hu.term,
      aliases: hu.aliases,
      short: hu.short,
      detail: hu.detail,
    };
  }
  return base;
}

const ROOM_NAMES_HU: Record<string, string> = {
  'living-room': 'Átlagos nappali',
  'high-ceiling': 'Nagy belmagasságú szoba',
  'small-bedroom': 'Kis hálószoba',
  'neutral-studio': 'Semleges stúdió',
};

export function getRoomDisplayName(room: { id: string; name: string }, locale: Locale): string {
  if (locale === 'hu' && ROOM_NAMES_HU[room.id]) {
    return ROOM_NAMES_HU[room.id];
  }
  return room.name;
}
