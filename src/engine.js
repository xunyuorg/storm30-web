// 与渲染无关的《雨幕三十日》规则引擎。可在浏览器与 Node 中直接运行。
import { WORLD, ROSTER, ALL_CHARS, CHAR_BY_ID, SITE_DATA, SITE_BY_ID, DIFFICULTIES, EVENTS, PLAYER_START, GENERIC_LINES } from './data.js';
import { SKILL_BOOK } from './skillBook.js';
import { COLLECTIBLES, COLLECTIBLE_QUALITIES, COLLECTIBLE_QUALITY_ORDER, COLLECTIBLES_BY_QUALITY, pickCollectibleQuality } from './collectibles.js';

export const ITEM_CAPS = { umbrella: 5, knot: 1 };
export const MEGA_UMBRELLA_MINUTES = 60;
export const MEGA_EVENT = { id: 'crimson_verdict', name: '赤雨裁定', en: 'THE CRIMSON VERDICT', warningMinutes: 2160, durationMinutes: 2880, radius: 48, survivorMult: 0.2, chance: 0.003 };
export const UMBRELLA_BASE_MINUTES = 240;

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function dayOf(time) { return Math.floor(time / WORLD.dayMinutes) + 1; }
export function hourOf(time) { return Math.floor((time % WORLD.dayMinutes) / 60); }
export function formatClock(time) {
  const m = Math.floor(time % WORLD.dayMinutes);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
export function bearingName(dx, dy) {
  // 地图中 x 向东、y 向南。
  const ang = Math.atan2(dy, dx);
  const dirs = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'];
  return dirs[(Math.round(ang / (Math.PI / 4)) + 8) % 8];
}
export function nearestLandmark(x, y) {
  let best = null, bd = 1e9;
  for (const s of SITE_DATA) {
    const cx = (s.x0 + s.x1 + 1) / 2, cy = (s.y0 + s.y1 + 1) / 2;
    const d = Math.hypot(cx - x, cy - y);
    if (d < bd) { bd = d; best = { s, dx: x - cx, dy: y - cy, d }; }
  }
  return best;
}
export function describeZone(x, y) {
  const n = nearestLandmark(x, y);
  const dist = n.d > 3.2 ? '稍远处' : '附近';
  return `【${n.s.short}】${bearingName(n.dx, n.dy)}${dist}`;
}
export function isWalkable(x, y) {
  if (x < 2.95 || x > WORLD.cols - 0.8 || y < 0.8 || y > WORLD.rows - 0.8) return false;
  for (const s of SITE_DATA) {
    // 建筑占地 + 角色底座留白：避免棋子压到建筑立面/屋檐
    if (x > s.x0 - 1.05 && x < s.x1 + 2.05 && y > s.y0 - 1.05 && y < s.y1 + 2.05) return false;
  }
  return true;
}
export function nearestWalkable(x, y, from = null) {
  if (isWalkable(x, y)) return { x, y };
  let best = null, bd = 1e9;
  for (let r = 0.35; r <= 8; r += 0.35) {
    for (let a = 0; a < 24; a++) {
      const nx = x + Math.cos(a * Math.PI / 12) * r;
      const ny = y + Math.sin(a * Math.PI / 12) * r;
      if (!isWalkable(nx, ny)) continue;
      const d = from ? Math.hypot(nx - from.x, ny - from.y) : r;
      if (d < bd) { bd = d; best = { x: nx, y: ny }; }
    }
    if (best) return best;
  }
  return { x: clamp(x, 3.2, WORLD.cols - 1), y: clamp(y, 1, WORLD.rows - 1) };
}
export function siteCenter(s) { return { x: (s.x0 + s.x1 + 1) / 2, y: (s.y0 + s.y1 + 1) / 2 }; }

/** 最优行动路线：0.5 格细网格 A*（八方向、建筑净空代价）+ 视线拉直。 */
export function findPath(from, to) {
  const STEP = 0.5, cols = Math.ceil(WORLD.cols / STEP), rows = Math.ceil(WORLD.rows / STEP);
  const destFixed = nearestWalkable(to.x, to.y, from);
  const walk = (x, y) => isWalkable(x, y);
  const clearAt = (ix, iy) => {
    if (ix < 0 || iy < 0 || ix >= cols || iy >= rows) return false;
    const x = (ix + 0.5) * STEP, y = (iy + 0.5) * STEP; return walk(x, y);
  };
  const nearestCell = (x, y) => {
    let cx = clamp(Math.floor(x / STEP), 0, cols - 1), cy = clamp(Math.floor(y / STEP), 0, rows - 1);
    if (clearAt(cx, cy)) return [cx, cy];
    let best = null, bd = 1e9;
    for (let r = 1; r <= 24; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const nx = cx + dx, ny = cy + dy; if (!clearAt(nx, ny)) continue;
      const d = Math.hypot((nx + 0.5) * STEP - x, (ny + 0.5) * STEP - y) + r * 0.002;
      if (d < bd) { bd = d; best = [nx, ny]; }
    }
    return best || [cx, cy];
  };
  const [sx, sy] = nearestCell(from.x, from.y), [gx, gy] = nearestCell(destFixed.x, destFixed.y);
  if (sx === gx && sy === gy) return Math.hypot(destFixed.x - from.x, destFixed.y - from.y) > 0.02 ? [{ x: destFixed.x, y: destFixed.y }] : [];
  const key = (x, y) => y * cols + x;
  const heap = []; const push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = i * 2 + 1, r = l + 1, m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const gScore = new Map(), came = new Map(), closed = new Set();
  const hfn = (x, y) => { const dx = Math.abs(x - gx), dy = Math.abs(y - gy); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
  gScore.set(key(sx, sy), 0); push({ x: sx, y: sy, f: hfn(sx, sy) });
  let found = false;
  while (heap.length) {
    const cur = pop(), ck = key(cur.x, cur.y);
    if (closed.has(ck)) continue; closed.add(ck);
    if (cur.x === gx && cur.y === gy) { found = true; break; }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cur.x + dx, ny = cur.y + dy; if (!clearAt(nx, ny)) continue;
      if (dx && dy && (!clearAt(cur.x + dx, cur.y) || !clearAt(cur.x, cur.y + dy))) continue;
      const nk = key(nx, ny); if (closed.has(nk)) continue;
      // 建筑净空：越贴近墙面代价越高，优先走街道中线
      const wx = (nx + 0.5) * STEP, wy = (ny + 0.5) * STEP; let blocked = 0;
      for (const [ox, oy] of [[-.38,0],[.38,0],[0,-.38],[0,.38],[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]]) if (!walk(wx + ox, wy + oy)) blocked++;
      const stepCost = (dx && dy ? Math.SQRT2 : 1) + blocked * 0.11;
      const cand = gScore.get(ck) + stepCost; if (cand >= (gScore.get(nk) ?? 1e9)) continue;
      gScore.set(nk, cand); came.set(nk, ck); push({ x: nx, y: ny, f: cand + hfn(nx, ny) });
    }
  }
  if (!found) return null;
  const cells = []; let ck = key(gx, gy);
  while (ck !== undefined) { cells.unshift([ck % cols, Math.floor(ck / cols)]); ck = came.get(ck); }
  let pts = cells.map(([x, y]) => ({ x: (x + 0.5) * STEP, y: (y + 0.5) * STEP }));
  pts[0] = { x: from.x, y: from.y };
  if (isWalkable(destFixed.x, destFixed.y)) pts[pts.length - 1] = { x: destFixed.x, y: destFixed.y };
  // 视线拉直：能直走就跳过中间路径点；保留少量拐点，并验证每一段不穿墙。
  const segClear = (a, b) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 0.02));
    for (let i = 1; i < n; i++) { const t = i / n; if (!walk(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; }
    return true;
  };
  const smooth = [pts[0]]; let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1; while (j > i + 1 && !segClear(pts[i], pts[j])) j--;
    smooth.push(pts[j]); i = j;
  }
  return smooth.slice(1);
}

export function charPassive(ch, key) { return ch && ch.passive && ch.passive.name === key; }

export class GameEngine {
  constructor(state) { this.s = state; this.rng = makeRng(state.rngSeed); this.listeners = {}; this.ensureDefaults(); }
  on(name, fn) { (this.listeners[name] ||= []).push(fn); return this; }
  emit(name, data) { for (const fn of this.listeners[name] || []) fn(data); }

  static create({ charId, difficulty = 'normal', seed = Date.now(), endless = false, megaEnabled = false } = {}) {
    const ch = CHAR_BY_ID[charId] || ROSTER[0];
    const isEndless = endless || difficulty === 'endless';
    const diff = isEndless ? (DIFFICULTIES.find(d => d.id === 'finale') || DIFFICULTIES[0]) : (DIFFICULTIES.find(d => d.id === difficulty) || DIFFICULTIES[0]);
    const rng = makeRng(seed);
    const diffIndex = DIFFICULTIES.indexOf(diff);
    const s = {
      version: 2, seed, rngSeed: (seed ^ 0x9e3779b9) >>> 0,
      charId: ch.id, trait: '__book__', difficulty: isEndless ? 'endless' : diff.id, endless: isEndless, megaEnabled: !!megaEnabled, speed: 1, paused: false, ending: null, modalOpen: false, freezeReal: 0, megaUsed: false, megaEvent: null, megaBonusMult: 0,
      now: WORLD.startTime,
      startTime: WORLD.startTime,
      goalTime: WORLD.days * WORLD.dayMinutes, // 活过完整的 30 天：第 30 日结束（第 31 日 00:00）即胜利。
      player: {
        x: PLAYER_START.x, y: PLAYER_START.y, wetness: 0, health: 100, stamina: 100, morale: 82, lashCooldownUntil: 0, medChecks: 0,
        cooldownUntil: 0, buffUntil: 0, activeSkill: null, umbrellaOpen: false, umbrellaGuardMin: 0, umbrellaGuardTotal: 0, umbrellaTouchedStormId: null, umbrellaWardStormId: null, umbrellaAllyGuardLeft: 0, nextUmbrellaFull: false, helpNeeded: null, helpCooldownUntil: 0, helpAttempts: 0,
        nextUmbrellaExtra: 0, paperShieldLeft: 0, eventSpeedBonus: 0, eventSpeedUntil: 0, path: [], moving: false, facing: 1,
        activeBuff: null, rootedUntil: 0, eventPerSearchStack: 0, permSearch: 0, permMoraleCut: 0, knotStackBonus: 0, firstWetShieldUntil: 0, firstWetUsed: false, guaranteeEvents: 0, clueCharges: 0, searchFlat: null, afterSearchLeft: 0, medChargesLeft: 0, medChargeBonus: null, warningStacks: 0, stormUmbrellaRebuild: 0, lifeDays: 1, threatUsedStorm: null, collapsed: false, confused: false, staminaZeroMin: 0, moraleZeroMin: 0, wardLeft: 0, freeCasts: 0, etudeQueue: null, nextSearchBonus: 0, restockedSites: [], decoyCharges: 0, freeConsumeLeft: 0, freeConsumeUntil: 0, talkChargeLeft: 0, stormBuffCharges: 0, inActiveStormThisStorm: false, clueRewardCount: 0, medFreeKey: null,
      },
      inventory: { food: 1, water: 1, medicine: 1, umbrella: 1, knot: 1 }, // v2.4.1：初始食物/饮水/药剂固定为 1/1/1
      npcs: [], collectibles: [],
      sites: SITE_DATA.map(site => ({ id: site.id, uses: 0, nextReadyAt: 0, revealed: false, charged: false })),
      storm: null, stormSeq: 0, nextStormAt: 0, nextStormSpec: null,
      revealedNextUntil: 0, revealedAllUntil: 0, revealedSitesUntil: 0,
      rZone: { x: 0, y: 0, radius: 2.4, progress: 0, confirmed: false, clues: [], hintDir: null, hintBearing: null, starHint: false },
      logs: [], pendingEventId: null, eventSeenIds: [], eventResult: null,
      stats: { storms: 0, dissolvedNpcs: 0, searches: 0, knotAttempts: 0, cluesFound: 0, savedByUmbrella: 0, savedByKnot: 0, rProtected: 0, safeStorms: 0, events: 0 },
      toastSeq: 0, bubbles: [], manual: { lastAutoUmbrellaStorm: null },
      tutorialSeen: false, knotExtraGranted: 0, drops: [],
      flags: { umbrellaSavedThisStorm: false, playerRProtected: false, npcRRescued: [] },
    };
    // v3：初始物资与被动初始效果全部来自 SKILL_BOOK
    const bk = SKILL_BOOK[ch.id];
    if (bk?.p?.initial) for (const [k, v] of Object.entries(bk.p.initial)) s.inventory[k] = (s.inventory[k] || 0) + v;
    s.inventory.umbrella = Math.min(ITEM_CAPS.umbrella, s.inventory.umbrella || 0); s.inventory.knot = Math.min(ITEM_CAPS.knot, s.inventory.knot || 0);
    // 45 位街区同伴：其余 15 位可选角色+30 位扩展角色。每局在可行走街道上随机、分散地安排站位。
    // 每局恰好 24 位角色同场：玩家 + 从全部可选角色中随机抽取的 23 位同伴（不包含仅NPC角色）。
    const pool = ROSTER.filter(c => c.id !== ch.id);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const others = pool.slice(0, diff.maxNpcs || 23);
    const candidates = [];
    for (let gx = 2.0; gx < WORLD.cols - 1.6; gx += 2.05) for (let gy = 2.0; gy < WORLD.rows - 1.6; gy += 2.05) {
      const px = gx + (rng() - .5) * 1.0, py = gy + (rng() - .5) * 1.0;
      if (!isWalkable(px, py)) continue;
      if (Math.hypot(px - PLAYER_START.x, py - PLAYER_START.y) < 3.0) continue;
      candidates.push([px, py]);
    }
    for (let i = candidates.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [candidates[i], candidates[j]] = [candidates[j], candidates[i]]; }
    s.npcs = others.map((c, i) => {
      const spawn = candidates[i % candidates.length] || [2, 2];
      return {
        id: c.id, x: spawn[0], y: spawn[1], homeX: spawn[0], homeY: spawn[1], wetness: 0,
    trust: 8 + Math.floor(rng() * 9), status: 'alive', fleeing: false, fleeTarget: null,
    nextScavengeAt: 45 + Math.floor(rng() * 210), scavengeTarget: null, supplyStock: 0, scavengeCount: 0, chatCooldownUntil: 0, quickToFlee: rng() < 0.68, frozenInPanic: rng() < 0.12,
    nextChatAt: 280 + Math.floor(rng() * 420), chattingUntil: 0, chattingWith: null, nextWanderAt: 100 + Math.floor(rng() * 260), wanderTarget: null, path: [], pathKind: null, pathTarget: null, moveDirX: 0, lastScavengeName: '', warnedStormId: null,
        warned: false, inStorm: false, rProtected: false, panic: false, idlePhase: rng() * 6.28, chatIndex: 0,
        inventory: { food: 1, water: 1, medicine: 1, umbrella: 1, knot: 1 }, megaContribAt: 0, knotImmuneStormId: null, health: 92 + Math.floor(rng() * 9), stamina: 86 + Math.floor(rng() * 12), morale: 78 + Math.floor(rng() * 14), lashCooldownUntil: s.now + 50 + Math.floor(rng() * 170), skillCooldownUntil: s.now + 40 + Math.floor(rng() * 180), skillActiveUntil: 0, skillCasts: 0, skillImmuneUntil: 0, umbrellaGuardMin: 0, wardLeft: 0, umbrellaProtectedOnce: false, skillProtectedOnce: false, helpNeeded: null, helpSince: 0, helpDismissed: false,
      };
    });
    if (bk?.p?.trustStartAll) for (const n of s.npcs) n.trust = clamp(n.trust + bk.p.trustStartAll, 0, 100);
    // 每局随机隐藏保护区。先保证不在起点 4.5 格内，再随机落点。
    const rCenter = (() => {
      for (let i = 0; i < 120; i++) {
        const x = 2.2 + rng() * (WORLD.cols - 4.4), y = 2.2 + rng() * (WORLD.rows - 4.4);
        if (!isWalkable(x, y)) continue;
        if (Math.hypot(x - PLAYER_START.x, y - PLAYER_START.y) < 4.2) continue;
        return { x, y };
      }
      const fallback = nearestWalkable(7.5, 11.5);
      return fallback;
    })();
    s.rZone.x = rCenter.x; s.rZone.y = rCenter.y; s.rZone.radius = 2.05 + rng() * 0.75;
    const eng = new GameEngine(s);
    eng.scheduleNextStorm(WORLD.startTime + worldMin(rng, diff.calmMin[0], diff.calmMin[1]));
    eng.addLog(`第 1 日 · 第七码头街区。${ch.name}带着 ${s.inventory.umbrella} 把平衡伞与 ${s.inventory.knot} 枚霍夫曼结，开始了为期 30 天的观测。`, 'info');
    eng.addLog('无线电里只有沙沙声。街道还在，灯还亮着，暴雨尚未到来。', 'info');
    return eng;
  }
  static load(json) {
    const s = typeof json === 'string' ? JSON.parse(json) : json;
    if (!s || s.version !== 2 || s.ending) return null;
    const eng = new GameEngine(s);
    eng.s.paused = false; eng.s.modalOpen = false;
    return eng;
  }
  get ch() { return CHAR_BY_ID[this.s.charId]; }
  get diff() { if (this.s.endless) { const d = DIFFICULTIES.find(x => x.id === 'finale') || DIFFICULTIES[0]; return { ...d, id: 'endless', name: '无尽', en: 'ENDLESS', desc: '终幕难度规则，天数不设上限，直至被暴雨回溯。' }; } return DIFFICULTIES.find(d => d.id === this.s.difficulty) || DIFFICULTIES[0]; }
  isEndless() { return !!this.s.endless; }
  baseDiffId() { return this.s.endless ? 'finale' : this.s.difficulty; }
  get skillBook() { return SKILL_BOOK[this.s.charId] || { a: {}, p: {} }; }
  pf() { return this.skillBook.p || {}; }
  megaActive() { const st = this.s.storm; return !!(st && st.mega && st.phase === 'active'); }
  megaContext() { const st = this.s.storm; return !!(st && st.mega && (st.phase === 'warning' || st.phase === 'active')); }
  activeData() { if (this.megaActive()) return {}; const p = this.s.player; return p.activeSkill === this.s.charId && this.s.now < p.buffUntil ? (this.skillBook.a.buff || {}) : {}; }
  hasActiveBook() { if (this.megaActive()) return false; const p = this.s.player; return p.activeSkill === this.s.charId && this.s.now < p.buffUntil; }
  knotChance() { return Math.min(.99, (this.pf().knotChance ?? WORLD.knotChance) + (this.s.player.knotStackBonus || 0)); }
  addWard(points) { const p = this.s.player; p.wardLeft = Math.min(100, Math.max(0, (p.wardLeft || 0) + Math.max(0, points || 0))); }
  // ---- 健康值 / 精神失控 ----
  healthWetMul(h) { h = h == null ? 100 : h; return h >= 65 ? 1 : 1 + ((65 - h) / 65) * 0.65; }
  healthMoveFactor(h) { h = h == null ? 100 : h; if (h >= 65) return 1; if (h >= 40) return 0.92; if (h >= 20) return 0.82; if (h > 0.01) return 0.68; return 0.55; }
  moraleLashChance(m) { if (m == null) m = 80; return m >= 35 ? 0 : Math.min(0.55, ((35 - m) / 35) * 0.55); }
  damageHealth(target, amount, cause = '') {
    if (!target || !(amount > 0)) return 0; const before = target.health == null ? 100 : target.health; target.health = clamp(before - amount, 0, 100); const dmg = before - target.health;
    if (dmg > 0 && before > 0.01 && target.health <= 0.01) {
      const p = this.s.player;
      if (target === p) { this.addLog(`【重伤】健康值耗尽：${cause === 'rain' ? '你在暴雨里被持续淋到，伤口与体力一起流失' : cause === 'lash' ? '你被同伴失控的攻击击中' : cause === 'conflict' ? '争抢物资时你被同伴打伤' : '低体力与低精神拖垮了你的身体'}。你需要一份药剂；健康越低，暴雨抵抗与移动越弱。`, 'bad'); this.emit('healthZero', { who: 'player', cause }); }
      else { const nm = CHAR_BY_ID[target.id]?.name || target.id; this.addLog(`【重伤】${nm}健康耗尽，${nm}正等待一位还有药剂的同伴……`, 'warn'); this.emit('healthZero', { who: 'npc', npcId: target.id, name: nm, cause }); }
    }
    return dmg;
  }
  npcHealthWetMul(n) { return this.healthWetMul(n && n.health != null ? n.health : 100); }
  ensureDefaults() {
    const s = this.s; if (!s) return;
    if (!Array.isArray(s.collectibles)) s.collectibles = [];
    if (s.endless == null) s.endless = false; if (s.megaEnabled == null) s.megaEnabled = false; if (s.megaUsed == null) s.megaUsed = false; if (s.megaBonusMult == null) s.megaBonusMult = 0; if (s.megaEvent === undefined) s.megaEvent = null;
    const pd = { umbrellaGuardMin: 0, umbrellaGuardTotal: 0, umbrellaWardStormId: null, umbrellaAllyGuardLeft: 0, nextUmbrellaFull: false, helpNeeded: null, helpCooldownUntil: 0, helpAttempts: 0, staminaZeroMin: 0, moraleZeroMin: 0, health: 100, lashCooldownUntil: 0 };
    for (const [k, v] of Object.entries(pd)) if (s.player[k] === undefined || s.player[k] === null && k !== 'helpNeeded') s.player[k] = v;
    for (const n of s.npcs || []) { if (n.health == null) n.health = 95; if (n.lashCooldownUntil == null) n.lashCooldownUntil = 0; if (n.stamina == null) n.stamina = 86; if (n.morale == null) n.morale = 80; if (n.skillCooldownUntil == null) n.skillCooldownUntil = 0; if (n.skillActiveUntil == null) n.skillActiveUntil = 0; if (n.skillImmuneUntil == null) n.skillImmuneUntil = 0; if (n.umbrellaGuardMin == null) n.umbrellaGuardMin = 0; if (n.wardLeft == null) n.wardLeft = 0; if (n.helpNeeded === undefined) n.helpNeeded = null; if (n.helpSince == null) n.helpSince = 0; if (n.helpDismissed == null) n.helpDismissed = false; if (n.skillCasts == null) n.skillCasts = 0; if (!n.inventory || typeof n.inventory !== 'object') n.inventory = { food: 1, water: 1, medicine: 1, umbrella: 1, knot: 1 }; for (const k of ['food','water','medicine','umbrella','knot']) if (n.inventory[k] == null) n.inventory[k] = 1; n.inventory.umbrella = clamp(n.inventory.umbrella, 0, ITEM_CAPS.umbrella); n.inventory.knot = clamp(n.inventory.knot, 0, ITEM_CAPS.knot); if (n.megaContribAt == null) n.megaContribAt = 0; if (n.knotImmuneStormId === undefined) n.knotImmuneStormId = null; if (n.umbrellaGuardTotal == null) n.umbrellaGuardTotal = 0; }
    this.clampInventory();
  }
  clampInventory() { const inv = this.s.inventory; inv.umbrella = clamp(inv.umbrella || 0, 0, ITEM_CAPS.umbrella); inv.knot = clamp(inv.knot || 0, 0, ITEM_CAPS.knot); return inv; }
  addItem(key, n = 1) { const inv = this.s.inventory; const before = inv[key] || 0; let val = before + n; if (ITEM_CAPS[key] != null) val = Math.min(ITEM_CAPS[key], val); val = Math.max(0, val); inv[key] = val; return val - before; }
  // ---- 暴雨强度 / 移动 / 平衡伞 ----
  stormIntensity() { const d = this.diff, pr = this.gameProgress(); const base = d.stormIntensity != null ? d.stormIntensity : 0.2; const max = d.stormIntensityMax != null ? d.stormIntensityMax : base; return clamp(base + (max - base) * pr, 0, 0.6); }
  stormMoveSpeed() { const d = this.diff, st = this.s.storm, p = this.dangerProgress(); const danger = this.isEndless() ? Math.min(3.2, p) : Math.min(1, p); return clamp((d.stormMoveSpeed || 0.16) * (1 + 0.30 * danger) * (1 + 0.35 * this.stormIntensity()) * (st && st.mega ? 1.65 : 1), 0, 4.0); }
  umbrellaIntensityResist() {
    const pf = this.pf(), af = this.activeData(); let r = (af.umbrellaIntensityResist || 0) + (pf.umbrellaIntensityResist || 0);
    if (pf.umbrellaResistHeld) r += Math.min(pf.umbrellaResistHeld.maxHeld || 0, this.s.inventory.umbrella || 0) * (pf.umbrellaResistHeld.per || 0);
    return clamp(r, 0, 0.6);
  }
  umbrellaEffectiveMinutes() { const reduction = clamp(this.stormIntensity() - this.umbrellaIntensityResist(), 0, 0.6); return Math.max(1, Math.round(UMBRELLA_BASE_MINUTES * (1 - reduction))); }
  umbrellaIntensityReduction() { return clamp(this.stormIntensity() - this.umbrellaIntensityResist(), 0, 0.6); }
  // ---- 收藏品 ----
  rollCollectible(quality = null, opts = {}) {
    const s = this.s, pf = this.pf(); let q = quality || pickCollectibleQuality(this.rng());
    const order = COLLECTIBLE_QUALITY_ORDER; const minQ = opts.minQuality || pf.collectibleUpgradeMin;
    if (minQ && order.includes(q) && order.indexOf(q) > order.indexOf(minQ)) q = minQ; // 绿→蓝：提高至最低品质
    const pool = COLLECTIBLES_BY_QUALITY[q] || COLLECTIBLES_BY_QUALITY.green;
    const base = pool[Math.floor(this.rng() * pool.length)];
    const rec = { uid: `${base.id}:${s.collectibles.length}:${this.day()}`, id: base.id, name: base.name, quality: base.quality, icon: base.icon, day: this.day(), at: s.now };
    s.collectibles.push(rec); return rec;
  }
  collectibleCounts() { const c = { orange: 0, gold: 0, purple: 0, blue: 0, green: 0 }; for (const x of this.s.collectibles || []) { if (c[x.quality] == null) c[x.quality] = 0; c[x.quality]++; } return c; }
  collectiblePoints() { const c = this.collectibleCounts(); let n = 0; for (const q of COLLECTIBLE_QUALITY_ORDER) n += (c[q] || 0) * COLLECTIBLE_QUALITIES[q].points; return n; }
  collectibleLabel(rec) { return `${rec.quality === 'orange' ? '彩' : COLLECTIBLE_QUALITIES[rec.quality]?.name || rec.quality}「${rec.name}」`; }

  day() { return this.s.endless ? dayOf(this.s.now) : Math.min(WORLD.days, dayOf(this.s.now)); }
  hour() { return hourOf(this.s.now); }
  isNight() { const h = this.hour(); return h < 6 || h >= 20; }

  addLog(text, tone = 'info') {
    const s = this.s;
    s.logs.unshift({ id: ++s.toastSeq, day: this.day(), time: formatClock(s.now), text, tone });
    if (s.logs.length > 140) s.logs.length = 140;
    this.emit('log', { text, tone });
  }
  scoreBreakdown() {
    const s = this.s, inv = s.inventory, endless = this.isEndless();
    const baseMult = endless ? 1.0 : (this.baseDiffId() === 'finale' ? 2.0 : this.baseDiffId() === 'hard' ? 1.5 : 1.0);
    const won = s.ending && s.ending.type === 'survived';
    const elapsedMs = Math.max(0, (endless ? s.now : (won ? s.goalTime : s.now)) - s.startTime);
    const hours = Math.max(0, Math.floor(elapsedMs / 60));
    const supplies = inv.food + inv.water + inv.medicine + inv.umbrella + inv.knot;
    const aliveNpcs = s.npcs.filter(n => n.status === 'alive').length;
    const aliveChars = aliveNpcs + 1;
    const fullSurvive = !endless && won && s.now >= s.goalTime;
    const aliveBonus = fullSurvive ? aliveChars * 5 : 0;
    const survivedDays = endless ? Math.max(0, Math.floor(Math.max(0, s.now - s.startTime) / WORLD.dayMinutes)) : (fullSurvive ? WORLD.days : 0);
    const megaBonusMult = s.megaBonusMult || 0;
    const mult = endless ? (1 + 0.03 * survivedDays + megaBonusMult) : (baseMult + megaBonusMult);
    const collectibleCounts = this.collectibleCounts(); const collectiblePoints = this.collectiblePoints();
    const supplyCounts = { food: inv.food || 0, water: inv.water || 0, medicine: inv.medicine || 0, umbrella: inv.umbrella || 0, knot: inv.knot || 0 };
    const base = hours * 20 + supplies * 8 + aliveBonus + collectiblePoints;
    return { hours, supplies, supplyCounts, aliveNpcs, aliveChars, mult, baseMult, megaBonusMult, survivedDays, endless, base, score: Math.round(base * mult), fullSurvive, aliveBonus, collectibleCounts, collectiblePoints, collectibleScore: collectiblePoints * mult };
  }
  gameProgress() { const s = this.s; return clamp((s.now - s.startTime) / Math.max(1, s.goalTime - s.startTime), 0, 1); }
  dangerProgress() { const s = this.s; const raw = Math.max(0, (s.now - s.startTime) / Math.max(1, s.goalTime - s.startTime)); return s.endless ? raw : clamp(raw, 0, 1); }
  stormRadiusDangerMul() { return 1 + 0.36 * this.dangerProgress(); }
  stormRateDangerMul() { return 1 + 0.62 * this.dangerProgress(); }
  stormGapDangerMul() { return Math.max(0.38, 1 - 0.34 * this.dangerProgress()); }
  updateStormMovement(simDt) {
    const st = this.s.storm; if (!st || st.phase !== 'active' || !(simDt > 0)) return;
    if (st.moveVx == null || st.moveVy == null) { const a = this.rng() * Math.PI * 2; st.moveVx = Math.cos(a); st.moveVy = Math.sin(a); st.moveAngle = a; st.movedTotal = 0; }
    const sp = this.stormMoveSpeed(), dx = st.moveVx * sp * simDt, dy = st.moveVy * sp * simDt;
    let nx = st.center.x + dx, ny = st.center.y + dy; const minX = 2.2, maxX = WORLD.cols - 2.2, minY = 2.2, maxY = WORLD.rows - 2.2;
    if (nx < minX || nx > maxX) { st.moveVx *= -1; nx = clamp(nx, minX, maxX); }
    if (ny < minY || ny > maxY) { st.moveVy *= -1; ny = clamp(ny, minY, maxY); }
    st.center.x = nx; st.center.y = ny; st.movedTotal = (st.movedTotal || 0) + Math.hypot(dx, dy); st.moveAngle = Math.atan2(st.moveVy, st.moveVx);
  }
  scheduleNextStorm(at) {
    const s = this.s, r = this.rng, d = this.diff;
    const center = { x: 2.2 + r() * (WORLD.cols - 4.4), y: 2.2 + r() * (WORLD.rows - 4.4) };
    // 官方1.0：三档基础难度全面上调，且随 30 天进度推进，暴雨范围+32%、回溯累积+55%、间隔-30%。
    const radius = clamp((6.4 + r() * 3.6) * d.radiusMul * this.stormRadiusDangerMul(), 5.6, s.endless ? 34 : 19.5);
    const durationMin = worldMin(r, 7.0, 11.5) * (0.92 + d.stormSpeed * 0.08) * (1 + 0.15 * this.gameProgress()) * (s.endless ? (1 + 0.03 * Math.max(0, this.dangerProgress() - 1)) : 1);
    s.nextStormAt = at;
    s.nextStormSpec = { center, radius, durationMin };
    // 赤雨裁定：概率极低，仅在启用自动大型事件且已度过最初两日后，每局至多一次。
    if (s.megaEnabled && !s.megaUsed && s.now - s.startTime >= WORLD.dayMinutes * 2 && r() < MEGA_EVENT.chance) this.configureMegaSpec();
  }
  configureMegaSpec(now = this.s.now) {
    const s = this.s, r = this.rng;
    const center = { x: WORLD.cols / 2 + (r() - .5) * 5, y: WORLD.rows / 2 + (r() - .5) * 4 };
    // 赤雨裁定期间核素 R 失效，且红雨覆盖全图——不存在任何无雨区 / 寂静区。
    s.nextStormSpec = { center, radius: MEGA_EVENT.radius, durationMin: MEGA_EVENT.durationMinutes, mega: true, title: MEGA_EVENT.name };
    s.nextStormAt = now + MEGA_EVENT.warningMinutes; s.megaUsed = true;
    s.megaEvent = { id: MEGA_EVENT.id, title: MEGA_EVENT.name, en: MEGA_EVENT.en, phase: 'warning', startAt: s.nextStormAt, endAt: s.nextStormAt + MEGA_EVENT.durationMinutes, poolMin: 0, contributed: 0, contributions: [], survivors: [], bonus: 0, survivorCount: 0 };
  }
  triggerMegaEvent() {
    const s = this.s; if (!s || s.ending || s.storm || s.megaUsed) return false;
    this.configureMegaSpec(s.now); s.megaEnabled = true; this.beginWarning(); return true;
  }
  megaInfo() { const m = this.s.megaEvent; if (!m) return null; return { ...m, canContribute: this.megaContributable(), activeStorm: this.megaActive() }; }
  megaContributable() { const st = this.s.storm; return !!(st && st.mega && (st.phase === 'warning' || st.phase === 'active') && this.s.megaEvent); }
  warnLeadMin() {
    const s = this.s, pf = this.pf(), af = this.activeData();
    if (s.nextStormSpec && s.nextStormSpec.mega) return MEGA_EVENT.warningMinutes;
    let h = this.diff.warnHours + (pf.warnMin || 0) / 60 + (af.warnMin || 0) / 60;
    h += ((s.player.warningStacks || 0) * (pf.warnStackPerStorm || 0)) / 60;
    return h * 60;
  }
  beginWarning() {
    const s = this.s;
    if (s.storm) return;
    const spec = s.nextStormSpec;
    s.stormSeq++;
    const moveAngle = this.rng() * Math.PI * 2;
    s.storm = {
      id: s.stormSeq, phase: 'warning', center: { ...spec.center }, radius: spec.radius, moveVx: Math.cos(moveAngle), moveVy: Math.sin(moveAngle), moveAngle, movedTotal: 0,
      warningAt: s.nextStormAt - this.warnLeadMin(), startAt: s.nextStormAt,
      durationMin: spec.durationMin, endAt: s.nextStormAt + spec.durationMin, mega: !!spec.mega, title: spec.title || null,
      playerInside: false, npcInside: [], affectedNpcIds: [], umbrellaUsed: false, coveredRZone: Math.hypot(spec.center.x - s.rZone.x, spec.center.y - s.rZone.y) < spec.radius + 0.4,
    };
    s.flags = { umbrellaSavedThisStorm: false, playerRProtected: false, npcRRescued: [], autoUmbrellaChosen: false };
    if (spec.mega) {
      s.megaEvent.phase = 'warning'; for (const npc of s.npcs) if (npc.status === 'alive') npc.megaContribAt = s.now + 35 + this.rng() * 180;
      this.addLog(`【赤雨裁定】观测仪捕获到史无前例的深红雨云：预计 ${worldHoursText(s.nextStormAt - s.now)} 后降临，覆盖半径约 ${spec.radius.toFixed(1)} 格并持续 48 小时。雨幕会以更快的速度移动，红云将覆盖整个街区，没有任何不落雨的区域；核素 R 庇护在此次暴雨中同样失效。赤雨存续期间，所有角色的主动技能失效；全员体力、精神与健康的消耗加快。点击回溯值旁的「赤雨」按钮可查看裁定并决定是否献出平衡伞。`, 'warn');
    } else this.addLog(`FM 1999：雨幕正在生成。预计 ${worldHoursText(s.nextStormAt - s.now)} 后降临于地图${this.areaLabel(spec.center)}（半径约 ${spec.radius.toFixed(1)} 格）。本次暴雨会移动，强度约 ${Math.round(this.stormIntensity() * 100)}%。`, 'warn');
    if (spec.mega) this.emit('megaWarning', s.storm);
    if (this.pf().warnMorale) { this.s.player.morale = clamp(this.s.player.morale + this.pf().warnMorale, 0, 100); this.addLog(`${this.ch.passive.name}：在预警响起的一刻稳住呼吸，精神+${this.pf().warnMorale}。`, 'good'); }
    if (this.pf().warnStamina) { this.s.player.stamina = clamp(this.s.player.stamina + this.pf().warnStamina, 0, 100); this.addLog(`${this.ch.passive.name}：提前预判雨线，稳住脚步，体力+${this.pf().warnStamina}。`, 'good'); }
    this.emit('warning', s.storm);
    this.alertNpcs();
  }
  areaLabel(p) {
    const n = nearestLandmark(p.x, p.y);
    return `${n.s.short}${bearingName(-n.dx, -n.dy)}侧`;
  }
  alertNpcs() {
    const s = this.s, st = s.storm;
    if (!st) return;
    if (st.mega) { for (const npc of s.npcs) if (npc.status === 'alive') { npc.warned = true; npc.panic = false; npc.fleeing = false; npc.fleeTarget = null; } return; }
    for (const npc of s.npcs) {
      if (npc.status !== 'alive') continue;
      const inside = st.mega ? this.inStorm(npc.x, npc.y, st) : Math.hypot(npc.x - st.center.x, npc.y - st.center.y) <= st.radius + 0.2;
      npc.panic = false;
      if (!inside) continue;
      const chance = npc.warned ? 1 : clamp((this.diff.npcAlert || 0.45) + npc.trust * 0.0025, 0.12, 0.92);
      if (this.rng() < chance) {
        npc.fleeing = true;
        npc.fleeTarget = this.escapeTarget(npc.x, npc.y, st);
      } else {
        npc.panic = true; // 听到了警报，却愣在原地：也许在发呆，也许舍不得什么。
      }
      npc.warned = false;
    }
  }
  escapeTarget(x, y, st) {
    return this.escapePoint(x, y, st.center, st.radius + 1.35);
  }
  escapePoint(x, y, c, r) {
    let dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy);
    if (d < 0.3) { const a = this.rng() * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a); d = 1; }
    let nx = c.x + dx / d * r, ny = c.y + dy / d * r;
    if (!isWalkable(nx, ny)) {
      let best = null, bd = 1e9;
      for (let rr = r; rr < r + 9; rr += 0.6) for (let a = 0; a < 24; a++) {
        const ang = a * Math.PI / 12, tx = c.x + Math.cos(ang) * rr, ty = c.y + Math.sin(ang) * rr;
        if (!isWalkable(tx, ty)) continue;
        if (Math.hypot(tx - x, ty - y) < bd) { bd = Math.hypot(tx - x, ty - y); best = { x: tx, y: ty }; }
      }
      if (best) return best;
    }
    return nearestWalkable(nx, ny, { x, y });
  }
  beginStorm() {
    const s = this.s, st = s.storm;
    if (!st || st.phase !== 'warning') return;
    st.phase = 'active'; st.startAt = s.now; st.endAt = s.now + st.durationMin; s.player.inActiveStormThisStorm = false;
    // 核素 R：每场暴雨按（已存活天数×2%，最高50%）概率失效；赤雨裁定下固定失效。
    if (st.mega) { st.rDisabled = true; st.rFailureChance = 1; st.rFailDays = Math.max(0, Math.floor(Math.max(0, s.now - s.startTime) / WORLD.dayMinutes)); }
    else {
      st.rFailDays = Math.max(0, Math.floor(Math.max(0, s.now - s.startTime) / WORLD.dayMinutes));
      st.rFailureChance = Math.min(0.5, st.rFailDays * 0.02);
      st.rDisabled = st.rFailureChance > 0 && this.rng() < st.rFailureChance;
      if (st.rDisabled) this.addLog(`【核素 R 失效】本场暴雨中核素 R 庇护未能生效（已存活 ${st.rFailDays} 天，失效概率 ${Math.round(st.rFailureChance * 100)}%）。请立刻改用平衡伞或其他庇护。`, 'warn');
    }
    if (st.mega) {
      const p = s.player; s.megaEvent.phase = 'active'; s.megaEvent.startAt = s.now; s.megaEvent.endAt = st.endAt;
      if (p.umbrellaOpen && p.umbrellaGuardMin > 0) { p.umbrellaGuardMin = Math.min(p.umbrellaGuardMin, MEGA_UMBRELLA_MINUTES); p.umbrellaGuardTotal = Math.min(p.umbrellaGuardTotal || MEGA_UMBRELLA_MINUTES, MEGA_UMBRELLA_MINUTES); }
      for (const n of s.npcs) if (n.status === 'alive' && (n.umbrellaGuardMin || 0) > 0) { n.umbrellaGuardMin = Math.min(n.umbrellaGuardMin, MEGA_UMBRELLA_MINUTES); n.umbrellaGuardTotal = Math.min(n.umbrellaGuardTotal || MEGA_UMBRELLA_MINUTES, MEGA_UMBRELLA_MINUTES); }
      this.addLog('【赤雨裁定 · 雨幕降临】深红暴雨覆盖街区，持续 48 小时。所有主动技能暂时失效；共享庇护池开始消耗，每把献出的平衡伞固定抵挡 1 小时，不受暴雨强度与任何技能影响。未贡献的平衡伞可在共享庇护耗尽后自行开启（每把同样只抵挡 1 小时）。', 'bad');
      this.emit('megaStart', st);
    }
    if (this.pf().umbrellaRestockOnStorm && s.inventory.umbrella <= 0) { const added = this.addItem('umbrella', 1); if (added > 0) { this.addLog(`${this.ch.passive.name}：暴雨降临前，备用伞架自动补回 1 把平衡伞（现有 ${s.inventory.umbrella}/${ITEM_CAPS.umbrella}）。`, 'good'); this.emit('umbrellaRestock', { added }); } }
    if (this.pf().wardOnStorm) { this.addWard(this.pf().wardOnStorm); this.addLog(`${this.ch.passive.name}：发条自动拧紧，获得可抵挡 ${this.pf().wardOnStorm} 点回溯的发条护盾。`, 'good'); }
    for (const n of s.npcs) if (n.status === 'alive' && !(n.umbrellaGuardMin > 0)) n.umbrellaProtectedOnce = false;
    this.addLog(GENERIC_LINES.stormRadio, 'bad');
    this.addLog(`暴雨中心位于${this.areaLabel(st.center)}，半径 ${st.radius.toFixed(1)} 格。雨幕倾盆而下。`, 'bad');
    this.emit('stormStart', st);
  }
  finishStorm() {
    const s = this.s, st = s.storm, d = this.diff;
    if (!st) return;
    s.stats.storms++;
    const wasActive = st.phase === 'active';
    if (wasActive) {
      const p = s.player;
      // 核素 R 保护区：只在这块区域确实被本次雨幕覆盖时才会留下可观察的证据。
      if (st.coveredRZone) {
        if (s.flags.playerRProtected) {
          s.rZone.progress = Math.min(WORLD.rClueNeed, s.rZone.progress + 1);
          s.rZone.clues.push({ text: `你站在雨里却毫发无损；雨滴在${describeZone(s.rZone.x, s.rZone.y)}折返。`, day: this.day() });
        }
        for (const npcId of s.flags.npcRRescued || []) {
          const npc = s.npcs.find(n => n.id === npcId);
          if (npc && npc.status === 'alive') {
            s.rZone.progress = Math.min(WORLD.rClueNeed, s.rZone.progress + 1);
            s.rZone.clues.push({ text: `${npc.name}在暴雨中站了很久，却没有被回溯；位置约在${describeZone(s.rZone.x, s.rZone.y)}。`, day: this.day() });
          }
        }
        if (!s.rZone.confirmed && (s.rZone.clues.length < 8) && (this.rng() < 0.82 || s.trait === 'blackdwarf' || s.trait === 'ulrich')) {
          s.rZone.progress = Math.min(WORLD.rClueNeed, s.rZone.progress + 1);
          s.rZone.clues.push({ text: `自动雨量计记录到${describeZone(s.rZone.x, s.rZone.y)}的雨滴触地前原路折返，疑为核素 R 驻波。`, day: this.day() });
        }
      }
      // 被动：暴雨后自动记录线索
      if (!s.rZone.confirmed && (s.trait === 'blackdwarf' || s.trait === 'ulrich')) {
        s.rZone.progress = Math.min(WORLD.rClueNeed, s.rZone.progress + 1);
        s.rZone.clues.push({ text: `${s.trait === 'blackdwarf' ? '星象轨迹显示' : '雨后复核记录显示'}，${describeZone(s.rZone.x, s.rZone.y)}的雨幕密度低于周边。`, day: this.day() });
      }
      if (s.flags.playerRProtected && !s.rZone.confirmed) {
        s.rZone.confirmed = true; s.rZone.mapRevealed = true; s.rZone.tested = true; s.rZone.progress = WORLD.rClueNeed;
        this.addLog('【以身试雨 · 亲测属实】你曾在暴雨中安然无恙，雨滴确实在你头顶折返。这处核素 R 庇护已被证实，其范围已在地图上标明。', 'good');
        this.emit('rConfirmed', s.rZone);
      }
      this.checkRConfirmed();
      let dissolvedNow = 0;
      for (const npc of s.npcs) if (npc.status === 'dissolved' && npc.dissolvedStorm === st.id) dissolvedNow++;
      if (dissolvedNow === 0) {
        s.stats.safeStorms++;
        this.addLog(GENERIC_LINES.safeRadio, 'good');
      } else {
        this.addLog(`雨幕散去。第 ${this.day()} 日，${dissolvedNow} 位同伴没能走出这场暴雨。请记住他们的名字。`, 'bad');
      }
      if (s.trait === 'huishengyao' && !s.ending) {
        s.player.morale = clamp(s.player.morale + 12, 0, 100);
        this.addLog('回声谣轻轻哼完最后一句。雨停了，她的歌声让紧绷的心松开了一点（精神+12）。', 'good');
      }
      // 雨后安排下一次暴雨；若已接近终局则不再安排。
      if (s.endless || s.now < s.goalTime - 60) {
        const gap = Math.max(s.endless ? 45 : 80, worldMin(this.rng, d.calmMin[0], d.calmMin[1]) * (0.86 + 0.14 * d.stormSpeed) * this.stormGapDangerMul());
        this.scheduleNextStorm(s.now + gap);
      }
      // ---- v3 技能：暴雨结束触发（被动 / 持续主动） ----
      const pf = this.pf(), af = this.activeData();
      if (pf.stormEndMorale) { p.morale = clamp(p.morale + pf.stormEndMorale, 0, 100); this.addLog(`${this.ch.passive.name}：雨声落下，精神+${pf.stormEndMorale}。`, 'good'); }
      if (af.stormEndMorale) { p.morale = clamp(p.morale + af.stormEndMorale, 0, 100); this.addLog(`${this.ch.active.name}的余韵未散：暴雨结束，精神+${af.stormEndMorale}。`, 'good'); }
      if (pf.stormEndClue) { for (let i = 0; i < pf.stormEndClue; i++) this.addRClue(1, `${this.ch.passive.name}：暴雨过后自动记录雨痕，指向${describeZone(s.rZone.x, s.rZone.y)}。`); }
      if (pf.stormEndCollectible) { for (let i = 0; i < pf.stormEndCollectible; i++) { const rec = this.rollCollectible(); this.addLog(`${this.ch.passive.name}：在雨后的旧屋里翻出 ${this.collectibleLabel(rec)}，已收入收藏品。`, 'good'); this.emit('collectibleGained', { rec, source: 'storm' }); } }
      if (pf.stormCycleClue && (s.stats.storms % pf.stormCycleClue.every === 0)) { this.addRClue(pf.stormCycleClue.clue, `观星者：第 ${s.stats.storms} 场暴雨结束，星图与雨痕终于重合，线索指向${describeZone(s.rZone.x, s.rZone.y)}。`); }
      if (pf.stormEndReward) { const got = [], labels = { food: '食物', water: '饮水', medicine: '药剂', stamina: '体力', morale: '精神' }; for (const [k, v] of Object.entries(pf.stormEndReward)) { if (k === 'stamina') p.stamina = clamp(p.stamina + v, 0, 100); else if (k === 'morale') p.morale = clamp(p.morale + v, 0, 100); else { const added = this.addItem(k, v); if (added <= 0) continue; got.push(`${labels[k]}+${added}`); if (k === 'food' || k === 'water' || k === 'medicine') { /* keep */ } } } this.addLog(`${this.ch.passive.name}：撑过暴雨的馈赠——${got.join('，')}。`, 'good'); }
      if (af.stormEndClue) { for (let i = 0; i < af.stormEndClue; i++) this.addRClue(1, `${this.ch.active.name}：潜光中记录下雨幕的轮廓，线索指向${describeZone(s.rZone.x, s.rZone.y)}。`); }
      if (pf.stormEndClearNpcWet) { let cnt = 0; for (const npc of s.npcs) if (npc.status === 'alive' && npc.wetness > 0) { npc.wetness = Math.max(0, npc.wetness - pf.stormEndClearNpcWet); cnt++; } if (cnt) this.addLog(`${this.ch.passive.name}：歌声拂过 ${cnt} 位同伴，他们的回溯值各降低 ${pf.stormEndClearNpcWet}。`, 'good'); }
      if (pf.stormEndTrustAll) { for (const npc of s.npcs) if (npc.status === 'alive') npc.trust = clamp(npc.trust + pf.stormEndTrustAll, 0, 100); this.addLog(`${this.ch.passive.name}：暴雨过后，同伴们更愿意听从你的调度，全体信任+${pf.stormEndTrustAll}。`, 'good'); }
      if (pf.cleanStormReward && !p.inActiveStormThisStorm) { if (pf.cleanStormReward.stamina) p.stamina = clamp(p.stamina + pf.cleanStormReward.stamina, 0, 100); if (pf.cleanStormReward.morale) p.morale = clamp(p.morale + pf.cleanStormReward.morale, 0, 100); this.addLog(`${this.ch.passive.name}：整场暴雨未曾入雨，誓言带来体力+${pf.cleanStormReward.stamina || 0}、精神+${pf.cleanStormReward.morale || 0}。`, 'good'); }
      if ((p.stormBuffCharges || 0) > 0) { p.stormBuffCharges--; this.addLog(`${this.ch.active.name}：本场暴雨的庇护已消耗（还剩 ${p.stormBuffCharges} 场）。`, 'info'); if (p.stormBuffCharges <= 0) { p.activeSkill = null; p.activeBuff = null; p.buffUntil = 0; } }
      if (pf.warnStackPerStorm) { p.warningStacks = (p.warningStacks || 0) + 1; this.addLog(`远方来客：第 ${p.warningStacks} 场暴雨的记忆化作星图刻度，此后暴雨预警永久额外提前 ${p.warningStacks * pf.warnStackPerStorm} 分钟。`, 'good'); }
      if ((p.stormUmbrellaRebuild || 0) > 0) { const added = this.addItem('umbrella', 1); if (added > 0) { p.stormUmbrellaRebuild--; this.addLog(`高塔余荫：暴雨结束，废墟里找回 1 把平衡伞（现有 ${s.inventory.umbrella}/${ITEM_CAPS.umbrella}，还可补回 ${p.stormUmbrellaRebuild} 把）。`, 'good'); } else { this.addLog('高塔余荫：平衡伞库存已达 5 把上限，本次余荫暂存。', 'info'); } }
      this.emit('stormEnd', { storm: st, dissolvedNow });
    }
    let megaResult = null;
    if (st.mega && s.megaEvent) {
      const m = s.megaEvent, survivors = [this.ch.name, ...s.npcs.filter(n => n.status === 'alive').map(n => CHAR_BY_ID[n.id].name)];
      const bonus = Math.round(survivors.length * MEGA_EVENT.survivorMult * 10) / 10; m.phase = 'ended'; m.poolMin = 0; m.survivors = survivors; m.survivorCount = survivors.length; m.bonus = bonus; s.megaBonusMult = Math.round(((s.megaBonusMult || 0) + bonus) * 10) / 10;
      megaResult = { title: m.title, en: m.en, survivors, survivorCount: survivors.length, bonus, contributed: m.contributed, totalMult: this.scoreBreakdown().mult };
      this.addLog(`【赤雨裁定 · 终幕】深红雨云在第四十八小时的最后一声雷响后溃散，黎明回到第七码头。本次裁定共有 ${survivors.length} 位角色存活：${survivors.join('、')}。每一份坚持都被记入终局：本局倍率 +${bonus.toFixed(1)}。`, 'good');
    }
    s.storm = null;
    s.flags = { umbrellaSavedThisStorm: false, playerRProtected: false, npcRRescued: [], autoUmbrellaChosen: false };
    s.player.umbrellaTouchedStormId = null; s.player.inActiveStormThisStorm = false;
    if (megaResult) this.emit('megaEnded', megaResult);
  }
  checkRConfirmed() {
    const z = this.s.rZone;
    if (!z.confirmed && !z.mapRevealed && z.progress >= WORLD.rClueNeed) {
      z.mapRevealed = true; z._candidateLogged = true;
      this.s.stats.cluesFound = z.clues.length;
      this.addLog(`三十条核素 R 线索相互印证，驻波边界已完成 交叉验证：${describeZone(z.x, z.y)}一带的庇护区域现已在地图上标出。`, 'good');
      this.emit('rRevealed', z);
    }
  }
  rMapRevealed() { const z = this.s.rZone; return !!(z && (z.confirmed || z.mapRevealed || z.progress >= WORLD.rClueNeed)); }
  addRClue(amount = 1, note = '') {
    const z = this.s.rZone, pf = this.pf(), p = this.s.player;
    if (z.confirmed) return false;
    const before = z.progress; z.progress = Math.min(WORLD.rClueNeed, z.progress + amount);
    if (z.progress > before && pf.clueReward && (p.clueRewardCount || 0) < pf.clueReward.max) {
      p.clueRewardCount = (p.clueRewardCount || 0) + 1; if (pf.clueReward.morale) p.morale = clamp(p.morale + pf.clueReward.morale, 0, 100);
      for (const k of ['food', 'water', 'medicine']) if (pf.clueReward[k]) this.s.inventory[k] = (this.s.inventory[k] || 0) + pf.clueReward[k];
      this.addLog(`严谨记录：新的线索被归档（${p.clueRewardCount}/${pf.clueReward.max}），精神+${pf.clueReward.morale || 0}${pf.clueReward.medicine ? `、药剂+${pf.clueReward.medicine}` : ''}。`, 'good');
    }
    z.clues.push({ text: note || `新的雨痕样本指向${describeZone(z.x, z.y)}：该处雨滴的上升速度比别处慢半拍。`, day: this.day() });
      this.checkRConfirmed();
    if (!z.confirmed) this.addLog(`雨痕分析推进：${describeZone(z.x, z.y)}存在异常折返（${z.progress}/${WORLD.rClueNeed}）。`, 'info');
    return true;
  }
  inStorm(x, y, st = this.s.storm) { return !!st && Math.hypot(x - st.center.x, y - st.center.y) <= st.radius; }
  inR(x, y) { const s = this.s, st = s && s.storm; if (this.megaActive()) return false; if (st && st.phase === 'active' && st.rDisabled) return false; const z = s.rZone; return Math.hypot(x - z.x, y - z.y) <= z.radius; }
  isBuffed(id) { const p = this.s.player; return p.activeSkill === id && this.s.now < p.buffUntil; }
  jAuraFor(npc) { const p = this.s.player, af = this.activeData(); return af.auraImmuneNpc && Math.hypot(npc.x - p.x, npc.y - p.y) <= (af.auraRadius || 3); }
  playerProtection() {
    const s = this.s, p = s.player, st = s.storm, af = this.activeData();
    if (!st || st.phase !== 'active' || !this.inStorm(p.x, p.y, st)) return 'outside';
    if (st.mega && s.megaEvent && s.megaEvent.poolMin > 0) return 'megaUmbrella';
    if (this.inR(p.x, p.y)) return 'r';
    if (af.immuneStorm) return 'immune';
    if (p.umbrellaOpen) { if (!(p.umbrellaGuardMin > 0)) { p.umbrellaGuardMin = p.umbrellaGuardTotal || UMBRELLA_BASE_MINUTES; p.umbrellaGuardTotal = p.umbrellaGuardMin; } return 'umbrella'; }
    // 旧存档/测试可能只设置 umbrellaOpen：按完整4小时兼容，实际流程始终由 guardMin 控制到期。
    if ((p.wardLeft || 0) > 0) return 'ward';
    if (p.paperShieldLeft > 0) return 'paper';
    if (af.auraImmuneNpc) return 'skill';
    return 'none';
  }
  npcProtection(npc) {
    const s = this.s, st = s.storm;
    if (!st || st.phase !== 'active' || !this.inStorm(npc.x, npc.y, st)) return 'outside';
    if (st.mega && s.megaEvent && s.megaEvent.poolMin > 0) return 'megaUmbrella';
    if (this.inR(npc.x, npc.y)) return 'r';
    if (npc.knotImmuneStormId === st.id) return 'knot';
    if (this.jAuraFor(npc) || (npc.skillImmuneUntil && s.now < npc.skillImmuneUntil)) return 'skill';
    if ((npc.umbrellaGuardMin || 0) > 0) return 'umbrella';
    return 'none';
  }
  useUmbrella() {
    const s = this.s, p = s.player, st = s.storm;
    if (s.ending) return { ok: false, msg: '观测已经结束。' };
    if (p.umbrellaOpen && p.umbrellaGuardMin > 0) return { ok: false, msg: `平衡伞已经展开了（还可抵挡 ${Math.floor(p.umbrellaGuardMin / 60)} 小时 ${Math.round(p.umbrellaGuardMin % 60)} 分）。` };
    if (st && st.mega && st.phase === 'active' && s.megaEvent && s.megaEvent.poolMin > 0) return { ok: false, msg: '赤雨裁定的共享庇护尚在生效，未贡献的个人平衡伞暂时无需开启。' };
    if (s.inventory.umbrella <= 0) return { ok: false, msg: '手边没有平衡伞了。' };
    s.inventory.umbrella--;
    p.umbrellaOpen = true; p.umbrellaTouchedStormId = null;
    const megaFixed = !!(st && st.mega && st.phase === 'active');
    const full = !megaFixed && !!p.nextUmbrellaFull; if (p.nextUmbrellaFull) p.nextUmbrellaFull = false;
    const guard = megaFixed ? MEGA_UMBRELLA_MINUTES : (full ? UMBRELLA_BASE_MINUTES : this.umbrellaEffectiveMinutes());
    p.umbrellaGuardMin = guard; p.umbrellaGuardTotal = guard;
    const pf = this.pf(), extra = [], stormKey = st ? st.id : 'calm';
    if (pf.umbrellaCleanse && p.wetness > 0) { const cut = Math.min(p.wetness, pf.umbrellaCleanse); p.wetness -= cut; if (cut >= 1) extra.push(`清除回溯值${Math.round(cut)}`); }
    if (pf.umbrellaWardFirst && p.umbrellaWardStormId !== stormKey) { p.umbrellaWardStormId = stormKey; this.addWard(pf.umbrellaWardFirst); extra.push(`护盾+${pf.umbrellaWardFirst}`); }
    if (p.umbrellaAllyGuardLeft > 0) { const n = this.nearestAliveNpc(); if (n) { n.umbrellaGuardMin = (n.umbrellaGuardMin || 0) + p.umbrellaAllyGuardLeft; extra.push(`${CHAR_BY_ID[n.id].name}获得${Math.round(p.umbrellaAllyGuardLeft / 60)}小时庇护`); } p.umbrellaAllyGuardLeft = 0; }
    const pen = megaFixed ? 0 : Math.round((1 - guard / UMBRELLA_BASE_MINUTES) * 100);
    const msg = megaFixed ? `撑开个人平衡伞：库存剩余 ${s.inventory.umbrella}/${ITEM_CAPS.umbrella} 把；赤雨裁定期间，这把伞固定抵挡 1 小时（不受任何强度、技能或角色效果影响）。` : `撑开平衡伞：库存剩余 ${s.inventory.umbrella}/${ITEM_CAPS.umbrella} 把；这把伞可抵挡 ${Math.floor(guard / 60)} 小时 ${Math.round(guard % 60)} 分暴雨（强度削减${pen}%${full ? '，已由骑士拆解抵消' : ''}）。`;
    this.addLog(megaFixed ? `你撑开了个人平衡伞。赤雨裁定之下，伞面只定格了 1 小时的庇护；它只能保护你，不会分给同行者。${extra.length ? '同时' + extra.join('、') + '。' : ''}` : `你撑开了平衡伞。调和仪轻轻一震：${full ? '改造后的伞面完整展开 4 小时庇护' : `暴雨强度削减 ${pen}%，仅能抵挡 ${Math.floor(guard / 60)} 小时 ${Math.round(guard % 60)} 分`}。${extra.length ? '同时' + extra.join('、') + '。' : ''}`, 'good');
    this.emit('umbrellaOpen', { guardMin: guard, totalMin: guard, pen });
    return { ok: true, msg };
  }
  attemptKnot() {
    const s = this.s, p = s.player, st = s.storm;
    if (s.ending) return { ok: false, msg: '观测已经结束。' };
    if (!st || st.phase !== 'active' || !this.inStorm(p.x, p.y, st)) return { ok: false, msg: '霍夫曼结只能在暴雨中、无处可逃时尝试。' };
    if (this.playerProtection() !== 'none') return { ok: false, msg: '你目前有护具或庇护在生效，不需要冒险打结。' };
    if (s.inventory.knot <= 0) return { ok: false, msg: '手边没有霍夫曼结了。' };
    s.inventory.knot--;
    s.stats.knotAttempts++;
    const roll = this.rng();
    const chance = this.knotChance(), pct = (chance * 100).toFixed(chance < .01 ? 2 : (Math.abs(chance * 100 - Math.round(chance * 100)) < 1e-6 ? 0 : 2));
    const success = roll < chance;
    if (success) {
      s.stats.savedByKnot++;
      s.flags.knotSaved = true;
      p.wetness = 0;
      const safe = this.escapePoint(p.x, p.y, st.center, st.radius + 1.0);
      p.x = safe.x; p.y = safe.y; p.path = []; p.moving = false;
      p.umbrellaTouchedStormId = st.id;
      this.addLog(`霍夫曼结在雨中绷紧、回环、闭合。第八个交叉点亮了一下——${pct} 的奇迹发生了。你被推出了雨幕。`, 'good');
      this.emit('knotResult', { success: true, roll, chance });
    } else {
      p.wetness = 100;
      this.addLog(`绳结在指尖松开。${pct} 的奇迹没有发生，雨滴穿过了你的身体。`, 'bad');
      this.dissolvePlayer('knot');
      this.emit('knotResult', { success: false, roll, chance });
    }
    return { ok: true, success, roll, chance, msg: success ? '奇迹发生了' : '绳结散开了' };
  }
  dissolvePlayer(cause) {
    const s = this.s;
    if (s.ending) return;
    s.ending = { type: 'dissolved', cause, day: this.day(), stormId: s.storm ? s.storm.id : 0, area: s.storm ? this.areaLabel(s.storm.center) : '街区' };
    s.player.moving = false; s.player.path = [];
    s.paused = true;
    this.addLog(`第 ${this.day()} 日，${this.ch.name}被暴雨回溯，溶解于雨幕。观测终止。`, 'bad');
    this.emit('ending', s.ending);
  }
  useSkill() {
    const s = this.s, p = s.player, ch = this.ch, a = this.skillBook.a || {};
    if (s.ending) return { ok: false, msg: '观测已经结束。' };
    if (this.megaActive()) return { ok: false, msg: '赤雨裁定生效期间，所有角色的主动技能暂时失效，直到暴雨结束。' };
    if (s.now < p.cooldownUntil) return { ok: false, msg: `「${ch.active.name}」尚未就绪（还需 ${Math.ceil((p.cooldownUntil - s.now) / 60 * 2) / 2} 小时）。` };
    const isFreeCast = (p.freeCasts || 0) > 0; if (isFreeCast) p.freeCasts--;
    p.cooldownUntil = isFreeCast ? s.now : s.now + (a.cd || 10) * 60;
    const notes = [], inst = a.instant || {};
    if (inst.morale) { p.morale = clamp(p.morale + inst.morale, 0, 100); notes.push(`精神+${inst.morale}`); }
    if (inst.stamina) { p.stamina = clamp(p.stamina + inst.stamina, 0, 100); notes.push(`体力+${inst.stamina}`); }
    for (const [k, label] of [['food', '食物'], ['water', '饮水'], ['medicine', '药剂'], ['umbrella', '平衡伞'], ['knot', '霍夫曼结']]) if (inst[k]) { const added = this.addItem(k, inst[k]); if (added > 0) notes.push(`${label}+${added}`); else notes.push(`${label}已达上限${ITEM_CAPS[k]}${k === 'umbrella' ? '把' : '枚'}`); }
    if (inst.trustAll) { for (const n of s.npcs) if (n.status === 'alive') n.trust = clamp(n.trust + inst.trustAll, 0, 100); notes.push(`全体同伴信任+${inst.trustAll}`); }
    if (a.npcMorale) { let cnt = 0; for (const n of s.npcs) if (n.status === 'alive') { n.morale = clamp(n.morale + a.npcMorale, 0, 100); cnt++; } notes.push(`${cnt} 位同伴精神+${a.npcMorale}`); }
    if (a.npcStamina) { let cnt = 0; for (const n of s.npcs) if (n.status === 'alive') { n.stamina = clamp(n.stamina + a.npcStamina, 0, 100); cnt++; } notes.push(`${cnt} 位同伴体力+${a.npcStamina}`); }
    if (inst.trustNearest) { const n = this.nearestAliveNpc(); if (n) { n.trust = clamp(n.trust + inst.trustNearest, 0, 100); notes.push(`${CHAR_BY_ID[n.id].name}信任+${inst.trustNearest}`); } }
    if (inst.clue) { this.addRClue(inst.clue, `${ch.active.name}：${ch.name}循着雨里的痕迹找到了新的路标。`); notes.push(`核素 R 线索+${inst.clue}`); }
    if (a.convert) {
      const cv = a.convert;
      if ((s.inventory[cv.from] || 0) >= cv.need && (cv.give < 0 || this.addItem(cv.to, cv.give) > 0)) { s.inventory[cv.from] -= cv.need; if (cv.give < 0) s.inventory[cv.to] = Math.max(0, (s.inventory[cv.to] || 0) + cv.give); notes.push(`${({ food: '食物', water: '饮水', medicine: '药剂', umbrella: '平衡伞', knot: '霍夫曼结' })[cv.from]}-${cv.need}，${({ food: '食物', water: '饮水', medicine: '药剂', umbrella: '平衡伞', knot: '霍夫曼结' })[cv.to]}${cv.give >= 0 ? '+' : ''}${cv.give}`); }
      else notes.push('没有可交换的食物');
    }
    if (a.knotStacks) { const kCap = Math.max(0, (a.knotCap ?? 0.73) - (this.pf().knotChance ?? WORLD.knotChance)); const beforeK = p.knotStackBonus || 0; p.knotStackBonus = clamp(beforeK + a.knotStacks * .01, 0, kCap); notes.push(p.knotStackBonus > beforeK ? `霍夫曼结成功率永久+${Math.round((p.knotStackBonus - beforeK) * 100)}%（现在 ${(this.knotChance() * 100).toFixed(2)}%）` : '霍夫曼结成功率已达上限 73%'); }
    if (a.stacks) { p.permSearch = Math.min(a.stacks.cap, (p.permSearch || 0) + a.stacks.search); p.permMoraleCut = Math.min(a.stacks.cap, (p.permMoraleCut || 0) + a.stacks.moraleCost); notes.push(`搜寻产出永久+${Math.round(p.permSearch * 100)}%，精神消耗永久-${Math.round(p.permMoraleCut * 100)}%`); }
    if (a.wetCleanse) { const before = p.wetness; p.wetness = Math.max(0, p.wetness - a.wetCleanse); notes.push(`回溯值-${Math.round(before - p.wetness)}`); }
    if (a.rootMin) { p.rootedUntil = Math.max(p.rootedUntil || 0, s.now + a.rootMin); p.path = []; p.moving = false; p.pendingMeta = null; notes.push(`无法移动 ${a.rootMin / 60} 小时`); }
    if (a.freeze) { s.freezeReal += a.freeze; notes.push(`时间与暴雨凝滞 ${a.freeze} 秒`); }
    if (a.revealMin) { s.revealedNextUntil = Math.max(s.revealedNextUntil || 0, s.now + a.revealMin); notes.push('下一场暴雨位置已揭示'); }
    if (a.starHint) { const z = s.rZone, dx = z.x - p.x, dy = z.y - p.y; z.starHint = true; z.hintDir = bearingName(dx, dy); z.hintBearing = Math.atan2(dy, dx); notes.push(`核素 R 方向：${z.hintDir}方`); }
    if (a.delayStormMin) { if (!s.storm && s.nextStormAt > s.now) { s.nextStormAt += a.delayStormMin; notes.push(`下一场暴雨延后 ${a.delayStormMin / 60} 小时`); } else notes.push('暴雨已经临近，无法延后'); }
    if (a.revealAllSec) { s.revealedAllUntil = Math.max(s.revealedAllUntil || 0, a.revealAllSec); notes.push(`所有补给点与同伴现形 ${a.revealAllSec} 秒`); }
    if (a.revealNearSites) {
      const near = [...SITE_DATA].sort((x, y) => Math.hypot(siteCenter(x).x - p.x, siteCenter(x).y - p.y) - Math.hypot(siteCenter(y).x - p.x, siteCenter(y).y - p.y)).slice(0, a.revealNearSites);
      for (const site of near) { const st = this.siteState(site.id); st.revealed = true; if (a.resetSites === a.revealNearSites) { st.nextReadyAt = s.now; st.charged = !!a.charged; } }
      s.revealedSitesUntil = Math.max(s.revealedSitesUntil || 0, s.now + 480); notes.push(`最近 ${near.length} 处补给点已标出`);
      if (a.resetSites && a.resetSites !== a.revealNearSites) { let left = a.resetSites; for (const site of near) { if (left <= 0) break; const st = this.siteState(site.id); st.nextReadyAt = s.now; st.charged = !!a.charged; left--; } }
    } else if (a.resetSites) {
      const cooling = s.sites.filter(st => st.nextReadyAt > s.now).sort((x, y) => { const A = SITE_BY_ID[x.id], B = SITE_BY_ID[y.id]; return Math.hypot(siteCenter(A).x - p.x, siteCenter(A).y - p.y) - Math.hypot(siteCenter(B).x - p.x, siteCenter(B).y - p.y); }).slice(0, a.resetSites);
      for (const st of cooling) { st.nextReadyAt = s.now; st.charged = !!a.charged; }
      notes.push(`${cooling.length} 处补给点恢复库存${a.charged && cooling.length ? '并获额外增益' : ''}`);
    }
    if (a.clue) { /* applied via inst.clue above when given; top-level clue also supported */ }
    if (a.clue && !inst.clue) { this.addRClue(a.clue, `${ch.active.name}：${ch.name}在雨幕缝隙里找到了新的路标。`); notes.push(`核素 R 线索+${a.clue}`); }
    if (a.clueCharges) { p.clueCharges = (p.clueCharges || 0) + a.clueCharges; notes.push(`接下来 ${a.clueCharges} 次搜寻必得线索`); }
    if (a.paperShield) { p.paperShieldLeft = Math.min(100, (p.paperShieldLeft || 0) + a.paperShield); notes.push(`纸伞护盾+${a.paperShield}`); }
    if (a.nextUmbrellaFull) { p.nextUmbrellaFull = true; notes.push('下一次撑开的平衡伞不受暴雨强度削弱，完整抵挡4小时'); }
    if (a.umbrellaGain) { const added = this.addItem('umbrella', a.umbrellaGain); if (added > 0) notes.push(`平衡伞+${added}（现有${s.inventory.umbrella}/${ITEM_CAPS.umbrella}把）`); else notes.push(`平衡伞库存已达上限${ITEM_CAPS.umbrella}把`); }
    if (a.umbrellaAllyGuardMin) { p.umbrellaAllyGuardLeft = (p.umbrellaAllyGuardLeft || 0) + a.umbrellaAllyGuardMin; notes.push(`下一次撑开平衡伞时，最近同伴额外获得${Math.round(a.umbrellaAllyGuardMin / 60)}小时庇护`); }
    if (a.doubleSearch) { p.doubleSearches = (p.doubleSearches || 0) + a.doubleSearch; notes.push(`接下来 ${a.doubleSearch} 次搜寻产出翻倍`); }
    if (a.searchFlat) { p.searchFlat = { count: a.searchFlat.count, food: a.searchFlat.food || 0, water: a.searchFlat.water || 0, medicine: a.searchFlat.medicine || 0 }; notes.push(`接下来 ${a.searchFlat.count} 次搜寻有额外物资`); }
    if (a.afterSearch) { p.afterSearchLeft = a.afterSearch.charges; p.afterSearchSpec = { ...a.afterSearch, until: s.now + (a.dur || 480) }; notes.push(`接下来 ${a.afterSearch.charges} 次搜寻有额外奖励`); }
    if (a.medCharges) { p.medChargesLeft = a.medCharges.charges; p.medChargeBonus = { ...a.medCharges }; notes.push(`接下来 ${a.medCharges.charges} 次药剂有额外恢复`); }
    if (a.eventGuarantee) { p.guaranteeEvents = (p.guaranteeEvents || 0) + a.eventGuarantee; notes.push(`接下来 ${a.eventGuarantee} 次搜寻必定遇到事件`); }
    if (a.searchExtra) { p.searchExtra = { food: a.searchExtra.food || 0, water: a.searchExtra.water || 0, medicine: a.searchExtra.medicine || 0, left: a.searchExtra.charges }; notes.push(`接下来 ${a.searchExtra.charges} 次搜寻有额外物资`); }
    if (a.stormUmbrellaCharges) { p.stormUmbrellaRebuild = a.stormUmbrellaCharges; notes.push(`持续期间暴雨结束可补回平衡伞（最多 ${a.stormUmbrellaCharges} 把，库存上限${ITEM_CAPS.umbrella}把）`); }
    if (a.nearestNpc) { const n = s.npcs.filter(q => q.status === 'alive').sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0]; if (n) { if (a.nearestNpc.trust) n.trust = clamp(n.trust + a.nearestNpc.trust, 0, 100); if (a.nearestNpc.wetCleanse) n.wetness = Math.max(0, n.wetness - a.nearestNpc.wetCleanse); notes.push(`${CHAR_BY_ID[n.id].name}回溯值降低 ${a.nearestNpc.wetCleanse || 0}、信任+${a.nearestNpc.trust || 0}`); } else notes.push('附近没有存活同伴'); }
    if (a.ward) { this.addWard(a.ward); notes.push(`发条护盾+${a.ward}`); }
    if (a.talkCharges) { p.talkChargeLeft = a.talkCharges; notes.push(`接下来 ${a.talkCharges} 次交谈有茶会回赠`); }
    if (a.talkCharges) p.talkChargeLeft = a.talkCharges;
    if (a.shortenStorm) { if (s.storm) { const cur = s.storm; if (cur.phase === 'warning') { cur.durationMin *= 1 - a.shortenStorm; cur.endAt = cur.startAt + cur.durationMin; } else { cur.endAt = Math.max(s.now + 30, s.now + (cur.endAt - s.now) * (1 - a.shortenStorm)); cur.durationMin = cur.endAt - cur.startAt; } notes.push(`暴雨持续时间缩短 ${Math.round(a.shortenStorm * 100)}%`); } else if (s.nextStormSpec) { s.nextStormSpec.durationMin *= 1 - a.shortenStorm; notes.push(`下一场暴雨持续时间缩短 ${Math.round(a.shortenStorm * 100)}%`); } }
    if (a.shrinkStorm) { if (s.storm) { s.storm.radius = Math.max(2, s.storm.radius * (1 - a.shrinkStorm)); } else if (s.nextStormSpec) { s.nextStormSpec.radius = Math.max(2, s.nextStormSpec.radius * (1 - a.shrinkStorm)); } notes.push(`暴雨半径缩小 ${Math.round(a.shrinkStorm * 100)}%`); }
    if (a.warnBoostMin) { s.warnBoostUntil = Math.max(s.warnBoostUntil || 0, s.now + (a.warnBoostDur || 480)); s.warnBoostExtra = Math.max(s.warnBoostExtra || 0, a.warnBoostMin); notes.push(`接下来 ${(a.warnBoostDur || 480) / 60} 小时内的暴雨预警额外提前 ${a.warnBoostMin / 60} 小时`); }
    if (a.etudeQueue) { p.etudeQueue = a.etudeQueue.map(x => ({ ...x })); notes.push(`四重奏余音：接下来 ${p.etudeQueue.length} 次搜寻依次获得额外奖励`); }
    if (a.freeConsume) { p.freeConsumeLeft = a.freeConsume; p.freeConsumeUntil = s.now + (a.freeConsumeDur || 360); notes.push(`接下来 ${a.freeConsume} 次饮食不消耗库存`); }
    if (a.decoy) { const beforeD = p.decoyCharges || 0; p.decoyCharges = Math.min(2, beforeD + a.decoy); notes.push(`林间替身 ×${p.decoyCharges}（每局最多 2 个）${p.decoyCharges === beforeD ? '，已达上限' : ''}`); }
    if (a.nextSkillFree && !isFreeCast) { p.freeCasts = 1; notes.push('下一次主动技能不进入冷却'); }
    if (a.buff && a.buff.visitRestock) p.restockedSites = [];
    const alertNpc = (npc) => {
      if (npc.status !== 'alive') return; npc.warned = true; npc.frozenInPanic = false; npc.panic = false;
      if (s.storm && !s.storm.mega && (s.storm.phase === 'warning' || s.storm.phase === 'active') && this.inStorm(npc.x, npc.y, s.storm) && !npc.fleeing) { npc.fleeing = true; npc.fleeTarget = this.escapeTarget(npc.x, npc.y, s.storm); npc.scavengeTarget = null; npc.wanderTarget = null; npc.path = []; npc.pathKind = 'flee'; }
    };
    if (a.alertAll || a.calmNpcs) { for (const npc of s.npcs) alertNpc(npc); notes.push('所有存活同伴已警觉'); }
    if (a.alertNearest) { const near = s.npcs.filter(n => n.status === 'alive').sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y)).slice(0, a.alertNearest.count || 3); for (const npc of near) { alertNpc(npc); npc.trust = clamp(npc.trust + (a.alertNearest.trust || 0), 0, 100); } notes.push(`最近 ${near.length} 位同伴已警觉`); }
    if (a.clearNpcWetness) { let n = 0; for (const npc of s.npcs) if (npc.status === 'alive' && npc.wetness > 0) { npc.wetness = Math.max(0, npc.wetness - a.clearNpcWetness); n++; } notes.push(`${n} 位同伴回溯值降低`); }
    if (a.retreat) {
      let options = SITE_DATA.filter(st => !s.storm || s.storm.phase !== 'active' || !this.inStorm((st.x0 + st.x1 + 1) / 2, (st.y0 + st.y1 + 1) / 2)); if (!options.length) options = SITE_DATA;
      let best = options[0], bd = 1e9; for (const st of options) { const c = siteCenter(st), d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = st; } }
      const c = siteCenter(best), nw = nearestWalkable(c.x, c.y, p); p.x = nw.x; p.y = nw.y; p.path = []; p.moving = false; p.pendingMeta = null; p.wetness = Math.max(0, p.wetness - (a.wetCleanse || 0)); notes.push(`脱身至【${best.short}】`);
    }
    if (a.buff) { p.activeSkill = ch.id; p.buffUntil = a.stormCharges ? s.now + WORLD.days * WORLD.dayMinutes * 2 : s.now + (a.dur || 240); p.activeBuff = { ...a.buff }; if (a.stormCharges) p.stormBuffCharges = a.stormCharges; }
    this.clampInventory();
    const msg = `发动「${ch.active.name}」：${a.t}` + (notes.length ? `（${notes.join('；')}）` : '');
    this.addLog(msg, 'good');
    return { ok: true, msg, notes };
  }
  nearestAliveNpc(from = this.s.player) {
    let best = null, bd = 1e9;
    for (const n of this.s.npcs) {
      if (n.status !== 'alive') continue;
      const d = Math.hypot(n.x - from.x, n.y - from.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  consume(item) {
    const s = this.s, p = s.player, inv = s.inventory, pf = this.pf(), af = this.activeData();
    if (inv[item] <= 0) return { ok: false, msg: '已经没有可用的了。' };
    // 行动错乱：45% 概率拿错物品——从其他有库存的消耗品里随机误用一份。
    if (p.confused) { const others = ['food', 'water', 'medicine'].filter(k => k !== item && (inv[k] || 0) > 0); if (others.length && this.rng() < 0.45) { const wrong = others[Math.floor(this.rng() * others.length)]; this.addLog(`行动错乱：你本想用${({ food: '食物', water: '饮水', medicine: '药剂' })[item]}，手里却拿起了${({ food: '食物', water: '饮水', medicine: '药剂' })[wrong]}……`, 'warn'); item = wrong; } }
    let free = false, freeKind = '';
    if (item === 'medicine' && pf.medFreePerStorm) {
      const key = s.storm ? `storm:${s.storm.id}` : `calm:${s.stormSeq}`;
      if (p.medFreeKey !== key) { p.medFreeKey = key; free = true; freeKind = '战地药匣'; }
    }
    if ((item === 'food' || item === 'water') && (p.freeConsumeLeft || 0) > 0 && s.now < (p.freeConsumeUntil || 0)) { p.freeConsumeLeft--; free = true; freeKind = '蘑菇宴'; }
    if (!free) inv[item]--;
    else this.addLog(`${freeKind}：这一份${item === 'food' ? '食物' : item === 'water' ? '饮水' : '药剂'}不消耗库存。`, 'good');
    const medMul = 1 + (pf.med || 0) + (af.med || 0), foodMul = 1 + (pf.eat || 0) + (af.eat || 0);
    let result;
    if (item === 'food') {
      const h = Math.round(16 * foodMul), mm = 4 + (pf.foodMorale || 0); p.stamina = clamp(p.stamina + h, 0, 100); p.morale = clamp(p.morale + mm, 0, 100);
      result = { ok: true, msg: '食物已食用。', stamina: h, morale: mm };
    } else if (item === 'water') {
      const h = Math.round(8 * foodMul), extra = pf.drinkStamina || 0, mm = 6 + (pf.waterMorale || 0); p.stamina = clamp(p.stamina + h + extra, 0, 100); p.morale = clamp(p.morale + mm, 0, 100);
      if (pf.waterNextSearch) { p.nextSearchBonus = Math.min(pf.waterNextMax || .4, (p.nextSearchBonus || 0) + pf.waterNextSearch); this.addLog(`风与浪的合奏：下一次搜寻产出将额外+${Math.round(p.nextSearchBonus * 100)}%。`, 'good'); }
      result = { ok: true, msg: '饮水已饮用。', stamina: h + extra, morale: mm };
    } else if (item === 'medicine') {
      // 正式1.0：药剂改为恢复健康值（不再恢复体力/精神）；角色的药剂恢复加成、强化配方与额外健康加成均作用于健康。
      const beforeH = clamp(p.health == null ? 100 : p.health, 0, 100); let heal = Math.round(24 * medMul), extraText = '';
      if ((p.medChargesLeft || 0) > 0 && p.medChargeBonus) { heal += p.medChargeBonus.health || 0; p.medChargesLeft--; extraText = '（改良配方生效）'; }
      heal += pf.medBonusHealth || 0;
      p.health = clamp(beforeH + heal, 0, 100); const healed = Math.round(p.health - beforeH);
      result = { ok: true, msg: `药剂已使用：健康+${healed}。`, health: healed, requestedHeal: heal, extraText, healthBefore: Math.round(beforeH), healthAfter: Math.round(p.health) };
    } else return { ok: false, msg: '无法使用。' };
    result.item = item;
    // 自然回馈：食用食物/饮水有概率返还 1 份
    if (!free && pf.consumeRefund && pf.consumeRefund.items.includes(item) && this.rng() < pf.consumeRefund.chance) { inv[item]++; this.addLog(`${this.ch.passive.name}：自然回馈，返还 1 份${item === 'food' ? '食物' : '饮水'}。`, 'good'); result.refunded = true; }
    if (item === 'medicine') this.addLog(`药剂${result.extraText || ''}生效：健康+${result.health}（${result.healthBefore} → ${result.healthAfter}）。`, 'good');
    else this.addLog(`${item === 'food' ? '你吃下一些食物' : '清水润过干涩的喉咙'}：体力+${result.stamina}、精神+${result.morale}。`, 'good');
    return result;
  }
  siteState(id) { return this.s.sites.find(st => st.id === id); }
  searchSite(id, allowEvent = true) {
    const s = this.s, st = this.siteState(id), site = SITE_BY_ID[id];
    if (!st || !site) return { ok: false, msg: '没有这个地方。' };
    const c = siteCenter(site);
    if (Math.hypot(c.x - s.player.x, c.y - s.player.y) > 3.6) return { ok: false, msg: '离那里太远了，先走近一些。' };
    if (st.nextReadyAt > s.now) return { ok: false, msg: '这里已经被翻遍了，过一阵再来。', cooling: (st.nextReadyAt - s.now) };
    const r = this.rng, diff = this.diff, ch = this.ch, p = s.player, pf = this.pf(), af = this.activeData();
    // 行动错乱：40% 概率在补给点翻得一塌糊涂、这次搜寻一无所获（仍进入冷却）。
    if (p.confused && r() < 0.40) { st.uses++; st.nextReadyAt = s.now + 10 * 60 * (pf.siteCooldownMul || 1); st.charged = false; s.stats.searches++; this.addLog(`行动错乱：你在【${site.short}】翻乱了货架，回过神来什么也没拿稳。`, 'bad'); return { ok: true, loot: { food: 0, water: 0, medicine: 0, umbrella: 0, knot: 0 }, clueGain: false, eventId: null, chocolate: false, extraNotes: ['行动错乱：这次搜寻一无所获'], yieldMul: 0, confusedFail: true, msg: '行动错乱：这次搜寻一无所获。' }; }
    const loot = { food: 0, water: 0, medicine: 0, umbrella: 0, knot: 0 };
    // ---- 搜寻产出倍率：所有被动/主动/永久叠层都真实进入同一乘区 ----
    let yieldMul = 1 + (pf.search || 0) + (af.search || 0) + (p.permSearch || 0);
    if (p.morale < 25) yieldMul *= 0.80; // 精神低落：心神不宁，搜寻产出-20%
    const survivedDays = Math.floor(Math.max(0, s.now - s.startTime) / WORLD.dayMinutes);
    if (pf.dailySearch) yieldMul += Math.min(pf.dailySearchCap ?? Infinity, pf.dailySearch * survivedDays);
    if (pf.nightSearch && this.isNight()) yieldMul += pf.nightSearch;
    if (pf.soloSearch && !s.npcs.some(n => n.status === 'alive' && Math.hypot(n.x - p.x, n.y - p.y) < 5.5)) yieldMul += pf.soloSearch;
    if (pf.umbrellaSearch) yieldMul += Math.min(pf.umbrellaSearch.max, s.inventory.umbrella) * pf.umbrellaSearch.per;
    if (pf.highMoraleSearch && p.morale >= pf.highMoraleSearch.at) yieldMul += pf.highMoraleSearch.bonus;
    if (p.nextSearchBonus) { yieldMul += p.nextSearchBonus; var usedNextBonus = p.nextSearchBonus; p.nextSearchBonus = 0; }
    // 官方1.0：物资大砍——期望拾取量乘以 lootMul（三档 0.55/0.46/0.36），用随机取整保留“可能翻空”的稀缺感。
    const mul = diff.lootMul * yieldMul * (st.charged ? 1.15 : 1);
    const addRange = (key, range) => { let v = range[0] + Math.floor(r() * (range[1] - range[0] + 0.999)); if (v > 0) { const scaled = v * mul; let out = Math.floor(scaled); if (r() < scaled - out) out++; return out; } return 0; };
    const cutCount = (v, keep) => { const scaled = v * keep; let out = Math.floor(scaled); if (r() < scaled - out) out++; return out; };
    loot.food += addRange('food', site.loot.food || [0, 0]);
    // 正式1.0：水、药超大幅度削减（基础掉落再乘 30% / 22%），伞、结仅在首次到访以极低概率出现（7% / 6%）。
    loot.water += cutCount(addRange('water', site.loot.water || [0, 0]), 0.30);
    loot.medicine += cutCount(addRange('medicine', site.loot.medicine || [0, 0]), 0.22);
    if (st.uses === 0) { if (site.loot.umbrellaGuaranteed && r() < 0.07) loot.umbrella += 1; if (site.loot.knotGuaranteed && r() < 0.06) loot.knot = Math.min(ITEM_CAPS.knot, loot.knot + 1); }
    if (st.charged) { if (r() < 0.50) { const cn = r() < 0.5 ? 'food' : 'water'; loot[cn] += 1; } }
    if (site.loot.morale) { const before = p.morale; p.morale = clamp(before + site.loot.morale, 0, 100); loot.morale = p.morale - before; }
    if (p.doubleSearches > 0) { loot.food *= 2; loot.water *= 2; loot.medicine *= 2; p.doubleSearches--; }
    // 主动「接下来 N 次搜寻额外获得」类效果
    const extraNotes = []; const conflict = this.resolveSupplyConflict(site, c); if (conflict) extraNotes.push(conflict.note);
    if (usedNextBonus) extraNotes.push(`风与浪的余韵：产出倍率+${Math.round(usedNextBonus * 100)}%`);
    if (p.etudeQueue && p.etudeQueue.length) { const q = p.etudeQueue.shift(), labels = { food: '食物', water: '饮水', medicine: '药剂', morale: '精神', stamina: '体力' }; const parts = []; for (const [k, v] of Object.entries(q)) { if (k === 'morale') p.morale = clamp(p.morale + v, 0, 100); else if (k === 'stamina') p.stamina = clamp(p.stamina + v, 0, 100); else loot[k] += v; parts.push(`${labels[k]}+${v}`); } extraNotes.push(`四重奏：${parts.join('、')}`); }
    if (p.searchFlat && p.searchFlat.count > 0) { loot.food += p.searchFlat.food || 0; loot.water += p.searchFlat.water || 0; loot.medicine += p.searchFlat.medicine || 0; p.searchFlat.count--; extraNotes.push(`额外搜寻物资：食物+${p.searchFlat.food || 0}、饮水+${p.searchFlat.water || 0}`); if (p.searchFlat.count <= 0) p.searchFlat = null; }
    if (p.searchExtra && p.searchExtra.left > 0) { loot.food += p.searchExtra.food || 0; loot.water += p.searchExtra.water || 0; loot.medicine += p.searchExtra.medicine || 0; p.searchExtra.left--; extraNotes.push(`加餐：食物+${p.searchExtra.food || 0}`); }
    if ((p.afterSearchLeft || 0) > 0 && p.afterSearchSpec && s.now <= p.afterSearchSpec.until) {
      const spec = p.afterSearchSpec; p.afterSearchLeft--; if (spec.morale) { p.morale = clamp(p.morale + spec.morale, 0, 100); extraNotes.push(`精神+${spec.morale}`); } if (spec.water) { loot.water += spec.water; extraNotes.push(`饮水+${spec.water}`); } if (spec.stamina) { p.stamina = clamp(p.stamina + spec.stamina, 0, 100); extraNotes.push(`体力+${spec.stamina}`); }
    }
    // 甜巧克力：搜寻时概率获得，立即恢复体力/精神
    let chocolate = false;
    if (pf.chocolate && r() < pf.chocolate.chance) { chocolate = true; p.stamina = clamp(p.stamina + pf.chocolate.stamina, 0, 100); p.morale = clamp(p.morale + pf.chocolate.morale, 0, 100); extraNotes.push(`甜巧克力：体力+${pf.chocolate.stamina}、精神+${pf.chocolate.morale}`); }
    // 概率额外补给品
    if (pf.searchBonusItem && r() < pf.searchBonusItem.chance) { const it = pf.searchBonusItem.item, amt = pf.searchBonusItem.amount || 1; loot[it] += amt; extraNotes.push(`${({ food: '食物', water: '饮水', medicine: '药剂' })[it]}+${amt}`); }
    // 幸运筹码：概率本次搜寻所有物资双倍
    let jackpot = false;
    if (pf.searchJack && r() < pf.searchJack.chance) { jackpot = true; const jm = pf.searchJack.mul || 2; for (const k of ['food', 'water', 'medicine', 'umbrella', 'knot']) if (loot[k] > 0) loot[k] = Math.max(1, Math.round(loot[k] * jm)); extraNotes.push(`幸运筹码：本次搜寻物资 ×${jm}`); }
    for (const k of ['food', 'water', 'medicine', 'umbrella', 'knot']) { const added = this.addItem(k, loot[k]); loot[k] = added; }
    // 收藏品：每次成功搜寻必得 1 件，品质概率按 彩2% / 金8% / 紫20% / 蓝30% / 绿40%。
    const collected = this.rollCollectible();
    st.uses++; st.nextReadyAt = s.now + 10 * 60 * (pf.siteCooldownMul || 1); st.charged = false; s.stats.searches++;
    if (pf.searchMorale) { p.morale = clamp(p.morale + pf.searchMorale, 0, 100); extraNotes.push(`搜索余韵：精神+${pf.searchMorale}`); }
    if (pf.nightSearchMorale && this.isNight()) { p.morale = clamp(p.morale + pf.nightSearchMorale, 0, 100); extraNotes.push(`暗处行走：精神+${pf.nightSearchMorale}`); }
    // ---- 永久叠层与每次搜寻触发的被动 ----
    if (pf.perSearchEvent) { const beforeEv = p.eventPerSearchStack || 0; p.eventPerSearchStack = Math.min(pf.perSearchEventCap ?? Infinity, beforeEv + pf.perSearchEvent); const gainEv = p.eventPerSearchStack - beforeEv; extraNotes.push(gainEv > 0.0001 ? `事件正向收益永久+${Math.round(gainEv * 100)}%（现${Math.round(p.eventPerSearchStack * 100)}%）` : '事件正向收益已达上限'); }
    if (pf.clueEverySearches) { p.searchCounter = (p.searchCounter || 0) + 1; if (p.searchCounter % pf.clueEverySearches.n === 0) { this.addRClue(pf.clueEverySearches.clue, `${ch.passive.name}：证物在搜寻中连成一线，指向${describeZone(s.rZone.x, s.rZone.y)}。`); extraNotes.push(`核素 R 线索+${pf.clueEverySearches.clue}`); } }
    if (pf.searchPaperShield) { p.paperShieldLeft = Math.min(100, Math.min(pf.searchPaperShield.cap, (p.paperShieldLeft || 0) + pf.searchPaperShield.gain)); extraNotes.push(`纸伞护盾+${pf.searchPaperShield.gain}`); }
    const gain = [];
    if (loot.food) gain.push(`食物+${loot.food}`); if (loot.water) gain.push(`饮水+${loot.water}`); if (loot.medicine) gain.push(`药剂+${loot.medicine}`);
    if (loot.umbrella) gain.push(`平衡伞+${loot.umbrella}`); if (loot.knot) gain.push(`霍夫曼结+${loot.knot}`); if (loot.morale) gain.push(`精神+${loot.morale}`);
    gain.push(`收藏品：${this.collectibleLabel(collected)}（+${COLLECTIBLE_QUALITIES[collected.quality].points}分）`);
    const extras = extraNotes.length ? ` ${extraNotes.join('，')}。` : '';
    this.addLog(`【${site.short}】${site.flavor} ${gain.length ? gain.join('，') + '。' : '这一次只找到一些旧报纸。'}${extras}`, 'good');
    // ---- 线索：必得次数 / 概率加成 ----
    let clueGain = false;
    if ((p.clueCharges || 0) > 0) { p.clueCharges--; clueGain = this.addRClue(1, `在【${site.short}】找到的记录提到：${describeZone(s.rZone.x, s.rZone.y)}的雨痕与别处不同。`); }
    else { const cc = (site.loot.clueChance || 0) + (pf.searchClue || 0) + (af.searchClue || 0); if (cc > 0 && r() < cc) clueGain = this.addRClue(1, `在【${site.short}】找到的记录提到：${describeZone(s.rZone.x, s.rZone.y)}的雨痕与别处不同。`); }
    // ---- 事件：必定触发次数 / 默认 30% ----
    let eventId = null;
    if (allowEvent) { if ((p.guaranteeEvents || 0) > 0) { p.guaranteeEvents--; eventId = this.pickEvent(); } else if (r() < 0.30) eventId = this.pickEvent(); }
    if (eventId && pf.eventClue) { this.addRClue(pf.eventClue, `${ch.passive.name}：事件【${EVENTS.find(v => v.id === eventId)?.title || eventId}】的线索与雨痕相互印证。`); extraNotes.push(`事件推理：核素 R 线索+${pf.eventClue}`); }
    if (eventId && pf.eventMorale) { p.morale = clamp(p.morale + pf.eventMorale, 0, 100); extraNotes.push(`事件余韵：精神+${pf.eventMorale}`); }
    return { ok: true, loot, collectible: collected, conflict, clueGain, eventId, chocolate, jackpot, extraNotes, yieldMul, msg: [...gain, ...extraNotes].join('，') || '没有找到可用的物资。' };
  }
  pickEvent() {
    const s = this.s;
    const pool = EVENTS.filter(e => !s.eventSeenIds.includes(e.id));
    if (!pool.length) return null;
    return pool[Math.floor(this.rng() * pool.length)].id;
  }
  openEvent(id) {
    const ev = EVENTS.find(e => e.id === id); if (!ev) return null;
    this.s.pendingEventId = id; this.s.eventResult = null;
    return ev;
  }
  chooseEvent(index) {
    const s = this.s, ev = EVENTS.find(e => e.id === s.pendingEventId);
    if (!ev || !ev.options[index]) return null;
    const opt = ev.options[index], ch = this.ch, p = s.player, pf = this.pf(), af = this.activeData();
    const isFirst = !s.eventSeenIds.includes(ev.id);
    let mult = 1 + (pf.event || 0) + (af.event || 0) + (p.eventPerSearchStack || 0);
    const applied = []; let explicitCollectible = false;
    for (const [k, raw] of Object.entries(opt.effects || {})) {
      const v = raw;
      if (k === 'morale') { const add = v > 0 ? Math.round(v * mult) : v; p.morale = clamp(p.morale + add, 0, 100); applied.push(`精神${add >= 0 ? '+' : ''}${add}`); }
      else if (k === 'health') { const raw = v > 0 ? Math.round(v * mult) : v; const hb = clamp(p.health ?? 100, 0, 100); p.health = clamp(hb + raw, 0, 100); const actual = Math.round(p.health - hb); applied.push(`健康${actual >= 0 ? '+' : ''}${actual}`); if (p.health <= 0.01 && hb > 0.01) { this.addLog('事件让你受了重伤：健康值归零。你需要一份药剂；健康越低，暴雨抵抗与移动越弱。', 'bad'); this.emit('healthZero', { who: 'player', cause: 'event' }); } }
      else if (k === 'stamina') { p.stamina = clamp(p.stamina + v, 0, 100); applied.push(`体力${v >= 0 ? '+' : ''}${v}`); }
      else if (['food', 'water', 'medicine', 'umbrella', 'knot'].includes(k)) { const add = v > 0 ? Math.max(1, Math.round(v * mult * 0.65)) : v; const actual = add > 0 ? this.addItem(k, add) : (s.inventory[k] = Math.max(0, (s.inventory[k] || 0) + add)); applied.push(`${({ food: '食物', water: '饮水', medicine: '药剂', umbrella: '平衡伞', knot: '霍夫曼结' })[k]}${actual >= 0 ? '+' : ''}${actual}${add > 0 && actual === 0 ? '（已达上限）' : ''}`); }
      else if (k === 'collectible') { const rec = this.rollCollectible(typeof v === 'string' && COLLECTIBLE_QUALITIES[v] ? v : null); applied.push(`收藏品：${this.collectibleLabel(rec)}（+${COLLECTIBLE_QUALITIES[rec.quality].points}分）`); explicitCollectible = true; }
      else if (k === 'rClueProgress') { this.addRClue(v, `事件【${ev.title}】留下的记录指向${describeZone(s.rZone.x, s.rZone.y)}。`); applied.push(`核素 R 线索+${v}`); }
      else if (k === 'clue') { this.addRClue(1, `事件【${ev.title}】留下的记录指向${describeZone(s.rZone.x, s.rZone.y)}。`); applied.push('见闻+1'); }
      else if (k === 'trustNearest' || k === 'trust') { const n = this.nearestAliveNpc(); if (n) { n.trust = clamp(n.trust + v, 0, 100); applied.push(`${CHAR_BY_ID[n.id]?.name || n.id}信任${v >= 0 ? '+' : ''}${v}`); } }
    }
    if (opt.effects.speedBuff) { const hrs = opt.effects.durationHours || 4; p.eventSpeedBonus = (opt.effects.speedBuff || 0) / 100; p.eventSpeedUntil = s.now + hrs * 60; applied.push(`移动速度+${opt.effects.speedBuff}%（${hrs} 小时）`); }
    if (isFirst && pf.eventFirstMorale) { p.morale = clamp(p.morale + pf.eventFirstMorale, 0, 100); applied.push(`首次读到新事件：精神+${pf.eventFirstMorale}`); }
    // 事件也是收藏品来源：未显式给出收藏品时，45% 概率从本次事件获得 1 件随机品质收藏品。
    if (!explicitCollectible && this.rng() < 0.45) { const rec = this.rollCollectible(); applied.push(`收藏品：${this.collectibleLabel(rec)}（+${COLLECTIBLE_QUALITIES[rec.quality].points}分）`); }
    s.eventSeenIds.push(ev.id); s.stats.events++;
    s.eventResult = { eventId: ev.id, optionIndex: index, text: opt.result, applied };
    this.addLog(`【${ev.title}】${opt.label}：${applied.join('，') || '一段值得记住的见闻。'}`, 'choice');
    return s.eventResult;
  }
  closeEvent() { this.s.pendingEventId = null; this.s.eventResult = null; }
  talkToNpc(npcId) {
    const s = this.s, npc = s.npcs.find(n => n.id === npcId);
    if (!npc || npc.status !== 'alive') return { ok: false, msg: '雨幕里已经没有ta的身影了。' };
    if (Math.hypot(npc.x - s.player.x, npc.y - s.player.y) > 3.8) return { ok: false, msg: '先走近一点再说话。' };
    if (npc.chatCooldownUntil && s.now < npc.chatCooldownUntil) { const left = Math.max(1, Math.ceil((npc.chatCooldownUntil - s.now) / 60)); return { ok: false, msg: `${CHAR_BY_ID[npc.id].name}需要安静一会儿，大约 ${left} 小时后可以再聊。`, cooldownUntil: npc.chatCooldownUntil }; }
    const ch = CHAR_BY_ID[npc.id], pf = this.pf(), af = this.activeData(); const pool = [...ch.npc.greet, ...(ch.npc.chat || [])]; const idx = (npc.chatIndex || 0) % pool.length; const line = pool[idx];
    npc.chatIndex = idx + 1; npc.chatCooldownUntil = s.now + 180;
    let gain = Math.round(7 * (1 + (pf.trust || 0))) + (af.talkTrust || 0), giftFood = 0;
    if ((s.player.talkChargeLeft || 0) > 0 && af.talkTrustFlat) { gain += af.talkTrustFlat; s.player.talkChargeLeft--; giftFood = af.talkFood || 0; if (giftFood) s.inventory.food += giftFood; }
    npc.trust = clamp(npc.trust + gain, 0, 100);
    const moraleGain = 2 + (pf.chatMorale || 0) + (af.talkMorale || 0); s.player.morale = clamp(s.player.morale + moraleGain, 0, 100);
    this.addLog(`你与${ch.name}交谈了片刻。${ch.name}的信任+${gain}，精神+${moraleGain}${giftFood ? `，茶会回赠食物+${giftFood}` : ''}。`, 'good');
    return { ok: true, line, gain, moraleGain, npcId, name: ch.name, trust: npc.trust, quote: ch.quote, chatIndex: npc.chatIndex, chatTotal: pool.length, cooldownUntil: npc.chatCooldownUntil };
  }
  giftToNpc(npcId, item = 'food') {
    const s = this.s, npc = s.npcs.find(n => n.id === npcId);
    if (!npc || npc.status !== 'alive') return { ok: false, msg: 'ta已经不在了。' };
    if (!['food', 'water'].includes(item) || s.inventory[item] <= 0) return { ok: false, msg: '没有可以分享的东西了。' };
    s.inventory[item]--;
    npc.trust = clamp(npc.trust + 13, 0, 100);
    const pf = this.pf(), gm = 3 + (pf.giftMorale || 0), gt = 13 + (pf.giftTrust || 0); npc.trust = clamp(npc.trust + (pf.giftTrust || 0), 0, 100); s.player.morale = clamp(s.player.morale + gm, 0, 100);
    this.addLog(`你把一份${item === 'food' ? '食物' : '饮水'}递给${CHAR_BY_ID[npc.id].name}。ta的信任+${gt}，你的精神+${gm}。`, 'good');
    return { ok: true, trust: npc.trust, msg: `已分享${item === 'food' ? '食物' : '饮水'}。` };
  }
  warnNpc(npcId) {
    const s = this.s, npc = s.npcs.find(n => n.id === npcId);
    if (!npc || npc.status !== 'alive') return { ok: false, msg: 'ta已经不在了。' };
    const st = s.storm;
    if (!st || (st.phase !== 'warning' && st.phase !== 'active')) return { ok: false, msg: '当前没有正在预警或降临的暴雨，无需提醒。' };
    if (npc.warnedStormId === st.id) return { ok: false, msg: '这一场雨已经提醒过ta了，等下一场雨再来吧。' };
    npc.warnedStormId = st.id;
    npc.warned = true;
    const warnTrust = 4 + (this.pf().warnTrustBonus || 0);
    npc.trust = clamp(npc.trust + warnTrust, 0, 100);
    // 若当前正处暴雨预警且 ta 在雨圈里，立刻改变其行动。
    if (st.phase === 'warning' && this.inStorm(npc.x, npc.y, st) && !npc.fleeing) {
      npc.fleeing = true; npc.fleeTarget = this.escapePoint(npc.x, npc.y, st.center, st.radius + 1.25); npc.panic = false;
    }
    this.addLog(`你提醒${CHAR_BY_ID[npc.id].name}留意暴雨。${st && st.phase === 'warning' ? 'ta立刻朝雨圈外跑去。' : st && st.phase === 'active' ? 'ta记下了你的话：下次预警会更警觉。' : 'ta把这件事记在了心里。'}`, 'good');
    return { ok: true, msg: '已提醒避雨。' };
  }
  setDestination(x, y, meta = null) {
    const s = this.s, p = s.player;
    if (s.ending) return false;
    if (s.now < (p.rootedUntil || 0)) return false;
    // 精神崩溃（行动错乱）：每 6 小时精神为 0 后触发，方向感错乱——目的地会被随机偏到 1.8~4.6 格之外。
    if (p.confused) {
      const a = this.rng() * Math.PI * 2, r = 1.8 + this.rng() * 2.8;
      const nx = clamp(x + Math.cos(a) * r, 1, WORLD.cols - 1), ny = clamp(y + Math.sin(a) * r, 1, WORLD.rows - 1);
      const misfire = nearestWalkable(nx, ny, p); x = misfire.x; y = misfire.y; meta = null;
      this.addLog('行动错乱：你辨错了方向，脚步不自觉地拐向了别处……', 'warn'); this.emit('confusedMove', { x, y });
    }
    const dest = nearestWalkable(x, y, p);
    let path = findPath(s.player, dest);
    if (!path || !path.length) path = [dest];
    // 若目标不可达，至少移动到最近可达点。
    s.player.path = path; s.player.moving = true; s.player.pendingMeta = meta;
    return true;
  }
  stopMoving() { this.s.player.path = []; this.s.player.moving = false; this.s.player.pendingMeta = null; }
  moveSpeed() {
    const s = this.s, p = s.player, pf = this.pf(), af = this.activeData();
    if (s.now < (p.rootedUntil || 0)) return 0;
    let v = 1.65; const night = this.isNight(), st = s.storm;
    v *= 1 + (pf.speed || 0) + (af.speed || 0) + (night ? (pf.nightSpeed || 0) : 0);
    if (pf.aloneSpeed && !s.npcs.some(n => n.status === 'alive' && Math.hypot(n.x - p.x, n.y - p.y) < 5.5)) v *= 1 + pf.aloneSpeed;
    if (pf.stormSpeed && st && st.phase === 'active' && this.inStorm(p.x, p.y, st)) v *= 1 + pf.stormSpeed;
    if (pf.warnSpeed && st && st.phase === 'warning') v *= 1 + pf.warnSpeed;
    if (pf.calmSpeed && !st) v *= 1 + pf.calmSpeed;
    if (p.eventSpeedUntil > s.now) v *= 1 + (p.eventSpeedBonus || 0);
    if (pf.emptyMedSpeed && (s.inventory.medicine || 0) <= 0) v *= 1 + pf.emptyMedSpeed;
    // 官方1.0 生存状态：体力越低移速越慢（大幅），体力耗尽 6 小时后力竭倒下，几乎挪不动；精神耗尽 6 小时后行动错乱。
    // 正式1.0 体验修订：原体力减速的一部分转移到「健康值」；健康越低，移速越慢。
    if (p.collapsed) v *= 0.12;
    else if (!af.ignoreExhaustion) {
      if (p.stamina <= 0.01) v *= 0.55; else if (p.stamina < 20) v *= 0.78; else if (p.stamina < 45) v *= 0.93;
      if (p.morale < 15) v *= 0.92;
    }
    v *= this.healthMoveFactor(p.health);
    return Math.max(0, v);
  }
  wetnessRate() {
    const s = this.s, pf = this.pf(), af = this.activeData();
    let r = this.diff.rainRate * Math.max(0, 1 - (pf.wet || 0) - (af.wet || 0));
    if (s.player.firstWetShieldUntil > s.now) r *= 1 - (pf.firstWet90?.wet || .5);
    r *= this.stormRateDangerMul();
    r *= this.healthWetMul(this.s.player.health); // 健康越低，抵抗暴雨的能力越弱：回溯累积更快
    return Math.max(0, r);
  }
  wetnessDecayRate() {
    const pf = this.pf(), af = this.activeData(), s = this.s; let bonus = (pf.subside || 0) + (af.wetDecay || 0);
    if (!s.storm && pf.calmDecay) bonus += pf.calmDecay;
    if (pf.foodDecay) bonus += Math.min(pf.foodDecay.max, s.inventory.food || 0) * pf.foodDecay.per;
    if (this.isNight() && pf.nightSubside) bonus += pf.nightSubside;
    return 13 * (1 + bonus);
  }
  updateMovement(dt) {
    const s = this.s, p = s.player;
    if (s.now < (p.rootedUntil || 0)) { if (p.moving) { p.moving = false; p.path = []; p.pendingMeta = null; } return; }
    if (!p.moving || !p.path || !p.path.length) { p.moving = false; return; }
    let remaining = this.moveSpeed() * dt;
    while (remaining > 0 && p.path.length) {
      const t = p.path[0], dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
      if (d < 0.03) { p.x = t.x; p.y = t.y; p.path.shift(); continue; }
      const step = Math.min(d, remaining);
      p.x += dx / d * step; p.y += dy / d * step;
      if (Math.abs(dx) > 0.01) p.facing = dx >= 0 ? 1 : -1;
      remaining -= step;
      if (step >= d - 0.0001) { p.x = t.x; p.y = t.y; p.path.shift(); }
    }
    if (!p.path.length) {
      p.moving = false;
      const meta = p.pendingMeta; p.pendingMeta = null;
      if (meta) this.emit('arrived', meta);
    }
  }
  _moveNpcPath(npc, dt, speed) {
    if (!npc.path || !npc.path.length) return true;
    let remain = speed * dt, guard = 0;
    while (remain > 1e-6 && npc.path.length && guard++ < 10) {
      const t = npc.path[0], dx = t.x - npc.x, dy = t.y - npc.y, d = Math.hypot(dx, dy);
      if (d < 0.06) { npc.x = t.x; npc.y = t.y; npc.path.shift(); continue; }
      const step = Math.min(remain, d), nx = npc.x + dx / d * step, ny = npc.y + dy / d * step;
      if (!isWalkable(nx, ny)) {
        // 绝不切进建筑拐角：能沿单轴挪一步就滑开，否则停下并在下一帧重新规划。
        if (isWalkable(nx, npc.y)) npc.x = nx; else if (isWalkable(npc.x, ny)) npc.y = ny; else { npc.path = []; npc.pathKind = null; return true; }
        remain -= step; continue;
      }
      npc.x = nx; npc.y = ny; npc.moveDirX = dx; remain -= step;
      if (step >= d - 1e-4) { npc.x = t.x; npc.y = t.y; npc.path.shift(); }
    }
    return !npc.path.length;
  }
  updateNpcs(dt) {
    const s = this.s;
    for (const npc of s.npcs) {
      if (npc.status !== 'alive') continue;
      const ch = CHAR_BY_ID[npc.id], st = s.storm;
      if (st && !st.mega && !npc.frozenInPanic && (st.phase === 'active' || npc.quickToFlee) && !npc.fleeing && this.inStorm(npc.x, npc.y, { center: st.center, radius: st.radius + 0.55 })) {
        npc.fleeing = true; npc.fleeTarget = this.escapeTarget(npc.x, npc.y, st); npc.panic = false;
        npc.scavengeTarget = null; npc.wanderTarget = null; npc.path = []; npc.pathKind = 'flee';
      }
      if (npc.fleeing && npc.fleeTarget) {
        if (npc.pathKind !== 'flee' || !npc.path || !npc.path.length) { const p = findPath({ x: npc.x, y: npc.y }, npc.fleeTarget); npc.path = p || [npc.fleeTarget]; npc.pathKind = 'flee'; npc.pathTarget = npc.fleeTarget; }
        if (this._moveNpcPath(npc, dt, (this.diff.npcFleeSpeed || 1.45) * this.npcMoveFactor(npc))) { npc.fleeing = false; npc.fleeTarget = null; npc.path = []; npc.pathKind = null; npc.pathTarget = null; npc.nextScavengeAt = Math.min(npc.nextScavengeAt ?? 1e12, s.now + 25); }
        continue;
      }
      if (npc.chattingUntil && s.now < npc.chattingUntil) { npc.path = []; npc.pathKind = null; continue; }
      if (npc.chattingUntil && s.now >= npc.chattingUntil) { npc.chattingUntil = 0; npc.chattingWith = null; }
      if (!st && (!npc.path || !npc.path.length) && s.now >= (npc.nextChatAt || 0)) {
        const mate = s.npcs.find(o => o.status === 'alive' && o.id !== npc.id && Math.hypot(o.x - npc.x, o.y - npc.y) < 4.0 && (!o.chattingUntil || o.chattingUntil <= s.now) && (!o.path || !o.path.length));
        if (mate) {
          npc.chattingUntil = s.now + (52 + this.rng() * 48); mate.chattingUntil = npc.chattingUntil; npc.chattingWith = mate.id; mate.chattingWith = npc.id;
          npc.nextChatAt = s.now + (360 + this.rng() * 340); mate.nextChatAt = npc.nextChatAt;
          if (this.rng() < .45) this.addLog(`${ch.name}和${CHAR_BY_ID[mate.id].name}在街边聊起雨势与藏身的位置。`, 'info');
          npc.path = []; mate.path = []; npc.pathKind = null; mate.pathKind = null; continue;
        } else npc.nextChatAt = s.now + 50;
      }
      if (st && !st.mega && this.inStorm(npc.x, npc.y, { center: st.center, radius: st.radius + 1.6 })) continue;
      if ((!npc.path || !npc.path.length) && !npc.scavengeTarget && !npc.wanderTarget && s.now >= (npc.nextScavengeAt || 0)) {
        const site = s.sites[Math.floor(this.rng() * s.sites.length)];
        if (site) {
          const siteDef = SITE_BY_ID[site.id] || site, c = siteCenter(siteDef); let w = nearestWalkable(c.x, c.y, { x: npc.x, y: npc.y });
          // 站到建筑外沿以外 1.2 格处再翻找，避免角色贴墙/压到建筑立面
          const ox = w.x - c.x, oy = w.y - c.y, on = Math.hypot(ox, oy) || 1; const wFar = nearestWalkable(w.x + ox / on * 1.2, w.y + oy / on * 1.2, { x: npc.x, y: npc.y }); if (Math.hypot(wFar.x - c.x, wFar.y - c.y) > Math.hypot(w.x - c.x, w.y - c.y) + .5) w = wFar;
          if (Math.hypot(w.x - npc.x, w.y - npc.y) > .65) { npc.scavengeTarget = { x: w.x, y: w.y, siteId: site.id, name: site.short }; npc.lastScavengeName = site.short; npc.path = []; npc.pathKind = null; }
          else npc.nextScavengeAt = s.now + 35;
        }
      }
      if ((!npc.path || !npc.path.length) && !npc.scavengeTarget && !npc.wanderTarget && s.now >= (npc.nextWanderAt || 0)) {
        let tgt = null;
        for (let k = 0; k < 20; k++) { const ang = this.rng() * 30 * Math.PI / 15, r = 2.2 + this.rng() * 6.8; const tx = clamp(npc.x + Math.cos(ang) * r, 3.2, WORLD.cols - 1.1), ty = clamp(npc.y + Math.sin(ang) * r, 1.2, WORLD.rows - 1.1); if (isWalkable(tx, ty)) { tgt = { x: tx, y: ty }; break; } }
        if (tgt) { npc.wanderTarget = tgt; npc.path = []; npc.pathKind = null; }
        npc.nextWanderAt = s.now + (70 + this.rng() * 110);
      }
      const target = npc.scavengeTarget || npc.wanderTarget; if (!target) continue;
      const kind = npc.scavengeTarget ? 'scavenge' : 'wander';
      if (!npc.path || !npc.path.length || npc.pathKind !== kind) { const p = findPath({ x: npc.x, y: npc.y }, target); npc.path = p || [target]; npc.pathKind = kind; npc.pathTarget = target; }
      if (this._moveNpcPath(npc, dt, (kind === 'scavenge' ? 1.52 : 1.22) * this.npcMoveFactor(npc))) {
        if (kind === 'scavenge') {
          npc.scavengeTarget = null; npc.scavengeCount = (npc.scavengeCount || 0) + 1; npc.supplyStock = Math.min(2, (npc.supplyStock || 0) + 1); npc.wetness = Math.max(0, npc.wetness - 14); const rrItem = this.rng(); const foundKey = rrItem < .44 ? 'food' : rrItem < .66 ? 'water' : rrItem < .86 ? 'medicine' : rrItem < .96 ? 'umbrella' : 'knot'; if (foundKey === 'umbrella') npc.inventory.umbrella = Math.min(ITEM_CAPS.umbrella, (npc.inventory.umbrella || 0) + 1); else if (foundKey === 'knot') npc.inventory.knot = Math.min(ITEM_CAPS.knot, (npc.inventory.knot || 0) + 1); else npc.inventory[foundKey] = (npc.inventory[foundKey] || 0) + 1;
          npc.nextScavengeAt = s.now + (140 + this.rng() * 190); npc.nextWanderAt = Math.min(npc.nextWanderAt ?? 1e12, s.now + (24 + this.rng() * 32));
          if (npc.scavengeCount <= 2 || npc.scavengeCount % 4 === 0) this.addLog(`${ch.name}在${npc.lastScavengeName || '街区'}搜寻到一批物资，小心地收进了怀里。`, 'good');
        } else { npc.wanderTarget = null; npc.nextScavengeAt = Math.min(npc.nextScavengeAt ?? 1e12, s.now + (22 + this.rng() * 38)); npc.nextWanderAt = s.now + (80 + this.rng() * 120); }
        npc.path = []; npc.pathKind = null; npc.pathTarget = null;
      }
    }
  }
  _dropFromNpc(npc) {
    const s = this.s, stock = npc.supplyStock || 0, permanent = !!(this.activeData().dropOnDissolve);
    const items = { food: 1 + stock, water: 1 + stock, medicine: stock >= 2 ? 1 : 0 };
    s.dropSeq = (s.dropSeq || 0) + 1;
    s.drops.push({ id: s.dropSeq, name: CHAR_BY_ID[npc.id].name, x: npc.x, y: npc.y, items, born: s.now, until: permanent ? 0 : s.now + 360, permanent });
    this.addLog(`摆渡人的钟声响起：${CHAR_BY_ID[npc.id].name}留下的物资掉在原地并发出微光（食物 ×${items.food}、饮水 ×${items.water}${items.medicine ? `、药剂 ×${items.medicine}` : ''}），${permanent ? '作为「摆渡人」的永久遗物，将一直留在原地，直到被拾取。' : '6 小时内可被拾取。'}`, 'good');
  }
  updateDrops(dt) {
    const s = this.s; if (!s.drops || !s.drops.length) return;
    const p = s.player, pf = this.pf(), keep = [];
    for (const d of s.drops) {
      if (!d.permanent && s.now > d.until) continue;
      let taken = false;
      if (Math.hypot(p.x - d.x, p.y - d.y) < .95) {
        const mul = 1 + (pf.dropGain || 0), got = [], labels = { food: '食物', water: '饮水', medicine: '药剂' };
        for (const [k, q] of Object.entries(d.items)) if (q > 0) { const add = Math.max(1, Math.round(q * mul)); s.inventory[k] += add; got.push(`${labels[k]}+${add}`); }
        this.addLog(`你捡起了${d.name}留下的物资：${got.join('，')}${pf.dropGain ? `（彼岸渡资：掉落物资+${Math.round(pf.dropGain * 100)}%）` : ''}。`, 'good'); taken = true;
      } else {
        const npc = s.npcs.find(n => n.status === 'alive' && Math.hypot(n.x - d.x, n.y - d.y) < .70);
        if (npc) { npc.supplyStock = Math.min(3, (npc.supplyStock || 0) + 1); this.addLog(`${CHAR_BY_ID[npc.id].name}捡走了${d.name}留下的物资。`, 'info'); taken = true; }
      }
      if (!taken) keep.push(d);
    }
    s.drops = keep;
  }
  updateExposure(simDt) {
    const s = this.s, p = s.player, st = s.storm;
    if (!st || st.phase !== 'active') {
      const decay = this.wetnessDecayRate() * simDt;
      if (p.wetness > 0) p.wetness = Math.max(0, p.wetness - decay);
      for (const n of s.npcs) if (n.status === 'alive' && n.wetness > 0) n.wetness = Math.max(0, n.wetness - decay * (n.fleeing ? 1.3 : 1));
      return;
    }
    const pf = this.pf(), inside = this.inStorm(p.x, p.y, st);
    st.playerInside = inside; p.inStorm = inside; if (inside) p.inActiveStormThisStorm = true;
    const af = this.activeData();
    if (inside) {
      const prot = this.playerProtection();
      if (prot === 'megaUmbrella') {
        if (p.wetness > 0) p.wetness = Math.max(0, p.wetness - 20 * simDt);
        if (!s.flags.megaSharedProtected) { s.flags.megaSharedProtected = true; this.addLog('赤雨裁定的共享庇护正在生效：身处红雨中的角色共同分摊同一份伞时，回溯值不再累积。', 'good'); }
      } else if (prot === 'umbrella') {
        p.umbrellaTouchedStormId = st.id; const gm = simDt * WORLD.minutePerSecond;
        if (!s.flags.umbrellaSavedThisStorm) { s.flags.umbrellaSavedThisStorm = true; s.stats.savedByUmbrella++; this.addLog(`平衡伞的术式核心亮起，雨滴沿伞面滑开——这把伞在暴雨强度下可为你抵挡约 ${Math.floor(p.umbrellaGuardTotal / 60)} 小时 ${Math.round(p.umbrellaGuardTotal % 60)} 分。`, 'good'); this.emit('umbrellaBlock', {}); }
        if (p.wetness > 0) p.wetness = Math.max(0, p.wetness - 20 * simDt);
        p.umbrellaGuardMin = Math.max(0, p.umbrellaGuardMin - gm);
        if (p.umbrellaGuardMin <= 0.001) { p.umbrellaOpen = false; p.umbrellaGuardMin = 0; this.emit('umbrellaBroke', {}); this.addLog('平衡伞的伞面被高强度暴雨浸透，术式核心熄灭——每把伞只能抵挡 4 小时暴雨，且会被暴雨强度削减。若还有备用伞，回溯值升高时会自动撑开下一把。', 'warn'); }
      } else if (prot === 'r') {
        if (!s.flags.playerRProtected) { s.flags.playerRProtected = true; s.stats.rProtected++; this.addLog(`雨滴在你头顶三寸处停住了。青白色的波纹向四周荡开——${describeZone(s.rZone.x, s.rZone.y)}，这里就是非对称核素 R 的保护区。`, 'good'); this.emit('rProtected', { by: 'player' }); }
        if (p.wetness > 0) p.wetness = Math.max(0, p.wetness - 20 * simDt);
      } else if (prot === 'immune' || prot === 'skill') {
        if (p.wetness > 0) p.wetness = Math.max(0, p.wetness - 20 * simDt);
      } else if (prot === 'paper') {
        const dmg = this.wetnessRate() * simDt, used = Math.min(p.paperShieldLeft, dmg); p.paperShieldLeft -= used; const remain = dmg - used; if (remain > 0) p.wetness += remain;
        if (p.paperShieldLeft <= 0.001) { p.paperShieldLeft = 0; if (!s.flags.paperBroke) { s.flags.paperBroke = true; this.addLog('纸伞护盾被雨滴浸透，碎成了一把湿纸屑。', 'warn'); } }
      } else if (prot === 'ward') {
        const dmg = this.wetnessRate() * simDt, used = Math.min(p.wardLeft || 0, dmg); p.wardLeft = Math.max(0, (p.wardLeft || 0) - used); const remain = dmg - used; if (remain > 0) p.wetness += remain;
        if ((p.wardLeft || 0) <= 0.001 && dmg > 0 && !s.flags.wardBroke) { s.flags.wardBroke = true; p.wardLeft = 0; this.addLog('发条护盾承受住最后一滴雨，咔哒一声松开。', 'warn'); }
      } else {
        const wBefore = p.wetness; p.wetness += this.wetnessRate() * simDt; if (pf.wetToStamina && p.wetness > wBefore) p.stamina = clamp(p.stamina + (p.wetness - wBefore) * pf.wetToStamina, 0, 100);
          this.damageHealth(p, (0.032 + 0.055 * Math.min(1, p.wetness / 100)) * (st.mega ? 1.4 : 1) * simDt, 'rain');
        if (af.wetCap != null) p.wetness = Math.min(p.wetness, af.wetCap);
        if (pf.thresholdWet && p.threatUsedStorm !== st.id && p.wetness >= pf.thresholdWet.at) {
          p.threatUsedStorm = st.id; p.wetness = Math.max(0, p.wetness - pf.thresholdWet.reduce);
          this.addLog(`逻辑闭环：回溯值达到 ${pf.thresholdWet.at} 的瞬间被截断，回落 ${pf.thresholdWet.reduce} 点。`, 'good');
        }
        if (pf.firstWet90 && !p.firstWetUsed && p.wetness >= 90) {
          p.firstWetUsed = true; p.wetness = 0; p.firstWetShieldUntil = s.now + pf.firstWet90.dur;
          this.addLog(`极夜守望：回溯值第一次触及 90 的瞬间被冰海吞没，随即清空；接下来 ${pf.firstWet90.dur / 60} 小时回溯累积-${Math.round(pf.firstWet90.wet * 100)}%。`, 'good');
        }
        if (p.wetness >= 55 && s.inventory.umbrella > 0 && !p.umbrellaOpen && !s.flags.autoUmbrellaChosen) { s.flags.autoUmbrellaChosen = true; this.useUmbrella(); }
        if (p.wetness >= 100) {
          if ((p.decoyCharges || 0) > 0) {
            p.decoyCharges--; p.wetness = 0; p.path = []; p.moving = false; p.pendingMeta = null;
            let targetSite = SITE_DATA[0], bestD = 1e9; for (const sd of SITE_DATA) { if (s.storm && s.storm.phase === 'active' && this.inStorm(siteCenter(sd).x, siteCenter(sd).y, s.storm)) continue; const c = siteCenter(sd), d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bestD) { bestD = d; targetSite = sd; } }
            const c = siteCenter(targetSite), nw = nearestWalkable(c.x, c.y, p); p.x = nw.x; p.y = nw.y;
            this.addLog(`林间替身替你承受了这场回溯：它在雨中碎成几片叶子，你被藤蔓送回【${targetSite.short}】。替身剩余 ${p.decoyCharges} 个。`, 'good'); this.emit('decoySaved', {});
          } else { p.wetness = 100; this.dissolvePlayer('rain'); return; }
        }
      }
      if (af.wetCap != null) p.wetness = Math.min(p.wetness, af.wetCap);
    } else if (p.wetness > 0) {
      p.wetness = Math.max(0, p.wetness - this.wetnessDecayRate() * simDt);
    }
    // 同伴
    const activeIds = new Set();
    for (const npc of s.npcs) {
      if (npc.status !== 'alive') continue;
      const ni = this.inStorm(npc.x, npc.y, st); npc.inStorm = ni; npc.rProtected = false;
      if (!ni) { if (npc.wetness > 0) npc.wetness = Math.max(0, npc.wetness - this.wetnessDecayRate() * simDt); continue; }
      const prot = this.npcProtection(npc);
      if (prot === 'megaUmbrella') {
        if (npc.wetness > 0) npc.wetness = Math.max(0, npc.wetness - 20 * simDt);
        if (!npc.megaSharedLogged) { npc.megaSharedLogged = true; this.addLog(`${CHAR_BY_ID[npc.id].name}进入赤雨共伞的庇荫，湿透的衣角暂时不再被雨回溯。`, 'info'); }
      } else if (prot === 'r') {
        npc.rProtected = true; if (npc.wetness > 0) npc.wetness = Math.max(0, npc.wetness - 20 * simDt);
        if (!activeIds.has('r:' + npc.id)) activeIds.add('r:' + npc.id);
        if (!s.flags.npcRRescued.includes(npc.id)) s.flags.npcRRescued.push(npc.id);
      } else if (prot === 'skill') {
        if (npc.wetness > 0) npc.wetness = Math.max(0, npc.wetness - 12 * simDt);
      } else if (prot === 'knot') {
        if (npc.wetness > 0) npc.wetness = Math.max(0, npc.wetness - 20 * simDt);
      } else if (prot === 'umbrella') {
        npc.umbrellaGuardMin = Math.max(0, (npc.umbrellaGuardMin || 0) - simDt * WORLD.minutePerSecond);
        if (npc.wetness > 0) npc.wetness = Math.max(0, npc.wetness - 20 * simDt);
        if (!npc.umbrellaProtectedOnce) { npc.umbrellaProtectedOnce = true; this.addLog(`${CHAR_BY_ID[npc.id].name}在同伴撑开的伞下躲避雨幕，回溯不再累积；庇护剩余约 ${Math.floor(npc.umbrellaGuardMin / 60)} 小时。`, 'good'); }
      } else {
        let auraMul = af.auraWetNpc && Math.hypot(npc.x - p.x, npc.y - p.y) <= (af.auraRadius || 3) ? 1 - af.auraWetNpc : 1;
        if (pf.warnedNpcWet && npc.warnedStormId === st.id) auraMul *= 1 - pf.warnedNpcWet;
        npc.wetness += this.diff.rainRate * (this.diff.npcRainMul || 1.20) * simDt * auraMul * this.stormRateDangerMul() * this.npcHealthWetMul(npc);
        this.damageHealth(npc, (0.028 + 0.05 * Math.min(1, npc.wetness / 100)) * (st.mega ? 1.4 : 1) * simDt, 'rain');
        if (npc.wetness > 70 && npc.wetness < 100 && (npc.supplyStock || 0) > 0) { npc.supplyStock--; npc.wetness = Math.max(0, npc.wetness - 24); this.addLog(`${CHAR_BY_ID[npc.id].name}用自己搜寻来的雨布与药剂撑过了最险的一阵，没有再让雨淋下去。`, 'good'); }
        if (npc.wetness >= 100) {
          npc.wetness = 100; npc.status = 'dissolved'; npc.dissolvedAt = s.now; npc.dissolvedStorm = st.id; npc.fleeing = false; npc.fleeTarget = null; npc.path = [];
          s.stats.dissolvedNpcs++;
          this.addLog(`${CHAR_BY_ID[npc.id].name}被暴雨持续淋到，身影在${this.areaLabel(npc)}的雨幕中溶解、回溯，最终消失。`, 'bad');
          if (af.dropOnDissolve) this._dropFromNpc(npc);
          if (af.dissolveSiphon) { const sp = af.dissolveSiphon; p.morale = clamp(p.morale + (sp.morale || 0), 0, 100); p.stamina = clamp(p.stamina + (sp.stamina || 0), 0, 100); p.wetness = Math.max(0, p.wetness + (sp.wet || 0)); this.addLog(`永恒的晚宴：你饮下${CHAR_BY_ID[npc.id].name}留在这场雨里的余温——精神+${sp.morale || 0}、体力+${sp.stamina || 0}，回溯值降低 ${Math.abs(sp.wet || 0)}。`, 'good'); }
          this.emit('npcDissolved', { npcId: npc.id, x: npc.x, y: npc.y });
        }
      }
    }
  }
  // 官方1.0：体力/精神持续为 0 的惩罚（由 update 每帧调用；测试也可直接调用）。
  updateSurvivalDebuffs(simDt) {
    const s = this.s, p = s.player, gm = simDt * WORLD.minutePerSecond;
    if (p.stamina <= 0.01) {
      p.staminaZeroMin = (p.staminaZeroMin || 0) + gm;
      if (!p.collapsed && p.staminaZeroMin >= 360) { p.collapsed = true; this.addLog(`${this.ch.name}力竭倒下：连续 6 小时没有体力，双腿几乎挪不动了（移速-88%），体力恢复到 12 以上才能重新站起。`, 'bad'); this.emit('collapse', {}); }
    } else if (p.stamina >= 12) {
      if (p.collapsed) { p.collapsed = false; this.addLog(`${this.ch.name}缓过一口气，重新站了起来（力竭状态解除）。`, 'good'); this.emit('recoveredCollapse', {}); }
      p.staminaZeroMin = 0;
    }
    if (p.morale <= 0.01) {
      p.moraleZeroMin = (p.moraleZeroMin || 0) + gm;
      if (!p.confused && p.moraleZeroMin >= 360) { p.confused = true; this.addLog(`${this.ch.name}精神崩溃，行动开始错乱：会走错方向、搜寻落空、甚至拿错物品。精神恢复到 15 以上才能清醒过来。`, 'bad'); this.emit('confusion', {}); }
    } else if (p.morale >= 15) {
      if (p.confused) { p.confused = false; this.addLog(`${this.ch.name}的眼神重新聚焦，行动错乱解除。`, 'good'); this.emit('recoveredConfusion', {}); }
      p.moraleZeroMin = 0;
    }
  }
  // ---- NPC 的体力/精神、技能、求救与互助 ----
  npcMoveFactor(npc) { let f = 1; const st = npc.stamina == null ? 80 : npc.stamina, mo = npc.morale == null ? 80 : npc.morale; if (st <= 0.01) f *= 0.30; else if (st < 20) f *= 0.58; else if (st < 45) f *= 0.84; if (mo <= 0.01) f *= 0.60; else if (mo < 15) f *= 0.80; if (npc.helpNeeded) f *= 0.65; f *= this.healthMoveFactor(npc.health); return f; }
  updateNpcSkill(npc, ch, simDt) {
    const s = this.s; if (s.ending || this.megaActive()) return; if (s.now < (npc.skillCooldownUntil || 0)) return; if (npc.helpNeeded) return;
    const inDanger = s.storm && s.storm.phase === 'active' && this.inStorm(npc.x, npc.y, s.storm);
    const nearPlayer = Math.hypot(npc.x - s.player.x, npc.y - s.player.y) < 5.5;
    const stressed = (npc.wetness || 0) > 18 || npc.stamina < 38 || npc.morale < 34 || !!npc.helpNeeded;
    if (!(inDanger || nearPlayer || stressed)) { npc.skillCooldownUntil = s.now + 35; return; }
    const a = SKILL_BOOK[npc.id]?.a || ch.skill?.a;
    if (!a) { npc.skillCooldownUntil = s.now + 180; return; }
    npc.skillCooldownUntil = s.now + Math.max(300, (a.cd || 9) * 60 * 0.9) + this.rng() * 60;
    npc.skillActiveUntil = s.now + Math.max(30, (a.dur || 60) * 0.5);
    npc.skillCasts = (npc.skillCasts || 0) + 1;
    const notes = [];
    // 所有 NPC 会依据自身主动技能的结构化效果采取行动；没有显式数值的技能也至少稳定自身状态。
    if (a.wetCleanse) { const b = npc.wetness; npc.wetness = Math.max(0, npc.wetness - a.wetCleanse); if (b - npc.wetness >= 1) notes.push(`回溯值-${Math.round(b - npc.wetness)}`); }
    if (a.ward || a.paperShield) { const gain = a.ward || a.paperShield; const b = npc.wetness; npc.wetness = Math.max(0, npc.wetness - Math.min(40, gain * 0.8)); notes.push(gain >= 40 ? '展开护盾' : `护盾+${gain}`); }
    if (a.immuneStorm || a.stormCharges || /完全免疫/.test(a.t || '')) { npc.skillImmuneUntil = Math.max(npc.skillImmuneUntil || 0, s.now + Math.min(360, Math.max(90, (a.dur || 180) * 0.6))); notes.push('免疫本次暴雨'); }
    if (a.instant?.stamina) { npc.stamina = clamp(npc.stamina + a.instant.stamina, 0, 100); notes.push(`体力+${a.instant.stamina}`); }
    if (a.instant?.morale) { npc.morale = clamp(npc.morale + a.instant.morale, 0, 100); notes.push(`精神+${a.instant.morale}`); }
    if (a.nextUmbrellaFull || a.umbrellaGain || a.umbrellaAllyGuardMin) { npc.supplyStock = Math.min(2, (npc.supplyStock || 0) + 1); notes.push('整备了应急物资'); }
    const bs = a.instant?.stamina ? 0 : 5, bm = a.instant?.morale ? 0 : 6;
    if (bs) { npc.stamina = clamp(npc.stamina + bs, 0, 100); if (npc.stamina > 0) notes.push(`体力+${bs}`); }
    if (bm) { npc.morale = clamp(npc.morale + bm, 0, 100); if (npc.morale > 0) notes.push(`精神+${bm}`); }
    this.addLog(`【同伴技能】${ch.name}发动了「${a.n}」${notes.length ? '：' + notes.join('，') : '，在雨里稳住了心神'}。`, 'info');
    this.emit('npcSkill', { npcId: npc.id, name: ch.name, skill: a.n, notes, accent: ch.accent || ch.color || '#9fe9e1', x: npc.x, y: npc.y });
    return true;
  }
  updateNpcItems(npc, ch, simDt) {
    const s = this.s, st = s.storm, inv = npc.inventory; if (!inv) return;
    const name = CHAR_BY_ID[npc.id].name;
    if ((npc.health ?? 100) < 55 && inv.medicine > 0) { inv.medicine--; const b = npc.health ?? 100; npc.health = clamp(b + 24, 0, 100); this.addLog(`${name}取出一份自备药剂服下，健康+${Math.round(npc.health - b)}。`, 'info'); }
    if (npc.stamina < 45 && inv.food > 0) { inv.food--; npc.stamina = clamp(npc.stamina + 16, 0, 100); npc.morale = clamp(npc.morale + 4, 0, 100); this.addLog(`${name}吃了一份自备干粮，体力+16、精神+4。`, 'info'); }
    if (npc.morale < 45 && inv.water > 0) { inv.water--; npc.stamina = clamp(npc.stamina + 8, 0, 100); npc.morale = clamp(npc.morale + 6, 0, 100); this.addLog(`${name}喝了一口自备饮水，体力+8、精神+6。`, 'info'); }
    const inActive = st && st.phase === 'active' && this.inStorm(npc.x, npc.y, st);
    if (inActive && npc.helpNeeded == null && (npc.health ?? 100) > 0) {
      // 自备平衡伞：暴雨中回溯值偏高时自动撑开；赤雨裁定期间每把固定只抵挡 1 小时
      if (this.npcProtection(npc) === 'none' && npc.wetness >= 28 && inv.umbrella > 0) {
        inv.umbrella--; const guard = st.mega ? MEGA_UMBRELLA_MINUTES : this.umbrellaEffectiveMinutes(); npc.umbrellaGuardMin = guard; npc.umbrellaGuardTotal = guard; npc.umbrellaProtectedOnce = true;
        this.addLog(`${name}撑开了自己携带的平衡伞（库存剩余 ${inv.umbrella} 把，可抵挡 ${Math.floor(guard / 60)} 小时 ${Math.round(guard % 60)} 分钟暴雨；伞下回溯不再累积）。`, 'good'); this.emit('npcItem', { npcId: npc.id, item: 'umbrella', guard, x: npc.x, y: npc.y, name });
      }
      // 自备霍夫曼结：无其他庇护且回溯值逼近 100 时孤注一掷
      if (this.npcProtection(npc) === 'none' && npc.wetness >= 92 && inv.knot > 0) {
        inv.knot--; s.stats.knotAttempts = (s.stats.knotAttempts || 0) + 1; const chance = Math.min(.99, (SKILL_BOOK[npc.id]?.p?.knotChance ?? WORLD.knotChance)); const ok = this.rng() < chance;
        if (ok) { npc.wetness = 0; npc.knotImmuneStormId = st.id; this.addLog(`${name}在雨幕中系紧自带的霍夫曼结。${(chance * 100).toFixed(2)}% 的奇迹发生了：结绳未断，暴雨不再回溯ta。`, 'good'); this.emit('npcKnot', { npcId: npc.id, ok: true, chance }); }
        else { npc.status = 'dissolved'; npc.dissolvedAt = s.now; npc.dissolvedStorm = st.id; npc.wetness = 100; npc.fleeing = false; npc.fleeTarget = null; npc.path = []; s.stats.dissolvedNpcs++; this.addLog(`${name}在暴雨中系紧自带的霍夫曼结，但这一次奇迹没有降临；结绳断开，ta溶解在雨幕中。`, 'bad'); const af = this.activeData(); if (af.dropOnDissolve) this._dropFromNpc(npc); this.emit('npcKnot', { npcId: npc.id, ok: false, chance }); this.emit('npcDissolved', { npcId: npc.id, x: npc.x, y: npc.y }); }
      }
    }
  }
  updateNpcHumanity(simDt) {
    const s = this.s, st = s.storm, gm = simDt * WORLD.minutePerSecond;
    for (const npc of s.npcs) {
      if (npc.status !== 'alive') continue;
      const ch = CHAR_BY_ID[npc.id];
      let ds = 0.050, dm = 0.042;
      if (npc.fleeing) ds += 0.045;
      if (st && st.phase === 'active' && this.inStorm(npc.x, npc.y, st)) { ds += 0.15; dm += 0.10; if (this.npcProtection(npc) === 'none') { ds += 0.10; dm += 0.05; } }
      if (npc.chattingUntil && s.now < npc.chattingUntil) { ds -= 0.02; dm -= 0.02; }
      const megaDrain = this.megaActive() ? 1.5 : 1;
      npc.stamina = clamp(npc.stamina - Math.max(0, ds) * megaDrain * simDt, 0, 100);
      npc.morale = clamp(npc.morale - Math.max(0, dm) * megaDrain * simDt, 0, 100);
      // 低体力/低精神会拖垮健康；健康越低，抵抗暴雨能力越弱、移速越慢
      const npcHd = ((npc.stamina <= 0.01 ? 0.03 : npc.stamina < 15 ? 0.013 : 0) + (npc.morale <= 0.01 ? 0.02 : npc.morale < 15 ? 0.011 : 0)) * (this.megaActive() ? 1.4 : 1);
      if (npcHd > 0) this.damageHealth(npc, npcHd * simDt, 'weak');
      // NPC 会先使用自己随身携带的药剂、口粮、饮水；随后再判断是否需要向玩家求救。
      this.updateNpcItems(npc, ch, simDt);
      if (npc.status !== 'alive') continue;
      let need = null; if ((npc.health ?? 100) <= 0.01) need = 'health'; else if (npc.stamina <= 0.01) need = 'stamina'; else if (npc.morale <= 0.01) need = 'morale';
      const needLabel = { health: '健康', stamina: '体力', morale: '精神' }, needItem = { health: '药剂', stamina: '食物', morale: '饮水' };
      if (need) {
        if (npc.helpNeeded !== need) {
          npc.helpNeeded = need; npc.helpSince = s.now; npc.helpDismissed = false;
          this.addLog(`【求救信号】${ch.name}的${needLabel[need]}耗尽，手边没有${needItem[need]}……ta正等着有人拉一把。`, 'warn');
          this.emit('npcDistress', { npcId: npc.id, need, name: ch.name });
        }
      } else if (npc.helpNeeded) { npc.helpNeeded = null; npc.helpDismissed = false; }
      this.updateNpcSkill(npc, ch, simDt);
    }
  }
  applyCare(target, item) {
    if (item === 'food') target.stamina = clamp(target.stamina + 16, 0, 100);
    else if (item === 'medicine') target.health = clamp((target.health ?? 100) + 24, 0, 100);
    else if (item === 'water') target.morale = clamp(target.morale + 6, 0, 100);
  }
  giveNpcHelp(npcId, item = 'food') {
    const s = this.s, npc = s.npcs.find(n => n.id === npcId), ch = CHAR_BY_ID[npcId];
    if (!npc || npc.status !== 'alive') return { ok: false, msg: 'ta已经不在了。' };
    if (!npc.helpNeeded) return { ok: false, msg: `${ch.name}现在不需要救助。` };
    const need = npc.helpNeeded, needItems = need === 'health' ? ['medicine'] : need === 'stamina' ? ['food'] : ['water'];
    const needName = need === 'health' ? '健康' : need === 'stamina' ? '体力' : '精神';
    const needItemName = need === 'health' ? '药剂' : need === 'stamina' ? '食物' : '饮水';
    if (!needItems.includes(item)) return { ok: false, msg: `${needName}耗尽需要${needItemName}。` };
    if ((s.inventory[item] || 0) <= 0) return { ok: false, msg: `手边没有${item === 'food' ? '食物' : item === 'medicine' ? '药剂' : '饮水'}了。` };
    s.inventory[item]--;
    const before = need === 'health' ? (npc.health ?? 100) : need === 'stamina' ? npc.stamina : npc.morale;
    this.applyCare(npc, item);
    const gain = Math.round((need === 'health' ? (npc.health ?? 100) : need === 'stamina' ? npc.stamina : npc.morale) - before);
    npc.trust = clamp((npc.trust || 0) + 7, 0, 100);
    npc.helpNeeded = null; npc.helpSince = 0; npc.helpDismissed = false;
    const label = item === 'food' ? '食物' : item === 'medicine' ? '药剂' : '饮水';
    this.addLog(`你把一份${label}递给${ch.name}。${needName}+${gain}，${ch.name}的信任+7。`, 'good');
    this.emit('npcHelped', { npcId, need, item, name: ch.name, gain });
    return { ok: true, msg: `已给${ch.name}${label}：${needName}+${gain}，信任+7。`, gain, trust: npc.trust };
  }
  ignoreNpcHelp(npcId) { const n = this.s.npcs.find(q => q.id === npcId); if (n) { n.helpDismissed = true; this.emit('npcHelpIgnored', { npcId }); } return { ok: true }; }
  playerHelpNeeds() { const s = this.s, p = s.player, inv = s.inventory; const needs = []; if ((p.health ?? 100) <= 0.01 && (inv.medicine || 0) <= 0) needs.push('health'); if (p.stamina <= 0.01 && (inv.food || 0) <= 0) needs.push('stamina'); if (p.morale <= 0.01 && (inv.water || 0) <= 0) needs.push('morale'); return needs; }
  rescueChanceForNpc(npc) { return clamp(0.05 + (npc.trust || 0) / 100 * 0.85, 0.05, 0.95); }
  updateDistress(simDt = 0) {
    const s = this.s, p = s.player; if (s.ending) return { needs: [] };
    const needs = this.playerHelpNeeds(); p.helpNeeded = needs[0] || null;
    if (needs.length && s.now >= (p.helpCooldownUntil || 0)) {
      // 每 4 游戏小时只能向所有存活同伴广播一次求救；每位存活者各自按信任判定是否回应。
      p.helpCooldownUntil = s.now + 240; p.helpAttempts = (p.helpAttempts || 0) + 1;
      const need = needs[0], item = need === 'health' ? 'medicine' : need === 'morale' ? 'water' : 'food';
      const label = item === 'food' ? '食物' : item === 'medicine' ? '药剂' : '饮水';
      const alive = s.npcs.filter(n => n.status === 'alive').sort((a, b) => b.trust - a.trust);
      if (!alive.length) { this.addLog('你向所有存活同伴发出求救信号，但街区里已经没有能回应的人……（下一次广播需等待 4 小时）', 'bad'); this.emit('playerHelpFailed', { need, reason: 'empty' }); }
      else {
        const attempts = alive.map(n => ({ npc: n, chance: this.rescueChanceForNpc(n), hit: this.rng() < this.rescueChanceForNpc(n) }));
        const responders = attempts.filter(x => x.hit);
        this.emit('playerDistress', { need, helpers: alive.length, cooldownUntil: p.helpCooldownUntil });
        if (responders.length) {
          const winner = responders[0].npc, name = CHAR_BY_ID[winner.id].name;
          this.applyCare(p, item); winner.trust = clamp(winner.trust + 1, 0, 100);
          this.addLog(`你向所有 ${alive.length} 位存活同伴发出了求救广播。${name}闻声赶来，把一份${label}递到你手中——${responders.length} 人回应；信任${Math.round(winner.trust)}，下一次广播需等待 4 小时。`, 'good');
          this.emit('playerRescued', { npcId: winner.id, name, need, item, chance: attempts.find(x => x.npc === winner).chance, helpers: alive.length, responders: responders.length });
        } else {
          this.addLog(`你向所有 ${alive.length} 位存活同伴发出了求救广播，但无人回应……（下一次广播需等待 4 小时）`, 'warn');
          this.emit('playerHelpFailed', { need, helpers: alive.length, responders: 0 });
        }
      }
      p.helpNeeded = this.playerHelpNeeds()[0] || null;
    }
    return { needs };
  }
  updateHealthDrain(simDt) {
    const p = this.s.player; let hd = 0;
    if (p.stamina <= 0.01) hd += 0.035; else if (p.stamina < 15) hd += 0.016;
    if (p.morale <= 0.01) hd += 0.025; else if (p.morale < 15) hd += 0.013;
    if (hd > 0 && (p.health ?? 100) > 0) this.damageHealth(p, hd * (this.megaActive() ? 1.4 : 1) * simDt, 'weak');
  }
  resolveSupplyConflict(site, c) {
    const s = this.s, p = s.player; if ((p.health ?? 100) <= 0) return null;
    const rival = s.npcs.filter(n => n.status === 'alive' && Math.hypot(n.x - c.x, n.y - c.y) <= 2.8 && ((n.scavengeTarget && n.scavengeTarget.siteId === site.id) || n.morale < 42 || n.trust < 28)).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
    if (!rival) return null;
    const chance = clamp(0.12 + Math.max(0, 42 - rival.morale) * 0.006 + Math.max(0, 28 - rival.trust) * 0.006, 0.10, 0.55);
    if (this.rng() >= chance) return null;
    const name = CHAR_BY_ID[rival.id].name, dmg = Math.round(3 + Math.max(0, 45 - rival.morale) * 0.12 + this.rng() * 4);
    const actual = this.damageHealth(p, dmg, 'conflict'); rival.trust = clamp((rival.trust || 0) - 4, 0, 100);
    const note = `争抢物资：${name}为了这只补给箱推打了你，健康-${actual}，${name}信任-4`;
    this.addLog(note + '。', 'warn'); this.emit('supplyConflict', { npcId: rival.id, name, damage: actual, trust: rival.trust, siteId: site.id });
    return { npcId: rival.id, name, damage: actual, note };
  }
  performMoraleLash(actor, target) {
    const p = this.s.player, actorIsPlayer = actor === p, targetIsPlayer = target === p;
    const actorName = actorIsPlayer ? this.ch.name : CHAR_BY_ID[actor.id].name, targetName = targetIsPlayer ? this.ch.name : CHAR_BY_ID[target.id].name;
    const morale = actorIsPlayer ? p.morale : actor.morale, intensity = clamp((35 - morale) / 35, 0, 1), dmg = Math.round(4 + intensity * 7 + this.rng() * 3);
    const actual = this.damageHealth(target, dmg, 'lash');
    if (actorIsPlayer) target.trust = clamp((target.trust || 0) - 8, 0, 100); else actor.trust = clamp((actor.trust || 0) - 3, 0, 100);
    this.addLog(`【失控】${actorName}的精神跌破了镇定线……${actorIsPlayer ? '你' : 'ta'}把路过的${targetName}当成了威胁，动手攻击：${targetName}健康-${actual}。${actorIsPlayer ? `${targetName}信任-8` : `${actorName}信任-3`}。`, 'bad');
    this.emit('moraleLash', { actorId: actorIsPlayer ? 'player' : actor.id, actorName, targetId: targetIsPlayer ? 'player' : target.id, targetName, damage: actual, x: target.x, y: target.y, targetWasPlayer: targetIsPlayer });
    return actual;
  }
  updateViolence(simDt = 0) {
    const s = this.s, p = s.player; if (s.ending) return;
    if ((p.health ?? 100) > 0 && s.now >= (p.lashCooldownUntil || 0)) {
      p.lashCooldownUntil = s.now + 60 + this.rng() * 60;
      if (p.morale < 35) {
        const targets = s.npcs.filter(n => n.status === 'alive' && (n.health ?? 100) > 0 && Math.hypot(n.x - p.x, n.y - p.y) <= 3.2).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        if (targets.length && this.rng() < this.moraleLashChance(p.morale)) this.performMoraleLash(p, targets[0]);
      }
    }
    for (const n of s.npcs) {
      if (n.status !== 'alive' || (n.health ?? 100) <= 0 || s.now < (n.lashCooldownUntil || 0)) continue;
      n.lashCooldownUntil = s.now + 80 + this.rng() * 80;
      const ch = this.moraleLashChance(n.morale); if (ch <= 0 || this.rng() >= ch) continue;
      const cands = s.npcs.filter(o => o.status === 'alive' && o !== n && (o.health ?? 100) > 0 && Math.hypot(o.x - n.x, o.y - n.y) <= 2.8);
      if ((p.health ?? 100) > 0 && Math.hypot(p.x - n.x, p.y - n.y) <= 2.6) cands.push(p);
      if (!cands.length) continue; cands.sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y));
      this.performMoraleLash(n, cands[0]);
    }
  }
  contributeUmbrellas(actorId, count = 1) {
    const s = this.s, st = s.storm, m = s.megaEvent;
    if (!st || !st.mega || !m || !(st.phase === 'warning' || st.phase === 'active')) return { ok: false, msg: '赤雨裁定当前不在可贡献阶段。' };
    count = Math.max(0, Math.floor(Number(count) || 0)); if (count < 1) return { ok: false, msg: '请选择至少 1 把平衡伞。' };
    const isPlayer = actorId === 'player', target = isPlayer ? s.player : s.npcs.find(n => n.id === actorId && n.status === 'alive');
    if (!target) return { ok: false, msg: '未找到可贡献的同行者。' };
    const inv = isPlayer ? s.inventory : target.inventory; if (!inv || (inv.umbrella || 0) < count) return { ok: false, msg: '可贡献的平衡伞不足。' };
    inv.umbrella = (inv.umbrella || 0) - count; m.contributed += count; m.poolMin += count * MEGA_UMBRELLA_MINUTES; st.sharedPoolMin = m.poolMin;
    const name = isPlayer ? this.ch.name : CHAR_BY_ID[target.id].name;
    m.contributions.push({ name, actor: isPlayer ? 'player' : target.id, count, at: s.now });
    this.addLog(`【赤雨共伞】${name}献出 ${count} 把平衡伞，加入共享庇护池（每把固定抵挡 1 小时，不受任何削弱；共享余量 ${Math.floor(m.poolMin / 60)} 小时 ${Math.round(m.poolMin % 60)} 分）。`, 'good');
    this.emit('megaContribution', { actor: isPlayer ? 'player' : target.id, name, count, poolMin: m.poolMin, contributed: m.contributed });
    return { ok: true, count, poolMin: m.poolMin, contributed: m.contributed, msg: `已献出 ${count} 把平衡伞：共享庇护 +${count} 小时。` };
  }
  updateMegaContributions() {
    const s = this.s, st = s.storm, m = s.megaEvent, phase = st && st.phase; if (!st || !st.mega || !m || !(phase === 'warning' || phase === 'active')) return;
    for (const npc of s.npcs) {
      if (npc.status !== 'alive' || (npc.inventory?.umbrella || 0) <= 0) continue;
      if (s.now < (npc.megaContribAt || 0)) continue;
      npc.megaContribAt = s.now + 90 + this.rng() * 120;
      let chance = clamp(0.32 + (npc.trust || 0) / 220 + (npc.morale || 80) / 500, 0.2, 0.92);
      if (phase === 'active' && st.endAt) { const remainMin = Math.max(0, st.endAt - s.now); if (m.poolMin < remainMin) chance = Math.max(chance, 0.9); }
      if (this.rng() >= chance) continue;
      const avail = npc.inventory.umbrella, count = avail >= 2 && this.rng() < 0.35 ? 2 : 1;
      this.contributeUmbrellas(npc.id, Math.min(avail, count));
    }
  }
  updateMegaState(simDt) {
    const s = this.s, st = s.storm, p = s.player, m = s.megaEvent; if (!st || !st.mega || !m) return;
    if (st.phase === 'active' && m.poolMin > 0) {
      const anyoneInside = this.inStorm(p.x, p.y, st) || s.npcs.some(n => n.status === 'alive' && this.inStorm(n.x, n.y, st));
      if (anyoneInside) { const before = m.poolMin; m.poolMin = Math.max(0, m.poolMin - simDt * WORLD.minutePerSecond); st.sharedPoolMin = m.poolMin; if (before > 0 && m.poolMin <= 0) { this.addLog('【赤雨裁定】共享庇护池耗尽：未贡献的个人平衡伞仍归各自所有，可在红雨中自行开启（每把固定抵挡 1 小时，仅保护自己）。', 'warn'); this.emit('megaPoolEmpty', {}); } }
    }
    this.updateMegaContributions();
  }
  update(dtReal) {
    const s = this.s;
    if (!s || s.ending || s.paused || s.modalOpen) return;
    const dt = Math.min(0.08, Math.max(0, dtReal));
    if (s.revealedAllUntil > 0) s.revealedAllUntil = Math.max(0, s.revealedAllUntil - dt);
    const timeStopped = s.freezeReal > 0;
    if (timeStopped) s.freezeReal = Math.max(0, s.freezeReal - dt);
    const simDt = dt * s.speed;
    this.updateStormMovement(simDt);
    this.updateMovement(simDt);
    const afNow = this.activeData();
    if (afNow.visitRestock) { const pp0 = s.player; for (const sd of SITE_DATA) { if (pp0.restockedSites.includes(sd.id)) continue; const c = siteCenter(sd), stt = this.siteState(sd.id); if (Math.hypot(c.x - pp0.x, c.y - pp0.y) <= 3.2) { pp0.restockedSites.push(sd.id); stt.nextReadyAt = s.now; stt.revealed = true; s.revealedSitesUntil = Math.max(s.revealedSitesUntil || 0, s.now + 240); this.addLog(`骨笛和声：你途经【${sd.short}】，笛音唤醒了这里的库存。`, 'good'); } } }
    this.updateNpcs(simDt);
    this.updateNpcHumanity(simDt);
    this.updateDrops(simDt);
    if (timeStopped) return;
    s.now += simDt * WORLD.minutePerSecond;
    const p = s.player, pf = this.pf();
    // 每日被动（牙仙：每经过一个新游戏日自动获得药剂）
    const dnow = this.day();
    if (dnow > (p.lifeDays || 1)) { p.lifeDays = dnow; const ev = pf.everyDayItem; if (ev) { s.inventory[ev.item] += ev.amount; this.addLog(`夜访牙仙：新的一天，枕下多出 ${ev.amount} 份${({ food: '食物', water: '饮水', medicine: '药剂' })[ev.item]}。`, 'good'); } if (pf.dailyDawn) { if (pf.dailyDawn.morale) p.morale = clamp(p.morale + pf.dailyDawn.morale, 0, 100); if (pf.dailyDawn.stamina) p.stamina = clamp(p.stamina + pf.dailyDawn.stamina, 0, 100); this.addLog(`${this.ch.passive.name}：又一个黎明，精神+${pf.dailyDawn.morale || 0}、体力+${pf.dailyDawn.stamina || 0}。`, 'good'); } }
    if (!s.endless && s.now >= s.goalTime) {
      if (!s.storm || s.storm.phase === 'warning') { s.storm = null; s.ending = { type: 'survived', day: WORLD.days, cause: 'dawn' }; s.paused = true; this.addLog('第三十日的钟声响起。雨没有再来——你们活到了明天。', 'good'); this.emit('ending', s.ending); return; }
    }
    // 风暴状态机
    if (!s.storm) { let lead = this.warnLeadMin(); if (s.now < (s.warnBoostUntil || 0)) lead += (s.warnBoostExtra || 180); if (s.now >= s.nextStormAt - lead) this.beginWarning(); }
    if (s.storm) { if (s.storm.phase === 'warning' && s.now >= s.storm.startAt) this.beginStorm(); if (s.storm.phase === 'active' && s.now >= s.storm.endAt) this.finishStorm(); }
    if (!s.endless && s.now >= s.goalTime && !s.storm) { s.ending = { type: 'survived', day: WORLD.days, cause: 'dawn' }; s.paused = true; this.addLog('第三十日的钟声响起。最后一场雨也停了——你们活到了明天。', 'good'); this.emit('ending', s.ending); return; }
    this.updateMegaState(simDt);
    this.updateExposure(simDt);
    if (s.ending) return;
    // 主动增益到期自动清理
    if (p.activeSkill && s.now >= p.buffUntil) { p.activeSkill = null; p.activeBuff = null; p.buffUntil = 0; }
    if (p.rootedUntil && s.now >= p.rootedUntil) p.rootedUntil = 0;
    // 自然消耗：体力/精神消耗减免来自被动、主动与永久叠层
    const af = this.activeData(), megaDrain = this.megaActive() ? 1.5 : 1;
    const staminaRate = 0.25 * megaDrain * Math.max(0, 1 - (pf.stamina || 0) - (af.staminaCost || 0));
    let moraleRate = 0.22 * megaDrain * Math.max(0, 1 - (pf.morale || 0) - (p.permMoraleCut || 0) - (af.moraleCost || 0));
    if (this.isNight() && pf.nightMorale) moraleRate *= 1 - pf.nightMorale;
    p.stamina = clamp(p.stamina - staminaRate * simDt, 0, 100);
    p.morale = clamp(p.morale - moraleRate * simDt, 0, 100);
    this.updateHealthDrain(simDt);
    this.updateSurvivalDebuffs(simDt);
    this.updateDistress(simDt);
    this.updateViolence(simDt);
  }
  stormInfo() {
    const s = this.s;
    if (s.storm) return { current: true, phase: s.storm.phase, center: s.storm.center, radius: s.storm.radius, at: s.storm.startAt, endAt: s.storm.endAt, id: s.storm.id };
    if (!s.nextStormSpec) return null;
    return { current: false, phase: 'calm', center: s.nextStormSpec.center, radius: s.nextStormSpec.radius, at: s.nextStormAt, id: s.stormSeq + 1 };
  }
  revealNext() { return this.s.now < this.s.revealedNextUntil || (this.s.storm && this.s.storm.phase === 'warning'); }
  refreshSitesForTest() { for (const st of this.s.sites) st.nextReadyAt = 0; }
  /** 只在测试/调试 API 中使用：直接改写到指定时刻以检验机制。 */
  debugSetTime(t) { this.s.now = t; }
}
function worldMin(rng, lo, hi) { return (lo + rng() * (hi - lo)) * 60; }
function worldHoursText(min) { return `${(min / 60).toFixed(1)} 小时`; }
