// 雨幕三十日 · 第七码头街区 v2
// 更大的 40×30 等距城市、油画雨夜配色、离屏静态地图缓存、自由缩放与平移。
import { SITE_DATA, SITE_BY_ID, WORLD } from './data.js';
import { isWalkable, siteCenter } from './engine.js';

const TW = 58.89, TH = 34, BASE_ZOOM = 1.75, FIXED_VIEW_FACTOR = .57, FIXED_ZOOM = BASE_ZOOM * FIXED_VIEW_FACTOR, HUNIT = 34, TAU = Math.PI * 2;
// 高清渲染：随设备像素比提高画布后备分辨率（桌面至少 2×，高分屏最高 3×），避免 CSS 放大发虚。
const RS = Math.max(1.5, Math.min(2.25, (typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1) * 1.5));
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + 19.19) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); return `rgb(${clamp(Math.round(((n >> 16) & 255) * f), 0, 255)},${clamp(Math.round(((n >> 8) & 255) * f), 0, 255)},${clamp(Math.round((n & 255) * f), 0, 255)})`; }
function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
function quadPt(tl, tr, bl, br, u, v) { return { x: lerp(lerp(tl.x, tr.x, u), lerp(bl.x, br.x, u), v), y: lerp(lerp(tl.y, tr.y, u), lerp(bl.y, br.y, u), v) }; }
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); }

const BUILDING_DECOR = {
  observatory: { accent: '#e6bf7b', roof: 'hip' }, clocktower: { accent: '#e6bf7b', roof: 'spire' },
  telegraph: { accent: '#e79773', roof: 'mansard' }, gallery: { accent: '#e8d5a7', roof: 'pediment' },
  school: { accent: '#9bd5d4', roof: 'mansard' }, tea: { accent: '#efc085', roof: 'hip' },
  parts: { accent: '#e2b15e', roof: 'gable' }, radio: { accent: '#d7acdf', roof: 'antenna' },
  books: { accent: '#ebc886', roof: 'gable' }, cafe: { accent: '#e39278', roof: 'mansard' },
  archive: { accent: '#a8cfd6', roof: 'hip' }, theater: { accent: '#eab8db', roof: 'pediment' },
  harbor: { accent: '#9bd0d3', roof: 'gable' }, observatory2: { accent: '#bcb2ee', roof: 'dome' },
  greenhouse: { accent: '#9bd7b6', roof: 'glass' },
};

// 生成路灯、行道树与街道小景；只放在可行走区域，不遮挡建筑。
const PROPS = (() => {
  const lamps = [], trees = [], benches = [];
  for (let x = 3.4; x < WORLD.cols - 2; x += 5.6) { for (const y of [10.7, 13.4, 22.7, 25.4, 4.0]) { if (isWalkable(x, y)) lamps.push([x + (hash(x, y) - .5) * .7, y]); } }
  for (let y = 4.0; y < WORLD.rows - 2; y += 5.6) { for (const x of [17.4, 21.6, 29.4, 33.6]) { if (isWalkable(x, y)) lamps.push([x, y + (hash(x, y) - .5) * .7]); } }
  for (let gx = 3.2; gx < WORLD.cols - 1.4; gx += 3.7) for (let gy = 3.2; gy < WORLD.rows - 1.4; gy += 3.7) {
    const x = gx + (hash(gx, gy) - .5) * 1.4, y = gy + (hash(gy + 3, gx) - .5) * 1.4;
    if (!isWalkable(x, y)) continue;
    const h = hash(gx * 3, gy * 5);
    if (h < .23) trees.push([x, y, h]); else if (h > .945) benches.push([x, y]);
  }
  for (const [x, y] of [[1.1, 6.5], [1.0, 15], [1.15, 20], [1.0, 26.8], [2.9, 4.2], [2.8, 16.5]]) trees.push([x, y, .4]);
  return { lamps: lamps.slice(0, 46), trees: trees.slice(0, 68), benches };
})();

export class MapRenderer {
  constructor(canvas, tagCanvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.tag = tagCanvas; this.tctx = tagCanvas.getContext('2d');
    this.w = 720; this.h = 500; this.zoom = FIXED_ZOOM; this.minZoom = FIXED_ZOOM; this.maxZoom = FIXED_ZOOM; this.rot = 0; this.follow = false; this.baseZoom = BASE_ZOOM; this.viewFactor = FIXED_VIEW_FACTOR;
    this.cam = { wx: 0, wy: 0, shake: 0 }; this.time = 0; this.siteHits = []; this.lastActors = []; this.particles = [];
    this.worldCache = null; this.staticView = null; this.staticKey = null; this.gridPath = null;
    // Blender 5.3 预渲染的 3D 等距街区（56×40，全真实体建筑、街灯、树木、水面与灯光）。
    this.map3d = new Image(); this.map3d.onload = () => { this.worldCache = null; }; this.map3d.src = 'assets/map/city3d.webp';
    this.rain = Array.from({ length: 360 }, (_, i) => ({ a: (i * 2.399963) % TAU, r: Math.sqrt((i * 0.6180339) % 1), ph: (i * 0.137) % 1, sp: .55 + (i % 7) * .13, len: 7 + (i % 4) * 4 }));
    this.resize(canvas.width, canvas.height);
  }
  resize(w, h) {
    w = Math.round(w); h = Math.round(h);
    const cw = Math.round(w * RS), ch = Math.round(h * RS);
    if (w === this.w && h === this.h && this.canvas.width === cw) return;
    this.w = w; this.h = h;
    this.canvas.width = cw; this.canvas.height = ch; this.tag.width = cw; this.tag.height = ch; this.staticKey = null;
    for (const ctx of [this.ctx, this.tctx]) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; }
  }
  iso(x, y) { return { x: (x - y) * TW / 2, y: (x + y) * TH / 2 }; }
  screenToWorld(sx, sy) { const dx = (sx - this.w / 2) / this.zoom, dy = (sy - this.h * .55) / this.zoom, c = Math.cos(this.rot), s = Math.sin(this.rot); return { x: dx * c + dy * s + this.cam.wx, y: -dx * s + dy * c + this.cam.wy }; }
  screenToTile(sx, sy) { const w = this.screenToWorld(sx, sy); return { x: w.x / TW + w.y / TH, y: w.y / TH - w.x / TW }; }
  worldToScreen(wx, wy) { const dx = (wx - this.cam.wx) * this.zoom, dy = (wy - this.cam.wy) * this.zoom, c = Math.cos(this.rot), s = Math.sin(this.rot); return { x: this.w / 2 + dx * c - dy * s + this.cam.shake, y: this.h * .55 + dx * s + dy * c + this.cam.shake * .6 }; }
  rotateBy(delta) { this.rot += delta; this.follow = false; }
  tileToScreen(x, y) { const p = this.iso(x, y); return this.worldToScreen(p.x, p.y); }
  clampCamera() {
    const bx = -(WORLD.rows * TW / 2) + 80, ex = WORLD.cols * TW / 2 - 80;
    this.cam.wx = clamp(this.cam.wx, bx, ex); this.cam.wy = clamp(this.cam.wy, -80, (WORLD.cols + WORLD.rows) * TH / 2 + 110);
  }
  snap(engine) { const p = engine.s.player, i = this.iso(p.x, p.y); this.cam.wx = i.x; this.cam.wy = i.y - 24; this.follow = false; this.clampCamera(); }
  setFollow(engine) { const p = engine.s.player, i = this.iso(p.x, p.y); this.cam.wx = i.x; this.cam.wy = i.y - 24; this.follow = true; this.clampCamera(); }
  panBy(dx, dy) { const c = Math.cos(this.rot), s = Math.sin(this.rot); this.cam.wx -= (dx * c + dy * s) / this.zoom; this.cam.wy -= (-dx * s + dy * c) / this.zoom; this.follow = false; this.clampCamera(); }
  zoomAt() { return false; } // v2.4：锁定 57% 视野，不再允许放大缩小
  setView(zoom, camX, camY) { this.zoom = FIXED_ZOOM; this.cam.wx = camX; this.cam.wy = camY; this.follow = false; this.clampCamera(); }
  updateCamera(engine, dt) {
    // 视角跟随：开启后每帧平滑追踪玩家；拖动地图会切回自由视角，技能/搜寻/饮食/交谈不会关闭跟随。
    if (this.cam.shake > .06) this.cam.shake *= Math.exp(-dt * 7); else this.cam.shake = 0;
    if (this.follow && engine && engine.s && engine.s.player) {
      const p = engine.s.player, i = this.iso(p.x, p.y), k = 1 - Math.exp(-dt * 9.5);
      this.cam.wx += (i.x - this.cam.wx) * k; this.cam.wy += ((i.y - 24) - this.cam.wy) * k;
    }
    this.clampCamera(); this.time += dt;
  }
  addDissolve(x, y, tint = '#bfeaff') { for (let i = 0; i < 54; i++) { const a = Math.random() * TAU, sp = .15 + Math.random() * .9; this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 1.3 + Math.random() * 1.3, size: 1.2 + Math.random() * 2.4, tint, lift: 8 + Math.random() * 22 }); } }
  addSpark(x, y, tint = '#ffe2a3', n = 18) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = .12 + Math.random() * .5; this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: .7 + Math.random() * .8, size: 1 + Math.random() * 2, tint, lift: 4 + Math.random() * 18 }); } }
  updateParticles(dt) { for (const p of this.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.lift += (p.vy > .15 ? 18 : 9) * dt; } this.particles = this.particles.filter(p => p.life < p.max); }

  buildWorldCache(engine) {
    const img = this.map3d;
    if (img && img.complete && img.naturalWidth > 0) {
      // 与 Blender 正交相机严格对位：ortho_scale=68 → 世界宽 17√3·√2·68≈2831.2，高 1769.5。
      // Blender 相机从 +X+Y 看向中心，渲染图里 tile 的 +x 朝左；JS 等距 tile 的 +x 朝右，因此必须水平翻转后才是同一坐标系。
      // 源图分辨率只决定采样密度（8192×5120 → 2.89 source px / world unit），世界尺寸恒定，点击/寻路/建筑占地才能精确对齐。
      const worldW = 17 * Math.sqrt(3) * Math.SQRT2 * 68, worldH = worldW * 3200 / 5120;
      // 性能：不再每帧把 8192×5120 原图缩到视口；一次性预翻转并降到 4096×2560 作为静态贴图，
      // 固定 57% 视野下再把整帧静态场景缓存到视口像素，每帧只做一次位图拷贝。
      const texW = 4096; const texH = Math.round(worldH * texW / worldW);
      const cvs = document.createElement('canvas'); cvs.width = texW; cvs.height = texH;
      const c = cvs.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.save(); c.translate(cvs.width, 0); c.scale(-1, 1); c.drawImage(img, 0, 0, cvs.width, cvs.height); c.restore();
      const center = this.iso(WORLD.cols / 2, WORLD.rows / 2); // tile (32,23) → 渲染源图中心像素 (W/2,H/2)
      this.map3d = null; // 释放原图解码引用，仅保留已翻转的缩放贴图
      this.worldCache = { cvs, bx: center.x - worldW / 2, by: center.y - worldH / 2, bw: worldW, bh: worldH, sourcePxPerWorld: texW / worldW, flippedX: true };
      return;
    }
    // 离线画布后备（地图图源加载失败时使用）
    const bx = -(WORLD.rows * TW / 2) - 170, by = -170, bw = (WORLD.cols + WORLD.rows) * TW / 2 + 360, bh = (WORLD.cols + WORLD.rows) * TH / 2 + 460, cs = 1.25;
    const cvs = document.createElement('canvas'); cvs.width = Math.ceil(bw * cs); cvs.height = Math.ceil(bh * cs);
    const c = cvs.getContext('2d'); c.setTransform(cs, 0, 0, cs, 0, 0); c.translate(-bx, -by);
    // 1) 地面：先铺满整块深青苔石，再画运河与广场。
    this.drawGround(c);
    this.drawCanal(c);
    this.drawTramLines(c);
    // 2) 建筑，按 y+x 深度排序。
    for (const s of [...SITE_DATA].sort((a, b) => (a.x0 + a.y0) - (b.x0 + b.y0))) this.drawBuilding(c, s, engine, true, false);
    // 3) 小景：长椅、路灯、行道树。
    for (const [x, y] of PROPS.benches) this.drawBench(c, x, y);
    for (const [x, y] of PROPS.lamps) this.drawLamp(c, x, y, true);
    for (const [x, y, h] of PROPS.trees) this.drawTree(c, x, y, h);
    // 4) 画布笔触：沿街稀疏散落的暖色与青色干刷，削弱几何感。
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 260; i++) { const x = -900 + hash(i, 3) * 2500, y = -20 + hash(i, 5) * 1150, len = 6 + hash(i, 7) * 26; c.strokeStyle = i % 3 ? `rgba(90,170,170,${.025 + hash(i, 8) * .035})` : `rgba(245,190,110,${.02 + hash(i, 9) * .035})`; c.lineWidth = 2 + hash(i, 4) * 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + (hash(i, 6) - .5) * 4); c.stroke(); }
    c.restore();
    this.worldCache = { cvs, bx, by, bw, bh };
  }
  drawGround(ctx) {
    for (let sum = 0; sum <= WORLD.cols + WORLD.rows - 2; sum++) {
      for (let x = Math.max(0, sum - (WORLD.rows - 1)); x <= Math.min(WORLD.cols - 1, sum); x++) this.drawTile(ctx, x, sum - x);
    }
    // 城市外缘渐隐，不留生硬方形边界。
    const c = this.iso(WORLD.cols / 2, WORLD.rows / 2);
    const edge = ctx.createRadialGradient(c.x, c.y, 380, c.x, c.y, 1180); edge.addColorStop(0, 'rgba(4,15,20,0)'); edge.addColorStop(.8, 'rgba(4,15,20,.24)'); edge.addColorStop(1, 'rgba(3,11,15,.82)');
    ctx.save(); ctx.fillStyle = edge; ctx.fillRect(-1500, -300, 3100, 1700); ctx.restore();
  }
  drawTile(ctx, x, y) {
    const a = this.iso(x, y), b = this.iso(x + 1, y), c = this.iso(x + 1, y + 1), d = this.iso(x, y + 1), h = hash(x, y), h2 = hash(x + 31, y - 11);
    const road = y === 11 || y === 12 || y === 23 || y === 24 || x === 19 || x === 20 || x === 31 || x === 32;
    const plaza = (x >= 17 && x <= 22 && y >= 25 && y <= 28) || (x >= 7 && x <= 12 && y >= 8 && y <= 9) || (x >= 17 && x <= 23 && y >= 15 && y <= 17) || (x >= 28 && x <= 35 && y >= 11 && y <= 12);
    let col;
    if (plaza) col = h > .55 ? '#45453d' : h > .2 ? '#3c403b' : '#363d3a';
    else if (road) col = h > .5 ? '#24363b' : '#203238';
    else col = h > .6 ? '#234246' : h > .25 ? '#1f3d41' : '#1c383c';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    // 手绘石板：横向与斜向短笔触
    if (h2 > .34) {
      const p = this.iso(x + .16 + h * .36, y + .14 + h2 * .3);
      ctx.strokeStyle = h > .5 ? 'rgba(205,195,160,.12)' : 'rgba(140,195,190,.12)'; ctx.lineWidth = .85;
      ctx.beginPath(); ctx.moveTo(p.x - 7, p.y - 1); ctx.quadraticCurveTo(p.x - 1, p.y + 2, p.x + 6, p.y + 4); ctx.stroke();
      if (h > .52) { ctx.beginPath(); ctx.moveTo(p.x - 3, p.y + 4); ctx.lineTo(p.x + 8, p.y - 1); ctx.stroke(); }
    }
    if (plaza && (x * 3 + y * 5) % 4 === 0) {
      const p = this.iso(x + .5, y + .5); ctx.strokeStyle = 'rgba(230,196,128,.22)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, TAU); ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 8; i++) { const a2 = i * Math.PI / 4; ctx.moveTo(p.x + Math.cos(a2) * 7, p.y + Math.sin(a2) * 3.5); ctx.lineTo(p.x + Math.cos(a2) * 16, p.y + Math.sin(a2) * 8); } ctx.stroke();
    }
    if (road && h2 < .12 && (x + y) % 3 === 0) { ctx.strokeStyle = 'rgba(226,198,140,.16)'; ctx.lineWidth = 1; ctx.setLineDash([8, 9]); ctx.beginPath(); ctx.moveTo(a.x * .3 + c.x * .7, a.y * .3 + c.y * .7); ctx.lineTo(b.x * .3 + d.x * .7, b.y * .3 + d.y * .7); ctx.stroke(); ctx.setLineDash([]); }
    if (h2 < .095) {
      const p = this.iso(x + .5, y + .55), rx = 13 + h * 10, ry = 4 + h2 * 9;
      const pg = ctx.createRadialGradient(p.x - rx * .2, p.y, 1, p.x, p.y, rx); pg.addColorStop(0, 'rgba(230,190,120,.24)'); pg.addColorStop(.45, 'rgba(98,171,186,.2)'); pg.addColorStop(1, 'rgba(52,116,130,0)');
      ctx.save(); ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, -.15, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(245,221,167,.22)'; ctx.lineWidth = .9; ctx.beginPath(); ctx.ellipse(p.x - 2, p.y - 1, rx * .55, ry * .4, -.15, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
  drawCanal(ctx) {
    const y0 = 1.2, y1 = WORLD.rows - 1.6;
    const edge = [], inner = [];
    for (let i = 0; i <= 20; i++) { const y = lerp(y0, y1, i / 20), wob = Math.sin(y * .65) * .28 + Math.sin(y * 1.9) * .1; edge.push(this.iso(2.45 + wob, y)); inner.push(this.iso(2.03 + wob, y)); }
    const p1 = this.iso(0.02, y1), p2 = this.iso(0.02, y0);
    const water = [...edge, p1, p2]; ctx.save(); poly(ctx, water);
    const wg = ctx.createLinearGradient(0, this.iso(0, y0).y, 0, this.iso(0, y1).y); wg.addColorStop(0, '#174452'); wg.addColorStop(.45, '#0e3140'); wg.addColorStop(1, '#0a2633'); ctx.fillStyle = wg; ctx.fill();
    ctx.clip();
    for (let i = 0; i < 70; i++) { const y = y0 + hash(i, 2) * (y1 - y0), x = .3 + hash(i, 4) * 1.8, p = this.iso(x, y), l = 8 + hash(i, 6) * 25; ctx.strokeStyle = i % 4 === 0 ? `rgba(244,211,148,${.12 + hash(i, 7) * .18})` : `rgba(151,225,229,${.12 + hash(i, 8) * .2})`; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(p.x - l / 2, p.y); ctx.quadraticCurveTo(p.x, p.y + 3, p.x + l / 2, p.y - 1); ctx.stroke(); }
    ctx.restore();
    // 石质堤岸
    ctx.strokeStyle = '#85765d'; ctx.lineWidth = 4; ctx.beginPath(); edge.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,223,171,.36)'; ctx.lineWidth = 1.2; ctx.beginPath(); inner.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    // 两座石桥连接主路
    for (const by of [11.1, 23.1]) {
      const pts = [this.iso(0.2, by), this.iso(3.15, by), this.iso(3.15, by + 1.9), this.iso(0.2, by + 1.9)];
      ctx.save(); poly(ctx, pts); ctx.fillStyle = '#3a4545'; ctx.fill(); ctx.strokeStyle = '#ab9165'; ctx.lineWidth = 1.5; ctx.stroke();
      for (let k = 0; k < 2; k++) { const yy = by + .35 + k * 1.25; const a = this.iso(.2, yy), b = this.iso(3.1, yy); ctx.strokeStyle = 'rgba(222,194,138,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.restore();
    }
  }
  drawTramLines(ctx) {
    for (const y of [11.55, 12.15, 23.55, 24.15]) {
      const a = this.iso(2.6, y), b = this.iso(WORLD.cols - .4, y);
      ctx.strokeStyle = 'rgba(196,178,133,.24)'; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (const x of [19.55, 20.15, 31.55, 32.15]) { const a = this.iso(x, 3.0), b = this.iso(x, WORLD.rows - .6); ctx.strokeStyle = 'rgba(196,178,133,.2)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }

  drawBuilding(ctx, site, engine, night, drawLabel = true) {
    const p00 = this.iso(site.x0, site.y0), p10 = this.iso(site.x1 + 1, site.y0), p11 = this.iso(site.x1 + 1, site.y1 + 1), p01 = this.iso(site.x0, site.y1 + 1);
    const H = site.h * HUNIT, top = p => ({ x: p.x, y: p.y - H }), t00 = top(p00), t10 = top(p10), t11 = top(p11), t01 = top(p01);
    const deco = BUILDING_DECOR[site.id] || { accent: '#e4bf80', roof: 'gable' }, accent = deco.accent, st = engine.siteState(site.id), ready = st.nextReadyAt <= engine.s.now, revealed = st.revealed || st.charged || engine.s.now < engine.s.revealedSitesUntil;
    // 落地阴影与暖光
    ctx.save(); ctx.fillStyle = 'rgba(1,7,11,.46)'; poly(ctx, [p01, p11, { x: p11.x + 36, y: p11.y + 13 }, { x: p01.x + 30, y: p01.y + 18 }]); ctx.fill(); ctx.restore();
    const halo = ctx.createRadialGradient(p11.x, p11.y, 5, p11.x, p11.y, 130); halo.addColorStop(0, 'rgba(255,196,108,.16)'); halo.addColorStop(1, 'rgba(255,196,108,0)'); ctx.save(); ctx.fillStyle = halo; ctx.beginPath(); ctx.ellipse(p11.x - 10, p11.y - 8, 130, 64, -.25, 0, TAU); ctx.fill(); ctx.restore();
    // 两侧墙体与渐变阴影
    const leftCol = shade(site.tone, .65), rightCol = shade(site.tone, 1.04);
    poly(ctx, [t01, t11, p11, p01]); ctx.fillStyle = leftCol; ctx.fill(); ctx.strokeStyle = 'rgba(5,15,20,.68)'; ctx.lineWidth = 1; ctx.stroke();
    poly(ctx, [t10, t11, p11, p10]); ctx.fillStyle = rightCol; ctx.fill(); ctx.stroke();
    // 石墙底部暗部与檐口亮线
    ctx.save(); poly(ctx, [t01, t11, p11, p01]); ctx.clip(); const lg = ctx.createLinearGradient(0, p01.y - 95, 0, p11.y); lg.addColorStop(0, 'rgba(5,17,24,0)'); lg.addColorStop(1, 'rgba(3,12,18,.62)'); ctx.fillStyle = lg; ctx.fillRect(p01.x - 150, p11.y - 190, 480, 250); ctx.restore();
    ctx.save(); poly(ctx, [t10, t11, p11, p10]); ctx.clip(); const rg = ctx.createLinearGradient(0, p10.y - 95, 0, p11.y); rg.addColorStop(0, 'rgba(255,224,164,.05)'); rg.addColorStop(1, 'rgba(3,12,18,.46)'); ctx.fillStyle = rg; ctx.fillRect(p10.x - 80, p11.y - 190, 420, 250); ctx.restore();
    // 石缝横纹
    ctx.save(); ctx.globalAlpha = .14; ctx.strokeStyle = '#cdd1be'; ctx.lineWidth = .7;
    for (let k = 1; k < 6; k++) { const v = k / 6; const a = quadPt(t01, t11, p01, p11, 0, v), b = quadPt(t10, t11, p10, p11, 1, v); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(t11.x, lerp(t11.y, p11.y, v)); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.restore();
    // 窗格
    const floors = Math.max(2, Math.round(site.h * 1.18)), colsL = Math.max(2, Math.round((site.y1 - site.y0 + 1) * 1.55)), colsR = Math.max(2, Math.round((site.x1 - site.x0 + 1) * 1.55));
    const winQuad = (tl, tr, bl, br, u0, u1, v0, v1, fill, stroke) => { const q = [quadPt(tl, tr, bl, br, u0, v0), quadPt(tl, tr, bl, br, u1, v0), quadPt(tl, tr, bl, br, u1, v1), quadPt(tl, tr, bl, br, u0, v1)]; poly(ctx, q); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = .8; ctx.stroke(); } return q; };
    for (let f = 0; f < floors; f++) {
      const v0 = .1 + f * (.79 / floors), v1 = v0 + (.54 / floors);
      for (let c = 0; c < colsL; c++) {
        const u0 = .14 + c * (.72 / colsL), u1 = u0 + .49 / colsL, lit = hash(c + 11, f + site.x0 * 7) < .62;
        const q = winQuad(t01, t11, p01, p11, u0, u1, v0, v1, lit ? '#efbd68' : '#0b1c25', lit ? 'rgba(255,230,164,.72)' : 'rgba(131,163,162,.38)');
        const mid = quadPt(t01, t11, p01, p11, (u0 + u1) / 2, (v0 + v1) / 2); this.windowDetail(ctx, q, mid, lit);
      }
      for (let c = 0; c < colsR; c++) {
        const u0 = .14 + c * (.72 / colsR), u1 = u0 + .49 / colsR, lit = hash(c + 41, f + site.y0 * 3) < .68;
        const q = winQuad(t10, t11, p10, p11, u0, u1, v0, v1, lit ? '#f5c873' : '#0d222c', lit ? 'rgba(255,235,178,.76)' : 'rgba(135,170,169,.42)');
        const mid = quadPt(t10, t11, p10, p11, (u0 + u1) / 2, (v0 + v1) / 2); this.windowDetail(ctx, q, mid, lit);
      }
      // 阳台铁艺与腰线
      if (f === 1 || (f === 0 && site.h > 3.2)) {
        for (let c = 0; c < colsR; c++) {
          const u0 = .11 + c * (.74 / colsR), u1 = u0 + .56 / colsR, qb = quadPt(t10, t11, p10, p11, u0, v1 + .012), qe = quadPt(t10, t11, p10, p11, u1, v1 + .012);
          ctx.strokeStyle = 'rgba(226,196,138,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(qb.x, qb.y + 6); ctx.lineTo(qe.x, qe.y + 6); ctx.stroke();
          for (let k = 0; k <= 5; k++) { const uu = lerp(u0, u1, k / 5), pp = quadPt(t10, t11, p10, p11, uu, v1 + .012); ctx.beginPath(); ctx.moveTo(pp.x, pp.y); ctx.lineTo(pp.x, pp.y + 6); ctx.stroke(); }
        }
      }
      const vv = clamp(.03 + (f + 1) * (.88 / floors), 0, 1), a = quadPt(t01, t11, p01, p11, 0, vv), b = quadPt(t10, t11, p10, p11, 1, vv);
      ctx.strokeStyle = 'rgba(8,19,25,.4)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(t11.x, lerp(t11.y, p11.y, vv)); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // 一层：门廊、暖帘/遮阳棚
    const dw = quadPt(t10, t11, p10, p11, .39, .83), dw2 = quadPt(t10, t11, p10, p11, .58, .83), dtR = quadPt(t10, t11, p10, p11, .58, .58), dtL = quadPt(t10, t11, p10, p11, .39, .58);
    poly(ctx, [dtL, dtR, dw2, dw]); ctx.fillStyle = 'rgba(255,205,128,.24)'; ctx.fill(); ctx.strokeStyle = 'rgba(248,213,150,.7)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.save(); poly(ctx, [t10, t11, p10, p11]); ctx.clip();
    for (let k = 0; k < 5; k++) {
      const u0 = .08 + k * .07, u1 = u0 + .07, a = quadPt(t10, t11, p10, p11, u0, .68), b = quadPt(t10, t11, p10, p11, u1, .68), c = quadPt(t10, t11, p10, p11, u1, .74), d = quadPt(t10, t11, p10, p11, u0, .74);
      poly(ctx, [a, b, c, d]); ctx.fillStyle = k % 2 ? shade(accent, .72) : accent; ctx.globalAlpha = .85; ctx.fill();
    }
    ctx.restore();
    // 屋顶
    const roofCol = site.roof;
    if (deco.roof === 'glass') {
      poly(ctx, [t00, t10, t11, t01]); ctx.fillStyle = 'rgba(95,162,155,.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(224,244,220,.64)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(231,248,226,.38)'; ctx.lineWidth = .9; for (let k = 1; k < 5; k++) { const u = k / 5; ctx.beginPath(); const a = quadPt(t00, t10, t01, t11, u, 0), b = quadPt(t00, t10, t01, t11, u, 1); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      const a0 = quadPt(t00, t10, t01, t11, 0, .5), a1 = quadPt(t00, t10, t01, t11, 1, .5); ctx.strokeStyle = 'rgba(250,236,199,.36)'; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke();
      ctx.fillStyle = 'rgba(255,219,160,.25)'; const mp = this.iso((site.x0 + site.x1 + 1) / 2, (site.y0 + site.y1 + 1) / 2); ctx.beginPath(); ctx.ellipse(mp.x, mp.y - H, 30, 12, 0, 0, TAU); ctx.fill();
    } else {
      poly(ctx, [t00, t10, t11, t01]); ctx.fillStyle = roofCol; ctx.fill(); ctx.strokeStyle = 'rgba(224,190,128,.62)'; ctx.lineWidth = 1.5; ctx.stroke();
      // 复折屋顶第二层与屋脊装饰
      const mx = (t00.x + t10.x + t11.x + t01.x) / 4, my = (t00.y + t10.y + t11.y + t01.y) / 4, lift = site.h > 3.4 ? 25 : 15;
      const inset = k => ({ x: lerp(mx, k.x, .62), y: lerp(my, k.y, .62) - lift });
      const r00 = inset(t00), r10 = inset(t10), r11 = inset(t11), r01 = inset(t01);
      poly(ctx, [r00, r10, r11, r01]); ctx.fillStyle = shade(roofCol, 1.0); ctx.fill(); ctx.strokeStyle = 'rgba(236,204,145,.5)'; ctx.lineWidth = 1.1; ctx.stroke();
      for (const [a, b] of [[t00, r00], [t10, r10], [t11, r11], [t01, r01]]) { ctx.strokeStyle = 'rgba(10,23,30,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(247,221,170,.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r00.x, r00.y); ctx.lineTo(r11.x, r11.y); ctx.moveTo(r10.x, r10.y); ctx.lineTo(r01.x, r01.y); ctx.stroke();
      // 老虎窗：在顶面中部放两扇小天窗
      for (const u of [.3, .68]) { const wp = quadPt(r00, r10, r01, r11, u, .45); ctx.fillStyle = '#f1c372'; poly(ctx, [wp, { x: wp.x + 15, y: wp.y + 3 }, { x: wp.x + 15, y: wp.y + 12 }, { x: wp.x, y: wp.y + 9 }]); ctx.fill(); ctx.strokeStyle = 'rgba(240,220,176,.54)'; ctx.lineWidth = 1; ctx.stroke(); }
      // 烟囱
      const ch = { x: r00.x + 12, y: r00.y + 4 }; ctx.fillStyle = '#604d46'; ctx.fillRect(ch.x - 5, ch.y - 14, 10, 17); ctx.fillStyle = '#2d2a2b'; ctx.fillRect(ch.x - 7, ch.y - 17, 14, 4);
    }
    // 特殊建筑特征
    if (site.id === 'clocktower') {
      const c = quadPt(t10, t11, p10, p11, .5, .2); ctx.save(); ctx.translate(c.x, c.y); ctx.scale(.86, 1);
      ctx.fillStyle = '#f8eac2'; ctx.strokeStyle = '#d2a961'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#253037'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(this.time * .16) * 8, Math.sin(this.time * .16) * 8); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-1.2 + this.time * .035) * 6, Math.sin(-1.2 + this.time * .035) * 6); ctx.stroke(); ctx.fillStyle = '#c9a15e'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, TAU); ctx.fill(); ctx.restore();
      const apex = { x: (t00.x + t11.x) / 2, y: Math.min(t00.y, t10.y) - 50 };
      poly(ctx, [{ x: apex.x, y: apex.y }, { x: t11.x + 2, y: t11.y - 8 }, { x: (t10.x + t11.x) / 2, y: (t10.y + t11.y) / 2 - 12 }]); ctx.fillStyle = '#1d2a35'; ctx.fill(); ctx.strokeStyle = '#c8a567'; ctx.lineWidth = 1.2; ctx.stroke();
      poly(ctx, [{ x: apex.x, y: apex.y }, { x: t01.x - 2, y: t01.y - 8 }, { x: (t01.x + t11.x) / 2, y: (t01.y + t11.y) / 2 - 12 }]); ctx.fillStyle = '#2a3641'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e2bb76'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(apex.x, apex.y); ctx.lineTo(apex.x, apex.y - 22); ctx.moveTo(apex.x - 8, apex.y - 14); ctx.lineTo(apex.x + 8, apex.y - 14); ctx.stroke();
      const gl = ctx.createRadialGradient(apex.x, apex.y - 22, 1, apex.x, apex.y - 22, 20); gl.addColorStop(0, 'rgba(255,223,154,.5)'); gl.addColorStop(1, 'rgba(255,223,154,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(apex.x, apex.y - 22, 20, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe2a6'; ctx.beginPath(); ctx.arc(apex.x, apex.y - 22, 3, 0, TAU); ctx.fill();
    } else if (deco.roof === 'dome') {
      const c = { x: (t00.x + t10.x + t11.x + t01.x) / 4, y: (t00.y + t10.y + t11.y + t01.y) / 4 - 18 };
      ctx.fillStyle = '#3d4c6a'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 33, 32, 0, Math.PI, TAU); ctx.lineTo(c.x + 33, c.y + 5); ctx.lineTo(c.x - 33, c.y + 5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(227,198,139,.64)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(c.x, c.y, 33, 11, 0, 0, Math.PI); ctx.stroke(); ctx.strokeStyle = '#d5b782'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(c.x + 3, c.y - 12); ctx.lineTo(c.x + 26, c.y - 27); ctx.stroke(); ctx.fillStyle = '#f1d8a2'; ctx.beginPath(); ctx.arc(c.x, c.y - 33, 3.2, 0, TAU); ctx.fill();
    } else if (deco.roof === 'pediment') {
      const a = { x: (t00.x + t01.x) / 2, y: (t00.y + t01.y) / 2 - 24 }, b = t00, c2 = t10, d = t11;
      // 三角山花贴在屋顶前侧
      const g0 = { x: t00.x, y: t00.y + 3 }, g1 = { x: (t00.x + t11.x) / 2, y: t00.y - 26 }, g2 = { x: t11.x, y: t11.y + 1 };
      poly(ctx, [g0, g1, g2]); ctx.fillStyle = shade(roofCol, 1.24); ctx.fill(); ctx.strokeStyle = 'rgba(240,209,153,.7)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = 'rgba(248,209,139,.72)'; ctx.beginPath(); ctx.arc((g0.x + g1.x + g2.x) / 3, (g0.y + g1.y + g2.y) / 3, 4.2, 0, TAU); ctx.fill();
    } else if (deco.roof === 'antenna') {
      const p = { x: (t00.x + t10.x + t11.x + t01.x) / 4, y: (t00.y + t10.y + t11.y + t01.y) / 4 };
      ctx.strokeStyle = '#a9bac2'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 42); ctx.moveTo(p.x - 10, p.y - 24); ctx.lineTo(p.x + 10, p.y - 24); ctx.moveTo(p.x - 7, p.y - 33); ctx.lineTo(p.x + 7, p.y - 33); ctx.stroke();
      const rgb = .5 + .5 * Math.sin(this.time * 3.2); ctx.fillStyle = `rgba(248,125,111,${.5 + rgb * .5})`; ctx.beginPath(); ctx.arc(p.x, p.y - 44, 3.2, 0, TAU); ctx.fill();
    } else if (deco.roof === 'mansard') {
      // 孟莎式折线屋面的铜绿脊饰
      const c = { x: (t00.x + t10.x + t11.x + t01.x) / 4, y: (t00.y + t10.y + t11.y + t01.y) / 4 - 20 };
      ctx.fillStyle = '#8d805c'; ctx.fillRect(c.x - 12, c.y - 8, 24, 8); ctx.fillStyle = '#d8bf89'; ctx.fillRect(c.x - 16, c.y - 12, 32, 4);
    }
    // 底部檐口线与发光门灯
    ctx.strokeStyle = 'rgba(218,190,134,.38)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(p01.x, p01.y - 2); ctx.lineTo(p11.x, p11.y - 2); ctx.lineTo(p10.x, p10.y - 2); ctx.stroke();
    if (drawLabel) this.drawSiteLabel(ctx, site, engine, night);
  }
  windowDetail(ctx, q, mid, lit) {
    if (lit) { ctx.save(); ctx.globalAlpha = .62; ctx.fillStyle = '#fff2c6'; ctx.beginPath(); ctx.ellipse(mid.x - 1, mid.y, 2.4, 3.8, -.1, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle = 'rgba(9,24,31,.62)'; ctx.lineWidth = .85; ctx.beginPath(); ctx.moveTo(mid.x, (q[0].y + q[1].y) / 2); ctx.lineTo(mid.x, (q[2].y + q[3].y) / 2); ctx.moveTo((q[0].x + q[3].x) / 2, (q[0].y + q[3].y) / 2); ctx.lineTo((q[1].x + q[2].x) / 2, (q[1].y + q[2].y) / 2); ctx.stroke();
  }
  drawSiteLabel(ctx, site, engine, night) {
    const p00 = this.iso(site.x0, site.y0), p10 = this.iso(site.x1 + 1, site.y0), p11 = this.iso(site.x1 + 1, site.y1 + 1), p01 = this.iso(site.x0, site.y1 + 1);
    const H = site.h * HUNIT, topY = Math.min(p00.y - H, p10.y - H, p01.y - H, p11.y - H);
    const cw = { x: (p00.x + p11.x) / 2, y: topY - (site.id === 'clocktower' ? 82 : site.id === 'observatory2' ? 68 : 25) };
    const sc = this.worldToScreen(cw.x, cw.y), st = engine.siteState(site.id), ready = st.nextReadyAt <= engine.s.now, revealed = st.revealed || st.charged || engine.s.now < engine.s.revealedSitesUntil;
    ctx.save();
    const pulse = ready ? .78 + .22 * Math.sin(this.time * 3 + site.x0) : .35, label = (ready ? '✦ ' : '· ') + site.short;
    ctx.font = 'bold 12px "Songti SC","Noto Serif SC",SimSun,serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const tw = ctx.measureText(label).width + 24, bx = cw.x - tw / 2;
    rr(ctx, bx, cw.y - 11, tw, 23, 11.5); ctx.fillStyle = ready ? 'rgba(8,25,31,.92)' : 'rgba(9,21,26,.7)'; ctx.fill();
    ctx.strokeStyle = ready ? (revealed ? `rgba(131,235,221,${pulse})` : `rgba(240,198,124,${pulse})`) : 'rgba(137,160,157,.36)'; ctx.lineWidth = 1.25; ctx.stroke();
    ctx.fillStyle = ready ? (revealed ? '#b4f3e9' : '#f7dca6') : '#8fa3a1'; ctx.fillText(label, bx + 11, cw.y + .5); ctx.restore();
    this.siteHits.push({ id: site.id, x: sc.x, y: sc.y + 12, w: Math.max(76, tw * this.zoom), h: 34 });
  }
  drawLamp(ctx, x, y, night) {
    const p = this.iso(x, y), flick = .9 + .1 * Math.sin(this.time * 2 + x * 5 + y);
    ctx.save(); const glow = ctx.createRadialGradient(p.x, p.y - 31, 0, p.x, p.y - 31, 66); glow.addColorStop(0, `rgba(255,205,120,${night ? .34 * flick : .16})`); glow.addColorStop(.4, 'rgba(255,194,100,.1)'); glow.addColorStop(1, 'rgba(255,209,124,0)'); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y - 31, 66, 0, TAU); ctx.fill();
    // 铁艺灯柱
    ctx.strokeStyle = '#101f24'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 32); ctx.stroke(); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(p.x - 4, p.y - 27, 4, Math.PI * .2, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#d1a960'; ctx.beginPath(); ctx.arc(p.x, p.y - 34, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff1bf'; ctx.beginPath(); ctx.arc(p.x, p.y - 34, 2, 0, TAU); ctx.fill(); ctx.restore();
  }
  drawTree(ctx, x, y, hseed = .5) {
    const p = this.iso(x, y), big = .82 + hseed * .5, golden = hseed > .8;
    ctx.save(); ctx.fillStyle = 'rgba(1,8,12,.34)'; ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + 4, 19 * big, 7 * big, -.15, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2b2d29'; ctx.lineWidth = 3.5 * big; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x - 2, p.y - 15 * big, p.x + 2, p.y - 25 * big); ctx.stroke();
    const cols = golden ? ['#5d5f3c', '#787447', '#9a8a4e', '#c1a25d', '#e1c47e'] : ['#194346', '#215557', '#286362', '#32736e', '#55958a'];
    for (const [dx, dy, r, ci] of [[0, -41, 16, 0], [-11, -36, 12, 1], [11, -37, 12, 2], [1, -54, 12, 3], [-6, -46, 10, 4]]) { ctx.fillStyle = cols[ci]; ctx.beginPath(); ctx.arc(p.x + dx * big, p.y + dy * big, r * big, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(238,222,164,.2)'; ctx.beginPath(); ctx.arc(p.x - 5 * big, p.y - 53 * big, 5 * big, 0, TAU); ctx.fill(); ctx.restore();
  }
  drawBench(ctx, x, y) { const p = this.iso(x, y); ctx.save(); ctx.strokeStyle = '#182a2d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - 10, p.y - 3); ctx.lineTo(p.x + 10, p.y + 4); ctx.moveTo(p.x - 10, p.y + 2); ctx.lineTo(p.x + 10, p.y + 9); ctx.stroke(); ctx.strokeStyle = 'rgba(211,170,105,.5)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(p.x - 12, p.y - 6); ctx.lineTo(p.x + 12, p.y + 3); ctx.stroke(); ctx.restore(); }
  circleWorld(cx, cy, r, n = 64) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; pts.push(this.iso(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } return pts; }

  gridPath2D() {
    if (this.gridPath) return this.gridPath;
    const path = new Path2D(); let count = 0;
    for (let x = 0; x < WORLD.cols; x++) for (let y = 0; y < WORLD.rows; y++) {
      if (!isWalkable(x + .5, y + .5)) continue; // 只给可通行格子画线，不能走的区域不画
      count++;
      const a = this.iso(x, y), b = this.iso(x + 1, y), c = this.iso(x + 1, y + 1), d = this.iso(x, y + 1);
      path.moveTo(a.x, a.y); path.lineTo(b.x, b.y); path.lineTo(c.x, c.y); path.lineTo(d.x, d.y); path.closePath();
    }
    this.gridPath = path; this.gridTiles = count; return path;
  }
  staticKeyFor(engine) {
    let sites = '';
    const revAll = engine.s.now < (engine.s.revealedSitesUntil || 0);
    for (const site of SITE_DATA) { const st = engine.siteState(site.id); sites += (st.nextReadyAt <= engine.s.now ? '1' : '0') + ((st.revealed || st.charged || revAll) ? 'r' : '') + (engine.inStorm(siteCenter(site).x, siteCenter(site).y) ? 's' : ''); }
    return `${this.w}x${this.h}|${RS}|${this.zoom.toFixed(4)}|${this.rot.toFixed(3)}|${this.cam.wx.toFixed(1)},${this.cam.wy.toFixed(1)}|${Math.floor(engine.hour() / 2)}|${sites}`;
  }
  buildStaticView(engine) {
    const w = this.w, h = this.h, ctx = this.sctx, s = engine.s, night = engine.hour() < 6 || engine.hour() >= 20;
    ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#06171d'); bg.addColorStop(.55, '#0d262b'); bg.addColorStop(1, '#112d2d'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    const fog = ctx.createRadialGradient(w * .5, h * .2, 12, w * .5, h * .56, h * .9); fog.addColorStop(0, 'rgba(103,172,174,.11)'); fog.addColorStop(.6, 'rgba(25,65,72,.025)'); fog.addColorStop(1, 'rgba(2,10,14,0)'); ctx.fillStyle = fog; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w / 2, h * .55); ctx.rotate(this.rot); ctx.scale(this.zoom, this.zoom); ctx.translate(-this.cam.wx + this.cam.shake / this.zoom, -this.cam.wy + this.cam.shake * .6 / this.zoom);
    const wc = this.worldCache; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'; ctx.drawImage(wc.cvs, wc.bx, wc.by, wc.bw, wc.bh);
    // 3D 街区地图上的淡格线（仅可通行区域；单条 Path2D 一次描边，避免重叠加深）
    ctx.save(); ctx.strokeStyle = 'rgba(219,238,223,.17)'; ctx.lineWidth = .82; ctx.stroke(this.gridPath2D()); ctx.restore();
    // 动态站点标签（总是朝向屏幕，不随建筑缓存冻结）
    this.siteHits = []; for (const site of SITE_DATA) this.drawSiteLabel(ctx, site, engine, night);
    // 光景变化（静态缓存，按 2 小时一档更新）：黄昏/夜晚的站点与路灯暖光
    const gh = engine.hour(); const glowNight = gh >= 21 || gh < 5, glowDusk = (gh >= 17 && gh < 21) || (gh >= 5 && gh < 8);
    if (glowNight || glowDusk) {
      const ga = glowNight ? .24 : glowDusk ? (gh >= 5 && gh < 8 ? .12 : .17) : 0;
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (const site of SITE_DATA) {
        const c = this.iso((site.x0 + site.x1) / 2 + .5, (site.y0 + site.y1) / 2 + .5), flick = .86 + .14 * Math.sin(this.time * .6 + site.x0 * 1.7 + site.y0 * .9);
        const g = ctx.createRadialGradient(c.x, c.y - 8, 2, c.x, c.y - 8, 58); g.addColorStop(0, `rgba(255,199,120,${ga * flick})`); g.addColorStop(.45, `rgba(255,161,88,${ga * .36 * flick})`); g.addColorStop(1, 'rgba(255,140,70,0)');
        ctx.fillStyle = g; ctx.fillRect(c.x - 62, c.y - 70, 124, 128);
      }
      for (const l of PROPS.lamps.slice(0, 36)) {
        const c = this.iso(l[0], l[1]), flick = .82 + .18 * Math.sin(this.time * .8 + l[0] * 1.3 + l[1] * 1.9);
        const g = ctx.createRadialGradient(c.x, c.y - 30, 1, c.x, c.y - 30, 34); g.addColorStop(0, `rgba(255,213,150,${ga * 1.35 * flick})`); g.addColorStop(.5, `rgba(255,177,95,${ga * .42 * flick})`); g.addColorStop(1, 'rgba(255,150,70,0)');
        ctx.fillStyle = g; ctx.fillRect(c.x - 36, c.y - 66, 72, 74);
      }
      ctx.restore();
    }
    ctx.restore();
    // 随游戏内时间变化的 3D 街区光照（烘焙进静态缓存）
    const hr = engine.hour(); let grade = null, gradeAlpha = 0, comp = 'screen';
    if (hr >= 5 && hr < 8) { grade = [255, 156, 98]; gradeAlpha = .23 - Math.abs(hr - 6.3) * .032; comp = 'screen'; }
    else if (hr >= 8 && hr < 16.5) { grade = [160, 228, 216]; gradeAlpha = .075 - Math.abs(hr - 12) * .006; comp = 'screen'; }
    else if (hr >= 16.5 && hr < 20) { grade = hr < 18.2 ? [255, 150, 92] : [198, 118, 166]; gradeAlpha = hr < 18.2 ? .25 : .22; comp = 'screen'; }
    else { grade = [31, 54, 116]; gradeAlpha = .36; comp = 'multiply'; }
    if (grade && gradeAlpha > 0) { ctx.save(); ctx.globalCompositeOperation = comp; ctx.fillStyle = `rgba(${grade[0]},${grade[1]},${grade[2]},${Math.max(0, gradeAlpha)})`; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (hr >= 16.5 && hr < 20) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(108,72,136,${hr < 18.2 ? .10 : .22})`; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (hr < 5 || hr >= 20) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(98,132,194,.10)'; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (hr >= 5 && hr < 9 || hr >= 16.5 && hr < 20) { ctx.save(); ctx.globalCompositeOperation = 'screen'; const shaftA = .035 + .02 * Math.sin(this.time * .35); for (let k = 0; k < 3; k++) { const sx = w * (.12 + k * .28) + Math.sin(this.time * .12 + k) * 40; const gr = ctx.createLinearGradient(sx, 0, sx + 180, h); gr.addColorStop(0, `rgba(255,222,170,${shaftA})`); gr.addColorStop(.6, `rgba(255,200,140,${shaftA * .35})`); gr.addColorStop(1, 'rgba(255,200,140,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + w * .23, 0); ctx.lineTo(sx + 220 + w * .11, h); ctx.lineTo(sx - 120, h); ctx.closePath(); ctx.fill(); } ctx.restore(); }
    // 夜晚罩染与电影感暗角（静态）
    const tone = ctx.createLinearGradient(0, 0, w, h); tone.addColorStop(0, night ? 'rgba(5,14,38,.15)' : 'rgba(12,32,43,.05)'); tone.addColorStop(.52, 'rgba(14,45,55,.0)'); tone.addColorStop(1, night ? 'rgba(2,12,24,.27)' : 'rgba(5,22,28,.11)'); ctx.fillStyle = tone; ctx.fillRect(0, 0, w, h);
    const vig = ctx.createRadialGradient(w / 2, h / 2, h * .25, w / 2, h / 2, w * .8); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(1,8,12,.40)'); ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  drawBase(engine) {
    const { ctx, w, h } = this, s = engine.s;
    if (!this.worldCache) this.buildWorldCache(engine);
    const cw = this.canvas.width, ch = this.canvas.height;
    if (!this.staticView || this.staticView.width !== cw || this.staticView.height !== ch) { this.staticView = document.createElement('canvas'); this.staticView.width = cw; this.staticView.height = ch; this.sctx = this.staticView.getContext('2d', { alpha: false }); this.staticKey = null; }
    const key = this.staticKeyFor(engine);
    if (key !== this.staticKey) { this.buildStaticView(engine); this.staticKey = key; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.staticView, 0, 0);
    ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
    const storm = s.storm;
    const rShown = !(storm && storm.mega) && typeof engine.rMapRevealed === 'function' && engine.rMapRevealed();
    if (storm || rShown || (!storm && engine.revealNext() && s.nextStormSpec)) {
      ctx.save(); ctx.translate(w / 2, h * .55); ctx.rotate(this.rot); ctx.scale(this.zoom, this.zoom); ctx.translate(-this.cam.wx + this.cam.shake / this.zoom, -this.cam.wy + this.cam.shake * .6 / this.zoom);
      if (rShown) {
        const z = s.rZone, zpts = this.circleWorld(z.x, z.y, z.radius, 64), zc = this.iso(z.x, z.y);
        ctx.save(); poly(ctx, zpts); ctx.fillStyle = 'rgba(112,232,210,.13)'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(160,246,228,.94)'; ctx.shadowColor = '#75e8d3'; ctx.shadowBlur = 13; ctx.setLineDash([8, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(224,255,246,.95)'; ctx.font = 'bold 11px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('核素 R 庇护区 · 不落雨', zc.x, zc.y); ctx.restore();
      }
      if (storm) {
        const pts = this.circleWorld(storm.center.x, storm.center.y, storm.radius, 92), active = storm.phase === 'active', c = this.iso(storm.center.x, storm.center.y), mega = !!storm.mega;
        ctx.save(); poly(ctx, pts); const sof = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, storm.radius * TW * .72);
        if (mega) { sof.addColorStop(0, active ? 'rgba(204,44,48,.31)' : 'rgba(255,116,98,.12)'); sof.addColorStop(.74, active ? 'rgba(170,32,40,.19)' : 'rgba(255,110,92,.06)'); sof.addColorStop(1, active ? 'rgba(255,88,74,.32)' : 'rgba(255,130,108,.11)'); }
        else { sof.addColorStop(0, active ? 'rgba(57,155,186,.28)' : 'rgba(109,217,234,.09)'); sof.addColorStop(.77, active ? 'rgba(59,158,190,.15)' : 'rgba(109,217,234,.045)'); sof.addColorStop(1, active ? 'rgba(94,217,240,.26)' : 'rgba(109,217,234,.08)'); }
        ctx.fillStyle = sof; ctx.fill();
        ctx.lineWidth = active ? 3.8 : 2.8; ctx.strokeStyle = mega ? (active ? 'rgba(255,156,136,.98)' : 'rgba(255,168,146,.95)') : (active ? 'rgba(161,243,255,.96)' : 'rgba(135,231,244,.92)'); ctx.shadowColor = mega ? '#ff493f' : (active ? '#5ed9f7' : '#86e4f2'); ctx.shadowBlur = active ? 14 : 9; ctx.setLineDash(active ? [16, 7] : [8, 7]); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      } else {
        const spec = s.nextStormSpec, pts = this.circleWorld(spec.center.x, spec.center.y, spec.radius, 72), c = this.iso(spec.center.x, spec.center.y);
        ctx.save(); poly(ctx, pts); ctx.fillStyle = 'rgba(238,191,112,.07)'; ctx.fill(); ctx.strokeStyle = 'rgba(240,201,132,.86)'; ctx.lineWidth = 2.2; ctx.setLineDash([4, 8]); ctx.shadowColor = '#e7c080'; ctx.shadowBlur = 10; ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,229,176,.9)'; ctx.font = 'bold 11px serif'; ctx.textAlign = 'center'; ctx.fillText('演算落点', c.x, c.y); ctx.restore();
      }
      ctx.restore();
    }
    // 少量动态光尘（低成本椭圆，不再重建大渐变）
    ctx.save(); const gh = engine.hour(), pa = (gh >= 17 && gh < 21) || (gh >= 5 && gh < 8) ? .22 : .10;
    for (let i = 0; i < 16; i++) { const x = -800 + ((i * 137 + this.time * (6 + i % 4)) % 2500), yy = 40 + ((i * 73 + Math.sin(this.time * .5 + i) * 22) % 1120); ctx.fillStyle = i % 4 === 0 ? `rgba(245,204,151,${pa})` : `rgba(219,203,166,${pa * .6})`; ctx.beginPath(); ctx.ellipse(x, yy, 1.8 + i % 3, .9 + i % 2 * .5, .5, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  drawOverlay(engine, actors, dt, bubbles = []) {
    const ctx = this.tctx, w = this.w, h = this.h, s = engine.s, now = this.time;
    ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.clearRect(0, 0, w, h); ctx.textBaseline = 'middle'; this.wetBars = [];
    for (const a of actors) {
      if (!a.alive || a.sx < -60 || a.sx > w + 60 || a.sy < -80 || a.sy > h + 80) continue;
      const x = a.sx, y = a.sy;
      const k = a.scale || 1;
      if (a.isPlayer) {
        ctx.save(); ctx.strokeStyle = a.shield ? 'rgba(255,223,154,.95)' : 'rgba(130,225,222,.68)'; ctx.lineWidth = 2.1 * k; ctx.shadowColor = a.shield ? '#ffd887' : '#7de5e0'; ctx.shadowBlur = 11; ctx.beginPath(); ctx.ellipse(x, y + 1, (24 + Math.sin(now * 3) * 1.6) * k, 9.5 * k, 0, 0, TAU); ctx.stroke(); ctx.restore();
        if (a.shield) {
          ctx.save(); const cy = y - 34 * k; const gr = ctx.createRadialGradient(x, cy, 8 * k, x, cy, 48 * k); gr.addColorStop(0, 'rgba(255,222,150,.03)'); gr.addColorStop(.72, 'rgba(255,213,126,.1)'); gr.addColorStop(1, 'rgba(255,225,160,.44)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, cy, 46 * k, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,231,174,.72)'; ctx.lineWidth = 1.7 * k; ctx.stroke();
          for (let i = 0; i < 6; i++) { const ang = i / 6 * TAU + now * .3; ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * 16 * k, cy + Math.sin(ang) * 16 * k); ctx.lineTo(x + Math.cos(ang) * 44 * k, cy + Math.sin(ang) * 44 * k); ctx.strokeStyle = 'rgba(255,233,184,.22)'; ctx.lineWidth = 1; ctx.stroke(); } ctx.restore();
        }
      }
      if (!a.isPlayer && (a.umbrella || a.megaUmbrella)) {
        // 同伴自备/共享平衡伞：与玩家相同的金色庇护罩，伞下不累积回溯、不扣健康。
        ctx.save(); const cy = y - 34 * k, gr = ctx.createRadialGradient(x, cy, 5 * k, x, cy, 37 * k); gr.addColorStop(0, 'rgba(255,226,162,.03)'); gr.addColorStop(.72, 'rgba(255,208,128,.10)'); gr.addColorStop(1, a.megaUmbrella ? 'rgba(255,184,150,.42)' : 'rgba(255,225,160,.4)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, cy, 36 * k, 0, TAU); ctx.fill(); ctx.strokeStyle = a.megaUmbrella ? 'rgba(255,206,188,.8)' : 'rgba(255,231,174,.76)'; ctx.lineWidth = 1.6 * k; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, cy - 2 * k, 22 * k, Math.PI * 1.04, Math.PI * 1.96); ctx.strokeStyle = a.megaUmbrella ? 'rgba(255,220,200,.92)' : 'rgba(255,240,200,.92)'; ctx.lineWidth = 2.6 * k; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, cy - 24 * k); ctx.lineTo(x, cy - 37 * k); ctx.strokeStyle = 'rgba(255,232,184,.75)'; ctx.lineWidth = 1.4 * k; ctx.stroke(); ctx.restore();
      }
      if (a.inStorm && !a.protected) { ctx.save(); ctx.strokeStyle = 'rgba(255,128,118,.8)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x, y + 1, 20 * k, 7.8 * k, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    }
    for (const a of actors) {
      if (!a.alive || a.sx < -45 || a.sx > w + 45 || a.sy < 10 || a.sy > h + 85) continue;
      const labelY = a.sy - a.height - 10, name = a.name;
      ctx.font = `${a.isPlayer ? 'bold ' : ''}12px "Songti SC","Noto Serif SC",SimSun,serif`;
      const tw = Math.max(39, ctx.measureText(name).width + 19), bx = clamp(a.sx - tw / 2, 5, w - tw - 5), by = Math.max(6, labelY - 10);
      rr(ctx, bx, by, tw, 20, 10); ctx.fillStyle = a.isPlayer ? 'rgba(22,55,55,.95)' : 'rgba(7,23,29,.85)'; ctx.fill(); ctx.strokeStyle = a.isPlayer ? 'rgba(147,237,223,.94)' : (a.npc?.fleeing ? 'rgba(126,226,237,.9)' : 'rgba(191,165,111,.44)'); ctx.lineWidth = a.isPlayer ? 1.2 : 1; ctx.stroke();
      ctx.fillStyle = a.isPlayer ? '#f7e7c2' : a.npc?.rProtected ? '#b8f4e8' : '#dcdbc9'; ctx.textAlign = 'center'; ctx.fillText(name, bx + tw / 2, by + 10.5);
      const npc = a.npc, stormNow = s.storm;
      // v1.0.1：被雨淋时，名字上方出现回溯值进度条——玩家与同伴统一显示（玩家此前缺失）。
      const playerRained = a.isPlayer && stormNow && stormNow.phase === 'active' && s.player.inStorm && !a.protected;
      const showWetBar = playerRained || (npc && npc.status === 'alive' && (npc.wetness > 1 || npc.fleeing || npc.rProtected));
      if (showWetBar) {
        const wet = a.isPlayer ? s.player.wetness : npc.wetness;
        const barX = bx + 5, barY = by - 7, barW = Math.max(24, tw - 10), barH = 5;
        rr(ctx, barX, barY, barW, barH, 2.5); ctx.fillStyle = 'rgba(3,13,18,.9)'; ctx.fill(); ctx.strokeStyle = a.isPlayer ? 'rgba(255,190,142,.55)' : 'rgba(233,200,144,.36)'; ctx.lineWidth = .8; ctx.stroke();
        const fillCol = playerRained ? '#ff9d73' : (npc.rProtected ? '#90eddb' : '#f0b46C');
        const fillW = Math.max(2, barW * clamp(wet / 100, 0, 1));
        rr(ctx, barX, barY, fillW, barH, 2.5); ctx.fillStyle = fillCol; ctx.fill();
        this.wetBars.push({ id: a.isPlayer ? 'player' : npc.id, isPlayer: !!a.isPlayer, wetness: Math.round(wet), x: barX, y: barY, w: barW, h: barH, nameTop: by, nameBottom: by + 20 });
        if (npc && npc.rProtected) { ctx.fillStyle = '#9bf0e0'; ctx.font = '10px serif'; ctx.textAlign = 'left'; ctx.fillText('R 庇护', a.sx + 18, by - 9); } else if (npc && npc.fleeing) { ctx.fillStyle = '#9ee9f3'; ctx.font = '10px serif'; ctx.textAlign = 'left'; ctx.fillText('避雨中', a.sx + 18, by - 9); }
      }
    }
    // 卡戎「摆渡人」：被暴雨回溯者掉落的剩余物资，在雨幕中高亮显示；走近即拾取，其他角色也可捡走。
    if (s.drops && s.drops.length) {
      for (const d of s.drops) {
        const p = this.tileToScreen(d.x, d.y), pulse = .5 + .5 * Math.sin(now * 4 + d.id * 1.7), lift = 30 + pulse * 5;
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        const gr = ctx.createRadialGradient(p.x, p.y - 10, 2, p.x, p.y - 10, 48 + pulse * 10); gr.addColorStop(0, 'rgba(255,232,160,.92)'); gr.addColorStop(.35, 'rgba(255,201,105,.42)'); gr.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y - 10, 48 + pulse * 10, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over'; ctx.translate(p.x, p.y - lift); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#ffe6a8'; ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 18; ctx.fillRect(-8, -8, 16, 16); ctx.strokeStyle = '#fff7df'; ctx.lineWidth = 2; ctx.strokeRect(-8, -8, 16, 16); ctx.restore();
        ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 12px "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#fff1c9'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 5; ctx.fillText(d.permanent ? '遗物 · 永久留存' : `遗物 · ${Math.ceil(Math.max(0, d.until - s.now) / 60)} 小时`, p.x, p.y + 16); ctx.restore();
      }
    }
    const st = s.storm;
    if (st && st.phase === 'active') {
      ctx.save(); ctx.lineCap = 'round';
      for (const d of this.rain) {
        const pr = d.r * st.radius, px = st.center.x + Math.cos(d.a) * pr, py = st.center.y + Math.sin(d.a) * pr, p = this.tileToScreen(px, py);
        if (p.x < -50 || p.x > w + 50 || p.y < -40 || p.y > h + 190) continue;
        // v2.4.1：局内所有暴雨也改为从下往上（雨滴从地面升起、飘向天空，与主界面一致）
        const ph = (d.ph + now * d.sp) % 1, rise = ph * 190, alpha = Math.sin(ph * Math.PI) * .68;
        const bx = p.x + rise * .12, by = p.y - rise, tx = bx + d.len * .12, ty = by - d.len;
        ctx.strokeStyle = st.mega ? `rgba(255,158,142,${alpha})` : `rgba(174,239,250,${alpha})`; ctx.lineWidth = st.mega ? 1.7 : 1.35; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
        if (ph < .12) { const k = 1 - ph / .12; ctx.fillStyle = st.mega ? `rgba(255,210,190,${k * .5})` : `rgba(218,248,255,${k * .45})`; ctx.beginPath(); ctx.ellipse(bx, p.y + 2, 5 + k * 16, 1.5 + k * 3.5, 0, 0, TAU); ctx.fill(); }
      }
      if (Math.sin(now * 1.3) > .996) { ctx.fillStyle = st.mega ? 'rgba(255,150,130,.10)' : 'rgba(185,238,250,.11)'; ctx.fillRect(0, 0, w, h); }
      ctx.restore();
    } else if (st && st.phase === 'warning') {
      ctx.save(); for (const d of this.rain) { if (d.r > .82) continue; const pr = d.r * st.radius, p = this.tileToScreen(st.center.x + Math.cos(d.a) * pr, st.center.y + Math.sin(d.a) * pr); const ph = (d.ph + now * .35) % 1; ctx.fillStyle = st.mega ? `rgba(255,170,150,${(1 - ph) * .6})` : `rgba(154,231,244,${(1 - ph) * .55})`; ctx.beginPath(); ctx.ellipse(p.x, p.y - ph * 5, 2.3, 1.3, 0, 0, TAU); ctx.fill(); } ctx.restore();
    }
    if (s.flags.playerRProtected && st && st.phase === 'active') {
      const p = this.tileToScreen(s.player.x, s.player.y); ctx.save();
      for (let i = 0; i < 16; i++) { const a = i * 2.3999, rr2 = 19 + (i % 5) * 8 + Math.sin(now * 2 + i) * 3; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rr2, p.y - 42 + Math.sin(a) * rr2 * .56, 1.8, 0, TAU); ctx.fillStyle = 'rgba(195,250,243,.86)'; ctx.fill(); }
      ctx.restore();
    }
    for (const pt of this.particles) { const alpha = 1 - pt.life / pt.max, p = this.tileToScreen(pt.x, pt.y); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fillStyle = pt.tint; ctx.beginPath(); ctx.arc(p.x, p.y - pt.lift - pt.life * 12, pt.size * (.5 + alpha * .7), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const b of bubbles) {
      if (b.sx == null || b.sx < -80 || b.sx > w + 80 || b.sy < 0 || b.sy > h + 180) continue;
      const maxW = 224; ctx.font = '14px "Kaiti SC","STKaiti","Noto Serif SC",SimSun,serif'; const lines = wrapText(ctx, b.text, maxW), lh = 20, bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 28, bh = lines.length * lh + 18;
      const bx = clamp(b.sx - bw / 2, 8, w - bw - 8), by = Math.max(8, b.sy - b.height - bh - 20);
      ctx.save();
      if (b.kind === 'thought') { rr(ctx, bx, by, bw, bh, 16); ctx.fillStyle = 'rgba(241,231,211,.96)'; ctx.fill(); ctx.strokeStyle = 'rgba(183,150,99,.8)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(b.sx, by + bh + 8, 4, 0, TAU); ctx.fillStyle = 'rgba(241,231,211,.96)'; ctx.fill(); ctx.beginPath(); ctx.arc(b.sx + 3, by + bh + 17, 2.3, 0, TAU); ctx.fill(); }
      else { rr(ctx, bx, by, bw, bh, 10); ctx.fillStyle = 'rgba(247,238,217,.98)'; ctx.fill(); ctx.strokeStyle = 'rgba(64,47,31,.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.beginPath(); ctx.moveTo(b.sx - 7, by + bh - 1); ctx.lineTo(b.sx + 2, by + bh + 10); ctx.lineTo(b.sx + 8, by + bh - 1); ctx.closePath(); ctx.fillStyle = 'rgba(247,238,217,.98)'; ctx.fill(); }
      ctx.fillStyle = b.kind === 'thought' ? '#4d3c2e' : '#2f2a25'; ctx.textAlign = 'left'; lines.forEach((line, i) => ctx.fillText(line, bx + 13, by + 14 + i * lh));
      ctx.fillStyle = b.kind === 'thought' ? '#846b4f' : '#8a6333'; ctx.font = '10px serif'; ctx.textAlign = 'right'; ctx.fillText(b.kind === 'thought' ? '心中所想' : b.name, bx + bw - 9, by - 4); ctx.restore();
    }
    if (s.flags.playerRProtected && st && st.phase === 'active') { const g = ctx.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, h * .82); g.addColorStop(0, 'rgba(139,233,220,0)'); g.addColorStop(1, 'rgba(139,233,220,.1)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    if (s.player.inStorm && engine.playerProtection() === 'none' && st && st.phase === 'active') { const flash = .15 + .08 * Math.sin(now * 8), g = ctx.createRadialGradient(w / 2, h / 2, h * .25, w / 2, h / 2, w * .74); g.addColorStop(0, 'rgba(204,62,55,0)'); g.addColorStop(1, `rgba(200,75,64,${flash})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  }
}
function wrapText(ctx, text, maxW) {
  const lines = []; let cur = '';
  for (const ch of String(text)) { if (ch === '\n') { lines.push(cur); cur = ''; continue; } if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; } else cur += ch; }
  if (cur) lines.push(cur); return lines.slice(0, 3);
}
