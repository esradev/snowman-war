import { Map as MapIcon, Snowflake } from 'lucide-react';
import { TRANSLATIONS, formatNightCount, isRtl, type GameOverReasonKey, type Language } from '../game/i18n';
import type { Stats } from '../game/types';

interface GameOverModalProps {
  lang: Language;
  reasonKey: GameOverReasonKey | null;
  stats: Stats;
  onRestart: () => void;
  onOpenRoadmap: () => void;
}

const FROST_MOTES = [
  { left: '10%', delay: '0s', dur: '4.8s', size: 'h-2 w-2' },
  { left: '22%', delay: '0.7s', dur: '5.5s', size: 'h-1.5 w-1.5' },
  { left: '38%', delay: '1.3s', dur: '4.4s', size: 'h-2 w-2' },
  { left: '52%', delay: '0.3s', dur: '5.8s', size: 'h-1.5 w-1.5' },
  { left: '67%', delay: '1.1s', dur: '4.9s', size: 'h-2.5 w-2.5' },
  { left: '80%', delay: '0.5s', dur: '5.2s', size: 'h-1.5 w-1.5' },
  { left: '91%', delay: '1.5s', dur: '4.6s', size: 'h-2 w-2' },
];

export function GameOverModal({
  lang,
  reasonKey,
  stats,
  onRestart,
  onOpenRoadmap,
}: GameOverModalProps) {
  const t = TRANSLATIONS[lang];
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const reasonText = reasonKey ? t.gameOver.reasons[reasonKey] : t.gameOver.defaultReason;

  return (
    <div
      dir={dir}
      className="animate-outcome-backdrop fixed inset-0 z-20 flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#040c14]/78 via-[#05101a]/86 to-[#040a12]/92 px-4 backdrop-blur-[2px]"
    >
      {/* Subtle drifting frost flakes */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {FROST_MOTES.map((f, idx) => (
          <span
            key={idx}
            className={`animate-confetti absolute -top-4 rounded-full bg-[#b9ebff]/55 ${f.size}`}
            style={{
              left: f.left,
              animationDelay: f.delay,
              animationDuration: f.dur,
            }}
          />
        ))}
      </div>

      {/* Frosty vignette edge */}
      <div
        className="pointer-events-none fixed inset-0 shadow-[inset_0_0_120px_rgba(92,168,214,0.22)]"
        aria-hidden="true"
      />

      <div className="animate-outcome-lose animate-lose-glow relative flex w-full max-w-sm flex-col items-center rounded-2xl border border-[#4f84a3]/45 bg-[#0c1b27]/95 p-7 text-center">
        <div
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#8cd9f5]/70 to-transparent"
          aria-hidden="true"
        />

        <div className="animate-frost-float flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8cd9f5]/30 bg-gradient-to-br from-[#173347] to-[#0a1924] text-[#8cd9f5] shadow-[0_0_24px_rgba(140,217,245,0.24)]">
          <Snowflake className="h-7 w-7" />
        </div>

        <h2
          className="animate-stat-reveal mt-3.5 font-display text-3xl font-bold tracking-tight text-[#e3f3fa]"
          style={{ animationDelay: '0.18s' }}
        >
          {t.gameOver.title}
        </h2>
        <p
          className="animate-stat-reveal mt-1.5 text-sm text-[#9ec0d2]"
          style={{ animationDelay: '0.28s' }}
        >
          {reasonText}
        </p>

        <div
          className="animate-stat-reveal mt-6 grid w-full grid-cols-2 gap-y-4 border-y border-[#1f3746] py-4 text-center"
          style={{ animationDelay: '0.42s' }}
        >
          <div>
            <div className="font-mono text-2xl font-semibold text-[#f5b459] tabular-nums">
              {stats.nightsSurvived}
            </div>
            <div className="mt-0.5 text-[11px] text-[#8db1c4]">{t.gameOver.nightsSurvived}</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-[#92e2fa] tabular-nums">
              {stats.fishCaught}
            </div>
            <div className="mt-0.5 text-[11px] text-[#8db1c4]">{t.gameOver.fishCaught}</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-[#d7e8f0] tabular-nums">
              {stats.blocksBuilt}
            </div>
            <div className="mt-0.5 text-[11px] text-[#8db1c4]">{t.gameOver.blocksBuilt}</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-[#b8f0cf] tabular-nums">
              {stats.snowmenMelted}
            </div>
            <div className="mt-0.5 text-[11px] text-[#8db1c4]">{t.gameOver.snowmenStopped}</div>
          </div>
        </div>

        <div
          className="animate-stat-reveal mt-3 text-xs text-[#7ea1b5] tabular-nums"
          style={{ animationDelay: '0.52s' }}
        >
          {t.bestRecordPrefix}: {formatNightCount(lang, stats.bestNights)} · {t.fishCount(stats.bestFish)}
        </div>

        <div
          className="animate-stat-reveal mt-5 flex w-full flex-col gap-2"
          style={{ animationDelay: '0.6s' }}
        >
          <button
            type="button"
            onClick={onRestart}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#e88a36] to-[#f5a74a] px-6 py-2.5 text-sm font-semibold text-[#131920] shadow-[0_6px_20px_rgba(232,138,54,0.3)] transition-transform hover:brightness-105 active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd9a3]"
          >
            {t.gameOver.playAgain}
          </button>
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2f5166] bg-[#132938] px-6 py-2.5 text-xs font-semibold text-[#dceef7] transition-colors hover:bg-[#19364a]"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#8fd9f7]" />
            {t.gameOver.roadmap}
          </button>
        </div>
      </div>
    </div>
  );
}
