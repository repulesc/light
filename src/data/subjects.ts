import type { SubjectTraitGuide } from '../types/lighting';

export const NON_LIGHTING_CHECKLIST = [
  {
    id: 'expression',
    title: 'Expression & tension',
    detail: 'A tense jaw, forced smile, or fatigued posture kills any portrait regardless of Key:Fill ratio. Check mood, breathing, and rapport before blaming your strobes.',
  },
  {
    id: 'working-distance',
    title: 'Working distance (40 mm vs. 70 mm)',
    detail: 'Moving closer than ~1.2 m subtly enlarges the nose and narrows ears (perspective distortion). Step back with 50–70 mm on your 24–70 f/4 before reshaping light.',
  },
  {
    id: 'background-clutter',
    title: 'Background distance & clutter',
    detail: 'A bright lamp, shelf edge, or painting sprouting behind the head pulls the viewer’s eye away. Shift subject 1.5–2 m off the wall and let inverse-square falloff drop it darker.',
  },
  {
    id: 'camera-height',
    title: 'Camera height & chin line',
    detail: 'Shooting from below flares nostrils and emphasizes double chins. Eye-level or 5 cm above eye height instantly improves jawline definition without touching a flash.',
  },
];

export const SUBJECT_TRAIT_GUIDES: SubjectTraitGuide[] = [
  {
    id: 'young-smooth',
    title: 'Young / Smooth Skin',
    subtitle: 'Low surface relief, naturally soft bone structure',
    opticalCause: 'Minimal pore depth and few skin creases mean grazing light rarely creates distracting micro-shadows. Natural expressions carry higher visual weight than aggressive sculpting.',
    recommendedAdjustments: [
      'Large, forgiving soft light (window, side-wall bounce, or 60 cm diffuser at 0.8–1.0 m).',
      'Moderate Key:Fill (2:1 to 3:1) preserves fresh, energetic cheeks.',
      'Fast setup speed matters more than perfection — kids lose patience fast.',
    ],
    avoidActions: [
      'Slow multi-stand setups that freeze natural movement and create camera anxiety.',
      'Extremely dark 8:1 chiaroscuro unless specifically aiming for moody fine art.',
    ],
    linkedSetupIds: ['window-45-feathered', 'bounce-side-wall', 'one-loop', 'editorial-lindbergh-mono', 'bounce-behind-shoulder'],
    quickTip: 'Prioritize fast, repeatable light (window or side-wall bounce) so you can chase authentic expression.',
  },
  {
    id: 'mature-textured',
    title: 'Mature / Textured Skin',
    subtitle: 'Deep creases, pronounced pores, character lines',
    opticalCause: 'Grazing light (70°–110° side angle) strikes every skin ridge sideways, casting crisp micro-shadows inside wrinkles and magnifying depth. Axial, large angular light pushes shadows directly behind texture.',
    recommendedAdjustments: [
      'Move key closer to camera axis (0°–30° azimuth) and maximize apparent angular size (>40°).',
      'Add gentle lower or axial fill (clamshell reflector or soft bounce) to open crease shadows.',
      'Feather the softbox/window slightly in front of the face for gentle edge gradients.',
    ],
    avoidActions: [
      'Small bare flash or 90° split lighting unless intentionally celebrating rugged character texture.',
      'Steep overhead bounce that carves harsh under-eye and nasolabial folds.',
    ],
    linkedSetupIds: ['two-clamshell', 'one-butterfly-paramount', 'bounce-avedon-wall', 'editorial-feathered-edge', 'window-front'],
    quickTip: 'Want flattering? Move light closer to the lens AND closer to the face. Want gritty character? Swing it to 80° side.',
  },
  {
    id: 'tired-eyes',
    title: 'Tired Eyes / Under-Eye Circles',
    subtitle: 'Hollow tear troughs and shadowed lower lids',
    opticalCause: 'Any elevated downward light (>25° elevation) casts the lower eyelid and orbital rim into dark troughs directly beneath the eye, making fatigue look dramatically worse.',
    recommendedAdjustments: [
      'Keep key light lower (0°–15° elevation) or near camera axis to project light straight into eye hollows.',
      'Place your iT32 low on a table or bounce off the rear wall to gently fill under-eye pockets.',
      'Slightly soften contrast (1.5:1 to 2.2:1 ratio) on a clean uncluttered background.',
    ],
    avoidActions: [
      'Overhead ceiling bounce (>55° elevation) — worst possible angle for dark circles.',
      'High butterfly/Rembrandt without lower fill.',
    ],
    linkedSetupIds: ['two-clamshell', 'bounce-avedon-wall', 'window-front', 'two-key-fill', 'bounce-behind-shoulder'],
    quickTip: 'Your real-world instinct was 100% right: axial + low fill literally erases tear-trough shadows optically.',
  },
  {
    id: 'prominent-nose',
    title: 'Prominent Nose',
    subtitle: 'Longer bridge projecting further off the face plane',
    opticalCause: 'High side angles stretch the nose shadow sideways across the far cheek or downward across the upper lip; wide close lenses (24–35 mm) also enlarge nose projection geometrically.',
    recommendedAdjustments: [
      'Step back and shoot at 50–70 mm on your 24–70 f/4 to compress facial depth naturally.',
      'Place key closer to nose direction (0°–30° azimuth) rather than hard 60°–90° side light.',
      'Have the subject turn their nose slightly toward the key light (short light within safe loop range).',
    ],
    avoidActions: [
      'Split lighting (90°) or steep overhead light that throws a long distracting shadow past the lip.',
      'Standing under 1.0 m with a wide lens.',
    ],
    linkedSetupIds: ['one-butterfly-paramount', 'one-loop', 'window-front', 'two-clamshell', 'bounce-avedon-wall'],
    quickTip: 'Move the subject’s nose closer toward the light axis AND step back to 65–70 mm.',
  },
  {
    id: 'wide-round-face',
    title: 'Wide / Round Face',
    subtitle: 'Full cheeks seeking subtle definition and length',
    opticalCause: 'Front flat light illuminates both ears and cheek planes evenly, maximizing perceived horizontal width. Shadowing the nearer cheek pulls eye focus toward the vertical center.',
    recommendedAdjustments: [
      'Use short lighting (turn face ~25° toward key; camera views the shadowed wide cheek).',
      'Raise key slightly (+25° to +40° elevation) and narrow contrast to 3:1–4:1.',
      'Let shadow fall off against a dark doorway or drape a dark coat on the shadow side for subtle negative fill.',
    ],
    avoidActions: [
      'Broad flat axial light directly in front of a bright white background.',
      'Low eye-level camera angle.',
    ],
    linkedSetupIds: ['one-short-broad', 'one-rembrandt', 'window-rembrandt-side', 'one-split', 'editorial-karsh-pool'],
    quickTip: 'Short lighting + shadow away from a white wall visually slims instantly.',
  },
  {
    id: 'narrow-angular',
    title: 'Narrow / Angular Face',
    subtitle: 'Lean cheeks and defined jaw/zygomatic hollows',
    opticalCause: 'Deep side shadows combined with short lighting can hollow out gaunt cheeks and exaggerate bone sharpness beyond flattering proportions.',
    recommendedAdjustments: [
      'Use broad lighting or soft frontal/loop angles (15°–35° azimuth) with generous wrap.',
      'Keep ratios soft (2:1 to 2.5:1) using wide wall bounce or subtle on-axis iT32 fill.',
      'Shoot closer to eye level rather than strongly above.',
    ],
    avoidActions: [
      'Gridded side Rembrandt/Split with negative fill (can look harsh or sunken).',
    ],
    linkedSetupIds: ['window-front', 'bounce-behind-shoulder', 'two-key-fill', 'bounce-side-wall', 'editorial-platon-sculpt'],
    quickTip: 'Light the wider cheek toward the camera and open shadows with a white wall.',
  },
  {
    id: 'deep-set-eyes',
    title: 'Deep-Set Eyes / Prominent Brow',
    subtitle: 'Overhanging supraorbital ridge blocking overhead rays',
    opticalCause: 'Deep sockets act like built-in awnings: steep elevation cuts off direct rays before they reach the iris, leaving dark sockets with zero catchlights.',
    recommendedAdjustments: [
      'Lower key elevation closer to eye level (+5° to +20° max) so light travels straight underneath the brow bone.',
      'Verify visible catchlights in Camera POV before shooting.',
      'Add AK-R12 bounce card or low iT32 fill if bouncing slightly high.',
    ],
    avoidActions: [
      'Unflagged ceiling bounce or >45° elevated butterfly/Rembrandt setups.',
    ],
    linkedSetupIds: ['window-front', 'two-clamshell', 'bounce-side-wall', 'two-key-fill', 'bounce-avedon-wall'],
    quickTip: 'Lower the light stand until the cornea lights up — catchlights tell you instantly when the brow clears.',
  },
  {
    id: 'eyeglasses',
    title: 'Eyeglasses',
    subtitle: 'Flat/curved reflective lenses facing the camera',
    opticalCause: 'Pure vector reflection (θi = θr): any source sitting inside the Family of Angles cone off the front lens plane burns a white square straight across the iris.',
    recommendedAdjustments: [
      'Raise key light to +35°–45° elevation AND swing it wider off-axis (~45°–60° azimuth).',
      'Ask the subject to lower their chin slightly or lift the temple arms 3–5 mm behind the ears to angle lenses downward.',
      'Use Room Orbit in Studio 3D to verify the key vector clears the front lens reflection cone (θi = θr).',
    ],
    avoidActions: [
      'Large umbrellas/windows positioned low and directly behind the camera.',
      'Axial direct flash at eye height.',
    ],
    linkedSetupIds: ['one-rembrandt', 'one-loop', 'editorial-feathered-edge', 'one-short-broad', 'editorial-lindbergh-mono'],
    quickTip: 'Push the key both HIGHER (+15–20°) and WIDER (45°–60° off-axis) to throw lens reflections away from the lens.',
  },
  {
    id: 'dark-skin',
    title: 'Dark Skin Specular Sculpting',
    subtitle: 'Rich melanin absorption with vivid specular sheen',
    opticalCause: 'Lower diffuse reflectance means specular highlights (the mirror reflection of the light source shape/color on skin oil) carry far more of the portrait’s 3D sculpting than on pale skin.',
    recommendedAdjustments: [
      'Use larger, cleaner soft sources (wide side-wall bounce, window, or window-propped 60 cm diffuser) so specular gradients stay broad and luminous.',
      'Keep subtle separation on the wall behind the head using inverse-square distance or a quiet background lift.',
      'Expose carefully for highlight sheen without blowing hotspots; oil-control blotting helps manage small specular spikes.',
    ],
    avoidActions: [
      'Tiny bare hard sources creating sharp white pinhole dots on forehead and cheeks.',
      'Dim muddy ambient-dominated bounce without crisp specular direction.',
    ],
    linkedSetupIds: ['window-diffused-sun', 'bounce-side-wall', 'one-butterfly-paramount', 'editorial-feathered-edge', 'two-key-bg-wash'],
    quickTip: 'Shape the shape of the specular reflection: big smooth light close by paints gorgeous golden/bronze form.',
  },
  {
    id: 'bald-crown',
    title: 'Bald / High-Forehead Crown',
    subtitle: 'Broad glossy upper dome pointing toward the ceiling',
    opticalCause: 'Hairless scalp reflects top-down lights directly toward the camera lens as a bright distracting hotspot that outshines the eyes.',
    recommendedAdjustments: [
      'Keep key elevation lower or feather the light slightly in front of the face so the top of the head falls off darker.',
      'Flag overhead spill off the scalp using AK-R14 barn doors angled down.',
      'Avoid steep ceiling bounce right over the crown.',
    ],
    avoidActions: [
      'Overhead ceiling bounce directly above the subject.',
      'Steep overhead grids directly above head height.',
    ],
    linkedSetupIds: ['bounce-side-wall', 'one-loop', 'one-split', 'window-45-feathered', 'editorial-lindbergh-mono'],
    quickTip: 'Lower the key light slightly and keep the top of the skull out of the specular hotspot zone.',
  },
];
