export interface SubjectGuideHu {
  title: string;
  subtitle: string;
  opticalCause: string;
  recommendedAdjustments: string[];
  avoidActions: string[];
  quickTip: string;
}

export const NON_LIGHTING_CHECKLIST_HU: Record<string, { title: string; detail: string }> = {
  expression: {
    title: 'Arcjáték és feszültség',
    detail: 'Egy feszült állkapocs, erőltetett mosoly vagy fáradt testtartás bármilyen fényarány mellett elrontja a portrét. Előbb a hangulatot ellenőrizd, csak utána a vakut.',
  },
  'working-distance': {
    title: 'Tárgytávolság (40 mm vs 70 mm)',
    detail: '1,2 m alatti közelről az orr optikailag nagyobbnak hat (perspektivikus torzítás). Lépj hátra a 24–70 f/4-gyel 50–70 mm-re, mielőtt a lámpát mozgatnád.',
  },
  'background-clutter': {
    title: 'Háttértávolság és zsúfoltság',
    detail: 'A fej mögött felbukkanó polc vagy kép elvonja a figyelmet. Húzd el a modellt 1,5–2 m-re a faltól, és a fényesés sötétebbre ejti a hátteret.',
  },
  'camera-height': {
    title: 'Kameramagasság és állvonal',
    detail: 'Alulról fotózva az orrlyukak hangsúlyosabbak, és megjelenik a toka. Szemmagasságból vagy 5 cm-rel fölötte azonnal tisztább az állvonal.',
  },
};

export const SUBJECT_GUIDES_HU: Record<string, SubjectGuideHu> = {
  'young-smooth': {
    title: 'Fiatal / sima bőr',
    subtitle: 'Alacsony bőrstruktúra, lágy arccsontok',
    opticalCause: 'Kevés pórus és ránc miatt a súrlófény sem kelt zavaró mikro-árnyékokat. A természetes arckifejezés sokkal fontosabb a bonyolult szobrászkodásnál.',
    recommendedAdjustments: [
      'Nagy, megbocsátó lágy fény (ablak, oldalfal-visszaverés vagy 60 cm diffúzor 0,8–1,0 m-re).',
      'Mérsékelt 2:1–3:1 kontraszt megőrzi a friss, élénk tónusokat.',
      'A gyorsaság többet ér a tökéletességnél — a gyerekek hamar elfáradnak.',
    ],
    avoidActions: [
      'Lassú, többállványos építkezés, ami feszültté teszi a modellt.',
      'Túl sötét 8:1 chiaroscuro, ha nem kifejezetten művészi dráma a cél.',
    ],
    quickTip: 'Használj gyors, természetes fényt (ablak vagy oldalfal), hogy elkapd az őszinte pillanatot.',
  },
  'mature-textured': {
    title: 'Érett / textúrált bőr',
    subtitle: 'Mélyebb barázdák, markáns pórusok',
    opticalCause: 'A 70–110°-os súrlófény minden apró ránc mögött éles árnyékot vet. A kamera tengelyéhez közeli, nagy szögátmérőjű fény az árnyékokat a bőr mögé tolja.',
    recommendedAdjustments: [
      'Vidd közelebb a főfényt a lencse tengelyéhez (0–30°) és minél közelebb az archoz.',
      'Finom elülső vagy alsó derítés (iT32 kis erőn) lágyítja a ráncok mélységét.',
      'Forgasd el kissé a diffúzort az arc előtt (elforgatás / feathering).',
    ],
    avoidActions: [
      'Kis csupasz vaku vagy 90°-os felező fény (csak ha karakteres dráma a cél).',
      'Meredek plafonról visszavert fény, ami mélyíti a szem alatti redőket.',
    ],
    quickTip: 'Ha hízelgőt akarsz: vaku közel a lencséhez ÉS közel az archoz. Ha karaktereset: 80° oldalról.',
  },
  'tired-eyes': {
    title: 'Fáradt szem / szem alatti karikák',
    subtitle: 'Mélyedő könnybarázda és sötét alsó szemhéj',
    opticalCause: 'Minden 25° fölötti fenti fény árnyékot vet a szemgödör alsó részébe, felerősítve a fáradtságot.',
    recommendedAdjustments: [
      'Tartsd alacsonyabban a főfényt (0–15°), közel a lencse tengelyéhez.',
      'Clamshell összeállítás: V1 Mid felülről + iT32 asztalról/ölből −1,6 EV-n feltölti a karikákat.',
      'Tarts lágyabb kontrasztot (1,5:1–2,2:1) letisztult háttérrel.',
    ],
    avoidActions: [
      'Plafonról visszavert fény (>55°) — a legrosszabb szög szem alatti karikákra.',
      'Magas pillangó vagy Rembrandt fény alsó derítés nélkül.',
    ],
    quickTip: 'Jól érezted a gyakorlatban: a tengelyirányú + enyhe alsó fény optikailag eltünteti a karikákat.',
  },
  'prominent-nose': {
    title: 'Markáns / hosszabb orr',
    subtitle: 'Erősebben előreugró orrnyereg',
    opticalCause: 'Oldalsó szögben hosszan elnyúlik az orrárnyék, közelről használt nagylátószög (24–35 mm) pedig geometriailag tovább nagyítja.',
    recommendedAdjustments: [
      'Lépj hátra 50–70 mm-re a 24–70 f/4-gyel a természetes arányokért.',
      'Tedd a főfényt közelebb az orr irányához (0–30°).',
      'Kérd meg az alanyt, hogy fordítsa az orrát enyhén a főfény felé.',
    ],
    avoidActions: [
      '90°-os felező vagy meredek fenti fény, ami a szájig veti az orr árnyékát.',
      '1 méternél közelebbi fotózás nagylátószöggel.',
    ],
    quickTip: 'Orr enyhén a fény felé + lépj hátra 65–70 mm-re.',
  },
  'wide-round-face': {
    title: 'Széles / kerek arc',
    subtitle: 'Teltebb arcél, cél a finom karcsúsítás',
    opticalCause: 'A teljesen lapos szembefény mindkét fület és orcát egyszerre világítja meg, optikailag szélesítve az arcot.',
    recommendedAdjustments: [
      'Használj rövid világítást: a távolabbi orca kapjon fényt, a közelebbi legyen árnyékban.',
      'Emeld enyhén a főfényt (+25–40°), 3:1–4:1 aránnyal.',
      'Fehér szobában tedd fel az AK-R15 méhsejtrácsot a falfény csökkentésére.',
    ],
    avoidActions: [
      'Teljesen lapos szembefény világos, zsúfolt háttér előtt.',
      'Alacsony kameraszög.',
    ],
    quickTip: 'Rövid világítás + AK-R15 rács azonnal keskenyebb, plasztikusabb arcot ad.',
  },
  'narrow-angular': {
    title: 'Keskeny / szögletes arc',
    subtitle: 'Karcsú orca, hangsúlyos járomcsont',
    opticalCause: 'Erős oldalsó árnyékok és rövid világítás túlságosan beesetté tehetik az arcélt.',
    recommendedAdjustments: [
      'Használj széles világítást vagy lágy elülső / hurokfényt (15–35°).',
      'Tartsd a fényarányt lágyabban (2:1–2,5:1) falvisszaveréssel vagy iT32 derítéssel.',
      'Fotózz közel szemmagasságból.',
    ],
    avoidActions: [
      'Rácsos oldalsó Rembrandt vagy felező fény derítés nélkül.',
    ],
    quickTip: 'A kamerához közelebbi szélesebb orcát világítsd meg lágy átmenettel.',
  },
  'deep-set-eyes': {
    title: 'Mélyen ülő szem / erős szemöldökcsont',
    subtitle: 'A szemöldökcsont árnyékolja a szemüreget',
    opticalCause: 'Meredek szögben a szemöldökcsont előbb elzárja a fényt, mielőtt a szembe érne — nincs szemcsillogás.',
    recommendedAdjustments: [
      'Vidd lejjebb a főfényt szemmagasság közelébe (+5–20°).',
      'Ellenőrizd a szemcsillogást a Kamera nézetben.',
      'Plafonvisszaverésnél pattints fel AK-R12 derítőkártyát.',
    ],
    avoidActions: [
      'Meredek plafonvisszaverés vagy >45°-os magas vaku.',
    ],
    quickTip: 'Engedd lejjebb az állványt addig, amíg megjelenik a tiszta fényfolt a szemben.',
  },
  eyeglasses: {
    title: 'Szemüveg',
    subtitle: 'Tükröződő lencsék a kamera felé',
    opticalCause: 'Tiszta visszaverődési törvény (beesési = visszaverődési szög): a lencse tükörkúpjában lévő fény vakító foltot éget a szem elé.',
    recommendedAdjustments: [
      'Emeld +35–45°-os magasságra és vidd kijjebb (~45–60°) a főfényt.',
      'Kérd meg az alanyt, hogy döntse le kissé az állát, vagy emeld meg 3 mm-rel a szemüveg szárát a füle mögött.',
      'A 3D Stúdió szobanézetében ellenőrizd, hogy a fényiránya kívül essen a lencse visszaverési kúpján.',
    ],
    avoidActions: [
      'Alacsony, közvetlenül kamera mögötti nagy diffúzor vagy ablak.',
      'Szemmagasságú vázra szerelt közvetlen vaku.',
    ],
    quickTip: 'Emeld feljebb (+15–20°) és vidd oldalra (45°–60°) a főfényt, hogy a csillanás elhagyja a lencsét.',
  },
  'dark-skin': {
    title: 'Sötétebb bőrtónus',
    subtitle: 'Erősebb tükröződő (spekuláris) formálás',
    opticalCause: 'Kisebb diffúz visszaverés miatt a bőrön megjelenő lágy fénycsillanások rajzolják meg igazán a 3D formákat.',
    recommendedAdjustments: [
      'Nagy, közel hozott lágy fény (széles oldalfal-visszaverés, ablak vagy ablakba támasztott 60 cm diffúzor) a selymes átmenetekért.',
      'Halk háttér-tónuseméléssel különítsd el a sötét hajat a faltól.',
      'A csúcsfényekre exponálj óvatosan.',
    ],
    avoidActions: [
      'Apró csupasz vaku, ami éles fehér pöttyöket éget a homlokra.',
    ],
    quickTip: 'A fényforrás formáját rajzolod a bőrre: nagy, sima, közeli fény gyönyörűen szobrászkodik.',
  },
  'bald-crown': {
    title: 'Kopasz / magas homlok',
    subtitle: 'Fényes felső felület a plafon felé',
    opticalCause: 'A fenti fények egyenesen a kamerába tükröződnek a fejbőrről, elvonva a tekintetet a szemekről.',
    recommendedAdjustments: [
      'Tartsd alacsonyabban a főfényt vagy forgasd kissé az arc elé.',
      'Használj AK-R14 terelőlapot a fejtető leárnyékolásához.',
      'Kerüld a közvetlenül fej fölé emelt rácsot.',
    ],
    avoidActions: [
      'Közvetlenül a fej feletti plafonvisszaverés.',
      'Magas, erős hajfény felülről.',
    ],
    quickTip: 'Alacsonyabb főfény és leárnyékolt fejtető: maradjon a szem a legvilágosabb pont.',
  },
};
