import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Hammer,
  Move,
  Swords,
  X,
} from 'lucide-react';
import { TRANSLATIONS, isRtl, type Language } from '../game/i18n';

export const TOUR_DONE_KEY = 'frosthole_tour_done_v1';

type TourTargetKey = 'joystick' | 'actions' | 'camera' | 'build' | 'status';

const TOUR_ITEMS: Array<{ target: TourTargetKey; icon: React.ReactNode }> = [
  { target: 'joystick', icon: <Move className="h-4 w-4 text-[#f5b459]" /> },
  { target: 'actions', icon: <Swords className="h-4 w-4 text-[#ff937d]" /> },
  { target: 'camera', icon: <Compass className="h-4 w-4 text-[#8ce0ff]" /> },
  { target: 'build', icon: <Hammer className="h-4 w-4 text-[#9ff0c2]" /> },
  { target: 'status', icon: <Flame className="h-4 w-4 text-[#ffd266]" /> },
];

interface GameTourProps {
  lang: Language;
  open: boolean;
  onClose: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function GameTour({ lang, open, onClose }: GameTourProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [spot, setSpot] = useState<Rect | null>(null);
  const t = TRANSLATIONS[lang];
  const rtl = isRtl(lang);

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return;
    }

    const updateSpot = () => {
      const targetKey = TOUR_ITEMS[stepIdx]?.target;
      if (!targetKey) return;
      const el = document.querySelector(`[data-tour="${targetKey}"]`);
      if (!el) {
        setSpot(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const pad = 8;
      setSpot({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: r.width + pad * 2,
        height: r.height + pad * 2,
      });
    };

    updateSpot();
    const timer = window.setTimeout(updateSpot, 60);
    window.addEventListener('resize', updateSpot);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', updateSpot);
    };
  }, [open, stepIdx]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onClose();
      } else if (e.code === 'ArrowRight' || e.code === 'Enter') {
        e.preventDefault();
        if (stepIdx < TOUR_ITEMS.length - 1) setStepIdx((i) => i + 1);
        else onClose();
      } else if (e.code === 'ArrowLeft') {
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, stepIdx, onClose]);

  if (!open) return null;

  const item = TOUR_ITEMS[stepIdx];
  const stepText = t.tour.steps[item.target];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_ITEMS.length - 1;

  // Position the instruction card cleanly away from the spotlighted control
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const spotCenterY = spot ? spot.top + spot.height / 2 : vh * 0.5;
  const placeCardBelow = spotCenterY < vh * 0.45;
  const cardWidth = Math.min(340, vw - 28);

  const BackIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center">
      {/* Spotlight cutout using crisp box-shadow scrim (zero backdrop-filter over WebGL!) */}
      {spot ? (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-[#f5b158] transition-all duration-200"
          style={{
            top: `${spot.top}px`,
            left: `${spot.left}px`,
            width: `${spot.width}px`,
            height: `${spot.height}px`,
            boxShadow: '0 0 0 9999px rgba(5, 13, 22, 0.72), 0 0 22px rgba(245, 177, 88, 0.45)',
          }}
        />
      ) : (
        <div className="pointer-events-none fixed inset-0 bg-[#050d16]/72" />
      )}

      {/* Floating Tour Card */}
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        className="fixed left-1/2 -translate-x-1/2 rounded-2xl border border-[#315266] bg-[#0e202d] p-4 shadow-2xl transition-all duration-200"
        style={{
          width: `${cardWidth}px`,
          top: spot
            ? placeCardBelow
              ? `${Math.min(vh - 220, spot.top + spot.height + 14)}px`
              : `${Math.max(18, spot.top - 216)}px`
            : `${Math.max(24, vh * 0.5 - 110)}px`,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#163042]">
              {item.icon}
            </span>
            <div>
              <h3 className="font-display text-base font-bold leading-tight text-[#eef6fa]">
                {stepText.title}
              </h3>
              <div className="font-mono text-[11px] text-[#7fa4b8] tabular-nums">
                {t.tour.stepOf(stepIdx + 1, TOUR_ITEMS.length)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.tour.skipAria}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#89aec2] hover:bg-[#193547] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#cfe3ed]">
          {stepText.body}
        </p>

        <div className="mt-2 text-[11px] text-[#92b8cc]">
          {stepText.hint}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#1e3848] pt-3">
          {/* Step dots */}
          <div className="flex items-center gap-1.5">
            {TOUR_ITEMS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={t.tour.goToStepAria(i + 1)}
                onClick={() => setStepIdx(i)}
                className={`h-2 cursor-pointer rounded-full transition-all ${
                  i === stepIdx ? 'w-5 bg-[#e88a36]' : 'w-2 bg-[#2d4c5e] hover:bg-[#497087]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!isFirst ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="flex h-9 cursor-pointer items-center gap-0.5 rounded-xl border border-[#2d4d61] px-2.5 text-xs font-medium text-[#cfe3ed] hover:bg-[#173142]"
              >
                <BackIcon className="h-3.5 w-3.5" />
                {t.tour.back}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 cursor-pointer rounded-xl px-2.5 text-xs font-medium text-[#8cb1c4] hover:text-[#dceef7]"
              >
                {t.tour.skip}
              </button>
            )}

            <button
              type="button"
              onClick={() => (isLast ? onClose() : setStepIdx((i) => i + 1))}
              className="flex h-9 cursor-pointer items-center gap-0.5 rounded-xl bg-[#e88a36] px-3.5 text-xs font-semibold text-[#121920] hover:bg-[#f59c4a] active:scale-95"
            >
              {isLast ? t.tour.gotIt : t.tour.next}
              {!isLast && <NextIcon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
