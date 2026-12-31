import type {
  ModifierId,
  RoomConfig,
  SceneConfig,
  StrobeUnitId,
} from './lighting';

export interface UserKit {
  primaryStrobe: StrobeUnitId;
  secondaryStrobe: StrobeUnitId | null;
  hasX5WirelessTrigger: boolean;
  hasAkR1Kit: boolean;
  hasColorGels: boolean;
  standCount: number;
  standMaxHeightM: number;
  ownedModifiers: ModifierId[];
  hasDiffuserMount: boolean;
  hasReflectorBoard: boolean;
  lensesMm: number[];
  defaultAperture: number;
  defaultIso: number;
}

export interface CustomPreset {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  basedOnSetupId?: string;
  scene: SceneConfig;
}

export type Locale = 'en' | 'hu';
export type AppTab = 'atlas' | 'studio' | 'subjects' | 'kit';

export interface AppState {
  locale: Locale;
  kit: UserKit;
  rooms: RoomConfig[];
  activeRoomId: string;
  customPresets: CustomPreset[];
  bookmarkedIds: string[];
  compareIds: string[];
}
