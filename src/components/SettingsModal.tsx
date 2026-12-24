import {
  Globe,
  HelpCircle,
  Map as MapIcon,
  Play,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, TRANSLATIONS, isRtl, type Language } from '../game/i18n';

interface SettingsModalProps {
  lang: Language;
  muted: boolean;
  onSelectLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onOpenRoadmap: () => void;
  onRestart: () => void;
  onResume: () => void;
}

export function SettingsModal({
  lang,
  muted,
  onSelectLanguage,
  onToggleMute,
  onOpenGuide,
  onOpenRoadmap,
  onRestart,
  onResume,
}: SettingsModalProps) {
  const t = TRANSLATIONS[lang];
  const dir = isRtl(lang) ? 'rtl' : 'ltr';

  return (
    <div dir={dir} className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#061019]/80 px-4 pt-safe pb-safe">
      <div className="flex w-full max-w-xs flex-col gap-4 rounded-2xl border border-[#2d4e62] bg-[#0d1f2d] p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#1d3647] pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-4.5 w-4.5 text-[#8fd9f7]" />
            <h2 className="font-display text-lg font-bold text-[#eef6fa]">
              {t.settings.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onResume}
            aria-label={t.controls.resumeAria}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#8cb1c4] hover:bg-[#173245] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sound Toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-xl border border-[#274659] bg-[#122736] px-3.5 text-sm font-medium text-[#e6f3f8] hover:bg-[#183447] active:scale-[0.99]"
        >
          <span className="flex items-center gap-2.5">
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#9ab4c4]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#8fd9f7]" />
            )}
            <span>{t.settings.audio}</span>
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
              muted
                ? 'bg-[#1c3342] text-[#8ca8ba]'
                : 'bg-[#1b4a5e] text-[#9ee8ff]'
            }`}
          >
            {muted ? t.settings.audioOff : t.settings.audioOn}
          </span>
        </button>

        {/* Inline Language Switch */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5 px-0.5 text-xs font-medium text-[#95b8cc]">
            <Globe className="h-3.5 w-3.5 text-[#8fd9f7]" />
            <span>{t.settings.language}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = opt.id === lang;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectLanguage(opt.id)}
                  className={`flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border text-xs font-semibold transition-colors active:scale-95 ${
                    active
                      ? 'border-[#f5b462] bg-[#e88a36] text-[#121920]'
                      : 'border-[#274659] bg-[#122736] text-[#cfe4ef] hover:bg-[#183447]'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Utility Actions */}
        <div className="grid grid-cols-1 gap-2 border-t border-[#1d3647] pt-3">
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#274659] bg-[#122736] px-3 text-xs font-semibold text-[#dceef7] hover:bg-[#183447]"
          >
            <HelpCircle className="h-4 w-4 text-[#f5b459]" />
            <span>{t.settings.guide}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#274659] bg-[#122736] px-2.5 text-xs font-semibold text-[#dceef7] hover:bg-[#183447]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#8fd9f7]" />
              <span>{t.settings.roadmap}</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#274659] bg-[#122736] px-2.5 text-xs font-semibold text-[#dceef7] hover:bg-[#183447]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#f0a28d]" />
              <span>{t.settings.restart}</span>
            </button>
          </div>
        </div>

        {/* Camera gesture hint */}
        <div className="text-center text-[10px] text-[#83a8bd]">
          {t.settings.cameraHint}
        </div>

        {/* Primary Resume */}
        <button
          type="button"
          onClick={onResume}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e88a36] px-6 py-2.5 text-sm font-semibold text-[#131920] hover:bg-[#f59c4a] active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>{t.settings.resume}</span>
        </button>
      </div>
    </div>
  );
}
