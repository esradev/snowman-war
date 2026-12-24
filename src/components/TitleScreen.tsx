import { Globe, Map as MapIcon } from 'lucide-react';
import { LANGUAGE_OPTIONS, TRANSLATIONS, formatNightCount, isRtl, type Language } from '../game/i18n';
import { getLevelConfig } from '../game/levels';
import type { CharacterGender, Stats } from '../game/types';

interface TitleScreenProps {
  lang: Language;
  currentLevelId: number;
  character: CharacterGender;
  stats: Stats;
  onSelectCharacter: (gender: CharacterGender) => void;
  onStart: () => void;
  onOpenRoadmap: () => void;
  onOpenLanguage: () => void;
}

function CamperPortrait({ gender }: { gender: CharacterGender }) {
  if (gender === 'woman') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
        <circle cx="18" cy="18" r="17" fill="#163442" stroke="#458a9e" strokeWidth="1.5" />
        {/* Teal parka shoulders */}
        <path d="M7 33c1.5-6.5 5.2-9 11-9s9.5 2.5 11 9" fill="#2a7688" />
        {/* White fur hem */}
        <path d="M11 26.5c2.2 1.8 11.8 1.8 14 0" stroke="#f4ede2" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        {/* Gold scarf */}
        <path d="M12.5 23.5c2.5 1.7 8.5 1.7 11 0" stroke="#e8a83e" strokeWidth="3" strokeLinecap="round" fill="none" />
        {/* Side braid */}
        <circle cx="11.5" cy="21" r="2.2" fill="#4e2f1e" />
        <circle cx="11" cy="24.2" r="1.9" fill="#4e2f1e" />
        {/* Face */}
        <circle cx="18" cy="16.5" r="6.2" fill="#f2c9a6" />
        {/* Bangs */}
        <path d="M12.5 14.5c1.5-2.8 7-3.2 11 0-.6-1.5-2-3.4-5.5-3.4-3 0-4.8 1.6-5.5 3.4z" fill="#4e2f1e" />
        {/* Eyes & cheeks */}
        <circle cx="15.8" cy="16.8" r="0.9" fill="#1a1d22" />
        <circle cx="20.2" cy="16.8" r="0.9" fill="#1a1d22" />
        <ellipse cx="14.3" cy="18.3" rx="1.1" ry="0.65" fill="#e68b8b" opacity="0.7" />
        <ellipse cx="21.7" cy="18.3" rx="1.1" ry="0.65" fill="#e68b8b" opacity="0.7" />
        {/* Burgundy beanie */}
        <path d="M11.6 13.4c.5-4.4 3.2-6.5 6.4-6.5s5.9 2.1 6.4 6.5z" fill="#a3394f" />
        <rect x="11.2" y="12.2" width="13.6" height="2.4" rx="1.2" fill="#f4ede2" />
        <circle cx="18" cy="6.2" r="2.2" fill="#a3394f" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
      <circle cx="18" cy="18" r="17" fill="#1f2d38" stroke="#c97e3e" strokeWidth="1.5" />
      {/* Ochre parka shoulders */}
      <path d="M6.5 33c1.5-6.8 5.5-9.2 11.5-9.2s10 2.4 11.5 9.2" fill="#9f6b3e" />
      {/* White fur placket */}
      <path d="M18 24.5v8.5" stroke="#f4ede2" strokeWidth="2.4" strokeLinecap="round" />
      {/* Crimson scarf */}
      <path d="M12 23.5c2.8 1.8 9.2 1.8 12 0" stroke="#a32f2f" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      {/* Face */}
      <circle cx="18" cy="16.5" r="6.3" fill="#e9be94" />
      {/* Beard */}
      <path d="M12.1 17.5c.4 3.8 3.1 5.8 5.9 5.8s5.5-2 5.9-5.8c-1.4 1.3-3.5 1.8-5.9 1.8s-4.5-.5-5.9-1.8z" fill="#3d281a" />
      {/* Eyes & brows */}
      <path d="M14.3 15h2.5M19.2 15h2.5" stroke="#3d281a" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="15.7" cy="16.7" r="0.9" fill="#1a1d22" />
      <circle cx="20.3" cy="16.7" r="0.9" fill="#1a1d22" />
      {/* Burnt orange beanie */}
      <path d="M11.6 13.4c.5-4.4 3.2-6.5 6.4-6.5s5.9 2.1 6.4 6.5z" fill="#d96b27" />
      <rect x="11.2" y="12.2" width="13.6" height="2.4" rx="1.2" fill="#f4ede2" />
      <circle cx="18" cy="6.2" r="2.2" fill="#f4ede2" />
    </svg>
  );
}

export function TitleScreen({
  lang,
  currentLevelId,
  character,
  stats,
  onSelectCharacter,
  onStart,
  onOpenRoadmap,
  onOpenLanguage,
}: TitleScreenProps) {
  const t = TRANSLATIONS[lang];
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const langMeta = LANGUAGE_OPTIONS.find((o) => o.id === lang);
  const lv = getLevelConfig(currentLevelId);
  const lvName = t.roadmap.levels[lv.key].name;

  return (
    <div dir={dir} className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-between">
      {/* Contrast scrim overlay so typography stays crisp over bright ice & night sky while revealing the live 3D camp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(5, 14, 22, 0.88) 0%, rgba(7, 19, 30, 0.56) 28%, rgba(6, 16, 26, 0.24) 52%, rgba(5, 13, 21, 0.84) 78%, rgba(4, 10, 17, 0.94) 100%)',
        }}
      />

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-5 pt-safe pb-safe sm:px-6">
        {/* Top Utility Row */}
        <div className="pointer-events-auto flex w-full items-center justify-between pt-1">
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#35566b] bg-[#0b1822]/92 px-3 text-xs font-semibold text-[#dcecf5] transition-colors hover:bg-[#163042] active:scale-95"
          >
            <MapIcon className="h-4 w-4 text-[#f5b459]" />
            <span>{t.roadmap.button}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLanguage}
            aria-label={t.controls.languageAria}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#35566b] bg-[#0b1822]/92 px-3 text-xs font-semibold text-[#dcecf5] transition-colors hover:bg-[#163042] active:scale-95"
          >
            <Globe className="h-4 w-4 text-[#8cd8f5]" />
            <span className="font-mono">{langMeta?.shortCode ?? lang.toUpperCase()}</span>
          </button>
        </div>

        {/* Title Header Block */}
        <div className="mb-auto mt-3 flex max-w-md flex-col items-center text-center sm:mt-6">
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: lv.accentHex }}>
            <span className="font-mono">{t.roadmap.levelShort(lv.id)}</span>
            <span aria-hidden="true" className="text-[#698ca1]">·</span>
            <span>{lvName}</span>
          </div>

          <h1
            className="mt-1.5 font-display text-4xl font-bold tracking-tight text-[#f4f9fc] sm:text-6xl"
            style={{
              textShadow: '0 4px 20px rgba(2, 8, 14, 0.92)',
              textWrap: 'balance',
            }}
          >
            {t.appTitle}
          </h1>

          <p className="mt-2 max-w-xs text-xs font-medium leading-relaxed text-[#d2e6f0] sm:max-w-md sm:text-base">
            {t.titleSubtitle}
          </p>

          {stats.bestNights > 0 && (
            <div className="mt-2 flex items-center gap-2 text-xs font-medium text-[#edd4a6] tabular-nums">
              <span>
                {t.bestPrefix}: {formatNightCount(lang, stats.bestNights)}
              </span>
              <span aria-hidden="true" className="text-[#7e9bad]">·</span>
              <span>{t.fishCount(stats.bestFish)}</span>
            </div>
          )}
        </div>

        {/* Character Selector + Primary CTA */}
        <div className="pointer-events-auto mb-5 flex w-full max-w-xs flex-col items-center gap-3 sm:mb-9 sm:max-w-sm">
          <div className="flex w-full flex-col gap-1.5">
            <span className="text-center text-[11px] font-medium text-[#bdd6e3]">
              {t.character.chooseLabel}
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#2f5066] bg-[#0a1822]/92 p-1.5">
              {(['man', 'woman'] as const).map((g) => {
                const active = character === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onSelectCharacter(g)}
                    aria-pressed={active}
                    className={`flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors active:scale-[0.97] ${
                      active
                        ? 'border-[#f7be72] bg-[#e88a36] text-[#111922]'
                        : 'border-transparent bg-[#122634] text-[#d5e7f2] hover:bg-[#193548]'
                    }`}
                  >
                    <CamperPortrait gender={g} />
                    <span className="whitespace-nowrap">
                      {g === 'man' ? t.character.man : t.character.woman}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="min-h-[52px] w-full cursor-pointer rounded-2xl bg-[#e88a36] px-8 py-3 text-base font-semibold text-[#111922] shadow-[0_8px_28px_rgba(232,138,54,0.34)] transition-transform duration-150 hover:bg-[#f59c4a] active:scale-[0.97]"
          >
            {t.playNow}
          </button>

          <div className="text-center text-[11px] font-medium text-[#b5d0df]">
            {t.titleHint}
          </div>
        </div>
      </div>
    </div>
  );
}
