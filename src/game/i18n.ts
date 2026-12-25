import type { DayPhase, ToolId } from './types';

export type Language = 'en' | 'ar' | 'fa';

export const LANGUAGE_STORAGE_KEY = 'frosthole_language_v1';

export type ActionKey =
  | 'act'
  | 'place'
  | 'reel'
  | 'hit'
  | 'pull'
  | 'fish'
  | 'stoke'
  | 'warm'
  | 'stand'
  | 'gather'
  | 'sit'
  | 'build'
  | 'remove';

export type PromptKey =
  | 'place'
  | 'reel'
  | 'hit'
  | 'waitingBite'
  | 'iceHoleNearby'
  | 'stoke'
  | 'gather';

export type BannerKey = 'dayStart' | 'nightSurvived' | 'nightFall' | 'dawnMelt' | 'bossIncoming';

export type GameOverReasonKey = 'froze' | 'tent' | 'snowmen' | 'wolves';

export type BuildToolId = Exclude<ToolId, 'act' | 'eat'>;

export interface LanguageOption {
  id: Language;
  nativeLabel: string;
  shortCode: string;
  hint: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: 'en', nativeLabel: 'English', shortCode: 'EN', hint: 'Continue in English', dir: 'ltr' },
  { id: 'ar', nativeLabel: 'العربية', shortCode: 'AR', hint: 'المتابعة باللغة العربية', dir: 'rtl' },
  { id: 'fa', nativeLabel: 'فارسی', shortCode: 'FA', hint: 'ادامه به زبان فارسی', dir: 'rtl' },
];

export function isRtl(lang: Language): boolean {
  return lang === 'ar' || lang === 'fa';
}

export function loadSavedLanguage(): Language | null {
  try {
    const raw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw === 'en' || raw === 'ar' || raw === 'fa') return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export interface TourStepText {
  title: string;
  body: string;
  hint: string;
}

export interface Translations {
  appTitle: string;
  worldAria: string;
  titleSubtitle: string;
  playNow: string;
  titleHint: string;
  character: {
    chooseLabel: string;
    man: string;
    woman: string;
  };
  campStatus: {
    warm: string;
    sheltered: string;
  };
  bestPrefix: string;
  bestRecordPrefix: string;
  nightSingular: string;
  nightPlural: string;
  fishCount: (n: number) => string;
  dayShort: (day: number) => string;
  phases: Record<DayPhase, string>;
  resources: {
    snow: string;
    ice: string;
    wood: string;
    fish: string;
  };
  structures: Record<BuildToolId, string>;
  buildDock: {
    show: string;
    hide: string;
    act: string;
    hand: string;
    wall: string;
    ice: string;
    fire: string;
    hole: string;
    eat: string;
    sit: string;
    stand: string;
    warm: string;
    costSnow: (n: number) => string;
    costIce: (n: number) => string;
    costWood: (n: number) => string;
  };
  actions: Record<ActionKey, string>;
  prompts: {
    place: (label: string) => string;
    reel: string;
    hit: string;
    waitingBite: string;
    iceHoleNearby: string;
    stoke: string;
    gather: (resource: string) => string;
  };
  banners: {
    dayStart: (day: number) => string;
    nightSurvived: (day: number) => string;
    nightFall: (day: number) => string;
    dawnMelt: string;
    bossIncoming: string;
  };
  controls: {
    moveLabel: string;
    joystickAria: string;
    attackLabel: string;
    attackAria: string;
    openGuideAria: string;
    languageAria: string;
    muteAria: string;
    unmuteAria: string;
    pauseAria: string;
    resumeAria: string;
    rotateLeftAria: string;
    rotateRightAria: string;
    zoomInAria: string;
    zoomOutAria: string;
    rotateWallLabel: string;
    rotateWallAria: string;
    takeFireLabel: string;
    torchLabel: string;
    torchAria: string;
    cancelBuildAria: string;
    removeAria: string;
    removeLabel: string;
    nightInAria: (sec: number) => string;
    defendLeftAria: (sec: number) => string;
  };
  pause: {
    title: string;
    hint: string;
    resume: string;
    roadmap: string;
  };
  settings: {
    title: string;
    openAria: string;
    audio: string;
    audioOn: string;
    audioOff: string;
    language: string;
    guide: string;
    roadmap: string;
    restart: string;
    resume: string;
    cameraHint: string;
  };
  roadmap: {
    button: string;
    title: string;
    subtitle: string;
    levelShort: (id: number) => string;
    locked: string;
    play: string;
    replay: string;
    closeAria: string;
    goalNights: (n: number) => string;
    starFish: (n: number) => string;
    starMelts: (n: number) => string;
    difficulty: Record<'easy' | 'medium' | 'hard' | 'extreme' | 'boss', string>;
    levels: Record<'lake' | 'ridge' | 'glacier' | 'pass' | 'summit', { name: string; desc: string }>;
  };
  levelComplete: {
    title: string;
    allClearedTitle: string;
    unlockedNext: (nextId: number) => string;
    allClearedSubtitle: string;
    nextLevel: string;
    roadmap: string;
    replay: string;
  };
  gameOver: {
    title: string;
    defaultReason: string;
    reasons: Record<GameOverReasonKey, string>;
    nightsSurvived: string;
    fishCaught: string;
    blocksBuilt: string;
    snowmenStopped: string;
    playAgain: string;
    roadmap: string;
  };
  tour: {
    stepOf: (step: number, total: number) => string;
    skip: string;
    skipAria: string;
    back: string;
    next: string;
    gotIt: string;
    goToStepAria: (step: number) => string;
    steps: {
      joystick: TourStepText;
      actions: TourStepText;
      camera: TourStepText;
      build: TourStepText;
      status: TourStepText;
    };
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appTitle: 'Frosthole Camp',
    worldAria: 'Frosthole Camp 3D world',
    titleSubtitle: 'A 3D frozen lake camp. Build snow walls, fish through the ice, and survive the snowmen.',
    playNow: 'Play Now',
    titleHint: 'Joystick to move · Drag to rotate 360° · Pinch to zoom',
    character: {
      chooseLabel: 'Choose your camper',
      man: 'Man',
      woman: 'Woman',
    },
    campStatus: {
      warm: 'Warm',
      sheltered: 'Sheltered',
    },
    bestPrefix: 'Best',
    bestRecordPrefix: 'Best record',
    nightSingular: 'night',
    nightPlural: 'nights',
    fishCount: (n) => `${n} fish`,
    dayShort: (day) => `D${day}`,
    phases: {
      DAY: 'Day',
      DUSK: 'Dusk',
      NIGHT: 'Night',
      DAWN: 'Dawn',
    },
    resources: {
      snow: 'Snow',
      ice: 'Ice',
      wood: 'Wood',
      fish: 'Fish',
    },
    structures: {
      snow_wall: 'Snow Wall',
      ice_block: 'Ice Block',
      campfire: 'Campfire',
      ice_hole: 'Ice Hole',
    },
    buildDock: {
      show: 'Build',
      hide: 'Hide Build',
      act: 'Act',
      hand: 'Hand',
      wall: 'Wall',
      ice: 'Ice',
      fire: 'Fire',
      hole: 'Hole',
      eat: 'Eat',
      sit: 'Sit',
      stand: 'Stand',
      warm: 'Warm',
      costSnow: (n) => `${n}S`,
      costIce: (n) => `${n}I`,
      costWood: (n) => `${n}W`,
    },
    actions: {
      act: 'Act',
      place: 'Place',
      reel: 'Reel!',
      hit: 'Hit',
      pull: 'Pull',
      fish: 'Fish',
      stoke: 'Stoke',
      warm: 'Warm',
      stand: 'Stand',
      gather: 'Gather',
      sit: 'Sit',
      build: 'Build',
      remove: 'Remove',
    },
    prompts: {
      place: (label) => `Tap ice to place ${label}`,
      reel: 'Tap Reel to catch fish!',
      hit: 'Snowman nearby — tap Hit!',
      waitingBite: 'Waiting for a bite…',
      iceHoleNearby: 'Ice hole nearby',
      stoke: 'Stoke fire (1 Wood)',
      gather: (resource) => `Gather ${resource}`,
    },
    banners: {
      dayStart: (day) => `Day ${day} — Build your camp before night`,
      nightSurvived: (day) => `Day ${day} — Night survived (+2 Wood, +3 Snow)`,
      nightFall: (day) => `Winter Night ${day} — Snowmen approach`,
      dawnMelt: 'Dawn — Snowmen are melting',
      bossIncoming: 'Frost King has arrived!',
    },
    controls: {
      moveLabel: 'MOVE',
      joystickAria: 'Movement joystick',
      attackLabel: 'ATK',
      attackAria: 'Swing pickaxe attack',
      openGuideAria: 'Open controls guide',
      languageAria: 'Change language',
      muteAria: 'Mute audio',
      unmuteAria: 'Unmute audio',
      pauseAria: 'Pause game',
      resumeAria: 'Resume game',
      rotateLeftAria: 'Rotate camera left',
      rotateRightAria: 'Rotate camera right',
      zoomInAria: 'Zoom in',
      zoomOutAria: 'Zoom out',
      rotateWallLabel: 'Rotate',
      rotateWallAria: 'Rotate wall direction',
      takeFireLabel: 'Take Fire',
      torchLabel: 'Torch',
      torchAria: 'Take fire torch from campfire',
      cancelBuildAria: 'Cancel placement',
      removeAria: 'Remove nearby structure',
      removeLabel: 'Remove',
      nightInAria: (sec) => `${sec} seconds until night`,
      defendLeftAria: (sec) => `${sec} seconds left to defend`,
    },
    pause: {
      title: 'Paused',
      hint: 'Drag sky or ice to rotate 360° around camp.',
      resume: 'Resume Game',
      roadmap: 'Level Roadmap',
    },
    settings: {
      title: 'Settings',
      openAria: 'Open settings',
      audio: 'Sound',
      audioOn: 'On',
      audioOff: 'Muted',
      language: 'Language',
      guide: 'Controls Guide',
      roadmap: 'Level Roadmap',
      restart: 'Restart Level',
      resume: 'Resume Game',
      cameraHint: 'Drag lake to rotate 360° · Pinch to zoom',
    },
    roadmap: {
      button: 'Levels',
      title: 'Expedition Roadmap',
      subtitle: 'Clear each camp to unlock the next frozen region and tougher snowmen.',
      levelShort: (id) => `L${id}`,
      locked: 'Locked',
      play: 'Play',
      replay: 'Replay',
      closeAria: 'Close roadmap',
      goalNights: (n) => `${n} ${n === 1 ? 'night' : 'nights'}`,
      starFish: (n) => `${n} fish`,
      starMelts: (n) => `${n} snowmen`,
      difficulty: {
        easy: 'Calm',
        medium: 'Chilly',
        hard: 'Harsh',
        extreme: 'Severe',
        boss: 'Boss',
      },
      levels: {
        lake: {
          name: 'Frosthole Lake',
          desc: 'Cozy starter yurt camp with campfire, fishing hole, and mild snowmen.',
        },
        ridge: {
          name: 'Windcarved Ridge',
          desc: 'Violet twilight valley with corner walls and faster glacier snowmen.',
        },
        glacier: {
          name: 'Blue Glacier Basin',
          desc: 'Exposed dual-hole ice outpost facing Glacier Brutes and arctic wolves.',
        },
        pass: {
          name: 'Crimson Aurora Pass',
          desc: 'Two-campfire stronghold under red aurora against snowmen and wolf packs.',
        },
        summit: {
          name: 'Frost King Summit',
          desc: 'Minimal camp with zero walls — survive wolves, the blizzard, and the Frost King!',
        },
      },
    },
    levelComplete: {
      title: 'Camp Cleared!',
      allClearedTitle: 'Iceland Conquered!',
      unlockedNext: (nextId) => `Level ${nextId} unlocked on the roadmap.`,
      allClearedSubtitle: 'You survived every winter camp and defeated the Frost King!',
      nextLevel: 'Next Level',
      roadmap: 'Roadmap',
      replay: 'Replay Level',
    },
    gameOver: {
      title: 'Camp Went Cold',
      defaultReason: 'The winter night claimed your campfire.',
      reasons: {
        froze: 'The winter night froze your camp.',
        tent: 'The snowmen collapsed your camp tent.',
        snowmen: 'Overwhelmed by frost snowmen.',
        wolves: 'Taken down by a pack of arctic wolves.',
      },
      nightsSurvived: 'Nights Survived',
      fishCaught: 'Fish Caught',
      blocksBuilt: 'Walls & Fires Built',
      snowmenStopped: 'Snowmen Stopped',
      playAgain: 'Play Again',
      roadmap: 'Roadmap',
    },
    tour: {
      stepOf: (step, total) => `Step ${step} of ${total}`,
      skip: 'Skip',
      skipAria: 'Skip guide',
      back: 'Back',
      next: 'Next',
      gotIt: 'Got It',
      goToStepAria: (step) => `Go to step ${step}`,
      steps: {
        joystick: {
          title: 'Move Your Camper',
          body: 'Drag the thumb stick to walk across the frozen lake. Movement always follows whichever direction your camera is facing.',
          hint: 'Keyboard: WASD or Arrow keys',
        },
        actions: {
          title: 'Attack & Smart Action',
          body: 'Use the orange button to fish, reel in bites, gather snow/ice/wood, or warm up. Tap the pickaxe button anytime to swing at snowmen or nodes.',
          hint: 'Keyboard: Space or E',
        },
        camera: {
          title: 'Rotate 360° & Zoom',
          body: 'Drag anywhere on the lake or sky to orbit all the way around camp. Pinch with two fingers to zoom closer or pull back.',
          hint: 'Mouse wheel zooms · Drag rotates',
        },
        build: {
          title: 'Build Camp & Eat Fish',
          body: 'Pick Wall, Ice, Fire, or Hole to place fortifications in front of you. Tap the same button again to exit build mode, or tap Eat to restore health and warmth.',
          hint: 'Keyboard: 1–5 to build · Q eat · C sit',
        },
        status: {
          title: 'Survive the Winter Night',
          body: 'Stay near your tent or campfire to keep Warmth high. When night falls, snowmen approach from all sides—hold them off until dawn!',
          hint: 'Pause, sound, language, and this guide live in Settings',
        },
      },
    },
  },

  ar: {
    appTitle: 'مخيم حفرة الجليد',
    worldAria: 'عالم مخيم حفرة الجليد ثلاثي الأبعاد',
    titleSubtitle: 'مخيم ثلاثي الأبعاد على بحيرة متجمدة. ابنِ جدران الثلج، اصطد السمك تحت الجليد، وانجُ من رجال الثلج.',
    playNow: 'ابدأ اللعب',
    titleHint: 'العصا للتحرك · اسحب للدوران 360° · قرّب بإصبعين',
    character: {
      chooseLabel: 'اختر شخصيتك',
      man: 'رجل',
      woman: 'امرأة',
    },
    campStatus: {
      warm: 'دفء',
      sheltered: 'مأوى',
    },
    bestPrefix: 'الأفضل',
    bestRecordPrefix: 'أفضل رقم',
    nightSingular: 'ليلة',
    nightPlural: 'ليالٍ',
    fishCount: (n) => `${n} سمك`,
    dayShort: (day) => `ي${day}`,
    phases: {
      DAY: 'نهار',
      DUSK: 'غسق',
      NIGHT: 'ليل',
      DAWN: 'فجر',
    },
    resources: {
      snow: 'ثلج',
      ice: 'جليد',
      wood: 'خشب',
      fish: 'سمك',
    },
    structures: {
      snow_wall: 'جدار ثلج',
      ice_block: 'مكعب جليد',
      campfire: 'نار مخيم',
      ice_hole: 'حفرة صيد',
    },
    buildDock: {
      show: 'بناء',
      hide: 'إخفاء البناء',
      act: 'تفاعل',
      hand: 'يد',
      wall: 'جدار',
      ice: 'جليد',
      fire: 'نار',
      hole: 'حفرة',
      eat: 'أكل',
      sit: 'جلوس',
      stand: 'وقوف',
      warm: 'دفء',
      costSnow: (n) => `${n}ث`,
      costIce: (n) => `${n}ج`,
      costWood: (n) => `${n}خ`,
    },
    actions: {
      act: 'تفاعل',
      place: 'وضع',
      reel: 'اسحب!',
      hit: 'ضرب',
      pull: 'رفع',
      fish: 'صيد',
      stoke: 'إشعال',
      warm: 'تدفئة',
      stand: 'وقوف',
      gather: 'جمع',
      sit: 'جلوس',
      build: 'بناء',
      remove: 'إزالة',
    },
    prompts: {
      place: (label) => `اضغط على الجليد لوضع ${label}`,
      reel: 'اضغط اسحب لصيد السمكة!',
      hit: 'رجل ثلج قريب — اضغط ضرب!',
      waitingBite: 'بانتظار التقاط الطُعم…',
      iceHoleNearby: 'حفرة صيد قريبة',
      stoke: 'أضف خشباً للنار (1 خشب)',
      gather: (resource) => `جمع ${resource}`,
    },
    banners: {
      dayStart: (day) => `اليوم ${day} — جهّز مخيمك قبل حلول الليل`,
      nightSurvived: (day) => `اليوم ${day} — نجوت من الليل (+2 خشب، +3 ثلج)`,
      nightFall: (day) => `ليلة الشتاء ${day} — رجال الثلج يقتربون`,
      dawnMelt: 'الفجر — رجال الثلج يذوبون',
      bossIncoming: 'وصل ملك الصقيع!',
    },
    controls: {
      moveLabel: 'تحرك',
      joystickAria: 'عصا التحكم بالحركة',
      attackLabel: 'هجوم',
      attackAria: 'ضربة بالفأس الجليدي',
      openGuideAria: 'فتح دليل التحكم',
      languageAria: 'تغيير اللغة',
      muteAria: 'كتم الصوت',
      unmuteAria: 'تشغيل الصوت',
      pauseAria: 'إيقاف مؤقت',
      resumeAria: 'متابعة اللعب',
      rotateLeftAria: 'تدوير الكاميرا يساراً',
      rotateRightAria: 'تدوير الكاميرا يميناً',
      zoomInAria: 'تكبير',
      zoomOutAria: 'تصغير',
      rotateWallLabel: 'تدوير',
      rotateWallAria: 'تدوير اتجاه الجدار',
      takeFireLabel: 'خذ ناراً',
      torchLabel: 'شعلة',
      torchAria: 'خذ شعلة نار من المخيم',
      cancelBuildAria: 'إلغاء البناء',
      removeAria: 'إزالة البناء القريب',
      removeLabel: 'إزالة',
      nightInAria: (sec) => `${sec} ثانية حتى حلول الليل`,
      defendLeftAria: (sec) => `${sec} ثانية متبقية للدفاع`,
    },
    pause: {
      title: 'إيقاف مؤقت',
      hint: 'اسحب السماء أو الجليد للدوران 360° حول المخيم.',
      resume: 'متابعة اللعب',
      roadmap: 'خارطة المراحل',
    },
    settings: {
      title: 'الإعدادات',
      openAria: 'فتح الإعدادات',
      audio: 'الصوت',
      audioOn: 'مفعّل',
      audioOff: 'مكتوم',
      language: 'اللغة',
      guide: 'دليل التحكم',
      roadmap: 'خارطة المراحل',
      restart: 'إعادة المرحلة',
      resume: 'متابعة اللعب',
      cameraHint: 'اسحب البحيرة للدوران 360° · قرّب بإصبعين',
    },
    roadmap: {
      button: 'المراحل',
      title: 'خارطة الرحلة',
      subtitle: 'أكمل كل مخيم لفتح المنطقة التالية ورجال ثلج أقوى.',
      levelShort: (id) => `م${id}`,
      locked: 'مغلق',
      play: 'العب',
      replay: 'إعادة',
      closeAria: 'إغلاق خارطة المراحل',
      goalNights: (n) => `${n} ${n === 1 ? 'ليلة' : 'ليالٍ'}`,
      starFish: (n) => `${n} سمك`,
      starMelts: (n) => `${n} رجال ثلج`,
      difficulty: {
        easy: 'هادئ',
        medium: 'بارد',
        hard: 'قاسٍ',
        extreme: 'شديد',
        boss: 'زعيم',
      },
      levels: {
        lake: {
          name: 'بحيرة حفرة الجليد',
          desc: 'مخيم خيمة دافئ للمبتدئين مع نار وحفرة صيد ورجال ثلج عاديين.',
        },
        ridge: {
          name: 'سلسلة الرياح المتجمدة',
          desc: 'وادي شفق بنفسجي بجدران زاوية ورجال ثلج أسرع.',
        },
        glacier: {
          name: 'حوض الجليد الأزرق',
          desc: 'مخيم مكشوف بحفرتَي صيد في مواجهة عمالقة الجليد والذئاب القطبية.',
        },
        pass: {
          name: 'ممر الشفق القرمزي',
          desc: 'حصن بنارَي مخيم تحت الشفق الأحمر ضد رجال الثلج وقطعان الذئاب.',
        },
        summit: {
          name: 'قمة ملك الصقيع',
          desc: 'مخيم بلا جدران — اصمد أمام الذئاب والعاصفة وملك الصقيع!',
        },
      },
    },
    levelComplete: {
      title: 'اكتمل المخيم!',
      allClearedTitle: 'انتصرت على الشتاء!',
      unlockedNext: (nextId) => `تم فتح المرحلة ${nextId} في خارطة المراحل.`,
      allClearedSubtitle: 'نجوت من جميع المخيمات وهزمت ملك الصقيع!',
      nextLevel: 'المرحلة التالية',
      roadmap: 'المراحل',
      replay: 'إعادة المرحلة',
    },
    gameOver: {
      title: 'تجمّد المخيم',
      defaultReason: 'ليلة الشتاء أطفأت نار مخيمك.',
      reasons: {
        froze: 'ليلة الشتاء جمّدت مخيمك.',
        tent: 'دمّر رجال الثلج خيمة مخيمك.',
        snowmen: 'حاصرك رجال الثلج الجليديون.',
        wolves: 'هجم عليك قطيع من الذئاب القطبية.',
      },
      nightsSurvived: 'الليالي التي نجوت منها',
      fishCaught: 'الأسماك المصطادة',
      blocksBuilt: 'الجدران والنيران',
      snowmenStopped: 'رجال الثلج الموقوفون',
      playAgain: 'العب مجدداً',
      roadmap: 'المراحل',
    },
    tour: {
      stepOf: (step, total) => `خطوة ${step} من ${total}`,
      skip: 'تخطي',
      skipAria: 'تخطي الدليل',
      back: 'السابق',
      next: 'التالي',
      gotIt: 'فهمت',
      goToStepAria: (step) => `الانتقال إلى الخطوة ${step}`,
      steps: {
        joystick: {
          title: 'تحريك الشخصية',
          body: 'اسحب عصا الإبهام للمشي فوق البحيرة المتجمدة. تتبع الحركة دائماً الاتجاه الذي تواجهه الكاميرا.',
          hint: 'لوحة المفاتيح: WASD أو الأسهم',
        },
        actions: {
          title: 'الهجوم والزر الذكي',
          body: 'استخدم الزر البرتقالي للصيد وسحب السمك وجمع الثلج والجليد والخشب أو التدفئة. واضغط زر الفأس لمهاجمة رجال الثلج أو الموارد.',
          hint: 'لوحة المفاتيح: Space أو E',
        },
        camera: {
          title: 'الدوران 360° والتقريب',
          body: 'اسحب في أي مكان على البحيرة أو السماء للدوران حول المخيم بالكامل. قرّب أو أبعد بإصبعين.',
          hint: 'عجلة الفأرة للتقريب · السحب للدوران',
        },
        build: {
          title: 'البناء وأكل السمك',
          body: 'اختر جدار أو جليد أو نار أو حفرة لوضعها أمامك. اضغط نفس الزر مجدداً لإلغاء وضع البناء، أو اضغط أكل لاستعادة الصحة والدفء.',
          hint: 'لوحة المفاتيح: 1–5 للبناء · Q للأكل · C للجلوس',
        },
        status: {
          title: 'النجاة من ليلة الشتاء',
          body: 'ابقَ قرب الخيمة أو النار للحفاظ على الدفء. عند حلول الليل يقترب رجال الثلج من كل الجهات — صمد حتى الفجر!',
          hint: 'الإيقاف المؤقت والصوت واللغة والدليل داخل الإعدادات',
        },
      },
    },
  },

  fa: {
    appTitle: 'کمپ حفره یخ',
    worldAria: 'دنیای سه‌بعدی کمپ حفره یخ',
    titleSubtitle: 'یک کمپ سه‌بعدی روی دریاچه یخ‌زده. دیوار برفی بسازید، از زیر یخ ماهی بگیرید و از دست آدم‌برفی‌ها جان سالم به در ببرید.',
    playNow: 'شروع بازی',
    titleHint: 'جوی‌استیک برای حرکت · کشیدن برای چرخش 360° · زوم با دو انگشت',
    character: {
      chooseLabel: 'شخصیت خود را انتخاب کنید',
      man: 'مرد',
      woman: 'زن',
    },
    campStatus: {
      warm: 'گرم',
      sheltered: 'پناهگاه',
    },
    bestPrefix: 'بهترین',
    bestRecordPrefix: 'بهترین رکورد',
    nightSingular: 'شب',
    nightPlural: 'شب',
    fishCount: (n) => `${n} ماهی`,
    dayShort: (day) => `ر${day}`,
    phases: {
      DAY: 'روز',
      DUSK: 'غروب',
      NIGHT: 'شب',
      DAWN: 'سپیده‌دم',
    },
    resources: {
      snow: 'برف',
      ice: 'یخ',
      wood: 'چوب',
      fish: 'ماهی',
    },
    structures: {
      snow_wall: 'دیوار برفی',
      ice_block: 'بلوک یخ',
      campfire: 'آتش کمپ',
      ice_hole: 'حفره ماهیگیری',
    },
    buildDock: {
      show: 'ساخت',
      hide: 'بستن ساخت',
      act: 'کنش',
      hand: 'دست',
      wall: 'دیوار',
      ice: 'یخ',
      fire: 'آتش',
      hole: 'حفره',
      eat: 'خوردن',
      sit: 'نشستن',
      stand: 'ایستادن',
      warm: 'گرما',
      costSnow: (n) => `${n}ب`,
      costIce: (n) => `${n}ی`,
      costWood: (n) => `${n}چ`,
    },
    actions: {
      act: 'کنش',
      place: 'قرار دادن',
      reel: 'بکش!',
      hit: 'ضربه',
      pull: 'کشیدن',
      fish: 'ماهیگیری',
      stoke: 'هیزم',
      warm: 'گرما',
      stand: 'ایستادن',
      gather: 'جمع‌آوری',
      sit: 'نشستن',
      build: 'ساختن',
      remove: 'حذف',
    },
    prompts: {
      place: (label) => `برای ساخت ${label} روی یخ بزنید`,
      reel: 'برای گرفتن ماهی دکمه بکش را بزنید!',
      hit: 'آدم‌برفی نزدیک است — ضربه بزنید!',
      waitingBite: 'در انتظار به قلاب افتادن…',
      iceHoleNearby: 'حفره ماهیگیری نزدیک است',
      stoke: 'افزودن چوب به آتش (1 چوب)',
      gather: (resource) => `جمع‌آوری ${resource}`,
    },
    banners: {
      dayStart: (day) => `روز ${day} — کمپ را پیش از شب آماده کنید`,
      nightSurvived: (day) => `روز ${day} — از شب جان سالم بردید (+2 چوب، +3 برف)`,
      nightFall: (day) => `شب زمستانی ${day} — آدم‌برفی‌ها نزدیک می‌شوند`,
      dawnMelt: 'سپیده‌دم — آدم‌برفی‌ها آب می‌شوند',
      bossIncoming: 'پادشاه یخبندان وارد شد!',
    },
    controls: {
      moveLabel: 'حرکت',
      joystickAria: 'جوی‌استیک حرکت',
      attackLabel: 'حمله',
      attackAria: 'ضربه با کلنگ یخی',
      openGuideAria: 'باز کردن راهنمای کنترل‌ها',
      languageAria: 'تغییر زبان',
      muteAria: 'قطع صدا',
      unmuteAria: 'وصل صدا',
      pauseAria: 'توقف بازی',
      resumeAria: 'ادامه بازی',
      rotateLeftAria: 'چرخش دوربین به چپ',
      rotateRightAria: 'چرخش دوربین به راست',
      zoomInAria: 'بزرگ‌نمایی',
      zoomOutAria: 'کوچک‌نمایی',
      rotateWallLabel: 'چرخش',
      rotateWallAria: 'چرخش جهت دیوار',
      takeFireLabel: 'برداشت آتش',
      torchLabel: 'مشعل',
      torchAria: 'برداشتن مشعل آتش از کمپ',
      cancelBuildAria: 'لغو ساخت',
      removeAria: 'حذف سازه نزدیک',
      removeLabel: 'حذف',
      nightInAria: (sec) => `${sec} ثانیه تا شب`,
      defendLeftAria: (sec) => `${sec} ثانیه تا پایان شب`,
    },
    pause: {
      title: 'توقف بازی',
      hint: 'آسمان یا یخ را بکشید تا 360° دور کمپ بچرخید.',
      resume: 'ادامه بازی',
      roadmap: 'نقشه مراحل',
    },
    settings: {
      title: 'تنظیمات',
      openAria: 'باز کردن تنظیمات',
      audio: 'صدا',
      audioOn: 'روشن',
      audioOff: 'بی‌صدا',
      language: 'زبان',
      guide: 'راهنمای کنترل‌ها',
      roadmap: 'نقشه مراحل',
      restart: 'شروع مجدد مرحله',
      resume: 'ادامه بازی',
      cameraHint: 'دریاچه را بکشید تا 360° بچرخید · با دو انگشت زوم کنید',
    },
    roadmap: {
      button: 'مراحل',
      title: 'نقشه مسیر مراحل',
      subtitle: 'هر کمپ را پشت سر بگذارید تا منطقه بعدی و آدم‌برفی‌های سخت‌تر باز شوند.',
      levelShort: (id) => `م${id}`,
      locked: 'قفل',
      play: 'شروع',
      replay: 'تکرار',
      closeAria: 'بستن نقشه مراحل',
      goalNights: (n) => `${n} شب`,
      starFish: (n) => `${n} ماهی`,
      starMelts: (n) => `${n} آدم‌برفی`,
      difficulty: {
        easy: 'آرام',
        medium: 'سرد',
        hard: 'سخت',
        extreme: 'شدید',
        boss: 'باس',
      },
      levels: {
        lake: {
          name: 'دریاچه حفره یخ',
          desc: 'کمپ دنج و ساده با چادر، آتش، حفره ماهیگیری و آدم‌برفی‌های معمولی.',
        },
        ridge: {
          name: 'یال بادخیز',
          desc: 'دره‌ای با گرگ‌ومیش بنفش، دیوارهای گوشه‌ای و آدم‌برفی‌های سریع‌تر.',
        },
        glacier: {
          name: 'حوضه یخچال آبی',
          desc: 'کمپ باز با دو حفره ماهیگیری در برابر آدم‌برفی‌های غول‌پیکر و گرگ‌های قطبی.',
        },
        pass: {
          name: 'گذرگاه شفق سرخ',
          desc: 'دژ دوآتشه زیر شفق قرمز در برابر آدم‌برفی‌ها و گله گرگ‌ها.',
        },
        summit: {
          name: 'قله پادشاه یخبندان',
          desc: 'کمپ بدون دیوار — در برابر گرگ‌ها، کولاک و پادشاه یخبندان دوام بیاورید!',
        },
      },
    },
    levelComplete: {
      title: 'مرحله کامل شد!',
      allClearedTitle: 'بر زمستان پیروز شدید!',
      unlockedNext: (nextId) => `مرحله ${nextId} در نقشه مراحل باز شد.`,
      allClearedSubtitle: 'در همه کمپ‌ها دوام آوردید و پادشاه یخبندان را شکست دادید!',
      nextLevel: 'مرحله بعدی',
      roadmap: 'مراحل',
      replay: 'تکرار مرحله',
    },
    gameOver: {
      title: 'کمپ یخ زد',
      defaultReason: 'شب زمستانی آتش کمپ شما را خاموش کرد.',
      reasons: {
        froze: 'سرمای شب زمستانی کمپ شما را منجمد کرد.',
        tent: 'آدم‌برفی‌ها چادر کمپ شما را خراب کردند.',
        snowmen: 'توسط آدم‌برفی‌ها محاصره شدید.',
        wolves: 'توسط گله گرگ‌های قطبی شکست خوردید.',
      },
      nightsSurvived: 'شب‌های دوام آورده',
      fishCaught: 'ماهی‌های صید شده',
      blocksBuilt: 'دیوارها و آتش‌ها',
      snowmenStopped: 'آدم‌برفی‌های متوقف‌شده',
      playAgain: 'بازی دوباره',
      roadmap: 'مراحل',
    },
    tour: {
      stepOf: (step, total) => `مرحله ${step} از ${total}`,
      skip: 'رد کردن',
      skipAria: 'رد کردن راهنما',
      back: 'قبلی',
      next: 'بعدی',
      gotIt: 'متوجه شدم',
      goToStepAria: (step) => `رفتن به مرحله ${step}`,
      steps: {
        joystick: {
          title: 'حرکت شخصیت',
          body: 'برای راه رفتن روی دریاچه یخ‌زده، جوی‌استیک را بکشید. جهت حرکت همیشه بر اساس زاویه فعلی دوربین است.',
          hint: 'کیبورد: WASD یا کلیدهای جهت',
        },
        actions: {
          title: 'حمله و دکمه هوشمند',
          body: 'از دکمه نارنجی برای ماهیگیری، جمع‌آوری برف/یخ/چوب یا گرم شدن استفاده کنید. دکمه کلنگ همیشه برای حمله به آدم‌برفی یا منابع آماده است.',
          hint: 'کیبورد: Space یا E',
        },
        camera: {
          title: 'چرخش 360° و زوم',
          body: 'هر جای دریاچه یا آسمان را بکشید تا دور کمپ بچرخید. با دو انگشت هم می‌توانید زوم کنید یا دور شوید.',
          hint: 'چرخ ماوس زوم · کشیدن چرخش',
        },
        build: {
          title: 'ساخت کمپ و خوردن ماهی',
          body: 'دیوار، یخ، آتش یا حفره را انتخاب کنید و جلوی خود بسازید. برای خروج از حالت ساخت دوباره همان دکمه را بزنید یا برای جان و گرما ماهی بخورید.',
          hint: 'کیبورد: 1–5 ساخت · Q خوردن · C نشستن',
        },
        status: {
          title: 'دوام آوردن در شب زمستان',
          body: 'نزدیک چادر یا آتش بمانید تا گرما بالا بماند. با فرا رسیدن شب، آدم‌برفی‌ها از همه طرف می‌آیند — تا سپیده‌دم مقاومت کنید!',
          hint: 'توقف، صدا، زبان و این راهنما در تنظیمات هستند',
        },
      },
    },
  },
};

export function formatNightCount(lang: Language, n: number): string {
  const t = TRANSLATIONS[lang];
  return `${n} ${n === 1 ? t.nightSingular : t.nightPlural}`;
}
