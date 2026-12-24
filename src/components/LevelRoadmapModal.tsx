import { Check, Fish, Lock, Map as MapIcon, Moon, Play, Snowflake, Star, X } from 'lucide-react';
import { TRANSLATIONS, isRtl, type Language } from '../game/i18n';
import { LEVELS, type LevelProgress } from '../game/levels';

interface LevelRoadmapModalProps {
  lang: Language;
  currentLevelId: number;
  progress: LevelProgress;
  onSelectLevel: (levelId: number) => void;
  onPlayLevel: (levelId: number) => void;
  onClose: () => void;
}

const DIFF_KEYS: Record<number, 'easy' | 'medium' | 'hard' | 'extreme' | 'boss'> = {
  1: 'easy',
  2: 'medium',
  3: 'hard',
  4: 'extreme',
  5: 'boss',
};

export function LevelRoadmapModal({
  lang,
  currentLevelId,
  progress,
  onSelectLevel,
  onPlayLevel,
  onClose,
}: LevelRoadmapModalProps) {
  const t = TRANSLATIONS[lang];
  const dir = isRtl(lang) ? 'rtl' : 'ltr';

  return (
    <div dir={dir} className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#061019]/84 px-3 py-4 pt-safe pb-safe">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#2d4e62] bg-[#0d1f2d] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#1d3647] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#163245] text-[#8fd9f7]">
              <MapIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-[#eef6fa]">
                {t.roadmap.title}
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-[#94b8cc]">
                {t.roadmap.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.roadmap.closeAria}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#8cb1c4] hover:bg-[#173245] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Connected Expedition Trail */}
        <div className="overflow-y-auto px-4 py-4">
          <div className="relative flex flex-col gap-3">
            {/* Vertical connecting trail line */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-6 bottom-6 w-0.5 bg-[#234154] ${
                dir === 'rtl' ? 'right-[23px]' : 'left-[23px]'
              }`}
            />

            {LEVELS.map((level) => {
              const unlocked = level.id <= progress.highestUnlocked;
              const stars = progress.starsByLevel[level.id] ?? 0;
              const completed = stars > 0;
              const isSelected = currentLevelId === level.id;
              const lvText = t.roadmap.levels[level.key];
              const diffLabel = t.roadmap.difficulty[DIFF_KEYS[level.id]];

              return (
                <div
                  key={level.id}
                  onClick={() => unlocked && onSelectLevel(level.id)}
                  className={`relative flex items-start gap-3 rounded-2xl border p-3 transition-colors ${
                    unlocked ? 'cursor-pointer' : 'opacity-65'
                  } ${
                    isSelected && unlocked
                      ? 'border-[#e89f48] bg-[#142c3d]'
                      : unlocked
                        ? 'border-[#274659] bg-[#102432] hover:border-[#3e6d88]'
                        : 'border-[#1d3444] bg-[#0b1a24]'
                  }`}
                >
                  {/* Node marker */}
                  <div
                    className="relative z-10 flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border-2 text-xs font-bold shadow-md"
                    style={{
                      borderColor: unlocked ? level.accentHex : '#2c4657',
                      backgroundColor: completed ? level.accentHex : unlocked ? '#132a3a' : '#0f202c',
                      color: completed ? '#0d1922' : unlocked ? level.accentHex : '#648396',
                    }}
                  >
                    {!unlocked ? (
                      <Lock className="h-4 w-4" />
                    ) : completed ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <span className="font-mono text-sm">{level.id}</span>
                    )}
                  </div>

                  {/* Level info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#eef6fa]">
                          {lvText.name}
                        </span>
                        <span
                          className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'rgba(255,255,255,0.08)',
                            color: unlocked ? level.accentHex : '#7191a3',
                          }}
                        >
                          {diffLabel}
                        </span>
                      </div>

                      {/* 3-star indicator */}
                      <div className="flex shrink-0 items-center gap-0.5">
                        {[1, 2, 3].map((idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx <= stars ? 'fill-[#ffc845] text-[#ffc845]' : 'text-[#2e4b5e]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-1 text-[11px] leading-snug text-[#9fc2d4]">
                      {lvText.desc}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 text-[10px] font-mono text-[#8eb6cc] tabular-nums">
                        <span className="flex items-center gap-1">
                          <Moon className="h-3 w-3 text-[#99d8f7]" />
                          {t.roadmap.goalNights(level.targetNights)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Fish className="h-3 w-3 text-[#99f0c8]" />
                          {t.roadmap.starFish(level.starFishGoal)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Snowflake className="h-3 w-3 text-[#cbeeff]" />
                          {t.roadmap.starMelts(level.starMeltGoal)}
                        </span>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayLevel(level.id);
                          }}
                          className="flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[#e88a36] px-3 text-xs font-semibold text-[#131920] hover:bg-[#f59c4a] active:scale-95"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          {completed ? t.roadmap.replay : t.roadmap.play}
                        </button>
                      ) : (
                        <span className="text-[10px] font-medium text-[#648396]">
                          {t.roadmap.locked}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
