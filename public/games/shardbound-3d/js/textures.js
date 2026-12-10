import * as THREE from 'three';

const _cache = new Map();
let _toonGradient = null;

export function getToonGradientMap() {
  if (_toonGradient) return _toonGradient;
  // Crisp 3-tone anime cel-shading ramp: cool shadow -> vibrant mid -> bright highlight
  const data = new Uint8Array([
    112, 118, 138, 255,
    200, 206, 215, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  _toonGradient = tex;
  return tex;
}

export function createToonMaterial(opts = {}) {
  return new THREE.MeshToonMaterial({
    gradientMap: getToonGradientMap(),
    ...opts
  });
}

const _inkMatCache = new Map();
export function addInkOutline(mesh, thickness = 1.055, colorHex = 0x110d1b) {
  if (!mesh || !mesh.geometry) return null;
  let mat = _inkMatCache.get(colorHex);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.BackSide
    });
    _inkMatCache.set(colorHex, mat);
  }
  const outline = new THREE.Mesh(mesh.geometry, mat);
  outline.scale.setScalar(thickness);
  outline.renderOrder = -1;
  mesh.add(outline);
  return outline;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function getTerrainTextureSet(biomeId = 'haven') {
  const key = `terrain_${biomeId}`;
  if (_cache.has(key)) return _cache.get(key);

  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const b = makeCanvas(512, 512);
  const btx = b.getContext('2d');
  const rnd = seededRand(biomeId.length * 9137 + 42);

  const palettes = {
    haven: { base: '#4ea864', mid: '#3c8f52', hi: '#78c973', accent: '#c9e88c', dirt: '#8c7258' },
    frostpeak: { base: '#d9f0ff', mid: '#b6dcf5', hi: '#ffffff', accent: '#7dd3fc', dirt: '#94b8d1' },
    cinder: { base: '#342c2a', mid: '#241e1d', hi: '#4e413e', accent: '#ff6b2b', dirt: '#1b1615' },
    eclipse: { base: '#281e4a', mid: '#1d1438', hi: '#3c2e6b', accent: '#a855f7', dirt: '#160f2b' }
  };
  const pal = palettes[biomeId] || palettes.haven;

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 512, 512);

  // Soft painterly patches
  for (let i = 0; i < 95; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const r = 18 + rnd() * 52;
    ctx.fillStyle = i % 3 === 0 ? pal.hi : i % 3 === 1 ? pal.mid : pal.dirt;
    ctx.globalAlpha = 0.22 + rnd() * 0.2;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + rnd() * 0.45), rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    btx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#646464';
    btx.globalAlpha = 0.25;
    btx.beginPath();
    btx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    btx.fill();
  }

  // Painterly grass strokes or biome fissures
  ctx.globalAlpha = 0.6;
  btx.globalAlpha = 0.45;
  if (biomeId === 'cinder') {
    for (let i = 0; i < 24; i++) {
      let x = rnd() * 512;
      let y = rnd() * 512;
      ctx.strokeStyle = i % 3 === 0 ? pal.accent : '#141010';
      ctx.lineWidth = i % 3 === 0 ? 3.5 : 2.5;
      btx.strokeStyle = '#303030';
      btx.lineWidth = 4;
      ctx.beginPath();
      btx.beginPath();
      ctx.moveTo(x, y);
      btx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rnd() - 0.5) * 65;
        y += (rnd() - 0.5) * 65;
        ctx.lineTo(x, y);
        btx.lineTo(x, y);
      }
      ctx.stroke();
      btx.stroke();
    }
  } else {
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const len = 7 + rnd() * 13;
      const ang = -Math.PI * 0.5 + (rnd() - 0.5) * 0.65;
      ctx.strokeStyle = i % 5 === 0 ? pal.accent : i % 2 === 0 ? pal.hi : pal.mid;
      ctx.lineWidth = 2 + rnd() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();

      btx.strokeStyle = '#b4b4b4';
      btx.lineWidth = 2;
      btx.beginPath();
      btx.moveTo(x, y);
      btx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      btx.stroke();
    }
  }

  const res = {
    map: finalizeTexture(c, 7, 7, true),
    bumpMap: finalizeTexture(b, 7, 7, false)
  };
  _cache.set(key, res);
  return res;
}

export function getMossyStoneTextureSet(tint = '#7b8794') {
  const key = `stone_${tint}`;
  if (_cache.has(key)) return _cache.get(key);

  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const b = makeCanvas(256, 256);
  const btx = b.getContext('2d');
  const rnd = seededRand(tint.charCodeAt(1) * 313 + 7);

  ctx.fillStyle = '#38414b';
  ctx.fillRect(0, 0, 256, 256);
  btx.fillStyle = '#303030';
  btx.fillRect(0, 0, 256, 256);

  const rows = 6;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    const cols = 4;
    const colW = 256 / cols;
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const shade = 0.85 + rnd() * 0.25;
      ctx.fillStyle = tint;
      ctx.globalAlpha = shade;
      ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Stone highlight top bevel
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.16;
      ctx.fillRect(x + 4, y + 4, colW - 8, 5);

      btx.fillStyle = '#c8c8c8';
      btx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Mossy tufts in mortar
      if (rnd() > 0.52) {
        ctx.fillStyle = '#4d9c58';
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(x + 6 + rnd() * (colW - 12), y + rowH - 4, 6 + rnd() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const res = {
    map: finalizeTexture(c, 2, 2, true),
    bumpMap: finalizeTexture(b, 2, 2, false)
  };
  _cache.set(key, res);
  return res;
}

export function getEngravedPlazaTextureSet() {
  const key = 'engraved_plaza';
  if (_cache.has(key)) return _cache.get(key);

  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const b = makeCanvas(512, 512);
  const btx = b.getContext('2d');

  ctx.fillStyle = '#d6d3c9';
  ctx.fillRect(0, 0, 512, 512);
  btx.fillStyle = '#a0a0a0';
  btx.fillRect(0, 0, 512, 512);

  // Flagstone grid
  ctx.strokeStyle = '#6b7280';
  ctx.lineWidth = 3;
  btx.strokeStyle = '#383838';
  btx.lineWidth = 5;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    btx.beginPath(); btx.moveTo(i, 0); btx.lineTo(i, 512); btx.stroke();
    btx.beginPath(); btx.moveTo(0, i); btx.lineTo(512, i); btx.stroke();
  }

  // Ornate center compass & gold inlaid rings
  const cx = 256, cy = 256;
  ctx.strokeStyle = '#d99b26';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 172, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.stroke();

  // 8-point astral star inlay
  ctx.fillStyle = '#d99b26';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -165);
    ctx.lineTo(14, -40);
    ctx.lineTo(0, 0);
    ctx.lineTo(-14, -40);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const res = {
    map: finalizeTexture(c, 1, 1, true),
    bumpMap: finalizeTexture(b, 1, 1, false)
  };
  _cache.set(key, res);
  return res;
}

export function getWeatheredWoodTextureSet() {
  const key = 'weathered_wood';
  if (_cache.has(key)) return _cache.get(key);

  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const b = makeCanvas(256, 256);
  const btx = b.getContext('2d');
  const rnd = seededRand(8812);

  ctx.fillStyle = '#7c5334';
  ctx.fillRect(0, 0, 256, 256);
  btx.fillStyle = '#909090';
  btx.fillRect(0, 0, 256, 256);

  const planks = 6;
  const pw = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    ctx.fillStyle = i % 2 === 0 ? '#8a5d3b' : '#734a2d';
    ctx.fillRect(x + 2, 0, pw - 4, 256);

    // Grain lines
    ctx.strokeStyle = '#52321b';
    ctx.globalAlpha = 0.35;
    for (let g = 0; g < 10; g++) {
      const gx = x + 4 + rnd() * (pw - 8);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + (rnd() - 0.5) * 6, 85, gx + (rnd() - 0.5) * 6, 170, gx, 256);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Plank seam
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(x, 0, 3, 256);
    btx.fillStyle = '#242424';
    btx.fillRect(x, 0, 3, 256);

    // Iron rivets
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(x + pw * 0.5, 16, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + pw * 0.5, 240, 3, 0, Math.PI * 2); ctx.fill();
  }

  const res = {
    map: finalizeTexture(c, 2, 3, true),
    bumpMap: finalizeTexture(b, 2, 3, false)
  };
  _cache.set(key, res);
  return res;
}

export function getCliffStrataTextureSet(rockHex = '#566070', veinHex = '#94a3b8') {
  const key = `cliff_${rockHex}_${veinHex}`;
  if (_cache.has(key)) return _cache.get(key);

  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const b = makeCanvas(256, 256);
  const btx = b.getContext('2d');
  const rnd = seededRand(rockHex.charCodeAt(2) * 199 + 13);

  ctx.fillStyle = rockHex;
  ctx.fillRect(0, 0, 256, 256);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 256, 256);

  // Horizontal rocky strata layers
  for (let y = 0; y < 256; y += 22) {
    const h = 14 + rnd() * 14;
    ctx.fillStyle = y % 44 === 0 ? '#000000' : '#ffffff';
    ctx.globalAlpha = 0.14;
    ctx.fillRect(0, y, 256, h);
    btx.fillStyle = y % 44 === 0 ? '#4d4d4d' : '#b8b8b8';
    btx.fillRect(0, y, 256, h);
  }

  // Diagonal cliff fractures & mineral veins
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 18; i++) {
    const x = rnd() * 256;
    ctx.strokeStyle = i % 4 === 0 ? veinHex : '#1b1f27';
    ctx.lineWidth = i % 4 === 0 ? 2.5 : 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rnd() - 0.5) * 70, 256);
    ctx.stroke();
  }

  const res = {
    map: finalizeTexture(c, 3, 2, true),
    bumpMap: finalizeTexture(b, 3, 2, false)
  };
  _cache.set(key, res);
  return res;
}

export function getDamascusSteelTexture(baseHex = '#dbeafe', streakHex = '#64748b') {
  const key = `damascus_${baseHex}_${streakHex}`;
  if (_cache.has(key)) return _cache.get(key);

  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, streakHex);
  grad.addColorStop(0.45, baseHex);
  grad.addColorStop(0.75, '#ffffff');
  grad.addColorStop(1, streakHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Folded Damascus ripples
  ctx.strokeStyle = streakHex;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 2.2;
  for (let i = -20; i < 280; i += 12) {
    ctx.beginPath();
    for (let x = 0; x <= 128; x += 8) {
      const y = i + Math.sin(x * 0.09 + i * 0.07) * 9;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = finalizeTexture(c, 1, 2, true);
  _cache.set(key, tex);
  return tex;
}

export function getGlowRuneTexture(colorHex = '#38bdf8') {
  const key = `rune_${colorHex}`;
  if (_cache.has(key)) return _cache.get(key);

  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const cx = 128, cy = 128;

  const rad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 122);
  rad.addColorStop(0, `${colorHex}55`);
  rad.addColorStop(0.75, `${colorHex}22`);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = colorHex;
  ctx.shadowColor = colorHex;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, 110, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.stroke();

  // Hexagram rune geometry
  for (let s = 0; s < 2; s++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * Math.PI * 2 + s * Math.PI / 3;
      const px = cx + Math.cos(a) * 86;
      const py = cy + Math.sin(a) * 86;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const tex = finalizeTexture(c, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  _cache.set(key, tex);
  return tex;
}

export function getSoftParticleTexture() {
  const key = 'soft_petal';
  if (_cache.has(key)) return _cache.get(key);
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,235,210,0.85)');
  grad.addColorStop(1, 'rgba(255,210,180,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _cache.set(key, tex);
  return tex;
}
