import { STORAGE_KEY } from '../config/app';
import { DEFAULT_USER_KIT } from '../data/gear';
import { ROOM_PRESETS } from '../data/rooms';
import type { AppState } from '../types/user';

export function getDefaultAppState(): AppState {
  return {
    kit: { ...DEFAULT_USER_KIT, ownedModifiers: [...DEFAULT_USER_KIT.ownedModifiers], lensesMm: [...DEFAULT_USER_KIT.lensesMm] },
    rooms: ROOM_PRESETS.map((r) => ({ ...r })),
    activeRoomId: ROOM_PRESETS[0].id,
    customPresets: [],
    bookmarkedIds: [],
    compareIds: [],
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const def = getDefaultAppState();
    return {
      kit: { ...def.kit, ...(parsed.kit ?? {}) },
      rooms: Array.isArray(parsed.rooms) && parsed.rooms.length > 0 ? parsed.rooms : def.rooms,
      activeRoomId: typeof parsed.activeRoomId === 'string' ? parsed.activeRoomId : def.activeRoomId,
      customPresets: Array.isArray(parsed.customPresets) ? parsed.customPresets : [],
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
      compareIds: Array.isArray(parsed.compareIds) ? parsed.compareIds.slice(0, 3) : [],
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
