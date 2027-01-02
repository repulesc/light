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
import { MASTER_STUDIES, type RigMode } from '../data/setupVariants';
import { TRANSLATIONS, type Translations } from '../data/i18n';
import { getDefaultAppState, loadAppState, saveAppState } from '../lib/storage';
import type { RoomConfig, SceneConfig } from '../types/lighting';
import type { AppState, CustomPreset, Locale, SessionTake, StudioMode, UserKit } from '../types/user';

interface AppStateContextValue {
  state: AppState;
  locale: Locale;
  t: Translations;
  setLocale: (locale: Locale) => void;
  activeRoom: RoomConfig;
  studioScene: SceneConfig;
  studioMode: StudioMode;
  setStudioMode: (mode: StudioMode) => void;
  activeTakeId: string | null;
  clearActiveTake: () => void;
  enterSessionMode: (opts?: { lightsOut?: boolean }) => void;
  setSessionTitle: (title: string) => void;
  captureSessionTake: (scene: SceneConfig, ratioLabel: string, softnessDeg: number) => void;
  loadSessionTake: (takeId: string) => void;
  deleteSessionTake: (takeId: string) => void;
  clearSessionTakes: () => void;
  activeSetupId: string | null;
  activeRigMode: RigMode;
  switchRigMode: (mode: RigMode) => void;
  selectedSubjectId: string;
  setSelectedSubjectId: (id: string) => void;
  studioSubjectFilter: string | null;
  setStudioSubjectFilter: (id: string | null) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  setStudioScene: (updater: SceneConfig | ((prev: SceneConfig) => SceneConfig), setupId?: string | null) => void;
  openSetupInStudio: (setupId: string, useActiveRoom?: boolean, rigModeOverride?: RigMode) => void;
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
    headPose: s.headPose ? { ...s.headPose } : { yawDeg: 0, pitchDeg: 0, rollDeg: 0 },
    glasses: false,
  };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [toast, setToast] = useState<string | null>(null);

  const initialSetup = SETUP_BY_ID['one-loop'];
  const [activeSetupId, setActiveSetupId] = useState<string | null>(initialSetup.id);
  const [activeRigMode, setActiveRigMode] = useState<RigMode>('kit');
  const [studioMode, setStudioMode] = useState<StudioMode>('reference');
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);
  const [studioScene, setStudioSceneState] = useState<SceneConfig>(() => cloneScene(initialSetup.scene));
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('prominent-nose');
  const [studioSubjectFilter, setStudioSubjectFilter] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const setLocale = useCallback((locale: Locale) => {
    setState((prev) => ({ ...prev, locale }));
  }, []);

  const t = TRANSLATIONS[state.locale];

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

  const clearActiveTake = useCallback(() => {
    setActiveTakeId(null);
  }, []);

  const enterSessionMode = useCallback(
    (opts?: { lightsOut?: boolean }) => {
      setStudioMode('session');
      if (opts?.lightsOut) {
        setStudioSceneState((prev) => {
          const next = cloneScene(prev);
          next.lights = next.lights.map((l) => ({ ...l, enabled: false }));
          next.window = { ...next.window, enabled: false };
          next.reflector = { ...next.reflector, enabled: false };
          next.room = { ...activeRoom };
          next.headPose = { yawDeg: 0, pitchDeg: 0, rollDeg: 0 };
          return next;
        });
        setActiveTakeId(null);
      }
    },
    [activeRoom],
  );

  const setSessionTitle = useCallback((title: string) => {
    setState((prev) => ({ ...prev, sessionTitle: title }));
  }, []);

  const captureSessionTake = useCallback(
    (scene: SceneConfig, ratioLabel: string, softnessDeg: number) => {
      const maxNum = state.sessionTakes.reduce((m, tk) => Math.max(m, tk.number), 0);
      const nextNum = maxNum + 1;
      const newId = `take-${Date.now()}-${nextNum}`;
      const take: SessionTake = {
        id: newId,
        number: nextNum,
        createdAt: new Date().toISOString(),
        ratioLabel,
        softnessDeg: Math.round(softnessDeg),
        scene: cloneScene(scene),
      };
      setState((prev) => ({ ...prev, sessionTakes: [...prev.sessionTakes, take].slice(-12) }));
      setActiveTakeId(newId);
      showToast(t.studio.takeSavedToast(nextNum));
    },
    [showToast, state.sessionTakes, t.studio],
  );

  const loadSessionTake = useCallback(
    (takeId: string) => {
      const found = state.sessionTakes.find((tk) => tk.id === takeId);
      if (!found) return;
      setStudioSceneState(cloneScene(found.scene));
      setActiveTakeId(takeId);
      setStudioMode('session');
    },
    [state.sessionTakes],
  );

  const deleteSessionTake = useCallback((takeId: string) => {
    setState((prev) => ({
      ...prev,
      sessionTakes: prev.sessionTakes.filter((tk) => tk.id !== takeId),
    }));
    setActiveTakeId((cur) => (cur === takeId ? null : cur));
  }, []);

  const clearSessionTakes = useCallback(() => {
    setState((prev) => ({ ...prev, sessionTakes: [] }));
    setActiveTakeId(null);
  }, []);

  const openSetupInStudio = useCallback(
    (setupId: string, useActiveRoom = false, rigModeOverride?: RigMode) => {
      const s = SETUP_BY_ID[setupId];
      if (!s) return;
      const master = MASTER_STUDIES[setupId];
      const rigMode: RigMode = rigModeOverride ?? master?.defaultRigMode ?? 'kit';
      const sourceScene =
        rigMode === 'studio'
          ? (master?.studioScene ?? s.scene)
          : (master?.kitScene ?? s.scene);
      const next = cloneScene(sourceScene);
      if (useActiveRoom) {
        next.room = { ...activeRoom };
      }
      if (rigMode === 'kit') {
        next.lights = next.lights.map((l) => {
          if (l.id === 'a' && state.kit.primaryStrobe) {
            return { ...l, unitId: state.kit.primaryStrobe };
          }
          if (l.id === 'b' && state.kit.secondaryStrobe) {
            return { ...l, unitId: state.kit.secondaryStrobe };
          }
          return l;
        });
        next.camera.aperture = state.kit.defaultAperture;
      }
      setStudioSceneState(next);
      setActiveSetupId(setupId);
      setActiveRigMode(rigMode);
      setStudioMode('reference');
      setActiveTakeId(null);
    },
    [activeRoom, state.kit.defaultAperture, state.kit.primaryStrobe, state.kit.secondaryStrobe],
  );

  const switchRigMode = useCallback(
    (mode: RigMode) => {
      if (!activeSetupId) return;
      openSetupInStudio(activeSetupId, false, mode);
    },
    [activeSetupId, openSetupInStudio],
  );

  const openCustomPresetInStudio = useCallback((preset: CustomPreset) => {
    setStudioSceneState(cloneScene(preset.scene));
    setActiveSetupId(preset.basedOnSetupId ?? null);
    setActiveRigMode('kit');
    setStudioMode('session');
    setActiveTakeId(null);
    setState((prev) => ({ ...prev, sessionTitle: preset.name }));
  }, []);

  const updateKit = useCallback((updater: (prev: UserKit) => UserKit) => {
    setState((prev) => ({ ...prev, kit: updater(prev.kit) }));
  }, []);

  const resetKit = useCallback(() => {
    const def = getDefaultAppState();
    setState((prev) => ({ ...prev, kit: def.kit }));
    showToast(t.toasts.kitReset);
  }, [showToast, t.toasts.kitReset]);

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
    showToast(t.toasts.addedRoom(room.name));
  }, [showToast, t.toasts]);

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
      const cleanName = name.trim() || t.studio.customScene;
      const preset: CustomPreset = {
        id: `custom-${Date.now()}`,
        name: cleanName,
        note: note.trim(),
        createdAt: new Date().toISOString(),
        basedOnSetupId: studioMode === 'reference' ? (activeSetupId ?? undefined) : undefined,
        scene: cloneScene(studioScene),
      };
      setState((prev) => ({ ...prev, customPresets: [preset, ...prev.customPresets] }));
      showToast(t.toasts.savedPreset(cleanName));
    },
    [activeSetupId, showToast, studioMode, studioScene, t.studio.customScene, t.toasts],
  );

  const deleteCustomPreset = useCallback((presetId: string) => {
    setState((prev) => ({
      ...prev,
      customPresets: prev.customPresets.filter((p) => p.id !== presetId),
    }));
    showToast(t.toasts.deletedPreset);
  }, [showToast, t.toasts.deletedPreset]);

  const importCustomPresets = useCallback(
    (presets: CustomPreset[]) => {
      setState((prev) => {
        const existing = new Set(prev.customPresets.map((p) => p.id));
        const merged = [...presets.filter((p) => p?.id && p?.scene && !existing.has(p.id)), ...prev.customPresets];
        return { ...prev, customPresets: merged };
      });
      showToast(t.toasts.importedPresets(presets.length));
    },
    [showToast, t.toasts],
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
          showToast(t.toasts.compareLimit);
          return prev;
        }
        return { ...prev, compareIds: [...prev.compareIds, setupId] };
      });
    },
    [showToast, t.toasts.compareLimit],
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
        locale: state.locale,
        t,
        setLocale,
        activeRoom,
        studioScene,
        studioMode,
        setStudioMode,
        activeTakeId,
        clearActiveTake,
        enterSessionMode,
        setSessionTitle,
        captureSessionTake,
        loadSessionTake,
        deleteSessionTake,
        clearSessionTakes,
        activeSetupId,
        activeRigMode,
        switchRigMode,
        selectedSubjectId,
        setSelectedSubjectId,
        studioSubjectFilter,
        setStudioSubjectFilter,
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
