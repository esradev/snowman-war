import { ArrowLeft, ArrowRight, Map as MapIcon, RotateCcw, Star, Trophy } from 'lucide-react';
import { TRANSLATIONS, isRtl, type Language } from '../game/i18n';
import type { Stats } from '../game/types';

interface LevelCompleteModalProps {
  lang: Language;
  levelId: number;
  stars: number;
  hasNext: boolean;
  stats: Stats;
  onNextLevel: () => void;
  onReplay: () => void;
  onOpenRoadmap: () => void;
}

export function LevelCompleteModal({
  lang,
  levelId,
  stars,
  hasNext,
  stats,
  onNextLevel,
  onReplay,
  onOpenRoadmap,
}: LevelCompleteModalProps) {
  const t = TRANSLATIONS[lang];
  const rtl = isRtl(lang);
  const NextArrow = rtl ? ArrowLeft : ArrowRight;

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-20 flex items-center justify-center bg-[#061019]/82 px-4">
      <div className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-[#3a6278] bg-[#0d1f2d] p-7 text-center shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#18384a] text-[#ffd15c]">
          <Trophy className="h-6 w-6" />
        </div>

        <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#eef6fa] sm:text-3xl">
          {hasNext ? t.levelComplete.title : t.levelComplete.allClearedTitle}
        </h2>
        <p className="mt-1 text-xs text-[#9ec2d4] sm:text-sm">
          {hasNext ? t.levelComplete.unlockedNext(levelId + 1) : t.levelComplete.allClearedSubtitle}
        </p>

        {/* Earned Stars */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={`h-8 w-8 transition-transform ${
                idx <= stars
                  ? 'scale-110 fill-[#ffc845] text-[#ffc845]'
                  : 'text-[#2b485c]'
              }`}
            />
          ))}
        </div>

        {/* Summary Stats */}
        <div className="mt-5 grid w-full grid-cols-3 gap-2 border-y border-[#1f3746] py-3.5 text-center">
          <div>
            <div className="font-mono text-xl font-semibold text-[#92e2fa] tabular-nums">
              {stats.fishCaught}
            </div>
            <div className="mt-0.5 text-[10px] text-[#8db1c4]">{t.gameOver.fishCaught}</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold text-[#d7e8f0] tabular-nums">
              {stats.blocksBuilt}
            </div>
            <div className="mt-0.5 text-[10px] text-[#8db1c4]">{t.gameOver.blocksBuilt}</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold text-[#b8f0cf] tabular-nums">
              {stats.snowmenMelted}
            </div>
            <div className="mt-0.5 text-[10px] text-[#8db1c4]">{t.gameOver.snowmenStopped}</div>
          </div>
        </div>

        <div className="mt-5 flex w-full flex-col gap-2">
          {hasNext && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#e88a36] px-6 py-2.5 text-sm font-semibold text-[#131920] hover:bg-[#f59c4a] active:scale-[0.98]"
            >
              <span>{t.levelComplete.nextLevel}</span>
              <NextArrow className="h-4 w-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2f5166] bg-[#132938] px-3 text-xs font-semibold text-[#dceef7] hover:bg-[#19364a]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#8fd9f7]" />
              {t.levelComplete.roadmap}
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2f5166] bg-[#132938] px-3 text-xs font-semibold text-[#dceef7] hover:bg-[#19364a]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#f5b459]" />
              {t.levelComplete.replay}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
