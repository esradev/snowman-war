export type GameMode = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'LEVEL_COMPLETE';

export type DayPhase = 'DAY' | 'DUSK' | 'NIGHT' | 'DAWN';

export type ToolId = 'act' | 'snow_wall' | 'ice_block' | 'campfire' | 'ice_hole' | 'eat';

export type StructureType = 'tent' | 'snow_wall' | 'ice_block' | 'campfire' | 'ice_hole';

export type ResourceType = 'snow' | 'ice' | 'wood';

export type CharacterGender = 'man' | 'woman';

export const CHARACTER_STORAGE_KEY = 'frosthole_character_v1';

export interface Inventory {
  snow: number;
  ice: number;
  wood: number;
  fish: number;
}

export interface Structure {
  id: number;
  type: StructureType;
  gx: number;
  gy: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  fuel?: number; // campfire fuel 0..100
  maxFuel?: number;
  hitFlash: number;
  placePop: number;
}

export interface ResourceNode {
  id: number;
  type: ResourceType;
  x: number;
  y: number;
  amount: number;
  maxAmount: number;
  respawnTimer: number;
  hitFlash: number;
  shake: number;
}

export interface Snowman {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  facing: number; // -1 left, 1 right
  attackCooldown: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  walkPhase: number;
  scale: number;
  melting: number; // > 0 when dawn melts it
}

export interface FloatingFish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  life: number;
  maxLife: number;
  facing: number;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind?: 'spark' | 'snow' | 'smoke' | 'ripple' | 'chip' | 'glow';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SnowFlake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  alpha: number;
  swayPhase: number;
}

export interface IceCrack {
  x: number;
  y: number;
  points: Array<{ dx: number; dy: number }>;
  alpha: number;
}

export interface FishingState {
  active: boolean;
  holeId: number | null;
  bobberX: number;
  bobberY: number;
  phase: 'idle' | 'waiting' | 'bite' | 'reeling';
  timer: number;
  biteWindow: number;
  castProgress: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // -1 left, 1 right
  walkPhase: number;
  sitting: boolean;
  actionTimer: number;
  actionKind: 'none' | 'gather' | 'attack' | 'build' | 'eat';
  hp: number;
  maxHp: number;
  warmth: number;
  maxWarmth: number;
  nearFire: boolean;
  sheltered: boolean;
  hitFlash: number;
  breathTimer: number;
}

export interface Stats {
  nightsSurvived: number;
  fishCaught: number;
  blocksBuilt: number;
  snowmenMelted: number;
  bestNights: number;
  bestFish: number;
}

export interface HudSnapshot {
  mode: GameMode;
  day: number;
  phase: DayPhase;
  phaseProgress: number; // 0..1 across full day cycle
  hp: number;
  maxHp: number;
  warmth: number;
  maxWarmth: number;
  inventory: Inventory;
  selectedTool: ToolId;
  sitting: boolean;
  fishingActive: boolean;
  fishingBite: boolean;
  nearFire: boolean;
  sheltered: boolean;
  activeSnowmen: number;
  promptText: string | null;
  promptKey: 'place' | 'reel' | 'hit' | 'waitingBite' | 'iceHoleNearby' | 'stoke' | 'gather' | null;
  promptBuildId?: Exclude<ToolId, 'act' | 'eat'>;
  promptResource?: ResourceType;
  actionLabel: string;
  actionKey: 'act' | 'place' | 'reel' | 'hit' | 'pull' | 'fish' | 'stoke' | 'warm' | 'stand' | 'gather' | 'sit' | 'build' | 'remove';
  attackCooldown: number; // 0 ready .. 1 just swung
  muted: boolean;
  zoom: number;
  stats: Stats;
  bannerText: string | null;
  bannerKey: 'dayStart' | 'nightSurvived' | 'nightFall' | 'dawnMelt' | 'bossIncoming' | null;
  bannerDay: number;
  gameOverReason: string | null;
  gameOverReasonKey: 'froze' | 'tent' | 'snowmen' | 'wolves' | null;
  levelId: number;
  targetNights: number;
  levelStarsEarned: number;
  levelHasNext: boolean;
  character: CharacterGender;
  buildRotationDeg: number;
  torchLit: boolean;
  torchFuel: number;
  phaseTimeLeft: number; // seconds until next phase milestone (nightfall / dawn / next day)
  snowmanPointers: Array<{ x: number; y: number; angleDeg: number }>;
  nearRemovable: boolean;
  isConstructing: boolean;
}

export interface BuildRecipe {
  id: Exclude<ToolId, 'act' | 'eat'>;
  label: string;
  hotkey: string;
  cost: Partial<Inventory>;
  hp: number;
  description: string;
}

export const WORLD_W = 1040;
export const WORLD_H = 660;
export const TILE_SIZE = 40;
export const GRID_COLS = Math.floor(WORLD_W / TILE_SIZE);
export const GRID_ROWS = Math.floor(WORLD_H / TILE_SIZE);

// Cycle duration in seconds
export const CYCLE_DURATION = 78;
export const DAY_END = 26 / CYCLE_DURATION;       // 0..0.33 Day
export const DUSK_END = 38 / CYCLE_DURATION;      // 0.33..0.49 Dusk
export const NIGHT_END = 70 / CYCLE_DURATION;     // 0.49..0.90 Winter Night
// 0.90..1.0 Dawn

export const BUILD_RECIPES: Record<Exclude<ToolId, 'act' | 'eat'>, BuildRecipe> = {
  snow_wall: {
    id: 'snow_wall',
    label: 'Snow Wall',
    hotkey: '2',
    cost: { snow: 3 },
    hp: 90,
    description: 'Blocks snowmen and cold wind',
  },
  ice_block: {
    id: 'ice_block',
    label: 'Ice Block',
    hotkey: '3',
    cost: { ice: 2 },
    hp: 150,
    description: 'Tough frozen fortification',
  },
  campfire: {
    id: 'campfire',
    label: 'Campfire',
    hotkey: '4',
    cost: { wood: 3 },
    hp: 80,
    description: 'Warmth and light in the dark',
  },
  ice_hole: {
    id: 'ice_hole',
    label: 'Ice Hole',
    hotkey: '5',
    cost: { ice: 2 },
    hp: 120,
    description: 'Carve a new fishing spot',
  },
};

export const BEST_SCORE_KEY = 'frosthole_camp_best_v1';

export function canAfford(inv: Inventory, cost: Partial<Inventory>): boolean {
  return (
    inv.snow >= (cost.snow ?? 0) &&
    inv.ice >= (cost.ice ?? 0) &&
    inv.wood >= (cost.wood ?? 0) &&
    inv.fish >= (cost.fish ?? 0)
  );
}

export function gridToWorld(gx: number, gy: number): { x: number; y: number } {
  return {
    x: gx * TILE_SIZE + TILE_SIZE / 2,
    y: gy * TILE_SIZE + TILE_SIZE / 2,
  };
}

export function worldToGrid(x: number, y: number): { gx: number; gy: number } {
  return {
    gx: Math.max(1, Math.min(GRID_COLS - 2, Math.floor(x / TILE_SIZE))),
    gy: Math.max(1, Math.min(GRID_ROWS - 2, Math.floor(y / TILE_SIZE))),
  };
}
