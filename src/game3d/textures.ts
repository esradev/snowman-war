import * as THREE from 'three';

export interface GameTextures {
  iceColor: THREE.CanvasTexture;
  iceRoughness: THREE.CanvasTexture;
  snowColor: THREE.CanvasTexture;
  tentCanvas: THREE.CanvasTexture;
  woodGrain: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  aurora: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function createIceTextures(maxAniso: number): { color: THREE.CanvasTexture; roughness: THREE.CanvasTexture } {
  const size = 512;
  const [cc, cctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);

  // Deep slate-navy-teal frozen Iceland lake matching the cozy reference mood
  const base = cctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.72);
  base.addColorStop(0, '#224557');
  base.addColorStop(0.55, '#193545');
  base.addColorStop(1, '#122735');
  cctx.fillStyle = base;
  cctx.fillRect(0, 0, size, size);

  // Roughness base (fairly glossy dark ice with frost patches)
  rctx.fillStyle = '#383838';
  rctx.fillRect(0, 0, size, size);

  // Soft frost clouds
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 24 + Math.random() * 68;
    const cg = cctx.createRadialGradient(x, y, 2, x, y, r);
    cg.addColorStop(0, 'rgba(130, 192, 218, 0.14)');
    cg.addColorStop(1, 'rgba(130, 192, 218, 0)');
    cctx.fillStyle = cg;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();

    const rg = rctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, 'rgba(185, 185, 185, 0.55)');
    rg.addColorStop(1, 'rgba(185, 185, 185, 0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(x, y, r, 0, Math.PI * 2);
    rctx.fill();
  }

  // Natural hairline glacial ice cracks
  for (let i = 0; i < 28; i++) {
    let x = Math.random() * size;
    let y = Math.random() * size;
    let angle = Math.random() * Math.PI * 2;
    cctx.strokeStyle = `rgba(185, 228, 245, ${0.14 + Math.random() * 0.22})`;
    cctx.lineWidth = 0.8 + Math.random() * 1.1;
    cctx.beginPath();
    cctx.moveTo(x, y);

    rctx.strokeStyle = 'rgba(215, 215, 215, 0.65)';
    rctx.lineWidth = 1.6;
    rctx.beginPath();
    rctx.moveTo(x, y);

    const segs = 3 + Math.floor(Math.random() * 5);
    for (let s = 0; s < segs; s++) {
      const len = 18 + Math.random() * 34;
      angle += (Math.random() - 0.5) * 0.85;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      cctx.lineTo(x, y);
      rctx.lineTo(x, y);
    }
    cctx.stroke();
    rctx.stroke();
  }

  // Fine surface frost crystals
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    cctx.fillStyle = `rgba(220, 242, 252, ${0.08 + Math.random() * 0.16})`;
    cctx.fillRect(x, y, 1.5, 1.5);
  }

  const color = new THREE.CanvasTexture(cc);
  color.colorSpace = THREE.SRGBColorSpace;
  color.wrapS = THREE.RepeatWrapping;
  color.wrapT = THREE.RepeatWrapping;
  color.repeat.set(3, 3);
  color.anisotropy = maxAniso;

  const roughness = new THREE.CanvasTexture(rc);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(3, 3);
  roughness.anisotropy = maxAniso;

  return { color, roughness };
}

function createSnowTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#ddebf2';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const bright = Math.random() > 0.45;
    ctx.fillStyle = bright ? 'rgba(255, 255, 255, 0.45)' : 'rgba(155, 185, 205, 0.28)';
    const r = 1 + Math.random() * 2.5;
    ctx.fillRect(x, y, r, r);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createTentTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#d9ccb2';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven canvas stripes & stitched seams
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = 'rgba(130, 108, 78, 0.2)';
    ctx.fillRect(x, 0, 3, size);
  }
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255, 248, 230, 0.08)' : 'rgba(120, 100, 72, 0.07)';
    ctx.fillRect(0, y, size, 2);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(255, 248, 232, 0.2)');
  grad.addColorStop(1, 'rgba(92, 74, 52, 0.26)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#6f482c';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42, 24, 14, 0.35)' : 'rgba(165, 118, 78, 0.24)';
    const y = Math.random() * size;
    ctx.fillRect(0, y, size, 1 + Math.random() * 2.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(4, 12, 20, 0.58)');
  g.addColorStop(0.55, 'rgba(4, 12, 20, 0.24)');
  g.addColorStop(1, 'rgba(4, 12, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAuroraTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  const g = ctx.createLinearGradient(0, 160, 0, 0);
  g.addColorStop(0, 'rgba(30, 220, 175, 0)');
  g.addColorStop(0.2, 'rgba(46, 232, 178, 0.65)');
  g.addColorStop(0.55, 'rgba(64, 188, 235, 0.38)');
  g.addColorStop(0.85, 'rgba(116, 108, 225, 0.16)');
  g.addColorStop(1, 'rgba(116, 108, 225, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 160);

  // Soft vertical curtain streaks
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 512;
    const w = 4 + Math.random() * 14;
    const sg = ctx.createLinearGradient(0, 160, 0, 0);
    sg.addColorStop(0, 'rgba(120, 255, 210, 0)');
    sg.addColorStop(0.25, `rgba(145, 255, 218, ${0.12 + Math.random() * 0.22})`);
    sg.addColorStop(1, 'rgba(145, 255, 218, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x, 0, w, 160);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function createGameTextures(maxAniso: number): GameTextures {
  const ice = createIceTextures(maxAniso);
  const snowColor = createSnowTexture(maxAniso);
  const tentCanvas = createTentTexture(maxAniso);
  const woodGrain = createWoodTexture(maxAniso);
  const contactShadow = createContactShadowTexture();
  const aurora = createAuroraTexture();

  return {
    iceColor: ice.color,
    iceRoughness: ice.roughness,
    snowColor,
    tentCanvas,
    woodGrain,
    contactShadow,
    aurora,
    dispose: () => {
      ice.color.dispose();
      ice.roughness.dispose();
      snowColor.dispose();
      tentCanvas.dispose();
      woodGrain.dispose();
      contactShadow.dispose();
      aurora.dispose();
    },
  };
}
