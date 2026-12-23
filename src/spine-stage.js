// 在透明 WebGL 画布上，用官方 Spine 4.2 CanvasKit 运行时实时渲染角色小人骨骼动画。
export class SpineStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ck = null;
    this.surface = null;
    this.renderer = null;
    this.actors = new Map();
    this.ready = false;
    this.error = null;
    this.failed = false; this.gl = null; this.frame = 0; this.blankChecks = 0;
    this.width = 720; this.height = 500;
  }
  async init(manifest, assetBase, onProgress = () => {}) {
    const S = window.spine;
    if (!S || !window.CanvasKitInit) throw new Error('Spine runtime scripts are not available');
    this.ck = await window.CanvasKitInit({ locateFile: f => new URL('vendor/' + f, document.baseURI).href });
    // WebGL 表面：这是此前已实证能绘制真实 Spine 小人的路径；不再做会误判的像素回读。
    this.surface = this.ck.MakeWebGLCanvasSurface(this.canvas);
    if (!this.surface) throw new Error('CanvasKit surface unavailable');
    try {
      this.gl = this.canvas.getContext('webgl2') || this.canvas.getContext('webgl');
      this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.error = 'WebGL context lost'; setTimeout(() => { try { location.reload(); } catch (err) { /* ignore */ } }, 260); });
    } catch (e) { this.gl = null; }
    this.renderer = new S.SkeletonRenderer(this.ck);
    const readFile = async (path) => {
      const res = await fetch(path);
      if (!res.ok) throw new Error('资源加载失败：' + path);
      return new Uint8Array(await res.arrayBuffer());
    };
    for (let i = 0; i < manifest.length; i++) {
      const m = manifest[i];
      const base = new URL(assetBase + '/spines/' + m.id + '/', document.baseURI).href;
      const atlas = await S.loadTextureAtlas(this.ck, base + m.atlas, readFile);
      const data = await S.loadSkeletonData(base + m.skel, atlas, readFile);
      const d = new S.SkeletonDrawable(data);
      const names = data.animations.map(a => a.name);
      const pick = (desired) => names.includes(desired) ? desired : (names.includes('idle_room') ? 'idle_room' : (names.includes('idle') ? 'idle' : names[0]));
      const anim = pick('idle_room');
      d.animationState.setAnimation(0, anim, true);
      d.update(0.01);
      const off = new S.Vector2(), size = new S.Vector2();
      d.skeleton.getBounds(off, size);
      const bounds = { offX: off.x, offY: off.y, w: Math.max(1, size.x), h: Math.max(1, size.y) };
      this.actors.set(m.id, {
        data, drawable: d, names, bounds,
        centerX: off.x + size.x / 2, bottomY: off.y + size.y,
        current: anim, alpha: 1,
      });
      onProgress((i + 1) / manifest.length, m);
      // 让加载动画有机会刷新。
      await new Promise(r => setTimeout(r, 0));
    }
    this.ready = true;
    return this;
  }
  resize(w, h) {
    this.width = w; this.height = h;
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }
  setAnimation(id, desired, restart = false) {
    const a = this.actors.get(id); if (!a) return;
    let anim = desired;
    if (!a.names.includes(anim)) anim = a.names.includes('idle_room') ? 'idle_room' : (a.names.includes('idle') ? 'idle' : a.names[0]);
    if (anim !== a.current || restart) {
      a.current = anim;
      a.drawable.animationState.setAnimation(0, anim, true);
    }
  }
  /**
   * @param {number} dt real seconds
   * @param {Array} items [{id, x, y, height, alpha, anim, flip, speed}]
   */
  render(dt, items) {
    if (!this.ready) return;
    const ck = this.ck, S = window.spine;
    const c = this.surface.getCanvas();
    c.clear(ck.TRANSPARENT);
    const live = new Set();
    for (const it of items) {
      const a = this.actors.get(it.id); if (!a) continue;
      live.add(it.id);
      const desired = it.anim || 'idle_room';
      if (desired !== a.current) this.setAnimation(it.id, desired);
      const tr = a.drawable.animationState.tracks[0];
      if (tr) tr.timeScale = it.timeScale == null ? 1 : it.timeScale;
      try { a.drawable.update(dt); } catch (e) { /* 某个动画的兼容性问题不应拖垮整局 */ }
      const targetH = it.height || 72;
      const sc = targetH / a.bounds.h;
      const flip = it.flip === -1 ? -1 : 1;
      const sk = a.drawable.skeleton;
      // CanvasKit 的 SkeletonRenderer 已按屏幕坐标系（y 向下）绘制，scaleY 必须保持正数，人物才会正立。
      sk.x = it.x - a.centerX * sc * flip;
      sk.y = it.y - a.bottomY * sc;
      sk.scaleX = sc * flip;
      sk.scaleY = sc;
      const alpha = it.alpha == null ? 1 : Math.max(0, Math.min(1, it.alpha));
      if (typeof sk.color.set === 'function') sk.color.set(1, 1, 1, alpha); else sk.color.a = alpha;
      if (alpha > 0.01 && it.visible !== false) this.renderer.render(c, a.drawable);
    }
    // 不在当前画面中的角色仍推进一点点时间，避免切回来时跳帧。
    for (const [id, a] of this.actors) {
      if (live.has(id)) continue;
      try { a.drawable.update(dt); } catch (e) { /* ignore */ }
    }
    this.surface.flush();
    if (this.failed) return;
    this.frame++;
    try {
      if (this.gl && typeof this.gl.isContextLost === 'function' && this.gl.isContextLost()) { this.failed = true; this.ready = false; this.error = 'WebGL context lost'; return; }
      if (false && this.gl && this.frame % 24 === 0 && items.length) {
        // 抽样第一个角色的胸口区域，若连续 4 次读到的都是全透明像素，判定 CanvasKit 在该 WebView 上静默失效并切到真实立绘立牌。
        const it = items.find(x => x && x.visible !== false) || items[0];
        const cx = Math.max(1, Math.min(this.canvas.width - 3, Math.round(it.x))), cy = Math.max(1, Math.min(this.canvas.height - 3, Math.round(this.canvas.height - (it.y - (it.height || 72) * .5))));
        const buf = new Uint8Array(4 * 9); this.gl.readPixels(cx - 1, cy - 1, 3, 3, this.gl.RGBA, this.gl.UNSIGNED_BYTE, buf);
        let nz = false; for (let i = 0; i < buf.length; i += 4) if (buf[i] + buf[i + 1] + buf[i + 2] + buf[i + 3] > 0) { nz = true; break; }
        if (nz) this.blankChecks = 0; else if (++this.blankChecks >= 4) { this.failed = true; this.error = 'blank WebGL frames'; }
      }
    } catch (e) { /* 读取像素失败时不影响正常渲染，仍由 contextlost 兜底 */ }
  }
}
