import type { SetupBreakdown } from '../types/lighting';

export interface SetupTranslationHu {
  name: string;
  tagline: string;
  fastestWayToRuin: string;
  standWorkaroundNote: string;
  breakdown: SetupBreakdown;
}

export const SETUPS_HU: Record<string, SetupTranslationHu> = {
  'window-front': {
    name: 'Szembefény ablakból (tengelyirányú)',
    tagline: 'Nagyon megbocsátó ablakfény a kamera mögött — tiszta bőr, ragyogó szemek.',
    fastestWayToRuin: 'Túl messze (>2,5 m) állsz az ablaktól, így elvész a háttér esése, vagy tűző nap ér a lencsére.',
    standWorkaroundNote: 'Nincs szükség állványra — ültesd a modellt 0,8–1,3 m-re szemben az ablakkal.',
    breakdown: {
      whatItIs: 'A modell nagy, borult vagy árnyékos ablak felé néz közvetlenül a kamera mögött (0–10°). Az üveg óriási diffúzorként öleli körbe az egész arcot.',
      targetResult: 'Tiszta szemcsillogás, minimális szem alatti karikák, sima bőrtónus, lágyan sötétedő háttér.',
      mistakesAndTells: [
        '3 m mélyen a szobában a háttér ugyanolyan világos marad, mint az arc.',
        'Direkt napfény hunyorgást és kiégett arcélt okoz.',
        'Ha túl közel állsz a modellhez, a saját tested árnyékot vet rá.',
      ],
      objectivePhysics: 'A tengelyirányú fény a bőr pórusai és a könnybarázdák mögé tolja az árnyékokat. 2 m-ről 1 m-re lépve megduplázódik a szögátmérő és ~2 EV-t sötétedik a háttér.',
      subjectiveCraft: 'Időtlen, őszinte szerkesztőségi vagy családi portréfény — kevés dráma, itt az arckifejezés és a letisztult háttér viszi a képet.',
      whenBreakingWorks: 'Egyszínű matt fal vagy sötét előszoba előtt a lapos szembefény modern, tiszta és kifejezetten magazin-minőségű.',
    },
  },
  'window-45-feathered': {
    name: '45°-ban elforgatott ablakfény',
    tagline: 'A természetes portréfény arany standardja — lágy plasztikusság és élő szemek.',
    fastestWayToRuin: 'A modell az ablak vonala elé kerül, ezért az árnyékok beleesnek a szemgödörbe.',
    standWorkaroundNote: 'Nincs szükség állványra — a modell üljön kissé az ablak síkja mögé, hogy ~45°-ból érje a fény.',
    breakdown: {
      whatItIs: 'A modell ~0,8–1,2 m-re ül egy nagy ablak szélénél, enyhén az ablak síkja mögött. A legerősebb fény a modell előtt halad el (természetes elforgatás).',
      targetResult: 'Finom járomcsont-formálás, tiszta szemcsillogás 10 vagy 2 óránál, lágy hurok- vagy háromszög-átmenet.',
      mistakesAndTells: [
        'Túl elöl ülve eltűnik a szemcsillogás és sötétedik a szemüreg.',
        'A bekapcsolt 3000 K szobai lámpák narancs-kék színkeveredést okoznak.',
      ],
      objectivePhysics: 'Az ablakkeret közelében gyors oldalirányú fényesés alakul ki kemény árnyékélek nélkül.',
      subjectiveCraft: 'Szinte minden archoz illő kiindulópont — pár centit hátrébb lépve drámaibb, a fény felé fordulva lágyabb lesz.',
      whenBreakingWorks: 'Mély árnyékoldallal hagyva festmény-szerű, bensőséges hangulatot ad.',
    },
  },
  'window-rembrandt-side': {
    name: 'Oldalablak (Rembrandt)',
    tagline: 'Festői 90°-os ablakfény mély, árnyékos túlsó orcával.',
    fastestWayToRuin: 'Világos fehér lakásfal 1 m-re az ablakkal szemben kideríti az egész árnyékoldalt.',
    standWorkaroundNote: 'Nincs szükség állványra — a modell forduljon 15°-kal az ablak felé.',
    breakdown: {
      whatItIs: 'A modell közvetlenül a kamerára merőleges ablak mellett áll (~85–90°), enyhén a fény felé fordulva.',
      targetResult: 'Féloldalas plasztikusság, fényes orrnyereg, Rembrandt-háromszög az árnyékos szem alatt.',
      mistakesAndTells: [
        'A távolabbi szem teljesen elsötétül fényfolt nélkül.',
        'Közeli fehér fal lerontja a 6:1 drámát 2:1-re.',
      ],
      objectivePhysics: 'A súrló oldalfény közel nullára viszi az árnyékoldal direkt megvilágítását, kiemelve a csontozatot és bőrstruktúrát.',
      subjectiveCraft: 'Klasszikus képzőművészeti hangulat: komoly, időtlen, karakteres.',
      whenBreakingWorks: 'Sötétebb ruházat és egyszerű háttér előtt lenyűgöző noir hangulatot ad.',
    },
  },
  'window-reflector': {
    name: 'Ablak + fehér derítőlap (opcionális)',
    tagline: 'Kiegyensúlyozott 2:1–3:1 arány derítőlappal (csak ha van derítőlapod).',
    fastestWayToRuin: 'Túl messze (>1,4 m) tesszük a derítőt, így alig jut fény vissza az arcra.',
    standWorkaroundNote: 'Támassz fehér derítőlapot vagy hungarocellt székhez 0,5–0,8 m-re az árnyékos oldalon.',
    breakdown: {
      whatItIs: 'Klasszikus 45°-os oldalablak és fehér derítőlap az ellenkező oldalon.',
      targetResult: 'Térhatás kemény árnyékok nélkül, természetes bőrfény mindkét orcán.',
      mistakesAndTells: [
        'Arany derítő hideg ablakfénnyel túl sárgás bőrt ad.',
        'Túl alacsonyról derítve természetellenes tábortűz hatás jön létre.',
      ],
      objectivePhysics: 'A derítőlap másodlagos fényforrásként követi az inverz négyzetes törvényt: 0,5 m-ről 1,0 m-re tolva −2 EV-t veszít.',
      subjectiveCraft: 'Tiszta, teljesen észrevétlen reklám- és portréegyensúly.',
      whenBreakingWorks: 'Közelebb húzva sötétebb bőrön gyönyörű 1,5:1 selymes ragyogást ad.',
    },
  },
  'window-backlit-fill': {
    name: 'Ellenablak + V1 Mid derítő főfény',
    tagline: 'Ragyogó haj- és vállfény az ablakból, tiszta vakuval szemből.',
    fastestWayToRuin: 'Túl lassú záridő teljesen kiégeti az ablakot és fátyolozza a kontrasztot.',
    standWorkaroundNote: 'V1 Mid + 60 cm diffúzor az egyetlen állványon elöl-balról 30°-ban; az ablak ingyen adja az élfényt.',
    breakdown: {
      whatItIs: 'A modell a hátsó ablak előtt áll (természetes hajfény), elölről a V1 Mid + 60 cm diffúzor világítja az arcot.',
      targetResult: 'Fényglória a vállon és hajon, éles bőrtónus, látható ablakrészletek.',
      mistakesAndTells: [
        'Lassú záridőnél vakító fehér téglalappá válik az ablak.',
      ],
      objectivePhysics: 'A záridő CSAK az ablakot szabályozza; a rekesz + ISO + V1 Mid ereje CSAK az arcot.',
      subjectiveCraft: 'Modern életkép és enteriőr portré: élő marad a szoba, mégis profi a leválasztás.',
      whenBreakingWorks: 'Az ablakot szándékosan +2 EV-vel kiégetve álomszerű, levegős hatást kapunk.',
    },
  },
  'bounce-side-wall': {
    name: 'Oldalfal-visszaverés (virtuális softbox)',
    tagline: 'Ezért veri agyon az oldalfal a plafonvisszaverést lakásban.',
    fastestWayToRuin: 'Erősen narancs/zöld vagy fényes képkeretekkel teli falról verjük vissza.',
    standWorkaroundNote: 'Nincs szükség állványra — V1 Mid a vázon, fej elfordítva a semleges oldalfal felé kissé a modell elé.',
    breakdown: {
      whatItIs: 'A vaku vízszintesen egy semleges oldalfalra villan a modell mellett és kissé előtte. A falfolt ~1,5–2,2 m-es virtuális softboxként viselkedik.',
      targetResult: 'Ablakfény-szerű oldalirányú plasztikusság, tiszta szemcsillogás, semmi mosómedve-árnyék.',
      mistakesAndTells: [
        'A bézs/sárgás fal meleg elszíneződést ad a bőrre.',
        'A képkeretek üvege és a polcok megtörik a falfolt egyenletességét.',
        '0,5 m-nél közelebbről a falhoz csak kicsi, kemény folt keletkezik.',
      ],
      objectivePhysics: 'A plafonnal ellentétben (65–85°) az oldalfal 5–25° magasságból érkezik. A V1 Mid zoom fejével (24 vs 105 mm) szabályozod a falfolt méretét.',
      subjectiveCraft: 'A leggyorsabb, leghasznosabb beltéri trükk állvány nélkül.',
      whenBreakingWorks: 'Még festményekkel teli falnál is szinte mindig jobb, mint a plafon vagy a direkt szembefény.',
    },
  },
  'bounce-behind-shoulder': {
    name: 'Váll mögötti 45°-os visszaverés',
    tagline: 'A mögötted lévő fal–plafon sarkát óriási softboxszá alakítja.',
    fastestWayToRuin: 'Sötét vagy 4 m-nél mélyebb teremben elnyelődik az összes vakuenergia.',
    standWorkaroundNote: 'Nincs szükség állványra — fordítsd a V1 Mid fejét hátra a bal vagy jobb vállad fölé felfelé.',
    breakdown: {
      whatItIs: 'A vaku ~135°-kal hátrafordul a fotós mögötti sarok felé, így a fény lágy 30–42°-ból tér vissza az arcra.',
      targetResult: 'Körbeölelő, rendkívül lágy fény, csillogó szemek, sötét szemüreg nélkül.',
      mistakesAndTells: [
        '2,5–3,5 EV veszteséggel jár — f/4 ISO 100-on a V1 Mid hamar 1/1-re fut.',
        'Beleég a háttérbe is, nem választja le a rendetlen szobát.',
      ],
      objectivePhysics: 'Hátrafelé villanva a virtuális folt előre kerül a kamera mögé, leejtve a beesési szöget ~78°-ról ~35°-ra.',
      subjectiveCraft: 'Esküvők és családi pillanatok klasszikus titka: verhetetlen gyorsaság.',
      whenBreakingWorks: 'Gyerekeknél és mozgó családi helyzeteknél aranyat ér.',
    },
  },
  'bounce-ceiling-card': {
    name: 'Plafonvisszaverés + AK-R12 kártya',
    tagline: 'Miért bukik el magas szobában — és hogyan menti meg a szemet az AK-R12.',
    fastestWayToRuin: '3,6 m magas szobában ülő modellre (~75°-os mosómedve-árnyék).',
    standWorkaroundNote: 'Nincs szükség állványra — AK-R12 mágneses derítőkártya a V1 Mid-re, 60–75° előredöntéssel.',
    breakdown: {
      whatItIs: 'Plafonra villantott vaku az AK-R12 kártyával, ami egy kis direkt fényt előre dob a szemekbe.',
      targetResult: 'Alacsony (2,4–2,7 m), fehér plafon alatt egyenletes riportfény csillogó szemekkel.',
      mistakesAndTells: [
        'Magas szobában (>3,2 m) 3+ EV-t veszít és mély árnyékot vet a szem, orr és áll alá.',
        '90°-ban egyenesen felfelé villantva garantált a szemüreg árnyék.',
      ],
      objectivePhysics: '3,6 m belmagasságnál az ülő modell szeme 2,45 m-re van a plafontól: a fény >60°-os szögben zuhan le.',
      subjectiveCraft: 'Gyors eseményfotós kompromisszum, tudatos portréhoz ritkán a legjobb.',
      whenBreakingWorks: 'Alacsony fehér plafon és álló modell esetén természetes és tiszta.',
    },
  },
  'bounce-direct-hard': {
    name: 'Direkt vaku a vázról (kemény)',
    tagline: 'Eltünteti a fáradt szemeket — de kíméletlenül megmutatja a szobakáoszt.',
    fastestWayToRuin: 'Zsúfolt polcok előtt közelről fotózva fekete kontúrárnyékot rajzol a fej köré.',
    standWorkaroundNote: 'Nincs szükség állványra — csupasz V1 Mid a vázon, zoom 40–70 mm-en.',
    breakdown: {
      whatItIs: 'A csupasz 7,5 cm-es vaku egyenesen a lencse tengelyében villan. Pici szögátmérő, éles árnyékélek közvetlenül a fej mögött.',
      targetResult: 'Karakteres, glossy divatfotós vagy nyers pillanatfelvétel hangulat.',
      mistakesAndTells: [
        'Rendetlen lakásban durva fekete árnyékkeretet rajzol a falra.',
        'Fényes homlokon kiégett fehér foltok jelennek meg.',
      ],
      objectivePhysics: 'A lencse mellől induló fény a könnybarázdák mögé rejti az árnyékot — ezért tűnnek el a karikák.',
      subjectiveCraft: 'Kétarcú stílus: rendetlen szobában amatőr, egyszínű minimal háttér előtt szuper modern divatfotó.',
      whenBreakingWorks: 'Letisztult fal, magabiztos arc, jó öltözet és >2 m távolság a háttértől.',
    },
  },
  'one-butterfly-paramount': {
    name: 'Pillangófény (Paramount)',
    tagline: 'Szimmetrikus beauty fény a lencse fölött — szépen emeli a járomcsontot.',
    fastestWayToRuin: 'Túl magasra emelve (>45°) az orrárnyék rácsúszik a felső ajakra.',
    standWorkaroundNote: 'V1 Mid + 60 cm diffúzor az állványon a lencse fölött középen.',
    breakdown: {
      whatItIs: 'A főfény pontosan a kamera tengelyében (0°), szemmagasság felett +28–38°-on, 0,7–0,9 m-re a 60 cm diffúzorral.',
      targetResult: 'Apró szimmetrikus pillangóárnyék közvetlenül az orr alatt, 12 óránál lévő szemcsillogás.',
      mistakesAndTells: [
        'Túl magasan beesett szemgödör és túl hosszú orrárnyék.',
        'Szemüvegnél könnyen csillan — emelj rajta +42° fölé.',
      ],
      objectivePhysics: 'Szimmetrikus elhelyezés = egyenletes orcák (1:1–2:1), a magasság adja a finom áll alatti karcsúsítást.',
      subjectiveCraft: 'Régi hollywoodi glamour klasszikus — szimmetrikus arcokon ragyog.',
      whenBreakingWorks: 'Karakteres, magas járomcsontú arcon kifejezetten szoborszerű.',
    },
  },
  'one-loop': {
    name: 'Hurokfény (Loop — alapmű)',
    tagline: 'A legsokoldalúbb portréfény — élő szemek, lágy tér, szinte mindenkinek jól áll.',
    fastestWayToRuin: 'Túl messzire viszed oldalra (>50°), így összeér az orr- és arcárnyék.',
    standWorkaroundNote: 'V1 Mid + 60 cm diffúzor az állványon ~34° oldalra, +28° magasra, 0,85 m-re.',
    breakdown: {
      whatItIs: 'Főfény ~30–40° oldalra (10:30 vagy 1:30 irány) és +25–35° magasra. Kis íves árnyék ("hurok") esik ferdén az orcára.',
      targetResult: 'Kiegyensúlyozott 3:1 plasztikusság, mindkét szemben csillogás 11 vagy 1 óránál.',
      mistakesAndTells: [
        'Túl messze (>1,6 m) állítva a háttér is erősen megvilágosodik.',
      ],
      objectivePhysics: 'Mérsékelt szögben mindkét szem fölött tiszta fény marad; 0,85 m-ről a 60 cm diffúzor ~39° lágy szögátmérőjű.',
      subjectiveCraft: 'Üzleti és családi portrék alappillére.',
      whenBreakingWorks: 'Kissé elforgatva (feather +20°) még simább bőrátmenetet ad.',
    },
  },
  'one-rembrandt': {
    name: 'Rembrandt-világítás',
    tagline: 'Klasszikus fordított fényháromszög az árnyékos orcán, erős drámával.',
    fastestWayToRuin: 'Eltűnik a fényfolt az árnyékos szemből, vagy fehér fal elrontja a kontrasztot.',
    standWorkaroundNote: 'V1 Mid + 60 cm diffúzor az állványon ~52° oldalra, +38° magasra. Fehér szobában próbáld AK-R15 ráccsal!',
    breakdown: {
      whatItIs: 'Főfény ~48–60° oldalra és +35–42° magasra, amíg az orrárnyék összeér az arcárnyékkal.',
      targetResult: 'Fényháromszög a távolabbi szem alatt (nem szélesebb a szemnél), élő szemcsillogással.',
      mistakesAndTells: [
        'Világos falak visszaverik a fényt és ellapítják a drámát (segít az AK-R15 méhsejtrács).',
        'Halott, fényfolt nélküli árnyékos szem.',
      ],
      objectivePhysics: '52° fölött az orrnyereg árnyéka eléri a terminátort; 0,85 m-es távolság erősen sötétíti a hátteret.',
      subjectiveCraft: 'Komoly, művészi portrényelv — egyszerű sötét háttér előtt a legerősebb.',
      whenBreakingWorks: 'Kicsit szélesebbre hagyott háromszög modern, filmes hangulatot kelt.',
    },
  },
  'one-split': {
    name: 'Felező fény (Split — 90° oldalról)',
    tagline: 'Drámai felező kontraszt pontosan az orrnyereg közepén.',
    fastestWayToRuin: 'Fehér fal az ellenoldalon belevilágít a sötét félbe.',
    standWorkaroundNote: 'V1 Mid + AK-R15 30° rács az állványon ~88° oldalra, szemmagasságban.',
    breakdown: {
      whatItIs: 'A fény közvetlenül oldalról (~90°) érkezik, pontosan félbeosztva az arcot fényes és sötét részre.',
      targetResult: '50/50 chiaroscuro dráma és erős bőrszerkezet.',
      mistakesAndTells: [
        'Rács nélkül a fehér szobafal tönkreteszi a sötét oldalt.',
      ],
      objectivePhysics: '90°-os súrlófény maximalizálja a felületi textúrát és a mély árnyékot.',
      subjectiveCraft: 'Feszült, erőteljes, művészi karakterportré.',
      whenBreakingWorks: 'A 60 cm diffúzorral 0,7 m-ről lágyabban átfolyik az orrnyergen.',
    },
  },
  'two-clamshell': {
    name: 'Clamshell (V1 Mid + iT32)',
    tagline: 'Szem alatti karikákat eltüntető beauty fény — derítőlap nélkül, a két vakuval!',
    fastestWayToRuin: 'Az alsó iT32 túl erősre állítása (furcsa alulról világított tábortűz hatás).',
    standWorkaroundNote: '1 állvány elég: V1 Mid + 60 cm diffúzor fent középen; az apró iT32 asztalon vagy ölben felfelé döntve −1,5 EV-n.',
    breakdown: {
      whatItIs: 'Magas elülső főfény (+34°) + az áll alól felfelé fordított Godox iT32 kis erőn (−1,5 EV). Nincs szükség derítőlapra.',
      targetResult: 'Kisimult bőr, eltűnt könnybarázda, dupla szemcsillogás.',
      mistakesAndTells: [
        '−1 EV-nél erősebb alsó vaku megfordítja az árnyék irányát.',
        '45° fölötti főfény túl hosszúra nyújtja az orrárnyékot.',
      ],
      objectivePhysics: 'A fenti fény formál, a gyenge lenti töltés közvetlenül a mélyedésekbe világít.',
      subjectiveCraft: 'Ideális fáradt szemre és érett bőrre — kizárólag a meglévő felszereléseddel.',
      whenBreakingWorks: 'Egyszerű sötétebb háttér előtt ragyog igazán a tiszta arc.',
    },
  },
  'one-short-broad': {
    name: 'Rövid világítás (AK-R15 ráccsal)',
    tagline: 'Karcsúsítja a kerekebb arcot és megőrzi a kontrasztot világos szobában is.',
    fastestWayToRuin: 'Széles, rács nélküli fénnyel a fehér fal elmosódik a kontraszt.',
    standWorkaroundNote: 'V1 Mid + AK-R15 30° méhsejtrács az állványon ~50° oldalra. Nem kell külön fekete zászló.',
    breakdown: {
      whatItIs: 'A modell ~25°-kal a fény felé fordul: a távolabbi keskenyebb arcfél világos, a közelebbi szélesebb árnyékban marad.',
      targetResult: 'Azonnali karcsúsító 3D térhatás, tiszta sötét árnyékoldal.',
      mistakesAndTells: [
        'Rács vagy közeli távolság nélkül a lakásfalak kilapítják a fényarányt.',
      ],
      objectivePhysics: 'A 30°-os rács drasztikusan csökkenti a falakra jutó szórt fényt.',
      subjectiveCraft: 'A portréfotózás egyik leghízelgőbb alaptechnikája.',
      whenBreakingWorks: 'Keskenyebb arcon válts 60 cm diffúzorra 0,7 m-ről.',
    },
  },
  'one-close-low-key': {
    name: 'Közeli fényeséses Low-Key',
    tagline: 'Sima fehér lakásfalból sötétszürke vagy fekete hátteret varázsol.',
    fastestWayToRuin: 'Hátrahúzod a vakut 1,6 m-re (azonnal kivilágosodik a fal!).',
    standWorkaroundNote: 'V1 Mid + AK-R15 rács 0,65 m-re az arctól, modell >2 m-re a faltól.',
    breakdown: {
      whatItIs: 'Extrém inverz négyzetes fényesés: nagyon közeli vaku és távoli hátsó fal.',
      targetResult: 'Plasztikus arc sötét háttér előtt, drága stúdióháttér nélkül.',
      mistakesAndTells: [
        '1 m-nél közelebbi hátsó falnál nincs elég esés.',
        '0,6 m-ről egy kis előredőlés már ±0,5 EV eltérést ad.',
      ],
      objectivePhysics: '0,6 m vs 2,6 m → a fal 18,8× sötétebb (−4,2 EV)!',
      subjectiveCraft: 'Kis lakás szuperereje: pillanatok alatt drámai stúdióhatás.',
      whenBreakingWorks: 'AK-R15 ráccsal zsúfolt szobákban is tökéletes.',
    },
  },
  'one-backlit-rim': {
    name: 'Egyvakus élfény / sziluett',
    tagline: 'Drámai hátulról érkező fényív a vállon, hajon és állvonalon.',
    fastestWayToRuin: 'A vaku direkt a lencsébe villan és szürkére fátyolozza a feketéket.',
    standWorkaroundNote: 'V1 Mid + AK-R14 terelőlap a modell mögött kissé oldalra.',
    breakdown: {
      whatItIs: 'Egyetlen vaku ~148° mögötte, terelőlappal szűkítve a haj és váll élére.',
      targetResult: 'Éles fénykontúr sötét grafikus arc előtt.',
      mistakesAndTells: [
        'Lencsebecsillanás tönkreteszi a mély kontrasztot.',
      ],
      objectivePhysics: 'A lapos ellenfény kiemeli a hajszálak sziluettjét, miközben az arc sötétben marad.',
      subjectiveCraft: 'Erős editorial és zenészportré hangulat.',
      whenBreakingWorks: 'Elöl egy fehér fal visszaverhet finom részleteket az arcra.',
    },
  },
  'two-key-fill': {
    name: 'Főfény + tengelyirányú derítés',
    tagline: 'Pontos fényarány (2:1, 4:1, 8:1) függetlenül a szobafaltól.',
    fastestWayToRuin: 'Túl erős derítés (>−0,5 EV) dupla orrárnyékot és lapos arcot ad.',
    standWorkaroundNote: '1 állvány elég: V1 Mid + diffúzor az állványon; az iT32 maradhat a vázon −2 EV-n.',
    breakdown: {
      whatItIs: 'Oldalsó főfény (V1 Mid) + gyenge elülső tengelyirányú derítés (iT32 vázon).',
      targetResult: 'Tiszta árnyékmélység, pontosan szabályozható kontraszt.',
      mistakesAndTells: [
        'Oldalról érkező derítővaku csúnya dupla árnyékot csinál.',
      ],
      objectivePhysics: 'A vázon lévő gyenge vaku árnyékmentesen emeli meg a sötét orcát.',
      subjectiveCraft: 'Klasszikus, megbízható stúdió-alap.',
      whenBreakingWorks: '−3 EV-n csak épp életet lehel a sötét árnyékokba.',
    },
  },
  'two-key-rim': {
    name: 'Főfény + haj-/élfény',
    tagline: 'A 2 vakus portré klasszikus szintlépése: tiszta leválasztás sötét háttérről.',
    fastestWayToRuin: 'Túl erős élfény (+1 EV) elégeti a fület és elvonja a figyelmet a szemről.',
    standWorkaroundNote: '1 állvány elég: V1 Mid az állványon; a pici 170 g-os iT32 polcon vagy széktámlán a váll mögött!',
    breakdown: {
      whatItIs: 'Főfény elöl-balról (~42°) + kompakt élfény hátul-jobbról (~138°).',
      targetResult: 'Szoborszerű arc + vékony fénycsík a sötét hajon és vállon.',
      mistakesAndTells: [
        'Ha az élfény az orr hegyét is eléri, zavaró folt keletkezik.',
      ],
      objectivePhysics: '130–150°-os szög csak a sziluett szélét érinti, az orcát nem lapítja.',
      subjectiveCraft: 'Filmes, magazinszerű tisztaság sötét hajnál és ruhánál.',
      whenBreakingWorks: 'Egy 1/2 CTB vagy 1/2 CTO szűrővel az élfényen még mélyebb a tér.',
    },
  },
  'two-key-bg-wash': {
    name: 'Főfény + háttérfény folt',
    tagline: 'Sima fényglóriát fest a sima falra a modell mögé.',
    fastestWayToRuin: 'Túl közel ül a modell a falhoz, így a háttérvaku ráspriccel a vállakra.',
    standWorkaroundNote: '1 állvány elég: V1 Mid az állványon; iT32 a padlón a modell mögött felfelé a falra irányítva.',
    breakdown: {
      whatItIs: 'Lágy elülső főfény + padlóra tett hátsó vaku a sima falra.',
      targetResult: 'Kiemelkedő portré finoman vignettált háttérátmenet előtt.',
      mistakesAndTells: [
        'Túl fényes háttér fátyolozza a hajéleket.',
      ],
      objectivePhysics: 'Különválasztja az arc és a háttér expozícióját.',
      subjectiveCraft: 'Tiszta üzleti/editorial portré sima otthoni falon is.',
      whenBreakingWorks: 'Szűkítővel klasszikus hollywoodi körfényt ad.',
    },
  },
  'two-gel-warm-cool-rim': {
    name: 'Főfény + színes élfény (meleg/hideg)',
    tagline: 'Azonnali filmes színkontraszt CTO/CTB szűrővel az iT32-n.',
    fastestWayToRuin: 'A kék vagy narancs élfény átfolyik az arc elejére.',
    standWorkaroundNote: '1 állvány elég: V1 Mid (1/4 CTO) az állványon; szűrős iT32 (Full CTB) polcon a váll mögött.',
    breakdown: {
      whatItIs: 'Melegített bőrtónusú főfény + erősen hűtött kék (vagy fordítva) élfény hátulról.',
      targetResult: 'Természetes bőrszín + izgalmas filmes színkontraszt a sötét élen.',
      mistakesAndTells: [
        'A sötét szűrők 1–1,8 EV fényt vesznek el.',
      ],
      objectivePhysics: 'A meleg–hideg színkontraszt 1,5–2 EV többlet-térhatást ad.',
      subjectiveCraft: 'Modern filmes és kreatív portréstílus.',
      whenBreakingWorks: 'AK-R15 ráccsal a főfényen a szobafal sötét marad.',
    },
  },
  'two-gel-bg-wash': {
    name: 'Tiszta főfény + színes háttérfal',
    tagline: 'Bármilyen szürke/fehér falat kékeszöld, borostyán vagy vörös háttérré alakít.',
    fastestWayToRuin: 'Túl közel van a fal (<1,2 m), ezért a színes fény visszaverődik a hajra.',
    standWorkaroundNote: '1 állvány elég: V1 Mid az állványon; szűrős iT32 a padlón a modell mögött a fal felé.',
    breakdown: {
      whatItIs: 'Semleges bőrfény elöl + színszűrős iT32 hátul a sima falra.',
      targetResult: 'Pontos bőrszín élénk, telített színes háttér előtt.',
      mistakesAndTells: [
        'Túl erős fehér kulcsfény pasztellre mossa ki a hátteret.',
      ],
      objectivePhysics: 'Különválasztva tartja a bőrt és a fal spektrumát.',
      subjectiveCraft: 'Végtelen háttérszín drága papírtekercsek nélkül.',
      whenBreakingWorks: 'Engedj picit a színből a váll élére a természetes összhatásért.',
    },
  },
  'two-cross-double-rim': {
    name: 'Keresztfény / dupla élfény',
    tagline: 'Szimmetrikus hátsó fények drámai sport- és szobor-kontúrhoz.',
    fastestWayToRuin: 'Eltérő jobb/bal távolság vagy túl sötét arcközép.',
    standWorkaroundNote: '1 állvány elég: V1 Mid állványon −116°; iT32 polcon +116° azonos magasságban.',
    breakdown: {
      whatItIs: 'Két vaku szimmetrikusan hátul-oldalt (±116°), sötét középső sávval.',
      targetResult: 'Erőteljes dupla élfény halántékon, fülön, vállon.',
      mistakesAndTells: [
        '20 cm eltérés az egyik vakunál felborítja a szimmetriát.',
      ],
      objectivePhysics: 'Szimmetrikus súrló ellenfény, nulla frontális megvilágítással.',
      subjectiveCraft: 'Sport-, zenei- és plakátportrék erőteljes eszköze.',
      whenBreakingWorks: 'Különböző szűrővel (kék bal, borostyán jobb) elképesztő hatású.',
    },
  },
  'two-window-strobe-rim': {
    name: 'Ablak főfény + vakus élfény',
    tagline: 'Természetes ablakfény ötvözve vezeték nélküli iT32/V1 Mid élfénnyel.',
    fastestWayToRuin: 'Nem jó záridő: az ablak túl sötét vagy elnyomja a vakukat.',
    standWorkaroundNote: '1 állvány elég: az ablak a főfény; V1 Mid hátul élfénynek, iT32 a padlón háttérnek.',
    breakdown: {
      whatItIs: 'Lágy ablakfény az arcra + melegített élfény és hűvös háttérfény a vakukkal.',
      targetResult: 'Természetes bőrtónus stúdiószintű leválasztással.',
      mistakesAndTells: [
        'Záridővel állítsd az ablakot, ne a vakuval!',
      ],
      objectivePhysics: 'Két-expozíciós egyensúly: záridő = ablak, rekesz/ISO/Ws = vaku.',
      subjectiveCraft: 'A két világ legjobbja otthoni portréhoz.',
      whenBreakingWorks: '1/2 CTO az élfényen aranyórás csillogást ad borult napon is.',
    },
  },
  'exp-flat-editorial': {
    name: 'Minimalista lapos stúdiófény',
    tagline: 'Szándékosan megszegi a „3D árnyék” szabályt — letisztult háttérrel működik.',
    fastestWayToRuin: 'Rendetlen szobában (igazolványkép lesz) vagy fáradt arckifejezéssel.',
    standWorkaroundNote: 'V1 Mid + 60 cm diffúzor tengelyben a lencse közelében, egyszínű sima fal előtt.',
    breakdown: {
      whatItIs: 'Lágy elülső szembefény, szándékosan lapos 1,2:1 arány, letisztult egyszínű háttér.',
      targetResult: 'Friss, grafikus editorial portré, ahol az arcforma és a tekintet ural mindent.',
      mistakesAndTells: [
        'Zsúfolt háttér tönkreteszi a grafikus szándékot.',
        'Nincs árnyék, ami elfedje a bizonytalan tekintetet.',
      ],
      objectivePhysics: 'A tengelyirányú fény elnyomja a pórusokat és a szem alatti karikákat.',
      subjectiveCraft: 'Nem a lapos fény a rossz — hanem a véletlen lapos fény zsúfoltság előtt.',
      whenBreakingWorks: 'Egyszínű fal + friss smink/haj + magabiztos tekintet.',
    },
  },
  'exp-dual-gel-split': {
    name: 'Dupla szűrős felezés (Teal / Borostyán)',
    tagline: 'Két ellentétes színes vaku grafikus neon szimmetriát hoz létre.',
    fastestWayToRuin: 'Fehér fal és bekapcsolt szobalámpa sárra mossa a színeket.',
    standWorkaroundNote: '1 állvány elég: V1 Mid (Amber + AK-R15) −82°; iT32 (Teal) polcon +82°.',
    breakdown: {
      whatItIs: 'Két ellentétes színszűrős oldalvaku találkozik az orrnyergen.',
      targetResult: 'Erős modern zenei/plakát hangulat.',
      mistakesAndTells: [
        'A Teal szűrő 1,4 EV-t nyel el — kompenzáld erővel vagy távolsággal.',
      ],
      objectivePhysics: 'Sötét szobában (1/160 s, f/4, ISO 100) és ráccsal maradnak telítettek a színek.',
      subjectiveCraft: 'Stilizált, kreatív kísérlet.',
      whenBreakingWorks: 'Az egyik vakut kissé előrehúzva hordhatóbb „főfény + neon” lesz.',
    },
  },
  'exp-feather-edge': {
    name: 'Elforgatott fényperem (Feather Drama)',
    tagline: 'Csak a diffúzor leglágyabb széle simítja végig az arcot.',
    fastestWayToRuin: 'Túl messze fordítod el, és zajos sötét képet kapsz.',
    standWorkaroundNote: 'V1 Mid + 60 cm diffúzor 0,68 m-re −52°-ban, elforgatva +38°-ot az arc elé.',
    breakdown: {
      whatItIs: 'A fényközéppont az orr előtt halad el, csak a lágy perem éri a bőrt.',
      targetResult: 'Selymes átmenet, szinte nulla háttérfény.',
      mistakesAndTells: [
        'Az elforgatás ~0,7–1,2 EV veszteséget okoz — adj kicsit több erőt.',
      ],
      objectivePhysics: 'Csökkenti a hátsó falra szóródó fényt maximális látszólagos lágyság mellett.',
      subjectiveCraft: 'Profi portréfotósok titkos trükkje egyszerű diffúzorhoz.',
      whenBreakingWorks: 'Fantasztikus érett bőrön és sötét háttér előtt.',
    },
  },
  'exp-underslung-drama': {
    name: 'Alulról érkező drámai fény',
    tagline: 'Megfordítja a gravitációt — színházi, misztikus vagy avantgárd hatás.',
    fastestWayToRuin: 'Véletlenül használni hétköznapi családi fotón.',
    standWorkaroundNote: 'Nincs szükség állványra — V1 Mid + AK-R15 rács a padlón vagy ölben −28°-ban felfelé.',
    breakdown: {
      whatItIs: 'A fényforrás az áll vonala alól világít felfelé, megfordítva a megszokott árnyékokat.',
      targetResult: 'Feszült, színházi vagy szürreális divatfotós hangulat.',
      mistakesAndTells: [
        'Kihangsúlyozza az orrlyukakat és felfelé veti az orrárnyékot.',
      ],
      objectivePhysics: 'Negatív magassági szög megfordítja a szemöldök és orr árnyékvektorát.',
      subjectiveCraft: 'Bizonyítja, hogy a fényirány pszichológiailag kódolt.',
      whenBreakingWorks: 'Divatfotón finom fenti fény mellé téve csak kisimítja az áll alatti árnyékot.',
    },
  },
};
