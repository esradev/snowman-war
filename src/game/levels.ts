import type { Inventory, ResourceType, StructureType } from './types';

export const PROGRESS_STORAGE_KEY = 'frosthole_progress_v1';

export type LevelId = 1 | 2 | 3 | 4 | 5;

export type SnowmanVariant = 'normal' | 'brute' | 'stalker' | 'boss';

export type CampStyle = 'yurt' | 'cabin' | 'igloo' | 'longhouse' | 'watchtower';

export type MapBiome = 'lake' | 'canyon' | 'glacier' | 'volcanic' | 'summit';

export interface LevelStructurePlacement {
  type: StructureType;
  x: number;
  z: number;
  hp?: number;
  fuel?: number;
  rotY?: number;
}

export interface LevelNodePlacement {
  type: ResourceType;
  x: number;
  z: number;
}

export interface LevelLandmark {
  kind: 'pillar' | 'ice_spire' | 'lava_vent' | 'cairn' | 'ruin_pillar';
  x: number;
  z: number;
  scale?: number;
}

export interface LevelTheme {
  daySkyHex: number;
  nightSkyHex: number;
  fogDensity: number;
  iceTintHex: number;
  snowTintHex: number;
  rockTintHex: number;
  auroraHex: number;
  auroraSecondaryHex: number;
  hemiSkyHex: number;
  keyLightHex: number;
  rimLightHex: number;
  snowCountScale: number;
  windMultiplier: number;
}

export interface LevelConfig {
  id: LevelId;
  key: 'lake' | 'ridge' | 'glacier' | 'pass' | 'summit';
  campStyle: CampStyle;
  biome: MapBiome;
  targetNights: number;
  starFishGoal: number;
  starMeltGoal: number;
  lakeRadius: number;
  coldMultiplier: number;
  startInventory: Inventory;
  playerStart: { x: number; z: number; faceX: number; faceZ: number };
  structures: LevelStructurePlacement[];
  nodes: LevelNodePlacement[];
  landmarks: LevelLandmark[];
  enemies: {
    baseHp: number;
    baseSpeed: number;
    damage: number;
    spawnBaseInterval: number;
    maxConcurrent: number;
    bruteChance: number;
    stalkerChance: number;
    hasBossOnFinalNight: boolean;
    wolfChance: number;
    maxWolves: number;
  };
  theme: LevelTheme;
  accentHex: string;
}

export interface LevelProgress {
  highestUnlocked: number; // 1..5
  starsByLevel: Record<number, number>; // 1..3
}

export function loadProgress(): LevelProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { highestUnlocked: 1, starsByLevel: {} };
    const p = JSON.parse(raw) as Partial<LevelProgress>;
    return {
      highestUnlocked: Math.max(1, Math.min(LEVELS.length, Number(p.highestUnlocked) || 1)),
      starsByLevel: p.starsByLevel && typeof p.starsByLevel === 'object' ? p.starsByLevel : {},
    };
  } catch {
    return { highestUnlocked: 1, starsByLevel: {} };
  }
}

export function saveProgress(progress: LevelProgress): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    key: 'lake',
    campStyle: 'yurt',
    biome: 'lake',
    targetNights: 1,
    starFishGoal: 2,
    starMeltGoal: 2,
    lakeRadius: 26.0,
    coldMultiplier: 0.92,
    startInventory: { snow: 10, ice: 5, wood: 6, fish: 2 },
    playerStart: { x: 0.85, z: 1.65, faceX: 2.55, faceZ: 2.15 },
    structures: [
      { type: 'tent', x: -2.1, z: -0.2, hp: 260 },
      { type: 'campfire', x: 0.25, z: -0.5, hp: 100, fuel: 95 },
      { type: 'ice_hole', x: 2.55, z: 2.15, hp: 140 },
      { type: 'snow_wall', x: -2.2, z: 3.0, hp: 90, rotY: 0.2 },
      { type: 'ice_block', x: 0.2, z: -3.4, hp: 150, rotY: 0 },
    ],
    nodes: [
      { type: 'snow', x: -8.2, z: -4.8 },
      { type: 'snow', x: 8.4, z: -6.2 },
      { type: 'snow', x: -7.6, z: 7.4 },
      { type: 'snow', x: 9.8, z: 6.8 },
      { type: 'snow', x: 1.8, z: 12.6 },
      { type: 'snow', x: -16.8, z: -9.4 },
      { type: 'snow', x: 16.4, z: 10.2 },
      { type: 'ice', x: -11.8, z: 1.6 },
      { type: 'ice', x: 12.4, z: -0.8 },
      { type: 'ice', x: 4.2, z: -12.6 },
      { type: 'ice', x: -15.2, z: 11.4 },
      { type: 'ice', x: 15.6, z: -11.8 },
      { type: 'wood', x: -8.8, z: 2.6 },
      { type: 'wood', x: 8.2, z: 10.4 },
      { type: 'wood', x: 11.2, z: -5.4 },
      { type: 'wood', x: -4.2, z: 14.2 },
      { type: 'wood', x: -17.6, z: -1.8 },
      { type: 'wood', x: 18.2, z: 1.2 },
    ],
    landmarks: [
      { kind: 'cairn', x: -7.4, z: -10.2, scale: 1.0 },
      { kind: 'cairn', x: 9.2, z: -10.8, scale: 0.9 },
      { kind: 'cairn', x: -13.6, z: 14.2, scale: 1.1 },
      { kind: 'cairn', x: 14.4, z: 13.4, scale: 0.95 },
    ],
    enemies: {
      baseHp: 46,
      baseSpeed: 1.45,
      damage: 10,
      spawnBaseInterval: 8.2,
      maxConcurrent: 4,
      bruteChance: 0,
      stalkerChance: 0,
      hasBossOnFinalNight: false,
      wolfChance: 0,
      maxWolves: 0,
    },
    theme: {
      daySkyHex: 0x2a4b63,
      nightSkyHex: 0x091724,
      fogDensity: 0.014,
      iceTintHex: 0xffffff,
      snowTintHex: 0xd0e3ee,
      rockTintHex: 0x263542,
      auroraHex: 0x62f2ba,
      auroraSecondaryHex: 0x52c7f7,
      hemiSkyHex: 0x8bc2e6,
      keyLightHex: 0xffebd0,
      rimLightHex: 0x7ac5f0,
      snowCountScale: 1.0,
      windMultiplier: 1.0,
    },
    accentHex: '#62e3c2',
  },
  {
    id: 2,
    key: 'ridge',
    campStyle: 'cabin',
    biome: 'canyon',
    targetNights: 2,
    starFishGoal: 3,
    starMeltGoal: 4,
    lakeRadius: 27.5,
    coldMultiplier: 1.08,
    startInventory: { snow: 8, ice: 4, wood: 5, fish: 2 },
    playerStart: { x: -1.4, z: -0.6, faceX: 3.4, faceZ: 2.2 },
    structures: [
      { type: 'tent', x: -4.6, z: -3.2, hp: 250 },
      { type: 'campfire', x: -1.6, z: -2.4, hp: 100, fuel: 88 },
      { type: 'ice_hole', x: 4.0, z: 2.6, hp: 140 },
      // L-shaped canyon corner barricade protecting the timber cabin
      { type: 'snow_wall', x: -6.8, z: 0.6, hp: 95, rotY: Math.PI / 4 },
      { type: 'snow_wall', x: -4.6, z: 1.4, hp: 95, rotY: 0 },
      { type: 'snow_wall', x: -2.2, z: 1.4, hp: 95, rotY: 0 },
      { type: 'ice_block', x: 0.8, z: -4.4, hp: 155, rotY: -Math.PI / 4 },
    ],
    nodes: [
      { type: 'snow', x: -11.4, z: -7.8 },
      { type: 'snow', x: 10.6, z: -7.4 },
      { type: 'snow', x: -7.6, z: 11.4 },
      { type: 'snow', x: 12.0, z: 6.4 },
      { type: 'snow', x: -17.6, z: -10.8 },
      { type: 'snow', x: 18.0, z: 9.8 },
      { type: 'ice', x: -13.2, z: 2.4 },
      { type: 'ice', x: 13.8, z: -1.2 },
      { type: 'ice', x: 2.6, z: -13.6 },
      { type: 'ice', x: -6.8, z: -14.8 },
      { type: 'ice', x: 16.4, z: -12.6 },
      { type: 'wood', x: -11.2, z: 6.8 },
      { type: 'wood', x: 7.4, z: 13.2 },
      { type: 'wood', x: 13.0, z: -7.8 },
      { type: 'wood', x: -16.2, z: 11.8 },
      { type: 'wood', x: 2.4, z: 18.6 },
    ],
    landmarks: [
      { kind: 'pillar', x: 6.8, z: -7.4, scale: 1.25 },
      { kind: 'pillar', x: -10.8, z: -3.6, scale: 1.1 },
      { kind: 'pillar', x: 2.4, z: 10.8, scale: 1.2 },
      { kind: 'cairn', x: 8.8, z: 2.2, scale: 1.0 },
      { kind: 'pillar', x: -14.8, z: -12.4, scale: 1.35 },
      { kind: 'pillar', x: 15.6, z: 11.2, scale: 1.28 },
    ],
    enemies: {
      baseHp: 58,
      baseSpeed: 1.62,
      damage: 12,
      spawnBaseInterval: 6.9,
      maxConcurrent: 5,
      bruteChance: 0.2,
      stalkerChance: 0.1,
      hasBossOnFinalNight: false,
      wolfChance: 0,
      maxWolves: 0,
    },
    theme: {
      daySkyHex: 0x3b3d68,
      nightSkyHex: 0x10112b,
      fogDensity: 0.016,
      iceTintHex: 0xd0c9f5,
      snowTintHex: 0xcbc7e6,
      rockTintHex: 0x2a2340,
      auroraHex: 0xb18cff,
      auroraSecondaryHex: 0x62f0df,
      hemiSkyHex: 0xa2a0eb,
      keyLightHex: 0xf7dfc8,
      rimLightHex: 0xa28af5,
      snowCountScale: 1.25,
      windMultiplier: 1.35,
    },
    accentHex: '#a58cff',
  },
  {
    id: 3,
    key: 'glacier',
    campStyle: 'igloo',
    biome: 'glacier',
    targetNights: 2,
    starFishGoal: 4,
    starMeltGoal: 6,
    lakeRadius: 28.5,
    coldMultiplier: 1.2,
    startInventory: { snow: 7, ice: 6, wood: 5, fish: 1 },
    playerStart: { x: 0.0, z: 1.4, faceX: 4.8, faceZ: 0.8 },
    structures: [
      { type: 'tent', x: 0.0, z: -4.8, hp: 250 },
      { type: 'campfire', x: 0.0, z: -0.6, hp: 100, fuel: 84 },
      { type: 'ice_hole', x: 4.8, z: 0.8, hp: 140 },
      { type: 'ice_hole', x: -4.8, z: 0.8, hp: 140 },
      // Symmetric crystalline glacier wing walls
      { type: 'ice_block', x: -3.2, z: -4.0, hp: 165, rotY: Math.PI / 4 },
      { type: 'ice_block', x: 3.2, z: -4.0, hp: 165, rotY: -Math.PI / 4 },
      { type: 'ice_block', x: -3.4, z: 3.8, hp: 165, rotY: -Math.PI / 4 },
      { type: 'ice_block', x: 3.4, z: 3.8, hp: 165, rotY: Math.PI / 4 },
    ],
    nodes: [
      { type: 'snow', x: -12.6, z: -8.2 },
      { type: 'snow', x: 12.6, z: -7.8 },
      { type: 'snow', x: -9.2, z: 11.4 },
      { type: 'snow', x: 9.4, z: 11.2 },
      { type: 'snow', x: -19.2, z: 2.6 },
      { type: 'snow', x: 19.2, z: 2.2 },
      { type: 'ice', x: -14.8, z: 2.2 },
      { type: 'ice', x: 14.8, z: 1.8 },
      { type: 'ice', x: 0.4, z: 15.6 },
      { type: 'ice', x: -4.6, z: -15.4 },
      { type: 'ice', x: 5.4, z: -15.0 },
      { type: 'ice', x: -16.8, z: -11.4 },
      { type: 'ice', x: 16.8, z: -11.2 },
      { type: 'wood', x: -11.6, z: 5.2 },
      { type: 'wood', x: 11.6, z: 4.8 },
      { type: 'wood', x: 0.2, z: -17.4 },
      { type: 'wood', x: -11.2, z: 16.4 },
      { type: 'wood', x: 11.4, z: 16.2 },
    ],
    landmarks: [
      { kind: 'ice_spire', x: -9.2, z: -2.2, scale: 1.3 },
      { kind: 'ice_spire', x: 9.2, z: -2.0, scale: 1.25 },
      { kind: 'ice_spire', x: -6.8, z: 9.4, scale: 1.05 },
      { kind: 'ice_spire', x: 6.8, z: 9.6, scale: 1.15 },
      { kind: 'ice_spire', x: -15.8, z: -6.4, scale: 1.4 },
      { kind: 'ice_spire', x: 15.8, z: -6.2, scale: 1.35 },
    ],
    enemies: {
      baseHp: 68,
      baseSpeed: 1.75,
      damage: 14,
      spawnBaseInterval: 6.0,
      maxConcurrent: 6,
      bruteChance: 0.35,
      stalkerChance: 0.2,
      hasBossOnFinalNight: false,
      wolfChance: 0.42,
      maxWolves: 2,
    },
    theme: {
      daySkyHex: 0x165e78,
      nightSkyHex: 0x041e2e,
      fogDensity: 0.017,
      iceTintHex: 0x72dcf7,
      snowTintHex: 0xbdeaf7,
      rockTintHex: 0x183c50,
      auroraHex: 0x52f2ff,
      auroraSecondaryHex: 0x7affc8,
      hemiSkyHex: 0x74e0fc,
      keyLightHex: 0xe6fbff,
      rimLightHex: 0x3ed2ff,
      snowCountScale: 1.35,
      windMultiplier: 1.45,
    },
    accentHex: '#4ed9ff',
  },
  {
    id: 4,
    key: 'pass',
    campStyle: 'longhouse',
    biome: 'volcanic',
    targetNights: 3,
    starFishGoal: 5,
    starMeltGoal: 8,
    lakeRadius: 29.5,
    coldMultiplier: 1.32,
    startInventory: { snow: 9, ice: 4, wood: 6, fish: 1 },
    playerStart: { x: 0.0, z: 1.4, faceX: 0.0, faceZ: 5.0 },
    structures: [
      { type: 'tent', x: 0.0, z: -4.2, hp: 250 },
      // Twin flanking hearth fires guarding a narrow volcanic pass lane
      { type: 'campfire', x: -3.4, z: 0.8, hp: 100, fuel: 84 },
      { type: 'campfire', x: 3.4, z: 0.8, hp: 100, fuel: 84 },
      { type: 'ice_hole', x: 0.0, z: 5.2, hp: 140 },
      // Choke-point fortress gates
      { type: 'snow_wall', x: -5.2, z: -2.0, hp: 95, rotY: Math.PI / 2 },
      { type: 'snow_wall', x: 5.2, z: -2.0, hp: 95, rotY: Math.PI / 2 },
      { type: 'snow_wall', x: -2.6, z: 3.6, hp: 95, rotY: -Math.PI / 4 },
      { type: 'snow_wall', x: 2.6, z: 3.6, hp: 95, rotY: Math.PI / 4 },
      { type: 'ice_block', x: 0.0, z: -7.8, hp: 160, rotY: 0 },
    ],
    nodes: [
      { type: 'snow', x: -13.2, z: -5.6 },
      { type: 'snow', x: 13.2, z: -5.8 },
      { type: 'snow', x: -10.8, z: 11.0 },
      { type: 'snow', x: 10.8, z: 11.2 },
      { type: 'snow', x: -19.8, z: 5.4 },
      { type: 'snow', x: 19.8, z: 5.2 },
      { type: 'ice', x: -15.4, z: 3.4 },
      { type: 'ice', x: 15.4, z: 3.2 },
      { type: 'ice', x: -5.8, z: -15.8 },
      { type: 'ice', x: 5.8, z: -15.8 },
      { type: 'ice', x: -17.4, z: -12.4 },
      { type: 'ice', x: 17.4, z: -12.2 },
      { type: 'wood', x: -12.6, z: -11.4 },
      { type: 'wood', x: 12.6, z: -11.2 },
      { type: 'wood', x: 0.0, z: 16.4 },
      { type: 'wood', x: -14.2, z: 15.8 },
      { type: 'wood', x: 14.2, z: 15.8 },
    ],
    landmarks: [
      { kind: 'lava_vent', x: -9.8, z: 2.0, scale: 1.2 },
      { kind: 'lava_vent', x: 9.8, z: 2.0, scale: 1.2 },
      { kind: 'lava_vent', x: -8.2, z: -10.4, scale: 1.05 },
      { kind: 'lava_vent', x: 8.2, z: -10.4, scale: 1.05 },
      { kind: 'lava_vent', x: -16.8, z: -4.8, scale: 1.3 },
      { kind: 'lava_vent', x: 16.8, z: -4.8, scale: 1.3 },
    ],
    enemies: {
      baseHp: 82,
      baseSpeed: 1.9,
      damage: 16,
      spawnBaseInterval: 5.4,
      maxConcurrent: 7,
      bruteChance: 0.35,
      stalkerChance: 0.35,
      hasBossOnFinalNight: false,
      wolfChance: 0.48,
      maxWolves: 3,
    },
    theme: {
      daySkyHex: 0x4d2a3d,
      nightSkyHex: 0x1c0814,
      fogDensity: 0.017,
      iceTintHex: 0x998899,
      snowTintHex: 0xc2b2be,
      rockTintHex: 0x261a22,
      auroraHex: 0xff6289,
      auroraSecondaryHex: 0xffa64d,
      hemiSkyHex: 0xd485a3,
      keyLightHex: 0xffcbb0,
      rimLightHex: 0xff6b8b,
      snowCountScale: 1.45,
      windMultiplier: 1.6,
    },
    accentHex: '#ff7aa8',
  },
  {
    id: 5,
    key: 'summit',
    campStyle: 'watchtower',
    biome: 'summit',
    targetNights: 2,
    starFishGoal: 4,
    starMeltGoal: 9,
    lakeRadius: 30.5,
    coldMultiplier: 1.42,
    startInventory: { snow: 12, ice: 6, wood: 7, fish: 2 },
    playerStart: { x: 0.0, z: 2.8, faceX: 4.8, faceZ: 3.8 },
    structures: [
      { type: 'tent', x: 0.0, z: -5.4, hp: 270 },
      { type: 'campfire', x: 0.0, z: 0.0, hp: 100, fuel: 82 },
      { type: 'ice_hole', x: 4.8, z: 3.8, hp: 140 },
    ],
    nodes: [
      { type: 'snow', x: -12.6, z: -8.2 },
      { type: 'snow', x: 12.8, z: -7.8 },
      { type: 'snow', x: -11.4, z: 9.2 },
      { type: 'snow', x: 11.6, z: 9.6 },
      { type: 'snow', x: 0.0, z: 16.8 },
      { type: 'snow', x: -20.2, z: -8.4 },
      { type: 'snow', x: 20.2, z: -8.2 },
      { type: 'ice', x: -15.8, z: 0.6 },
      { type: 'ice', x: 15.8, z: 0.4 },
      { type: 'ice', x: -5.6, z: -16.8 },
      { type: 'ice', x: 5.8, z: -16.4 },
      { type: 'ice', x: -18.2, z: 11.2 },
      { type: 'ice', x: 18.2, z: 11.4 },
      { type: 'wood', x: -13.4, z: 3.2 },
      { type: 'wood', x: 13.4, z: 3.4 },
      { type: 'wood', x: 0.0, z: -18.4 },
      { type: 'wood', x: -9.8, z: 18.6 },
      { type: 'wood', x: 9.8, z: 18.6 },
    ],
    landmarks: [
      { kind: 'ruin_pillar', x: -8.4, z: -4.2, scale: 1.3 },
      { kind: 'ruin_pillar', x: 8.4, z: -4.2, scale: 1.3 },
      { kind: 'ruin_pillar', x: -9.2, z: 6.4, scale: 1.15 },
      { kind: 'ruin_pillar', x: 9.2, z: 6.4, scale: 1.15 },
      { kind: 'ruin_pillar', x: 0.0, z: 11.6, scale: 1.2 },
      { kind: 'ruin_pillar', x: -16.6, z: -12.8, scale: 1.4 },
      { kind: 'ruin_pillar', x: 16.6, z: -12.8, scale: 1.4 },
    ],
    enemies: {
      baseHp: 94,
      baseSpeed: 2.0,
      damage: 18,
      spawnBaseInterval: 5.0,
      maxConcurrent: 7,
      bruteChance: 0.4,
      stalkerChance: 0.35,
      hasBossOnFinalNight: true,
      wolfChance: 0.52,
      maxWolves: 3,
    },
    theme: {
      daySkyHex: 0x263240,
      nightSkyHex: 0x04070d,
      fogDensity: 0.018,
      iceTintHex: 0x9fcce0,
      snowTintHex: 0xd4e5f2,
      rockTintHex: 0x1a222b,
      auroraHex: 0xffd25a,
      auroraSecondaryHex: 0x52f2ba,
      hemiSkyHex: 0x8bb6d9,
      keyLightHex: 0xfff0c4,
      rimLightHex: 0xffd25a,
      snowCountScale: 1.65,
      windMultiplier: 1.85,
    },
    accentHex: '#ffd15c',
  },
];

export function getLevelConfig(id: number): LevelConfig {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
