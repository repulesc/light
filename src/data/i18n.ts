import type { BounceTarget, GelId, LightBrandId, ModifierId, ReflectorPlacement, ReflectorType, SetupCategory, WallClutter } from '../types/lighting';
import type { Locale } from '../types/user';

export interface Translations {
  nav: {
    atlas: string;
    studio: string;
    subjects: string;
    kit: string;
  };
  atlas: {
    searchPlaceholder: string;
    clearSearch: string;
    resultsCount: (n: number) => string;
    all: string;
    myGear: string;
    myKitShort: string;
    roomNoteAdapt: string;
    roomNoteConflict: string;
    reasonCeilingSteep: string;
    reasonStandAdapt: string;
    reasonWallCast: string;
    saved: string;
    noResults: string;
    resetFilters: string;
    openStudio: string;
    testMyRoom: string;
    compare: string;
    compared: string;
    compareBtn: (n: number) => string;
    clear: string;
    compareTitle: string;
    compareSubtitle: (n: number) => string;
    keyDifferences: string;
    detailClose: string;
    bookmarkAria: string;
    standNote: string;
    workaround: string;
    metricsTitle: string;
    ratio: string;
    softness: string;
    bgSeparation: string;
    spillImmunity: string;
    setupSpeed: string;
    forgiveness: string;
    bgFalloff: string;
    roomFit: string;
    partWhat: string;
    partTarget: string;
    partMistakes: string;
    fastestRuin: string;
    partObjective: string;
    partSubjective: string;
    partBreaking: string;
    shinesOn: string;
    watchOut: string;
    ready: string;
    adapt: string;
    conflict: string;
    forgiving: string;
    moderate: string;
    finicky: string;
    natural: string;
    lightCount: (n: number) => string;
    provenanceTitle: string;
    provenanceSource: string;
    provenanceOriginalRig: string;
    provenanceHomeAdapt: string;
    studioTag: string;
  };
  studio: {
    backToAtlas: string;
    prevSetup: string;
    nextSetup: string;
    presetAria: string;
    pickerTitle: string;
    pickerSearch: string;
    customScene: string;
    modSuffix: string;
    save: string;
    room: string;
    camera: string;
    pip: string;
    viewMenu: string;
    glasses: string;
    guides: string;
    language: string;
    resetOrbit: string;
    moreControls: string;
    lessControls: string;
    tabKeyA: string;
    tabLightB: string;
    tabReflector: string;
    tabWindow: string;
    tabRoom: string;
    tabCam: string;
    lightTitle: (id: string, unitShort: string) => string;
    on: string;
    off: string;
    unit: string;
    role: string;
    mount: string;
    bounceTarget: string;
    modifier: string;
    gel: string;
    azimuth: string;
    elevation: string;
    distance: string;
    bounceShift: string;
    zoomHead: string;
    feather: string;
    relPower: string;
    bounceNotes: string;
    lightOffHint: string;
    roleKey: string;
    roleFill: string;
    roleRim: string;
    roleBg: string;
    roleAccent: string;
    mountStand: string;
    mountShelf: string;
    mountCamera: string;
    mountFloor: string;
    windowTitle: string;
    windowWall: string;
    windowSky: string;
    windowWidth: string;
    windowHeight: string;
    windowBalance: string;
    windowOffHint: string;
    wallLeft: string;
    wallRight: string;
    wallFront: string;
    wallBack: string;
    skyOvercast: string;
    skyShade: string;
    skySun: string;
    roomTitle: string;
    seated: string;
    standing: string;
    roomWidth: string;
    roomHeight: string;
    subjToWall: string;
    wallColor: string;
    ceilColor: string;
    wallSurface: string;
    ceilSurface: string;
    camTitle: string;
    lenses: string;
    aperture: string;
    iso: string;
    reflTitle: string;
    reflPlacement: string;
    reflDist: string;
    reflDiam: string;
    reflOffHint: string;
    reflTypes: Record<ReflectorType, string>;
    reflPlacements: Record<ReflectorPlacement, string>;
    metricRatio: string;
    metricSoftness: string;
    metricFalloff: string;
    metricSpill: string;
    metricBounce: string;
    metricGlare: string;
    metricPower: (id: string) => string;
    glareClear: string;
    glareTight: (deg: number) => string;
    glareHit: string;
    cleanGeometry: string;
    saveModalTitle: string;
    saveModalDesc: string;
    presetNamePlaceholder: string;
    presetNotePlaceholder: string;
    cancel: string;
    savePreset: string;
    moreWarnings: (n: number) => string;
    tabControls: string;
    tabPresets: string;
    subjectFilterLabel: string;
    subjectFilterAll: string;
    tierRecommended: string;
    tierAdaptable: string;
    tierAvoid: string;
    poseTitle: string;
    poseFront: string;
    poseThreeQuarterL: string;
    poseThreeQuarterR: string;
    poseChinDown: string;
    poseProfile: string;
    poseProfileL: string;
    poseProfileR: string;
    poseYaw: string;
    posePitch: string;
    poseRoll: string;
    idealMode: string;
    mistakeMode: string;
    mistakePrefix: string;
    mistakeBack: string;
    rigOriginal: string;
    rigMyKit: string;
    soloTitle: string;
    soloActive: (name: string) => string;
    soloClear: string;
    diagramBtn: string;
    diagramMenuBtn: string;
    diagramTitle: string;
    diagramThemeDark: string;
    diagramThemeLight: string;
    diagramSavePng: string;
    diagramSaveSvg: string;
    diagramClose: string;
    modeReference: string;
    modeSession: string;
    untitledStudy: string;
    studyTitlePlaceholder: string;
    lightsOut: string;
    lightsOutHint: string;
    addTake: string;
    deleteTake: string;
    floorplanDragTitle: string;
    takeSavedToast: (n: number) => string;
  };
  subjects: {
    title: string;
    subtitle: string;
    groupGeometry: string;
    groupSkin: string;
    checklistTitle: string;
    checklistIntro: string;
    opticalCause: string;
    doThis: string;
    avoid: string;
    ruleOfThumb: string;
    openInStudio: string;
    rankAllInStudio: string;
    glareBadge: string;
    close: string;
  };
  kit: {
    title: string;
    subtitle: string;
    resetKit: string;
    langTitle: string;
    langDesc: string;
    gearTitle: string;
    primaryStrobe: string;
    secondaryStrobe: string;
    none: string;
    stands: string;
    standOption: (n: number) => string;
    maxHeight: string;
    baseAperture: string;
    diffuserMountTitle: string;
    diffuserMountHandheld: string;
    diffuserMountStand: string;
    diffuserMountHint: string;
    accessoriesTitle: string;
    akR1Label: string;
    gelsLabel: string;
    triggerLabel: string;
    reflectorLabel: string;
    reflectorHint: string;
    modifiersTitle: (n: number) => string;
    roomsTitle: string;
    editActiveRoom: string;
    deleteRoom: string;
    deletePreset: string;
    defaultRoomName: (n: number) => string;
    width: string;
    length: string;
    ceiling: string;
    wallColor: string;
    ceilColor: string;
    wallSurface: string;
    ceilSurface: string;
    newRoomPlaceholder: string;
    add: string;
    presetsTitle: (n: number) => string;
    presetsDesc: string;
    importJson: string;
    exportJson: string;
    noPresets: string;
    openStudio: string;
    strobeGroups: Record<'speedlight' | 'portable' | 'monolight' | 'led' | 'custom', string>;
    brandLabel: string;
    modelLabel: string;
    customName: string;
    customNamePlaceholder: string;
    customWs: string;
    customGn: string;
    customIsLed: string;
    brandNames: Record<LightBrandId, string>;
  };
  toasts: {
    kitReset: string;
    addedRoom: (name: string) => string;
    savedPreset: (name: string) => string;
    deletedPreset: string;
    importedPresets: (n: number) => string;
    compareLimit: string;
    exportedJson: string;
    invalidJson: string;
    parseError: string;
  };
  categories: Record<SetupCategory, string>;
  categoryHeadings: Record<SetupCategory, string>;
  bounceLabels: Record<BounceTarget, string>;
  clutterLabels: Record<WallClutter, string>;
  modifierLabels: Record<ModifierId, string>;
  gelLabels: Record<GelId, string>;
  softnessLabels: Record<'hard' | 'crisp' | 'medium-soft' | 'soft' | 'wrap', string>;
  contrastLabels: Record<'flat' | 'moderate' | 'sculpted' | 'dramatic' | 'chiaroscuro', string>;
  riskLabels: Record<'negligible' | 'mild' | 'strong', string>;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    nav: {
      atlas: 'Atlas',
      studio: 'Studio',
      subjects: 'Subjects',
      kit: 'Profile',
    },
    atlas: {
      searchPlaceholder: 'Search setups, traits…',
      clearSearch: 'Clear search',
      resultsCount: (n) => `${n} setups`,
      all: 'All',
      myGear: 'My Gear',
      myKitShort: 'My Kit',
      roomNoteAdapt: 'Adapt for room',
      roomNoteConflict: 'Needs additional gear',
      reasonCeilingSteep: 'Steep ceiling bounce in active room',
      reasonStandAdapt: '1-stand workaround',
      reasonWallCast: 'Wall color cast risk',
      saved: 'Saved',
      noResults: 'No setups match this filter.',
      resetFilters: 'Reset filters',
      openStudio: 'Open in 3D Studio',
      testMyRoom: 'Test in My Room',
      compare: 'Compare',
      compared: 'In Compare',
      compareBtn: (n) => `Compare ${n}`,
      clear: 'Clear',
      compareTitle: 'Compare',
      compareSubtitle: (n) => `${n} setups side by side`,
      keyDifferences: 'Key Differences',
      detailClose: 'Close',
      bookmarkAria: 'Bookmark',
      standNote: 'Stand setup',
      workaround: 'Workaround',
      metricsTitle: 'Optical Profile',
      ratio: 'Ratio',
      softness: 'Softness',
      bgSeparation: 'Separation',
      spillImmunity: 'Spill Control',
      setupSpeed: 'Speed',
      forgiveness: 'Forgiveness',
      bgFalloff: 'BG Falloff',
      roomFit: 'Room Fit',
      partWhat: 'What It Is',
      partTarget: 'Target Result',
      partMistakes: 'Mistakes & Visual Tells',
      fastestRuin: 'Fastest way to ruin it',
      partObjective: 'Objective Physics',
      partSubjective: 'Subjective Craft',
      partBreaking: 'When Breaking the Rule Works',
      shinesOn: 'Shines on',
      watchOut: 'Watch out on',
      ready: 'Ready',
      adapt: 'Adapt',
      conflict: 'Conflict',
      forgiving: 'Forgiving',
      moderate: 'Moderate',
      finicky: 'Finicky',
      natural: 'Window',
      lightCount: (n) => (n === 0 ? 'Window' : `${n}-Light`),
      provenanceTitle: 'Documented Reference',
      provenanceSource: 'Source',
      provenanceOriginalRig: 'Documented Rig',
      provenanceHomeAdapt: 'Home Kit Translation',
      studioTag: 'Studio',
    },
    studio: {
      backToAtlas: 'Back to Atlas',
      prevSetup: 'Previous setup',
      nextSetup: 'Next setup',
      presetAria: 'Choose lighting preset',
      pickerTitle: 'Lighting Presets',
      pickerSearch: 'Filter presets…',
      customScene: 'Custom Scene',
      modSuffix: 'Mod',
      save: 'Save',
      room: 'Room',
      camera: 'Camera',
      pip: 'PiP',
      viewMenu: 'View',
      glasses: 'Eyeglasses',
      guides: 'Light Guides',
      language: 'Language',
      resetOrbit: 'Reset View',
      moreControls: 'More · Unit, Mount, Gel, Feather',
      lessControls: 'Hide extra controls',
      tabKeyA: 'Key A',
      tabLightB: 'Light B',
      tabReflector: 'Refl.',
      tabWindow: 'Window',
      tabRoom: 'Room',
      tabCam: 'Camera',
      lightTitle: (id, unitShort) => `${id === 'a' ? 'Key Light A' : 'Light B'} · ${unitShort}`,
      on: 'ON',
      off: 'OFF',
      unit: 'Unit',
      role: 'Role',
      mount: 'Mount',
      bounceTarget: 'Bounce',
      modifier: 'Modifier',
      gel: 'Color Gel',
      azimuth: 'Azimuth (L ↔ R)',
      elevation: 'Elevation',
      distance: 'Distance',
      bounceShift: 'Bounce Aim (Back ↔ Front)',
      zoomHead: 'Flash Zoom',
      feather: 'Feather',
      relPower: 'Power Offset',
      bounceNotes: 'Bounce Physics',
      lightOffHint: 'Turn ON to add this flash to the scene and power calculator.',
      roleKey: 'Key',
      roleFill: 'Fill',
      roleRim: 'Rim / Hair',
      roleBg: 'Background',
      roleAccent: 'Accent',
      mountStand: 'Light Stand',
      mountShelf: 'Shelf / Table',
      mountCamera: 'On-Camera',
      mountFloor: 'Floor',
      windowTitle: 'Window Light',
      windowWall: 'Wall',
      windowSky: 'Sky',
      windowWidth: 'Width',
      windowHeight: 'Height',
      windowBalance: 'Balance',
      windowOffHint: 'Enable to study natural daylight or blend it with strobes.',
      wallLeft: 'Left Wall',
      wallRight: 'Right Wall',
      wallFront: 'Behind Camera',
      wallBack: 'Behind Subject',
      skyOvercast: 'Overcast',
      skyShade: 'Open Shade',
      skySun: 'Direct Sun',
      roomTitle: 'Room',
      seated: 'Seated',
      standing: 'Standing',
      roomWidth: 'Width',
      roomHeight: 'Ceiling',
      subjToWall: 'To Back Wall',
      wallColor: 'Wall Color',
      ceilColor: 'Ceiling Color',
      wallSurface: 'Wall Surface',
      ceilSurface: 'Ceiling Surface',
      camTitle: 'Camera',
      lenses: 'Focal Length',
      aperture: 'Aperture',
      iso: 'ISO',
      reflTitle: 'Reflector / Flag',
      reflPlacement: 'Placement',
      reflDist: 'Distance',
      reflDiam: 'Diameter',
      reflOffHint: 'Optional fill or negative-fill board.',
      reflTypes: {
        white: 'White',
        silver: 'Silver',
        gold: 'Gold',
        'black-negative': 'Black',
      },
      reflPlacements: {
        'opposite-key': 'Opposite Key',
        'clamshell-below': 'Below Chin',
        'camera-left': 'Camera Left',
        'camera-right': 'Camera Right',
      },
      metricRatio: 'Ratio',
      metricSoftness: 'Softness',
      metricFalloff: 'BG Falloff',
      metricSpill: 'Spill',
      metricBounce: 'Bounce',
      metricGlare: 'Glare',
      metricPower: (id) => (id === 'a' ? 'A Power' : 'B Power'),
      glareClear: 'CLEAR',
      glareTight: (deg) => `TIGHT ${deg}°`,
      glareHit: 'GLARE',
      cleanGeometry: 'Clean geometry — no active warnings.',
      saveModalTitle: 'Save Preset',
      saveModalDesc: 'Saved locally on this device with all lights, room, and lens settings.',
      presetNamePlaceholder: 'Preset name',
      presetNotePlaceholder: 'Short note (optional)',
      cancel: 'Cancel',
      savePreset: 'Save',
      moreWarnings: (n) => `+${n} more`,
      tabControls: 'Controls',
      tabPresets: 'Presets',
      subjectFilterLabel: 'Subject',
      subjectFilterAll: 'All traits (grouped)',
      tierRecommended: 'Recommended',
      tierAdaptable: 'Adaptable / Neutral',
      tierAvoid: 'Avoid',
      poseTitle: 'Head Pose',
      poseFront: 'Front',
      poseThreeQuarterL: '3/4 L',
      poseThreeQuarterR: '3/4 R',
      poseChinDown: 'Chin ↓',
      poseProfile: 'Profile',
      poseProfileL: 'Profile L',
      poseProfileR: 'Profile R',
      poseYaw: 'Turn (Yaw)',
      posePitch: 'Tilt (Pitch)',
      poseRoll: 'Head Tilt (Roll)',
      idealMode: 'Ideal',
      mistakeMode: 'Common Mistake',
      mistakePrefix: 'Mistake',
      mistakeBack: 'Back to Ideal',
      rigOriginal: 'Studio Rig',
      rigMyKit: 'My Kit',
      soloTitle: 'Solo — isolate this light',
      soloActive: (name) => `SOLO: ${name}`,
      soloClear: 'Show All',
      diagramBtn: 'Floorplan',
      diagramMenuBtn: '2D Floorplan',
      diagramTitle: '2D Lighting Floorplan & Shoot Card',
      diagramThemeDark: 'Dark OLED',
      diagramThemeLight: 'Print White',
      diagramSavePng: 'Save PNG',
      diagramSaveSvg: 'Save SVG',
      diagramClose: 'Close',
      modeReference: 'Reference',
      modeSession: 'Session',
      untitledStudy: 'Untitled Study',
      studyTitlePlaceholder: 'Study title…',
      lightsOut: 'Lights Out',
      lightsOutHint: 'Room is dark — turn on Light A, Window, or tap a source above.',
      addTake: '+ Take',
      deleteTake: 'Remove take',
      floorplanDragTitle: '2D Floorplan',
      takeSavedToast: (n) => `Take ${String(n).padStart(2, '0')} captured`,
    },
    subjects: {
      title: 'Subjects',
      subtitle: 'Optical diagnosis for real faces, skin texture, and eyewear.',
      groupGeometry: 'Facial Geometry',
      groupSkin: 'Skin & Presence',
      checklistTitle: 'Before Blaming the Light',
      checklistIntro: 'Check these four non-lighting factors first:',
      opticalCause: 'Optical Cause',
      doThis: 'Adjust',
      avoid: 'Avoid',
      ruleOfThumb: 'Key Rule',
      openInStudio: 'Test in 3D Studio',
      rankAllInStudio: 'Rank all setups in Studio for this trait',
      glareBadge: 'Glare check',
      close: 'Close',
    },
    kit: {
      title: 'Profile',
      subtitle: 'Gear mounting, saved rooms, and custom presets.',
      resetKit: 'Reset',
      langTitle: 'Language',
      langDesc: 'Switch interface, breakdowns, and glossary between English and Hungarian.',
      gearTitle: 'Gear & Mounting',
      primaryStrobe: 'Primary Light',
      secondaryStrobe: 'Secondary Light',
      none: 'None',
      stands: 'Stands',
      standOption: (n) => `${n}`,
      maxHeight: 'Max Height',
      baseAperture: 'Base Aperture',
      diffuserMountTitle: '60 cm Diffuser Mounting',
      diffuserMountHandheld: 'Handheld / Window only',
      diffuserMountStand: 'Stand / Bracket',
      diffuserMountHint: 'Keep Handheld / Window only if you have no diffuser clamp — hides stand-mounted diffuser presets from Atlas & Studio.',
      accessoriesTitle: 'Accessories',
      akR1Label: 'AK-R1 Magnetic Kit',
      gelsLabel: 'Color Gels',
      triggerLabel: 'X5 Wireless Trigger',
      reflectorLabel: 'Reflector / Fill Board',
      reflectorHint: 'Leave OFF if you do not own a reflector or foam board — hides it from Atlas & Studio.',
      modifiersTitle: (n) => `Owned Modifiers (${n})`,
      roomsTitle: 'Rooms',
      editActiveRoom: 'Edit active room',
      deleteRoom: 'Delete room',
      deletePreset: 'Delete preset',
      defaultRoomName: (n) => `Room ${n}`,
      width: 'Width (m)',
      length: 'Length (m)',
      ceiling: 'Ceiling (m)',
      wallColor: 'Wall Color',
      ceilColor: 'Ceiling',
      wallSurface: 'Wall Surface',
      ceilSurface: 'Ceiling Surface',
      newRoomPlaceholder: 'New room name…',
      add: 'Add',
      presetsTitle: (n) => `Saved Presets (${n})`,
      presetsDesc: 'Custom lighting scenes stored locally.',
      importJson: 'Import',
      exportJson: 'Export',
      noPresets: 'No saved presets yet.',
      openStudio: 'Open in Studio',
      strobeGroups: {
        speedlight: 'Speedlights & On-Camera',
        portable: 'Portable Battery Strobes',
        monolight: 'AC Studio Monolights',
        led: 'Continuous COB LEDs',
        custom: 'Custom Baseline',
      },
      brandLabel: 'Brand',
      modelLabel: 'Model',
      customName: 'Name',
      customNamePlaceholder: 'e.g. Yongnuo YN560 IV',
      customWs: 'Power (Ws)',
      customGn: 'GN (50 mm, ISO 100)',
      customIsLed: 'COB LED',
      brandNames: {
        godox: 'Godox',
        profoto: 'Profoto',
        'canon-nikon-sony': 'Canon / Nikon / Sony',
        elinchrom: 'Elinchrom',
        broncolor: 'Broncolor',
        'westcott-neewer': 'Westcott / Neewer',
        'cob-led': 'Continuous COB LED',
        'classic-studio': 'Classic & Cinema Studio',
        custom: 'Custom (Manual)',
      },
    },
    toasts: {
      kitReset: 'Profile reset to default Godox setup',
      addedRoom: (name) => `Added room "${name}"`,
      savedPreset: (name) => `Saved "${name}"`,
      deletedPreset: 'Preset deleted',
      importedPresets: (n) => `Imported ${n} preset(s)`,
      compareLimit: 'Compare up to 3 setups at once',
      exportedJson: 'Exported JSON',
      invalidJson: 'Invalid JSON',
      parseError: 'Could not parse JSON',
    },
    categories: {
      window: 'Window',
      bounce: 'Bounce',
      'single-strobe': 'Single Light',
      'two-source': 'Two Lights',
    },
    categoryHeadings: {
      window: 'Natural & Window',
      bounce: 'Room Bounce',
      'single-strobe': 'Single Direct Light',
      'two-source': 'Two-Source & Mixed',
    },
    bounceLabels: {
      none: 'Direct',
      ceiling: 'Ceiling',
      'left-wall': 'Left Wall',
      'right-wall': 'Right Wall',
      'rear-wall': 'Rear Wall',
    },
    clutterLabels: {
      'clean-matte': 'Clean matte',
      'art-cluttered': 'Art & shelves',
      'dark-absorbing': 'Dark / fabric',
      glossy: 'Glossy / glass',
    },
    modifierLabels: {
      bare: 'Bare head',
      'ak-r11-dome': 'AK-R11 Dome',
      'ak-r12-bounce-card': 'AK-R12 Card',
      'ak-r13-diffuser-plate': 'AK-R13 Plate',
      'ak-r14-barn-doors': 'AK-R14 Barn Doors',
      'ak-r15-grid-30': 'AK-R15 30° Grid',
      'ak-r1-snoot': 'AK-R1 Snoot',
      'round-diffuser-60': '60 cm Diffuser',
      'round-diffuser-80': '80 cm Diffuser',
      'umbrella-shoot-105': '105 cm Umbrella',
      'umbrella-bounce-105': '105 cm Refl. Umb.',
      'octabox-90': '90 cm Octabox',
      'softbox-grid-80': '80 cm Gridded Box',
      'beauty-dish-42': '42 cm Beauty Dish',
      'beauty-dish-56-sock': '56 cm Beauty Dish + Sock',
      'umbrella-giant-210': '210 cm Giant Umbrella',
      'octabox-150': '150 cm Deep Octabox',
      'stripbox-30x120': '30×120 cm Stripbox / Kino',
      'scrim-silk-180': '180 cm Silk Scrim',
      'fresnel-spot': 'Studio Fresnel Spot',
      'magnum-reflector': 'Magnum Hard Reflector',
    },
    gelLabels: {
      none: 'Clean (5600 K)',
      'cto-quarter': '1/4 CTO',
      'cto-half': '1/2 CTO',
      'cto-full': 'Full CTO',
      'ctb-half': '1/2 CTB',
      'ctb-full': 'Full CTB',
      'green-fluor': '+Green',
      amber: 'Amber',
      teal: 'Teal',
      magenta: 'Magenta',
      red: 'Red',
    },
    softnessLabels: {
      hard: 'Hard',
      crisp: 'Crisp',
      'medium-soft': 'Med-Soft',
      soft: 'Soft',
      wrap: 'Wrap',
    },
    contrastLabels: {
      flat: 'flat',
      moderate: 'moderate',
      sculpted: 'sculpted',
      dramatic: 'dramatic',
      chiaroscuro: 'noir',
    },
    riskLabels: {
      negligible: 'low',
      mild: 'mild',
      strong: 'high',
    },
  },
  hu: {
    nav: {
      atlas: 'Atlasz',
      studio: 'Stúdió',
      subjects: 'Arcok',
      kit: 'Profil',
    },
    atlas: {
      searchPlaceholder: 'Keresés beállításra, arcvonásra…',
      clearSearch: 'Törlés',
      resultsCount: (n) => `${n} beállítás`,
      all: 'Mind',
      myGear: 'Saját felszerelés',
      myKitShort: 'Saját szett',
      roomNoteAdapt: 'Szobához igazítandó',
      roomNoteConflict: 'Extra felszerelés kell',
      reasonCeilingSteep: 'Meredek plafon-visszaverés ebben a szobában',
      reasonStandAdapt: '1 állványos adaptálás',
      reasonWallCast: 'Falszín-elmosódás veszély',
      saved: 'Mentett',
      noResults: 'Nincs találat erre a szűrésre.',
      resetFilters: 'Szűrők törlése',
      openStudio: 'Megnyitás 3D Stúdióban',
      testMyRoom: 'Saját szobámban',
      compare: 'Összehasonlít',
      compared: 'Kijelölve',
      compareBtn: (n) => `Összehasonlít (${n})`,
      clear: 'Törlés',
      compareTitle: 'Összehasonlítás',
      compareSubtitle: (n) => `${n} beállítás egymás mellett`,
      keyDifferences: 'Fő különbségek',
      detailClose: 'Bezárás',
      bookmarkAria: 'Könyvjelző',
      standNote: 'Állványozás',
      workaround: 'Megoldás',
      metricsTitle: 'Optikai profil',
      ratio: 'Kontraszt',
      softness: 'Lágyság',
      bgSeparation: 'Elválasztás',
      spillImmunity: 'Falfény ellen',
      setupSpeed: 'Gyorsaság',
      forgiveness: 'Megbocsátó',
      bgFalloff: 'Háttér esés',
      roomFit: 'Szoba',
      partWhat: 'Mi ez?',
      partTarget: 'Ideális eredmény',
      partMistakes: 'Gyakori hibák és jelek',
      fastestRuin: 'Így rontod el leggyorsabban',
      partObjective: 'Objektív fizika',
      partSubjective: 'Szubjektív művészet',
      partBreaking: 'Mikor működik a szabályszegés?',
      shinesOn: 'Jól áll',
      watchOut: 'Óvatosan',
      ready: 'Kész',
      adapt: 'Alakít',
      conflict: 'Ütközés',
      forgiving: 'Könnyű',
      moderate: 'Közepes',
      finicky: 'Kényes',
      natural: 'Ablak',
      lightCount: (n) => (n === 0 ? 'Ablak' : `${n} fény`),
      provenanceTitle: 'Dokumentált forrás',
      provenanceSource: 'Forrás',
      provenanceOriginalRig: 'Eredeti felállás',
      provenanceHomeAdapt: 'Saját szett fordítás',
      studioTag: 'Stúdió',
    },
    studio: {
      backToAtlas: 'Vissza az Atlaszhoz',
      prevSetup: 'Előző beállítás',
      nextSetup: 'Következő beállítás',
      presetAria: 'Fénybeállítás választása',
      pickerTitle: 'Fénybeállítások',
      pickerSearch: 'Keresés…',
      customScene: 'Egyéni beállítás',
      modSuffix: 'módosított',
      save: 'Mentés',
      room: 'Szoba',
      camera: 'Kamera',
      pip: 'PiP',
      viewMenu: 'Nézet',
      glasses: 'Szemüveg',
      guides: 'Segédvonalak',
      language: 'Nyelv',
      resetOrbit: 'Alapnézet',
      moreControls: 'Tovább · Vaku, rögzítés, szűrő',
      lessControls: 'Extra beállítások elrejtése',
      tabKeyA: 'Fő A',
      tabLightB: 'Fény B',
      tabReflector: 'Derítő',
      tabWindow: 'Ablak',
      tabRoom: 'Szoba',
      tabCam: 'Kamera',
      lightTitle: (id, unitShort) => `${id === 'a' ? 'Főfény A' : 'Fény B'} · ${unitShort}`,
      on: 'BE',
      off: 'KI',
      unit: 'Vaku',
      role: 'Szerep',
      mount: 'Rögzítés',
      bounceTarget: 'Visszaverés',
      modifier: 'Fényformáló',
      gel: 'Színszűrő',
      azimuth: 'Szög (B ↔ J)',
      elevation: 'Magasság',
      distance: 'Távolság',
      bounceShift: 'Visszaverési pont (hátul ↔ elöl)',
      zoomHead: 'Vaku zoom',
      feather: 'Elforgatás',
      relPower: 'Erő arány',
      bounceNotes: 'Visszaverés fizika',
      lightOffHint: 'Kapcsold BE, hogy hozzáadd a jelenethez és a teljesítmény-számításhoz.',
      roleKey: 'Főfény',
      roleFill: 'Derítés',
      roleRim: 'Élfény / haj',
      roleBg: 'Háttér',
      roleAccent: 'Kiemelő',
      mountStand: 'Állvány',
      mountShelf: 'Polc / asztal',
      mountCamera: 'Vázon',
      mountFloor: 'Padló',
      windowTitle: 'Ablakfény',
      windowWall: 'Fal',
      windowSky: 'Égbolt',
      windowWidth: 'Szélesség',
      windowHeight: 'Magasság',
      windowBalance: 'Arány',
      windowOffHint: 'Kapcsold be természetes ablakfényhez vagy vakuval keverve.',
      wallLeft: 'Bal fal',
      wallRight: 'Jobb fal',
      wallFront: 'Kamera mögött',
      wallBack: 'Modell mögött',
      skyOvercast: 'Borult (lágy)',
      skyShade: 'Árnyék (hűvös)',
      skySun: 'Direkt nap',
      roomTitle: 'Szoba',
      seated: 'Ülve',
      standing: 'Állva',
      roomWidth: 'Szélesség',
      roomHeight: 'Belmagasság',
      subjToWall: 'Hátsó faltól',
      wallColor: 'Falszín',
      ceilColor: 'Plafon színe',
      wallSurface: 'Falfelület',
      ceilSurface: 'Plafon',
      camTitle: 'Kamera',
      lenses: 'Gyújtótávolság',
      aperture: 'Rekesz',
      iso: 'ISO',
      reflTitle: 'Derítőlap',
      reflPlacement: 'Pozíció',
      reflDist: 'Távolság',
      reflDiam: 'Átmérő',
      reflOffHint: 'Opcionális derítő vagy fekete fényelnyelő lap.',
      reflTypes: {
        white: 'Fehér',
        silver: 'Ezüst',
        gold: 'Arany',
        'black-negative': 'Fekete',
      },
      reflPlacements: {
        'opposite-key': 'Főfénnyel szemben',
        'clamshell-below': 'Áll alatt',
        'camera-left': 'Kamera bal',
        'camera-right': 'Kamera jobb',
      },
      metricRatio: 'Fényarány',
      metricSoftness: 'Lágyság',
      metricFalloff: 'Háttér esés',
      metricSpill: 'Falfény',
      metricBounce: 'Visszaverés',
      metricGlare: 'Csillanás',
      metricPower: (id) => (id === 'a' ? 'Fény A' : 'Fény B'),
      glareClear: 'TISZTA',
      glareTight: (deg) => `SZŰK ${deg}°`,
      glareHit: 'CSILLAN',
      cleanGeometry: 'Tiszta geometria — nincs figyelmeztetés.',
      saveModalTitle: 'Beállítás mentése',
      saveModalDesc: 'Helyben tárolva ezen az eszközön minden fénnyel és szobaadattal.',
      presetNamePlaceholder: 'Név',
      presetNotePlaceholder: 'Rövid jegyzet (opcionális)',
      cancel: 'Mégse',
      savePreset: 'Mentés',
      moreWarnings: (n) => `+${n} másik`,
      tabControls: 'Fények',
      tabPresets: 'Beállítások',
      subjectFilterLabel: 'Alany',
      subjectFilterAll: 'Minden arcvonás',
      tierRecommended: 'Ajánlott',
      tierAdaptable: 'Igazítással',
      tierAvoid: 'Kerülendő',
      poseTitle: 'Fejpóz',
      poseFront: 'Szemből',
      poseThreeQuarterL: '3/4 B',
      poseThreeQuarterR: '3/4 J',
      poseChinDown: 'Áll le',
      poseProfile: 'Profil',
      poseProfileL: 'Profil B',
      poseProfileR: 'Profil J',
      poseYaw: 'Elfordítás',
      posePitch: 'Bólintás',
      poseRoll: 'Fejdöntés',
      idealMode: 'Ideális',
      mistakeMode: 'Tipikus hiba',
      mistakePrefix: 'Tipikus hiba',
      mistakeBack: 'Vissza az ideálisra',
      rigOriginal: 'Eredeti rig',
      rigMyKit: 'Saját szett',
      soloTitle: 'Solo — csak ez a fény',
      soloActive: (name) => `SOLO: ${name}`,
      soloClear: 'Mind mutatása',
      diagramBtn: 'Alaprajz',
      diagramMenuBtn: 'Alaprajz (2D)',
      diagramTitle: '2D világítási alaprajz és fotózási kártya',
      diagramThemeDark: 'Sötét kártya',
      diagramThemeLight: 'Nyomtatható',
      diagramSavePng: 'PNG mentése',
      diagramSaveSvg: 'SVG letöltése',
      diagramClose: 'Bezárás',
      modeReference: 'Referencia',
      modeSession: 'Saját',
      untitledStudy: 'Névtelen próba',
      studyTitlePlaceholder: 'Próba neve…',
      lightsOut: 'Sötét szoba',
      lightsOutHint: 'Sötét a szoba — kapcsold be a Főfény A-t, az Ablakot vagy egy forrást.',
      addTake: '+ Próba',
      deleteTake: 'Próba törlése',
      floorplanDragTitle: '2D alaprajz',
      takeSavedToast: (n) => `${String(n).padStart(2, '0')}. próba rögzítve`,
    },
    subjects: {
      title: 'Arcok',
      subtitle: 'Optikai diagnosztika valós arcokra, bőrtípusokra és szemüvegre.',
      groupGeometry: 'Arcforma',
      groupSkin: 'Bőr és jelenlét',
      checklistTitle: 'Mielőtt a fényt hibáznád',
      checklistIntro: 'Nézd meg előbb ezt a négy nem-világítási tényezőt:',
      opticalCause: 'Optikai ok',
      doThis: 'Ezt tedd',
      avoid: 'Kerüld',
      ruleOfThumb: 'Alapszabály',
      openInStudio: 'Próba 3D Stúdióban',
      rankAllInStudio: 'Összes beállítás rangsorolása a Stúdióban',
      glareBadge: 'Csillanás',
      close: 'Bezárás',
    },
    kit: {
      title: 'Profil',
      subtitle: 'Felszerelés, rögzítések, szobák és mentett beállítások.',
      resetKit: 'Alapérték',
      langTitle: 'Nyelv',
      langDesc: 'Teljes felület, elemzések és szótár váltása magyar és angol között.',
      gearTitle: 'Felszerelés és állványozás',
      primaryStrobe: 'Fő fényforrás',
      secondaryStrobe: 'Második fényforrás',
      none: 'Nincs',
      stands: 'Állványok',
      standOption: (n) => `${n}`,
      maxHeight: 'Max magasság',
      baseAperture: 'Alap rekesz',
      diffuserMountTitle: '60 cm diffúzor rögzítése',
      diffuserMountHandheld: 'Csak kézben / ablakban',
      diffuserMountStand: 'Állvány / tartókar',
      diffuserMountHint: 'Hagyd kézben/ablakban opción, ha nincs diffúzortartó karod — elrejti az állványos diffúzor-beállításokat.',
      accessoriesTitle: 'Kiegészítők',
      akR1Label: 'AK-R1 mágneses szett',
      gelsLabel: 'Színszűrők',
      triggerLabel: 'X5 rádiós kioldó',
      reflectorLabel: 'Derítőlap / hungarocell',
      reflectorHint: 'Hagyd KI, ha nincs derítőlapod — elrejtjük az Atlaszból és a Stúdióból.',
      modifiersTitle: (n) => `Meglévő fényformálók (${n})`,
      roomsTitle: 'Szobáim',
      editActiveRoom: 'Aktív szoba szerkesztése',
      deleteRoom: 'Szoba törlése',
      deletePreset: 'Beállítás törlése',
      defaultRoomName: (n) => `${n}. szoba`,
      width: 'Szélesség (m)',
      length: 'Hossz (m)',
      ceiling: 'Belmag. (m)',
      wallColor: 'Falszín',
      ceilColor: 'Plafon',
      wallSurface: 'Falfelület',
      ceilSurface: 'Plafon',
      newRoomPlaceholder: 'Új szoba neve…',
      add: 'Hozzáad',
      presetsTitle: (n) => `Mentett beállítások (${n})`,
      presetsDesc: 'Saját módosított jelenetek helyi tárolóban.',
      importJson: 'Import',
      exportJson: 'Export',
      noPresets: 'Még nincs mentett beállítás.',
      openStudio: 'Stúdió',
      strobeGroups: {
        speedlight: 'Rendszervakuk',
        portable: 'Hordozható akkus vakuk',
        monolight: 'Stúdió vakuk (hálózati)',
        led: 'Folyamatos COB LED lámpák',
        custom: 'Egyedi alapérték',
      },
      brandLabel: 'Márka',
      modelLabel: 'Modell',
      customName: 'Név',
      customNamePlaceholder: 'pl. Yongnuo YN560 IV',
      customWs: 'Teljesítmény (Ws)',
      customGn: 'Kulcsszám (50 mm, ISO 100)',
      customIsLed: 'COB LED',
      brandNames: {
        godox: 'Godox',
        profoto: 'Profoto',
        'canon-nikon-sony': 'Canon / Nikon / Sony',
        elinchrom: 'Elinchrom',
        broncolor: 'Broncolor',
        'westcott-neewer': 'Westcott / Neewer',
        'cob-led': 'Folyamatos COB LED',
        'classic-studio': 'Klasszikus & filmes stúdió',
        custom: 'Egyedi (kézi)',
      },
    },
    toasts: {
      kitReset: 'Profil visszaállítva az alap Godox szettre',
      addedRoom: (name) => `„${name}” szoba hozzáadva`,
      savedPreset: (name) => `„${name}” elmentve`,
      deletedPreset: 'Beállítás törölve',
      importedPresets: (n) => `${n} beállítás importálva`,
      compareLimit: 'Egyszerre legfeljebb 3 beállítást hasonlíthatsz össze',
      exportedJson: 'JSON exportálva',
      invalidJson: 'Érvénytelen JSON',
      parseError: 'Nem sikerült beolvasni a JSON-t',
    },
    categories: {
      window: 'Ablakfény',
      bounce: 'Visszavert',
      'single-strobe': 'Egy fény',
      'two-source': 'Két fény',
    },
    categoryHeadings: {
      window: 'Természetes ablakfény',
      bounce: 'Visszavert szobafény',
      'single-strobe': 'Egy közvetlen fény',
      'two-source': 'Kétfényes és kevert',
    },
    bounceLabels: {
      none: 'Közvetlen',
      ceiling: 'Plafon',
      'left-wall': 'Bal fal',
      'right-wall': 'Jobb fal',
      'rear-wall': 'Hátsó fal',
    },
    clutterLabels: {
      'clean-matte': 'Tiszta matt',
      'art-cluttered': 'Képek / polcok',
      'dark-absorbing': 'Sötét / szövet',
      glossy: 'Fényes / üveg',
    },
    modifierLabels: {
      bare: 'Csupasz vaku',
      'ak-r11-dome': 'AK-R11 búra',
      'ak-r12-bounce-card': 'AK-R12 derítőkártya',
      'ak-r13-diffuser-plate': 'AK-R13 szórólemez',
      'ak-r14-barn-doors': 'AK-R14 terelőlap',
      'ak-r15-grid-30': 'AK-R15 méhsejtrács',
      'ak-r1-snoot': 'AK-R1 szűkítő',
      'round-diffuser-60': '60 cm kör diffúzor',
      'round-diffuser-80': '80 cm kör diffúzor',
      'umbrella-shoot-105': '105 cm ernyő',
      'umbrella-bounce-105': '105 cm fényverő',
      'octabox-90': '90 cm octabox',
      'softbox-grid-80': '80 cm rácsos box',
      'beauty-dish-42': '42 cm Beauty Dish',
      'beauty-dish-56-sock': '56 cm Beauty Dish + zokni',
      'umbrella-giant-210': '210 cm óriás esernyő',
      'octabox-150': '150 cm mély octabox',
      'stripbox-30x120': '30×120 cm stripbox / Kino',
      'scrim-silk-180': '180 cm selyemkeret (scrim)',
      'fresnel-spot': 'Stúdió Fresnel spot',
      'magnum-reflector': 'Magnum kemény reflektor',
    },
    gelLabels: {
      none: 'Tiszta (5600 K)',
      'cto-quarter': '1/4 CTO',
      'cto-half': '1/2 CTO',
      'cto-full': 'Teljes CTO',
      'ctb-half': '1/2 CTB',
      'ctb-full': 'Teljes CTB',
      'green-fluor': '+Zöld',
      amber: 'Borostyán',
      teal: 'Kékeszöld',
      magenta: 'Magenta',
      red: 'Piros',
    },
    softnessLabels: {
      hard: 'Kemény',
      crisp: 'Éles',
      'medium-soft': 'Közepes',
      soft: 'Lágy',
      wrap: 'Ölelő',
    },
    contrastLabels: {
      flat: 'lapos',
      moderate: 'kiegyensúlyozott',
      sculpted: 'szoborszerű',
      dramatic: 'drámai',
      chiaroscuro: 'noir',
    },
    riskLabels: {
      negligible: 'kicsi',
      mild: 'enyhe',
      strong: 'erős',
    },
  },
};
