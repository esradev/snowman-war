import * as THREE from 'three';
import type { CampStyle, LevelLandmark } from '../game/levels';
import type { CharacterGender } from '../game/types';
import type { GameTextures } from './textures';

/**
 * Shared composite 3D procedural models (3–12+ parts each), pivoted at bottom-center (y = 0)
 * so every actor, tent, wall, campfire, and resource rests flush on the frozen lake surface.
 */

export interface CamperRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  stool: THREE.Group;
  lantern: THREE.Group;
  rodGroup: THREE.Group;
  pickaxeGroup: THREE.Group;
  torchGroup: THREE.Group;
  torchFlame: THREE.Group;
  torchLight: THREE.PointLight;
  slashArc: THREE.Mesh;
  moveRing: THREE.Group;
  scarfTail: THREE.Mesh;
  rodTipLocal: THREE.Vector3;
  shadow: THREE.Mesh;
}

export interface SnowmanRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  scarfTail: THREE.Mesh;
  eyeMats: THREE.MeshStandardMaterial[];
  snowMats: THREE.MeshStandardMaterial[];
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
}

export interface CampfireRig {
  root: THREE.Group;
  flames: THREE.Mesh[];
  light: THREE.PointLight;
  emberMat: THREE.MeshStandardMaterial;
  fuelBarBg: THREE.Mesh;
  fuelBarFill: THREE.Mesh;
}

export interface TentRig {
  root: THREE.Group;
  hearthLight: THREE.PointLight;
  doorGlowMat: THREE.MeshStandardMaterial;
  winGlowMat: THREE.MeshStandardMaterial;
}

export interface DogRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group;
  frontLeftLeg: THREE.Group;
  frontRightLeg: THREE.Group;
  backLeftLeg: THREE.Group;
  backRightLeg: THREE.Group;
  furMats: THREE.MeshStandardMaterial[];
  eyeMats: THREE.MeshStandardMaterial[];
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
}

export interface WolfRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Mesh;
  tail: THREE.Group;
  frontLeftLeg: THREE.Group;
  frontRightLeg: THREE.Group;
  backLeftLeg: THREE.Group;
  backRightLeg: THREE.Group;
  furMats: THREE.MeshStandardMaterial[];
  eyeMats: THREE.MeshStandardMaterial[];
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
}

/** Dispose geometries and materials owned by a dynamically swapped 3D rig (leaves shared textures intact). */
export function disposeObject3D(obj: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.InstancedMesh) {
      geos.add(child.geometry);
      const mat = child.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => mats.add(m));
      } else if (mat) {
        mats.add(mat);
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

function addContactShadow(parent: THREE.Object3D, tex: THREE.Texture, radius: number, opacity = 0.48): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  parent.add(mesh);
  return mesh;
}

export function createTentModel(tex: GameTextures): TentRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 2.55, 0.6);

  const canvasMat = new THREE.MeshStandardMaterial({
    map: tex.tentCanvas,
    roughness: 0.88,
    metalness: 0.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.woodGrain,
    color: 0x7b563a,
    roughness: 0.82,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: tex.woodGrain,
    color: 0x4f3422,
    roughness: 0.86,
    metalness: 0.02,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    map: tex.snowColor,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x353b42,
    roughness: 0.42,
    metalness: 0.78,
  });
  const trimClothMat = new THREE.MeshStandardMaterial({
    color: 0xa13b35,
    roughness: 0.88,
    metalness: 0.0,
  });
  const peltMat = new THREE.MeshStandardMaterial({
    color: 0x8f765a,
    roughness: 0.95,
    metalness: 0.0,
  });

  // Raised timber deck base + stone skirt anchors
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.76, 1.88, 0.18, 10), woodMat);
  deck.position.y = 0.09;
  deck.castShadow = true;
  deck.receiveShadow = true;
  root.add(deck);

  // Small perimeter foundation stones
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b5966, roughness: 0.9, metalness: 0.04 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    if (Math.abs(Math.sin(a)) < 0.35 && Math.cos(a) > 0) continue; // keep doorway clear
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stoneMat);
    st.scale.set(1.3, 0.65, 1.0);
    st.position.set(Math.cos(a) * 1.88, 0.08, Math.sin(a) * 1.88);
    root.add(st);
  }

  // Octagonal yurt wall body with Nordic crimson lower trim band
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.66, 1.18, 8), canvasMat);
  walls.position.y = 0.76;
  walls.castShadow = true;
  walls.receiveShadow = true;
  root.add(walls);

  const lowerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.055, 8, 8), trimClothMat);
  lowerTrim.rotation.x = Math.PI / 2;
  lowerTrim.position.y = 0.25;
  root.add(lowerTrim);

  // Decorative tension band & eave beam ring
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.065, 8, 8), darkWoodMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.32;
  root.add(band);

  // Vertical corner timber posts
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.24, 6), darkWoodMat);
    post.position.set(Math.cos(a) * 1.63, 0.74, Math.sin(a) * 1.63);
    post.castShadow = true;
    root.add(post);
  }

  // Conical yurt roof with thick snow frosting cap
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.86, 1.28, 8), canvasMat);
  roof.position.y = 1.9;
  roof.castShadow = true;
  roof.receiveShadow = true;
  root.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(1.26, 0.68, 8), snowMat);
  roofSnow.position.y = 2.22;
  roofSnow.castShadow = true;
  root.add(roofSnow);

  // Snow drifts clinging along eave rim
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const drift = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), snowMat);
    drift.scale.set(1.5, 0.42, 0.85);
    drift.position.set(Math.cos(a) * 1.62, 1.39, Math.sin(a) * 1.62);
    drift.rotation.y = -a + Math.PI / 2;
    root.add(drift);
  }

  // 8 wooden structural roof ribs radiating from peak
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.72, 0.085), darkWoodMat);
    rib.position.set(Math.cos(angle) * 0.88, 1.84, Math.sin(angle) * 0.88);
    rib.rotation.y = -angle;
    rib.rotation.z = 0.78;
    root.add(rib);
  }

  // Cast-iron chimney & rain cap at apex
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.72, 10), ironMat);
  chimney.position.y = 2.68;
  chimney.castShadow = true;
  root.add(chimney);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 6, 10), ironMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 2.4;
  root.add(collar);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.16, 10), ironMat);
  cap.position.y = 3.12;
  root.add(cap);

  // Warm glowing doorway with small wooden overhang porch + welcome rug
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.12, 0.26), darkWoodMat);
  doorFrame.position.set(1.54, 0.66, 0);
  doorFrame.rotation.y = Math.PI / 2;
  doorFrame.castShadow = true;
  root.add(doorFrame);

  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd175,
    emissive: new THREE.Color(0xff9a2e),
    emissiveIntensity: 1.95,
    roughness: 0.35,
  });
  const doorInner = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.92, 0.3), doorGlowMat);
  doorInner.position.set(1.54, 0.6, 0);
  doorInner.rotation.y = Math.PI / 2;
  root.add(doorInner);

  // Porch canopy roof with snow dusting
  const porch = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 1.16), darkWoodMat);
  porch.position.set(1.88, 1.24, 0);
  porch.rotation.z = -0.22;
  porch.castShadow = true;
  root.add(porch);

  const porchSnow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 1.1), snowMat);
  porchSnow.position.set(1.88, 1.31, 0);
  porchSnow.rotation.z = -0.22;
  root.add(porchSnow);

  // Hanging glowing porch lantern next to doorway
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.04), ironMat);
  hook.position.set(2.04, 1.12, 0.48);
  root.add(hook);
  const pLanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.2, 8), doorGlowMat);
  pLanternBody.position.set(2.04, 0.96, 0.48);
  root.add(pLanternBody);
  const pLanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.08, 8), ironMat);
  pLanternCap.position.set(2.04, 1.09, 0.48);
  root.add(pLanternCap);

  // Fur welcome mat outside doorway
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.92), peltMat);
  matMesh.position.set(2.12, 0.03, 0);
  matMesh.receiveShadow = true;
  root.add(matMesh);

  // Glowing cross-mullioned windows on both sides (360° camp appeal!)
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: new THREE.Color(0xffa63d),
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  for (const sz of [1, -1]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.18), darkWoodMat);
    winFrame.position.set(0, 0.84, sz * 1.58);
    root.add(winFrame);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.22), winGlowMat);
    winPane.position.set(0, 0.84, sz * 1.58);
    root.add(winPane);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.25), darkWoodMat);
    mullionV.position.set(0, 0.84, sz * 1.58);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.25), darkWoodMat);
    mullionH.position.set(0, 0.84, sz * 1.58);
    root.add(mullionV, mullionH);
  }

  // Stacked firewood rack tucked on the back-right flank of the tent
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-0.2, 0, -2.02);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3 - row; col++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.72, 7), woodMat);
      log.rotation.z = Math.PI / 2;
      log.position.set((col - (row === 0 ? 1 : 0.5)) * 0.22, 0.11 + row * 0.18, 0);
      log.castShadow = true;
      rackGroup.add(log);
    }
  }
  const rackSnow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.28), snowMat);
  rackSnow.position.set(0, 0.42, 0);
  rackGroup.add(rackSnow);
  root.add(rackGroup);

  // Warm amber hearth light casting cozy glow onto the dark ice
  const hearthLight = new THREE.PointLight(0xff9d3b, 15, 11.5, 1.55);
  hearthLight.position.set(2.2, 1.0, 0);
  root.add(hearthLight);

  return { root, hearthLight, doorGlowMat, winGlowMat };
}

/** Level 2: Steep Nordic A-Frame Timber Cabin (doorway faces +X). */
export function createCabinModel(tex: GameTextures): TentRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 2.7, 0.62);

  const logMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, color: 0x734b30, roughness: 0.86 });
  const darkLogMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, color: 0x472d1d, roughness: 0.9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4c5866, roughness: 0.9, metalness: 0.05 });
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b3130, roughness: 0.84 });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd175,
    emissive: new THREE.Color(0xff9a2e),
    emissiveIntensity: 2.0,
    roughness: 0.35,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe29e,
    emissive: new THREE.Color(0xffaa42),
    emissiveIntensity: 1.6,
    roughness: 0.3,
  });

  // Elevated stone & timber foundation deck
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.9), stoneMat);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  // Horizontal log walls
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.38, 2.45), logMat);
  cabinBody.position.set(-0.18, 0.92, 0);
  cabinBody.castShadow = true;
  cabinBody.receiveShadow = true;
  root.add(cabinBody);

  // Vertical corner notched log ends
  for (const sx of [-1.52, 1.16]) {
    for (const sz of [-1.2, 1.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.48, 7), darkLogMat);
      post.position.set(sx, 0.95, sz);
      post.castShadow = true;
      root.add(post);
    }
  }

  // Steep pitched A-frame roof planes with heavy snow cap
  for (const sz of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.05), roofMat);
    slope.position.set(-0.16, 2.15, sz * 0.82);
    slope.rotation.x = sz * 0.72;
    slope.castShadow = true;
    root.add(slope);

    const snowSlope = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.15, 1.92), snowMat);
    snowSlope.position.set(-0.16, 2.27, sz * 0.84);
    snowSlope.rotation.x = sz * 0.72;
    root.add(snowSlope);
  }
  // Ridge beam
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), darkLogMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(-0.16, 2.95, 0);
  root.add(ridge);

  // Triangular gable fill panels
  const gableF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 1.3), logMat);
  gableF.position.set(1.14, 1.95, 0);
  gableF.rotation.x = Math.PI / 4;
  root.add(gableF);
  const gableB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 1.3), logMat);
  gableB.position.set(-1.5, 1.95, 0);
  gableB.rotation.x = Math.PI / 4;
  root.add(gableB);

  // Side stone fireplace chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 3.25, 0.58), stoneMat);
  chim.position.set(-0.55, 1.72, -1.42);
  chim.castShadow = true;
  root.add(chim);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.76), stoneMat);
  chimCap.position.set(-0.55, 3.4, -1.42);
  root.add(chimCap);

  // Glowing front doorway + small porch steps + lantern
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.18, 0.94), darkLogMat);
  doorFrame.position.set(1.22, 0.82, 0);
  root.add(doorFrame);
  const doorInner = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.98, 0.68), doorGlowMat);
  doorInner.position.set(1.23, 0.74, 0);
  root.add(doorInner);

  // Glowing loft gable window & side windows
  const loftWin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.44), winGlowMat);
  loftWin.position.set(1.22, 2.02, 0);
  root.add(loftWin);
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.2), winGlowMat);
  sideWin.position.set(-0.18, 0.98, 1.26);
  root.add(sideWin);

  // Porch overhang & steps
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 1.1), darkLogMat);
  step.position.set(1.75, 0.12, 0);
  root.add(step);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 1.4), darkLogMat);
  porchRoof.position.set(1.56, 1.46, 0);
  porchRoof.rotation.z = -0.24;
  root.add(porchRoof);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.2, 8), doorGlowMat);
  lantern.position.set(1.74, 1.2, 0.56);
  root.add(lantern);

  // Keep doorway facing +X for family sheltering
  const hearthLight = new THREE.PointLight(0xff9e3d, 15, 11.5, 1.55);
  hearthLight.position.set(2.1, 1.0, 0);
  root.add(hearthLight);

  return { root, hearthLight, doorGlowMat, winGlowMat };
}

/** Level 3: Stacked Crystalline Arctic Igloo Dome (doorway faces +X). */
export function createIglooModel(tex: GameTextures): TentRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 2.65, 0.52);

  const iceBlockMat = new THREE.MeshPhysicalMaterial({
    map: tex.iceColor,
    color: 0xdff6ff,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, color: 0xe6f6fc, roughness: 0.9 });
  const trimIceMat = new THREE.MeshStandardMaterial({
    color: 0x8ce2ff,
    emissive: new THREE.Color(0x1f6b8c),
    emissiveIntensity: 0.28,
    roughness: 0.22,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd175,
    emissive: new THREE.Color(0xff9a2e),
    emissiveIntensity: 2.0,
    roughness: 0.35,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xbef2ff,
    emissive: new THREE.Color(0xffb454),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // Main hemisphere ice dome with raised block ribs
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.88, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    snowMat
  );
  dome.scale.set(1, 0.96, 1);
  dome.castShadow = true;
  dome.receiveShadow = true;
  root.add(dome);

  // Horizontal crystalline ice rings carved into the dome
  for (let i = 0; i < 4; i++) {
    const t = 0.14 + i * 0.2;
    const r = Math.cos(t * Math.PI * 0.45) * 1.9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.048, 6, 18), i % 2 === 0 ? iceBlockMat : trimIceMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = Math.sin(t * Math.PI * 0.45) * 1.76;
    root.add(ring);
  }

  // Translucent ice crown vent at apex
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.22, 8), trimIceMat);
  vent.position.y = 1.78;
  root.add(vent);

  // Arched tunnel entrance protruding along +X
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 1.35, 10, 1, false, 0, Math.PI), iceBlockMat);
  tunnel.rotation.z = -Math.PI / 2;
  tunnel.rotation.y = Math.PI / 2;
  tunnel.position.set(1.75, 0.05, 0);
  tunnel.castShadow = true;
  root.add(tunnel);

  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.14, 8, 14, Math.PI), snowMat);
  archFrame.rotation.y = Math.PI / 2;
  archFrame.position.set(2.38, 0.08, 0);
  root.add(archFrame);

  // Glowing warm hearth inside the ice tunnel
  const doorInner = new THREE.Mesh(new THREE.CircleGeometry(0.62, 12, 0, Math.PI), doorGlowMat);
  doorInner.rotation.y = Math.PI / 2;
  doorInner.position.set(2.34, 0.08, 0);
  root.add(doorInner);

  // Small frosted side ice porthole windows
  for (const sz of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), winGlowMat);
    win.scale.set(1.1, 0.85, 0.4);
    win.position.set(0.25, 0.82, sz * 1.66);
    root.add(win);
  }

  const hearthLight = new THREE.PointLight(0xffaa4d, 15, 11.5, 1.55);
  hearthLight.position.set(2.65, 0.85, 0);
  root.add(hearthLight);

  return { root, hearthLight, doorGlowMat, winGlowMat };
}

/** Level 4: Icelandic Viking Turf & Timber Longhouse (doorway faces +X). */
export function createLonghouseModel(tex: GameTextures): TentRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 3.05, 0.65);

  const oakMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, color: 0x3b2a22, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x362c32, roughness: 0.92 });
  const turfMat = new THREE.MeshStandardMaterial({ color: 0x454f3d, roughness: 0.95 });
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, color: 0xd8cbd6, roughness: 0.92 });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffc76e,
    emissive: new THREE.Color(0xff7726),
    emissiveIntensity: 2.05,
    roughness: 0.32,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffcf88,
    emissive: new THREE.Color(0xff8433),
    emissiveIntensity: 1.65,
    roughness: 0.3,
  });

  // Wide stone foundation walls elongated along Z-axis so the grand entrance faces +X
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 4.4), stoneMat);
  base.position.y = 0.48;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  // Curved turf/snow arched Viking roof
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 4.75, 10, 1, false, 0, Math.PI), turfMat);
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 0.92;
  roof.scale.set(1, 0.96, 1.04);
  roof.castShadow = true;
  root.add(roof);

  // Snow patches on top ridge
  const ridgeSnow = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 4.4), snowMat);
  ridgeSnow.position.y = 2.38;
  root.add(ridgeSnow);

  // Crossed carved timber gable horns at both ends of the hall
  for (const sz of [-1, 1]) {
    const gable = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.2), oakMat);
    gable.position.set(0, 1.25, sz * 2.26);
    root.add(gable);
    for (const tilt of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.12), oakMat);
      horn.position.set(tilt * 0.28, 2.48, sz * 2.36);
      horn.rotation.z = tilt * -0.52;
      root.add(horn);
    }
  }

  // Grand recessed oak doorway on +X center
  const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.24, 1.24), oakMat);
  dFrame.position.set(1.28, 0.64, 0);
  root.add(dFrame);
  const dGlow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.88), doorGlowMat);
  dGlow.position.set(1.29, 0.56, 0);
  root.add(dGlow);

  // Twin side braziers/lanterns flanking the doorway
  for (const sz of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.52), winGlowMat);
    win.position.set(1.28, 0.72, sz * 1.38);
    root.add(win);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 6), oakMat);
    pole.position.set(1.75, 0.52, sz * 0.92);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), doorGlowMat);
    flame.position.set(1.75, 1.12, sz * 0.92);
    root.add(pole, flame);
  }

  // Twin stone chimney stacks rising through turf roof
  for (const sz of [-0.95, 0.95]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.85, 7), stoneMat);
    ch.position.set(0, 2.55, sz);
    root.add(ch);
  }

  const hearthLight = new THREE.PointLight(0xff8e36, 16, 12, 1.5);
  hearthLight.position.set(2.2, 1.0, 0);
  root.add(hearthLight);

  return { root, hearthLight, doorGlowMat, winGlowMat };
}

/** Level 5: Alpine Stone Watchtower Refuge for the Frost King Summit (doorway faces +X). */
export function createWatchtowerModel(tex: GameTextures): TentRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 2.65, 0.65);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4652, roughness: 0.9, metalness: 0.06 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.88, metalness: 0.1 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, color: 0x5c3e28, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x243b52, roughness: 0.68, metalness: 0.18 });
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, roughness: 0.92 });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdd88,
    emissive: new THREE.Color(0xffaa38),
    emissiveIntensity: 2.1,
    roughness: 0.3,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffecaa,
    emissive: new THREE.Color(0xffbb44),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  // Heavy circular stone plinth base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.98, 0.42, 12), darkStoneMat);
  plinth.position.y = 0.21;
  plinth.castShadow = true;
  root.add(plinth);

  // Tapered main stone tower shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.56, 2.55, 10), stoneMat);
  shaft.position.y = 1.66;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  // Stone belt courses
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.08, 6, 12), darkStoneMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 2.5;
  root.add(band);

  // Wooden lookout gallery balcony ring
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.38, 0.24, 10), woodMat);
  gallery.position.y = 2.98;
  gallery.castShadow = true;
  root.add(gallery);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.055, 6, 10), woodMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 3.28;
  root.add(rail);

  // Glowing 360° beacon lantern room at summit
  const beaconGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.85, 8), winGlowMat);
  beaconGlass.position.y = 3.5;
  root.add(beaconGlass);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), darkStoneMat);
    mullion.position.set(Math.cos(a) * 0.88, 3.52, Math.sin(a) * 0.88);
    root.add(mullion);
  }

  // Conical snow-frosted spire roof
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.42, 1.48, 10), roofMat);
  spire.position.y = 4.6;
  spire.castShadow = true;
  root.add(spire);
  const spireSnow = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.72, 10), snowMat);
  spireSnow.position.y = 5.05;
  root.add(spireSnow);

  // Warm arched stone doorway facing +X
  const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.24, 1.02), darkStoneMat);
  dFrame.position.set(1.48, 0.76, 0);
  root.add(dFrame);
  const dGlow = new THREE.Mesh(new THREE.BoxGeometry(0.49, 1.02, 0.72), doorGlowMat);
  dGlow.position.set(1.5, 0.66, 0);
  root.add(dGlow);

  // Glowing narrow arrow-slit windows
  for (const sz of [-1, 1]) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.2), winGlowMat);
    slit.position.set(0.25, 1.9, sz * 1.32);
    root.add(slit);
  }

  const hearthLight = new THREE.PointLight(0xffb84d, 18, 13.5, 1.45);
  hearthLight.position.set(2.1, 1.2, 0);
  root.add(hearthLight);

  return { root, hearthLight, doorGlowMat, winGlowMat };
}

export function createCampHomeModel(tex: GameTextures, style: CampStyle): TentRig {
  if (style === 'cabin') return createCabinModel(tex);
  if (style === 'igloo') return createIglooModel(tex);
  if (style === 'longhouse') return createLonghouseModel(tex);
  if (style === 'watchtower') return createWatchtowerModel(tex);
  return createTentModel(tex);
}

/** Scenic 3D tactical landmarks unique to each level biome. */
export function createLandmarkModel(
  tex: GameTextures,
  kind: LevelLandmark['kind'],
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, roughness: 0.92 });

  if (kind === 'ice_spire') {
    addContactShadow(g, tex.contactShadow, 1.25 * scale, 0.44);
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0x76e0ff,
      emissive: new THREE.Color(0x165e7d),
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.92,
    });
    const main = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.6, 5), iceMat);
    main.position.y = 1.75;
    main.rotation.z = 0.08;
    main.castShadow = true;
    const sub1 = new THREE.Mesh(new THREE.ConeGeometry(0.52, 2.2, 5), iceMat);
    sub1.position.set(0.58, 1.05, 0.25);
    sub1.rotation.z = -0.26;
    const sub2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.7, 5), iceMat);
    sub2.position.set(-0.48, 0.8, -0.35);
    sub2.rotation.z = 0.3;
    g.add(main, sub1, sub2);
  } else if (kind === 'lava_vent') {
    addContactShadow(g, tex.contactShadow, 1.4 * scale, 0.6);
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x22181f, roughness: 0.86, metalness: 0.15 });
    const lavaMat = new THREE.MeshStandardMaterial({
      color: 0xff7722,
      emissive: new THREE.Color(0xff4200),
      emissiveIntensity: 2.2,
      roughness: 0.4,
    });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 1.28, 1.25, 7), obsidianMat);
    cone.position.y = 0.62;
    cone.castShadow = true;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 7), lavaMat);
    pool.position.y = 1.22;
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 1.1), lavaMat);
    crack.position.set(0.32, 0.45, 0.2);
    crack.rotation.y = 0.6;
    const glow = new THREE.PointLight(0xff5e1a, 6.5, 6.5, 1.7);
    glow.position.y = 1.6;
    g.add(cone, pool, crack, glow);
  } else if (kind === 'pillar') {
    addContactShadow(g, tex.contactShadow, 1.3 * scale, 0.56);
    const basaltMat = new THREE.MeshStandardMaterial({ color: 0x2b2740, roughness: 0.9, metalness: 0.08 });
    const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 2.8, 6), basaltMat);
    col1.position.y = 1.4;
    col1.castShadow = true;
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.65, 6), basaltMat);
    col2.position.set(0.68, 0.82, 0.35);
    col2.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.16, 6), snowMat);
    cap.position.y = 2.84;
    g.add(col1, col2, cap);
  } else if (kind === 'ruin_pillar') {
    addContactShadow(g, tex.contactShadow, 1.3 * scale, 0.56);
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x3a4854, roughness: 0.88, metalness: 0.06 });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0xffd56a,
      emissive: new THREE.Color(0xffb838),
      emissiveIntensity: 1.4,
      roughness: 0.35,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 1.25), ruinMat);
    base.position.y = 0.21;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.75, 0.84), ruinMat);
    shaft.position.y = 1.72;
    shaft.castShadow = true;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.88), runeMat);
    rune.position.y = 1.85;
    const topSnow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), snowMat);
    topSnow.position.y = 3.16;
    g.add(base, shaft, rune, topSnow);
  } else {
    // Classic Nordic stone cairn waypoint
    addContactShadow(g, tex.contactShadow, 0.85 * scale, 0.45);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x455666, roughness: 0.9 });
    const s1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 0), stoneMat);
    s1.scale.set(1.2, 0.65, 1.0);
    s1.position.y = 0.28;
    const s2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), stoneMat);
    s2.position.y = 0.72;
    const s3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), stoneMat);
    s3.position.y = 1.12;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 6), snowMat);
    cap.scale.set(1.2, 0.5, 1.2);
    cap.position.y = 1.32;
    g.add(s1, s2, s3, cap);
  }

  g.scale.setScalar(scale);
  return g;
}

export function createCamperModel(tex: GameTextures, gender: CharacterGender = 'man'): CamperRig {
  const isWoman = gender === 'woman';
  const root = new THREE.Group();
  const shadow = addContactShadow(root, tex.contactShadow, 0.74, 0.5);

  const body = new THREE.Group();
  root.add(body);

  // Distinct, readable Nordic color palettes for Man vs Woman
  const parkaMat = new THREE.MeshStandardMaterial({
    color: isWoman ? 0x2a7688 : 0x9f6b3e,
    roughness: 0.82,
    metalness: 0.0,
  });
  const parkaTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf4ede2,
    roughness: 0.94,
    metalness: 0.0,
  });
  const beanieMat = new THREE.MeshStandardMaterial({
    color: isWoman ? 0xa3394f : 0xd96b27,
    roughness: 0.88,
    metalness: 0.0,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: isWoman ? 0xe8a83e : 0xa32f2f,
    roughness: 0.9,
    metalness: 0.0,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isWoman ? 0x2f3442 : 0x343d47,
    roughness: 0.8,
    metalness: 0.04,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: isWoman ? 0x5d3d2f : 0x453022,
    roughness: 0.72,
    metalness: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: isWoman ? 0xf2c9a6 : 0xe9be94,
    roughness: 0.65,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isWoman ? 0x4e2f1e : 0x3d281a,
    roughness: 0.88,
    metalness: 0.0,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xe68b8b,
    roughness: 0.85,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    roughness: 0.2,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x9aa9b8,
    roughness: 0.3,
    metalness: 0.8,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, roughness: 0.78 });

  // Legs + fur-cuffed boots (pivoted at hip)
  const legRadius = isWoman ? 0.1 : 0.115;
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(legRadius, 0.28, 6, 8), pantsMat);
  leftLeg.position.set(isWoman ? -0.125 : -0.145, 0.3, 0);
  leftLeg.castShadow = true;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.3), bootMat);
  lBoot.position.set(0, -0.2, 0.05);
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 10), parkaTrimMat);
  lCuff.rotation.x = Math.PI / 2;
  lCuff.position.set(0, -0.11, 0);
  leftLeg.add(lBoot, lCuff);
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(legRadius, 0.28, 6, 8), pantsMat);
  rightLeg.position.set(isWoman ? 0.125 : 0.145, 0.3, 0);
  rightLeg.castShadow = true;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.3), bootMat);
  rBoot.position.set(0, -0.2, 0.05);
  const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 10), parkaTrimMat);
  rCuff.rotation.x = Math.PI / 2;
  rCuff.position.set(0, -0.11, 0);
  rightLeg.add(rBoot, rCuff);
  body.add(rightLeg);

  // Parka torso silhouette (flared Nordic coat for Woman, broader shoulders for Man)
  const torso = new THREE.Mesh(
    isWoman
      ? new THREE.CylinderGeometry(0.23, 0.37, 0.66, 12)
      : new THREE.CylinderGeometry(0.3, 0.34, 0.62, 12),
    parkaMat
  );
  torso.position.y = isWoman ? 0.72 : 0.74;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Leather belt for silhouette definition
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(isWoman ? 0.28 : 0.315, 0.035, 6, 14),
    bootMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = isWoman ? 0.7 : 0.62;
  body.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.05), new THREE.MeshStandardMaterial({ color: 0xe3b859, roughness: 0.35, metalness: 0.8 }));
  buckle.position.set(0, isWoman ? 0.7 : 0.62, isWoman ? 0.295 : 0.33);
  body.add(buckle);

  // White fur hem & vertical zipper placket
  const furHem = new THREE.Mesh(
    new THREE.TorusGeometry(isWoman ? 0.355 : 0.325, 0.068, 8, 16),
    parkaTrimMat
  );
  furHem.rotation.x = Math.PI / 2;
  furHem.position.y = isWoman ? 0.42 : 0.45;
  body.add(furHem);

  const furZip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.56, 0.085), parkaTrimMat);
  furZip.position.set(0, 0.74, isWoman ? 0.255 : 0.285);
  body.add(furZip);

  // Expedition backpack on back
  const pack = new THREE.Mesh(
    new THREE.BoxGeometry(isWoman ? 0.34 : 0.4, 0.4, 0.2),
    new THREE.MeshStandardMaterial({ color: isWoman ? 0x6b4735 : 0x5c4632, roughness: 0.86 })
  );
  pack.position.set(0, 0.77, -0.26);
  pack.castShadow = true;
  body.add(pack);
  const bedroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: isWoman ? 0xc2704a : 0x3b6355, roughness: 0.9 })
  );
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.99, -0.26);
  body.add(bedroll);

  // Knit scarf + swaying tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.078, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.07;
  body.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.06), scarfMat);
  scarfTail.position.set(0.16, 0.95, -0.24);
  scarfTail.rotation.x = 0.28;
  body.add(scarfTail);

  // Arms
  const armX = isWoman ? 0.3 : 0.36;
  const sleeveR = isWoman ? 0.088 : 0.1;
  const leftArm = new THREE.Group();
  leftArm.position.set(-armX, 0.96, 0);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(sleeveR, 0.34, 6, 8), parkaMat);
  lSleeve.position.y = -0.18;
  lSleeve.castShadow = true;
  const lFurCuff = new THREE.Mesh(new THREE.TorusGeometry(sleeveR + 0.01, 0.028, 6, 10), parkaTrimMat);
  lFurCuff.rotation.x = Math.PI / 2;
  lFurCuff.position.y = -0.31;
  const lMitt = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), scarfMat);
  lMitt.position.y = -0.38;
  leftArm.add(lSleeve, lFurCuff, lMitt);

  // Handheld burning fire torch (player can take fire from campfire & attack snowmen with it!)
  const torchGroup = new THREE.Group();
  torchGroup.position.set(0, -0.36, 0.08);
  const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.72, 6), woodMat);
  tShaft.rotation.x = Math.PI * 0.28;
  tShaft.position.set(0, 0.16, 0.2);
  tShaft.castShadow = true;
  const tWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.048, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.92 })
  );
  tWrap.rotation.x = Math.PI * 0.28;
  tWrap.position.set(0, 0.34, 0.42);
  const torchFlame = new THREE.Group();
  torchFlame.position.set(0, 0.44, 0.48);
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.38, 7),
    new THREE.MeshStandardMaterial({
      color: 0xff6e1a,
      emissive: new THREE.Color(0xff4d00),
      emissiveIntensity: 2.8,
      roughness: 0.3,
      transparent: true,
      opacity: 0.92,
    })
  );
  outerFlame.position.y = 0.12;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.24, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfff09e,
      emissive: new THREE.Color(0xffd04a),
      emissiveIntensity: 3.0,
      roughness: 0.2,
    })
  );
  innerFlame.position.y = 0.08;
  torchFlame.add(outerFlame, innerFlame);
  const torchLight = new THREE.PointLight(0xff9b38, 22, 13.5, 1.45);
  torchLight.position.set(0, 0.65, 0.52);
  torchGroup.add(tShaft, tWrap, torchFlame, torchLight);
  torchGroup.visible = false;
  leftArm.add(torchGroup);

  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(armX, 0.96, 0);
  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(sleeveR, 0.34, 6, 8), parkaMat);
  rSleeve.position.y = -0.18;
  rSleeve.castShadow = true;
  const rFurCuff = new THREE.Mesh(new THREE.TorusGeometry(sleeveR + 0.01, 0.028, 6, 10), parkaTrimMat);
  rFurCuff.rotation.x = Math.PI / 2;
  rFurCuff.position.y = -0.31;
  const rMitt = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), scarfMat);
  rMitt.position.y = -0.38;
  rightArm.add(rSleeve, rFurCuff, rMitt);
  body.add(rightArm);

  // Fishing rod attached to right hand
  const rodGroup = new THREE.Group();
  rodGroup.position.set(0, -0.38, 0.06);
  const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.032, 1.9, 6), woodMat);
  rodShaft.rotation.x = Math.PI * 0.34;
  rodShaft.position.set(0, 0.42, 0.78);
  rodGroup.add(rodShaft);
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), metalMat);
  reel.rotation.z = Math.PI / 2;
  reel.position.set(0, 0.08, 0.14);
  rodGroup.add(reel);
  rightArm.add(rodGroup);

  const rodTipLocal = new THREE.Vector3(0, 0.88, 1.56);

  // Sturdy ice pickaxe / hatchet held when attacking or gathering
  const pickaxeGroup = new THREE.Group();
  pickaxeGroup.position.set(0, -0.36, 0.08);
  const pickHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.92, 6), woodMat);
  pickHandle.rotation.x = Math.PI * 0.42;
  pickHandle.position.set(0, 0.12, 0.34);
  pickHandle.castShadow = true;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb8d4e6, roughness: 0.25, metalness: 0.85 });
  const pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.1), steelMat);
  pickHead.position.set(0, 0.24, 0.72);
  pickHead.rotation.x = -0.3;
  const pickTipF = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), steelMat);
  pickTipF.rotation.z = Math.PI / 2;
  pickTipF.position.set(-0.28, 0.23, 0.72);
  const pickTipB = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), steelMat);
  pickTipB.rotation.z = -Math.PI / 2;
  pickTipB.position.set(0.28, 0.23, 0.72);
  pickaxeGroup.add(pickHandle, pickHead, pickTipF, pickTipB);
  pickaxeGroup.visible = false;
  rightArm.add(pickaxeGroup);

  // Glowing frost-white crescent slash arc sweeping in front on attack
  const slashGeo = new THREE.RingGeometry(0.95, 1.48, 20, 1, -Math.PI * 0.42, Math.PI * 0.84);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xc2f2ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.rotation.z = -Math.PI / 2;
  slashArc.position.set(0, 0.95, 0.25);
  slashArc.visible = false;
  root.add(slashArc);

  // Subtle directional ground movement ring beneath the camper
  const moveRing = new THREE.Group();
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.68, 28),
    new THREE.MeshBasicMaterial({ color: 0xf5b158, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.03;
  const pointerCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.28, 3),
    new THREE.MeshBasicMaterial({ color: 0xffd082, transparent: true, opacity: 0.78, depthWrite: false })
  );
  pointerCone.rotation.x = Math.PI / 2;
  pointerCone.position.set(0, 0.04, 0.82);
  moveRing.add(ringMesh, pointerCone);
  root.add(moveRing);

  // Head + knit beanie + gender-distinct facial & hair details
  const head = new THREE.Group();
  head.position.y = 1.32;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  lEye.position.set(-0.08, 0.02, 0.21);
  const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  rEye.position.set(0.08, 0.02, 0.21);
  head.add(lEye, rEye);

  // Soft warm cheeks in the frost
  const lCheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), cheekMat);
  lCheek.scale.set(1.2, 0.65, 0.4);
  lCheek.position.set(-0.135, -0.04, 0.195);
  const rCheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), cheekMat);
  rCheek.scale.set(1.2, 0.65, 0.4);
  rCheek.position.set(0.135, -0.04, 0.195);
  head.add(lCheek, rCheek);

  if (isWoman) {
    // Swept bangs + long side braid peeking beneath her burgundy knit beanie
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.08), hairMat);
    bangs.position.set(-0.04, 0.09, 0.19);
    bangs.rotation.z = -0.18;
    head.add(bangs);

    const sideHairL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 6), hairMat);
    sideHairL.position.set(-0.19, -0.08, 0.05);
    const sideHairR = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 6), hairMat);
    sideHairR.position.set(0.19, -0.08, 0.05);
    head.add(sideHairL, sideHairR);

    // Classic Nordic braid resting over the left shoulder
    const braid1 = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), hairMat);
    braid1.position.set(-0.16, -0.22, -0.08);
    const braid2 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), hairMat);
    braid2.position.set(-0.18, -0.32, -0.02);
    const braid3 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), hairMat);
    braid3.position.set(-0.19, -0.4, 0.05);
    const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 6, 8), scarfMat);
    hairTie.position.set(-0.185, -0.36, 0.015);
    head.add(braid1, braid2, braid3, hairTie);
  } else {
    // Rugged short expedition beard & eyebrows for the man
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.215, 12, 10, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      hairMat
    );
    beard.scale.set(0.98, 0.92, 0.96);
    beard.position.set(0, -0.03, 0.05);
    head.add(beard);

    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.025), hairMat);
    browL.position.set(-0.08, 0.075, 0.215);
    const browR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.025), hairMat);
    browR.position.set(0.08, 0.075, 0.215);
    head.add(browL, browR);
  }

  // Knit beanie + fluffy fur brim + pom-pom
  const beanieDome = new THREE.Mesh(new THREE.SphereGeometry(0.258, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), beanieMat);
  beanieDome.position.y = 0.045;
  beanieDome.castShadow = true;
  head.add(beanieDome);

  const beanieBrim = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.06, 8, 16), parkaTrimMat);
  beanieBrim.rotation.x = Math.PI / 2;
  beanieBrim.position.y = 0.085;
  head.add(beanieBrim);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), isWoman ? beanieMat : parkaTrimMat);
  pom.position.y = 0.32;
  head.add(pom);
  body.add(head);

  // Folding camping stool (visible when sitting)
  const stool = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.44), new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.85 }));
  seat.position.y = 0.42;
  stool.add(seat);
  const legGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6);
  const l1 = new THREE.Mesh(legGeo, metalMat);
  l1.position.set(-0.2, 0.21, 0);
  l1.rotation.x = 0.42;
  const l2 = new THREE.Mesh(legGeo, metalMat);
  l2.position.set(-0.2, 0.21, 0);
  l2.rotation.x = -0.42;
  const r1 = new THREE.Mesh(legGeo, metalMat);
  r1.position.set(0.2, 0.21, 0);
  r1.rotation.x = 0.42;
  const r2 = new THREE.Mesh(legGeo, metalMat);
  r2.position.set(0.2, 0.21, 0);
  r2.rotation.x = -0.42;
  stool.add(l1, l2, r1, r2);
  root.add(stool);

  // Cozy glowing camping lantern beside camper when sitting
  const lantern = new THREE.Group();
  lantern.position.set(-0.78, 0, 0.35);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10), metalMat);
  lBase.position.y = 0.04;
  const lCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff3be, emissive: new THREE.Color(0xffb53d), emissiveIntensity: 2.2, roughness: 0.2 })
  );
  lCore.position.y = 0.2;
  const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.1, 10), metalMat);
  lTop.position.y = 0.37;
  const lLight = new THREE.PointLight(0xffbe55, 5.5, 6.2, 1.8);
  lLight.position.y = 0.32;
  lantern.add(lBase, lCore, lTop, lLight);
  root.add(lantern);

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    stool,
    lantern,
    rodGroup,
    pickaxeGroup,
    torchGroup,
    torchFlame,
    torchLight,
    slashArc,
    moveRing,
    scarfTail,
    rodTipLocal,
    shadow,
  };
}

export type FamilyRole = 'wife' | 'husband' | 'girl';

export interface FamilyRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  scarfTail: THREE.Mesh;
}

/**
 * Lightweight cozy Nordic family member (spouse matching opposite gender of player, or young girl)
 * that strolls around camp during the day and shelters inside the tent home at night.
 */
export function createFamilyMemberModel(tex: GameTextures, role: FamilyRole): FamilyRig {
  const isGirl = role === 'girl';
  const isWoman = role === 'wife';
  const root = new THREE.Group();
  const s = isGirl ? 0.68 : 0.94;

  addContactShadow(root, tex.contactShadow, isGirl ? 0.44 : 0.62, 0.42);

  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);

  const coatHex = isGirl ? 0xd96b78 : isWoman ? 0x5d4f8c : 0x3f6e5b;
  const beanieHex = isGirl ? 0xf2b544 : isWoman ? 0xb5485c : 0x355c7d;
  const scarfHex = isGirl ? 0x5ad1cc : isWoman ? 0xf0bc5e : 0xb8463e;
  const hairHex = isGirl ? 0x6b4125 : isWoman ? 0x452718 : 0x3a2619;

  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.84, metalness: 0.0 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.94, metalness: 0.0 });
  const beanieMat = new THREE.MeshStandardMaterial({ color: beanieHex, roughness: 0.88, metalness: 0.0 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfHex, roughness: 0.9, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f3745, roughness: 0.82, metalness: 0.02 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4f3528, roughness: 0.74, metalness: 0.05 });
  const skinMat = new THREE.MeshStandardMaterial({ color: isWoman || isGirl ? 0xf3cca8 : 0xe9bf96, roughness: 0.66 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.88 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xe98c8c, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.2, metalness: 0.1 });

  // Legs + fur-trimmed boots
  const legR = isWoman || isGirl ? 0.1 : 0.112;
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(legR, 0.26, 6, 8), pantsMat);
  leftLeg.position.set(-0.125, 0.29, 0);
  leftLeg.castShadow = true;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.28), bootMat);
  lBoot.position.set(0, -0.19, 0.04);
  leftLeg.add(lBoot);
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(legR, 0.26, 6, 8), pantsMat);
  rightLeg.position.set(0.125, 0.29, 0);
  rightLeg.castShadow = true;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.28), bootMat);
  rBoot.position.set(0, -0.19, 0.04);
  rightLeg.add(rBoot);
  body.add(rightLeg);

  // Cozy winter coat torso
  const torso = new THREE.Mesh(
    isGirl || isWoman
      ? new THREE.CylinderGeometry(0.22, 0.37, 0.64, 12)
      : new THREE.CylinderGeometry(0.29, 0.33, 0.62, 12),
    coatMat
  );
  torso.position.y = 0.7;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const furHem = new THREE.Mesh(
    new THREE.TorusGeometry(isGirl || isWoman ? 0.35 : 0.315, 0.064, 8, 16),
    trimMat
  );
  furHem.rotation.x = Math.PI / 2;
  furHem.position.y = 0.41;
  body.add(furHem);

  const furZip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.52, 0.08), trimMat);
  furZip.position.set(0, 0.72, isGirl || isWoman ? 0.25 : 0.28);
  body.add(furZip);

  // Knit scarf + swaying tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.072, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.05;
  body.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.055), scarfMat);
  scarfTail.position.set(0.15, 0.92, -0.22);
  scarfTail.rotation.x = 0.26;
  body.add(scarfTail);

  // Arms + mittens
  const armX = isGirl || isWoman ? 0.29 : 0.34;
  const sleeveR = isGirl || isWoman ? 0.082 : 0.095;
  const leftArm = new THREE.Group();
  leftArm.position.set(-armX, 0.94, 0);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(sleeveR, 0.32, 6, 8), coatMat);
  lSleeve.position.y = -0.17;
  lSleeve.castShadow = true;
  const lMitt = new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 8), scarfMat);
  lMitt.position.y = -0.35;
  leftArm.add(lSleeve, lMitt);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(armX, 0.94, 0);
  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(sleeveR, 0.32, 6, 8), coatMat);
  rSleeve.position.y = -0.17;
  rSleeve.castShadow = true;
  const rMitt = new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 8), scarfMat);
  rMitt.position.y = -0.35;
  rightArm.add(rSleeve, rMitt);
  body.add(rightArm);

  // Head + hair + knit beanie
  const head = new THREE.Group();
  head.position.y = 1.29;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.26 : 0.235, 12, 10), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const lEye = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.036 : 0.03, 8, 8), eyeMat);
  lEye.position.set(-0.082, 0.02, isGirl ? 0.228 : 0.205);
  const rEye = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.036 : 0.03, 8, 8), eyeMat);
  rEye.position.set(0.082, 0.02, isGirl ? 0.228 : 0.205);
  head.add(lEye, rEye);

  const lCheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), cheekMat);
  lCheek.scale.set(1.2, 0.65, 0.4);
  lCheek.position.set(-0.14, -0.04, isGirl ? 0.21 : 0.19);
  const rCheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), cheekMat);
  rCheek.scale.set(1.2, 0.65, 0.4);
  rCheek.position.set(0.14, -0.04, isGirl ? 0.21 : 0.19);
  head.add(lCheek, rCheek);

  if (isGirl) {
    // Double playful pigtail braids peeking under her yellow beanie
    for (const sx of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), hairMat);
      tuft.position.set(sx * 0.25, -0.06, -0.04);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 4, 6), hairMat);
      tail.position.set(sx * 0.28, -0.18, -0.02);
      tail.rotation.z = sx * 0.25;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.015, 6, 8), scarfMat);
      bow.position.set(sx * 0.25, -0.11, -0.03);
      head.add(tuft, tail, bow);
    }
  } else if (isWoman) {
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.075), hairMat);
    bangs.position.set(-0.03, 0.09, 0.19);
    bangs.rotation.z = -0.16;
    const sideL = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.21, 4, 6), hairMat);
    sideL.position.set(-0.185, -0.08, 0.04);
    const sideR = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.21, 4, 6), hairMat);
    sideR.position.set(0.185, -0.08, 0.04);
    const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 4, 6), hairMat);
    braid.position.set(-0.16, -0.26, -0.08);
    braid.rotation.x = 0.2;
    head.add(bangs, sideL, sideR, braid);
  } else {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 10, 8, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      hairMat
    );
    beard.position.set(0, -0.03, 0.045);
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.024), hairMat);
    browL.position.set(-0.078, 0.072, 0.21);
    const browR = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.024), hairMat);
    browR.position.set(0.078, 0.072, 0.21);
    head.add(beard, browL, browR);
  }

  const beanieR = isGirl ? 0.278 : 0.252;
  const beanieDome = new THREE.Mesh(new THREE.SphereGeometry(beanieR, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.6), beanieMat);
  beanieDome.position.y = 0.045;
  beanieDome.castShadow = true;
  head.add(beanieDome);

  const beanieBrim = new THREE.Mesh(new THREE.TorusGeometry(beanieR - 0.014, 0.056, 8, 14), trimMat);
  beanieBrim.rotation.x = Math.PI / 2;
  beanieBrim.position.y = 0.085;
  head.add(beanieBrim);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.1 : 0.085, 8, 8), trimMat);
  pom.position.y = beanieR + 0.07;
  head.add(pom);
  body.add(head);

  return { root, body, leftLeg, rightLeg, leftArm, rightArm, scarfTail };
}

function buildBranchArm(twigMat: THREE.Material, side: -1 | 1): THREE.Group {
  const arm = new THREE.Group();
  arm.position.set(side * 0.44, 1.24, 0.04);

  // Upper gnarly bough
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.058, 0.56, 6), twigMat);
  upper.position.set(side * 0.24, 0.06, 0.04);
  upper.rotation.z = side * -1.32;
  upper.rotation.y = side * -0.18;
  upper.castShadow = true;
  arm.add(upper);

  // Bent forearm clawing forward
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.46, 6), twigMat);
  fore.position.set(side * 0.56, 0.18, 0.18);
  fore.rotation.z = side * -0.78;
  fore.rotation.x = 0.55;
  fore.castShadow = true;
  arm.add(fore);

  // 3 gnarled twig fingers at tip
  for (let i = -1; i <= 1; i++) {
    const finger = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.22, 4), twigMat);
    finger.position.set(side * (0.72 + Math.abs(i) * 0.02), 0.3 + i * 0.055, 0.34 + (i === 0 ? 0.04 : 0));
    finger.rotation.x = 1.1 + i * 0.22;
    finger.rotation.z = side * -0.35;
    arm.add(finger);
  }

  return arm;
}

export function createSnowmanModel(
  tex: GameTextures,
  variant: 'normal' | 'brute' | 'stalker' | 'boss' = 'normal'
): SnowmanRig {
  const root = new THREE.Group();
  const scale = variant === 'boss' ? 1.58 : variant === 'brute' ? 1.26 : variant === 'stalker' ? 0.96 : 1.02;
  root.scale.setScalar(scale);
  addContactShadow(root, tex.contactShadow, 0.95, 0.5);

  const body = new THREE.Group();
  root.add(body);

  const bodyHex =
    variant === 'boss'
      ? 0xc4e3fa
      : variant === 'brute'
        ? 0xa4d4f0
        : variant === 'stalker'
          ? 0xd6cff0
          : 0xdeeff7;
  const accentHex =
    variant === 'boss'
      ? 0xffc042
      : variant === 'brute'
        ? 0x20689c
        : variant === 'stalker'
          ? 0x8033b0
          : 0xb0303f;
  const eyeHex =
    variant === 'boss'
      ? 0xff5e99
      : variant === 'brute'
        ? 0x45b3ff
        : variant === 'stalker'
          ? 0xd478ff
          : 0x3ee0ff;
  const iceHex =
    variant === 'boss'
      ? 0x7be0ff
      : variant === 'brute'
        ? 0x6cc4ee
        : variant === 'stalker'
          ? 0xb58df0
          : 0x93dcf7;

  const snowMat = new THREE.MeshStandardMaterial({
    map: tex.snowColor,
    color: bodyHex,
    roughness: variant === 'brute' ? 0.55 : 0.86,
    metalness: variant === 'brute' ? 0.14 : 0.02,
  });
  const shadeSnowMat = new THREE.MeshStandardMaterial({
    map: tex.snowColor,
    color: new THREE.Color(bodyHex).multiplyScalar(0.84),
    roughness: 0.9,
    metalness: 0.04,
  });
  const snowMats = [snowMat, shadeSnowMat];

  const iceCrystalMat = new THREE.MeshPhysicalMaterial({
    color: iceHex,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: variant === 'boss' ? 0x1a1e2e : 0x222933,
    roughness: 0.72,
    metalness: variant === 'boss' ? 0.35 : 0.14,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: variant === 'boss' ? 0xffc845 : 0x5c3e2a,
    roughness: variant === 'boss' ? 0.3 : 0.78,
    metalness: variant === 'boss' ? 0.75 : 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6be5c,
    roughness: 0.32,
    metalness: 0.85,
  });
  const twigMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, color: 0x422b1b, roughness: 0.92 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.88 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf27d24, roughness: 0.58 });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x12161c, roughness: 0.85 });

  // Ground frost aura ring under Frost King boss
  if (variant === 'boss') {
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.96, 28),
      new THREE.MeshBasicMaterial({ color: 0xffc845, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.04;
    root.add(aura);
  }

  // Broad flared packed-snow skirt base so the snowman sits heavily on the ice
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 0.24, 12), shadeSnowMat);
  skirt.position.y = 0.12;
  skirt.receiveShadow = true;
  body.add(skirt);

  // Lower packed-snow torso
  const bot = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 14), snowMat);
  bot.position.y = 0.54;
  bot.scale.set(1.06, 0.9, 1.02);
  bot.castShadow = true;
  bot.receiveShadow = true;
  body.add(bot);

  // Buckled belt around lower waist
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.055, 6, 16), bandMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.9;
  body.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), brassMat);
  buckle.position.set(0, 0.9, 0.5);
  body.add(buckle);

  // Broadened chest / mid section
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), snowMat);
  mid.position.set(0, 1.21, 0);
  mid.scale.set(1.12, 0.96, 0.96);
  mid.castShadow = true;
  mid.receiveShadow = true;
  body.add(mid);

  // Sculpted jagged ice-crystal shoulder pauldrons & back icicles
  const spikeCount = variant === 'boss' || variant === 'brute' ? 5 : 3;
  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 5), iceCrystalMat);
    pauldron.position.set(sx * 0.44, 1.48, -0.02);
    pauldron.rotation.z = sx * -0.58;
    pauldron.castShadow = true;
    body.add(pauldron);
  }
  for (let i = 0; i < spikeCount; i++) {
    const frac = i / (spikeCount - 1) - 0.5;
    const h = 0.34 + (1 - Math.abs(frac) * 1.4) * 0.24;
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.09, h, 4), iceCrystalMat);
    spine.position.set(frac * 0.55, 1.32 - Math.abs(frac) * 0.18, -0.36);
    spine.rotation.x = -0.65;
    spine.rotation.z = -frac * 0.5;
    body.add(spine);
  }

  // Coal chest buttons
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.056, 0), coalMat);
    b.position.set(0, 1.34 - i * 0.18, 0.42 - Math.abs(i - 1) * 0.03);
    body.add(b);
  }

  // Layered knotted scarf with thick collar + fringed swaying tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.085, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.5;
  body.add(scarf);
  const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), scarfMat);
  scarfKnot.position.set(0.24, 1.48, 0.2);
  body.add(scarfKnot);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.46, 0.055), scarfMat);
  scarfTail.position.set(0.28, 1.29, 0.2);
  scarfTail.rotation.z = -0.24;
  body.add(scarfTail);

  // Sculpted head with furrowed menacing brow ridges
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), snowMat);
  head.position.set(0, 1.76, 0.02);
  head.scale.set(1.0, 0.98, 1.02);
  head.castShadow = true;
  body.add(head);

  // Angry snow brow ridges angled inward
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.11), shadeSnowMat);
    brow.position.set(sx * 0.11, 1.87, 0.26);
    brow.rotation.z = sx * -0.34;
    brow.rotation.y = sx * 0.18;
    body.add(brow);
  }

  // Recessed coal eye sockets + glowing variant eyes
  const eyeMats: THREE.MeshStandardMaterial[] = [];
  for (const sx of [-0.11, 0.11]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), coalMat);
    socket.scale.set(1.0, 0.85, 0.45);
    socket.position.set(sx, 1.8, 0.275);
    body.add(socket);

    const em = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(eyeHex),
      emissiveIntensity: variant === 'boss' ? 2.6 : 1.75,
      roughness: 0.15,
    });
    eyeMats.push(em);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(variant === 'boss' ? 0.048 : 0.042, 8, 8), em);
    eye.position.set(sx, 1.8, 0.3);
    body.add(eye);
  }

  // Jagged coal mouth grin
  const smileAngles = [-0.52, -0.26, 0, 0.26, 0.52];
  for (const a of smileAngles) {
    const tooth = new THREE.Mesh(new THREE.DodecahedronGeometry(0.032, 0), coalMat);
    tooth.position.set(Math.sin(a) * 0.19, 1.63 + Math.abs(a) * 0.055, Math.cos(a) * 0.285);
    body.add(tooth);
  }

  // Two-segment slightly crooked carrot nose
  const noseBase = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.22, 8), carrotMat);
  noseBase.rotation.x = Math.PI / 2 + 0.08;
  noseBase.position.set(0, 1.72, 0.37);
  body.add(noseBase);
  const noseTip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.18, 7), carrotMat);
  noseTip.rotation.x = Math.PI / 2 + 0.22;
  noseTip.rotation.z = -0.08;
  noseTip.position.set(0.01, 1.695, 0.5);
  body.add(noseTip);

  if (variant === 'boss') {
    // Ornate gilded Frost King crown with glowing core gem
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.26, 0.18, 8), bandMat);
    crownBase.position.set(0, 2.04, 0);
    body.add(crownBase);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.28, 4), i % 2 === 0 ? bandMat : iceCrystalMat);
      spike.position.set(Math.cos(a) * 0.25, 2.24, Math.sin(a) * 0.25);
      body.add(spike);
    }
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.07, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(eyeHex), emissiveIntensity: 2.8, roughness: 0.1 })
    );
    gem.position.set(0, 2.08, 0.29);
    body.add(gem);
  } else {
    // Crooked battered top hat with crimson/variant ribbon, brass buckle, and snow dusting
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0.02, 2.0, 0);
    hatGroup.rotation.z = -0.15;

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.06, 14), hatMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.46, 14), hatMat);
    crown.position.set(0, 0.24, 0);
    crown.castShadow = true;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.216, 0.09, 14), scarfMat);
    ribbon.position.set(0, 0.08, 0);
    const hatBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.04), brassMat);
    hatBuckle.position.set(0, 0.08, 0.22);
    const snowDust = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), snowMat);
    snowDust.scale.set(1.0, 0.28, 0.85);
    snowDust.position.set(-0.04, 0.47, 0.02);
    hatGroup.add(brim, crown, ribbon, hatBuckle, snowDust);
    body.add(hatGroup);
  }

  // Branching gnarled twig arms with claw fingers
  const leftArm = buildBranchArm(twigMat, -1);
  const rightArm = buildBranchArm(twigMat, 1);
  body.add(leftArm, rightArm);

  // Minimal floating HP bar (shown when wounded or boss)
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.11),
    new THREE.MeshBasicMaterial({ color: 0x0b1620, transparent: true, opacity: 0.84, side: THREE.DoubleSide })
  );
  hpBarBg.position.y = variant === 'boss' ? 2.74 : 2.72;
  hpBarBg.visible = variant === 'boss';
  root.add(hpBarBg);

  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.89, 0.068),
    new THREE.MeshBasicMaterial({ color: variant === 'boss' ? 0xffc845 : 0x6ce3ff, side: THREE.DoubleSide })
  );
  hpBarFill.position.set(0, variant === 'boss' ? 2.74 : 2.72, 0.01);
  hpBarFill.visible = variant === 'boss';
  root.add(hpBarFill);

  return { root, body, leftArm, rightArm, scarfTail, eyeMats, snowMats, hpBarBg, hpBarFill };
}

export function createSnowWallModel(tex: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, color: 0xe3f1f8, roughness: 0.9, metalness: 0.0 });
  const darkSnowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, color: 0xbdd5e4, roughness: 0.92, metalness: 0.0 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, color: 0x6b492e, roughness: 0.86 });

  // Staggered masonry tiers + rounded snow drift cap
  const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.56, 0.68), darkSnowMat);
  baseL.position.set(-0.46, 0.28, 0);
  baseL.castShadow = true;
  baseL.receiveShadow = true;
  const baseR = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.56, 0.72), snowMat);
  baseR.position.set(0.46, 0.28, 0.02);
  baseR.castShadow = true;
  baseR.receiveShadow = true;

  const topM = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 0.62), snowMat);
  topM.position.set(0, 0.8, -0.01);
  topM.castShadow = true;
  topM.receiveShadow = true;

  const capL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.58), darkSnowMat);
  capL.position.set(-0.68, 0.76, 0.02);
  capL.castShadow = true;
  const capR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.58), snowMat);
  capR.position.set(0.68, 0.76, -0.02);
  capR.castShadow = true;

  const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.38, 6, 10), snowMat);
  crest.rotation.z = Math.PI / 2;
  crest.position.y = 1.06;
  crest.scale.set(0.7, 1, 1.18);
  crest.castShadow = true;
  crest.receiveShadow = true;

  // Bracing wooden stakes on camp-facing side for authentic fortified look
  for (const sx of [-0.62, 0.62]) {
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 6), woodMat);
    stake.position.set(sx, 0.52, -0.44);
    stake.rotation.x = 0.24;
    stake.castShadow = true;
    g.add(stake);
  }

  g.add(baseL, baseR, topM, capL, capR, crest);
  return g;
}

export function createIceBlockModel(tex: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0x7fd1f0,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.84,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x3b8bb3,
    roughness: 0.32,
    metalness: 0.1,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    map: tex.snowColor,
    roughness: 0.9,
  });

  const core = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.15, 0.62), coreMat);
  core.position.y = 0.58;
  g.add(core);

  const shell = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.38, 0.84), outerMat);
  shell.position.y = 0.69;
  shell.castShadow = true;
  shell.receiveShadow = true;
  g.add(shell);

  // Faceted ice spikes protruding subtly on top
  for (const x of [-0.54, 0.06, 0.58]) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 5), outerMat);
    spike.position.set(x, 1.56, x === 0.06 ? 0.08 : -0.05);
    spike.rotation.z = x * -0.15;
    g.add(spike);
  }

  const dusting = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.64), snowMat);
  dusting.position.y = 1.4;
  g.add(dusting);

  return g;
}

export function createCampfireModel(tex: GameTextures): CampfireRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 1.12, 0.45);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4d5863, roughness: 0.86, metalness: 0.05 });
  const logMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262d34, roughness: 0.48, metalness: 0.78 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff9b33,
    emissive: new THREE.Color(0xff5a1a),
    emissiveIntensity: 1.65,
    roughness: 0.7,
  });

  // Ring of 8 rounded hearth stones
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19 + (i % 2) * 0.04, 0), stoneMat);
    stone.position.set(Math.cos(a) * 0.68, 0.1, Math.sin(a) * 0.68);
    stone.scale.set(1.18, 0.72, 1.0);
    stone.castShadow = true;
    stone.receiveShadow = true;
    root.add(stone);
  }

  // Glowing ash & ember bed
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.1, 10), emberMat);
  bed.position.y = 0.06;
  root.add(bed);

  // Crossed firewood logs
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.92, 8), logMat);
    log.position.set(Math.cos(a) * 0.18, 0.24, Math.sin(a) * 0.18);
    log.rotation.z = Math.PI / 2 - 0.55;
    log.rotation.y = a;
    log.castShadow = true;
    root.add(log);
  }

  // Rustic wooden tripod & hanging cast-iron kettle over the fire
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 2.0, 6), logMat);
    pole.position.set(Math.cos(a) * 0.44, 0.86, Math.sin(a) * 0.44);
    pole.rotation.z = Math.cos(a) * 0.42;
    pole.rotation.x = -Math.sin(a) * 0.42;
    pole.castShadow = true;
    root.add(pole);
  }
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 5), ironMat);
  chain.position.y = 1.38;
  root.add(chain);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), ironMat);
  kettle.scale.set(1.05, 0.82, 1.05);
  kettle.position.y = 0.98;
  kettle.castShadow = true;
  root.add(kettle);
  const kettleRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 10), ironMat);
  kettleRim.rotation.x = Math.PI / 2;
  kettleRim.position.y = 1.13;
  root.add(kettleRim);

  // Layered flickering flame cones
  const flames: THREE.Mesh[] = [];
  const fConfigs = [
    { r: 0.28, h: 0.82, c: 0xff5a1a, em: 0xff4500, x: 0, z: 0 },
    { r: 0.2, h: 0.66, c: 0xffa726, em: 0xff8c00, x: 0.08, z: 0.05 },
    { r: 0.18, h: 0.58, c: 0xffa726, em: 0xff9a00, x: -0.09, z: -0.04 },
    { r: 0.12, h: 0.45, c: 0xfff0a0, em: 0xffd54f, x: 0, z: 0 },
  ];
  for (const fc of fConfigs) {
    const fm = new THREE.MeshStandardMaterial({
      color: fc.c,
      emissive: new THREE.Color(fc.em),
      emissiveIntensity: 2.35,
      roughness: 0.3,
      transparent: true,
      opacity: 0.92,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(fc.r, fc.h, 7), fm);
    cone.position.set(fc.x, 0.24 + fc.h / 2, fc.z);
    root.add(cone);
    flames.push(cone);
  }

  const light = new THREE.PointLight(0xff9b38, 19, 13.5, 1.5);
  light.position.set(0, 1.1, 0);
  root.add(light);

  // Subtle fuel bar raised above the tripod
  const fuelBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x0b1620, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  fuelBarBg.position.y = 2.02;
  fuelBarBg.visible = false;
  root.add(fuelBarBg);
  const fuelBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.055),
    new THREE.MeshBasicMaterial({ color: 0xf5a638, side: THREE.DoubleSide })
  );
  fuelBarFill.position.set(0, 2.02, 0.01);
  fuelBarFill.visible = false;
  root.add(fuelBarFill);

  return { root, flames, light, emberMat, fuelBarBg, fuelBarFill };
}

export function createIceHoleModel(tex: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x071521,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x93d4ef,
    emissive: new THREE.Color(0x2d7fa3),
    emissiveIntensity: 0.42,
    roughness: 0.28,
  });
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, roughness: 0.9 });

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.16, 8, 20), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  rim.receiveShadow = true;
  g.add(rim);

  const water = new THREE.Mesh(new THREE.CircleGeometry(0.76, 20), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.025;
  g.add(water);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + (i % 2) * 0.04, 0), snowMat);
    chunk.position.set(Math.cos(a) * 1.05, 0.06, Math.sin(a) * 1.05);
    chunk.scale.set(1.2, 0.65, 1.0);
    g.add(chunk);
  }
  return g;
}

export function createFishModel(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8caab5, roughness: 0.25, metalness: 0.45 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd99b9b, roughness: 0.35, metalness: 0.2 });
  const finMat = new THREE.MeshStandardMaterial({ color: 0x566c75, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.1 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), bodyMat);
  body.scale.set(0.55, 0.72, 1.75);
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bellyMat);
  belly.position.set(0, -0.06, 0.02);
  belly.scale.set(0.56, 0.5, 1.5);
  g.add(belly);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.26, 4), finMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.44;
  tail.scale.set(0.22, 1, 1);
  g.add(tail);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 4), finMat);
  dorsal.position.set(0, 0.2, -0.04);
  dorsal.scale.set(0.2, 1, 1);
  g.add(dorsal);

  for (const sx of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eye.position.set(sx, 0.05, 0.31);
    g.add(eye);
  }
  return g;
}

export function createSnowNodeModel(tex: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: tex.snowColor, roughness: 0.92 });
  const main = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 9), mat);
  main.scale.set(1.2, 0.58, 1.05);
  main.position.y = 0.2;
  main.castShadow = true;
  main.receiveShadow = true;
  const side = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), mat);
  side.scale.set(1.1, 0.5, 0.95);
  side.position.set(0.42, 0.14, 0.26);
  side.castShadow = true;
  g.add(main, side);
  return g;
}

export function createIceNodeModel(tex: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x8ad9f7,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 1,
    transparent: true,
    opacity: 0.86,
  });
  const baseMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.78, 0.2, 7), baseMat);
  base.position.y = 0.1;
  g.add(base);

  const spires = [
    { x: 0, z: 0, r: 0.28, h: 1.25, rx: 0.06, rz: -0.05 },
    { x: -0.34, z: 0.18, r: 0.22, h: 0.85, rx: 0.22, rz: 0.34 },
    { x: 0.34, z: -0.14, r: 0.2, h: 0.78, rx: -0.18, rz: -0.32 },
  ];
  for (const s of spires) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(s.r, s.h, 5), crystalMat);
    m.position.set(s.x, s.h / 2 + 0.08, s.z);
    m.rotation.set(s.rx, 0, s.rz);
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

export function createWoodNodeModel(tex: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ map: tex.woodGrain, color: 0x865938, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowColor, roughness: 0.92 });

  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 8), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i - 1) * 0.22;
    log.position.set(0, i === 2 ? 0.32 : 0.14, i === 2 ? 0 : i === 0 ? -0.18 : 0.18);
    log.castShadow = true;
    log.receiveShadow = true;
    g.add(log);
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.18), snowMat);
  cap.position.set(0.12, 0.48, 0);
  g.add(cap);
  return g;
}

export function createDogModel(tex: GameTextures): DogRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 0.62, 0.46);

  const darkFurMat = new THREE.MeshStandardMaterial({ color: 0x3f4c5c, roughness: 0.86, metalness: 0.02 });
  const creamFurMat = new THREE.MeshStandardMaterial({ color: 0xeef4f8, roughness: 0.88, metalness: 0.0 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.48, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf2c85b, roughness: 0.28, metalness: 0.78 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.25, metalness: 0.15 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: new THREE.Color(0xff9c2a),
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });

  const body = new THREE.Group();
  body.position.y = 0.48;
  root.add(body);

  // Main husky torso (dark charcoal back + cream belly/chest fluff)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.82), darkFurMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.76), creamFurMat);
  belly.position.set(0, -0.11, 0.01);
  belly.castShadow = true;
  body.add(belly);

  const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), creamFurMat);
  chestFluff.scale.set(0.95, 0.92, 0.78);
  chestFluff.position.set(0, 0.0, 0.35);
  chestFluff.castShadow = true;
  body.add(chestFluff);

  // Red protective collar & brass tag
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2 - 0.28;
  collar.position.set(0, 0.14, 0.36);
  body.add(collar);

  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 10), brassMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, -0.02, 0.56);
  body.add(tag);

  // Articulated husky head (+Z forward)
  const head = new THREE.Group();
  head.position.set(0, 0.26, 0.44);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.29, 0.34), darkFurMat);
  skull.castShadow = true;
  head.add(skull);

  const faceMask = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.19, 0.14), creamFurMat);
  faceMask.position.set(0, -0.04, 0.12);
  head.add(faceMask);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), creamFurMat);
  muzzle.position.set(0, -0.06, 0.24);
  muzzle.castShadow = true;
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), noseMat);
  nose.scale.set(1.15, 0.82, 0.85);
  nose.position.set(0, -0.015, 0.35);
  head.add(nose);

  // Pointed Arctic ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.18, 4), darkFurMat);
    ear.position.set(sx * 0.11, 0.21, 0.01);
    ear.rotation.z = -sx * 0.18;
    ear.rotation.x = 0.12;
    ear.castShadow = true;
    head.add(ear);

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.1, 4), creamFurMat);
    earInner.position.set(sx * 0.11, 0.19, 0.04);
    earInner.rotation.z = -sx * 0.18;
    head.add(earInner);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), eyeMat);
    eye.position.set(sx * 0.095, 0.04, 0.185);
    head.add(eye);
  }

  // Fluffy curled tail on pivot for happy wagging
  const tail = new THREE.Group();
  tail.position.set(0, 0.12, -0.39);
  body.add(tail);

  const tailSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 5, 8), darkFurMat);
  tailSeg1.position.set(0, 0.13, -0.1);
  tailSeg1.rotation.x = -0.68;
  tailSeg1.castShadow = true;
  tail.add(tailSeg1);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), creamFurMat);
  tailTip.position.set(0, 0.28, -0.15);
  tail.add(tailTip);

  // 4 articulated legs with cream snow paws
  const makeLeg = (x: number, z: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, -0.12, z);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.12), darkFurMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.16), creamFurMat);
    paw.position.set(0, -0.31, 0.025);
    paw.castShadow = true;
    leg.add(upper, paw);
    body.add(leg);
    return leg;
  };

  const frontLeftLeg = makeLeg(-0.15, 0.26);
  const frontRightLeg = makeLeg(0.15, 0.26);
  const backLeftLeg = makeLeg(-0.15, -0.27);
  const backRightLeg = makeLeg(0.15, -0.27);

  // Floating friendly health bar (shown when wounded or recovering)
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x091620, transparent: true, opacity: 0.85, depthTest: false })
  );
  hpBarBg.position.set(0, 1.24, 0);
  hpBarBg.renderOrder = 18;
  hpBarBg.visible = false;
  root.add(hpBarBg);

  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.062),
    new THREE.MeshBasicMaterial({ color: 0x4de394, depthTest: false })
  );
  hpBarFill.position.set(0, 1.24, 0);
  hpBarFill.renderOrder = 19;
  hpBarFill.visible = false;
  root.add(hpBarFill);

  return {
    root,
    body,
    head,
    tail,
    frontLeftLeg,
    frontRightLeg,
    backLeftLeg,
    backRightLeg,
    furMats: [darkFurMat, creamFurMat],
    eyeMats: [eyeMat],
    hpBarBg,
    hpBarFill,
  };
}

export function createWolfModel(tex: GameTextures): WolfRig {
  const root = new THREE.Group();
  addContactShadow(root, tex.contactShadow, 0.85, 0.56);

  const darkFurMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.88, metalness: 0.04 });
  const maneFurMat = new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.86, metalness: 0.04 });
  const bellyFurMat = new THREE.MeshStandardMaterial({ color: 0x8b98a6, roughness: 0.9, metalness: 0.0 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x0e1116, roughness: 0.2, metalness: 0.18 });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.25, metalness: 0.05 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff4538,
    emissive: new THREE.Color(0xff2a1f),
    emissiveIntensity: 1.9,
    roughness: 0.12,
  });

  const body = new THREE.Group();
  body.position.y = 0.64;
  root.add(body);

  // Sleek, menacing dire-wolf torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 1.08), darkFurMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.96), bellyFurMat);
  belly.position.set(0, -0.14, 0.02);
  body.add(belly);

  // Broad raised shoulder ruff / mane
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.42), maneFurMat);
  shoulder.position.set(0, 0.06, 0.34);
  shoulder.castShadow = true;
  body.add(shoulder);

  for (let i = 0; i < 3; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), darkFurMat);
    spike.position.set((i - 1) * 0.16, 0.34, 0.34);
    spike.rotation.x = -0.35;
    body.add(spike);
  }

  // Articulated wolf head (+Z forward)
  const head = new THREE.Group();
  head.position.set(0, 0.24, 0.62);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.4), darkFurMat);
  skull.castShadow = true;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.34), maneFurMat);
  snout.position.set(0, -0.02, 0.28);
  snout.castShadow = true;
  head.add(snout);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.28), bellyFurMat);
  jaw.position.set(0, -0.11, 0.24);
  head.add(jaw);

  // Sharp white fangs peeking from snout
  for (const sx of [-0.065, 0.065]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 4), fangMat);
    fang.position.set(sx, -0.09, 0.39);
    fang.rotation.x = Math.PI;
    head.add(fang);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), noseMat);
  nose.scale.set(1.15, 0.8, 0.9);
  nose.position.set(0, 0.02, 0.45);
  head.add(nose);

  // Swept-back sharp predator ears + piercing glowing red eyes
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 4), darkFurMat);
    ear.position.set(sx * 0.13, 0.21, -0.02);
    ear.rotation.z = -sx * 0.28;
    ear.rotation.x = -0.35;
    ear.castShadow = true;
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), eyeMat);
    eye.position.set(sx * 0.105, 0.045, 0.195);
    head.add(eye);
  }

  // Long bushy low-carried tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.52);
  body.add(tail);

  const tailBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 5, 8), darkFurMat);
  tailBody.position.set(0, -0.06, -0.24);
  tailBody.rotation.x = 1.25;
  tailBody.castShadow = true;
  tail.add(tailBody);

  // 4 agile longer legs
  const makeLeg = (x: number, z: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, -0.14, z);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.44, 0.13), darkFurMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.18), noseMat);
    paw.position.set(0, -0.45, 0.035);
    paw.castShadow = true;
    leg.add(upper, paw);
    body.add(leg);
    return leg;
  };

  const frontLeftLeg = makeLeg(-0.17, 0.36);
  const frontRightLeg = makeLeg(0.17, 0.36);
  const backLeftLeg = makeLeg(-0.17, -0.38);
  const backRightLeg = makeLeg(0.17, -0.38);

  // Floating health bar (shown when wounded)
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x091620, transparent: true, opacity: 0.85, depthTest: false })
  );
  hpBarBg.position.set(0, 1.48, 0);
  hpBarBg.renderOrder = 18;
  hpBarBg.visible = false;
  root.add(hpBarBg);

  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.075),
    new THREE.MeshBasicMaterial({ color: 0xff5a4f, depthTest: false })
  );
  hpBarFill.position.set(0, 1.48, 0);
  hpBarFill.renderOrder = 19;
  hpBarFill.visible = false;
  root.add(hpBarFill);

  return {
    root,
    body,
    head,
    jaw,
    tail,
    frontLeftLeg,
    frontRightLeg,
    backLeftLeg,
    backRightLeg,
    furMats: [darkFurMat, maneFurMat, bellyFurMat],
    eyeMats: [eyeMat],
    hpBarBg,
    hpBarFill,
  };
}

