import type { LightingSetup, SceneConfig } from '../types/lighting';
import { ROOM_BY_ID } from './rooms';
import { SETUP_BY_ID } from './setups';

export type RigMode = 'studio' | 'kit';

export interface MasterStudyLocaleText {
  work: string;
  source: string;
  originalRig: string;
  homeAdaptation: string;
}

export interface MasterStudyMeta {
  creator: string;
  era: string;
  defaultRigMode: RigMode;
  en: MasterStudyLocaleText;
  hu: MasterStudyLocaleText;
  /** Authentic documented studio rig override when the base setup is home-adapted. */
  studioScene?: SceneConfig;
  /** Honest home-kit translation override when the base setup is a studio rig. */
  kitScene?: SceneConfig;
}

export interface MistakeVariant {
  en: { label: string; explanation: string };
  hu: { label: string; explanation: string };
  apply: (scene: SceneConfig) => SceneConfig;
}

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

function patchLightA(s: SceneConfig, patch: Partial<SceneConfig['lights'][0]>): SceneConfig {
  const next = cloneScene(s);
  next.lights[0] = { ...next.lights[0], ...patch };
  return next;
}

function patchLightB(s: SceneConfig, patch: Partial<SceneConfig['lights'][0]>): SceneConfig {
  const next = cloneScene(s);
  if (next.lights[1]) next.lights[1] = { ...next.lights[1], ...patch };
  return next;
}

const STUDIO = ROOM_BY_ID['neutral-studio'];

/**
 * 15 documented creator references mapped cleanly inside the 4 objective optical categories.
 * Every entry declares explicit historical/book provenance and separates the authentic
 * documented rig from the honest Godox V1 Mid / iT32 home-kit translation.
 */
export const MASTER_STUDIES: Record<string, MasterStudyMeta> = {
  'window-45-feathered': {
    creator: 'Johannes Vermeer',
    era: '1660s',
    defaultRigMode: 'kit',
    en: {
      work: 'Delft North-Window Paintings',
      source: 'Art-historical optical reconstructions of 45° feathered side window light.',
      originalRig: 'Tall north-facing leaded window + dark interior room.',
      homeAdaptation: 'Seat subject ~1.1 m beside a bright overcast window facing 45° across the pane.',
    },
    hu: {
      work: 'Delfti északi ablakfény',
      source: 'Művészettörténeti optikai rekonstrukciók (45°-os, elforgatott oldalablak).',
      originalRig: 'Magas, északi tájolású műteremablak sötét belső térben.',
      homeAdaptation: 'Ültesd a modellt ~1,1 m-re egy borult ablak mellé, 45°-ban az üveghez képest.',
    },
  },
  'window-avedon-american-west': {
    creator: 'Richard Avedon',
    era: '1979–1984',
    defaultRigMode: 'kit',
    en: {
      work: 'In the American West',
      source: 'Laura Wilson, Avedon at Work: In the American West (2003).',
      originalRig: 'Zero strobes — 8×10 Deardorff in deep shaded wall alley + taped 9ft white seamless sheet.',
      homeAdaptation: 'Plain white paper/sheet on an exterior shaded wall facing open sky; 70 mm f/4.',
    },
    hu: {
      work: 'In the American West',
      source: 'Laura Wilson: Avedon at Work: In the American West (2003).',
      originalRig: 'Nulla vaku — 8×10 Deardorff mély épületárnyékban, kifeszített fehér papír előtt.',
      homeAdaptation: 'Sima fehér háttér árnyékos külső falon, nyílt égbolt felé nézve; 70 mm f/4.',
    },
  },
  'window-penn-corner': {
    creator: 'Irving Penn',
    era: '1948',
    defaultRigMode: 'kit',
    en: {
      work: 'Corner Portraits (Vogue)',
      source: 'Irving Penn studio documentation (two hinged matte grey flats, high north light).',
      originalRig: 'Narrow architectural grey corner wedge + elevated overcast north window.',
      homeAdaptation: 'Tuck subject into a neutral matte hallway corner beside a high window at 50 mm.',
    },
    hu: {
      work: 'Sarokportrék (Vogue)',
      source: 'Irving Penn műtermi dokumentációja (két összetolt szürke fal + magas északi fény).',
      originalRig: 'Szűk, matt szürke fali sarokék + magasan lévő borult északi ablak.',
      homeAdaptation: 'Ültesd a modellt matt, semleges előszobasarokba magas ablak mellé, 50 mm-rel.',
    },
  },
  'bounce-behind-shoulder': {
    creator: 'Irving Penn',
    era: '1950s–1970s',
    defaultRigMode: 'kit',
    en: {
      work: 'Daylight Wrap / Corner Fill',
      source: 'Penn daylight studio lighting notes adapted to bounced speedlight geometry.',
      originalRig: 'Broad 45° overcast north sky wrapping around the camera corner.',
      homeAdaptation: 'V1 Mid on-camera rotated into the rear-left wall/ceiling corner (−1.15 m shift).',
    },
    hu: {
      work: '45°-os sarokfény / ölelő ablak',
      source: 'Penn műtermi jegyzetei alapján visszavert vakuval modellezve.',
      originalRig: 'Széles, 45°-os borult északi fény, amely körbeöleli a kamera sarkát.',
      homeAdaptation: 'V1 Mid vázon, a kamera mögötti bal oldali fal-plafon sarokba fordítva (−1,15 m).',
    },
  },
  'bounce-avedon-wall': {
    creator: 'Richard Avedon',
    era: '1960s–1990s',
    defaultRigMode: 'kit',
    en: {
      work: 'White-Wall Minimalist Portrait',
      source: 'Gideon Lewin & Avedon Studio archive accounts of giant flat frontal bounce/scrim.',
      originalRig: 'Large translucent 180 cm silk scrim on axis over white seamless backdrop.',
      homeAdaptation: 'V1 Mid bounced squarely off a clean white wall behind the camera.',
    },
    hu: {
      work: 'Fehér falas minimalista portré',
      source: 'Gideon Lewin és az Avedon archívum feljegyzései (hatalmas frontális diffúzió).',
      originalRig: '180 cm-es selyemkeret (scrim) tengelyirányban, fehér stúdióháttér előtt.',
      homeAdaptation: 'V1 Mid egyenesen a kamera mögötti tiszta fehér falra fordítva.',
    },
    studioScene: (() => {
      const base = SETUP_BY_ID['bounce-avedon-wall']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          room: { ...STUDIO, wallColor: '#F0F0EE', wallAlbedo: 0.86, subjectToBackWallM: 1.5 },
          camera: { focalLengthMm: 70, aperture: 8, iso: 100, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'profoto-pro11',
          mount: 'stand',
          modifier: 'scrim-silk-180',
          bounceTarget: 'none',
          bounceAimOffsetM: 0,
          azimuthDeg: -4,
          elevationDeg: 10,
          distanceM: 1.35,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'editorial-direct-raw': {
    creator: 'Juergen Teller',
    era: '1990s–Present',
    defaultRigMode: 'kit',
    en: {
      work: 'Direct Snapshot Flash',
      source: 'Widely documented Contax G2 / on-camera bare flash aesthetic.',
      originalRig: 'Compact camera-mounted bare flash close to the optical axis.',
      homeAdaptation: 'Bare V1 Mid directly on-camera, keeping subject close to the wall for the graphic drop shadow.',
    },
    hu: {
      work: 'Direkt vázvaku esztétika',
      source: 'Széles körben dokumentált Contax G2 / csupasz vázon lévő vaku stílus.',
      originalRig: 'Kompakt, optikai tengelyhez közeli csupasz vaku közvetlenül a gépen.',
      homeAdaptation: 'Csupasz V1 Mid a vázon, közel a falhoz, hogy a kemény árnyék megmaradjon.',
    },
  },
  'editorial-platon-sculpt': {
    creator: 'Platon',
    era: '2000s–Present',
    defaultRigMode: 'kit',
    en: {
      work: 'Close Pan / Beauty Dish Portraits',
      source: 'Netflix Abstract: The Art of Design — Platon episode & studio diagrams.',
      originalRig: 'Small 42 cm beauty dish / pan reflector close above axis (~0.75 m) + wide-normal lens.',
      homeAdaptation: 'V1 Mid + AK-R11 dome close above lens (0.65 m) for crisp sculptural micro-contrast.',
    },
    hu: {
      work: 'Közeli kis Beauty Dish portrék',
      source: 'Netflix Abstract: The Art of Design — Platon epizód és műtermi diagramok.',
      originalRig: 'Kisméretű, 42 cm-es beauty dish közel a tengely felett (~0,75 m) + normál/széles objektív.',
      homeAdaptation: 'V1 Mid + AK-R11 búra közel a lencse felett (0,65 m) a feszes mikrokontrasztért.',
    },
    studioScene: (() => {
      const base = SETUP_BY_ID['editorial-platon-sculpt']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          room: { ...STUDIO, wallColor: '#D6D6D4', wallAlbedo: 0.72, subjectToBackWallM: 1.4 },
          camera: { focalLengthMm: 35, aperture: 8, iso: 100, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'profoto-d2-500',
          mount: 'stand',
          modifier: 'beauty-dish-42',
          azimuthDeg: -4,
          elevationDeg: 24,
          distanceM: 0.75,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'editorial-lindbergh-mono': {
    creator: 'Peter Lindbergh',
    era: '1980s–2019',
    defaultRigMode: 'kit',
    en: {
      work: 'Unretouched Monochrome Portraits',
      source: 'Documented studio workshops using directional HMI Fresnel & flagged side light.',
      originalRig: 'ARRI M18 1.8K HMI Fresnel with barn doors at ~55° side angle.',
      homeAdaptation: 'V1 Mid + AK-R14 4-way barn doors flagging wall spill at −56°.',
    },
    hu: {
      work: 'Retusálatlan monokróm portrék',
      source: 'Műtermi workshop-feljegyzések (irányított HMI Fresnel + terelt oldalfény).',
      originalRig: 'ARRI M18 1.8K HMI Fresnel terelőlapokkal ~55°-os oldalszögben.',
      homeAdaptation: 'V1 Mid + AK-R14 terelőlapokkal, −56°-os irányított oldalszögben.',
    },
    studioScene: (() => {
      const base = SETUP_BY_ID['editorial-lindbergh-mono']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          room: { ...STUDIO, wallColor: '#56585C', wallAlbedo: 0.28, subjectToBackWallM: 1.8 },
          camera: { focalLengthMm: 50, aperture: 4, iso: 400, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'arri-m18-hmi',
          mount: 'stand',
          modifier: 'fresnel-spot',
          azimuthDeg: -56,
          elevationDeg: 22,
          distanceM: 1.35,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'editorial-karsh-pool': {
    creator: 'Yousuf Karsh',
    era: '1940s–1970s',
    defaultRigMode: 'kit',
    en: {
      work: 'Chiaroscuro Key Pool',
      source: 'Karsh archival studio descriptions (tight tungsten Fresnel pools on dark ground).',
      originalRig: 'Mole-Richardson 1K Fresnel spot tightly carved against dark matte studio backdrop.',
      homeAdaptation: 'V1 Mid + AK-R15 30° honeycomb grid close in to drop the background dark.',
    },
    hu: {
      work: 'Chiaroscuro fénymedence',
      source: 'Karsh archív stúdióleírásai (szűk wolfram Fresnel foltok sötét háttéren).',
      originalRig: 'Mole-Richardson 1K Fresnel spot szorosan szűkítve sötét matt háttér előtt.',
      homeAdaptation: 'V1 Mid + AK-R15 30° méhsejtrács közelről, sötét háttéreséssel.',
    },
    studioScene: (() => {
      const base = SETUP_BY_ID['editorial-karsh-pool']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          room: { ...STUDIO, wallColor: '#3A3A3E', wallAlbedo: 0.16, subjectToBackWallM: 2.0 },
          camera: { focalLengthMm: 70, aperture: 2.8, iso: 800, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'mole-1k-fresnel',
          mount: 'stand',
          modifier: 'fresnel-spot',
          azimuthDeg: -48,
          elevationDeg: 32,
          distanceM: 1.35,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'editorial-feathered-edge': {
    creator: 'Paolo Roversi',
    era: '1980s–Present',
    defaultRigMode: 'kit',
    en: {
      work: 'Feathered Edge of Light (Paris Studio)',
      source: 'Roversi interviews & studio BTS (large softbox feathered far ahead of the sitter).',
      originalRig: 'Large 150 cm deep octabox angled strongly past the face (~38° feather).',
      homeAdaptation: 'V1 Mid + AK-R14 barn doors feathered past the front plane of the face.',
    },
    hu: {
      work: 'Elforgatott peremfény (Párizs)',
      source: 'Roversi interjúk és werkanyagok (az arc elé elforgatott óriás softbox).',
      originalRig: '150 cm-es mély octabox erősen a modell orra elé forgatva (~38° feather).',
      homeAdaptation: 'V1 Mid + AK-R14 terelőlapokkal erősen az arc elé elforgatva.',
    },
    studioScene: (() => {
      const base = SETUP_BY_ID['editorial-feathered-edge']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          room: { ...STUDIO, wallColor: '#4E4C48', wallAlbedo: 0.22, subjectToBackWallM: 1.8 },
          camera: { focalLengthMm: 70, aperture: 4, iso: 100, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'profoto-d2-500',
          mount: 'stand',
          modifier: 'octabox-150',
          azimuthDeg: -68,
          elevationDeg: 18,
          distanceM: 1.25,
          featherDeg: 38,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'studio-avedon-umbrella-neg': {
    creator: 'Richard Avedon',
    era: '1960s–1970s',
    defaultRigMode: 'studio',
    en: {
      work: 'New York Studio — Giant Umbrella',
      source: 'Gideon Lewin, Avedon: The Sixties (2004); Laura Wilson studio diagrams.',
      originalRig: 'Balcar 2400 Ws pack into 210 cm white umbrella + black V-flat negative fill.',
      homeAdaptation: 'V1 Mid bounced off rear wall for broad wrap + dark blanket/coat draped opposite as negative fill.',
    },
    hu: {
      work: 'New York-i stúdió — Óriás esernyő',
      source: 'Gideon Lewin: Avedon: The Sixties (2004); Laura Wilson műtermi jegyzetei.',
      originalRig: 'Balcar 2400 Ws generátor 210 cm-es fehér esernyővel + fekete V-flat elnyelővel.',
      homeAdaptation: 'V1 Mid a hátsó falról visszaverve + sötét kabát/takaró a szemközti oldalon negatív derítésnek.',
    },
    kitScene: (() => {
      const base = SETUP_BY_ID['studio-avedon-umbrella-neg']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          camera: { focalLengthMm: 70, aperture: 4, iso: 200, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'godox-v1-mid',
          mount: 'on-camera',
          modifier: 'bare',
          bounceTarget: 'rear-wall',
          bounceAimOffsetM: -0.2,
          zoomMm: 28,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'studio-avedon-hard-white': {
    creator: 'Richard Avedon',
    era: '1950s–1980s',
    defaultRigMode: 'studio',
    en: {
      work: 'Hard Graphic Fashion / Editorial',
      source: 'Avedon Foundation archival studio contact sheets & hard-reflector prints.',
      originalRig: 'Profoto Pro-11 2400 Ws pack + Magnum hard parabolic reflector close to white paper.',
      homeAdaptation: 'Bare V1 Mid zoomed to 85 mm on 1 stand at −34° close to a clean white wall.',
    },
    hu: {
      work: 'Kemény grafikus divat-/szerkesztői fény',
      source: 'Avedon Foundation archív kontaktok és kemény reflektoros stúdióképek.',
      originalRig: 'Profoto Pro-11 2400 Ws + Magnum kemény parabolareflektor közeli fehér háttér előtt.',
      homeAdaptation: 'Csupasz V1 Mid 85 mm-es zoommal, 1 állványon −34°-ban, tiszta fehér fal előtt.',
    },
    kitScene: (() => {
      const base = SETUP_BY_ID['studio-avedon-hard-white']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          camera: { focalLengthMm: 50, aperture: 4, iso: 100, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'godox-v1-mid',
          mount: 'stand',
          modifier: 'bare',
          zoomMm: 85,
          azimuthDeg: -34,
          elevationDeg: 24,
          distanceM: 1.55,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'studio-hurrell-fresnel': {
    creator: 'George Hurrell',
    era: '1930s',
    defaultRigMode: 'studio',
    en: {
      work: 'MGM Golden Age Glamour',
      source: 'Mark Vieira, Hurrell’s Hollywood Portraits (1997).',
      originalRig: 'Mole-Richardson 1K Baby Solarspot tungsten Fresnel (+42° high axis) on dark set.',
      homeAdaptation: 'V1 Mid + AK-R15 30° Grid mounted high above lens (+42°) to carve tight shadows.',
    },
    hu: {
      work: 'MGM aranykori hollywoodi portré',
      source: 'Mark Vieira: Hurrell’s Hollywood Portraits (1997).',
      originalRig: 'Mole-Richardson 1K Baby Solarspot wolfram Fresnel (+42° magasan) sötét díszletben.',
      homeAdaptation: 'V1 Mid + AK-R15 30° méhsejtrács magas állványon (+42°), szűk árnyékokkal.',
    },
    kitScene: (() => {
      const base = SETUP_BY_ID['studio-hurrell-fresnel']?.scene;
      if (!base) return undefined;
      return patchLightA(
        {
          ...base,
          camera: { focalLengthMm: 70, aperture: 4, iso: 100, shutterSpeedDenom: 160 },
        },
        {
          unitId: 'godox-v1-mid',
          mount: 'stand',
          modifier: 'ak-r15-grid-30',
          azimuthDeg: -6,
          elevationDeg: 42,
          distanceM: 1.25,
          powerOffsetEv: 0,
        },
      );
    })(),
  },
  'studio-schoeller-closeup': {
    creator: 'Martin Schoeller',
    era: '1998–Present',
    defaultRigMode: 'studio',
    en: {
      work: 'Close Up Series',
      source: 'Martin Schoeller BTS interviews & Close Up monograph lighting diagrams.',
      originalRig: 'Twin vertical Kino Flo 4-Bank 4ft fluorescent banks flanking camera at ±42°.',
      homeAdaptation: 'V1 Mid + iT32 bounced evenly off close left & right white walls (approx. wrap, no twin vertical catchlights).',
    },
    hu: {
      work: 'Close Up sorozat',
      source: 'Martin Schoeller werk-interjúk és a Close Up album világítási diagramjai.',
      originalRig: 'Két függőleges Kino Flo 4-Bank 4ft fénycsőbank szimmetrikusan ±42°-ban.',
      homeAdaptation: 'V1 Mid + iT32 bal és jobb fehér falról egyenletesen visszaverve (közelítő ölelés, nem függőleges csík).',
    },
    kitScene: (() => {
      const base = SETUP_BY_ID['studio-schoeller-closeup']?.scene;
      if (!base) return undefined;
      const s = cloneScene(base);
      s.lights[0] = {
        ...s.lights[0],
        unitId: 'godox-v1-mid',
        mount: 'stand',
        modifier: 'bare',
        bounceTarget: 'left-wall',
        azimuthDeg: -45,
        elevationDeg: 8,
        distanceM: 1.15,
        zoomMm: 28,
        powerOffsetEv: 0,
      };
      s.lights[1] = {
        ...s.lights[1],
        unitId: 'godox-it32',
        mount: 'shelf-table',
        modifier: 'bare',
        bounceTarget: 'right-wall',
        azimuthDeg: 45,
        elevationDeg: 8,
        distanceM: 1.15,
        zoomMm: 28,
        powerOffsetEv: 0,
      };
      s.camera = { focalLengthMm: 70, aperture: 4, iso: 200, shutterSpeedDenom: 160 };
      return s;
    })(),
  },
  'studio-heisler-warm-cool': {
    creator: 'Gregory Heisler',
    era: '1990s–Present',
    defaultRigMode: 'studio',
    en: {
      work: '50 Portraits: Stories and Techniques',
      source: 'Gregory Heisler, 50 Portraits (2013) — warm/cool mixed Kelvin breakdowns.',
      originalRig: 'Profoto D2 500 + 150 cm Octa (1/2 CTO) & B10X + 90 cm Octa (Full CTB at −1.8 EV).',
      homeAdaptation: 'V1 Mid bounced left wall (1/2 CTO) + iT32 bounced right wall (Full CTB at −1.8 EV).',
    },
    hu: {
      work: '50 Portraits: Stories and Techniques',
      source: 'Gregory Heisler: 50 Portraits (2013) — hideg/meleg kevert fényelemzések.',
      originalRig: 'Profoto D2 500 + 150 cm octabox (1/2 CTO) és B10X + 90 cm octabox (Teljes CTB, −1,8 EV).',
      homeAdaptation: 'V1 Mid bal falról visszaverve (1/2 CTO) + iT32 jobb falról visszaverve (Teljes CTB, −1,8 EV).',
    },
    kitScene: (() => {
      const base = SETUP_BY_ID['studio-heisler-warm-cool']?.scene;
      if (!base) return undefined;
      const s = cloneScene(base);
      s.lights[0] = {
        ...s.lights[0],
        unitId: 'godox-v1-mid',
        mount: 'stand',
        modifier: 'bare',
        bounceTarget: 'left-wall',
        gel: 'cto-half',
        azimuthDeg: -42,
        elevationDeg: 18,
        distanceM: 1.2,
        zoomMm: 35,
        powerOffsetEv: 0,
      };
      s.lights[1] = {
        ...s.lights[1],
        unitId: 'godox-it32',
        mount: 'shelf-table',
        modifier: 'bare',
        bounceTarget: 'right-wall',
        gel: 'ctb-full',
        azimuthDeg: 55,
        elevationDeg: 8,
        distanceM: 1.2,
        zoomMm: 28,
        powerOffsetEv: -1.8,
      };
      s.camera = { focalLengthMm: 70, aperture: 4, iso: 200, shutterSpeedDenom: 160 };
      return s;
    })(),
  },
  'studio-karsh-two-light': {
    creator: 'Yousuf Karsh',
    era: '1940s–1970s',
    defaultRigMode: 'studio',
    en: {
      work: 'Formal 2-Light Studio Portrait',
      source: 'Karsh studio archive & National Gallery of Canada technical notes.',
      originalRig: 'Mole-Richardson 1K Fresnel key + restrained ARRI 650W snooted rim accent (−1.3 EV).',
      homeAdaptation: 'V1 Mid + AK-R15 30° Grid key + iT32 + AK-R1 Snoot behind shoulder (−1.3 EV).',
    },
    hu: {
      work: 'Klasszikus 2-fényes stúdióportré',
      source: 'Karsh műtermi archívuma és technikai feljegyzései.',
      originalRig: 'Mole-Richardson 1K Fresnel kulcs + visszafogott ARRI 650W szűkített hátsó élfény (−1,3 EV).',
      homeAdaptation: 'V1 Mid + AK-R15 méhsejtrács főfény + iT32 + AK-R1 szűkítő a váll mögött (−1,3 EV).',
    },
    kitScene: (() => {
      const base = SETUP_BY_ID['studio-karsh-two-light']?.scene;
      if (!base) return undefined;
      const s = cloneScene(base);
      s.lights[0] = {
        ...s.lights[0],
        unitId: 'godox-v1-mid',
        mount: 'stand',
        modifier: 'ak-r15-grid-30',
        azimuthDeg: -46,
        elevationDeg: 30,
        distanceM: 1.15,
        powerOffsetEv: 0,
      };
      s.lights[1] = {
        ...s.lights[1],
        unitId: 'godox-it32',
        mount: 'shelf-table',
        modifier: 'ak-r1-snoot',
        azimuthDeg: 138,
        elevationDeg: 40,
        distanceM: 1.35,
        powerOffsetEv: -1.3,
      };
      s.camera = { focalLengthMm: 70, aperture: 4, iso: 100, shutterSpeedDenom: 160 };
      return s;
    })(),
  },
};

const MISTAKE_MAP: Record<string, MistakeVariant> = {
  'window-front': {
    en: { label: 'Harsh direct sun', explanation: 'Direct unfiltered sun hits straight on, causing harsh specular skin & squint.' },
    hu: { label: 'Direkt tűző nap', explanation: 'A szűretlen napfény éles csillanásokat és hunyorgást okoz az arcon.' },
    apply: (s) => ({ ...cloneScene(s), window: { ...s.window, skyMode: 'direct-sun', widthM: 0.9 } }),
  },
  'window-45-feathered': {
    en: { label: 'Too far from window', explanation: 'Pulling subject deep into the room shrinks apparent window angle & flattens falloff.' },
    hu: { label: 'Túl messze az ablaktól', explanation: 'Mélyen a szobában lecsökken az ablak látszólagos szöge, eltűnik a lágy átmenet.' },
    apply: (s) => ({ ...cloneScene(s), window: { ...s.window, distanceM: 2.3, skyMode: 'direct-sun', widthM: 0.8 } }),
  },
  'window-rembrandt-side': {
    en: { label: 'White wall washout', explanation: 'Bright white walls close behind & opposite erase the chiaroscuro shadow contrast.' },
    hu: { label: 'Fehér fal kimosása', explanation: 'A világos szűk szoba visszaveri a fényt és kimos minden mélységet.' },
    apply: (s) => ({ ...cloneScene(s), room: { ...s.room, widthM: 2.4, wallColor: '#F2F2F0', wallAlbedo: 0.88 } }),
  },
  'window-diffused-sun': {
    en: { label: 'Removed diffuser', explanation: 'Without the propped 60 cm diffuser, direct sun carves harsh hard-edged shadows.' },
    hu: { label: 'Diffúzor nélkül', explanation: 'A 60 cm-es diffúzor nélkül a közvetlen nap éles, kemény árnyékokat vág.' },
    apply: (s) => ({ ...cloneScene(s), window: { ...s.window, skyMode: 'direct-sun', widthM: 0.7 } }),
  },
  'window-backlit-fill': {
    en: { label: 'Overpowered fill flash', explanation: 'Cranking the fill flash +1.8 EV erases the airy backlit window rim mood.' },
    hu: { label: 'Túl erős derítővaku', explanation: 'A +1,8 EV-vel túlhúzott vaku elnyomja az ellenablak természetes hangulatát.' },
    apply: (s) => patchLightA(s, { powerOffsetEv: 1.8, bounceTarget: 'none', mount: 'on-camera' }),
  },
  'window-reflector': {
    en: { label: 'Reflector pulled away', explanation: 'Moving the white fill board far back kills shadow-side eye relief.' },
    hu: { label: 'Messze húzott derítőlap', explanation: 'A távoli derítőlap már alig emeli meg az árnyékos orca tónusát.' },
    apply: (s) => ({ ...cloneScene(s), reflector: { ...s.reflector, distanceM: 1.75 } }),
  },
  'window-avedon-american-west': {
    en: { label: 'Direct midday sun', explanation: 'Stepping out of open shade into direct sun breaks the calm frontal wrap.' },
    hu: { label: 'Közvetlen déli nap', explanation: 'A nyílt árnyékból a napra lépve eltűnik az egyenletes, tiszta burkolat.' },
    apply: (s) => ({ ...cloneScene(s), window: { ...s.window, skyMode: 'direct-sun', widthM: 1.0 } }),
  },
  'window-penn-corner': {
    en: { label: 'Wide bright open room', explanation: 'Opening the walls and brightening the backdrop destroys Penn’s tight vignette.' },
    hu: { label: 'Tág, világos falak', explanation: 'A széles világos szobában eltűnik a szűk sarokra jellemző tónusgradiens.' },
    apply: (s) => ({ ...cloneScene(s), room: { ...s.room, widthM: 5.0, subjectToBackWallM: 2.2, wallColor: '#F0F0EE', wallAlbedo: 0.86 } }),
  },
  'bounce-side-wall': {
    en: { label: 'Zoomed tight + far wall', explanation: 'Narrow 105 mm zoom shrinks the virtual wall patch into a hard, smaller spot.' },
    hu: { label: '105 mm zoom (kicsi folt)', explanation: 'A szűkített zoom lecsökkenti a fali visszaverési foltot, keményebb lesz a fény.' },
    apply: (s) => patchLightA(s, { zoomMm: 105, distanceM: 2.1, bounceAimOffsetM: -0.9 }),
  },
  'bounce-behind-shoulder': {
    en: { label: 'Straight dead-center bounce', explanation: 'Aiming 0 m center instead of −1.15 m corner flattens the subtle 45° wrap.' },
    hu: { label: 'Középre célzott visszaverés', explanation: 'A sarok helyett középre lőve lapos, kevésbé formáló lesz az arc.' },
    apply: (s) => patchLightA(s, { bounceAimOffsetM: 0.2, zoomMm: 105 }),
  },
  'bounce-avedon-wall': {
    en: { label: 'Steep ceiling bounce', explanation: 'Tipping straight up to a tall ceiling drops dark raccoon shadows beneath the eyes.' },
    hu: { label: 'Meredek plafon-visszaverés', explanation: 'Plafonra fordítva mély, fárasztó árnyékok esnek a szemgödörbe.' },
    apply: (s) => patchLightA(s, { bounceTarget: 'ceiling', bounceAimOffsetM: -0.8 }),
  },
  'bounce-ceiling-card': {
    en: { label: 'Too far forward on ceiling', explanation: 'Bouncing straight overhead without the kick card carves hollow eye sockets.' },
    hu: { label: 'Közvetlen fej feletti plafon', explanation: 'A kártya nélküli meredek plafonfény sötét karikákat vág a szem alá.' },
    apply: (s) => patchLightA(s, { modifier: 'bare', bounceAimOffsetM: -1.0 }),
  },
  'bounce-side-wall-lift': {
    en: { label: 'Fill louder than key', explanation: 'Cranking the rear-wall lift (+1.4 EV) washes out the directional side-wall shape.' },
    hu: { label: 'Túl hangos derítés', explanation: 'A +1,4 EV-s hátsófali derítés elmossa az oldalirányú formálást.' },
    apply: (s) => patchLightB(s, { powerOffsetEv: 1.4 }),
  },
  'editorial-direct-raw': {
    en: { label: 'Subject far off wall', explanation: 'Pulling back removes the crisp graphic wall shadow behind the sitter.' },
    hu: { label: 'Messze a háttérfaltól', explanation: 'Eltávolodva a faltól eltűnik a nyers szerkesztői peremárnyék.' },
    apply: (s) => ({ ...cloneScene(s), room: { ...s.room, subjectToBackWallM: 2.8 } }),
  },
  'editorial-platon-sculpt': {
    en: { label: 'Pulled far back (2.4 m)', explanation: 'Farther away the background goes bright and punchy micro-contrast disappears.' },
    hu: { label: 'Hátratolt fény (2,4 m)', explanation: 'Messzebbről kivilágosodik a háttér és ellaposodik a feszes kontraszt.' },
    apply: (s) => patchLightA(s, { distanceM: 2.4, elevationDeg: 8 }),
  },
  'editorial-lindbergh-mono': {
    en: { label: 'Wide AK-R11 dome spill', explanation: 'Replacing barn doors with an omni dome floods bright walls and ruins edge bite.' },
    hu: { label: 'Terelőlap helyett búra', explanation: 'A szóróbúra mindenhova szórja a fényt, elveszik a kontrasztos oldalszög.' },
    apply: (s) => patchLightA(s, { modifier: 'ak-r11-dome', distanceM: 1.9 }),
  },
  'editorial-karsh-pool': {
    en: { label: 'Grid removed + far wall bright', explanation: 'Removing the 30° grid spills light across the walls and erases the dark theatrical pool.' },
    hu: { label: 'Rács nélkül, világos fal', explanation: 'A méhsejtrács nélkül elárasztja a szobát a fény, eltűnik a drámai fénymedence.' },
    apply: (s) => patchLightA({ ...s, room: { ...s.room, wallColor: '#C4C2BC', wallAlbedo: 0.65 } }, { modifier: 'bare', distanceM: 1.9 }),
  },
  'editorial-warm-practical': {
    en: { label: 'No grid + full spill', explanation: 'Removing the grid washes orange cast over the entire room instead of sculpting skin.' },
    hu: { label: 'Rács nélkül (narancs fal)', explanation: 'Szűkítés nélkül az egész szobát elönti a meleg falfény.' },
    apply: (s) => patchLightA(s, { modifier: 'ak-r11-dome', distanceM: 1.85 }),
  },
  'editorial-feathered-edge': {
    en: { label: 'Unfeathered direct beam', explanation: 'Pointing straight at the face (0° feather) turns the velvet edge into a harsh beam.' },
    hu: { label: 'Elforgatás nélkül (0°)', explanation: 'Telibe világítva eltűnik a Roversi-féle selymes fényperem.' },
    apply: (s) => patchLightA(s, { featherDeg: 0, azimuthDeg: -22 }),
  },
  'editorial-diffuser-stand': {
    en: { label: 'Diffuser pulled to 2.4 m', explanation: 'A 60 cm disc at 2.4 m shrinks to 14° — just as hard as a bare studio head.' },
    hu: { label: '2,4 m-re tolt diffúzor', explanation: 'A 60 cm-es diffúzor távolról 14°-osra zsugorodik — kemény fény lesz.' },
    apply: (s) => patchLightA(s, { distanceM: 2.4 }),
  },
  'one-loop': {
    en: { label: 'Far key (2.3 m) + flat', explanation: 'Moving the key back shrinks angular size and lights up the cluttered room wall behind.' },
    hu: { label: 'Túl távoli vaku (2,3 m)', explanation: 'Kisebb szögátmérőt és világosabb, zsúfoltabb hátteret kapsz.' },
    apply: (s) => patchLightA(s, { distanceM: 2.3, elevationDeg: 10, azimuthDeg: -10 }),
  },
  'one-rembrandt': {
    en: { label: 'Too low & frontal', explanation: 'Dropping the light erases the classic triangle beneath the shadow-side eye.' },
    hu: { label: 'Túl alacsony és elülső', explanation: 'Eltűnik a klasszikus fényháromszög az árnyékos szem alól.' },
    apply: (s) => patchLightA(s, { elevationDeg: 8, azimuthDeg: -22 }),
  },
  'one-butterfly-paramount': {
    en: { label: 'Extreme +68° height', explanation: 'Pushing past +60° drops deep black shadows directly into the eye sockets.' },
    hu: { label: 'Túl magas (+68°)', explanation: '+60° felett sötét, fárasztó árnyékok esnek a szemgödörbe.' },
    apply: (s) => patchLightA(s, { elevationDeg: 68, distanceM: 0.85 }),
  },
  'one-split': {
    en: { label: 'Back-lit spill (+118°)', explanation: 'Drifting past 90° throws the far eye completely blind while skimming the ear.' },
    hu: { label: 'Túl hátulra csúszva (+118°)', explanation: '90° fölé fordulva teljesen eltűnik a túlsó szem és csak a fül kap fényt.' },
    apply: (s) => patchLightA(s, { azimuthDeg: -118, elevationDeg: 18 }),
  },
  'one-short-broad': {
    en: { label: 'Broad flat opposite side', explanation: 'Flipping the key to the broad camera-facing cheek widens the face instantly.' },
    hu: { label: 'Széles oldalról világítva', explanation: 'A fényt a kamera felőli arcélre téve optikailag szélesebb lesz az arc.' },
    apply: (s) => patchLightA(s, { azimuthDeg: 38, elevationDeg: 14 }),
  },
  'two-key-fill': {
    en: { label: 'Fill louder than key', explanation: 'Raising fill to +0.8 EV flips the ratio flat and creates distracting cross-shadows.' },
    hu: { label: 'Főfénynél erősebb derítés', explanation: '+0,8 EV-nél elvész az irányítottság és zavaró keresztárnyékok jönnek.' },
    apply: (s) => patchLightB(s, { powerOffsetEv: 0.8, azimuthDeg: 55 }),
  },
  'two-clamshell': {
    en: { label: 'Harsh upward lower flash', explanation: 'Over-driving lower fill (+1.2 EV) gives uncanny horror-style upward nose shadows.' },
    hu: { label: 'Túl erős alsó vaku', explanation: '+1,2 EV-s alsó derítés természetellenes, alulról világító árnyékot vet.' },
    apply: (s) => patchLightB(s, { powerOffsetEv: 1.2, elevationDeg: -38 }),
  },
  'two-key-bg-wash': {
    en: { label: 'Blown-out background', explanation: 'Cranking the background light +2.2 EV washes a cheesy bright white halo behind the head.' },
    hu: { label: 'Kiégetett háttérudvar', explanation: 'A +2,2 EV-s háttérvaku olcsó igazolványkép-glóriát rajzol a fej köré.' },
    apply: (s) => patchLightB(s, { powerOffsetEv: 2.2 }),
  },
  'two-window-shadow-lift': {
    en: { label: 'Flash overpowers window', explanation: 'Driving the iT32 up to +0.9 EV turns natural daylight into a harsh bounced flash photo.' },
    hu: { label: 'Vaku elnyomja az ablakot', explanation: '+0,9 EV-s vakuval eltűnik a természetes ablakfény iránya.' },
    apply: (s) => patchLightB(s, { powerOffsetEv: 0.9 }),
  },
  'studio-avedon-umbrella-neg': {
    en: { label: 'No negative fill + far back', explanation: 'Removing the black V-flat and pulling the umbrella to 2.6 m yields flat, washed-out skin.' },
    hu: { label: 'Negatív derítés nélkül', explanation: 'A fekete lap nélkül és 2,6 m-re húzva pufók, jellegtelen lesz a fény.' },
    apply: (s) => ({
      ...patchLightA(s, { distanceM: 2.6, elevationDeg: 8 }),
      reflector: { ...s.reflector, enabled: false },
    }),
  },
  'studio-avedon-hard-white': {
    en: { label: 'Large soft umbrella swap', explanation: 'Swapping the Magnum reflector for a 105 cm umbrella dissolves the crisp graphic backdrop shadow.' },
    hu: { label: 'Kemény helyett ernyő', explanation: 'Ernyőre cserélve eltűnik az éles, grafikus háttérárnyék.' },
    apply: (s) => patchLightA(s, { modifier: 'umbrella-shoot-105', azimuthDeg: -10 }),
  },
  'studio-hurrell-fresnel': {
    en: { label: 'Too low + washed backdrop', explanation: 'Lowering the Fresnel and brightening the wall kills classic Hollywood noir modeling.' },
    hu: { label: 'Alacsony lámpa, világos fal', explanation: 'Elvész a pillangóárnyék és a sötét bársony háttérelválás.' },
    apply: (s) => patchLightA({ ...s, room: { ...s.room, wallColor: '#C8C8C6', wallAlbedo: 0.68 } }, { elevationDeg: 10, modifier: 'octabox-90' }),
  },
  'studio-schoeller-closeup': {
    en: { label: 'Banks spread wide (±75°)', explanation: 'Spreading both banks to ±75° carves a dark center stripe down the nose and shrinks catchlights.' },
    hu: { label: 'Túl szélesre nyitva (±75°)', explanation: 'Sötét csík marad az orrgerincen és megtörik a telt szimmetria.' },
    apply: (s) => {
      const n = patchLightA(s, { azimuthDeg: -75, distanceM: 1.5 });
      return patchLightB(n, { azimuthDeg: 75, distanceM: 1.5, powerOffsetEv: -0.9 });
    },
  },
  'studio-heisler-warm-cool': {
    en: { label: 'Blue fill too strong (+0.2 EV)', explanation: 'Over-driving the Full CTB fill turns the shadow side unnaturally cyan instead of subtle slate blue.' },
    hu: { label: 'Túl erős kék derítés', explanation: '+0,2 EV-nél természetellenes cián színűre fordul az árnyékoldal.' },
    apply: (s) => patchLightB(s, { powerOffsetEv: 0.2 }),
  },
  'studio-karsh-two-light': {
    en: { label: 'Hot rim halo (+1.2 EV)', explanation: 'Cranking the rear Fresnel screams like a cheap music-video halo around the head.' },
    hu: { label: 'Túl erős hátsó élfény', explanation: '+1,2 EV-nél műanyag glória jelenik meg a fej körül.' },
    apply: (s) => patchLightB(s, { powerOffsetEv: 1.2, modifier: 'bare' }),
  },
};

export function getMistakeVariant(setup: LightingSetup): MistakeVariant {
  if (MISTAKE_MAP[setup.id]) return MISTAKE_MAP[setup.id];
  return {
    en: {
      label: 'Key pulled far back',
      explanation: 'Moving the light farther away shrinks its apparent angular size and increases wall spill.',
    },
    hu: {
      label: 'Túl távoli kulcsfény',
      explanation: 'A távolabbi fény kisebb szögátmérőjű (keményebb) és több fényt szór a falakra.',
    },
    apply: (s) => patchLightA(s, { distanceM: Math.min(2.6, s.lights[0].distanceM + 1.0) }),
  };
}
