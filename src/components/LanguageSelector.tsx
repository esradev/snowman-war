import { Check, Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, type Language } from '../game/i18n';

interface LanguageSelectorProps {
  current: Language | null;
  onSelect: (lang: Language) => void;
}

export function LanguageSelector({ current, onSelect }: LanguageSelectorProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#06111b]/82 px-5 pt-safe pb-safe">
      <div className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-[#2f5266] bg-[#0d1f2d] p-6 text-center shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#163144] text-[#8fd9f7]">
          <Globe className="h-5 w-5" />
        </div>

        <h2 className="mt-3.5 font-display text-xl font-bold tracking-tight text-[#eef6fa]">
          Choose Language
        </h2>
        <p className="mt-1 text-xs text-[#9ec2d4]" dir="rtl">
          اختر اللغة · انتخاب زبان
        </p>

        <div className="mt-5 flex w-full flex-col gap-2.5">
          {LANGUAGE_OPTIONS.map((opt) => {
            const selected = current === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                dir={opt.dir}
                onClick={() => onSelect(opt.id)}
                className={`flex min-h-[56px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-start transition-transform active:scale-[0.98] ${
                  selected
                    ? 'border-[#f5b462] bg-[#e88a36] text-[#121920] shadow-[0_6px_20px_rgba(232,138,54,0.28)]'
                    : 'border-[#2b4a5e] bg-[#122838] text-[#eaf4f8] hover:border-[#4b7a96] hover:bg-[#173347]'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-base font-semibold leading-tight">{opt.nativeLabel}</span>
                  <span
                    className={`mt-0.5 text-[11px] leading-tight ${
                      selected ? 'text-[#2e2012]/90' : 'text-[#92b8cc]'
                    }`}
                  >
                    {opt.hint}
                  </span>
                </div>

                {selected ? (
                  <Check className="h-5 w-5 shrink-0" />
                ) : (
                  <span className="font-mono text-xs font-semibold text-[#7ca4ba]">
                    {opt.shortCode}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
