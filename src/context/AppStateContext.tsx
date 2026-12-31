import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SETUP_BY_ID } from '../data/setups';
import { getDefaultAppState, loadAppState, saveAppState } from '../lib/storage';
import type { RoomConfig, SceneConfig } from '../types/lighting';
import type { AppState, CustomPreset, UserKit } from '../types/user';

interface AppStateContextValue {
  state: AppState;
  activeRoom: RoomConfig;
  studioScene: SceneConfig;
  activeSetupId: string | null;
  toast: string | null;
  showToast: (msg: string) => void;
  setStudioScene: (updater: SceneConfig | ((prev: SceneConfig) => SceneConfig), setupId?: string | null) => void;
  openSetupInStudio: (setupId: string, useActiveRoom?: boolean) => void;
  openCustomPresetInStudio: (preset: CustomPreset) => void;
  updateKit: (updater: (prev: UserKit) => UserKit) => void;
  resetKit: () => void;
  setActiveRoomId: (roomId: string) => void;
  updateRoom: (room: RoomConfig) => void;
  addRoom: (room: RoomConfig) => void;
  deleteRoom: (roomId: string) => void;
  saveCustomPreset: (name: string, note: string) => void;
  deleteCustomPreset: (presetId: string) => void;
  importCustomPresets: (presets: CustomPreset[]) => void;
  toggleBookmark: (setupId: string) => void;
  toggleCompare: (setupId: string) => void;
  removeCompare: (setupId: string) => void;
  clearCompare: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function cloneScene(s: SceneConfig): SceneConfig {
  return {
    lights: s.lights.map((l) => ({ ...l })),
    reflector: { ...s.reflector },
    window: { ...s.window },
    room: { ...s.room },
    camera: { ...s.camera },
    headModel: s.headModel,
    glasses: s.glasses,
  };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [toast, setToast] = useState<string | null>(null);

  const initialSetup = SETUP_BY_ID['one-loop'];
  const [activeSetupId, setActiveSetupId] = useState<string | null>(initialSetup.id);
  const [studioScene, setStudioSceneState] = useState<SceneConfig>(() => cloneScene(initialSetup.scene));

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const activeRoom = useMemo(() => {
    return state.rooms.find((r) => r.id === state.activeRoomId) ?? state.rooms[0];
  }, [state.rooms, state.activeRoomId]);

  const setStudioScene = useCallback(
    (updater: SceneConfig | ((prev: SceneConfig) => SceneConfig), setupId?: string | null) => {
      setStudioSceneState((prev) => (typeof updater === 'function' ? updater(prev) : cloneScene(updater)));
      if (setupId !== undefined) setActiveSetupId(setupId);
    },
    [],
  );

  const openSetupInStudio = useCallback(
    (setupId: string, useActiveRoom = false) => {
      const s = SETUP_BY_ID[setupId];
      if (!s) return;
      const next = cloneScene(s.scene);
      if (useActiveRoom) {
        next.room = { ...activeRoom };
      }
      next.camera.aperture = state.kit.defaultAperture;
      setStudioSceneState(next);
      setActiveSetupId(setupId);
    },
    [activeRoom, state.kit.defaultAperture],
  );

  const openCustomPresetInStudio = useCallback((preset: CustomPreset) => {
    setStudioSceneState(cloneScene(preset.scene));
    setActiveSetupId(preset.basedOnSetupId ?? null);
  }, []);

  const updateKit = useCallback((updater: (prev: UserKit) => UserKit) => {
    setState((prev) => ({ ...prev, kit: updater(prev.kit) }));
  }, []);

  const resetKit = useCallback(() => {
    const def = getDefaultAppState();
    setState((prev) => ({ ...prev, kit: def.kit }));
    showToast('Kit reset to default Godox setup');
  }, [showToast]);

  const setActiveRoomId = useCallback((roomId: string) => {
    setState((prev) => ({ ...prev, activeRoomId: roomId }));
  }, []);

  const updateRoom = useCallback((room: RoomConfig) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === room.id ? { ...room } : r)),
    }));
  }, []);

  const addRoom = useCallback((room: RoomConfig) => {
    setState((prev) => ({
      ...prev,
      rooms: [...prev.rooms, { ...room }],
      activeRoomId: room.id,
    }));
    showToast(`Added room "${room.name}"`);
  }, [showToast]);

  const deleteRoom = useCallback((roomId: string) => {
    setState((prev) => {
      if (prev.rooms.length <= 1) return prev;
      const nextRooms = prev.rooms.filter((r) => r.id !== roomId);
      const nextActive = prev.activeRoomId === roomId ? nextRooms[0].id : prev.activeRoomId;
      return { ...prev, rooms: nextRooms, activeRoomId: nextActive };
    });
  }, []);

  const saveCustomPreset = useCallback(
    (name: string, note: string) => {
      const cleanName = name.trim() || 'Custom Setup';
      const preset: CustomPreset = {
        id: `custom-${Date.now()}`,
        name: cleanName,
        note: note.trim(),
        createdAt: new Date().toISOString(),
        basedOnSetupId: activeSetupId ?? undefined,
        scene: cloneScene(studioScene),
      };
      setState((prev) => ({ ...prev, customPresets: [preset, ...prev.customPresets] }));
      showToast(`Saved "${cleanName}"`);
    },
    [activeSetupId, showToast, studioScene],
  );

  const deleteCustomPreset = useCallback((presetId: string) => {
    setState((prev) => ({
      ...prev,
      customPresets: prev.customPresets.filter((p) => p.id !== presetId),
    }));
    showToast('Preset deleted');
  }, [showToast]);

  const importCustomPresets = useCallback(
    (presets: CustomPreset[]) => {
      setState((prev) => {
        const existing = new Set(prev.customPresets.map((p) => p.id));
        const merged = [...presets.filter((p) => p?.id && p?.scene && !existing.has(p.id)), ...prev.customPresets];
        return { ...prev, customPresets: merged };
      });
      showToast(`Imported ${presets.length} preset(s)`);
    },
    [showToast],
  );

  const toggleBookmark = useCallback((setupId: string) => {
    setState((prev) => {
      const has = prev.bookmarkedIds.includes(setupId);
      return {
        ...prev,
        bookmarkedIds: has
          ? prev.bookmarkedIds.filter((id) => id !== setupId)
          : [...prev.bookmarkedIds, setupId],
      };
    });
  }, []);

  const toggleCompare = useCallback(
    (setupId: string) => {
      setState((prev) => {
        if (prev.compareIds.includes(setupId)) {
          return { ...prev, compareIds: prev.compareIds.filter((id) => id !== setupId) };
        }
        if (prev.compareIds.length >= 3) {
          showToast('Compare up to 3 setups at once');
          return prev;
        }
        return { ...prev, compareIds: [...prev.compareIds, setupId] };
      });
    },
    [showToast],
  );

  const removeCompare = useCallback((setupId: string) => {
    setState((prev) => ({ ...prev, compareIds: prev.compareIds.filter((id) => id !== setupId) }));
  }, []);

  const clearCompare = useCallback(() => {
    setState((prev) => ({ ...prev, compareIds: [] }));
  }, []);

  return (
    <AppStateContext.Provider
      value={{
        state,
        activeRoom,
        studioScene,
        activeSetupId,
        toast,
        showToast,
        setStudioScene,
        openSetupInStudio,
        openCustomPresetInStudio,
        updateKit,
        resetKit,
        setActiveRoomId,
        updateRoom,
        addRoom,
        deleteRoom,
        saveCustomPreset,
        deleteCustomPreset,
        importCustomPresets,
        toggleBookmark,
        toggleCompare,
        removeCompare,
        clearCompare,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
