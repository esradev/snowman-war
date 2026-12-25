import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  Box,
  Check,
  CircleDot,
  Fish,
  Flame,
  Hammer,
  Hand,
  Heart,
  Home,
  Pickaxe,
  RotateCw,
  Settings,
  Shield,
  Sunrise,
  Trash2,
  X,
} from 'lucide-react';
import { TRANSLATIONS, isRtl, type Language } from '../game/i18n';
import { BUILD_RECIPES, canAfford, type HudSnapshot, type ToolId } from '../game/types';
import { VirtualJoystick } from './VirtualJoystick';

const PROMPT_COUNTS_KEY = 'frosthole_prompt_counts_v1';
const PROMPT_MAX_SHOWS: Record<string, number> = {
  waitingBite: 2,
  iceHoleNearby: 2,
  stoke: 2,
  hit: 2,
  gather: 3,
  place: 2,
  reel: 3,
};

function loadPromptCounts(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(PROMPT_COUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function savePromptCounts(counts: Record<string, number>): void {
  try {
    window.localStorage.setItem(PROMPT_COUNTS_KEY, JSON.stringify(counts));
  } catch {
    // ignore storage errors
  }
}

interface HudOverlayProps {
  lang: Language;
  hud: HudSnapshot;
  onSelectTool: (tool: ToolId) => void;
  onTogglePause: () => void;
  onPrimaryAction: () => void;
  onAttack: () => void;
  onRotateWall: () => void;
  onToggleTorch: () => void;
  onRemoveNearest: () => void;
  onOpenSettings: () => void;
  onMoveVector: (x: number, y: number) => void;
}

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function HudOverlay({
  lang,
  hud,
  onSelectTool,
  onPrimaryAction,
  onAttack,
  onRotateWall,
  onToggleTorch,
  onRemoveNearest,
  onOpenSettings,
  onMoveVector,
}: HudOverlayProps) {
  const t = TRANSLATIONS[lang];
  const dir = isRtl(lang) ? 'rtl' : 'ltr';

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const warmthPct = Math.max(0, Math.min(100, (hud.warmth / hud.maxWarmth) * 100));
  const warmthLow = hud.warmth < 30;

  const isBite = hud.fishingBite;
  const isHit = hud.actionKey === 'hit';
  const isBuilding = hud.selectedTool !== 'act' && hud.selectedTool !== 'eat';
  const canRotateBuild = hud.selectedTool === 'snow_wall' || hud.selectedTool === 'ice_block';
  const actionText = t.actions[hud.actionKey];

  let bannerText: string | null = null;
  if (hud.bannerKey === 'dayStart') bannerText = t.banners.dayStart(hud.bannerDay);
  else if (hud.bannerKey === 'nightSurvived') bannerText = t.banners.nightSurvived(hud.bannerDay);
  else if (hud.bannerKey === 'nightFall') bannerText = t.banners.nightFall(hud.bannerDay);
  else if (hud.bannerKey === 'dawnMelt') bannerText = t.banners.dawnMelt;
  else if (hud.bannerKey === 'bossIncoming') bannerText = t.banners.bossIncoming;

  let promptText: string | null = null;
  if (hud.promptKey === 'place' && hud.promptBuildId) {
    promptText = t.prompts.place(t.structures[hud.promptBuildId]);
  } else if (hud.promptKey === 'reel') {
    promptText = t.prompts.reel;
  } else if (hud.promptKey === 'hit') {
    promptText = t.prompts.hit;
  } else if (hud.promptKey === 'waitingBite') {
    promptText = t.prompts.waitingBite;
  } else if (hud.promptKey === 'iceHoleNearby') {
    promptText = t.prompts.iceHoleNearby;
  } else if (hud.promptKey === 'stoke') {
    promptText = t.prompts.stoke;
  } else if (hud.promptKey === 'gather' && hud.promptResource) {
    promptText = t.prompts.gather(t.resources[hud.promptResource]);
  }

  // Show each advisor guide text only 2–3 times total, then stop advising once learned
  const promptKey = hud.promptKey ?? '';
  const promptSignature = promptText ? `${promptKey}-${hud.promptBuildId ?? ''}-${hud.promptResource ?? ''}` : '';
  const promptCountsRef = useRef<Record<string, number> | null>(null);
  if (promptCountsRef.current === null) {
    promptCountsRef.current = loadPromptCounts();
  }
  const lastCountedSigRef = useRef<string>('');
  const [visiblePromptSig, setVisiblePromptSig] = useState<string>('');
  useEffect(() => {
    if (!promptSignature || !promptKey) {
      lastCountedSigRef.current = '';
      setVisiblePromptSig('');
      return;
    }
    const counts = promptCountsRef.current!;
    const maxShows = PROMPT_MAX_SHOWS[promptKey] ?? 2;
    const isNewAppearance = lastCountedSigRef.current !== promptSignature;
    if (isNewAppearance) {
      const seen = counts[promptKey] ?? 0;
      if (seen >= maxShows) {
        lastCountedSigRef.current = promptSignature;
        setVisiblePromptSig('');
        return;
      }
      counts[promptKey] = seen + 1;
      savePromptCounts(counts);
      lastCountedSigRef.current = promptSignature;
    } else if (!visiblePromptSig) {
      return;
    }
    setVisiblePromptSig(promptSignature);
    const delayMs = promptKey === 'reel' ? 3600 : 2800;
    const timer = window.setTimeout(() => {
      setVisiblePromptSig((curr) => (curr === promptSignature ? '' : curr));
    }, delayMs);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptSignature, promptKey]);
  const shownPromptText = visiblePromptSig && visiblePromptSig === promptSignature ? promptText : null;

  // SVG ring math for attack cooldown / torch fuel indicator
  const ringR = 23;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * hud.attackCooldown;

  const toggleBuildTool = (tool: Exclude<ToolId, 'act' | 'eat'>) => {
    onSelectTool(hud.selectedTool === tool ? 'act' : tool);
  };

  const isNight = hud.phase === 'NIGHT';
  const isDusk = hud.phase === 'DUSK';
  const hasLight = hud.nearFire || hud.torchLit;
  const vignetteOpacity = isNight ? 1 : isDusk ? 0.55 : 0;
  const vignetteBg = isNight && !hasLight
    ? 'radial-gradient(circle at 50% 48%, rgba(2,6,14,0.06) 13%, rgba(2,5,12,0.72) 50%, rgba(1,3,8,0.94) 100%)'
    : 'radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 26%, rgba(3,7,14,0.42) 65%, rgba(2,4,10,0.74) 100%)';

  const torchPct = Math.max(0, Math.min(100, hud.torchFuel));
  const timerColor = isNight
    ? hud.phaseTimeLeft <= 10 || hud.activeSnowmen > 0
      ? 'text-[#ff9c87]'
      : 'text-[#9fd7f7]'
    : isDusk
      ? 'text-[#f59d45]'
      : hud.phase === 'DAWN'
        ? 'text-[#ffd996]'
        : 'text-[#f7cf6c]';
  const timerAria = isNight
    ? t.controls.defendLeftAria(hud.phaseTimeLeft)
    : t.controls.nightInAria(hud.phaseTimeLeft);

  return (
    <div dir={dir} className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-3 pt-safe pb-safe sm:px-4 sm:py-3">
      {/* Subtle radial night darkness vignette (no backdrop-filter for WebGL perf) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-700"
        style={{ background: vignetteBg, opacity: vignetteOpacity }}
      />

      {/* Little red directional arrows pointing to incoming snowmen during Night on Levels 1 & 2 */}
      {hud.snowmanPointers.map((ptr, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className="animate-arrow-pulse pointer-events-none fixed z-0"
          style={{ left: `${ptr.x}%`, top: `${ptr.y}%` }}
        >
          <div
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e02d33]/90 shadow-[0_0_14px_rgba(255,56,56,0.85)] ring-2 ring-[#ffb4b4]/90"
            style={{ transform: `rotate(${ptr.angleDeg}deg)` }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7H11M7 2.5L11.5 7L7 11.5" stroke="#fff5f5" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      ))}

      {/* Clean Camp Status Header + Single Settings Button */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          {/* Health, Warmth, Shelter/Fire cue, Level & Day Status */}
          <div
            data-tour="status"
            className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-[#315266] bg-[#0a1822]/92 px-3 py-1.5 shadow-[0_6px_20px_rgba(3,10,16,0.45)] sm:gap-3 sm:px-3.5 sm:py-2"
          >
            <div className="flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5 shrink-0 text-[#eb746a]" />
              <div className="flex flex-col gap-0.5">
                <span className="font-mono text-[11px] font-semibold leading-none text-[#f0f7fb] tabular-nums">
                  {hud.hp}
                </span>
                <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[#1a303f] sm:w-14">
                  <div className="h-full bg-[#eb746a]" style={{ width: `${hpPct}%` }} />
                </div>
              </div>
            </div>

            <div className="h-4 w-px bg-[#294659]" />

            <div className="flex items-center gap-1.5">
              <Flame className={`h-3.5 w-3.5 shrink-0 ${warmthLow ? 'text-[#7cd8ff]' : 'text-[#f5a942]'}`} />
              <div className="flex flex-col gap-0.5">
                <span className={`font-mono text-[11px] font-semibold leading-none tabular-nums ${warmthLow ? 'text-[#9ce2ff]' : 'text-[#f0f7fb]'}`}>
                  {hud.warmth}
                </span>
                <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[#1a303f] sm:w-14">
                  <div className={`h-full ${warmthLow ? 'bg-[#6dd4ff]' : 'bg-[#f5a942]'}`} style={{ width: `${warmthPct}%` }} />
                </div>
              </div>
            </div>

            <div className="h-4 w-px bg-[#294659]" />

            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#eaf4f8] sm:text-xs">
              <span className="font-mono font-semibold text-[#f5b459]">
                {t.roadmap.levelShort(hud.levelId)}
              </span>
              <span
                aria-label={timerAria}
                className={`rounded-md bg-[#122634] px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none tabular-nums ${timerColor}`}
              >
                {formatCountdown(hud.phaseTimeLeft)}
              </span>
              <span className="whitespace-nowrap tabular-nums">
                {hud.day}/{hud.targetNights}
              </span>
              {hud.sheltered && (
                <Home
                  className="hidden h-3.5 w-3.5 shrink-0 text-[#9ce3c6] sm:inline"
                  aria-label={t.campStatus.sheltered}
                />
              )}
              {hud.activeSnowmen > 0 && (
                <>
                  <span aria-hidden="true" className="hidden text-[#4c6c80] sm:inline">·</span>
                  <span className="font-mono text-[#9ee0ff] tabular-nums">{hud.activeSnowmen}</span>
                </>
              )}
            </div>
          </div>

          {/* Single Settings / Pause Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings.openAria}
            className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl border border-[#315266] bg-[#0a1822]/92 text-[#dcecf6] shadow-[0_6px_20px_rgba(3,10,16,0.45)] transition-colors hover:bg-[#173142] active:scale-95"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Eye-catching left-to-right color-coded status alert banner */}
      {bannerText && (
        <div className="pointer-events-none mx-auto mt-1 mb-auto overflow-visible px-2">
          <div
            key={`${hud.bannerKey}-${hud.bannerDay}-${hud.levelId}`}
            className={`animate-alert-lr flex items-center gap-2 rounded-2xl border-2 px-4 py-2 text-center text-xs font-bold tracking-wide shadow-2xl sm:text-sm ${
              hud.bannerKey === 'nightFall' || hud.bannerKey === 'bossIncoming'
                ? 'border-[#ff9c9c] bg-[#c1272d]/95 text-white shadow-[0_8px_28px_rgba(220,38,38,0.48)]'
                : hud.bannerKey === 'nightSurvived'
                  ? 'border-[#8ef0c8] bg-[#167358]/95 text-[#f0fff9] shadow-[0_8px_24px_rgba(16,185,129,0.35)]'
                  : hud.bannerKey === 'dawnMelt'
                    ? 'border-[#ffe08a] bg-[#b56d16]/95 text-[#fff9e8] shadow-[0_8px_24px_rgba(245,158,11,0.35)]'
                    : 'border-[#8ad8ff] bg-[#134e6f]/95 text-[#eef9ff] shadow-[0_8px_24px_rgba(14,165,233,0.32)]'
            }`}
          >
            {(hud.bannerKey === 'nightFall' || hud.bannerKey === 'bossIncoming') && (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#ffe2e2]" aria-hidden="true" />
            )}
            {(hud.bannerKey === 'dawnMelt' || hud.bannerKey === 'nightSurvived') && (
              <Sunrise className="h-4 w-4 shrink-0 text-[#ffebb0]" aria-hidden="true" />
            )}
            <span>{bannerText}</span>
          </div>
        </div>
      )}

      {/* Bottom Ergonomic Thumb Zone (locked LTR so joystick stays left, attack/action stay right) */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {shownPromptText && (
            <div
              dir={dir}
              className="pointer-events-none rounded-xl border border-[#2a4759] bg-[#08131c]/88 px-3.5 py-1 text-center text-[11px] font-medium text-[#e0f0f8]"
            >
              {shownPromptText}
            </div>
          )}

          {isBuilding && (
            <div className="pointer-events-auto flex items-center gap-1.5">
              {canRotateBuild && (
                <button
                  type="button"
                  onClick={onRotateWall}
                  aria-label={t.controls.rotateWallAria}
                  className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#4f8da8] bg-[#0d2230]/94 px-3 py-1 text-xs font-semibold text-[#d9f3ff] shadow-lg transition-colors hover:bg-[#17394f] active:scale-95"
                >
                  <RotateCw className="h-3.5 w-3.5 text-[#8ce0ff]" />
                  <span>{t.controls.rotateWallLabel}</span>
                  <span className="font-mono text-[10px] text-[#9ecce2] tabular-nums">
                    {hud.buildRotationDeg}°
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onPrimaryAction}
                aria-label={t.actions.place}
                className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-[#96f2cc] bg-[#2fa87d] px-3 py-1 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#38bd8d] active:scale-95"
              >
                <Check className="h-4 w-4" />
                <span>{t.actions.place}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTool('act')}
                aria-label={t.controls.cancelBuildAria}
                className="flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-xl border border-[#ff9c9c]/70 bg-[#2a1316]/94 text-[#ffb8b8] shadow-lg transition-colors hover:bg-[#421c21] active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

        </div>

        <div dir="ltr" className="flex items-end justify-between px-0.5">
          <VirtualJoystick
            onChange={onMoveVector}
            label={t.controls.moveLabel}
            ariaLabel={t.controls.joystickAria}
          />

          {/* Right-Thumb Attack & Contextual Action Cluster */}
          <div data-tour="actions" className="pointer-events-auto relative flex items-end gap-2.5">
            <div className="mb-1 flex flex-col items-center gap-2">
              {/* Compact contextual icon-only buttons — shown ONLY near fire or removable obstacle */}
              {!isBuilding && (hud.nearFire || hud.nearRemovable) && (
                <div className="flex items-center gap-1.5">
                  {hud.nearRemovable && (
                    <button
                      type="button"
                      onClick={onRemoveNearest}
                      aria-label={t.controls.removeAria}
                      title={t.controls.removeLabel}
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-[#ff9c9c]/85 bg-[#2a1316]/92 text-[#ffb0a8] shadow-[0_0_12px_rgba(235,87,87,0.3)] transition-transform hover:bg-[#421c21] active:scale-90"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  )}
                  {hud.nearFire && (
                    <button
                      type="button"
                      onClick={onToggleTorch}
                      aria-label={t.controls.torchAria}
                      title={hud.torchLit ? t.controls.torchLabel : t.controls.takeFireLabel}
                      className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 shadow-lg transition-transform active:scale-90 ${
                        hud.torchLit
                          ? 'border-[#ffcf87] bg-[#e07124] text-[#fff6e5] shadow-[0_0_14px_rgba(255,155,56,0.55)] hover:bg-[#ef7e30]'
                          : 'border-[#f5b459] bg-[#1a140d]/92 text-[#ffbe55] shadow-[0_0_12px_rgba(245,169,66,0.35)] hover:bg-[#2b2013]'
                      }`}
                    >
                      <Flame className="h-4.5 w-4.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Dedicated Pickaxe Attack mini-button with SVG cooldown / torch fuel ring */}
              <button
                type="button"
                onClick={onAttack}
                aria-label={t.controls.attackAria}
                className={`relative flex h-[54px] w-[54px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-full border-2 shadow-lg transition-transform active:scale-88 ${
                  hud.attackCooldown > 0
                    ? 'border-[#3e5e73] bg-[#102432] text-[#7ea3b8]'
                    : hud.torchLit
                      ? 'border-[#ffbe6b] bg-[#d96a26] text-[#fff8eb] hover:bg-[#e87930]'
                      : 'border-[#ff9c87] bg-[#c94a3d] text-white hover:bg-[#db594b]'
                }`}
              >
                {(hud.attackCooldown > 0 || hud.torchLit) && (
                  <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 54 54">
                    <circle
                      cx="27"
                      cy="27"
                      r={ringR}
                      fill="none"
                      stroke={hud.attackCooldown > 0 ? '#ffe09e' : '#ffe8a3'}
                      strokeWidth="3"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={
                        hud.attackCooldown > 0 ? ringOffset : ringCirc * (1 - torchPct / 100)
                      }
                    />
                  </svg>
                )}
                {hud.torchLit ? (
                  <Flame className="h-[19px] w-[19px]" />
                ) : (
                  <Pickaxe className="h-[19px] w-[19px]" />
                )}
                <span className="mt-0.5 text-[9px] font-semibold leading-none">{t.controls.attackLabel}</span>
              </button>
            </div>

            {/* Primary Smart Action Button (hidden in build mode to keep screen clean) */}
            {!isBuilding && (
              <button
                type="button"
                onClick={onPrimaryAction}
                className={`flex h-[78px] w-[78px] shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full border-2 font-semibold shadow-xl transition-transform active:scale-90 ${
                  isBite
                    ? 'border-[#fff1bd] bg-[#ffd252] text-[#111922]'
                    : isHit
                      ? 'border-[#ffb8ad] bg-[#d95348] text-white'
                      : 'border-[#f5c282] bg-[#e88a36] text-[#121920]'
                }`}
              >
                {isBite || hud.actionKey === 'fish' || hud.actionKey === 'pull' ? (
                  <Fish className="h-6 w-6" />
                ) : hud.actionKey === 'build' ? (
                  <Hammer className="h-6 w-6" />
                ) : isHit ? (
                  <Pickaxe className="h-6 w-6" />
                ) : hud.actionKey === 'stoke' || hud.actionKey === 'warm' ? (
                  <Flame className="h-6 w-6" />
                ) : hud.actionKey === 'gather' ? (
                  <Hand className="h-6 w-6" />
                ) : (
                  <Armchair className="h-6 w-6" />
                )}
                <span className="px-1 text-center text-[10px] leading-tight sm:text-[11px]">{actionText}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sleek 5-Slot Camp Build Bar (hidden while placing a building for maximum room) */}
        {!isBuilding && (
          <div data-tour="build" className="flex justify-center">
            <div className="pointer-events-auto grid w-full max-w-xs grid-cols-5 gap-1 rounded-2xl border border-[#315266] bg-[#0a1822]/94 p-1.5 shadow-[0_8px_24px_rgba(3,10,16,0.5)] sm:max-w-sm sm:gap-1.5">
              <DockBtn
                active={false}
                label={t.buildDock.wall}
                sub={t.buildDock.costSnow(BUILD_RECIPES.snow_wall.cost.snow ?? 3)}
                disabled={!canAfford(hud.inventory, BUILD_RECIPES.snow_wall.cost)}
                accentColor="#d9eef9"
                icon={<Shield className="h-[18px] w-[18px]" />}
                onClick={() => toggleBuildTool('snow_wall')}
              />
              <DockBtn
                active={false}
                label={t.buildDock.ice}
                sub={t.buildDock.costIce(BUILD_RECIPES.ice_block.cost.ice ?? 2)}
                disabled={!canAfford(hud.inventory, BUILD_RECIPES.ice_block.cost)}
                accentColor="#8ce0ff"
                icon={<Box className="h-[18px] w-[18px]" />}
                onClick={() => toggleBuildTool('ice_block')}
              />
              <DockBtn
                active={false}
                label={t.buildDock.fire}
                sub={t.buildDock.costWood(BUILD_RECIPES.campfire.cost.wood ?? 3)}
                disabled={!canAfford(hud.inventory, BUILD_RECIPES.campfire.cost)}
                accentColor="#f7b052"
                icon={<Flame className="h-[18px] w-[18px]" />}
                onClick={() => toggleBuildTool('campfire')}
              />
              <DockBtn
                active={false}
                label={t.buildDock.hole}
                sub={t.buildDock.costIce(BUILD_RECIPES.ice_hole.cost.ice ?? 2)}
                disabled={!canAfford(hud.inventory, BUILD_RECIPES.ice_hole.cost)}
                accentColor="#84d2ed"
                icon={<CircleDot className="h-[18px] w-[18px]" />}
                onClick={() => toggleBuildTool('ice_hole')}
              />
              <DockBtn
                active={false}
                label={t.buildDock.eat}
                sub={`${hud.inventory.fish}`}
                disabled={hud.inventory.fish <= 0}
                accentColor="#9be8bf"
                icon={<Fish className="h-[18px] w-[18px]" />}
                onClick={() => onSelectTool('eat')}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface DockBtnProps {
  active: boolean;
  label: string;
  sub: string;
  disabled?: boolean;
  accentColor: string;
  icon: React.ReactNode;
  onClick: () => void;
}

function DockBtn({ active, label, sub, disabled, accentColor, icon, onClick }: DockBtnProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[50px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1 text-center transition-colors active:scale-94 ${
        active
          ? 'border-[#f9ca84] bg-[#e88a36] text-[#111922]'
          : disabled
            ? 'border-transparent bg-[#0d1e2a]/50 text-[#4f697a]'
            : 'border-[#233d4f] bg-[#122634] text-[#e0eff7] hover:bg-[#193548]'
      }`}
    >
      <span style={{ color: active ? '#111922' : disabled ? '#455e6e' : accentColor }}>{icon}</span>
      <span className="text-[10px] font-semibold leading-none whitespace-nowrap">{label}</span>
      <span
        className={`font-mono text-[9px] leading-none tabular-nums ${
          active ? 'text-[#2c1d10]' : disabled ? 'text-[#455e6e]' : 'text-[#8db3c7]'
        }`}
      >
        {sub}
      </span>
    </button>
  );
}
