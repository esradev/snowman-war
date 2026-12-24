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
    <div dir={dir} className="fixed inset-0 z-20 flex items-center justify-center bg-[#061019]/82 px-4">
      <div className="flex w-full max-w-sm flex-col items-center rounded-xl border border-[#2a4658] bg-[#0d1f2b] p-7 text-center shadow-2xl">
        <Snowflake className="h-7 w-7 text-[#8cd9f5]" />
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#eef6fa]">
          {t.gameOver.title}
        </h2>
        <p className="mt-1.5 text-sm text-[#9ec0d2]">
          {reasonText}
        </p>

        <div className="mt-6 grid w-full grid-cols-2 gap-y-4 border-y border-[#1f3746] py-4 text-center">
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

        <div className="mt-3 text-xs text-[#7ea1b5] tabular-nums">
          {t.bestRecordPrefix}: {formatNightCount(lang, stats.bestNights)} · {t.fishCount(stats.bestFish)}
        </div>

        <div className="mt-5 flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="w-full cursor-pointer rounded-lg bg-[#e88a36] px-6 py-2.5 text-sm font-semibold text-[#131920] transition-colors hover:bg-[#f59c4a] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd9a3]"
          >
            {t.gameOver.playAgain}
          </button>
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2f5166] bg-[#132938] px-6 py-2.5 text-xs font-semibold text-[#dceef7] hover:bg-[#19364a]"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#8fd9f7]" />
            {t.gameOver.roadmap}
          </button>
        </div>
      </div>
    </div>
  );
}
