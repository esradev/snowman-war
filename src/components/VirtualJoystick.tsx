import { useCallback, useEffect, useRef, useState } from 'react';

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
  label?: string;
  ariaLabel?: string;
}

const MAX_RADIUS = 34;

export function VirtualJoystick({
  onChange,
  label = 'MOVE',
  ariaLabel = 'Movement joystick',
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChangeRef.current(0, 0);
  }, []);

  // Ensure movement always stops if the browser loses focus or switches apps mid-drag
  useEffect(() => {
    const handleBlur = () => {
      if (pointerIdRef.current !== null) resetStick();
    };
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleBlur);
      if (pointerIdRef.current !== null) onChangeRef.current(0, 0);
    };
  }, [resetStick]);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onChangeRef.current(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic/unsupported capture errors on older mobile WebViews
    }
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release errors
    }
    resetStick();
  };

  const mag = Math.hypot(knob.x, knob.y) / MAX_RADIUS;
  const angleDeg = (Math.atan2(knob.y, knob.x) * 180) / Math.PI;

  return (
    <div
      ref={baseRef}
      data-tour="joystick"
      role="application"
      aria-label={ariaLabel}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={resetStick}
      className={`pointer-events-auto relative flex h-[110px] w-[110px] touch-none select-none items-center justify-center rounded-full border backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-150 ${
        active
          ? 'border-[#ffd082]/70 bg-[#0b1822]/40 shadow-[0_0_24px_rgba(245,169,66,0.22),inset_0_0_16px_rgba(255,208,130,0.08)]'
          : 'border-white/20 bg-[#0b1822]/22 shadow-[0_4px_16px_rgba(0,0,0,0.18)]'
      }`}
    >
      {/* Crisp minimal directional ring & arrow indicator */}
      <svg
        viewBox="0 0 110 110"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <circle
          cx="55"
          cy="55"
          r="44"
          fill="none"
          stroke={active ? 'rgba(255, 208, 130, 0.34)' : 'rgba(255, 255, 255, 0.14)'}
          strokeWidth="1.2"
        />
        {/* Active directional arc that tracks thumb smoothly */}
        {active && mag > 0.12 && (
          <g transform={`rotate(${angleDeg + 90} 55 55)`}>
            <path
              d="M 35 12 A 47 47 0 0 1 75 12"
              fill="none"
              stroke="rgba(255, 208, 130, 0.92)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        )}
        {/* Minimal cardinal ticks */}
        <path d="M55 9 L51.5 14.5 L58.5 14.5 Z" fill={active && knob.y < -8 ? '#ffd082' : 'rgba(255, 255, 255, 0.32)'} />
        <path d="M55 101 L51.5 95.5 L58.5 95.5 Z" fill={active && knob.y > 8 ? '#ffd082' : 'rgba(255, 255, 255, 0.32)'} />
        <path d="M9 55 L14.5 51.5 L14.5 58.5 Z" fill={active && knob.x < -8 ? '#ffd082' : 'rgba(255, 255, 255, 0.32)'} />
        <path d="M101 55 L95.5 51.5 L95.5 58.5 Z" fill={active && knob.x > 8 ? '#ffd082' : 'rgba(255, 255, 255, 0.32)'} />
      </svg>

      {/* Responsive thumb puck (instant tracking while pressed, smooth spring snap on release) */}
      <div
        className={`pointer-events-none relative flex h-11 w-11 items-center justify-center rounded-full border will-change-transform ${
          active
            ? 'border-[#fff1d0]/95 bg-[#eb923b]/88 shadow-[0_3px_14px_rgba(235,146,59,0.48)]'
            : 'border-white/35 bg-white/22 transition-transform duration-150 ease-out'
        }`}
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0) scale(${active ? 1.06 : 1})`,
        }}
      >
        <div
          className={`h-3.5 w-3.5 rounded-full transition-colors duration-100 ${
            active ? 'bg-[#fff7e3]' : 'bg-white/55'
          }`}
        />
      </div>

      {!active && (
        <span className="pointer-events-none absolute bottom-3 text-[8.5px] font-semibold tracking-wider text-white/48">
          {label}
        </span>
      )}
    </div>
  );
}
