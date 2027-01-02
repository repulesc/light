import { LEGACY_STORAGE_KEYS, STORAGE_KEY } from '../config/app';
import { DEFAULT_USER_KIT } from '../data/gear';
import { ROOM_PRESETS } from '../data/rooms';
import { SETUP_BY_ID } from '../data/setups';
import type { AppState, Locale } from '../types/user';

function detectLocale(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('hu')) {
    return 'hu';
  }
  return 'en';
}

export function getDefaultAppState(): AppState {
  return {
    locale: detectLocale(),
    kit: {
      ...DEFAULT_USER_KIT,
      ownedModifiers: [...DEFAULT_USER_KIT.ownedModifiers],
      lensesMm: [...DEFAULT_USER_KIT.lensesMm],
    },
    rooms: ROOM_PRESETS.map((r) => ({ ...r })),
    activeRoomId: ROOM_PRESETS[0].id,
    customPresets: [],
    bookmarkedIds: [],
    compareIds: [],
    sessionTitle: '',
    sessionTakes: [],
  };
}

export function loadAppState(): AppState {
  try {
    const rawV3 = localStorage.getItem(STORAGE_KEY);
    let rawLegacy: string | null = null;
    if (!rawV3) {
      for (const k of LEGACY_STORAGE_KEYS) {
        const hit = localStorage.getItem(k);
        if (hit) {
          rawLegacy = hit;
          break;
        }
      }
    }
    const raw = rawV3 ?? rawLegacy;
    if (!raw) return getDefaultAppState();

    const parsed = JSON.parse(raw) as Partial<AppState>;
    const def = getDefaultAppState();
    const isLegacyMigration = !rawV3 && Boolean(rawLegacy);

    const bookmarkedIds = Array.isArray(parsed.bookmarkedIds)
      ? parsed.bookmarkedIds.filter((id) => typeof id === 'string' && Boolean(SETUP_BY_ID[id]))
      : [];
    const compareIds = Array.isArray(parsed.compareIds)
      ? parsed.compareIds.filter((id) => typeof id === 'string' && Boolean(SETUP_BY_ID[id])).slice(0, 3)
      : [];
    const sessionTakes = Array.isArray(parsed.sessionTakes)
      ? parsed.sessionTakes.filter((tk) => tk && typeof tk.id === 'string' && tk.scene).slice(-12)
      : [];

    return {
      locale: parsed.locale === 'hu' || parsed.locale === 'en' ? parsed.locale : def.locale,
      kit: {
        ...def.kit,
        ...(parsed.kit ?? {}),
        ...(isLegacyMigration
          ? { hasDiffuserMount: false, hasReflectorBoard: false }
          : {}),
      },
      rooms: Array.isArray(parsed.rooms) && parsed.rooms.length > 0 ? parsed.rooms : def.rooms,
      activeRoomId: typeof parsed.activeRoomId === 'string' ? parsed.activeRoomId : def.activeRoomId,
      customPresets: Array.isArray(parsed.customPresets) ? parsed.customPresets : [],
      bookmarkedIds,
      compareIds,
      sessionTitle: typeof parsed.sessionTitle === 'string' ? parsed.sessionTitle : '',
      sessionTakes,
    };
  } catch {
    return getDefaultAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}
