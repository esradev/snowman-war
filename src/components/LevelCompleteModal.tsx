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

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', dur: '3.6s', color: '#ffd15c', size: 'h-3 w-1.5' },
  { left: '16%', delay: '0.4s', dur: '4.1s', color: '#62f2ba', size: 'h-2.5 w-2.5 rounded-full' },
  { left: '25%', delay: '0.9s', dur: '3.8s', color: '#ff9b54', size: 'h-3 w-1.5' },
  { left: '34%', delay: '0.2s', dur: '4.4s', color: '#7de3ff', size: 'h-2.5 w-2' },
  { left: '43%', delay: '1.1s', dur: '3.7s', color: '#ffd15c', size: 'h-2.5 w-2.5 rounded-full' },
  { left: '54%', delay: '0.5s', dur: '4.2s', color: '#62f2ba', size: 'h-3 w-1.5' },
  { left: '63%', delay: '0.15s', dur: '3.9s', color: '#ff85a2', size: 'h-2.5 w-2' },
  { left: '72%', delay: '0.8s', dur: '4.5s', color: '#ffd15c', size: 'h-3 w-1.5' },
  { left: '81%', delay: '0.35s', dur: '3.7s', color: '#7de3ff', size: 'h-2.5 w-2.5 rounded-full' },
  { left: '90%', delay: '1.0s', dur: '4.0s', color: '#ff9b54', size: 'h-3 w-1.5' },
  { left: '12%', delay: '1.7s', dur: '4.3s', color: '#ffe599', size: 'h-2 w-2 rounded-full' },
  { left: '68%', delay: '1.9s', dur: '3.9s', color: '#62f2ba', size: 'h-2.5 w-1.5' },
];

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
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="animate-outcome-backdrop fixed inset-0 z-20 flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#071925]/70 via-[#071622]/78 to-[#061019]/88 px-4 backdrop-blur-[2px]"
    >
      {/* Floating celebration confetti particles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {CONFETTI_PIECES.map((p, idx) => (
          <span
            key={idx}
            className={`animate-confetti absolute -top-4 ${p.size}`}
            style={{
              left: p.left,
              backgroundColor: p.color,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>

      <div className="animate-outcome-win animate-win-glow relative flex w-full max-w-sm flex-col items-center rounded-2xl border border-[#ffd15c]/40 bg-[#0d1f2d]/95 p-7 text-center">
        {/* Warm golden top sheen */}
        <div
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#ffd15c]/80 to-transparent"
          aria-hidden="true"
        />

        <div className="animate-trophy-float flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ffd15c]/40 bg-gradient-to-br from-[#2a4a5e] to-[#132938] text-[#ffd15c] shadow-[0_0_24px_rgba(255,209,92,0.3)]">
          <Trophy className="h-7 w-7" />
        </div>

        <h2
          className="animate-stat-reveal mt-3.5 font-display text-2xl font-bold tracking-tight text-[#fff4d4] sm:text-3xl"
          style={{ animationDelay: '0.18s' }}
        >
          {hasNext ? t.levelComplete.title : t.levelComplete.allClearedTitle}
        </h2>
        <p
          className="animate-stat-reveal mt-1 text-xs text-[#9ec2d4] sm:text-sm"
          style={{ animationDelay: '0.26s' }}
        >
          {hasNext ? t.levelComplete.unlockedNext(levelId + 1) : t.levelComplete.allClearedSubtitle}
        </p>

        {/* Staggered popping Stars */}
        <div className="mt-4 flex items-center justify-center gap-3">
          {[1, 2, 3].map((idx) => {
            const earned = idx <= stars;
            return (
              <Star
                key={idx}
                className={
                  earned
                    ? 'animate-star-pop h-9 w-9 fill-[#ffc845] text-[#ffc845] drop-shadow-[0_0_12px_rgba(255,200,69,0.65)]'
                    : 'h-8 w-8 text-[#2b485c]'
                }
                style={earned ? { animationDelay: `${0.32 + idx * 0.16}s` } : undefined}
              />
            );
          })}
        </div>

        {/* Summary Stats */}
        <div
          className="animate-stat-reveal mt-5 grid w-full grid-cols-3 gap-2 border-y border-[#1f3746] py-3.5 text-center"
          style={{ animationDelay: '0.55s' }}
        >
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

        <div
          className="animate-stat-reveal mt-5 flex w-full flex-col gap-2"
          style={{ animationDelay: '0.68s' }}
        >
          {hasNext && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f09638] to-[#ffc24d] px-6 py-2.5 text-sm font-semibold text-[#131920] shadow-[0_6px_20px_rgba(240,150,56,0.35)] transition-transform hover:brightness-105 active:scale-[0.98]"
            >
              <span>{t.levelComplete.nextLevel}</span>
              <NextArrow className="h-4 w-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2f5166] bg-[#132938] px-3 text-xs font-semibold text-[#dceef7] transition-colors hover:bg-[#19364a]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#8fd9f7]" />
              {t.levelComplete.roadmap}
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2f5166] bg-[#132938] px-3 text-xs font-semibold text-[#dceef7] transition-colors hover:bg-[#19364a]"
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
