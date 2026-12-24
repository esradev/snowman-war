import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
  label?: string;
  ariaLabel?: string;
}

const MAX_RADIUS = 36;

export function VirtualJoystick({
  onChange,
  label = 'MOVE',
  ariaLabel = 'Movement joystick',
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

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
    onChange(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  const mag = Math.hypot(knob.x, knob.y) / MAX_RADIUS;
  const angleDeg = (Math.atan2(knob.y, knob.x) * 180) / Math.PI;

  return (
    <div
      ref={baseRef}
      data-tour="joystick"
      role="application"
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`pointer-events-auto relative flex h-[112px] w-[112px] touch-none select-none items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
        active
          ? 'border-[#f5b96e]/55 bg-[#0b1822]/32 shadow-[0_0_20px_rgba(232,138,54,0.18)]'
          : 'border-white/18 bg-white/8'
      }`}
    >
      {/* Subtle outer directional arc pointing toward thumb angle */}
      <svg
        viewBox="0 0 112 112"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <circle
          cx="56"
          cy="56"
          r="46"
          fill="none"
          stroke={active ? 'rgba(245, 185, 110, 0.28)' : 'rgba(255, 255, 255, 0.12)'}
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        {active && mag > 0.15 && (
          <g transform={`rotate(${angleDeg + 90} 56 56)`}>
            <path
              d="M 38 11 A 48 48 0 0 1 74 11"
              fill="none"
              stroke="rgba(255, 208, 130, 0.85)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>
        )}
        {/* Subtle directional chevrons */}
        <path d="M56 11 L52 17 L60 17 Z" fill={active && knob.y < -8 ? '#ffd082' : 'rgba(255, 255, 255, 0.28)'} />
        <path d="M56 101 L52 95 L60 95 Z" fill={active && knob.y > 8 ? '#ffd082' : 'rgba(255, 255, 255, 0.28)'} />
        <path d="M11 56 L17 52 L17 60 Z" fill={active && knob.x < -8 ? '#ffd082' : 'rgba(255, 255, 255, 0.28)'} />
        <path d="M101 56 L95 52 L95 60 Z" fill={active && knob.x > 8 ? '#ffd082' : 'rgba(255, 255, 255, 0.28)'} />
      </svg>

      {/* Thumb knob */}
      <div
        className={`pointer-events-none relative flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
          active
            ? 'border-[#ffe1ad]/85 bg-[#e88a36]/75 shadow-[0_4px_14px_rgba(232,138,54,0.35)]'
            : 'border-white/28 bg-white/18'
        }`}
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      >
        <div
          className={`h-3.5 w-3.5 rounded-full ${
            active ? 'bg-[#fff2d6]/90' : 'bg-white/35'
          }`}
        />
      </div>

      {!active && (
        <span className="pointer-events-none absolute bottom-3.5 text-[9px] font-semibold tracking-wide text-white/45">
          {label}
        </span>
      )}
    </div>
  );
}
