import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sound } from '../game/audio';
import {
  LEVELS,
  getLevelConfig,
  type LevelConfig,
  type SnowmanVariant,
} from '../game/levels';
import {
  BEST_SCORE_KEY,
  BUILD_RECIPES,
  CHARACTER_STORAGE_KEY,
  CYCLE_DURATION,
  DAY_END,
  DUSK_END,
  NIGHT_END,
  canAfford,
  type CharacterGender,
  type DayPhase,
  type GameMode,
  type HudSnapshot,
  type Inventory,
  type ResourceType,
  type Stats,
  type StructureType,
  type ToolId,
} from '../game/types';
import {
  createCampHomeModel,
  createCampfireModel,
  createCamperModel,
  createDogModel,
  createFamilyMemberModel,
  createFishModel,
  createIceBlockModel,
  createIceHoleModel,
  createIceNodeModel,
  createLandmarkModel,
  createSnowNodeModel,
  createSnowWallModel,
  createSnowmanModel,
  createWolfModel,
  createWoodNodeModel,
  disposeObject3D,
  type CampfireRig,
  type CamperRig,
  type DogRig,
  type FamilyRig,
  type FamilyRole,
  type SnowmanRig,
  type TentRig,
  type WolfRig,
} from './models';
import { createGameTextures, type GameTextures } from './textures';

const DEFAULT_LAKE_RADIUS = 18.5;
const GRID_STEP = 2.0;
const MELEE_RANGE = 2.6;

// Reusable scratch math objects (zero per-frame GC pressure)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

interface Structure3D {
  id: number;
  type: StructureType;
  gx: number;
  gz: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  fuel?: number;
  hitFlash: number;
  placePop: number;
  group: THREE.Group;
  campfire?: CampfireRig;
  tent?: TentRig;
  buildProgress?: number; // undefined or >= 1 => built; < 1 => under construction
  buildDuration?: number;
  removeProgress?: number; // 0..1 when dismantling
  scaffoldGroup?: THREE.Group;
  progressBg?: THREE.Mesh;
  progressFill?: THREE.Mesh;
}

interface ResourceNode3D {
  id: number;
  type: ResourceType;
  x: number;
  z: number;
  amount: number;
  maxAmount: number;
  respawnTimer: number;
  shake: number;
  group: THREE.Group;
}

interface Snowman3D {
  id: number;
  variant: SnowmanVariant;
  damage: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  hitFlash: number;
  knockVx: number;
  knockVz: number;
  walkPhase: number;
  lungeTimer: number;
  melting: number;
  rig: SnowmanRig;
}

interface FishDrop3D {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  life: number;
  maxLife: number;
  startScale: number;
}

interface Debris3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  gravity: number;
  groundY: number;
  life: number;
  maxLife: number;
  startScale: number;
}

interface FamilyMember3D {
  role: FamilyRole;
  rig: FamilyRig;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  facing: number;
  walkPhase: number;
  waitTimer: number;
  enterProgress: number; // 0 = outside, 1 = safely inside tent
  waveTimer: number;
}

interface Dog3D {
  rig: DogRig;
  x: number;
  z: number;
  facing: number;
  walkPhase: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  knockVx: number;
  knockVz: number;
  downed: boolean;
  injuredYelpCooldown: number;
  attackCooldown: number;
  barkCooldown: number;
  lungeTimer: number;
  waitTimer: number;
  targetX: number;
  targetZ: number;
}

interface Wolf3D {
  id: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  facing: number;
  attackCooldown: number;
  hitFlash: number;
  knockVx: number;
  knockVz: number;
  walkPhase: number;
  lungeTimer: number;
  howlCooldown: number;
  fleeing: boolean;
  fleeTimer: number;
  rig: WolfRig;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist2(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(bx - ax, bz - az);
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class Frosthole3DEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: GameTextures;
  private fog: THREE.FogExp2;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private iceMat!: THREE.MeshPhysicalMaterial;
  private snowMat!: THREE.MeshStandardMaterial;
  private rockMat!: THREE.MeshStandardMaterial;
  private envGroup = new THREE.Group();
  private builtEnvLevelId = -1;
  private landmarkColliders: Array<{ x: number; z: number; r: number }> = [];
  private auroraMeshes: THREE.Mesh[] = [];
  private snowPoints!: THREE.Points;
  private snowPositions!: Float32Array;
  private snowVel!: Float32Array;
  private ghostGroup: THREE.Group;
  private ghostMat: THREE.MeshBasicMaterial;
  private rippleMesh: THREE.Mesh;
  private bobberGroup: THREE.Group;
  private fishingLine: THREE.Line;
  private linePositions: Float32Array;
  private biteMarker: THREE.Mesh;

  private frameId = 0;
  private destroyed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitTimer = 0;

  // Game state
  private mode: GameMode = 'TITLE_MENU';
  private currentLevel: LevelConfig = LEVELS[0];
  private lakeRadius = DEFAULT_LAKE_RADIUS;
  private bossSpawnedThisLevel = false;
  private levelStarsEarned = 0;
  private day = 1;
  private cycleTime = 4;
  private prevPhase: DayPhase = 'DAY';
  private bannerText: string | null = null;
  private bannerKey: HudSnapshot['bannerKey'] = null;
  private bannerDay = 1;
  private bannerTimer = 0;
  private gameOverReason: string | null = null;
  private gameOverReasonKey: 'froze' | 'tent' | 'snowmen' | 'wolves' | null = null;
  private onLevelComplete?: (levelId: number, stars: number) => void;
  private outcomeTime = 0;
  private celebrationBurstTimer = 0;
  private wolfSpawnTimer = 5.5;

  private nextId = 1;
  private structures: Structure3D[] = [];
  private nodes: ResourceNode3D[] = [];
  private snowmen: Snowman3D[] = [];
  private wolves: Wolf3D[] = [];
  private fishDrops: FishDrop3D[] = [];
  private particles: Particle3D[] = [];
  private debris: Debris3D[] = [];
  private family: FamilyMember3D[] = [];
  private dog: Dog3D | null = null;
  private sharedParticleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);

  // Player state
  private character: CharacterGender = 'man';
  private camper: CamperRig;
  private px = 0.8;
  private pz = 1.6;
  private pFacing = Math.PI * 0.35;
  private pWalkPhase = 0;
  private pSitting = true;
  private pKnockVx = 0;
  private pKnockVz = 0;
  private pHp = 100;
  private pMaxHp = 100;
  private pWarmth = 100;
  private pMaxWarmth = 100;
  private pNearFire = true;
  private pSheltered = false;
  private torchLit = false;
  private torchFuel = 0; // 0..100
  private wolfHowlTimer = 9;
  private dogBarkTimer = 11;
  private swingTimer = 0;
  private attackCooldownTimer = 0;
  private readonly attackCooldownDuration = 0.42;
  private stepDustTimer = 0;
  private stepSoundTimer = 0;
  private activeTask: { kind: 'build' | 'remove'; targetId: number } | null = null;
  private taskFxTimer = 0;
  private taskHammerAnim = 0;
  private tourPaused = false;
  private titleStartBlocked = false;

  private inventory: Inventory = { snow: 9, ice: 4, wood: 6, fish: 2 };
  private selectedTool: ToolId = 'act';
  private buildRotationStep = 0; // 0..3 => 0°, 45°, 90°, 135°
  private stats: Stats;

  // Fishing
  private fishingActive = false;
  private fishingHoleId: number | null = null;
  private fishingPhase: 'idle' | 'waiting' | 'bite' = 'idle';
  private fishingTimer = 4;
  private fishingBiteWindow = 0;
  private titleFishTimer = 3.5;
  private snowmanSpawnTimer = 3.5;
  private shakeTimer = 0;

  // Input
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private orbitTargetVel = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private lastCamTarget = new THREE.Vector3(0.4, 0.9, 0.6);

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onLevelComplete?: (levelId: number, stars: number) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onLevelComplete = onLevelComplete;
    this.isSoftwareGl = detectSoftwareGl();

    const best = this.loadBest();
    this.stats = {
      nightsSurvived: 0,
      fishCaught: 0,
      blocksBuilt: 0,
      snowmenMelted: 0,
      bestNights: best.bestNights,
      bestFish: best.bestFish,
    };

    // Renderer setup per modern Three.js PBR pipeline
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Scene & horizon fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1f2d);
    this.fog = new THREE.FogExp2(0x0d1f2d, 0.017);
    this.scene.fog = this.fog;

    // Mandatory studio environment map via RoomEnvironment (runs on every device)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createGameTextures(maxAniso);

    // Camera & 360° OrbitControls
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.25, 160);
    this.camera.position.set(11.5, 9.2, 13.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false; // camera smoothly follows player instead
    this.controls.minPolarAngle = 0.34;
    this.controls.maxPolarAngle = 1.24;
    this.controls.minDistance = 6.5;
    this.controls.maxDistance = 36;
    // Unrestricted 360° rotation so player can view every side of the Iceland camp!
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
    this.controls.target.set(0.4, 0.9, 0.6);
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };

    // Warm/cool 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x8bc2e6, 0x1a2c38, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffebd0, 1.55);
    this.keyLight.position.set(22, 28, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 85;
    this.keyLight.shadow.camera.left = -34;
    this.keyLight.shadow.camera.right = 34;
    this.keyLight.shadow.camera.top = 34;
    this.keyLight.shadow.camera.bottom = -34;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7ac5f0, 0.58);
    this.rimLight.position.set(-18, 12, -16);
    this.scene.add(this.rimLight);

    // Build 360° Iceland environment
    this.buildEnvironment();

    // Load saved character choice & build player camper rig
    this.character = this.loadCharacter();
    this.camper = createCamperModel(this.textures, this.character);
    this.scene.add(this.camper.root);

    // Placement ghost preview (wide wall slab with subtle front stripe so rotation angle is unmistakable)
    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0x62f0c2,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.ghostGroup = new THREE.Group();
    const gBox = new THREE.Mesh(new THREE.BoxGeometry(GRID_STEP - 0.1, 1.18, 0.72), this.ghostMat);
    gBox.position.y = 0.59;
    const gStripe = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_STEP - 0.04, 0.14, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xe6fff6, transparent: true, opacity: 0.78, depthWrite: false })
    );
    gStripe.position.set(0, 1.24, 0.24);
    this.ghostGroup.add(gBox, gStripe);
    this.ghostGroup.visible = false;
    this.scene.add(this.ghostGroup);

    // Fishing bobber, curved line, ripple ring, bite marker
    this.bobberGroup = new THREE.Group();
    const bobTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xe64833, roughness: 0.25 })
    );
    const bobBot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf4f9fc, roughness: 0.3 })
    );
    this.bobberGroup.add(bobTop, bobBot);
    this.bobberGroup.visible = false;
    this.scene.add(this.bobberGroup);

    this.linePositions = new Float32Array(12 * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3));
    this.fishingLine = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0xdff2fa, transparent: true, opacity: 0.82 })
    );
    this.fishingLine.visible = false;
    this.scene.add(this.fishingLine);

    this.rippleMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.34, 24),
      new THREE.MeshBasicMaterial({ color: 0x9ef0ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    this.rippleMesh.rotation.x = -Math.PI / 2;
    this.rippleMesh.position.y = 0.045;
    this.rippleMesh.visible = false;
    this.scene.add(this.rippleMesh);

    this.biteMarker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe066 })
    );
    this.biteMarker.visible = false;
    this.scene.add(this.biteMarker);

    this.resetWorld('TITLE_MENU');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private buildEnvironment(): void {
    // Shared ground & rock PBR materials updated per level theme
    this.iceMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.iceColor,
      roughnessMap: this.textures.iceRoughness,
      roughness: 0.32,
      metalness: 0.08,
      clearcoat: 0.68,
      clearcoatRoughness: 0.22,
    });
    this.snowMat = new THREE.MeshStandardMaterial({
      map: this.textures.snowColor,
      color: 0xd0e3ee,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.rockMat = new THREE.MeshStandardMaterial({ color: 0x263542, roughness: 0.9, metalness: 0.06 });

    // Container holding all per-level terrain, biome props, camp landmarks, and horizon scenery
    this.scene.add(this.envGroup);

    // 360° curving Aurora Borealis ribbons high in the arctic night sky
    for (let i = 0; i < 2; i++) {
      const geo = new THREE.CylinderGeometry(44 + i * 9, 44 + i * 9, 14, 48, 1, true, i * 1.4, Math.PI * 1.2);
      const mat = new THREE.MeshBasicMaterial({
        map: this.textures.aurora,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = 22 + i * 3;
      this.scene.add(mesh);
      this.auroraMeshes.push(mesh);
    }

    // Drifting 3D snowfall particle cloud
    const snowCount = 360;
    this.snowPositions = new Float32Array(snowCount * 3);
    this.snowVel = new Float32Array(snowCount * 2);
    for (let i = 0; i < snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 58;
      this.snowPositions[i * 3 + 1] = Math.random() * 19;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 58;
      this.snowVel[i * 2] = 0.8 + Math.random() * 1.2; // fall speed
      this.snowVel[i * 2 + 1] = Math.random() * Math.PI * 2; // sway phase
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const snowPointMat = new THREE.PointsMaterial({
      color: 0xeaf6ff,
      size: 0.16,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowPointMat);
    this.scene.add(this.snowPoints);
  }

  private loadBest(): { bestNights: number; bestFish: number } {
    try {
      const raw = localStorage.getItem(BEST_SCORE_KEY);
      if (!raw) return { bestNights: 0, bestFish: 0 };
      const p = JSON.parse(raw) as { bestNights?: number; bestFish?: number };
      return { bestNights: Number(p.bestNights) || 0, bestFish: Number(p.bestFish) || 0 };
    } catch {
      return { bestNights: 0, bestFish: 0 };
    }
  }

  private saveBest(): void {
    try {
      this.stats.bestNights = Math.max(this.stats.bestNights, this.stats.nightsSurvived);
      this.stats.bestFish = Math.max(this.stats.bestFish, this.stats.fishCaught);
      localStorage.setItem(BEST_SCORE_KEY, JSON.stringify({ bestNights: this.stats.bestNights, bestFish: this.stats.bestFish }));
    } catch {
      // ignore storage errors
    }
  }

  private loadCharacter(): CharacterGender {
    try {
      const raw = localStorage.getItem(CHARACTER_STORAGE_KEY);
      return raw === 'woman' ? 'woman' : 'man';
    } catch {
      return 'man';
    }
  }

  private saveCharacter(gender: CharacterGender): void {
    try {
      localStorage.setItem(CHARACTER_STORAGE_KEY, gender);
    } catch {
      // ignore storage errors
    }
  }

  private applyLevelTheme(level: LevelConfig): void {
    const th = level.theme;
    this.lakeRadius = level.lakeRadius;
    this.fog.density = th.fogDensity;
    this.iceMat.color.setHex(th.iceTintHex);
    this.snowMat.color.setHex(th.snowTintHex);
    this.rockMat.color.setHex(th.rockTintHex);
    this.hemiLight.color.setHex(th.hemiSkyHex);
    this.keyLight.color.setHex(th.keyLightHex);
    this.rimLight.color.setHex(th.rimLightHex);
    if (this.auroraMeshes[0]) {
      (this.auroraMeshes[0].material as THREE.MeshBasicMaterial).color.setHex(th.auroraHex);
    }
    if (this.auroraMeshes[1]) {
      (this.auroraMeshes[1].material as THREE.MeshBasicMaterial).color.setHex(th.auroraSecondaryHex);
    }
  }

  private rebuildEnvironmentForLevel(level: LevelConfig): void {
    // Dispose old biome geometry/materials cleanly with deduplication (never touching shared textures or materials)
    const oldGeos = new Set<THREE.BufferGeometry>();
    const oldMats = new Set<THREE.Material>();
    while (this.envGroup.children.length > 0) {
      const child = this.envGroup.children[0];
      this.envGroup.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          oldGeos.add(obj.geometry);
          const m = obj.material;
          if (Array.isArray(m)) {
            m.forEach((mat) => {
              if (mat !== this.iceMat && mat !== this.snowMat && mat !== this.rockMat) oldMats.add(mat);
            });
          } else if (m && m !== this.iceMat && m !== this.snowMat && m !== this.rockMat) {
            oldMats.add(m);
          }
        }
      });
    }
    oldGeos.forEach((g) => g.dispose());
    oldMats.forEach((m) => m.dispose());
    this.landmarkColliders = [];
    this.builtEnvLevelId = level.id;

    const rLake = level.lakeRadius;
    const biome = level.biome;

    // Distinct arena ground silhouette per biome (smooth circle, octagon canyon, jagged glacier, obsidian caldera, summit hex)
    const segs =
      biome === 'canyon' ? 8 : biome === 'glacier' ? 12 : biome === 'volcanic' ? 10 : biome === 'summit' ? 6 : 64;
    const lake = new THREE.Mesh(new THREE.CircleGeometry(rLake + 10, segs), this.iceMat);
    lake.rotation.x = -Math.PI / 2;
    lake.receiveShadow = true;
    this.envGroup.add(lake);

    const shoreRing = new THREE.Mesh(new THREE.RingGeometry(rLake + 2.4, 112, segs), this.snowMat);
    shoreRing.rotation.x = -Math.PI / 2;
    shoreRing.position.y = 0.04;
    shoreRing.receiveShadow = true;
    this.envGroup.add(shoreRing);

    // Subtle colored ground ring marker framing the camp boundary
    const edgeColor =
      biome === 'volcanic' ? 0xff5a26 : biome === 'glacier' ? 0x5ae2ff : biome === 'canyon' ? 0x9b7cff : biome === 'summit' ? 0xffd25a : 0xa6e3f7;
    const borderRing = new THREE.Mesh(
      new THREE.RingGeometry(rLake + 0.1, rLake + 0.65, segs),
      new THREE.MeshBasicMaterial({ color: edgeColor, transparent: true, opacity: biome === 'volcanic' ? 0.34 : 0.18, depthWrite: false })
    );
    borderRing.rotation.x = -Math.PI / 2;
    borderRing.position.y = 0.055;
    this.envGroup.add(borderRing);

    // Biome-specific outer horizon architecture
    if (biome === 'lake') {
      // Cozy classic snowbanks, rounded peaks, and dense snowy pine forest
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
        const dist = rLake + 3.8 + Math.random() * 2.2;
        const mound = new THREE.Mesh(new THREE.SphereGeometry(2.8 + Math.random() * 1.6, 10, 8), this.snowMat);
        mound.scale.set(1.4, 0.42 + Math.random() * 0.25, 1.2);
        mound.position.set(Math.cos(a) * dist, -0.1, Math.sin(a) * dist);
        mound.receiveShadow = true;
        this.envGroup.add(mound);
      }
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
        const dist = rLake + 13 + Math.random() * 9;
        const h = 8 + Math.random() * 12;
        const r = 6 + Math.random() * 5;
        const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), this.rockMat);
        peak.position.set(Math.cos(a) * dist, h * 0.42, Math.sin(a) * dist);
        peak.rotation.y = Math.random() * Math.PI;
        this.envGroup.add(peak);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.52, h * 0.44, 6), this.snowMat);
        cap.position.set(Math.cos(a) * dist, h * 0.72, Math.sin(a) * dist);
        cap.rotation.y = peak.rotation.y;
        this.envGroup.add(cap);
      }
      this.addPineRing(rLake, 64, 0.47, 0.22);
    } else if (biome === 'canyon') {
      // Dramatic flat-topped hexagonal basalt columns & windswept purple pines
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
        const dist = rLake + 5.2 + Math.random() * 8;
        const h = 6 + Math.random() * 13;
        const r = 2.2 + Math.random() * 2.4;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 6), this.rockMat);
        col.position.set(Math.cos(a) * dist, h * 0.46, Math.sin(a) * dist);
        col.rotation.y = Math.random() * Math.PI;
        this.envGroup.add(col);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.45, 6), this.snowMat);
        cap.position.set(Math.cos(a) * dist, h * 0.94, Math.sin(a) * dist);
        cap.rotation.y = col.rotation.y;
        this.envGroup.add(cap);
      }
      this.addPineRing(rLake, 24, 0.68, 0.2);
    } else if (biome === 'glacier') {
      // Pure polar amphitheater of towering translucent crystalline icebergs (zero trees!)
      const bergMat = new THREE.MeshPhysicalMaterial({
        color: 0x70deff,
        emissive: new THREE.Color(0x115270),
        emissiveIntensity: 0.28,
        roughness: 0.16,
        metalness: 0.08,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.88,
      });
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
        const dist = rLake + 5.0 + Math.random() * 10;
        const h = 7 + Math.random() * 15;
        const r = 2.6 + Math.random() * 3.8;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), i % 3 === 0 ? this.snowMat : bergMat);
        spire.position.set(Math.cos(a) * dist, h * 0.42, Math.sin(a) * dist);
        spire.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
        this.envGroup.add(spire);
      }
    } else if (biome === 'volcanic') {
      // Obsidian caldera walls with glowing geothermal magma fissures ringing the pass
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
        const dist = rLake + 6.5 + Math.random() * 9;
        const h = 9 + Math.random() * 15;
        const r = 4.2 + Math.random() * 3.8;
        const crag = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), this.rockMat);
        crag.position.set(Math.cos(a) * dist, h * 0.44, Math.sin(a) * dist);
        crag.rotation.y = Math.random() * Math.PI;
        this.envGroup.add(crag);
        if (i % 3 === 0) {
          const seam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 4.2), lavaMat);
          seam.position.set(Math.cos(a) * (rLake + 3.2), 0.08, Math.sin(a) * (rLake + 3.2));
          seam.rotation.y = -a + Math.PI / 2;
          this.envGroup.add(seam);
        }
      }
    } else {
      // Frost King Summit: colossal alpine granite spires & ancient stone arch ring framing the arena
      const runeMat = new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.68 });
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const dist = rLake + 8.5 + (i % 2) * 5.5;
        const h = 14 + Math.random() * 14;
        const r = 4.2 + Math.random() * 3.2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), this.rockMat);
        spire.position.set(Math.cos(a) * dist, h * 0.44, Math.sin(a) * dist);
        spire.rotation.y = Math.random() * Math.PI;
        this.envGroup.add(spire);
        if (i % 4 === 0) {
          const monolith = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 1.4), this.rockMat);
          monolith.position.set(Math.cos(a) * (rLake + 2.8), 3.1, Math.sin(a) * (rLake + 2.8));
          monolith.rotation.y = -a;
          const glow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 1.48), runeMat);
          glow.position.copy(monolith.position);
          glow.rotation.y = -a;
          this.envGroup.add(monolith, glow);
        }
      }
    }

    // Place level-unique playable landmarks inside the arena and register colliders
    for (const lm of level.landmarks) {
      const obj = createLandmarkModel(this.textures, lm.kind, lm.scale ?? 1);
      obj.position.set(lm.x, 0, lm.z);
      this.envGroup.add(obj);
      const rCol = (lm.kind === 'cairn' ? 0.8 : 1.08) * (lm.scale ?? 1);
      this.landmarkColliders.push({ x: lm.x, z: lm.z, r: rCol });
    }
  }

  private addPineRing(rLake: number, treeCount: number, hueBase: number, lightBase: number): void {
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.35, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x453122, roughness: 0.9 });
    const pineGeo = new THREE.ConeGeometry(1.15, 2.8, 7);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    const snowCapGeo = new THREE.ConeGeometry(0.68, 1.15, 7);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const foliageLow = new THREE.InstancedMesh(pineGeo, pineMat, treeCount);
    const foliageTop = new THREE.InstancedMesh(snowCapGeo, this.snowMat, treeCount);
    trunks.castShadow = !this.isSoftwareGl;
    foliageLow.castShadow = !this.isSoftwareGl;
    foliageLow.receiveShadow = true;

    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const dist = rLake + 4.8 + Math.random() * 6.5;
      const s = 0.82 + Math.random() * 0.48;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;

      _quat.setFromEuler(_euler.set(0, Math.random() * Math.PI * 2, 0));
      _mat4.compose(_v1.set(x, 0.68 * s, z), _quat, _scale.set(s, s, s));
      trunks.setMatrixAt(i, _mat4);

      _mat4.compose(_v1.set(x, 2.35 * s, z), _quat, _scale.set(s, s, s));
      foliageLow.setMatrixAt(i, _mat4);
      _color.setHSL(hueBase + (Math.random() - 0.5) * 0.04, 0.3, lightBase + Math.random() * 0.08);
      foliageLow.setColorAt(i, _color);

      _mat4.compose(_v1.set(x, 3.2 * s, z), _quat, _scale.set(s, s, s));
      foliageTop.setMatrixAt(i, _mat4);
    }
    trunks.instanceMatrix.needsUpdate = true;
    foliageLow.instanceMatrix.needsUpdate = true;
    foliageTop.instanceMatrix.needsUpdate = true;
    if (foliageLow.instanceColor) foliageLow.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    foliageLow.computeBoundingSphere();
    foliageTop.computeBoundingSphere();
    this.envGroup.add(trunks, foliageLow, foliageTop);
  }

  private resetWorld(nextMode: GameMode, levelId?: number): void {
    if (levelId !== undefined) {
      this.currentLevel = getLevelConfig(levelId);
    }
    const level = this.currentLevel;
    this.applyLevelTheme(level);
    if (this.builtEnvLevelId !== level.id) {
      this.rebuildEnvironmentForLevel(level);
    }

    this.mode = nextMode;
    this.day = 1;
    this.cycleTime = 4;
    this.prevPhase = 'DAY';
    this.bossSpawnedThisLevel = false;
    this.levelStarsEarned = 0;
    this.bannerText = nextMode === 'PLAYING' ? `Day 1 — Build your camp before night` : null;
    this.bannerKey = nextMode === 'PLAYING' ? 'dayStart' : null;
    this.bannerDay = 1;
    this.bannerTimer = nextMode === 'PLAYING' ? 3.5 : 0;
    this.gameOverReason = null;
    this.gameOverReasonKey = null;

    // Clear existing dynamic objects & dispose owned GPU resources
    for (const s of this.structures) {
      this.clearStructureTaskVisuals(s);
      this.scene.remove(s.group);
      disposeObject3D(s.group);
    }
    for (const n of this.nodes) {
      this.scene.remove(n.group);
      disposeObject3D(n.group);
    }
    for (const sm of this.snowmen) {
      this.scene.remove(sm.rig.root);
      disposeObject3D(sm.rig.root);
    }
    for (const wf of this.wolves) {
      this.scene.remove(wf.rig.root);
      disposeObject3D(wf.rig.root);
    }
    for (const fd of this.fishDrops) {
      this.scene.remove(fd.mesh);
      disposeObject3D(fd.mesh);
    }
    for (const pt of this.particles) {
      this.scene.remove(pt.mesh);
      (pt.mesh.material as THREE.Material).dispose();
    }
    for (const db of this.debris) {
      this.scene.remove(db.mesh);
      db.mesh.geometry.dispose();
      (db.mesh.material as THREE.Material).dispose();
    }
    for (const fm of this.family) {
      this.scene.remove(fm.rig.root);
      disposeObject3D(fm.rig.root);
    }
    if (this.dog) {
      this.scene.remove(this.dog.rig.root);
      disposeObject3D(this.dog.rig.root);
      this.dog = null;
    }
    this.structures = [];
    this.nodes = [];
    this.snowmen = [];
    this.wolves = [];
    this.fishDrops = [];
    this.particles = [];
    this.debris = [];
    this.family = [];

    this.inventory = { ...level.startInventory };
    this.selectedTool = 'act';
    this.buildRotationStep = 0;
    this.torchLit = false;
    this.torchFuel = 0;
    this.wolfHowlTimer = 8;
    this.wolfSpawnTimer = 5.5;
    this.dogBarkTimer = 10;
    this.outcomeTime = 0;
    this.celebrationBurstTimer = 0;
    this.stepSoundTimer = 0;
    this.activeTask = null;
    this.taskFxTimer = 0;
    this.taskHammerAnim = 0;
    this.pHp = 100;
    this.pWarmth = 100;
    this.pSitting = true;
    this.pKnockVx = 0;
    this.pKnockVz = 0;
    this.px = level.playerStart.x;
    this.pz = level.playerStart.z;
    this.pFacing = Math.atan2(level.playerStart.faceX - this.px, level.playerStart.faceZ - this.pz);
    this.snowmanSpawnTimer = 3.2;

    const best = this.loadBest();
    this.stats = {
      nightsSurvived: 0,
      fishCaught: 0,
      blocksBuilt: 0,
      snowmenMelted: 0,
      bestNights: best.bestNights,
      bestFish: best.bestFish,
    };

    // Place level-specific camp layout
    let firstHole: Structure3D | null = null;
    for (const st of level.structures) {
      const gx = Math.round(st.x / GRID_STEP);
      const gz = Math.round(st.z / GRID_STEP);
      const s = this.addStructure(
        st.type,
        gx,
        gz,
        st.x,
        st.z,
        st.hp ?? (st.type === 'tent' ? 250 : st.type === 'ice_block' ? 150 : st.type === 'ice_hole' ? 140 : 95),
        st.fuel,
        st.rotY
      );
      if (st.type === 'ice_hole' && !firstHole) firstHole = s;
    }

    // Place level-specific resource nodes across all 360° quadrants
    for (const p of level.nodes) {
      const group =
        p.type === 'snow'
          ? createSnowNodeModel(this.textures)
          : p.type === 'ice'
            ? createIceNodeModel(this.textures)
            : createWoodNodeModel(this.textures);
      group.position.set(p.x, 0, p.z);
      group.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(group);
      this.nodes.push({
        id: this.nextId++,
        type: p.type,
        x: p.x,
        z: p.z,
        amount: 4,
        maxAmount: 4,
        respawnTimer: 0,
        shake: 0,
        group,
      });
    }

    // Line already floating calmly in the first ice hole on arrival
    if (firstHole) {
      this.fishingActive = true;
      this.fishingHoleId = firstHole.id;
      this.fishingPhase = 'waiting';
      this.fishingTimer = 4.2;
    } else {
      this.fishingActive = false;
      this.fishingHoleId = null;
      this.fishingPhase = 'idle';
    }

    // Spawn cozy camp family (opposite-gender spouse + young girl) & loyal guard dog
    this.spawnFamily();
    this.spawnDog();

    this.camper.root.position.set(this.px, 0, this.pz);
    this.lastCamTarget.set(0.2, 0.9, 0.6);
    this.controls.target.copy(this.lastCamTarget);
    this.camera.position.set(nextMode === 'TITLE_MENU' ? 7.2 : 7.8, nextMode === 'TITLE_MENU' ? 5.4 : 6.2, nextMode === 'TITLE_MENU' ? 9.6 : 10.2);
    this.controls.update();

    this.emitHud(true);
  }

  private addStructure(
    type: StructureType,
    gx: number,
    gz: number,
    x: number,
    z: number,
    hp: number,
    fuel?: number,
    customRotationY?: number
  ): Structure3D {
    let group: THREE.Group;
    let campfire: CampfireRig | undefined;
    let tent: TentRig | undefined;

    if (type === 'tent') {
      tent = createCampHomeModel(this.textures, this.currentLevel.campStyle);
      group = tent.root;
    } else if (type === 'campfire') {
      campfire = createCampfireModel(this.textures);
      group = campfire.root;
    } else if (type === 'snow_wall') {
      group = createSnowWallModel(this.textures);
      group.rotation.y = customRotationY ?? Math.atan2(x, z);
    } else if (type === 'ice_block') {
      group = createIceBlockModel(this.textures);
      group.rotation.y = customRotationY ?? Math.atan2(x, z);
    } else {
      group = createIceHoleModel(this.textures);
    }

    group.position.set(x, 0, z);
    this.scene.add(group);
    const s: Structure3D = {
      id: this.nextId++,
      type,
      gx,
      gz,
      x,
      z,
      hp,
      maxHp: hp,
      fuel: type === 'campfire' ? (fuel ?? 88) : undefined,
      hitFlash: 0,
      placePop: 1,
      group,
      campfire,
      tent,
    };
    this.structures.push(s);
    return s;
  }

  // ==================== PUBLIC CONTROLS ====================

  public startGame(levelId?: number): void {
    sound.unlock();
    sound.playIgnite();
    this.resetWorld('PLAYING', levelId ?? this.currentLevel.id);
  }

  public previewLevel(levelId: number): void {
    this.resetWorld('TITLE_MENU', levelId);
  }

  public returnToTitle(): void {
    this.resetWorld('TITLE_MENU', this.currentLevel.id);
  }

  public setTourPaused(paused: boolean): void {
    this.tourPaused = paused;
    this.joyX = 0;
    this.joyY = 0;
    this.emitHud(true);
  }

  public setTitleStartBlocked(blocked: boolean): void {
    this.titleStartBlocked = blocked;
  }

  public setCharacter(gender: CharacterGender): void {
    if (this.character === gender) return;
    this.character = gender;
    this.saveCharacter(gender);
    const oldRoot = this.camper.root;
    const prevPos = oldRoot.position.clone();
    const prevRotY = oldRoot.rotation.y;
    this.scene.remove(oldRoot);
    disposeObject3D(oldRoot);

    this.camper = createCamperModel(this.textures, gender);
    this.camper.root.position.copy(prevPos);
    this.camper.root.rotation.y = prevRotY;
    this.scene.add(this.camper.root);
    // Update spouse role immediately to match the selected character
    this.spawnFamily();
    this.spawnBurst(this.px, 1.0, this.pz, gender === 'woman' ? 0x9ce3ff : 0xf7cf6c, 8, 1.9);
    this.emitHud(true);
  }

  private spawnFamily(): void {
    for (const fm of this.family) {
      this.scene.remove(fm.rig.root);
      disposeObject3D(fm.rig.root);
    }
    this.family = [];

    const tent = this.structures.find((s) => s.type === 'tent');
    const baseX = tent ? tent.x + 2.35 : 0.4;
    const baseZ = tent ? tent.z : -1.2;
    const spouseRole: FamilyRole = this.character === 'man' ? 'wife' : 'husband';
    const roles: Array<{ role: FamilyRole; ox: number; oz: number }> = [
      { role: spouseRole, ox: 0.25, oz: -1.15 },
      { role: 'girl', ox: 0.95, oz: 1.05 },
    ];

    for (const entry of roles) {
      const rig = createFamilyMemberModel(this.textures, entry.role);
      const sx = baseX + entry.ox;
      const sz = baseZ + entry.oz;
      rig.root.position.set(sx, 0, sz);
      this.scene.add(rig.root);
      this.family.push({
        role: entry.role,
        rig,
        x: sx,
        z: sz,
        targetX: sx,
        targetZ: sz,
        facing: Math.atan2(this.px - sx, this.pz - sz),
        walkPhase: 0,
        waitTimer: 1.2 + Math.random() * 2.2,
        enterProgress: 0,
        waveTimer: entry.role === 'girl' ? 2.5 : 4.2,
      });
    }
  }

  private spawnDog(): void {
    if (this.dog) {
      this.scene.remove(this.dog.rig.root);
      disposeObject3D(this.dog.rig.root);
      this.dog = null;
    }
    const rig = createDogModel(this.textures);
    const sx = this.px - 1.5;
    const sz = this.pz + 1.3;
    rig.root.position.set(sx, 0, sz);
    this.scene.add(rig.root);
    this.dog = {
      rig,
      x: sx,
      z: sz,
      facing: Math.atan2(this.px - sx, this.pz - sz),
      walkPhase: 0,
      hp: 120,
      maxHp: 120,
      hitFlash: 0,
      knockVx: 0,
      knockVz: 0,
      downed: false,
      injuredYelpCooldown: 0,
      attackCooldown: 0.2,
      barkCooldown: 4.5,
      lungeTimer: 0,
      waitTimer: 1.5,
      targetX: sx,
      targetZ: sz,
    };
  }

  /**
   * Returns only the single closest living snowman within tight melee reach.
   * Prefers snowmen in front of the player so swings never damage distant enemies across camp.
   */
  private findNearestSnowmanInReach(maxDist: number): Snowman3D | null {
    let best: Snowman3D | null = null;
    let bestScore = Infinity;
    const fx = Math.sin(this.pFacing);
    const fz = Math.cos(this.pFacing);

    for (const s of this.snowmen) {
      if (s.melting > 0) continue;
      const dx = s.x - this.px;
      const dz = s.z - this.pz;
      const d = Math.hypot(dx, dz);
      // Account for larger brute/boss body radius slightly, capped tightly
      const bodyBonus = s.variant === 'boss' ? 0.55 : s.variant === 'brute' ? 0.25 : 0;
      if (d > maxDist + bodyBonus) continue;

      // Require enemies beyond close point-blank range (1.35u) to be roughly in front arc (~140° cone)
      if (d > 1.35) {
        const dot = (dx * fx + dz * fz) / d;
        if (dot < -0.15) continue;
      }

      if (d < bestScore) {
        bestScore = d;
        best = s;
      }
    }
    return best;
  }

  public triggerAttack(): void {
    if (this.mode !== 'PLAYING' || this.tourPaused) return;
    sound.unlock();
    if (this.attackCooldownTimer > 0) return;
    this.pSitting = false;
    this.swingTimer = 0.28;
    this.attackCooldownTimer = this.attackCooldownDuration;

    // Hit the closest living wolf or snowman within tight melee reach
    const sm = this.findNearestSnowmanInReach(MELEE_RANGE);
    const wf = this.findNearestWolfInReach(MELEE_RANGE + 0.15);
    if (wf && (!sm || dist2(this.px, this.pz, wf.x, wf.z) < dist2(this.px, this.pz, sm.x, sm.z))) {
      this.hitWolf(wf);
      return;
    }
    if (sm) {
      this.hitSnowman(sm);
      return;
    }

    // Or chop a nearby resource node!
    const node = this.nodes.find((n) => n.amount > 0 && dist2(this.px, this.pz, n.x, n.z) < 2.65);
    if (node) {
      this.gatherNode(node);
      return;
    }

    // Crisp visual swing & frost/fire burst right in front of the player
    if (this.torchLit) {
      sound.playTorchHit();
      const fx = this.px + Math.sin(this.pFacing) * 1.15;
      const fz = this.pz + Math.cos(this.pFacing) * 1.15;
      this.spawnBurst(fx, 0.95, fz, 0xff9b38, 9, 2.8);
      this.torchFuel = Math.max(0, this.torchFuel - 1.5);
      if (this.torchFuel <= 0) this.torchLit = false;
    } else {
      sound.playHitSnowman();
      const fx = this.px + Math.sin(this.pFacing) * 1.1;
      const fz = this.pz + Math.cos(this.pFacing) * 1.1;
      this.spawnBurst(fx, 0.9, fz, 0xc7f2ff, 6, 2.0);
    }
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.mode === 'PLAYING') {
      this.mode = 'PAUSED';
      this.emitHud(true);
    } else if (this.mode === 'PAUSED') {
      this.mode = 'PLAYING';
      this.lastTime = performance.now();
      this.emitHud(true);
    }
  }

  public selectTool(tool: ToolId): void {
    sound.unlock();
    if (tool === 'eat') {
      this.eatFish();
      return;
    }
    this.selectedTool = tool;
    this.emitHud(true);
  }

  public rotateBuild(): void {
    sound.unlock();
    this.buildRotationStep = (this.buildRotationStep + 1) % 4;
    sound.playSitToggle(true);
    this.emitHud(true);
  }

  public toggleTorch(): void {
    if (this.mode !== 'PLAYING') return;
    sound.unlock();
    if (this.torchLit) {
      this.torchLit = false;
      sound.playTorchToggle(false);
      this.emitHud(true);
      return;
    }
    // Allow taking fire when near a burning campfire or the tent hearth doorway
    const fire = this.structures.find(
      (s) =>
        (s.type === 'campfire' && (s.fuel ?? 0) > 4 && dist2(this.px, this.pz, s.x, s.z) < 4.5) ||
        (s.type === 'tent' && dist2(this.px, this.pz, s.x, s.z) < 4.6)
    );
    if (!fire) {
      sound.playDeny();
      return;
    }
    this.torchLit = true;
    this.torchFuel = 100;
    sound.playTorchToggle(true);
    this.spawnBurst(this.px, 1.15, this.pz, 0xffaa38, 12, 2.6);
    this.emitHud(true);
  }

  public setMoveVector(x: number, y: number): void {
    this.joyX = clamp(x, -1, 1);
    this.joyY = clamp(y, -1, 1);
  }

  public rotateCameraBy(deltaRadians: number): void {
    this.orbitTargetVel += deltaRadians;
  }

  public zoomIn(): void {
    const dir = _v1.subVectors(this.camera.position, this.controls.target);
    const nextDist = clamp(dir.length() - 2.6, this.controls.minDistance, this.controls.maxDistance);
    dir.setLength(nextDist);
    this.camera.position.copy(this.controls.target).add(dir);
    this.emitHud(true);
  }

  public zoomOut(): void {
    const dir = _v1.subVectors(this.camera.position, this.controls.target);
    const nextDist = clamp(dir.length() + 2.6, this.controls.minDistance, this.controls.maxDistance);
    dir.setLength(nextDist);
    this.camera.position.copy(this.controls.target).add(dir);
    this.emitHud(true);
  }

  public resetZoom(): void {
    const dir = _v1.subVectors(this.camera.position, this.controls.target);
    dir.setLength(13.5);
    this.camera.position.copy(this.controls.target).add(dir);
    this.emitHud(true);
  }

  public toggleSit(): void {
    if (this.mode !== 'PLAYING') return;
    sound.unlock();
    this.pSitting = !this.pSitting;
    sound.playSitToggle(this.pSitting);
    this.emitHud(true);
  }

  public eatFish(): void {
    if (this.mode !== 'PLAYING') return;
    sound.unlock();
    if (this.inventory.fish <= 0) {
      sound.playDeny();
      return;
    }
    this.inventory.fish -= 1;
    this.pHp = Math.min(this.pMaxHp, this.pHp + 28);
    this.pWarmth = Math.min(this.pMaxWarmth, this.pWarmth + 35);
    sound.playEat();
    this.spawnBurst(this.px, 1.1, this.pz, 0x9ff0b8, 10, 2.2);
    this.emitHud(true);
  }

  public toggleMute(): void {
    sound.unlock();
    sound.toggleMute();
    this.emitHud(true);
  }

  public triggerPrimaryAction(): void {
    if (this.mode !== 'PLAYING') return;
    sound.unlock();

    if (this.selectedTool !== 'act' && this.selectedTool !== 'eat') {
      const spot = this.getBuildSpotInFront();
      this.tryPlace(this.selectedTool, spot.gx, spot.gz, spot.x, spot.z);
      return;
    }

    // 1. Reel in fish immediately if bite!
    if (this.fishingActive && this.fishingPhase === 'bite') {
      this.reelInFish();
      return;
    }

    // 2. Whack the closest living wolf or snowman in melee reach
    const sm = this.findNearestSnowmanInReach(MELEE_RANGE);
    const wf = this.findNearestWolfInReach(MELEE_RANGE + 0.15);
    if (wf && (!sm || dist2(this.px, this.pz, wf.x, wf.z) < dist2(this.px, this.pz, sm.x, sm.z))) {
      this.hitWolf(wf);
      return;
    }
    if (sm) {
      this.hitSnowman(sm);
      return;
    }

    // 2b. Resume an unfinished nearby structure if standing next to one
    const unfinished = this.findNearestUnfinished(4.0);
    if (unfinished) {
      this.pSitting = false;
      this.activeTask = { kind: 'build', targetId: unfinished.id };
      this.emitHud(true);
      return;
    }

    // 3. Cast/pull fishing hole (only completed holes)
    const hole = this.findNearestBuiltStructure('ice_hole', 4.2);
    if (hole) {
      if (this.fishingActive && this.fishingHoleId === hole.id) {
        this.fishingActive = false;
        this.fishingHoleId = null;
        this.fishingPhase = 'idle';
      } else {
        this.castFishing(hole);
      }
      this.emitHud(true);
      return;
    }

    // 4. Stoke or sit by campfire (only completed campfires)
    const fire = this.findNearestBuiltStructure('campfire', 3.4);
    if (fire) {
      if ((fire.fuel ?? 0) < 78 && this.inventory.wood > 0) {
        this.inventory.wood -= 1;
        fire.fuel = Math.min(100, (fire.fuel ?? 0) + 42);
        sound.playIgnite();
        this.spawnBurst(fire.x, 0.7, fire.z, 0xffb347, 10, 2.8);
      } else {
        this.pSitting = !this.pSitting;
        this.pFacing = Math.atan2(fire.x - this.px, fire.z - this.pz);
        sound.playSitToggle(this.pSitting);
      }
      this.emitHud(true);
      return;
    }

    // 5. Gather nearby resource node
    const node = this.nodes.find((n) => n.amount > 0 && dist2(this.px, this.pz, n.x, n.z) < 2.9);
    if (node) {
      this.gatherNode(node);
      return;
    }

    // 6. Toggle cozy sit anywhere else
    this.pSitting = !this.pSitting;
    sound.playSitToggle(this.pSitting);
    this.emitHud(true);
  }

  public triggerRemoveNearest(): void {
    if (this.mode !== 'PLAYING') return;
    sound.unlock();
    const target = this.findNearestRemovable(3.8);
    if (!target) {
      sound.playDeny();
      return;
    }
    this.pSitting = false;
    this.fishingActive = false;
    this.fishingHoleId = null;
    this.fishingPhase = 'idle';
    this.activeTask = { kind: 'remove', targetId: target.id };
    this.ensureStructureTaskVisuals(target);
    this.emitHud(true);
  }

  private isStructureBuilt(s: Structure3D): boolean {
    return s.buildProgress === undefined || s.buildProgress >= 1;
  }

  private findNearestBuiltStructure(type: StructureType, maxDist: number): Structure3D | null {
    let best: Structure3D | null = null;
    let bestD = maxDist;
    for (const s of this.structures) {
      if (s.type !== type || !this.isStructureBuilt(s)) continue;
      const d = dist2(this.px, this.pz, s.x, s.z);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  private findNearestUnfinished(maxDist: number): Structure3D | null {
    let best: Structure3D | null = null;
    let bestD = maxDist;
    for (const s of this.structures) {
      if (s.type === 'tent' || this.isStructureBuilt(s)) continue;
      const d = dist2(this.px, this.pz, s.x, s.z);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  private findNearestRemovable(maxDist: number): Structure3D | null {
    let best: Structure3D | null = null;
    let bestD = maxDist;
    for (const s of this.structures) {
      if (s.type === 'tent') continue;
      const d = dist2(this.px, this.pz, s.x, s.z);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  private ensureStructureTaskVisuals(s: Structure3D): void {
    if (!s.scaffoldGroup) {
      const sg = new THREE.Group();
      const stakeMat = new THREE.MeshStandardMaterial({
        color: 0xd9a05b,
        roughness: 0.85,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x73f2c9,
        transparent: true,
        opacity: 0.5,
      });
      const r = s.type === 'snow_wall' || s.type === 'ice_block' ? 0.92 : 0.72;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r + 0.04, 20), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      sg.add(ring);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.58, 5), stakeMat);
        stake.position.set(Math.cos(ang) * r * 0.85, 0.29, Math.sin(ang) * r * 0.85);
        sg.add(stake);
      }
      sg.position.set(s.x, 0, s.z);
      this.scene.add(sg);
      s.scaffoldGroup = sg;
    }

    if (!s.progressBg || !s.progressFill) {
      const bg = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 0.14),
        new THREE.MeshBasicMaterial({ color: 0x091620, transparent: true, opacity: 0.86, depthTest: false })
      );
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(1.06, 0.085),
        new THREE.MeshBasicMaterial({ color: 0x62f0c2, depthTest: false })
      );
      bg.renderOrder = 20;
      fill.renderOrder = 21;
      const yPos = s.type === 'ice_hole' ? 0.95 : 1.75;
      bg.position.set(s.x, yPos, s.z);
      fill.position.set(s.x, yPos, s.z);
      this.scene.add(bg);
      this.scene.add(fill);
      s.progressBg = bg;
      s.progressFill = fill;
    }
  }

  private clearStructureTaskVisuals(s: Structure3D): void {
    if (s.scaffoldGroup) {
      this.scene.remove(s.scaffoldGroup);
      disposeObject3D(s.scaffoldGroup);
      s.scaffoldGroup = undefined;
    }
    if (s.progressBg) {
      this.scene.remove(s.progressBg);
      s.progressBg.geometry.dispose();
      (s.progressBg.material as THREE.Material).dispose();
      s.progressBg = undefined;
    }
    if (s.progressFill) {
      this.scene.remove(s.progressFill);
      s.progressFill.geometry.dispose();
      (s.progressFill.material as THREE.Material).dispose();
      s.progressFill = undefined;
    }
  }

  private spawnRemovalDebris(s: Structure3D): void {
    const color =
      s.type === 'snow_wall'
        ? 0xe8f4fc
        : s.type === 'ice_block' || s.type === 'ice_hole'
          ? 0x8be2ff
          : 0x8c5a32;
    for (let i = 0; i < 6; i++) {
      if (this.debris.length > 72) break;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.16 + Math.random() * 0.1, 0),
        new THREE.MeshStandardMaterial({ color, roughness: s.type === 'ice_block' ? 0.25 : 0.85 })
      );
      mesh.position.set(s.x + (Math.random() - 0.5) * 0.6, 0.35 + Math.random() * 0.6, s.z + (Math.random() - 0.5) * 0.6);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 2.5;
      this.debris.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 3.4 + Math.random() * 2.6,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 12,
        ry: (Math.random() - 0.5) * 12,
        rz: (Math.random() - 0.5) * 12,
        gravity: 13,
        groundY: 0.14,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.45,
        startScale: 1,
      });
    }
  }

  private finishRemoveStructure(s: Structure3D): void {
    // Refund part of the materials when dismantling
    if (s.type === 'snow_wall') {
      this.inventory.snow += 2;
      sound.playBuildSnow();
    } else if (s.type === 'ice_block') {
      this.inventory.ice += s.hp > s.maxHp * 0.6 ? 2 : 1;
      sound.playBuildIce();
    } else if (s.type === 'campfire') {
      this.inventory.wood += 2;
      sound.playGather('wood');
    } else if (s.type === 'ice_hole') {
      this.inventory.ice += 1;
      sound.playBuildIce();
    }
    if (this.fishingHoleId === s.id) {
      this.fishingActive = false;
      this.fishingHoleId = null;
      this.fishingPhase = 'idle';
    }
    this.spawnRemovalDebris(s);
    this.clearStructureTaskVisuals(s);
    this.scene.remove(s.group);
    disposeObject3D(s.group);
    this.structures = this.structures.filter((st) => st.id !== s.id);
    this.shakeTimer = 0.09;
    this.emitHud(true);
  }

  private getBuildSpotInFront(): { gx: number; gz: number; x: number; z: number } {
    const rawX = this.px + Math.sin(this.pFacing) * 2.4;
    const rawZ = this.pz + Math.cos(this.pFacing) * 2.4;
    const gx = Math.round(rawX / GRID_STEP);
    const gz = Math.round(rawZ / GRID_STEP);
    return { gx, gz, x: gx * GRID_STEP, z: gz * GRID_STEP };
  }

  private canPlace(tool: Exclude<ToolId, 'act' | 'eat'>, x: number, z: number): boolean {
    if (!canAfford(this.inventory, BUILD_RECIPES[tool].cost)) return false;
    if (Math.hypot(x, z) > this.lakeRadius - 1.4) return false;
    for (const s of this.structures) {
      if (dist2(x, z, s.x, s.z) < (s.type === 'tent' ? 2.5 : 1.55)) return false;
    }
    if ((tool === 'snow_wall' || tool === 'ice_block') && dist2(x, z, this.px, this.pz) < 1.3) return false;
    for (const n of this.nodes) {
      if (n.amount > 0 && dist2(x, z, n.x, n.z) < 1.65) return false;
    }
    for (const lm of this.landmarkColliders) {
      if (dist2(x, z, lm.x, lm.z) < lm.r + 1.0) return false;
    }
    return true;
  }

  private tryPlace(tool: Exclude<ToolId, 'act' | 'eat'>, gx: number, gz: number, x: number, z: number): void {
    if (!this.canPlace(tool, x, z)) {
      sound.playDeny();
      return;
    }
    const r = BUILD_RECIPES[tool];
    this.inventory.snow -= r.cost.snow ?? 0;
    this.inventory.ice -= r.cost.ice ?? 0;
    this.inventory.wood -= r.cost.wood ?? 0;
    const rotY =
      tool === 'snow_wall' || tool === 'ice_block'
        ? this.buildRotationStep * (Math.PI / 4)
        : undefined;
    const s = this.addStructure(tool, gx, gz, x, z, r.hp, undefined, rotY);
    s.buildProgress = 0.08;
    s.buildDuration =
      tool === 'ice_block' ? 2.1 : tool === 'snow_wall' ? 1.8 : tool === 'ice_hole' ? 1.7 : 1.6;
    s.placePop = 0;
    s.group.scale.set(0.92, 0.14, 0.92);
    this.ensureStructureTaskVisuals(s);
    this.pSitting = false;
    this.fishingActive = false;
    this.fishingHoleId = null;
    this.fishingPhase = 'idle';
    // Camper walks up and actively constructs the obstacle like real life!
    this.activeTask = { kind: 'build', targetId: s.id };
    this.pFacing = Math.atan2(x - this.px, z - this.pz);
    this.spawnBurst(x, 0.25, z, tool === 'campfire' ? 0xd9a05b : 0xdbf4ff, 6, 1.8);
    // Automatically deselect the building tool after starting construction
    this.selectedTool = 'act';
    this.emitHud(true);
  }

  private castFishing(hole: Structure3D): void {
    this.fishingActive = true;
    this.fishingHoleId = hole.id;
    this.fishingPhase = 'waiting';
    this.fishingTimer = 2.4 + Math.random() * 2.6;
    this.pFacing = Math.atan2(hole.x - this.px, hole.z - this.pz);
    sound.playCast();
  }

  private reelInFish(): void {
    const hole = this.structures.find((s) => s.id === this.fishingHoleId);
    if (hole) {
      const fish = createFishModel();
      fish.position.set(hole.x, 0.2, hole.z);
      this.scene.add(fish);
      const dx = this.px - hole.x;
      const dz = this.pz - hole.z;
      const d = Math.hypot(dx, dz) || 1;
      this.fishDrops.push({
        mesh: fish,
        x: hole.x,
        y: 0.25,
        z: hole.z,
        vx: (dx / d) * 1.6,
        vy: 5.4,
        vz: (dz / d) * 1.6,
        life: 0,
        maxLife: 2.6,
      });
      this.spawnBurst(hole.x, 0.2, hole.z, 0xc7f5ff, 12, 3.0);
    }
    this.inventory.fish += 1;
    this.stats.fishCaught += 1;
    this.saveBest();
    sound.playCatchFish();
    this.fishingPhase = 'waiting';
    this.fishingTimer = 2.8 + Math.random() * 2.8;
    this.emitHud(true);
  }

  private gatherNode(node: ResourceNode3D): void {
    this.pSitting = false;
    this.pFacing = Math.atan2(node.x - this.px, node.z - this.pz);
    node.amount -= 1;
    node.shake = 1;
    const gain = node.type === 'snow' ? 2 : 1;
    this.inventory[node.type] += gain;
    sound.playGather(node.type);
    const col = node.type === 'ice' ? 0x9ce3ff : node.type === 'snow' ? 0xf2f9fc : 0xb88154;
    this.spawnBurst(node.x, 0.65, node.z, col, 9, 2.5);
    if (node.amount <= 0) node.group.visible = false;
    this.emitHud(true);
  }

  private hitSnowman(sm: Snowman3D): void {
    this.pSitting = false;
    const dx = sm.x - this.px;
    const dz = sm.z - this.pz;
    const d = Math.hypot(dx, dz) || 1;
    this.pFacing = Math.atan2(dx, dz);
    this.swingTimer = 0.28;
    this.attackCooldownTimer = this.attackCooldownDuration;

    const usingFire = this.torchLit && this.torchFuel > 0;
    const dmg = usingFire ? 44 : 28;
    const knock = usingFire ? 10.4 : 8.2;
    sm.hp -= dmg;
    sm.hitFlash = 1;
    sm.knockVx = (dx / d) * knock;
    sm.knockVz = (dz / d) * knock;
    if (usingFire) {
      sound.playTorchHit();
      this.spawnBurst(sm.x, 1.25, sm.z, 0xff8c26, 16, 4.2);
      this.spawnBurst(sm.x, 1.2, sm.z, 0xffe082, 8, 3.2);
      this.torchFuel = Math.max(0, this.torchFuel - 4);
      if (this.torchFuel <= 0) this.torchLit = false;
    } else {
      sound.playHitSnowman();
      this.spawnBurst(sm.x, 1.2, sm.z, 0xe4f3fa, 14, 3.6);
    }
    this.shakeTimer = usingFire ? 0.17 : 0.12;

    if (sm.hp <= 0) {
      this.destroySnowman(sm, dx / d, dz / d, true);
      this.stats.snowmenMelted += 1;
      this.inventory.snow += 2;
      if (Math.random() < 0.6) this.inventory.ice += 1;
      this.shakeTimer = 0.24;
      sound.playSnowmanMelt();
    }
    this.emitHud(true);
  }

  private destroySnowman(sm: Snowman3D, pushX: number, pushZ: number, removeFromList: boolean): void {
    const scale = sm.variant === 'boss' ? 1.52 : sm.variant === 'brute' ? 1.24 : sm.variant === 'stalker' ? 0.94 : 1.0;
    const bodyHex =
      sm.variant === 'boss' ? 0xc4e3fa : sm.variant === 'brute' ? 0xa4d4f0 : sm.variant === 'stalker' ? 0xd6cff0 : 0xdeeff7;
    const iceHex =
      sm.variant === 'boss' ? 0x7be0ff : sm.variant === 'brute' ? 0x6cc4ee : sm.variant === 'stalker' ? 0xb58df0 : 0x93dcf7;
    const hatHex = sm.variant === 'boss' ? 0xffc845 : 0x222933;

    const addPiece = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      ox: number,
      oy: number,
      oz: number,
      speed: number,
      up: number,
      groundY: number
    ) => {
      if (this.debris.length > 72) {
        geo.dispose();
        mat.dispose();
        return;
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(sm.x + ox * scale, oy * scale, sm.z + oz * scale);
      mesh.castShadow = !this.isSoftwareGl;
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      this.debris.push({
        mesh,
        vx: Math.cos(angle) * speed + pushX * (2.6 + Math.random() * 1.4),
        vy: up + Math.random() * 2.2,
        vz: Math.sin(angle) * speed + pushZ * (2.6 + Math.random() * 1.4),
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        gravity: 13.5,
        groundY: groundY * scale,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.75,
        startScale: 1,
      });
    };

    // 3 tumbling snowball body chunks exploding apart
    addPiece(new THREE.DodecahedronGeometry(0.38 * scale, 1), new THREE.MeshStandardMaterial({ map: this.textures.snowColor, color: bodyHex, roughness: 0.88 }), 0, 0.55, 0, 3.2, 4.2, 0.28);
    addPiece(new THREE.DodecahedronGeometry(0.28 * scale, 1), new THREE.MeshStandardMaterial({ map: this.textures.snowColor, color: bodyHex, roughness: 0.88 }), 0.14, 1.18, -0.1, 3.8, 5.2, 0.22);
    addPiece(new THREE.DodecahedronGeometry(0.23 * scale, 1), new THREE.MeshStandardMaterial({ map: this.textures.snowColor, color: bodyHex, roughness: 0.86 }), -0.12, 1.72, 0.08, 4.4, 6.0, 0.19);

    // Extra packed snow fragments
    for (let i = 0; i < 4; i++) {
      addPiece(
        new THREE.DodecahedronGeometry((0.12 + Math.random() * 0.08) * scale, 0),
        new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.9 }),
        (Math.random() - 0.5) * 0.4,
        0.9 + Math.random() * 0.8,
        (Math.random() - 0.5) * 0.4,
        4.6 + Math.random() * 2.2,
        4.2,
        0.1
      );
    }

    // 3 shattering ice crystal shards
    for (let i = 0; i < 3; i++) {
      addPiece(
        new THREE.ConeGeometry(0.11 * scale, 0.36 * scale, 4),
        new THREE.MeshStandardMaterial({ color: iceHex, emissive: new THREE.Color(iceHex), emissiveIntensity: 0.22, roughness: 0.18, metalness: 0.1 }),
        (Math.random() - 0.5) * 0.5,
        1.3 + Math.random() * 0.4,
        (Math.random() - 0.5) * 0.3,
        4.2 + Math.random() * 2.0,
        5.5,
        0.1
      );
    }

    // 2 spinning twig branch arms
    for (const sx of [-1, 1]) {
      addPiece(
        new THREE.CylinderGeometry(0.035 * scale, 0.05 * scale, 0.72 * scale, 5),
        new THREE.MeshStandardMaterial({ map: this.textures.woodGrain, color: 0x422b1b, roughness: 0.92 }),
        sx * 0.5,
        1.25,
        0,
        3.9,
        5.0,
        0.06
      );
    }

    // Orange carrot nose flying forward
    addPiece(
      new THREE.ConeGeometry(0.06 * scale, 0.32 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0xf27d24, roughness: 0.58 }),
      0,
      1.72,
      0.34,
      4.5,
      5.6,
      0.06
    );

    // Crooked top hat or golden Frost King crown popping high into the air!
    addPiece(
      sm.variant === 'boss'
        ? new THREE.CylinderGeometry(0.32 * scale, 0.26 * scale, 0.24 * scale, 6)
        : new THREE.CylinderGeometry(0.24 * scale, 0.32 * scale, 0.42 * scale, 8),
      new THREE.MeshStandardMaterial({ color: hatHex, roughness: sm.variant === 'boss' ? 0.32 : 0.72, metalness: sm.variant === 'boss' ? 0.75 : 0.12 }),
      0,
      2.15,
      0,
      2.1,
      7.2,
      0.22
    );

    // Crisp shatter burst cloud
    this.spawnBurst(sm.x, 1.15 * scale, sm.z, 0xe8f6ff, 18, 4.8);
    this.spawnBurst(sm.x, 1.35 * scale, sm.z, iceHex, 10, 4.2);

    this.scene.remove(sm.rig.root);
    disposeObject3D(sm.rig.root);
    if (removeFromList) {
      const idx = this.snowmen.indexOf(sm);
      if (idx >= 0) this.snowmen.splice(idx, 1);
    }
  }

  private spawnSnowman(isNight: boolean, forceVariant?: SnowmanVariant): void {
    const a = Math.random() * Math.PI * 2;
    const r = this.lakeRadius - 0.9;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;

    const e = this.currentLevel.enemies;
    let variant: SnowmanVariant = forceVariant ?? 'normal';
    if (!forceVariant) {
      const roll = Math.random();
      if (roll < e.bruteChance) variant = 'brute';
      else if (roll < e.bruteChance + e.stalkerChance) variant = 'stalker';
    }

    const rig = createSnowmanModel(this.textures, variant);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    const hpMult = variant === 'boss' ? 2.65 : variant === 'brute' ? 1.55 : variant === 'stalker' ? 0.85 : 1.0;
    const spdMult = variant === 'boss' ? 0.82 : variant === 'brute' ? 0.86 : variant === 'stalker' ? 1.24 : 1.0;
    const dmgMult = variant === 'boss' ? 1.65 : variant === 'brute' ? 1.35 : variant === 'stalker' ? 0.95 : 1.0;
    const hp = Math.round(((isNight ? e.baseHp * 1.15 : e.baseHp) + (this.day - 1) * 10) * hpMult);

    this.snowmen.push({
      id: this.nextId++,
      variant,
      damage: Math.round(e.damage * dmgMult),
      x,
      z,
      hp,
      maxHp: hp,
      speed: (e.baseSpeed + Math.min(0.9, (this.day - 1) * 0.14) + (isNight ? 0.2 : 0)) * spdMult,
      attackCooldown: 0.4,
      hitFlash: 0,
      knockVx: 0,
      knockVz: 0,
      walkPhase: Math.random() * 6,
      lungeTimer: 0,
      melting: 0,
      rig,
    });
  }

  private findNearestWolfInReach(maxDist: number): Wolf3D | null {
    let best: Wolf3D | null = null;
    let bestDist = Infinity;
    const fx = Math.sin(this.pFacing);
    const fz = Math.cos(this.pFacing);

    for (const w of this.wolves) {
      if (w.fleeing) continue;
      const dx = w.x - this.px;
      const dz = w.z - this.pz;
      const d = Math.hypot(dx, dz);
      if (d > maxDist) continue;
      if (d > 1.35) {
        const dot = (dx * fx + dz * fz) / d;
        if (dot < -0.2) continue;
      }
      if (d < bestDist) {
        bestDist = d;
        best = w;
      }
    }
    return best;
  }

  private spawnWolf(): void {
    const a = Math.random() * Math.PI * 2;
    const r = this.lakeRadius - 1.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;

    const e = this.currentLevel.enemies;
    const hp = Math.round(e.baseHp * 0.88 + (this.day - 1) * 12);
    const speed = 3.25 + (this.currentLevel.id - 3) * 0.25 + Math.min(0.45, (this.day - 1) * 0.1);
    const damage = Math.round(e.damage * 0.95);
    const rig = createWolfModel(this.textures);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    this.wolves.push({
      id: this.nextId++,
      x,
      z,
      hp,
      maxHp: hp,
      speed,
      damage,
      facing: Math.atan2(this.px - x, this.pz - z),
      attackCooldown: 0.5,
      hitFlash: 0,
      knockVx: 0,
      knockVz: 0,
      walkPhase: Math.random() * 6,
      lungeTimer: 0,
      howlCooldown: 9 + Math.random() * 6,
      fleeing: false,
      fleeTimer: 0,
      rig,
    });
    sound.playWolfHowl(0.88);
  }

  private hitWolf(wf: Wolf3D): void {
    this.pSitting = false;
    const dx = wf.x - this.px;
    const dz = wf.z - this.pz;
    const d = Math.hypot(dx, dz) || 1;
    this.pFacing = Math.atan2(dx, dz);
    this.swingTimer = 0.28;
    this.attackCooldownTimer = this.attackCooldownDuration;

    const usingFire = this.torchLit && this.torchFuel > 0;
    const dmg = usingFire ? 48 : 28;
    const knock = usingFire ? 11.8 : 7.8;
    wf.hp -= dmg;
    wf.hitFlash = 1;
    wf.knockVx = (dx / d) * knock;
    wf.knockVz = (dz / d) * knock;

    if (usingFire) {
      sound.playTorchHit();
      this.spawnBurst(wf.x, 0.95, wf.z, 0xff8c26, 15, 4.2);
      this.torchFuel = Math.max(0, this.torchFuel - 4);
      if (this.torchFuel <= 0) this.torchLit = false;
    } else {
      sound.playHitSnowman();
      this.spawnBurst(wf.x, 0.95, wf.z, 0xd8e4ee, 10, 3.4);
    }
    this.shakeTimer = usingFire ? 0.16 : 0.11;

    if (wf.hp <= 0) {
      this.destroyWolf(wf, dx / d, dz / d);
      this.stats.snowmenMelted += 1;
      this.inventory.wood += 1;
      if (Math.random() < 0.65) this.inventory.fish += 1;
      this.shakeTimer = 0.22;
      sound.playSnowmanMelt();
    }
    this.emitHud(true);
  }

  private destroyWolf(wf: Wolf3D, pushX: number, pushZ: number): void {
    this.spawnBurst(wf.x, 0.85, wf.z, 0x3b444f, 16, 4.5);
    this.spawnBurst(wf.x, 1.0, wf.z, 0xff5a4f, 8, 3.6);
    for (let i = 0; i < 4; i++) {
      if (this.debris.length > 72) break;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14 + Math.random() * 0.08, 0),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x2a313a : 0x8b98a6, roughness: 0.9 })
      );
      mesh.position.set(wf.x, 0.6, wf.z);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 2.4;
      this.debris.push({
        mesh,
        vx: Math.cos(ang) * spd + pushX * 2.5,
        vy: 3.4 + Math.random() * 2.4,
        vz: Math.sin(ang) * spd + pushZ * 2.5,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        gravity: 13.5,
        groundY: 0.12,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.4,
        startScale: 1,
      });
    }
    this.scene.remove(wf.rig.root);
    disposeObject3D(wf.rig.root);
    const idx = this.wolves.indexOf(wf);
    if (idx >= 0) this.wolves.splice(idx, 1);
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 90) break;
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
      const mesh = new THREE.Mesh(this.sharedParticleGeo, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.7) * speed;
      const scale = 0.7 + Math.random() * 0.8;
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * sp,
        vy: 1.6 + Math.random() * 2.8,
        vz: Math.sin(a) * sp,
        gravity: 9.2,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.35,
        startScale: scale,
      });
    }
  }

  private getPhase(): DayPhase {
    const p = this.cycleTime / CYCLE_DURATION;
    if (p < DAY_END) return 'DAY';
    if (p < DUSK_END) return 'DUSK';
    if (p < NIGHT_END) return 'NIGHT';
    return 'DAWN';
  }

  private getPhaseTimeLeft(): number {
    const phase = this.getPhase();
    if (phase === 'DAY' || phase === 'DUSK') {
      return Math.max(0, Math.ceil(CYCLE_DURATION * DUSK_END - this.cycleTime));
    }
    if (phase === 'NIGHT') {
      return Math.max(0, Math.ceil(CYCLE_DURATION * NIGHT_END - this.cycleTime));
    }
    return Math.max(0, Math.ceil(CYCLE_DURATION - this.cycleTime));
  }

  private getDarknessFactor(): number {
    if (this.mode === 'TITLE_MENU') return 0.46;
    const p = this.cycleTime / CYCLE_DURATION;
    if (p < DAY_END) return 0.14;
    if (p < DUSK_END) return THREE.MathUtils.lerp(0.14, 0.78, (p - DAY_END) / (DUSK_END - DAY_END));
    if (p < NIGHT_END) return 0.78 + Math.sin(((p - DUSK_END) / (NIGHT_END - DUSK_END)) * Math.PI) * 0.14;
    return THREE.MathUtils.lerp(0.78, 0.14, (p - NIGHT_END) / (1 - NIGHT_END));
  }

  private computeActionState(): {
    label: string;
    key: HudSnapshot['actionKey'];
    prompt: string | null;
    promptKey: HudSnapshot['promptKey'];
    promptBuildId?: Exclude<ToolId, 'act' | 'eat'>;
    promptResource?: ResourceType;
  } {
    if (this.mode !== 'PLAYING') return { label: 'Act', key: 'act', prompt: null, promptKey: null };
    if (this.selectedTool !== 'act' && this.selectedTool !== 'eat') {
      const r = BUILD_RECIPES[this.selectedTool];
      return {
        label: 'Place',
        key: 'place',
        prompt: `Tap Place or ice for ${r.label}`,
        promptKey: 'place',
        promptBuildId: this.selectedTool,
      };
    }
    if (this.fishingActive && this.fishingPhase === 'bite') {
      return { label: 'Reel!', key: 'reel', prompt: 'Tap Reel to catch fish!', promptKey: 'reel' };
    }
    if (this.findNearestSnowmanInReach(MELEE_RANGE + 0.15) || this.findNearestWolfInReach(MELEE_RANGE + 0.2)) {
      return { label: 'Hit', key: 'hit', prompt: 'Snowman nearby — tap Hit!', promptKey: 'hit' };
    }
    if (this.findNearestUnfinished(4.0)) {
      return { label: 'Build', key: 'build', prompt: null, promptKey: null };
    }
    if (this.findNearestBuiltStructure('ice_hole', 4.2)) {
      return {
        label: this.fishingActive ? 'Pull' : 'Fish',
        key: this.fishingActive ? 'pull' : 'fish',
        prompt: this.fishingActive ? 'Waiting for a bite…' : 'Ice hole nearby',
        promptKey: this.fishingActive ? 'waitingBite' : 'iceHoleNearby',
      };
    }
    const fire = this.findNearestBuiltStructure('campfire', 3.4);
    if (fire) {
      if ((fire.fuel ?? 0) < 78 && this.inventory.wood > 0) {
        return { label: 'Stoke', key: 'stoke', prompt: 'Stoke fire (1 Wood)', promptKey: 'stoke' };
      }
      return {
        label: this.pSitting ? 'Stand' : 'Warm',
        key: this.pSitting ? 'stand' : 'warm',
        prompt: null,
        promptKey: null,
      };
    }
    const node = this.nodes.find((n) => n.amount > 0 && dist2(this.px, this.pz, n.x, n.z) < 2.9);
    if (node) {
      const name = node.type === 'snow' ? 'Snow' : node.type === 'ice' ? 'Ice' : 'Wood';
      return {
        label: 'Gather',
        key: 'gather',
        prompt: `Gather ${name}`,
        promptKey: 'gather',
        promptResource: node.type,
      };
    }
    return {
      label: this.pSitting ? 'Stand' : 'Sit',
      key: this.pSitting ? 'stand' : 'sit',
      prompt: null,
      promptKey: null,
    };
  }

  private computeSnowmanPointers(): Array<{ x: number; y: number; angleDeg: number }> {
    if (this.mode !== 'PLAYING' || this.currentLevel.id > 2 || this.getPhase() !== 'NIGHT') {
      return [];
    }
    const living = this.snowmen
      .filter((s) => s.melting <= 0)
      .map((s) => ({ s, d: dist2(this.px, this.pz, s.x, s.z) }))
      .filter(({ d }) => d > 6.5)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);

    const pointers: Array<{ x: number; y: number; angleDeg: number }> = [];
    for (const { s } of living) {
      _v1.set(s.x, 1.35, s.z).project(this.camera);
      let nx = _v1.x;
      let ny = _v1.y;
      if (_v1.z > 1) {
        nx = -nx;
        ny = -ny;
      }
      const len = Math.hypot(nx, ny);
      if (len < 0.001) continue;

      // Clamp to screen perimeter ellipse when far or off-screen; gently place near snowman edge when visible
      const offScreen = Math.abs(nx) > 0.86 || Math.abs(ny) > 0.78 || _v1.z > 1;
      const clampedX = offScreen ? (nx / Math.max(Math.abs(nx) / 0.82, Math.abs(ny) / 0.68)) : nx;
      const clampedY = offScreen ? (ny / Math.max(Math.abs(nx) / 0.82, Math.abs(ny) / 0.68)) : ny;

      const xPct = clamp((clampedX * 0.5 + 0.5) * 100, 9, 91);
      const yPct = clamp((-clampedY * 0.5 + 0.5) * 100, 15, 76);
      const angleDeg = (Math.atan2(-ny, nx) * 180) / Math.PI;
      pointers.push({ x: Number(xPct.toFixed(1)), y: Number(yPct.toFixed(1)), angleDeg: Math.round(angleDeg) });
    }
    return pointers;
  }

  private emitHud(force: boolean): void {
    if (!force && this.mode === 'TITLE_MENU') return;
    const act = this.computeActionState();
    const zoomDist = this.camera.position.distanceTo(this.controls.target);
    const zoomRatio = clamp(24 / Math.max(6.5, zoomDist), 0.9, 3.6);
    this.onHudUpdate({
      mode: this.mode,
      day: this.day,
      phase: this.getPhase(),
      phaseProgress: this.cycleTime / CYCLE_DURATION,
      hp: Math.round(this.pHp),
      maxHp: this.pMaxHp,
      warmth: Math.round(this.pWarmth),
      maxWarmth: this.pMaxWarmth,
      inventory: { ...this.inventory },
      selectedTool: this.selectedTool,
      sitting: this.pSitting,
      fishingActive: this.fishingActive,
      fishingBite: this.fishingActive && this.fishingPhase === 'bite',
      nearFire: this.pNearFire,
      sheltered: this.pSheltered,
      activeSnowmen:
        this.snowmen.filter((s) => s.melting <= 0).length +
        this.wolves.filter((w) => !w.fleeing).length,
      promptText: act.prompt,
      promptKey: act.promptKey,
      promptBuildId: act.promptBuildId,
      promptResource: act.promptResource,
      actionLabel: act.label,
      actionKey: act.key,
      attackCooldown: clamp(this.attackCooldownTimer / this.attackCooldownDuration, 0, 1),
      muted: sound.isMuted(),
      zoom: Number(zoomRatio.toFixed(1)),
      stats: { ...this.stats },
      bannerText: this.bannerText,
      bannerKey: this.bannerKey,
      bannerDay: this.bannerDay,
      gameOverReason: this.gameOverReason,
      gameOverReasonKey: this.gameOverReasonKey,
      levelId: this.currentLevel.id,
      targetNights: this.currentLevel.targetNights,
      levelStarsEarned: this.levelStarsEarned,
      levelHasNext: this.currentLevel.id < LEVELS.length,
      character: this.character,
      buildRotationDeg: this.buildRotationStep * 45,
      torchLit: this.torchLit,
      torchFuel: Math.round(this.torchFuel),
      phaseTimeLeft: this.getPhaseTimeLeft(),
      snowmanPointers: this.computeSnowmanPointers(),
      nearRemovable: this.mode === 'PLAYING' && this.findNearestRemovable(3.8) !== null,
      isConstructing: this.activeTask !== null,
    });
  }

  // ==================== LOOP ====================

  private startLoop(): void {
    this.lastTime = performance.now();
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.destroyed) {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.destroyed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.elapsed += dt;

    // Gentle camera orbit buttons rotation
    if (Math.abs(this.orbitTargetVel) > 0.002) {
      const step = this.orbitTargetVel * Math.min(1, dt * 8);
      this.orbitTargetVel -= step;
      const offset = _v1.subVectors(this.camera.position, this.controls.target);
      offset.applyAxisAngle(_v2.set(0, 1, 0), step);
      this.camera.position.copy(this.controls.target).add(offset);
    }

    // Subtle slow cinematic orbit on title screen
    if (this.mode === 'TITLE_MENU') {
      const offset = _v1.subVectors(this.camera.position, this.controls.target);
      offset.applyAxisAngle(_v2.set(0, 1, 0), dt * 0.14);
      this.camera.position.copy(this.controls.target).add(offset);
      this.titleFishTimer -= dt;
      if (this.titleFishTimer <= 0) {
        this.titleFishTimer = 4.5;
        const hole = this.structures.find((s) => s.type === 'ice_hole');
        if (hole) {
          const fish = createFishModel();
          fish.position.set(hole.x, 0.2, hole.z);
          this.scene.add(fish);
          this.fishDrops.push({ mesh: fish, x: hole.x, y: 0.25, z: hole.z, vx: -0.9, vy: 5.0, vz: -0.4, life: 0, maxLife: 2.2 });
        }
      }
    }

    // Celebratory win orbit & golden firework bursts
    if (this.mode === 'LEVEL_COMPLETE') {
      this.outcomeTime += dt;
      const offset = _v1.subVectors(this.camera.position, this.controls.target);
      offset.applyAxisAngle(_v2.set(0, 1, 0), dt * 0.36);
      const targetLen = 9.4;
      offset.setLength(THREE.MathUtils.lerp(offset.length(), targetLen, Math.min(1, dt * 1.4)));
      offset.y = THREE.MathUtils.lerp(offset.y, 4.8 + Math.sin(this.outcomeTime * 1.1) * 0.35, Math.min(1, dt * 1.4));
      this.camera.position.copy(this.controls.target).add(offset);

      this.celebrationBurstTimer -= dt;
      if (this.celebrationBurstTimer <= 0) {
        this.celebrationBurstTimer = 0.62;
        const palette = [0xffd15c, 0x62f2ba, 0xff9b54, 0x7de3ff, 0xff85a2];
        const ang = Math.random() * Math.PI * 2;
        const dist = 1.6 + Math.random() * 3.8;
        const bx = this.px + Math.cos(ang) * dist;
        const bz = this.pz + Math.sin(ang) * dist;
        this.spawnBurst(bx, 1.8 + Math.random() * 1.9, bz, palette[Math.floor(Math.random() * palette.length)], 14, 4.6);
      }
    }

    // Dramatic defeat pull-back & swirling chill frost motes
    if (this.mode === 'GAME_OVER') {
      this.outcomeTime += dt;
      const offset = _v1.subVectors(this.camera.position, this.controls.target);
      offset.applyAxisAngle(_v2.set(0, 1, 0), dt * 0.12);
      offset.setLength(THREE.MathUtils.lerp(offset.length(), 15.8, Math.min(1, dt * 0.8)));
      offset.y = THREE.MathUtils.lerp(offset.y, 8.6, Math.min(1, dt * 0.8));
      this.camera.position.copy(this.controls.target).add(offset);

      if (Math.random() < dt * 8) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 0.8 + Math.random() * 2.2;
        this.spawnBurst(this.px + Math.cos(ang) * dist, 0.4 + Math.random() * 1.2, this.pz + Math.sin(ang) * dist, 0x9ce3ff, 1, 1.2);
      }
    }

    // Update sky/aurora/lighting mood
    this.updateAtmosphere(dt);
    this.updateStructures(dt);
    this.updateParticles(dt);
    this.updateDebris(dt);
    this.updateFishDrops(dt);
    this.updateSnow(dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerKey = null;
      }
    }

    if (this.mode === 'PLAYING' && !this.tourPaused) {
      this.cycleTime += dt;
      if (this.cycleTime >= CYCLE_DURATION) {
        this.cycleTime -= CYCLE_DURATION;
        this.stats.nightsSurvived += 1;
        this.saveBest();
        if (this.stats.nightsSurvived >= this.currentLevel.targetNights) {
          this.triggerLevelComplete();
          return;
        }
        this.day += 1;
        this.inventory.wood += 2;
        this.inventory.snow += 3;
        this.bannerText = `Day ${this.day} — Night survived (+2 Wood, +3 Snow)`;
        this.bannerKey = 'nightSurvived';
        this.bannerDay = this.day;
        this.bannerTimer = 3.8;
        sound.playDawn();
        for (const n of this.nodes) {
          if (n.amount <= 0) {
            n.amount = n.maxAmount;
            n.group.visible = true;
          }
        }
      }

      const phase = this.getPhase();
      if (phase !== this.prevPhase) {
        if (phase === 'NIGHT') {
          const isFinalBossNight =
            this.currentLevel.enemies.hasBossOnFinalNight &&
            this.day >= this.currentLevel.targetNights &&
            !this.bossSpawnedThisLevel;
          if (isFinalBossNight) {
            this.bossSpawnedThisLevel = true;
            this.spawnSnowman(true, 'boss');
            this.bannerText = `Frost King has arrived!`;
            this.bannerKey = 'bossIncoming';
            this.bannerDay = this.day;
            this.bannerTimer = 4.2;
          } else {
            this.bannerText = `Winter Night ${this.day} — Snowmen approach`;
            this.bannerKey = 'nightFall';
            this.bannerDay = this.day;
            this.bannerTimer = 3.5;
          }
          sound.playNightFall();
        } else if (phase === 'DAWN') {
          this.bannerText = 'Dawn — Snowmen are melting';
          this.bannerKey = 'dawnMelt';
          this.bannerDay = this.day;
          this.bannerTimer = 3.0;
          for (const sm of this.snowmen) {
            if (sm.melting <= 0) {
              sm.melting = 0.02;
              this.stats.snowmenMelted += 1;
            }
          }
          for (const wf of this.wolves) {
            if (!wf.fleeing) {
              wf.fleeing = true;
              wf.fleeTimer = 0;
            }
          }
          if (this.dog) {
            this.dog.hp = this.dog.maxHp;
            this.dog.downed = false;
            this.dog.hitFlash = 0;
          }
        }
        this.prevPhase = phase;
      }

      this.updatePlayer(dt, phase);
      this.updateFishing(dt);
      this.updateSnowmen(dt, phase);
      this.updateWolves(dt, phase);
      this.updateNodes(dt);

      // Periodic eerie wolf howl during winter night when snowmen or wolves prowl
      if (phase === 'NIGHT' && (this.snowmen.some((s) => s.melting <= 0) || this.wolves.some((w) => !w.fleeing))) {
        this.wolfHowlTimer -= dt;
        if (this.wolfHowlTimer <= 0) {
          this.wolfHowlTimer = 14 + Math.random() * 9;
          sound.playWolfHowl(0.75 + Math.random() * 0.25);
        }
      }

      // Calm distant bark during daytime while guarding camp (threat barks are handled directly by updateDog)
      if (phase === 'DAY' && this.day >= 1) {
        this.dogBarkTimer -= dt;
        if (this.dogBarkTimer <= 0) {
          this.dogBarkTimer = 28 + Math.random() * 14;
          sound.playDogBark(0.32);
        }
      }

      const fireRatio = Math.max(this.getFireRatio(), this.torchLit ? 0.55 : 0);
      const windLevel = phase === 'NIGHT' ? 0.96 : phase === 'DUSK' ? 0.5 : 0.2;
      sound.updateAmbience(dt, windLevel, fireRatio, true);
    } else {
      sound.updateAmbience(dt, 0.2, 0.35, false);
    }

    // Update camper visual pose, family characters, loyal guard dog, & fishing rod line
    const activePhase = this.mode === 'TITLE_MENU' ? 'DAY' : this.getPhase();
    this.updateCamperRig(dt);
    this.updateFamily(dt, activePhase);
    this.updateDog(dt, activePhase);
    this.updateBuildGhost();

    // Smooth camera target follows player so orbiting always rotates cleanly around your character!
    const desiredTarget = this.mode === 'TITLE_MENU' ? _v3.set(0.2, 0.9, 0.6) : _v3.set(this.px, 0.95, this.pz);
    const delta = _v1.subVectors(desiredTarget, this.lastCamTarget).multiplyScalar(1 - Math.exp(-6.5 * dt));
    this.lastCamTarget.add(delta);
    this.controls.target.add(delta);
    this.camera.position.add(delta);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      this.camera.position.x += (Math.random() - 0.5) * 0.14;
      this.camera.position.y += (Math.random() - 0.5) * 0.14;
    }

    this.controls.update();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.1) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }
  }

  private updateAtmosphere(dt: number): void {
    const d = this.getDarknessFactor();
    // Blend sky/fog color between level day sky and deep spooky midnight
    const nightCol = new THREE.Color(this.currentLevel.theme.nightSkyHex).multiplyScalar(0.32);
    _color.setHex(this.currentLevel.theme.daySkyHex).lerp(nightCol, d);

    if (this.mode === 'LEVEL_COMPLETE') {
      const winBlend = clamp(this.outcomeTime * 0.7, 0, 1);
      _color.lerp(new THREE.Color(0x3a647a), winBlend * 0.85);
      this.scene.background = _color;
      this.fog.color.copy(_color);
      this.fog.density = THREE.MathUtils.lerp(this.fog.density, 0.011, Math.min(1, dt * 1.6));
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.45, Math.min(1, dt * 1.6));
      this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, 2.3, Math.min(1, dt * 1.6));
      this.keyLight.color.lerp(new THREE.Color(0xffe19c), Math.min(1, dt * 1.5));
      this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, 0.9, Math.min(1, dt * 1.6));
      for (let i = 0; i < this.auroraMeshes.length; i++) {
        const m = this.auroraMeshes[i];
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.34 - i * 0.06;
        m.rotation.y += dt * (0.14 + i * 0.05);
      }
      return;
    }

    if (this.mode === 'GAME_OVER') {
      const loseBlend = clamp(this.outcomeTime * 0.6, 0, 1);
      _color.lerp(new THREE.Color(0x061019), loseBlend * 0.82);
      this.scene.background = _color;
      this.fog.color.copy(_color);
      this.fog.density = THREE.MathUtils.lerp(this.fog.density, 0.046, Math.min(1, dt * 1.2));
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 0.24, Math.min(1, dt * 1.2));
      this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, 0.28, Math.min(1, dt * 1.2));
      this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, 0.36, Math.min(1, dt * 1.2));
      for (let i = 0; i < this.auroraMeshes.length; i++) {
        const m = this.auroraMeshes[i];
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.08;
        m.rotation.y += dt * 0.02;
      }
      return;
    }

    this.scene.background = _color;
    this.fog.color.copy(_color);

    // Tighten fog dramatically at night so only near fires & torches remain clearly lit
    const nightFogTarget = this.mode === 'TITLE_MENU' ? this.currentLevel.theme.fogDensity : 0.052;
    this.fog.density = THREE.MathUtils.lerp(this.currentLevel.theme.fogDensity, nightFogTarget, Math.pow(d, 1.35));

    // Drop ambient/directional light deeply at night so campfires & torches carve bright pools of safety
    this.hemiLight.intensity = THREE.MathUtils.lerp(1.15, 0.12, d);
    this.keyLight.intensity = THREE.MathUtils.lerp(1.9, 0.16, d);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.62, 0.24, d);

    const auroraStrength = clamp((d - 0.25) / 0.55, 0, 1);
    for (let i = 0; i < this.auroraMeshes.length; i++) {
      const m = this.auroraMeshes[i];
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = auroraStrength * (0.28 - i * 0.08) * (0.88 + Math.sin(this.elapsed * 0.7 + i) * 0.12);
      m.rotation.y += dt * (0.04 + i * 0.02);
    }
  }

  private updateStructures(dt: number): void {
    for (const s of this.structures) {
      const built = this.isStructureBuilt(s);
      const removing = (s.removeProgress ?? 0) > 0;

      if (!built && !removing) {
        const bp = clamp(s.buildProgress ?? 0, 0.05, 1);
        if (s.type === 'ice_hole') {
          const r = 0.25 + bp * 0.75;
          s.group.scale.set(r, 1, r);
        } else {
          s.group.scale.set(0.88 + bp * 0.12, 0.14 + bp * 0.86, 0.88 + bp * 0.12);
        }
        if (s.progressBg && s.progressFill) {
          s.progressBg.visible = true;
          s.progressFill.visible = true;
          s.progressFill.scale.x = Math.max(0.03, bp);
          (s.progressFill.material as THREE.MeshBasicMaterial).color.setHex(0x62f0c2);
          s.progressBg.quaternion.copy(this.camera.quaternion);
          s.progressFill.quaternion.copy(this.camera.quaternion);
        }
        if (s.scaffoldGroup) {
          const ring = s.scaffoldGroup.children[0] as THREE.Mesh | undefined;
          if (ring) {
            (ring.material as THREE.MeshBasicMaterial).color.setHex(0x62f0c2);
            (ring.material as THREE.MeshBasicMaterial).opacity = 0.38 + Math.sin(this.elapsed * 6) * 0.15;
          }
        }
      } else if (removing) {
        const rp = clamp(s.removeProgress ?? 0, 0, 1);
        const shake = Math.sin(this.elapsed * 48) * 0.06;
        const shrink = Math.max(0.28, 1 - rp * 0.65);
        s.group.scale.set(shrink, shrink, shrink);
        s.group.position.set(s.x + shake, 0, s.z);
        if (s.progressBg && s.progressFill) {
          s.progressBg.visible = true;
          s.progressFill.visible = true;
          s.progressFill.scale.x = Math.max(0.03, 1 - rp);
          (s.progressFill.material as THREE.MeshBasicMaterial).color.setHex(0xff7369);
          s.progressBg.quaternion.copy(this.camera.quaternion);
          s.progressFill.quaternion.copy(this.camera.quaternion);
        }
        if (s.scaffoldGroup) {
          const ring = s.scaffoldGroup.children[0] as THREE.Mesh | undefined;
          if (ring) {
            (ring.material as THREE.MeshBasicMaterial).color.setHex(0xff7369);
            (ring.material as THREE.MeshBasicMaterial).opacity = 0.55;
          }
        }
      } else if (s.placePop > 0) {
        s.placePop = Math.max(0, s.placePop - dt * 3.5);
        const pop = 1 + Math.sin(s.placePop * Math.PI) * 0.16;
        s.group.scale.set(pop, 1 / pop, pop);
        s.group.position.set(s.x, 0, s.z);
      } else {
        s.group.scale.set(1, 1, 1);
        s.group.position.set(s.x, 0, s.z);
      }

      if (s.campfire) {
        const activeFire = built && !removing;
        const fuel = activeFire ? (s.fuel ?? 0) : 0;
        if (this.mode === 'PLAYING' && activeFire && fuel > 0) {
          s.fuel = Math.max(0, fuel - dt * 1.1);
        }
        const fRatio = activeFire ? clamp((s.fuel ?? 0) / 100, 0, 1) : 0;
        const flick = 0.88 + Math.sin(this.elapsed * 13 + s.id) * 0.16;
        s.campfire.light.distance = 16.5;
        s.campfire.light.intensity = fRatio * 30 * flick;
        s.campfire.emberMat.emissiveIntensity = activeFire ? 0.25 + fRatio * 1.9 : 0.04;
        s.campfire.flames.forEach((cone, idx) => {
          cone.visible = fRatio > 0.02;
          const sc = (0.4 + fRatio * 0.75) * (0.88 + Math.sin(this.elapsed * (11 + idx * 3) + s.id) * 0.16);
          cone.scale.set(0.9 + fRatio * 0.25, sc, 0.9 + fRatio * 0.25);
        });
        // Subtle fuel bar when fuel drops below 92%
        const showFuel = activeFire && this.mode === 'PLAYING' && fRatio < 0.92;
        s.campfire.fuelBarBg.visible = showFuel;
        s.campfire.fuelBarFill.visible = showFuel;
        if (showFuel) {
          s.campfire.fuelBarFill.scale.x = Math.max(0.02, fRatio);
          s.campfire.fuelBarBg.quaternion.copy(this.camera.quaternion);
          s.campfire.fuelBarFill.quaternion.copy(this.camera.quaternion);
        }

        if (fRatio > 0.05 && Math.random() < dt * 6.5) {
          this.spawnBurst(s.x, 0.65, s.z, 0xffaa42, 1, 0.65);
        }
      }

      if (s.tent) {
        const flick = 0.92 + Math.sin(this.elapsed * 4.8) * 0.08;
        s.tent.hearthLight.distance = 13.5;
        s.tent.hearthLight.intensity = 19 * flick;
        s.tent.doorGlowMat.emissiveIntensity = 2.1 * flick;
        s.tent.winGlowMat.emissiveIntensity = 1.65 * flick;
      }
    }
  }

  private getFireRatio(): number {
    let best = 0;
    for (const s of this.structures) {
      if (s.type === 'campfire' && this.isStructureBuilt(s) && (s.fuel ?? 0) > 0) {
        const d = dist2(this.px, this.pz, s.x, s.z);
        if (d < 6.4) best = Math.max(best, (1 - d / 6.4) * (0.5 + 0.5 * ((s.fuel ?? 0) / 100)));
      } else if (s.type === 'tent') {
        const d = dist2(this.px, this.pz, s.x, s.z);
        if (d < 5.0) best = Math.max(best, (1 - d / 5.0) * 0.72);
      }
    }
    return best;
  }

  private collidesSolid(x: number, z: number, radius: number): boolean {
    for (const s of this.structures) {
      if (s.type === 'ice_hole' || s.type === 'campfire') continue;
      if ((s.buildProgress ?? 1) < 0.35) continue;
      const r = s.type === 'tent' ? 1.85 : 1.05;
      if (dist2(x, z, s.x, s.z) < r + radius) return true;
    }
    for (const lm of this.landmarkColliders) {
      if (dist2(x, z, lm.x, lm.z) < lm.r + radius) return true;
    }
    return false;
  }

  private updatePlayer(dt: number, phase: DayPhase): void {
    // Apply brief knockback impulse when struck by a snowman or wolf
    if (Math.hypot(this.pKnockVx, this.pKnockVz) > 0.1) {
      const kx = this.px + this.pKnockVx * dt;
      const kz = this.pz + this.pKnockVz * dt;
      if (Math.hypot(kx, this.pz) < this.lakeRadius - 0.8 && !this.collidesSolid(kx, this.pz, 0.48)) {
        this.px = kx;
      }
      if (Math.hypot(this.px, kz) < this.lakeRadius - 0.8 && !this.collidesSolid(this.px, kz, 0.48)) {
        this.pz = kz;
      }
      const decay = Math.pow(0.03, dt);
      this.pKnockVx *= decay;
      this.pKnockVz *= decay;
    }

    // Combine keyboard & mobile virtual joystick
    let inputX = this.joyX;
    let inputY = this.joyY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputY += 1;

    const mag = Math.hypot(inputX, inputY);
    this.taskHammerAnim = Math.max(0, this.taskHammerAnim - dt);
    if (mag > 0.08) {
      if (this.pSitting) this.pSitting = false;
      // Moving manually pauses any ongoing build/remove task so players can dodge danger immediately
      if (this.activeTask) {
        const prevTarget = this.structures.find((st) => st.id === this.activeTask?.targetId);
        if (prevTarget && this.activeTask.kind === 'remove') {
          prevTarget.removeProgress = undefined;
          prevTarget.group.position.set(prevTarget.x, 0, prevTarget.z);
          this.clearStructureTaskVisuals(prevTarget);
        }
        this.activeTask = null;
      }
      const nx = inputX / Math.max(1, mag);
      const ny = inputY / Math.max(1, mag);

      // Camera-relative movement: pushing UP on joystick ALWAYS moves away from current camera angle!
      this.camera.getWorldDirection(_fwd);
      _fwd.y = 0;
      _fwd.normalize();
      _right.crossVectors(_fwd, _v2.set(0, 1, 0)).normalize();

      const moveX = _right.x * nx + _fwd.x * (-ny);
      const moveZ = _right.z * nx + _fwd.z * (-ny);
      const speed = 5.6 * Math.min(1, mag);

      const candX = this.px + moveX * speed * dt;
      const candZ = this.pz + moveZ * speed * dt;
      if (Math.hypot(candX, this.pz) < this.lakeRadius - 0.8 && !this.collidesSolid(candX, this.pz, 0.48)) {
        this.px = candX;
      }
      if (Math.hypot(this.px, candZ) < this.lakeRadius - 0.8 && !this.collidesSolid(this.px, candZ, 0.48)) {
        this.pz = candZ;
      }

      const targetFacing = Math.atan2(moveX, moveZ);
      let diff = targetFacing - this.pFacing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.pFacing += diff * Math.min(1, dt * 12);
      this.pWalkPhase += dt * 10;

      // Subtle snow puffs kicked up behind running boots + real snow footstep sound
      this.stepDustTimer -= dt;
      if (this.stepDustTimer <= 0) {
        this.stepDustTimer = 0.16;
        this.spawnBurst(this.px - moveX * 0.25, 0.08, this.pz - moveZ * 0.25, 0xe8f5fc, 1, 0.9);
      }
      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = 0.31;
        sound.playSnowStep(0.36);
      }
    } else if (this.activeTask) {
      const target = this.structures.find((st) => st.id === this.activeTask?.targetId);
      if (!target || target.type === 'tent') {
        this.activeTask = null;
        this.pWalkPhase = 0;
      } else {
        const dx = target.x - this.px;
        const dz = target.z - this.pz;
        const d = Math.hypot(dx, dz) || 1;
        const desiredDist = target.type === 'ice_hole' || target.type === 'campfire' ? 1.55 : 1.72;
        if (d > desiredDist + 0.32) {
          // Auto-walk up to the obstacle to build or dismantle it
          const speed = 4.9;
          const vx = (dx / d) * speed;
          const vz = (dz / d) * speed;
          const candX = this.px + vx * dt;
          const candZ = this.pz + vz * dt;
          if (!this.collidesSolid(candX, this.pz, 0.44)) this.px = candX;
          if (!this.collidesSolid(this.px, candZ, 0.44)) this.pz = candZ;
          this.pFacing = Math.atan2(dx, dz);
          this.pWalkPhase += dt * 10;
          this.stepSoundTimer -= dt;
          if (this.stepSoundTimer <= 0) {
            this.stepSoundTimer = 0.31;
            sound.playSnowStep(0.3);
          }
        } else {
          // Actively hammer / construct / dismantle!
          this.pWalkPhase = 0;
          this.pFacing = Math.atan2(dx, dz);
          this.taskHammerAnim = 0.16;
          this.taskFxTimer -= dt;

          if (this.activeTask.kind === 'build') {
            const dur = target.buildDuration ?? 1.8;
            target.buildProgress = Math.min(1, (target.buildProgress ?? 0) + dt / dur);
            if (this.taskFxTimer <= 0) {
              this.taskFxTimer = 0.38;
              const col = target.type === 'campfire' ? 0xd9a05b : target.type === 'snow_wall' ? 0xeef7fc : 0x9ce3ff;
              this.spawnBurst(target.x, 0.55, target.z, col, 5, 2.2);
              if (target.type === 'snow_wall') sound.playBuildSnow();
              else if (target.type === 'campfire') sound.playGather('wood');
              else sound.playBuildIce();
            }
            if (target.buildProgress >= 1) {
              target.buildProgress = undefined;
              target.placePop = 1;
              this.clearStructureTaskVisuals(target);
              this.stats.blocksBuilt += 1;
              if (target.type === 'campfire') {
                sound.playIgnite();
                this.spawnBurst(target.x, 0.65, target.z, 0xffb347, 14, 3.0);
              } else if (target.type === 'snow_wall') {
                sound.playBuildSnow();
                this.spawnBurst(target.x, 0.8, target.z, 0xe8f4fc, 12, 2.8);
              } else {
                sound.playBuildIce();
                this.spawnBurst(target.x, 0.65, target.z, 0x9ce3ff, 12, 2.8);
              }
              this.activeTask = null;
              this.emitHud(true);
            }
          } else {
            // Dismantle / remove obstacle
            target.removeProgress = Math.min(1, (target.removeProgress ?? 0) + dt / 1.1);
            if (this.taskFxTimer <= 0) {
              this.taskFxTimer = 0.28;
              const col = target.type === 'campfire' ? 0xb88154 : target.type === 'snow_wall' ? 0xe8f4fc : 0x9ce3ff;
              this.spawnBurst(target.x, 0.6, target.z, col, 6, 2.5);
              sound.playWallHit();
            }
            if (target.removeProgress >= 1) {
              this.activeTask = null;
              this.finishRemoveStructure(target);
            }
          }
        }
      }
    } else {
      this.pWalkPhase = 0;
      this.stepSoundTimer = 0.08;
    }

    if (this.attackCooldownTimer > 0) {
      this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - dt);
    }

    // Cancel fishing line if wandering far
    if (this.fishingActive && this.fishingHoleId !== null) {
      const hole = this.structures.find((s) => s.id === this.fishingHoleId);
      if (!hole || dist2(this.px, this.pz, hole.x, hole.z) > 5.0) {
        this.fishingActive = false;
        this.fishingHoleId = null;
        this.fishingPhase = 'idle';
      }
    }

    // Warmth & shelter
    const fireRatio = this.getFireRatio();
    this.pNearFire = fireRatio > 0.16;
    const nearbyWalls = this.structures.filter(
      (s) =>
        (s.type === 'snow_wall' || s.type === 'ice_block' || s.type === 'tent') &&
        this.isStructureBuilt(s) &&
        dist2(this.px, this.pz, s.x, s.z) < 5.5
    ).length;
    this.pSheltered = nearbyWalls >= 2;

    const baseCold =
      (phase === 'NIGHT' ? 4.8 : phase === 'DUSK' ? 2.5 : phase === 'DAWN' ? 1.8 : 1.15) *
      this.currentLevel.coldMultiplier;
    if (this.torchLit) {
      this.torchFuel = Math.max(0, this.torchFuel - dt * 2.1);
      if (this.torchFuel <= 0) {
        this.torchLit = false;
        sound.playTorchToggle(false);
      } else if (Math.random() < dt * 5) {
        this.spawnBurst(this.px, 1.45, this.pz, 0xff9b38, 1, 0.7);
      }
    }

    if (this.pNearFire) {
      const sitBonus = this.pSitting ? 1.45 : 1.0;
      this.pWarmth = Math.min(this.pMaxWarmth, this.pWarmth + (7 + fireRatio * 14) * sitBonus * dt);
      if (this.pSitting && this.pWarmth > 55 && this.pHp < this.pMaxHp) {
        this.pHp = Math.min(this.pMaxHp, this.pHp + 2.2 * dt);
      }
    } else {
      const shelterMult = this.pSheltered ? 0.55 : 1.0;
      const torchMult = this.torchLit ? 0.45 : 1.0;
      this.pWarmth = Math.max(0, this.pWarmth - baseCold * shelterMult * torchMult * dt);
    }

    if (this.pWarmth <= 0.1) {
      this.pHp = Math.max(0, this.pHp - 6.2 * dt);
      if (this.pHp <= 0) {
        this.triggerGameOver('The winter night froze your camp.', 'froze');
      }
    }
  }

  private updateCamperRig(dt: number): void {
    const r = this.camper;
    r.root.position.set(this.px, 0, this.pz);
    r.root.rotation.y = this.pFacing;
    r.stool.visible = this.pSitting;
    r.lantern.visible = this.pSitting;
    const showPickaxe = !this.fishingActive || this.swingTimer > 0;
    r.rodGroup.visible = this.fishingActive && this.swingTimer <= 0;
    r.pickaxeGroup.visible = showPickaxe && !this.pSitting;

    // Ground directional movement ring subtly pulses while moving
    const isMoving = this.pWalkPhase > 0;
    r.moveRing.visible = this.mode === 'PLAYING';
    const ringScale = isMoving ? 1.08 + Math.sin(this.elapsed * 9) * 0.04 : 0.98;
    r.moveRing.scale.set(ringScale, 1, ringScale);

    // Handheld torch glow & flicker
    r.torchGroup.visible = this.torchLit;
    if (this.torchLit) {
      const fRatio = clamp(this.torchFuel / 100, 0.25, 1);
      const flick = 0.88 + Math.sin(this.elapsed * 18) * 0.14;
      r.torchFlame.scale.set(0.85 + fRatio * 0.3, (0.7 + fRatio * 0.5) * flick, 0.85 + fRatio * 0.3);
      r.torchLight.intensity = 25 * fRatio * flick;
      r.torchLight.distance = 14.5;
    }

    // 3D crescent slash arc sweeping forward on attack (fiery orange-gold with torch!)
    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const t = 1 - this.swingTimer / 0.28;
      r.slashArc.visible = true;
      r.slashArc.rotation.z = -Math.PI * 0.85 + t * Math.PI * 0.9;
      const smat = r.slashArc.material as THREE.MeshBasicMaterial;
      smat.color.setHex(this.torchLit ? 0xff9b38 : 0xc2f2ff);
      smat.opacity = Math.sin(t * Math.PI) * 0.92;
      r.slashArc.scale.setScalar((this.torchLit ? 1.04 : 0.88) + t * 0.26);
    } else {
      r.slashArc.visible = false;
    }

    if (this.mode === 'LEVEL_COMPLETE') {
      // Joyful jumping celebration with arms raised toward the golden sunrise!
      const hop = Math.abs(Math.sin(this.outcomeTime * 6.5));
      r.body.position.y = hop * 0.34;
      r.body.rotation.x = -0.08;
      r.leftLeg.rotation.x = -hop * 0.45;
      r.rightLeg.rotation.x = -hop * 0.3;
      r.leftArm.rotation.x = -2.45 + Math.sin(this.outcomeTime * 11) * 0.28;
      r.rightArm.rotation.x = -2.45 - Math.sin(this.outcomeTime * 11) * 0.28;
    } else if (this.mode === 'GAME_OVER') {
      // Slumped exhausted defeat pose with gentle cold shiver
      const shiver = Math.sin(this.outcomeTime * 22) * 0.025;
      r.body.position.y = -0.28;
      r.body.rotation.x = 0.48 + shiver;
      r.leftLeg.rotation.x = -1.25;
      r.rightLeg.rotation.x = -1.25;
      r.leftArm.rotation.x = -0.65 + shiver;
      r.rightArm.rotation.x = -0.65 - shiver;
    } else if (this.pSitting) {
      r.body.position.y = -0.22 + Math.sin(this.elapsed * 2.1) * 0.02;
      r.body.rotation.x = 0;
      r.leftLeg.rotation.x = -1.1;
      r.rightLeg.rotation.x = -1.1;
      r.leftArm.rotation.x = this.torchLit ? -0.95 : -0.35;
      r.rightArm.rotation.x = this.fishingActive ? -0.45 : -0.3;
    } else if (this.taskHammerAnim > 0) {
      // Realistic hammering/building crouch animation
      const beat = Math.sin(this.elapsed * 18);
      r.body.position.y = -0.1 + Math.abs(beat) * 0.04;
      r.body.rotation.x = 0.26 + beat * 0.07;
      r.leftLeg.rotation.x = -0.32;
      r.rightLeg.rotation.x = 0.28;
      r.leftArm.rotation.x = -0.85 - beat * 0.25;
      r.rightArm.rotation.x = -1.45 + beat * 0.95;
    } else {
      const stride = Math.sin(this.pWalkPhase) * 0.65;
      r.body.position.y = Math.abs(Math.sin(this.pWalkPhase)) * 0.05;
      r.body.rotation.x = this.swingTimer > 0 ? 0.16 : isMoving ? 0.07 : 0;
      r.leftLeg.rotation.x = stride;
      r.rightLeg.rotation.x = -stride;
      r.leftArm.rotation.x = this.torchLit ? -1.05 + Math.sin(this.elapsed * 4) * 0.05 : -stride * 0.7;
      if (this.swingTimer > 0) {
        r.rightArm.rotation.x = -1.85 + (1 - this.swingTimer / 0.28) * 2.4;
      } else {
        r.rightArm.rotation.x = this.fishingActive ? -0.5 : stride * 0.7;
      }
    }
    r.scarfTail.rotation.z = Math.sin(this.elapsed * 4.5) * 0.16;

    // Fishing line & bobber
    const hole = this.fishingActive && this.fishingHoleId !== null ? this.structures.find((s) => s.id === this.fishingHoleId) : null;
    if (hole) {
      const bobDip = this.fishingPhase === 'bite' ? Math.sin(this.elapsed * 26) * 0.08 - 0.04 : Math.sin(this.elapsed * 2.6) * 0.03;
      this.bobberGroup.visible = true;
      this.bobberGroup.position.set(hole.x, 0.08 + bobDip, hole.z);

      this.fishingLine.visible = true;
      _v1.copy(r.rodTipLocal);
      r.rightArm.localToWorld(_v1);
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const x = THREE.MathUtils.lerp(_v1.x, hole.x, t);
        const z = THREE.MathUtils.lerp(_v1.z, hole.z, t);
        const sag = Math.sin(t * Math.PI) * -0.22;
        const y = THREE.MathUtils.lerp(_v1.y, 0.08 + bobDip, t) + sag;
        this.linePositions[i * 3] = x;
        this.linePositions[i * 3 + 1] = y;
        this.linePositions[i * 3 + 2] = z;
      }
      this.fishingLine.geometry.attributes.position.needsUpdate = true;

      const showRipple = this.fishingPhase === 'bite';
      this.rippleMesh.visible = showRipple;
      this.biteMarker.visible = showRipple && this.mode === 'PLAYING';
      if (showRipple) {
        const rp = (this.elapsed * 2.4) % 1;
        this.rippleMesh.position.set(hole.x, 0.05, hole.z);
        this.rippleMesh.scale.setScalar(1 + rp * 2.2);
        (this.rippleMesh.material as THREE.MeshBasicMaterial).opacity = (1 - rp) * 0.8;
        this.biteMarker.position.set(hole.x, 1.35 + Math.sin(this.elapsed * 12) * 0.14, hole.z);
        this.biteMarker.rotation.y += dt * 4;
      }
    } else {
      this.bobberGroup.visible = false;
      this.fishingLine.visible = false;
      this.rippleMesh.visible = false;
      this.biteMarker.visible = false;
    }
  }

  private updateBuildGhost(): void {
    if (this.mode !== 'PLAYING' || this.selectedTool === 'act' || this.selectedTool === 'eat') {
      this.ghostGroup.visible = false;
      return;
    }
    const spot = this.getBuildSpotInFront();
    const ok = this.canPlace(this.selectedTool, spot.x, spot.z);
    const isWall = this.selectedTool === 'snow_wall' || this.selectedTool === 'ice_block';
    this.ghostGroup.visible = true;
    this.ghostGroup.position.set(spot.x, 0, spot.z);
    this.ghostGroup.scale.set(isWall ? 1 : 0.72, this.selectedTool === 'ice_hole' ? 0.14 : isWall ? 1 : 0.68, isWall ? 1 : 1.55);
    this.ghostGroup.rotation.y = isWall ? this.buildRotationStep * (Math.PI / 4) : 0;
    this.ghostMat.color.setHex(ok ? 0x62f0c2 : 0xf27979);
  }

  private updateFamily(dt: number, phase: DayPhase): void {
    const tent = this.structures.find((s) => s.type === 'tent');
    const fire = this.structures.find((s) => s.type === 'campfire');
    const doorX = tent ? tent.x + 1.9 : 0;
    const doorZ = tent ? tent.z : 0;
    const insideX = tent ? tent.x + 1.25 : 0;
    const insideZ = tent ? tent.z : 0;
    const shouldShelter = (phase === 'DUSK' || phase === 'NIGHT') && this.mode === 'PLAYING' && !!tent;

    for (const fm of this.family) {
      const isGirl = fm.role === 'girl';
      let moving = false;

      if (shouldShelter) {
        const dDoor = dist2(fm.x, fm.z, doorX, doorZ);
        if (dDoor > 0.55 && fm.enterProgress < 0.05) {
          const speed = isGirl ? 3.9 : 3.2;
          const dx = doorX - fm.x;
          const dz = doorZ - fm.z;
          const d = Math.hypot(dx, dz) || 1;
          fm.x += (dx / d) * Math.min(d, speed * dt);
          fm.z += (dz / d) * Math.min(d, speed * dt);
          fm.facing = Math.atan2(dx, dz);
          fm.walkPhase += dt * (isGirl ? 13 : 10);
          moving = true;
        } else {
          // Smoothly slip inside the warm glowing tent doorway
          fm.enterProgress = Math.min(1, fm.enterProgress + dt * 2.2);
          fm.x = THREE.MathUtils.lerp(doorX, insideX, fm.enterProgress);
          fm.z = THREE.MathUtils.lerp(doorZ, insideZ, fm.enterProgress);
          fm.facing = Math.atan2(insideX - doorX, insideZ - doorZ);
          moving = fm.enterProgress < 0.95;
          fm.walkPhase += dt * 9;
        }
      } else {
        // Step back outside when day/dawn arrives
        if (fm.enterProgress > 0) {
          fm.enterProgress = Math.max(0, fm.enterProgress - dt * 1.8);
          fm.x = THREE.MathUtils.lerp(doorX, insideX, fm.enterProgress);
          fm.z = THREE.MathUtils.lerp(doorZ, insideZ, fm.enterProgress);
          fm.facing = Math.atan2(doorX - insideX, doorZ - insideZ);
          moving = true;
          fm.walkPhase += dt * 9;
        } else {
          const dTarget = dist2(fm.x, fm.z, fm.targetX, fm.targetZ);
          if (dTarget > 0.28) {
            const speed = isGirl ? 2.8 : 2.1;
            const dx = fm.targetX - fm.x;
            const dz = fm.targetZ - fm.z;
            const d = Math.hypot(dx, dz) || 1;
            const stepX = (dx / d) * Math.min(d, speed * dt);
            const stepZ = (dz / d) * Math.min(d, speed * dt);
            if (!this.collidesSolid(fm.x + stepX, fm.z + stepZ, 0.35)) {
              fm.x += stepX;
              fm.z += stepZ;
              fm.facing = Math.atan2(dx, dz);
              fm.walkPhase += dt * (isGirl ? 11.5 : 8.5);
              moving = true;
            } else {
              fm.targetX = fm.x;
              fm.targetZ = fm.z;
              fm.waitTimer = 1.2 + Math.random() * 1.8;
            }
          } else {
            fm.waitTimer -= dt;
            if (fm.waitTimer <= 0) {
              // Pick a cozy stroll spot near the tent or campfire
              const anchorX = Math.random() < 0.55 && fire ? fire.x : doorX + 0.9;
              const anchorZ = Math.random() < 0.55 && fire ? fire.z : doorZ;
              const a = Math.random() * Math.PI * 2;
              const r = (isGirl ? 1.8 : 1.5) + Math.random() * (isGirl ? 2.4 : 1.7);
              const cx = anchorX + Math.cos(a) * r;
              const cz = anchorZ + Math.sin(a) * r;
              if (Math.hypot(cx, cz) < this.lakeRadius - 2.2 && !this.collidesSolid(cx, cz, 0.55)) {
                fm.targetX = cx;
                fm.targetZ = cz;
              }
              fm.waitTimer = isGirl ? 1.8 + Math.random() * 2.2 : 3.2 + Math.random() * 3.0;
            } else {
              // Turn gently toward the campfire or player while resting
              const lookX = fire ? fire.x : this.px;
              const lookZ = fire ? fire.z : this.pz;
              const desired = Math.atan2(lookX - fm.x, lookZ - fm.z);
              let diff = desired - fm.facing;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              fm.facing += diff * Math.min(1, dt * 3.5);
            }
          }
        }
      }

      const visScale = Math.max(0.01, 1 - fm.enterProgress * 0.92);
      fm.rig.root.visible = fm.enterProgress < 0.96;
      fm.rig.root.position.set(fm.x, 0, fm.z);
      fm.rig.root.rotation.y = fm.facing;
      fm.rig.root.scale.setScalar(visScale);

      if (this.mode === 'LEVEL_COMPLETE') {
        const hop = Math.abs(Math.sin(this.outcomeTime * (isGirl ? 7.4 : 6.0) + (isGirl ? 1.1 : 0)));
        fm.rig.body.position.y = hop * (isGirl ? 0.28 : 0.22);
        fm.rig.leftLeg.rotation.x = -hop * 0.35;
        fm.rig.rightLeg.rotation.x = -hop * 0.25;
        fm.rig.leftArm.rotation.x = -2.35 + Math.sin(this.outcomeTime * 10 + (isGirl ? 1 : 0)) * 0.3;
        fm.rig.rightArm.rotation.x = -2.35 - Math.sin(this.outcomeTime * 10 + (isGirl ? 1 : 0)) * 0.3;
        fm.rig.rightArm.rotation.z = -0.25;
      } else if (moving) {
        const stride = Math.sin(fm.walkPhase) * (isGirl ? 0.7 : 0.55);
        fm.rig.body.position.y = Math.abs(Math.sin(fm.walkPhase)) * (isGirl ? 0.06 : 0.04);
        fm.rig.leftLeg.rotation.x = stride;
        fm.rig.rightLeg.rotation.x = -stride;
        fm.rig.leftArm.rotation.x = -stride * 0.7;
        fm.rig.rightArm.rotation.x = stride * 0.7;
        fm.rig.rightArm.rotation.z = 0;
      } else {
        fm.rig.body.position.y = Math.sin(this.elapsed * 2.4 + (isGirl ? 1.2 : 0)) * 0.018;
        fm.rig.leftLeg.rotation.x *= 0.85;
        fm.rig.rightLeg.rotation.x *= 0.85;
        fm.rig.leftArm.rotation.x *= 0.85;
        fm.waveTimer -= dt;
        const waving = fm.waveTimer > 0 && fm.waveTimer < 1.3;
        if (fm.waveTimer <= -4.5) fm.waveTimer = 2.8 + Math.random() * 3.0;
        if (waving) {
          fm.rig.rightArm.rotation.x = -2.3;
          fm.rig.rightArm.rotation.z = -0.35 + Math.sin(this.elapsed * 12) * 0.25;
        } else {
          fm.rig.rightArm.rotation.x *= 0.85;
          fm.rig.rightArm.rotation.z *= 0.85;
        }
      }
      fm.rig.scarfTail.rotation.z = Math.sin(this.elapsed * 4.2 + (isGirl ? 1.8 : 0)) * 0.16;
    }
  }

  private damagePlayer(amount: number, dirX: number, dirZ: number, source: 'snowmen' | 'wolves'): void {
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    this.pHp = Math.max(0, this.pHp - amount);
    const chillMult = source === 'snowmen' ? 0.8 : 0.55;
    this.pWarmth = Math.max(0, this.pWarmth - Math.round(amount * chillMult));
    this.pSitting = false;
    this.pKnockVx = nx * (source === 'wolves' ? 5.6 : 4.6);
    this.pKnockVz = nz * (source === 'wolves' ? 5.6 : 4.6);
    this.shakeTimer = source === 'wolves' ? 0.24 : 0.2;
    this.spawnBurst(this.px, 0.95, this.pz, source === 'wolves' ? 0xff9b8f : 0xcff0ff, 8, 2.8);
    sound.playPlayerHurt();
    if (this.pHp <= 0) {
      if (source === 'wolves') {
        this.triggerGameOver('Taken down by a pack of arctic wolves.', 'wolves');
      } else {
        this.triggerGameOver('Overwhelmed by frost snowmen.', 'snowmen');
      }
    }
  }

  private damageDog(amount: number, dirX: number, dirZ: number, source: 'snowmen' | 'wolves'): void {
    const dog = this.dog;
    if (!dog || dog.downed) return;
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    dog.hp = Math.max(0, dog.hp - amount);
    dog.hitFlash = 1.0;
    dog.knockVx = nx * (source === 'wolves' ? 6.2 : 5.0);
    dog.knockVz = nz * (source === 'wolves' ? 6.2 : 5.0);
    this.spawnBurst(dog.x, 0.65, dog.z, source === 'wolves' ? 0xff9e8f : 0xd8f3ff, 7, 2.6);
    if (dist2(dog.x, dog.z, this.px, this.pz) < 12) {
      this.shakeTimer = Math.max(this.shakeTimer, 0.08);
    }
    if (dog.injuredYelpCooldown <= 0) {
      dog.injuredYelpCooldown = 1.4;
      sound.playDogBark(0.68);
    } else {
      sound.playPlayerHurt();
    }
    if (dog.hp <= 0) {
      dog.downed = true;
      dog.barkCooldown = 2.5;
      this.spawnBurst(dog.x, 0.55, dog.z, 0xe8f3fa, 10, 2.4);
    }
  }

  private updateDog(dt: number, phase: DayPhase): void {
    const dog = this.dog;
    if (!dog) return;

    dog.attackCooldown = Math.max(0, dog.attackCooldown - dt);
    dog.barkCooldown = Math.max(0, dog.barkCooldown - dt);
    dog.lungeTimer = Math.max(0, dog.lungeTimer - dt);
    dog.hitFlash = Math.max(0, dog.hitFlash - dt * 4.2);
    dog.injuredYelpCooldown = Math.max(0, dog.injuredYelpCooldown - dt);

    if (Math.hypot(dog.knockVx, dog.knockVz) > 0.1) {
      const kx = dog.x + dog.knockVx * dt;
      const kz = dog.z + dog.knockVz * dt;
      if (Math.hypot(kx, dog.z) < this.lakeRadius - 1.1 && !this.collidesSolid(kx, dog.z, 0.34)) {
        dog.x = kx;
      }
      if (Math.hypot(dog.x, kz) < this.lakeRadius - 1.1 && !this.collidesSolid(dog.x, kz, 0.34)) {
        dog.z = kz;
      }
      const decay = Math.pow(0.035, dt);
      dog.knockVx *= decay;
      dog.knockVz *= decay;
    }

    const isPlaying = this.mode === 'PLAYING' && !this.tourPaused;
    const fire = this.structures.find((s) => s.type === 'campfire' && this.isStructureBuilt(s) && (s.fuel ?? 0) > 0);
    const tent = this.structures.find((s) => s.type === 'tent');

    // Recover dog HP when resting or during calm daytime / near fire
    if (isPlaying && dog.hp < dog.maxHp) {
      const nearFire = fire ? dist2(dog.x, dog.z, fire.x, fire.z) < 6.0 : false;
      const regen = dog.downed
        ? phase === 'DAY' || nearFire
          ? 11.5
          : 6.0
        : phase === 'DAY' || nearFire
          ? 3.8
          : 0.7;
      dog.hp = Math.min(dog.maxHp, dog.hp + regen * dt);
      if (dog.downed && dog.hp >= dog.maxHp * 0.6) {
        dog.downed = false;
        sound.playDogBark(0.75);
        this.spawnBurst(dog.x, 0.7, dog.z, 0x7ef0a8, 10, 2.5);
      }
    }

    // Find closest living snowman or wolf threatening camp or player (skip while downed/resting)
    let targetSm: Snowman3D | null = null;
    let targetWf: Wolf3D | null = null;
    if (isPlaying && !dog.downed) {
      let bestDist = Infinity;
      for (const sm of this.snowmen) {
        if (sm.melting > 0) continue;
        const dPlayer = dist2(this.px, this.pz, sm.x, sm.z);
        const dTent = tent ? dist2(tent.x, tent.z, sm.x, sm.z) : dPlayer;
        const dDog = dist2(dog.x, dog.z, sm.x, sm.z);
        const threatScore = Math.min(dPlayer, dTent) * 0.75 + dDog * 0.25;
        if (threatScore < 20 && threatScore < bestDist) {
          bestDist = threatScore;
          targetSm = sm;
          targetWf = null;
        }
      }
      for (const wf of this.wolves) {
        if (wf.fleeing) continue;
        const dPlayer = dist2(this.px, this.pz, wf.x, wf.z);
        const dTent = tent ? dist2(tent.x, tent.z, wf.x, wf.z) : dPlayer;
        const dDog = dist2(dog.x, dog.z, wf.x, wf.z);
        const threatScore = Math.min(dPlayer, dTent) * 0.7 + dDog * 0.25;
        if (threatScore < 22 && threatScore < bestDist) {
          bestDist = threatScore;
          targetWf = wf;
          targetSm = null;
        }
      }
    }

    let moving = false;
    let speedMult = 1;
    let alertMode = false;

    const targetEntity = targetWf ?? targetSm;
    if (dog.downed) {
      // Injured dog retreats to shelter beside the tent/fire to curl up and heal
      const restX = tent ? tent.x + 2.1 : fire ? fire.x + 1.4 : this.px;
      const restZ = tent ? tent.z + 1.5 : fire ? fire.z + 1.4 : this.pz;
      const dRest = dist2(dog.x, dog.z, restX, restZ);
      if (dRest > 1.0) {
        const dx = restX - dog.x;
        const dz = restZ - dog.z;
        const d = Math.hypot(dx, dz) || 1;
        const stepX = (dx / d) * Math.min(d - 0.6, 4.4 * dt);
        const stepZ = (dz / d) * Math.min(d - 0.6, 4.4 * dt);
        if (!this.collidesSolid(dog.x + stepX, dog.z, 0.34)) dog.x += stepX;
        if (!this.collidesSolid(dog.x, dog.z + stepZ, 0.34)) dog.z += stepZ;
        const desiredFacing = Math.atan2(dx, dz);
        let diff = desiredFacing - dog.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        dog.facing += diff * Math.min(1, dt * 8);
        dog.walkPhase += dt * 11;
        moving = true;
      }
    } else if (targetEntity) {
      alertMode = true;
      const dx = targetEntity.x - dog.x;
      const dz = targetEntity.z - dog.z;
      const d = Math.hypot(dx, dz) || 1;
      const desiredFacing = Math.atan2(dx, dz);
      let diff = desiredFacing - dog.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      dog.facing += diff * Math.min(1, dt * 12);

      // Alert bark when charging a snowman or wolf
      if (d < 13 && dog.barkCooldown <= 0) {
        dog.barkCooldown = 5.5 + Math.random() * 3.5;
        sound.playDogBark(0.84);
      }

      const biteRange = targetSm
        ? targetSm.variant === 'boss'
          ? 1.85
          : targetSm.variant === 'brute'
            ? 1.55
            : 1.38
        : 1.45;
      if (d > biteRange) {
        const chaseSpeed = targetWf ? 6.1 : 5.8;
        const stepX = (dx / d) * Math.min(d - biteRange * 0.5, chaseSpeed * dt);
        const stepZ = (dz / d) * Math.min(d - biteRange * 0.5, chaseSpeed * dt);
        if (!this.collidesSolid(dog.x + stepX, dog.z, 0.34)) dog.x += stepX;
        if (!this.collidesSolid(dog.x, dog.z + stepZ, 0.34)) dog.z += stepZ;
        dog.walkPhase += dt * 16;
        moving = true;
        speedMult = 1.4;
      } else if (dog.attackCooldown <= 0) {
        // Loyal dog bites threat with knockback & burst!
        dog.attackCooldown = 1.05;
        dog.lungeTimer = 0.24;
        if (targetWf) {
          targetWf.hp -= 20;
          targetWf.hitFlash = 0.95;
          targetWf.knockVx = (dx / d) * 6.4;
          targetWf.knockVz = (dz / d) * 6.4;
          this.spawnBurst(targetWf.x, 0.85, targetWf.z, 0xd8e4ee, 8, 3.0);
          if (dog.barkCooldown <= 0.4) {
            dog.barkCooldown = 4.0;
            sound.playDogBark(0.8);
          } else {
            sound.playHitSnowman();
          }
          if (targetWf.hp <= 0) {
            this.destroyWolf(targetWf, dx / d, dz / d);
            this.stats.snowmenMelted += 1;
            this.inventory.wood += 1;
            sound.playSnowmanMelt();
            this.emitHud(true);
          }
        } else if (targetSm) {
          targetSm.hp -= 18;
          targetSm.hitFlash = 0.9;
          targetSm.knockVx = (dx / d) * 6.0;
          targetSm.knockVz = (dz / d) * 6.0;
          this.spawnBurst(targetSm.x, 0.85, targetSm.z, 0xe8f6ff, 9, 3.0);
          if (dog.barkCooldown <= 0.4) {
            dog.barkCooldown = 4.2;
            sound.playDogBark(0.75);
          } else {
            sound.playHitSnowman();
          }
          if (targetSm.hp <= 0) {
            this.destroySnowman(targetSm, dx / d, dz / d, true);
            this.stats.snowmenMelted += 1;
            this.inventory.snow += 2;
            if (Math.random() < 0.5) this.inventory.ice += 1;
            sound.playSnowmanMelt();
            this.emitHud(true);
          }
        }
      }
    } else {
      // Loyal follow near player or cozy patrol around campfire
      const dPlayer = dist2(dog.x, dog.z, this.px, this.pz);
      if (dPlayer > 4.4) {
        const dx = this.px - dog.x;
        const dz = this.pz - dog.z;
        const d = Math.hypot(dx, dz) || 1;
        const followSpeed = dPlayer > 8.5 ? 5.2 : 3.8;
        const stepX = (dx / d) * Math.min(d - 2.3, followSpeed * dt);
        const stepZ = (dz / d) * Math.min(d - 2.3, followSpeed * dt);
        if (!this.collidesSolid(dog.x + stepX, dog.z, 0.34)) dog.x += stepX;
        if (!this.collidesSolid(dog.x, dog.z + stepZ, 0.34)) dog.z += stepZ;
        const desiredFacing = Math.atan2(dx, dz);
        let diff = desiredFacing - dog.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        dog.facing += diff * Math.min(1, dt * 8);
        dog.walkPhase += dt * (followSpeed > 4.5 ? 14 : 10.5);
        moving = true;
      } else {
        const dTarget = dist2(dog.x, dog.z, dog.targetX, dog.targetZ);
        if (dTarget > 0.35) {
          const dx = dog.targetX - dog.x;
          const dz = dog.targetZ - dog.z;
          const d = Math.hypot(dx, dz) || 1;
          const stepX = (dx / d) * Math.min(d, 2.3 * dt);
          const stepZ = (dz / d) * Math.min(d, 2.3 * dt);
          if (!this.collidesSolid(dog.x + stepX, dog.z + stepZ, 0.34)) {
            dog.x += stepX;
            dog.z += stepZ;
            const desiredFacing = Math.atan2(dx, dz);
            let diff = desiredFacing - dog.facing;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            dog.facing += diff * Math.min(1, dt * 6);
            dog.walkPhase += dt * 8.5;
            moving = true;
          } else {
            dog.targetX = dog.x;
            dog.targetZ = dog.z;
            dog.waitTimer = 1.6;
          }
        } else {
          dog.waitTimer -= dt;
          if (dog.waitTimer <= 0) {
            const anchorX = Math.random() < 0.5 && fire ? fire.x : this.px;
            const anchorZ = Math.random() < 0.5 && fire ? fire.z : this.pz;
            const a = Math.random() * Math.PI * 2;
            const r = 1.8 + Math.random() * 2.1;
            const cx = anchorX + Math.cos(a) * r;
            const cz = anchorZ + Math.sin(a) * r;
            if (Math.hypot(cx, cz) < this.lakeRadius - 1.8 && !this.collidesSolid(cx, cz, 0.45)) {
              dog.targetX = cx;
              dog.targetZ = cz;
            }
            dog.waitTimer = (phase === 'NIGHT' ? 1.5 : 2.8) + Math.random() * 2.4;
          } else {
            const desiredFacing = Math.atan2(this.px - dog.x, this.pz - dog.z);
            let diff = desiredFacing - dog.facing;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            dog.facing += diff * Math.min(1, dt * 2.5);
          }
        }
      }
    }

    // Clamp inside frozen lake boundary
    const rad = Math.hypot(dog.x, dog.z);
    if (rad > this.lakeRadius - 1.1) {
      const k = (this.lakeRadius - 1.1) / rad;
      dog.x *= k;
      dog.z *= k;
    }

    const lungeBoost =
      this.mode === 'LEVEL_COMPLETE'
        ? Math.abs(Math.sin(this.outcomeTime * 8.2)) * 0.3
        : !dog.downed && dog.lungeTimer > 0
          ? Math.sin((dog.lungeTimer / 0.24) * Math.PI) * 0.24
          : 0;
    dog.rig.root.position.set(dog.x, lungeBoost, dog.z);
    dog.rig.root.rotation.y = dog.facing;

    if (dog.downed && !moving) {
      // Curled resting recovery pose beside shelter
      dog.rig.body.position.y = 0.28 + Math.sin(this.elapsed * 2.4) * 0.015;
      dog.rig.body.rotation.x = 0.04;
      dog.rig.frontLeftLeg.rotation.x = 0.95;
      dog.rig.frontRightLeg.rotation.x = 0.95;
      dog.rig.backLeftLeg.rotation.x = -0.9;
      dog.rig.backRightLeg.rotation.x = -0.9;
      dog.rig.tail.rotation.y = Math.sin(this.elapsed * 2.2) * 0.1;
      dog.rig.head.rotation.x = 0.28;
    } else if (moving) {
      const stride = Math.sin(dog.walkPhase) * 0.68;
      dog.rig.body.position.y = 0.48 + Math.abs(Math.sin(dog.walkPhase)) * 0.055;
      dog.rig.body.rotation.x = dog.hitFlash > 0 ? -0.18 * dog.hitFlash : alertMode ? 0.08 : 0.02;
      dog.rig.frontLeftLeg.rotation.x = stride;
      dog.rig.frontRightLeg.rotation.x = -stride;
      dog.rig.backLeftLeg.rotation.x = -stride * 0.92;
      dog.rig.backRightLeg.rotation.x = stride * 0.92;
      dog.rig.tail.rotation.y = Math.sin(this.elapsed * (alertMode || this.mode === 'LEVEL_COMPLETE' ? 18 : 10) * speedMult) * 0.48;
      dog.rig.head.rotation.x = alertMode ? 0.14 : Math.sin(this.elapsed * 1.9) * 0.04;
    } else if (dog.lungeTimer > 0) {
      dog.rig.body.rotation.x = -0.22;
      dog.rig.frontLeftLeg.rotation.x = -0.85;
      dog.rig.frontRightLeg.rotation.x = -0.85;
      dog.rig.backLeftLeg.rotation.x = 0.5;
      dog.rig.backRightLeg.rotation.x = 0.5;
      dog.rig.tail.rotation.y = Math.sin(this.elapsed * 18) * 0.48;
      dog.rig.head.rotation.x = 0.14;
    } else {
      dog.rig.body.position.y = 0.48 + Math.sin(this.elapsed * 3.1) * 0.015;
      dog.rig.body.rotation.x = dog.hitFlash > 0 ? -0.18 * dog.hitFlash : dog.rig.body.rotation.x * 0.85;
      dog.rig.frontLeftLeg.rotation.x *= 0.82;
      dog.rig.frontRightLeg.rotation.x *= 0.82;
      dog.rig.backLeftLeg.rotation.x *= 0.82;
      dog.rig.backRightLeg.rotation.x *= 0.82;
      dog.rig.tail.rotation.y = Math.sin(this.elapsed * (alertMode || this.mode === 'LEVEL_COMPLETE' ? 18 : 10) * speedMult) * 0.48;
      dog.rig.head.rotation.x = alertMode ? 0.14 : Math.sin(this.elapsed * 1.9) * 0.04;
    }

    // Brief hit flash feedback on dog fur
    for (const m of dog.rig.furMats) {
      if (dog.hitFlash > 0) {
        m.emissive.setHex(0xff6f61);
        m.emissiveIntensity = dog.hitFlash * 0.85;
      } else {
        m.emissiveIntensity = 0;
      }
    }

    // Subtle glowing amber eyes at night
    const nightGlow = this.getDarknessFactor();
    for (const em of dog.rig.eyeMats) {
      em.emissiveIntensity = 0.25 + nightGlow * 1.5;
    }

    // Friendly floating HP bar (shown when wounded or recovering)
    const showHp = dog.hp < dog.maxHp || dog.downed;
    dog.rig.hpBarBg.visible = showHp;
    dog.rig.hpBarFill.visible = showHp;
    if (showHp) {
      const ratio = clamp(dog.hp / dog.maxHp, 0.04, 1);
      dog.rig.hpBarFill.scale.x = ratio;
      const fillMat = dog.rig.hpBarFill.material as THREE.MeshBasicMaterial;
      fillMat.color.setHex(dog.downed ? 0x7cd4ff : ratio < 0.45 ? 0xffb84d : 0x4de394);
      dog.rig.hpBarBg.quaternion.copy(this.camera.quaternion);
      dog.rig.hpBarFill.quaternion.copy(this.camera.quaternion);
    }
  }

  private updateWolves(dt: number, phase: DayPhase): void {
    const e = this.currentLevel.enemies;
    if (e.maxWolves > 0 && (phase === 'NIGHT' || phase === 'DUSK')) {
      this.wolfSpawnTimer -= dt;
      const maxW = phase === 'NIGHT' ? e.maxWolves : Math.max(1, e.maxWolves - 1);
      if (this.wolfSpawnTimer <= 0 && this.wolves.filter((w) => !w.fleeing).length < maxW) {
        if (Math.random() < e.wolfChance || this.wolves.length === 0) {
          this.spawnWolf();
        }
        this.wolfSpawnTimer = (phase === 'NIGHT' ? 8.5 : 13.5) + Math.random() * 4;
      }
    }

    const tent = this.structures.find((s) => s.type === 'tent');

    for (let i = this.wolves.length - 1; i >= 0; i--) {
      const wf = this.wolves[i];
      wf.attackCooldown = Math.max(0, wf.attackCooldown - dt);
      wf.hitFlash = Math.max(0, wf.hitFlash - dt * 5);
      wf.lungeTimer = Math.max(0, wf.lungeTimer - dt);
      wf.howlCooldown = Math.max(0, wf.howlCooldown - dt);

      if (wf.fleeing) {
        // Bolt off the lake when dawn arrives
        wf.fleeTimer += dt;
        const outLen = Math.hypot(wf.x, wf.z) || 1;
        const ox = wf.x / outLen;
        const oz = wf.z / outLen;
        wf.x += ox * (wf.speed * 1.45) * dt;
        wf.z += oz * (wf.speed * 1.45) * dt;
        wf.facing = Math.atan2(ox, oz);
        wf.walkPhase += dt * 16;
        wf.rig.root.position.set(wf.x, 0, wf.z);
        wf.rig.root.rotation.y = wf.facing;
        const stride = Math.sin(wf.walkPhase) * 0.72;
        wf.rig.frontLeftLeg.rotation.x = stride;
        wf.rig.frontRightLeg.rotation.x = -stride;
        wf.rig.backLeftLeg.rotation.x = -stride;
        wf.rig.backRightLeg.rotation.x = stride;
        if (wf.fleeTimer > 3.2 || outLen > this.lakeRadius + 2) {
          this.scene.remove(wf.rig.root);
          disposeObject3D(wf.rig.root);
          this.wolves.splice(i, 1);
        }
        continue;
      }

      if (Math.hypot(wf.knockVx, wf.knockVz) > 0.1) {
        wf.x += wf.knockVx * dt;
        wf.z += wf.knockVz * dt;
        wf.knockVx *= Math.pow(0.04, dt);
        wf.knockVz *= Math.pow(0.04, dt);
      }

      // Wolves aggressively hunt the closest target among the player and the camp dog, or prowl toward the tent
      const activeDog = this.dog && !this.dog.downed ? this.dog : null;
      const dToPlayer = dist2(wf.x, wf.z, this.px, this.pz);
      const dToDog = activeDog ? dist2(wf.x, wf.z, activeDog.x, activeDog.z) : Infinity;
      let tx = tent ? tent.x : this.px;
      let tz = tent ? tent.z : this.pz;
      if (dToDog < 15.5 && dToDog < dToPlayer && activeDog) {
        tx = activeDog.x;
        tz = activeDog.z;
      } else if (dToPlayer < 15.5 || !tent) {
        tx = this.px;
        tz = this.pz;
      }
      const dx = tx - wf.x;
      const dz = tz - wf.z;
      const d = Math.hypot(dx, dz) || 1;
      const desiredFacing = Math.atan2(dx, dz);
      let diff = desiredFacing - wf.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      wf.facing += diff * Math.min(1, dt * 10);

      const nextX = wf.x + (dx / d) * wf.speed * dt;
      const nextZ = wf.z + (dz / d) * wf.speed * dt;

      const blocker = this.structures.find(
        (s) =>
          (s.type === 'snow_wall' || s.type === 'ice_block' || s.type === 'tent') &&
          (s.type === 'tent' || (s.buildProgress ?? 1) >= 0.35) &&
          dist2(nextX, nextZ, s.x, s.z) < (s.type === 'tent' ? 2.15 : 1.32)
      );

      if (blocker) {
        if (wf.attackCooldown <= 0) {
          wf.attackCooldown = 1.05;
          wf.lungeTimer = 0.24;
          blocker.hp -= wf.damage;
          blocker.placePop = 0.24;
          sound.playWallHit();
          this.spawnBurst(blocker.x, 0.85, blocker.z, blocker.type === 'ice_block' ? 0x9ce3ff : 0xeef7fc, 5, 2.2);
          if (blocker.hp <= 0) {
            if (blocker.type === 'tent') {
              this.triggerGameOver('Taken down by a pack of arctic wolves.', 'wolves');
              return;
            }
            this.clearStructureTaskVisuals(blocker);
            if (this.activeTask?.targetId === blocker.id) this.activeTask = null;
            this.scene.remove(blocker.group);
            disposeObject3D(blocker.group);
            this.structures = this.structures.filter((s) => s.id !== blocker.id);
            this.shakeTimer = 0.16;
          }
        }
      } else if (d > 1.25) {
        wf.x = nextX;
        wf.z = nextZ;
        wf.walkPhase += dt * 14;
      }

      // Lunge-bite closest living target (player or camp dog) within reach
      if (wf.attackCooldown <= 0) {
        const hitPlayer = dToPlayer < 1.45;
        const hitDog = Boolean(activeDog && dToDog < 1.42);
        if (hitDog && (!hitPlayer || dToDog <= dToPlayer) && activeDog) {
          wf.attackCooldown = 1.05;
          wf.lungeTimer = 0.24;
          this.damageDog(wf.damage, activeDog.x - wf.x, activeDog.z - wf.z, 'wolves');
        } else if (hitPlayer) {
          wf.attackCooldown = 1.05;
          wf.lungeTimer = 0.24;
          this.damagePlayer(wf.damage, this.px - wf.x, this.pz - wf.z, 'wolves');
          if (this.pHp <= 0) return;
        }
      }

      const lungeBoost = wf.lungeTimer > 0 ? Math.sin((wf.lungeTimer / 0.24) * Math.PI) * 0.28 : 0;
      wf.rig.root.position.set(wf.x, lungeBoost, wf.z);
      wf.rig.root.rotation.y = wf.facing;

      const stride = Math.sin(wf.walkPhase) * 0.72;
      wf.rig.body.position.y = 0.64 + Math.abs(Math.sin(wf.walkPhase)) * 0.06;
      wf.rig.body.rotation.x = wf.hitFlash > 0 ? -0.18 * wf.hitFlash : 0.06;
      wf.rig.frontLeftLeg.rotation.x = stride;
      wf.rig.frontRightLeg.rotation.x = -stride;
      wf.rig.backLeftLeg.rotation.x = -stride * 0.92;
      wf.rig.backRightLeg.rotation.x = stride * 0.92;
      wf.rig.tail.rotation.y = Math.sin(this.elapsed * 9 + wf.id) * 0.22;
      wf.rig.jaw.rotation.x = wf.lungeTimer > 0 ? 0.42 : 0.08 + Math.sin(this.elapsed * 6 + wf.id) * 0.06;

      for (const m of wf.rig.furMats) {
        if (wf.hitFlash > 0) {
          m.emissive.setHex(this.torchLit ? 0xff932e : 0xff7b7b);
          m.emissiveIntensity = wf.hitFlash * 0.9;
        } else {
          m.emissiveIntensity = 0;
        }
      }

      const nightGlow = this.getDarknessFactor();
      for (const em of wf.rig.eyeMats) {
        em.emissiveIntensity = 1.9 + nightGlow * 2.1;
      }

      const wounded = wf.hp < wf.maxHp;
      wf.rig.hpBarBg.visible = wounded;
      wf.rig.hpBarFill.visible = wounded;
      if (wounded) {
        wf.rig.hpBarFill.scale.x = Math.max(0.05, wf.hp / wf.maxHp);
        wf.rig.hpBarBg.quaternion.copy(this.camera.quaternion);
        wf.rig.hpBarFill.quaternion.copy(this.camera.quaternion);
      }
    }
  }

  private updateFishing(dt: number): void {
    if (!this.fishingActive || this.fishingHoleId === null) return;
    if (this.fishingPhase === 'waiting') {
      this.fishingTimer -= dt;
      if (this.fishingTimer <= 0) {
        this.fishingPhase = 'bite';
        this.fishingBiteWindow = 2.8;
        sound.playBite();
        this.emitHud(true);
      }
    } else if (this.fishingPhase === 'bite') {
      this.fishingBiteWindow -= dt;
      if (this.fishingBiteWindow <= 0) {
        this.fishingPhase = 'waiting';
        this.fishingTimer = 2.8 + Math.random() * 2.8;
        this.emitHud(true);
      }
    }
  }

  private updateSnowmen(dt: number, phase: DayPhase): void {
    if (phase === 'NIGHT' || phase === 'DUSK') {
      this.snowmanSpawnTimer -= dt;
      const e = this.currentLevel.enemies;
      const maxCount = Math.min(e.maxConcurrent, Math.max(2, e.maxConcurrent - (phase === 'DUSK' ? 2 : 0)));
      if (this.snowmanSpawnTimer <= 0 && this.snowmen.length < maxCount) {
        this.spawnSnowman(phase === 'NIGHT');
        this.snowmanSpawnTimer = Math.max(3.2, e.spawnBaseInterval - (this.day - 1) * 0.5) * (phase === 'NIGHT' ? 1 : 1.65);
      }
    }

    const fire = this.structures.find((s) => s.type === 'campfire' && this.isStructureBuilt(s) && (s.fuel ?? 0) > 0);
    const tent = this.structures.find((s) => s.type === 'tent');

    for (let i = this.snowmen.length - 1; i >= 0; i--) {
      const sm = this.snowmen[i];
      sm.attackCooldown = Math.max(0, sm.attackCooldown - dt);
      sm.hitFlash = Math.max(0, sm.hitFlash - dt * 5);
      sm.lungeTimer = Math.max(0, sm.lungeTimer - dt);

      if (sm.melting > 0) {
        // Brief crack/tremble before bursting into snow & ice chunks (never deflates like a balloon!)
        sm.melting += dt * 2.8;
        const jiggle = Math.sin(this.elapsed * 65) * 0.09;
        sm.rig.root.position.set(sm.x + jiggle, 0, sm.z);
        for (const m of sm.rig.snowMats) {
          m.emissive.setHex(0xb8ecff);
          m.emissiveIntensity = Math.min(1, sm.melting * 0.9);
        }
        if (sm.melting >= 0.45) {
          this.snowmen.splice(i, 1);
          this.destroySnowman(sm, 0, 0, false);
        }
        continue;
      }

      if (Math.hypot(sm.knockVx, sm.knockVz) > 0.1) {
        sm.x += sm.knockVx * dt;
        sm.z += sm.knockVz * dt;
        sm.knockVx *= Math.pow(0.04, dt);
        sm.knockVz *= Math.pow(0.04, dt);
      }

      // Target closest threat among player, active camp dog, campfire, or tent
      const activeDog = this.dog && !this.dog.downed ? this.dog : null;
      const dToPlayer = dist2(sm.x, sm.z, this.px, this.pz);
      const dToDog = activeDog ? dist2(sm.x, sm.z, activeDog.x, activeDog.z) : Infinity;

      let tx = this.px;
      let tz = this.pz;
      if (dToDog < 8.0 && dToDog < dToPlayer && activeDog) {
        tx = activeDog.x;
        tz = activeDog.z;
      } else if (dToPlayer <= 8.5) {
        tx = this.px;
        tz = this.pz;
      } else if (fire) {
        tx = fire.x;
        tz = fire.z;
      } else if (tent) {
        tx = tent.x;
        tz = tent.z;
      }

      const dx = tx - sm.x;
      const dz = tz - sm.z;
      const d = Math.hypot(dx, dz) || 1;
      const nextX = sm.x + (dx / d) * sm.speed * dt;
      const nextZ = sm.z + (dz / d) * sm.speed * dt;

      const blocker = this.structures.find(
        (s) =>
          (s.type === 'snow_wall' || s.type === 'ice_block' || s.type === 'tent') &&
          (s.type === 'tent' || (s.buildProgress ?? 1) >= 0.35) &&
          dist2(nextX, nextZ, s.x, s.z) < (s.type === 'tent' ? 2.15 : 1.38)
      );
      if (blocker) {
        if (sm.attackCooldown <= 0) {
          sm.attackCooldown = 1.2;
          sm.lungeTimer = 0.24;
          blocker.hp -= sm.damage + 2;
          blocker.placePop = 0.25;
          sound.playWallHit();
          this.spawnBurst(blocker.x, 0.9, blocker.z, blocker.type === 'ice_block' ? 0x9ce3ff : 0xeef7fc, 6, 2.2);
          if (blocker.hp <= 0) {
            if (blocker.type === 'tent') {
              this.triggerGameOver('The snowmen collapsed your camp tent.', 'tent');
              return;
            }
            this.clearStructureTaskVisuals(blocker);
            if (this.activeTask?.targetId === blocker.id) this.activeTask = null;
            this.scene.remove(blocker.group);
            disposeObject3D(blocker.group);
            this.structures = this.structures.filter((s) => s.id !== blocker.id);
            this.shakeTimer = 0.16;
          }
        }
      } else if (d > 1.15) {
        sm.x = nextX;
        sm.z = nextZ;
        sm.walkPhase += dt * 7;
      }

      // Attack closest living target (player or camp dog) within melee reach
      if (sm.attackCooldown <= 0) {
        const hitPlayer = dToPlayer < 1.38;
        const hitDog = Boolean(activeDog && dToDog < 1.35);
        if (hitDog && (!hitPlayer || dToDog <= dToPlayer) && activeDog) {
          sm.attackCooldown = 1.12;
          sm.lungeTimer = 0.24;
          this.damageDog(sm.damage, activeDog.x - sm.x, activeDog.z - sm.z, 'snowmen');
        } else if (hitPlayer) {
          sm.attackCooldown = 1.1;
          sm.lungeTimer = 0.24;
          this.damagePlayer(sm.damage, this.px - sm.x, this.pz - sm.z, 'snowmen');
          if (this.pHp <= 0) return;
        }
      }

      // Update 3D snowman pose, attack lunge, & hit flash reaction
      const lungeT = sm.lungeTimer > 0 ? Math.sin((sm.lungeTimer / 0.24) * Math.PI) : 0;
      sm.rig.root.position.set(sm.x, lungeT * 0.22, sm.z);
      sm.rig.root.rotation.y = Math.atan2(dx, dz);
      sm.rig.body.rotation.z = Math.sin(sm.walkPhase) * 0.095;
      sm.rig.body.rotation.x = sm.hitFlash > 0 ? -0.18 * sm.hitFlash : lungeT > 0 ? 0.24 * lungeT : 0.04;
      sm.rig.leftArm.rotation.x = lungeT > 0 ? -1.1 * lungeT : Math.sin(sm.walkPhase) * 0.34;
      sm.rig.rightArm.rotation.x = lungeT > 0 ? -1.1 * lungeT : -Math.sin(sm.walkPhase) * 0.34;
      sm.rig.scarfTail.rotation.z = -0.24 + Math.sin(this.elapsed * 5 + sm.id) * 0.22;
      for (const m of sm.rig.snowMats) {
        if (sm.hitFlash > 0) {
          m.emissive.setHex(this.torchLit ? 0xff932e : 0xff9c9c);
          m.emissiveIntensity = sm.hitFlash * 0.85;
        } else {
          m.emissiveIntensity = 0;
        }
      }
      // Make snowman eyes pierce the dark scary night so threats are fair and readable!
      const nightGlow = this.getDarknessFactor();
      for (const em of sm.rig.eyeMats) {
        em.emissiveIntensity =
          (sm.variant === 'boss' ? 2.6 : 1.75) + nightGlow * (sm.variant === 'boss' ? 1.8 : 1.45);
      }
      const wounded = sm.hp < sm.maxHp;
      sm.rig.hpBarBg.visible = wounded || sm.variant === 'boss';
      sm.rig.hpBarFill.visible = wounded || sm.variant === 'boss';
      if (wounded || sm.variant === 'boss') {
        sm.rig.hpBarFill.scale.x = Math.max(0.05, sm.hp / sm.maxHp);
        sm.rig.hpBarBg.quaternion.copy(this.camera.quaternion);
        sm.rig.hpBarFill.quaternion.copy(this.camera.quaternion);
      }
    }
  }

  private updateNodes(dt: number): void {
    for (const n of this.nodes) {
      if (n.shake > 0) {
        n.shake = Math.max(0, n.shake - dt * 5);
        n.group.position.x = n.x + Math.sin(this.elapsed * 55) * n.shake * 0.1;
      } else {
        n.group.position.x = n.x;
      }
      if (n.amount <= 0) {
        n.respawnTimer += dt;
        if (n.respawnTimer >= 26) {
          n.amount = n.maxAmount;
          n.respawnTimer = 0;
          n.group.visible = true;
        }
      }
    }
  }

  private updateFishDrops(dt: number): void {
    for (let i = this.fishDrops.length - 1; i >= 0; i--) {
      const f = this.fishDrops[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.scene.remove(f.mesh);
        this.fishDrops.splice(i, 1);
        continue;
      }
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.vy -= 14 * dt;
      f.y += f.vy * dt;
      if (f.y < 0.18) {
        f.y = 0.18;
        f.vy = Math.abs(f.vy) > 1.2 ? -f.vy * 0.42 : 0;
        f.vx *= 0.55;
        f.vz *= 0.55;
      }
      f.mesh.position.set(f.x, f.y, f.z);
      f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      f.mesh.rotation.z = f.y > 0.25 ? Math.sin(f.life * 14) * 0.35 : 0;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.mesh.position.y < 0.08) {
        p.mesh.position.y = 0.08;
        p.vy *= -0.35;
      }
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(p.startScale * t);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t * 0.9;
    }
  }

  private updateDebris(dt: number): void {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const db = this.debris[i];
      db.life += dt;
      if (db.life >= db.maxLife) {
        this.scene.remove(db.mesh);
        db.mesh.geometry.dispose();
        (db.mesh.material as THREE.Material).dispose();
        this.debris.splice(i, 1);
        continue;
      }
      db.vy -= db.gravity * dt;
      db.mesh.position.x += db.vx * dt;
      db.mesh.position.y += db.vy * dt;
      db.mesh.position.z += db.vz * dt;
      db.mesh.rotation.x += db.rx * dt;
      db.mesh.rotation.y += db.ry * dt;
      db.mesh.rotation.z += db.rz * dt;

      if (db.mesh.position.y < db.groundY) {
        db.mesh.position.y = db.groundY;
        if (Math.abs(db.vy) > 1.2) {
          db.vy = -db.vy * 0.42;
          db.vx *= 0.68;
          db.vz *= 0.68;
          db.rx *= 0.6;
          db.ry *= 0.6;
          db.rz *= 0.6;
        } else {
          db.vy = 0;
          db.vx *= Math.pow(0.08, dt);
          db.vz *= Math.pow(0.08, dt);
          db.rx *= Math.pow(0.05, dt);
          db.ry *= Math.pow(0.05, dt);
          db.rz *= Math.pow(0.05, dt);
        }
      }

      // Fade scale smoothly only in final 35% of life so chunks sit solidly on the ice after shattering
      const remaining = 1 - db.life / db.maxLife;
      const sc = remaining < 0.35 ? Math.max(0.01, remaining / 0.35) : 1;
      db.mesh.scale.setScalar(db.startScale * sc);
    }
  }

  private updateSnow(dt: number): void {
    const phase = this.mode === 'TITLE_MENU' ? 'DUSK' : this.getPhase();
    const wind = (phase === 'NIGHT' ? 2.4 : phase === 'DUSK' ? 1.4 : 0.8) * this.currentLevel.theme.windMultiplier;
    const count = this.snowPositions.length / 3;
    for (let i = 0; i < count; i++) {
      const speed = this.snowVel[i * 2];
      const sway = this.snowVel[i * 2 + 1];
      let x = this.snowPositions[i * 3];
      let y = this.snowPositions[i * 3 + 1];
      let z = this.snowPositions[i * 3 + 2];
      y -= speed * (0.8 + wind * 0.4) * dt;
      x += Math.sin(this.elapsed * 0.8 + sway) * 0.65 * dt - wind * 0.4 * dt;
      if (y < 0) {
        y = 18 + Math.random() * 2;
        x = this.px + (Math.random() - 0.5) * 56;
        z = this.pz + (Math.random() - 0.5) * 56;
      }
      this.snowPositions[i * 3] = x;
      this.snowPositions[i * 3 + 1] = y;
      this.snowPositions[i * 3 + 2] = z;
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;
  }

  private triggerLevelComplete(): void {
    const lv = this.currentLevel;
    let stars = 1;
    if (this.stats.fishCaught >= lv.starFishGoal) stars += 1;
    if (this.stats.snowmenMelted >= lv.starMeltGoal) stars += 1;
    this.levelStarsEarned = stars;
    this.mode = 'LEVEL_COMPLETE';
    this.outcomeTime = 0;
    this.celebrationBurstTimer = 0.1;
    this.pSitting = false;
    this.activeTask = null;
    this.spawnBurst(this.px, 1.8, this.pz, 0xffd15c, 20, 5.2);
    this.spawnBurst(this.px, 2.2, this.pz, 0x62f2ba, 14, 4.6);
    this.saveBest();
    sound.playDawn();
    this.onLevelComplete?.(lv.id, stars);
    this.emitHud(true);
  }

  private triggerGameOver(reason: string, reasonKey: 'froze' | 'tent' | 'snowmen' | 'wolves'): void {
    this.mode = 'GAME_OVER';
    this.outcomeTime = 0;
    this.pSitting = false;
    this.activeTask = null;
    this.gameOverReason = reason;
    this.gameOverReasonKey = reasonKey;
    this.spawnBurst(this.px, 1.1, this.pz, 0x8cd9f5, 18, 3.6);
    this.saveBest();
    sound.playGameOver();
    this.emitHud(true);
  }

  // ==================== EVENTS ====================

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.mode !== 'PLAYING') return;
    // Ignore drag gestures meant for rotating the 360° camera
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 10) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(_groundPlane, hit)) return;

    sound.unlock();
    if (this.selectedTool !== 'act' && this.selectedTool !== 'eat') {
      const gx = Math.round(hit.x / GRID_STEP);
      const gz = Math.round(hit.z / GRID_STEP);
      this.tryPlace(this.selectedTool, gx, gz, gx * GRID_STEP, gz * GRID_STEP);
    } else if (this.fishingActive && this.fishingPhase === 'bite') {
      this.reelInFish();
    } else {
      const wf = this.wolves.find((w) => !w.fleeing && dist2(hit.x, hit.z, w.x, w.z) < 1.55);
      const sm = this.snowmen.find((s) => s.melting <= 0 && dist2(hit.x, hit.z, s.x, s.z) < 1.55);
      if (wf && dist2(this.px, this.pz, wf.x, wf.z) <= MELEE_RANGE + 0.35) {
        this.hitWolf(wf);
      } else if (sm && dist2(this.px, this.pz, sm.x, sm.z) <= MELEE_RANGE + 0.25) {
        this.hitSnowman(sm);
      } else {
        const node = this.nodes.find((n) => n.amount > 0 && dist2(hit.x, hit.z, n.x, n.z) < 1.8);
        if (node && dist2(this.px, this.pz, node.x, node.z) < 3.4) {
          this.gatherNode(node);
        }
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (this.mode === 'TITLE_MENU' && !this.titleStartBlocked && (e.code === 'Enter' || e.code === 'Space')) {
      this.startGame();
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (this.mode !== 'PLAYING') return;
    if (e.code === 'Digit1') this.selectTool('act');
    else if (e.code === 'Digit2') this.selectTool('snow_wall');
    else if (e.code === 'Digit3') this.selectTool('ice_block');
    else if (e.code === 'Digit4') this.selectTool('campfire');
    else if (e.code === 'Digit5') this.selectTool('ice_hole');
    else if (e.code === 'Digit6' || e.code === 'KeyQ') this.eatFish();
    else if (e.code === 'KeyC') this.toggleSit();
    else if (e.code === 'KeyF') this.toggleTorch();
    else if (e.code === 'KeyX') this.triggerRemoveNearest();
    else if (e.code === 'KeyR' && (this.selectedTool === 'snow_wall' || this.selectedTool === 'ice_block')) this.rotateBuild();
    else if (e.code === 'Space' || e.code === 'KeyE') this.triggerPrimaryAction();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    for (const s of this.structures) {
      this.clearStructureTaskVisuals(s);
      this.scene.remove(s.group);
      disposeObject3D(s.group);
    }
    for (const n of this.nodes) {
      this.scene.remove(n.group);
      disposeObject3D(n.group);
    }
    for (const sm of this.snowmen) {
      this.scene.remove(sm.rig.root);
      disposeObject3D(sm.rig.root);
    }
    for (const wf of this.wolves) {
      this.scene.remove(wf.rig.root);
      disposeObject3D(wf.rig.root);
    }
    for (const fd of this.fishDrops) {
      this.scene.remove(fd.mesh);
      disposeObject3D(fd.mesh);
    }
    for (const pt of this.particles) {
      this.scene.remove(pt.mesh);
      (pt.mesh.material as THREE.Material).dispose();
    }
    for (const db of this.debris) {
      this.scene.remove(db.mesh);
      db.mesh.geometry.dispose();
      (db.mesh.material as THREE.Material).dispose();
    }
    for (const fm of this.family) {
      this.scene.remove(fm.rig.root);
      disposeObject3D(fm.rig.root);
    }
    if (this.dog) {
      this.scene.remove(this.dog.rig.root);
      disposeObject3D(this.dog.rig.root);
      this.dog = null;
    }
    this.structures = [];
    this.nodes = [];
    this.snowmen = [];
    this.wolves = [];
    this.fishDrops = [];
    this.particles = [];
    this.debris = [];
    this.family = [];
    disposeObject3D(this.envGroup);
    disposeObject3D(this.camper.root);
    disposeObject3D(this.ghostGroup);
    disposeObject3D(this.bobberGroup);
    this.fishingLine.geometry.dispose();
    (this.fishingLine.material as THREE.Material).dispose();
    this.rippleMesh.geometry.dispose();
    (this.rippleMesh.material as THREE.Material).dispose();
    this.biteMarker.geometry.dispose();
    (this.biteMarker.material as THREE.Material).dispose();
    this.snowPoints.geometry.dispose();
    (this.snowPoints.material as THREE.Material).dispose();
    for (const m of this.auroraMeshes) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.auroraMeshes = [];
    this.iceMat.dispose();
    this.snowMat.dispose();
    this.rockMat.dispose();
    this.controls.dispose();
    this.textures.dispose();
    this.sharedParticleGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
