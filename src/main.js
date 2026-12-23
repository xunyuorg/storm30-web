// 《雨幕三十日》表现层：界面流转、HUD、对话/事件卡片、声音与 Spine 舞台调度。
import { ROSTER, ALL_CHARS, CHAR_BY_ID, SITE_DATA, SITE_BY_ID, DIFFICULTIES, EVENTS, WORLD, GENERIC_LINES, TITLE, R_FAIL_RULE_TEXT } from './data.js';
import { GameEngine, dayOf, hourOf, formatClock, siteCenter, nearestWalkable, isWalkable } from './engine.js';
import { MapRenderer } from './map-renderer.js';
import { SpineStage } from './spine-stage.js';
import { COLLECTIBLE_QUALITIES, COLLECTIBLE_QUALITY_ORDER } from './collectibles.js';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const SAVE_KEY = 'storm30.save.v1';
const SOUND_KEY = 'storm30.sound.v1';
const MUSIC_KEY = 'storm30.music.v3';
const MUSIC_TRACKS = [
  { id: 'diqiu', title: '地球上最后的夜晚', artist: 'The 1999', duration: 189.0, file: 'assets/audio/music/diqiu.mp3' },
  { id: 'jinxing', title: '今夜星光灿烂', artist: 'The 1999', duration: 141.6, file: 'assets/audio/music/jinxing.mp3' },
  { id: 'gudu', title: '孤独之歌', artist: 'The 1999', duration: 111.1, file: 'assets/audio/music/gudu.mp3' },
  { id: 'qingganju', title: '青柑橘', artist: 'The 1999', duration: 84.8, file: 'assets/audio/music/qingganju.mp3' },
  { id: 'gongsheng', title: '共生', artist: 'The 1999', duration: 171.4, file: 'assets/audio/music/gongsheng.mp3' },
  { id: 'xiangbie', title: '相别', artist: 'The 1999', duration: 218.9, file: 'assets/audio/music/xiangbie.mp3' },
];
const ART = { street: 'assets/bg/street.webp', hall: 'assets/bg/hall.webp', oldstreet: 'assets/bg/oldstreet.webp', home: 'assets/bg/home.webp' };

const state = {
  engine: null, renderer: null, stage: null, manifest: [], screen: 'loading',
  selectedChar: 'coppelia', selectedDiff: 'normal', audioOn: true, audio: {}, audioReady: false,
  music: { on: true, track: 0, mode: 'all', volume: 70 }, musicEl: null, musicPanelOpen: false,
  modalOpen: false, modalOnClose: null, bubbles: [], fading: [], sheetTab: 'profile', sheetCollapsed: false,
  contextTarget: null, lastFrame: 0, lastHud: 0, lastSheetRefresh: 0, sheetDirty: true, lastSave: 0,
  nextBubbleAt: 0, tutorialChipUntil: 0, endingShown: false, fadeBusy: false, loadProgress: 0, loadShown: 0,
  dragStart: null, pointerDown: false, stageError: null, initialized: false, lastLogCount: -1, lastCtxKey: '',
  pointers: new Map(), pointerMode: 'idle', pinch: null, dragTravel: 0,
  lastDistressSig: '', lastSkillFx: null, lastStormVol: -1,
  lbModalOpen: false, megaModalOpen: false, megaSel: 1, lbTab: 'standard', lbEndlessView: 'score', lbBusy: false, lbStatus: '',
};
const ui = {};

function cacheUi() {
  [
    'app','fadeLayer','loadBarFill','loadPct','loadStatus','btnHomeSound','btnGameMusic','musicPanel','musicClose','musicNow','musicState','musicToggle','musicList','musicVolume','musicVolText','btnStart','btnContinue','continueSub','btnSelectBack','selPortrait','selIndex','selRole','selEn','selName','selQuote','selActiveName','selCooldown','selActiveDesc','selPassiveName','selPassiveDesc','selTags','rosterRail','rosterCount','skillFxCanvas','distressPanel','btnRecenter','btnLegend','difficultyRow','btnEmbark','btnMenu','dayLabel','timeLabel','speedGroup','resFood','resWater','resMedicine','resCollectibles','resUmbrella','resKnot','aliveNpc','megaEventBtn','playerNickname','btnLeaderboard','viewport','mapCanvas','spineCanvas','tagCanvas','stormBanner','wetnessHud','wetNum','wetFill','wetHint','buffChips','btnRecenter','btnLegend','btnZoomOut','btnZoomIn','camMode','tutorialChip','zoneHint','btnSkill','skillQuickName','skillQuickCd','btnUmbrella','umbrellaQuick','umbrellaCount','btnKnot','knotCount','btnContext','contextTitle','contextSub','tabs','btnSheetToggle','sheet','tabProfile','tabAction','tabLog','endingBg','endingKicker','endingEmblem','endingTitle','endingSub','endingStory','endingStats','endingEpitaph','btnEndingAgain','btnEndingHome','modalRoot','toastRoot','gameLoading','glChar','bestScore','totalScore','runsCount','knotWins'
  ].forEach(id => { ui[id] = document.getElementById(id) || document.getElementById(id.replace(/[A-Z]/g, m => '-' + m.toLowerCase())); });
}

function fitApp() {
  const app = ui.app;
  const vv = window.visualViewport;
  const vw = Math.round((vv && vv.width) || document.documentElement.clientWidth || window.innerWidth || 1280);
  const vh = Math.round((vv && vv.height) || document.documentElement.clientHeight || window.innerHeight || 720);
  // 横屏铺满整个屏幕：基准高度 720、最小宽度 1280；超宽屏向两侧扩展逻辑宽度，窄屏则扩展逻辑高度，不再留黑边。
  const scale = vh / 720;
  const logicalW = vw / scale, logicalH = 720;
  app.style.width = logicalW + 'px'; app.style.height = logicalH + 'px';
  app.style.transform = `translate(0px, 0px) scale(${scale})`;
  document.documentElement.style.setProperty('--app-vw', vw + 'px'); document.documentElement.style.setProperty('--app-vh', vh + 'px');
  if (state.screen === 'game') requestAnimationFrame(resizeStage);
}
function resizeStage() {
  if (!state.renderer) return;
  const w = Math.max(560, Math.round(ui.viewport.clientWidth || 920)), h = Math.max(360, Math.round(ui.viewport.clientHeight || 572));
  state.renderer.resize(w, h);
  if (state.stage) state.stage.resize(w, h);
}
function setScreen(name) {
  if (name !== 'game') stopStormLoop();
  state.screen = name;
  ui.app.dataset.screen = name;
  $$('.screen').forEach(el => el.classList.toggle('active', el.id === 'screen-' + name));
  document.body.dataset.screen = name;
  if (name === 'game') requestAnimationFrame(() => { resizeStage(); if (state.engine && state.renderer) state.renderer.snap(state.engine); });
}
function transitionTo(fn) {
  if (state.fadeBusy) { fn(); return; }
  state.fadeBusy = true; ui.fadeLayer.classList.add('on');
  setTimeout(() => { try { fn(); } finally { setTimeout(() => { ui.fadeLayer.classList.remove('on'); state.fadeBusy = false; }, 60); } }, 190);
}

// ------------------------------------------------------------------ audio
function loadMusicSettings() {
  try { const d = JSON.parse(localStorage.getItem(MUSIC_KEY) || 'null'); if (d && typeof d === 'object') { state.music.on = d.on !== false; state.music.track = Math.max(0, Math.min(MUSIC_TRACKS.length - 1, Number(d.track) || 0)); state.music.mode = d.mode === 'single' ? 'single' : 'all'; state.music.volume = Math.max(0, Math.min(100, Number.isFinite(Number(d.volume)) ? Number(d.volume) : 70)); } } catch (e) { /* private mode */ }
}
function saveMusicSettings() { try { localStorage.setItem(MUSIC_KEY, JSON.stringify(state.music)); } catch (e) { /* ignore */ } }
function setupAudio() {
  if (state.audioReady) return;
  loadMusicSettings();
  const storm = new Audio('assets/audio/storm_loop.mp3'); storm.loop = true; storm.volume = .16; storm.preload = 'auto';
  const music = new Audio(); music.preload = 'auto'; music.src = MUSIC_TRACKS[state.music.track].file; music.loop = state.music.mode === 'single'; music.volume = state.music.volume / 100 * .55;
  music.addEventListener('ended', () => { if (!state.music.on) return; if (state.music.mode === 'single') { music.currentTime = 0; music.play().catch(() => {}); } else { state.music.track = (state.music.track + 1) % MUSIC_TRACKS.length; playCurrentMusic(); updateMusicUI(); } });
  music.addEventListener('error', () => { /* 音频失败不阻塞玩法 */ });
  state.audio = { storm }; state.musicEl = music; state.audioOn = true; state.audioReady = true;
  bindMusicUi(); updateMusicUI();
  document.addEventListener('pointerdown', () => { startAudioIfAllowed(); }, { passive: true });
  startAudioIfAllowed();
}
function currentMusic() { return MUSIC_TRACKS[state.music.track] || MUSIC_TRACKS[0]; }
function applyMusicVolume() { if (state.musicEl) state.musicEl.volume = Math.max(0, Math.min(1, state.music.volume / 100)) * .55; }
function playCurrentMusic() {
  const a = state.musicEl; if (!a) return; const tr = currentMusic();
  if (!a.src.endsWith(tr.file)) { a.src = tr.file; a.currentTime = 0; }
  a.loop = state.music.mode === 'single'; applyMusicVolume();
  if (state.music.on && state.screen !== 'loading') { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); }
}
function pauseMusic() { if (state.musicEl) state.musicEl.pause(); }
function setMusicEnabled(on) { state.music.on = !!on; saveMusicSettings(); if (state.music.on) { startAudioIfAllowed(); playCurrentMusic(); } else pauseMusic(); updateMusicUI(); sfx('click'); }
function selectMusicTrack(index) { index = Number(index); if (!Number.isFinite(index) || index < 0 || index >= MUSIC_TRACKS.length) return; state.music.track = index; saveMusicSettings(); const a = state.musicEl; if (a) { a.src = MUSIC_TRACKS[index].file; a.currentTime = 0; a.loop = state.music.mode === 'single'; } if (state.music.on) { startAudioIfAllowed(); playCurrentMusic(); } else { pauseMusic(); } updateMusicUI(); sfx('select'); }
function setMusicMode(mode) { state.music.mode = mode === 'single' ? 'single' : 'all'; if (state.musicEl) state.musicEl.loop = state.music.mode === 'single'; saveMusicSettings(); updateMusicUI(); sfx('tab'); }
function setMusicVolume(v) { state.music.volume = Math.max(0, Math.min(100, Math.round(Number(v) || 0))); applyMusicVolume(); saveMusicSettings(); updateMusicUI(false); }
function updateMusicUI(rebuildList = true) {
  const m = state.music, tr = currentMusic();
  if (ui.musicToggle) { ui.musicToggle.textContent = `音乐：${m.on ? '开启' : '关闭'}`; ui.musicToggle.classList.toggle('off', !m.on); }
  if (ui.musicNow) ui.musicNow.textContent = tr.title;
  if (ui.musicState) ui.musicState.textContent = m.on ? (state.musicEl && !state.musicEl.paused ? '播放中' : '待播放') : '已关闭';
  if (ui.musicVolume) ui.musicVolume.value = String(m.volume);
  if (ui.musicVolText) ui.musicVolText.textContent = `${m.volume}%`;
  $$('#music-panel [data-music-mode]').forEach(b => b.classList.toggle('active', b.dataset.musicMode === m.mode));
  if (ui.musicList && rebuildList) { ui.musicList.innerHTML = MUSIC_TRACKS.map((t, i) => `<button type="button" class="mp-track${i === m.track ? ' active' : ''}" data-track="${i}"><em>${String(i + 1).padStart(2, '0')}</em><b>${t.title}</b><i>${Math.floor(t.duration / 60)}:${String(Math.floor(t.duration % 60)).padStart(2, '0')}</i><span class="eq">${i === m.track ? (m.on ? '♫' : '·') : ''}</span></button>`).join(''); }
  [ui.btnHomeSound, ui.btnGameMusic].forEach(b => { if (b) { b.classList.toggle('active', state.musicPanelOpen); b.title = m.on ? `音乐 · ${tr.title}` : '音乐已关闭'; } });
  if (ui.btnHomeSound) ui.btnHomeSound.textContent = '♫';
}
function openMusicPanel() { setupAudio(); state.musicPanelOpen = true; if (state.engine && !state.engine.s.ending) { state.musicPrevPaused = state.engine.s.paused; state.engine.s.paused = true; } if (ui.musicPanel) ui.musicPanel.classList.remove('hide'); updateMusicUI(); }
function closeMusicPanel() { state.musicPanelOpen = false; if (ui.musicPanel) ui.musicPanel.classList.add('hide'); if (state.engine && !state.engine.s.ending && !state.modalOpen) state.engine.s.paused = !!state.musicPrevPaused; updateMusicUI(false); }
function toggleMusicPanel() { if (state.musicPanelOpen) closeMusicPanel(); else openMusicPanel(); }
function bindMusicUi() {
  if (ui.musicPanel && !ui.musicPanel.dataset.bound) {
    ui.musicPanel.dataset.bound = '1';
    if (ui.musicClose) ui.musicClose.addEventListener('click', e => { e.stopPropagation(); closeMusicPanel(); sfx('click'); });
    ui.musicPanel.addEventListener('click', e => { if (e.target === ui.musicPanel) { closeMusicPanel(); return; } const tr = e.target.closest('[data-track]'); if (tr) { selectMusicTrack(Number(tr.dataset.track)); return; } const md = e.target.closest('[data-music-mode]'); if (md) setMusicMode(md.dataset.musicMode); });
    if (ui.musicToggle) ui.musicToggle.addEventListener('click', () => setMusicEnabled(!state.music.on));
    if (ui.musicVolume) { ui.musicVolume.addEventListener('input', () => setMusicVolume(ui.musicVolume.value)); ui.musicVolume.addEventListener('change', () => { saveMusicSettings(); sfx('click'); }); }
  }
}
function startAudioIfAllowed() {
  if (!state.audioReady) return;
  if (state.screen === 'loading') return;
  if (state.screen !== 'game') stopStormLoop();
  if (state.music.on) playCurrentMusic(); else pauseMusic();
  if (state.screen === 'game' && state.engine && state.engine.s && state.engine.s.storm && state.engine.s.storm.phase === 'active') startStormLoop(); else stopStormLoop();
}
function updateSoundBtn() { updateMusicUI(); }
function toggleSound() { setMusicEnabled(!state.music.on); }
function sfx(name) {
  try {
    // 所有界面按钮统一为轻柔的格子式“叮”，与音乐开关相互独立。
    const file = ['click', 'select', 'tab', 'open', 'talk', 'turn'].includes(name) ? 'click' : name;
    const a = new Audio('assets/audio/' + file + '.mp3'); a.volume = name === 'storm_start' ? .42 : name === 'warning' ? .32 : .25; a.play().catch(() => {});
  } catch (e) { /* 音频失败不阻塞玩法 */ }
}
function applyStormAudio(intensity) {
  const a = state.audio.storm; if (!a) return; const v = Math.min(.62, Math.max(.12, .11 + clamp01(intensity) * .74)); const rate = 1 + clamp01(intensity) * .18;
  if (Math.abs(a.volume - v) > .005) a.volume = v; if (Math.abs(a.playbackRate - rate) > .005) a.playbackRate = rate; state.lastStormVol = v;
}
function clamp01(v) { return Math.max(0, Math.min(1, Number(v) || 0)); }
function startStormLoop() { if (state.screen !== 'game' || !state.engine || !state.engine.s || !state.engine.s.storm || state.engine.s.storm.phase !== 'active') return; const a = state.audio.storm; if (a) { applyStormAudio(state.engine.stormIntensity()); if (a.paused) { a.currentTime = 0; a.play().catch(() => {}); } } }
function stopStormLoop() { const a = state.audio.storm; if (!a) return; if (!a.paused) a.pause(); try { a.currentTime = 0; } catch (e) { /* ignore */ } }

// ------------------------------------------------------------------ loading/home
async function boot() {
  cacheUi(); fitApp(); window.addEventListener('resize', fitApp);
  try { state.audioOn = localStorage.getItem(SOUND_KEY) !== '0'; } catch (e) { /* private mode */ }
  state.loadShown = 0; state.loadProgress = 0;
  const minLoad = new Promise(r => setTimeout(r, 900));
  try {
    if (typeof location !== 'undefined' && location.protocol === 'file:') {
      // 1.1.0：直接双击打开网页版时不再发起被浏览器拦截的 file:// fetch；使用应急棋子与经典单文件脚本照常进入主界面。
      state.stageError = 'file-mode'; state.loadProgress = 1; ui.loadStatus.textContent = '离线网页模式：正在准备应急棋子……';
    } else {
      const res = await fetch('assets/manifest.json'); if (!res.ok) throw new Error('manifest ' + res.status);
      state.manifest = await res.json();
      state.stage = { ready: false, actors: new Map(), resize() {}, render() {} };
      ui.loadStatus.textContent = '正在准备棋子角色与街区……';
      state.chessAtlas = await (await fetch('assets/chess/atlas.json')).json();
      state.chessImgs = {};
      await Promise.all(Object.entries(state.chessAtlas).map(([id, info]) => new Promise(resolve => { const im = new Image(); im.onload = () => { state.chessImgs[id] = im; resolve(); }; im.onerror = () => resolve(); im.src = 'assets/chess/' + (info.small || info.file); })));
      state.loadProgress = 1;
    }
  } catch (e) {
    console.warn('Spine stage unavailable, using graceful fallback:', e);
    state.stageError = String(e && e.message || e);
    state.loadProgress = 1;
    ui.loadStatus.textContent = '角色舞台未就绪，将使用应急棋子继续观测';
  }
  await minLoad;
  ui.loadStatus.textContent = '观测仪校准完成';
  ui.loadBarFill.style.width = '100%'; ui.loadPct.textContent = '100%';
  await new Promise(r => setTimeout(r, 260));
  setupAudio();
  initSelect();
  bindEvents();
  showHome();
  requestAnimationFrame(frame);
}
// 主界面统计大数单位显示：10000 → 1w，100000 → 10w，1e8 → 1亿；小数最多保留 1 位并去掉 .0。
function compactHomeNumber(value, unit = '') {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  const fmt = v => { const s = v >= 100 ? String(Math.floor(v)) : String(Math.round(v * 10) / 10); return s.replace(/\.0$/, ''); };
  if (n >= 100000000) return `${fmt(n / 100000000)}亿${unit}`;
  if (n >= 10000) return `${fmt(n / 10000)}w${unit}`;
  return `${n}${unit}`;
}
function updateHomeRecords() {
  let d = { best: 0, total: 0, runs: 0, knotWins: 0 }; try { d = { ...d, ...(JSON.parse(localStorage.getItem('storm30.scores.v1') || '{}')) }; } catch (e) { /* ignore */ }
  const set = (el, t, raw) => { if (el) { el.textContent = t; el.title = raw == null ? '' : String(raw); } };
  set(ui.bestScore, compactHomeNumber(d.best, ''), d.best || 0); set(ui.totalScore, compactHomeNumber(d.total, ''), d.total || 0); set(ui.runsCount, compactHomeNumber(d.runs, ' 局'), d.runs || 0); set(ui.knotWins, compactHomeNumber(d.knotWins, ' 次'), d.knotWins || 0);
}
function recordScore(score) {
  let d = { best: 0, total: 0, runs: 0, knotWins: 0 }; try { d = { ...d, ...(JSON.parse(localStorage.getItem('storm30.scores.v1') || '{}')) }; } catch (e) { /* ignore */ }
  d.best = Math.max(d.best || 0, score); d.total = (d.total || 0) + score; d.runs = (d.runs || 0) + 1;
  try { localStorage.setItem('storm30.scores.v1', JSON.stringify(d)); } catch (e) { /* ignore */ }
}
function recordKnotWin() {
  let d = { best: 0, total: 0, runs: 0, knotWins: 0 }; try { d = { ...d, ...(JSON.parse(localStorage.getItem('storm30.scores.v1') || '{}')) }; } catch (e) { /* ignore */ }
  d.knotWins = (Number(d.knotWins) || 0) + 1;
  try { localStorage.setItem('storm30.scores.v1', JSON.stringify(d)); } catch (e) { /* ignore */ }
  state.knotWins = d.knotWins; updateHomeRecords();
}
// ------------------------------------------------------------------ 排行榜 / 昵称 / 云端同步（CloudBase 云函数 + PostgreSQL）
const LB_KEY = 'storm30.leaderboard.v1', NICK_KEY = 'storm30.nickname.v1', LB_DEVICE_KEY = 'storm30.device.v1';
// 云排行榜 HTTPS 接口（CloudBase 云函数 + PostgreSQL；仅做榜单，不是网站入口）。
const LB_CLOUD_URL = 'https://storm30-leaderboard-d1bn0357d466-1572729981.ap-shanghai.app.tcloudbase.com/leaderboard';
let lbDeviceMemo = null;
function lbDeviceId() { if (lbDeviceMemo) return lbDeviceMemo; let v = ''; try { v = localStorage.getItem(LB_DEVICE_KEY) || ''; } catch (e) { /* ignore */ } if (!/^dev-[a-z0-9-]{6,48}$/i.test(v)) { v = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem(LB_DEVICE_KEY, v); } catch (e) { /* ignore */ } } lbDeviceMemo = v; return v; }
const lbState = { records: [], status: '尚未同步（本机记录可用）', reachable: 0, pushed: 0, lastSyncAt: 0 };
function lbEsc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function lbNick(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>|`]/g, '').trim().slice(0, 12); }
function storedNickname() { try { return lbNick(localStorage.getItem(NICK_KEY) || ''); } catch (e) { return ''; } }
function saveNicknameInput() { const v = lbNick(ui.playerNickname ? ui.playerNickname.value : ''); if (ui.playerNickname && ui.playerNickname.value !== v) ui.playerNickname.value = v; try { localStorage.setItem(NICK_KEY, v); } catch (e) { /* ignore */ } return v; }
function lbValidRecord(r) {
  if (!r || typeof r !== 'object') return null; const mode = r.mode === 'endless' ? 'endless' : r.mode === 'standard' ? 'standard' : null; if (!mode) return null;
  const score = Number(r.score), days = Math.max(0, Math.min(999999, Math.floor(Number(r.days) || 0))); if (!Number.isFinite(score) || score < 0 || score > 1e9) return null;
  const name = lbNick(r.name || r.nickname); if (!name) return null; const charId = String(r.charId || '').slice(0, 28); if (!CHAR_BY_ID[charId]) return null;
  const ts = Number(r.ts) || 0; const local = r.local === true; const device = (typeof r.device === 'string' && /^dev-[a-z0-9-]{6,48}$/i.test(r.device)) ? r.device : (local ? lbDeviceId() : ''); return { id: String(r.id || ('x' + ts + ':' + name + ':' + score)).slice(0, 90), mode, name, named: r.named !== false, local, device, charId, score: Math.round(score), days, ts, cloudSynced: r.cloudSynced === true };
}
function lbPickBest(arr, key) { return [...arr].sort((x, y) => key === 'days' ? (y.days - x.days || y.score - x.score || x.ts - y.ts || String(x.id).localeCompare(String(y.id))) : (y.score - x.score || y.days - x.days || x.ts - y.ts || String(x.id).localeCompare(String(y.id))))[0]; }
// 本机记录只保留每台设备各类榜的最高成绩；旧版公共中继缓存整体丢弃（清掉历史重复“观测员”）。
function lbCompactLocal() { const groups = new Map(); for (const r of lbState.records) { if (r.local !== true) continue; if (!r.device) r.device = lbDeviceId(); if (!groups.has(r.device)) groups.set(r.device, []); groups.get(r.device).push(r); } const keep = new Set(); for (const g of groups.values()) { const named = g.filter(r => r.named !== false); const std = lbPickBest(named.filter(r => r.mode === 'standard'), 'score'); const end = named.filter(r => r.mode === 'endless'); const a = lbPickBest(end, 'score'), b = lbPickBest(end, 'days'); for (const r of [std, a, b]) if (r) keep.add(r.id); } lbState.records = lbState.records.filter(r => r.local !== true || keep.has(r.id)); }
function lbLoad() { try { const d = JSON.parse(localStorage.getItem(LB_KEY) || '{}'); let recs = Array.isArray(d.records) ? d.records.map(lbValidRecord).filter(Boolean) : []; let migrated = false; for (const r of recs) if (r.local === true && !r.device) { r.device = lbDeviceId(); migrated = true; } const legacy = d.cloudVersion !== 2; if (legacy) { recs = recs.filter(r => r.local === true); recs.forEach(r => { r.cloudSynced = r.cloudSynced === true; }); migrated = true; } lbState.records = recs; const before = lbState.records.length; lbCompactLocal(); if (before !== lbState.records.length) migrated = true; if (migrated) lbSave(); } catch (e) { lbState.records = []; } }
function lbSave() { try { const local = lbState.records.filter(r => r.local === true); const remote = lbState.records.filter(r => r.local !== true).sort((a, b) => a.ts - b.ts).slice(-300); const records = [...local, ...remote].sort((a, b) => a.ts - b.ts); localStorage.setItem(LB_KEY, JSON.stringify({ version: 2, cloudVersion: 2, records })); } catch (e) { /* ignore */ } }
function lbMerge(list) { const map = new Map(lbState.records.map(r => [r.id, r])); for (const raw of list || []) { const r = lbValidRecord(raw); if (r && !map.has(r.id)) map.set(r.id, r); } lbState.records = [...map.values()].sort((a, b) => a.ts - b.ts); }
function lbSnapshotRecords() { const dev = lbDeviceId(); const mine = lbState.records.filter(r => r.named !== false && r.local === true && r.device === dev); const bestScore = arr => [...arr].sort((x, y) => y.score - x.score || y.days - x.days || x.ts - y.ts)[0]; const bestDays = arr => [...arr].sort((x, y) => y.days - x.days || y.score - x.score || x.ts - y.ts)[0]; const std = bestScore(mine.filter(r => r.mode === 'standard')); const end = mine.filter(r => r.mode === 'endless'); const a = bestScore(end), b = bestDays(end); return [...new Map([std, a, b].filter(Boolean).map(r => [r.id, r])).values()]; }
function lbBestPerDevice(records, mode, key) { const groups = new Map(); for (const r of records || []) { if (!r || r.mode !== mode) continue; const gid = r.device || (r.local ? 'local:' + lbDeviceId() : 'legacy:' + r.name); const cur = groups.get(gid); const better = !cur || (key === 'days' ? (r.days > cur.days || (r.days === cur.days && (r.score > cur.score || (r.score === cur.score && r.ts < cur.ts)))) : (r.score > cur.score || (r.score === cur.score && r.ts < cur.ts))); if (better) groups.set(gid, r); } return [...groups.values()]; }
function lbBoardRows(mode, key, n = 100) { return lbBestPerDevice(lbState.records, mode, key).sort((a, b) => key === 'days' ? (b.days - a.days || b.score - a.score || a.ts - b.ts) : (b.score - a.score || b.days - a.days || a.ts - b.ts)).slice(0, n); }
function lbSerialize(records) { const lines = records.map(r => ['R2', r.id, r.mode, r.name, r.charId, r.score, r.days, r.ts, r.device || ''].join('\t')); let text = lines.join('\n'); while (text.length > 3600 && lines.length > 1) { lines.pop(); text = lines.join('\n'); } return text; }
function lbParse(text) { const out = []; for (const line of String(text || '').split('\n')) { const p = line.split('\t'); if (p[0] === 'R2' && p.length >= 9) { const rec = lbValidRecord({ id: p[1], mode: p[2], name: p[3], charId: p[4], score: Number(p[5]), days: Number(p[6]), ts: Number(p[7]), device: p[8], named: true }); if (rec) out.push(rec); } else if (p[0] === 'R1' && p.length >= 8) { const rec = lbValidRecord({ id: p[1], mode: p[2], name: p[3], charId: p[4], score: Number(p[5]), days: Number(p[6]), ts: Number(p[7]), named: true }); if (rec) out.push(rec); } } return out; }
function lbFetch(url, opts = {}, timeout = 8500) { return new Promise((resolve, reject) => { let ctl = null; try { ctl = new AbortController(); } catch (e) {} const timer = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} reject(new Error('timeout')); }, timeout); fetch(url, { ...opts, cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(r => { clearTimeout(timer); resolve(r); }, e => { clearTimeout(timer); reject(e); }); }); }
async function syncLeaderboard(visible = false) {
  if (state.lbBusy) return; state.lbBusy = true; lbState.status = '正在同步排行榜……'; updateLbStatusUI(); if (state.lbModalOpen) renderLeaderboardModal();
  let ok = false;
  try {
    lbLoad(); lbCompactLocal();
    const pending = lbSnapshotRecords().filter(r => r.cloudSynced !== true);
    let res, data;
    if (pending.length) {
      res = await lbFetch(LB_CLOUD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: lbDeviceId(), records: pending }) }, 11000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      data = await res.json(); if (!data || data.ok !== true) throw new Error('bad response');
      const sent = new Set(pending.map(r => r.id));
      for (const r of lbState.records) if (r.local === true && sent.has(r.id)) r.cloudSynced = true;
      lbState.pushed = 1; lbMerge(data.records || []); lbSave();
    } else {
      res = await lbFetch(LB_CLOUD_URL, { method: 'GET' }, 11000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      data = await res.json(); if (!data || data.ok !== true) throw new Error('bad response');
      lbState.pushed = 0; lbMerge(data.records || []); lbSave();
    }
    const nowTxt = new Date().toLocaleTimeString('zh-CN', { hour12: false }); ok = true; lbState.reachable = 1; lbState.lastSyncAt = Date.now(); lbState.status = '云端已同步 · 最近同步 ' + nowTxt; state.lbBusy = false; updateLbStatusUI(); if (state.lbModalOpen) renderLeaderboardModal(); if (visible) showToast('排行榜已同步。', 'good', 2400);
  } catch (e) {
    state.lbBusy = false; lbState.reachable = 0; lbState.status = '暂时无法连接排行榜云端，成绩已保存在本机，联网后会自动重试'; updateLbStatusUI(); if (state.lbModalOpen) renderLeaderboardModal(); if (visible) showToast('同步失败：成绩已保存在本机，稍后会自动重试。', 'warn', 2800);
  }
}
function updateLbStatusUI() { if (ui.btnLeaderboard) ui.btnLeaderboard.title = lbState.status; const el = document.getElementById('lbStatus'); if (el) { el.textContent = lbState.status; el.className = 'lb-status ' + (state.lbBusy ? '' : (/已同步|已连接/.test(lbState.status) ? 'on' : /离线|不可用|受限|无法连接|失败/.test(lbState.status) ? 'err' : '')); } }
function recordLeaderboardRun(eng, ending) {
  const s = eng.s, sc = eng.scoreBreakdown(), raw = saveNicknameInput(); const mode = s.endless ? 'endless' : 'standard'; const days = s.endless ? sc.survivedDays : (ending && ending.type === 'survived' ? 30 : Math.max(0, ((ending && ending.day) || eng.day()) - 1));
  const rec = { id: 'r' + (s.seed >>> 0).toString(36) + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e7).toString(36), mode, name: raw || '未署名观测员', named: !!raw, charId: s.charId, score: sc.score, days, ts: Date.now(), local: true, device: lbDeviceId(), cloudSynced: false }; lbLoad(); lbMerge([rec]); lbCompactLocal(); lbSave(); setTimeout(() => syncLeaderboard(false), 60);
}
function renderLeaderboardModal() {
  lbLoad(); const tab = state.lbTab === 'endless' ? 'endless' : 'standard', eView = state.lbEndlessView === 'days' ? 'days' : 'score';
  const rowsBy = (mode, key, n = 100) => lbBoardRows(mode, key, n);
  const me = saveNicknameInput(); const table = (arr, kind) => { if (!arr.length) return `<div class="lb-empty">${tab === 'standard' ? '尚无标准模式记录。填写昵称并完成一局观测后，成绩会出现在这里。' : '尚无无尽模式记录。在角色选择界面选择「无尽 · ENDLESS」开始挑战。'}</div>`; return `<div class="lb-scroll" tabindex="0" aria-label="排行榜列表，可上下滑动查看全部记录"><table class="lb-table"><thead><tr><th>排名</th><th>玩家昵称</th><th>所用角色</th><th>${kind === 'days' ? '存活天数' : '分数'}</th></tr></thead><tbody>${arr.map((r, i) => { const ch = CHAR_BY_ID[r.charId]; const isMe = r.local === true || (!!me && r.name === me) || (!me && r.named === false); return `<tr class="${isMe ? 'me' : ''}"><td>${i + 1}</td><td>${lbEsc(r.name)}${isMe ? ' <em class="lb-me">（我）</em>' : ''}${r.named === false ? ' <small style="color:#8fa59e">本机</small>' : ''}</td><td>${lbEsc(ch ? ch.name : '未知角色')}</td><td class="${kind === 'days' ? 'days' : 'score'}">${kind === 'days' ? r.days + ' 天' : Math.round(r.score).toLocaleString('en-US')}</td></tr>`; }).join('')}</tbody></table></div>`; };
  const stdRows = rowsBy('standard', 'score'), endScoreRows = rowsBy('endless', 'score'), endDaysRows = rowsBy('endless', 'days');
  const scrollHint = n => n > 5 ? ' · 上下滑动查看全部' : '';
  const standardHtml = `<div class="lb-head"><b>标准模式 · 单局最高分排行</b><span>${stdRows.length > 5 ? `共 ${stdRows.length} 条 · 上下滑动查看全部` : `共 ${stdRows.length} 条记录`}</span></div>${table(stdRows, 'score')}`;
  const endlessScoreHtml = `<div class="lb-head"><b>无尽模式 · 单局最高分排行</b><span>终幕规则 · 天数无上限${scrollHint(endScoreRows.length)}</span></div>${table(endScoreRows, 'score')}`;
  const endlessDaysHtml = `<div class="lb-head"><b>无尽模式 · 存活天数排行</b><span>以完整存活天数计${scrollHint(endDaysRows.length)}</span></div>${table(endDaysRows, 'days')}`;
  const subTabs = tab === 'endless' ? `<div class="lb-subtabs" role="tablist" aria-label="无尽模式排行类别"><button class="lb-subtab ${eView === 'score' ? 'active' : ''}" data-lb-view="score" type="button">单局最高分排行</button><button class="lb-subtab ${eView === 'days' ? 'active' : ''}" data-lb-view="days" type="button">存活天数排行</button></div>` : '';
  const body = tab === 'standard' ? standardHtml : (eView === 'days' ? endlessDaysHtml : endlessScoreHtml);
  const html = `<div class="modal-plain leaderboard-modal"><p class="eyebrow gold">OBSERVATION LEDGER</p><h3>观测排行榜</h3><div class="lb-tabs"><button class="lb-tab ${tab === 'standard' ? 'active' : ''}" data-lb-tab="standard" type="button">标准模式</button><button class="lb-tab ${tab === 'endless' ? 'active' : ''}" data-lb-tab="endless" type="button">无尽模式</button></div><p class="lb-status ${state.lbBusy ? '' : (/已同步|已连接/.test(lbState.status) ? 'on' : /离线|不可用|受限|无法连接|失败/.test(lbState.status) ? 'err' : '')}" id="lbStatus">${lbEsc(state.lbBusy ? '正在同步排行榜……' : lbState.status)}</p>${subTabs}<div class="lb-body">${body}</div><p class="lb-note">昵称：<b>${lbEsc(me || '未填写')}</b>（在主界面填写后可上榜）。</p><div class="modal-actions"><button class="modal-btn" id="lbRefresh" type="button" ${state.lbBusy ? 'disabled' : ''}>刷新 / 立即同步</button><button class="modal-btn primary" data-close type="button">关闭</button></div></div>`;
  openModal(html, { cardClass: 'leaderboard-card', onClose: () => { state.lbModalOpen = false; } });
  $$('[data-lb-tab]', ui.modalRoot).forEach(b => b.onclick = () => { state.lbTab = b.dataset.lbTab; renderLeaderboardModal(); });
  $$('[data-lb-view]', ui.modalRoot).forEach(b => b.onclick = () => { state.lbEndlessView = b.dataset.lbView === 'days' ? 'days' : 'score'; renderLeaderboardModal(); });
  const rb = $('#lbRefresh'); if (rb) rb.onclick = () => { if (!state.lbBusy) syncLeaderboard(true); };
}
function openLeaderboardModal() { if (ui.toastRoot) ui.toastRoot.innerHTML = ''; state.lbModalOpen = true; state.lbTab = state.lbTab === 'endless' ? 'endless' : 'standard'; renderLeaderboardModal(); if (!state.lbBusy) syncLeaderboard(false); }
function showGameLoading(name) {
  const el = ui.gameLoading; if (!el) return; if (ui.glChar) ui.glChar.textContent = `正在唤醒 ${name} 与街区同伴的模型……`;
  el.classList.remove('hide', 'out'); clearTimeout(state.glTimer); clearTimeout(state.glTimer2);
  state.glTimer = setTimeout(() => { el.classList.add('out'); state.glTimer2 = setTimeout(() => el.classList.add('hide'), 280); }, 900);
}
function showHome() { updateHomeRecords(); if (ui.playerNickname) ui.playerNickname.value = storedNickname(); setTimeout(() => { if (!state.lbBusy) syncLeaderboard(false); }, 900);
  stopStormLoop();
  setScreen('home');
  const saved = readSave();
  if (saved) {
    ui.btnContinue.classList.remove('hide');
    const ch = CHAR_BY_ID[saved.charId];
    ui.continueSub.textContent = saved.endless ? `${ch ? ch.name : '观测员'} · 无尽第 ${dayOf(saved.now)} 天 · ${formatClock(saved.now)}` : `${ch ? ch.name : '观测员'} · 第 ${Math.min(WORLD.days, dayOf(saved.now))} / 30 天 · ${formatClock(saved.now)}`;
  } else ui.btnContinue.classList.add('hide');
  startAudioIfAllowed();
  updateMusicUI(false);
}

// ------------------------------------------------------------------ save
function readSave() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; const s = JSON.parse(raw); if (!s || s.version !== 2 || s.ending || !s.player || !CHAR_BY_ID[s.charId]) return null; return s; } catch (e) { return null; }
}
function saveNow() {
  const eng = state.engine; if (!eng || eng.s.ending) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(eng.s)); state.lastSave = performance.now(); } catch (e) { /* ignore */ }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }

// ------------------------------------------------------------------ character select
const NAME_COLLATOR = new Intl.Collator('zh-Hans-CN', { numeric: true });
function orderedRoster() { return [...ROSTER].sort((a, b) => { const na = /^\d/.test(a.name), nb = /^\d/.test(b.name); if (na !== nb) return na ? -1 : 1; if (na && nb) return parseInt(a.name, 10) - parseInt(b.name, 10); return NAME_COLLATOR.compare(a.name, b.name); }); }
function initSelect() {
  ui.rosterCount.textContent = String(ROSTER.length);
  ui.rosterRail.innerHTML = orderedRoster().map((c, i) => `<button class="roster-card${c.id === state.selectedChar ? ' selected' : ''}" data-char="${c.id}" type="button" title="${c.name}"><img src="assets/avatars/${c.id}.webp" alt="${c.name}" loading="lazy"><b>${c.name}</b></button>`).join('');
  ui.rosterRail.addEventListener('click', e => { const b = e.target.closest('[data-char]'); if (!b) return; state.selectedChar = b.dataset.char; sfx('select'); renderSelect(false); });
  ui.difficultyRow.innerHTML = DIFFICULTIES.map((d, i) => `<button class="diff-btn${d.id === state.selectedDiff ? ' selected' : ''}" data-diff="${d.id}" type="button"><i>${i + 1}</i><div><b>${d.name} · ${d.en}</b><small>${d.desc}</small></div></button>`).join('') + `<button class="diff-btn endless${state.selectedDiff === 'endless' ? ' selected' : ''}" data-diff="endless" type="button"><i>∞</i><div><b>无尽 · ENDLESS</b><small>与终幕难度规则一致；不限制 30 天，直至被回溯。倍率基础固定 1，每存活 1 天 +0.03。</small></div></button>`;
  ui.difficultyRow.addEventListener('click', e => { const b = e.target.closest('[data-diff]'); if (!b) return; state.selectedDiff = b.dataset.diff; sfx('tab'); renderSelect(false); });
  renderSelect(true);
}
function renderSelect(scroll = false) {
  const c = CHAR_BY_ID[state.selectedChar], idx = orderedRoster().findIndex(x => x.id === c.id);
  ui.selPortrait.src = `assets/portraits/${c.id}.webp`; ui.selPortrait.alt = c.name + ' 立绘';
  ui.selIndex.textContent = `${String(idx + 1).padStart(2, '0')} / ${ROSTER.length}`;
  ui.selRole.textContent = c.role; ui.selEn.textContent = c.en.toUpperCase(); ui.selName.textContent = c.name; ui.selQuote.textContent = c.quote;
  ui.selActiveName.textContent = c.active.name; ui.selCooldown.textContent = `冷却 ${c.active.cooldown} 小时`; ui.selActiveDesc.textContent = c.active.summary;
  ui.selPassiveName.textContent = c.passive.name; ui.selPassiveDesc.textContent = c.passive.summary;
  ui.selTags.innerHTML = c.tags.map(t => `<span>${t}</span>`).join('');
  $$('.roster-card', ui.rosterRail).forEach(el => el.classList.toggle('selected', el.dataset.char === c.id));
  $$('.diff-btn', ui.difficultyRow).forEach(el => el.classList.toggle('selected', el.dataset.diff === state.selectedDiff));
  // 立绘主题色铺在展示卡光场上
  const card = $('#selectShowcase');
  if (card) { card.style.setProperty('--char-accent', c.accent); card.querySelector('.showcase-art').style.background = `radial-gradient(ellipse at 50% 42%, ${hexAlpha(c.accent, .25)}, rgba(7,27,34,0) 68%)`; }
  if (scroll) { const sel = ui.rosterRail.querySelector('.selected'); if (sel && ui.rosterRail.scrollHeight > ui.rosterRail.clientHeight + 2) ui.rosterRail.scrollTop = Math.max(0, sel.offsetTop - ui.rosterRail.clientHeight / 2 + sel.offsetHeight / 2); }
}
function hexAlpha(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

// ------------------------------------------------------------------ start / continue / enter game
function newRun(charId, diffId, seed) {
  stopStormLoop();
  const eng = GameEngine.create({ charId: charId || state.selectedChar, difficulty: diffId || state.selectedDiff, seed: seed == null ? ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) : seed, megaEnabled: true });
  attachEngine(eng);
  state.engine = eng; state.endingShown = false; state.bubbles = []; state.fading = []; state.sheetTab = 'profile'; state.sheetCollapsed = false; state.lastDistressSig = ''; state.lastSkillFx = null; state.skillFxToken = {}; if (ui.skillFxCanvas) ui.skillFxCanvas.getContext('2d').clearRect(0, 0, ui.skillFxCanvas.width, ui.skillFxCanvas.height); ui.app.classList.remove('sheet-collapsed'); state.lastSave = 0; state.lastBubbleAt = 0; state.nextBubbleAt = 0;
  if (!state.renderer) state.renderer = new MapRenderer(ui.mapCanvas, ui.tagCanvas);
  if (state.stage) state.stage.resize(Math.max(560, Math.round(ui.viewport.clientWidth || 920)), Math.max(360, Math.round(ui.viewport.clientHeight || 572)));
  saveNow();
  setScreen('game'); resizeStage(); state.renderer.snap(eng); renderAllTabs(); updateHud(true); showGameLoading(eng.ch.name);
  startAudioIfAllowed();
  if (!eng.s.tutorialSeen) {
    eng.s.tutorialSeen = true;
    setTimeout(() => { if (state.engine === eng && state.screen === 'game') showTutorial(); }, 320);
  } else { sfx('open'); state.tutorialChipUntil = performance.now() + 16000; }
}
function continueRun() {
  const loaded = GameEngine.load(readSave());
  if (!loaded) { showToast('存档已失效，请开始新的观测。', 'warn'); ui.btnContinue.classList.add('hide'); return; }
  loaded.s.megaEnabled = true; attachEngine(loaded); state.engine = loaded; state.endingShown = false; state.bubbles = []; state.fading = []; state.sheetTab = 'profile'; state.sheetCollapsed = false; ui.app.classList.remove('sheet-collapsed'); state.lastSave = 0; state.nextBubbleAt = 0;
  if (!state.renderer) state.renderer = new MapRenderer(ui.mapCanvas, ui.tagCanvas);
  if (state.stage) state.stage.resize(Math.max(560, Math.round(ui.viewport.clientWidth || 920)), Math.max(360, Math.round(ui.viewport.clientHeight || 572)));
  state.lastDistressSig = ''; state.lastSkillFx = null; state.skillFxToken = {}; setScreen('game'); resizeStage(); state.renderer.snap(loaded); renderAllTabs(); updateHud(true); showGameLoading(loaded.ch.name);
  startAudioIfAllowed();
  sfx('open'); showToast(`继续观测：${CHAR_BY_ID[loaded.s.charId].name} · 第 ${loaded.day()} 日`, 'good');
}
function attachEngine(eng) {
  eng.on('warning', st => {
    sfx('warning'); const ch = eng.ch; showBubble('player', 'thought', pick(ch.npc.warning), 5.2);
    showToast(`暴雨预警：${eng.areaLabel(st.center)} · 半径约 ${st.radius.toFixed(1)} 格`, 'warn', 3200); state.sheetDirty = true;
  });
  eng.on('megaWarning', st => { sfx('warning'); showToast('【赤雨裁定】深红暴雨将在 36 小时后降临：范围极大、持续 48 小时、移动更快，红雨将覆盖整个街区，没有任何不落雨的区域，核素 R 庇护也会失效。点击回溯值右侧的「赤雨」查看裁定并贡献平衡伞。', 'bad', 5600); state.sheetDirty = true; updateHud(true); });
  eng.on('megaStart', st => { sfx('storm_start'); startStormLoop(); showToast('【赤雨裁定】深红暴雨降临。所有主动技能失效；全员消耗加快。共享庇护池正在生效。', 'bad', 4200); state.sheetDirty = true; updateHud(true); });
  eng.on('megaContribution', d => { if (state.megaModalOpen && d.actor !== 'player' && !state.engine?.s.paused) { /* 保持当前弹窗内容，关闭后可见最新名录 */ } updateHud(true); });
  eng.on('megaPoolEmpty', () => { sfx('tab'); showToast('赤雨共享庇护耗尽——未贡献的个人平衡伞可自行开启，每把固定抵挡 1 小时，仅保护自己。', 'warn', 3800); state.sheetDirty = true; updateHud(true); });
  eng.on('megaEnded', d => { stopStormLoop(); state.megaModalOpen = false; updateHud(true); setTimeout(() => { if (state.engine === eng && !eng.s.ending) openMegaEndingModal(d); }, 260); });
  eng.on('stormStart', st => {
    sfx('storm_start'); startStormLoop(); const ch = eng.ch; showBubble('player', 'thought', pick(ch.npc.storm), 4.6);
    showToast('暴雨倾盆而下——快远离雨幕！', 'bad', 3400); if (state.renderer) state.renderer.cam.shake = 5; state.sheetDirty = true;
  });
  eng.on('stormEnd', d => {
    stopStormLoop(); sfx(d.dissolvedNow > 0 ? 'turn' : 'clue'); if (d.dissolvedNow > 0 && state.renderer) state.renderer.cam.shake = 8;
    const ch = eng.ch; const stillAlive = eng.s.npcs.filter(n => n.status === 'alive').length;
    showToast(d.dissolvedNow > 0 ? `雨幕散去 · ${d.dissolvedNow} 位同伴被回溯 · 仍有 ${stillAlive} 位同伴在世` : `雨幕散去 · 所有人暂时平安 · 仍在世 ${stillAlive} 位同伴`, d.dissolvedNow > 0 ? 'bad' : 'good', 3200);
    setTimeout(() => { if (state.engine === eng) showBubble('player', 'thought', pick(ch.npc.calm), 4.5); }, 700);
    state.sheetDirty = true;
  });
  eng.on('umbrellaBlock', () => { sfx('shield'); const p = eng.s.player; if (state.renderer) state.renderer.addSpark(p.x, p.y, '#ffe3a3', 20); const curSt = eng.s.storm; showToast(curSt && curSt.mega ? '赤雨裁定的共享庇护生效：每把献出的伞固定抵挡 1 小时，所有身处红雨者共用同一份余量。' : '平衡伞挡下雨滴。它每把只能抵挡 4 小时暴雨，且会被当前暴雨强度削减。', 'good', 3000); state.sheetDirty = true; });
  eng.on('umbrellaBroke', () => { sfx('tab'); if (state.renderer) { const p = eng.s.player; state.renderer.addSpark(p.x, p.y, '#b7d8d0', 14); } updateHud(true); });
  eng.on('umbrellaRestock', d => { showToast(`备用伞架补回平衡伞+${d.added}（上限5把）。`, 'good', 2400); });
  eng.on('collectibleGained', d => { showToast(`收藏品：${d.rec.name}（${qualityName(d.rec.quality)}）`, 'good', 2600); state.sheetDirty = true; });
  eng.on('npcSkill', d => { if (state.renderer) state.renderer.addSpark(d.x, d.y, d.accent || '#ffe3a3', 22); showBubble(d.npcId, 'speech', `「${d.skill}」`, 2.4); const npc = eng.s.npcs.find(n => n.id === d.npcId); if (npc && Math.hypot(npc.x - eng.s.player.x, npc.y - eng.s.player.y) < 6.5) showToast(`${d.name}发动了「${d.skill}」${d.notes && d.notes.length ? ' · ' + d.notes.join('，') : ''}`, 'info', 2200); state.lastLogCount = -1; state.sheetDirty = true; });
  eng.on('npcItem', d => { if (d.item === 'umbrella') { sfx('shield'); if (state.renderer) state.renderer.addSpark(d.x, d.y, '#ffe3a3', 20); showToast(`${d.name || CHAR_BY_ID[d.npcId]?.name || '同伴'}撑开了自带的平衡伞：雨滴沿伞面滑开，回溯不再累积。`, 'good', 2400); state.sheetDirty = true; updateHud(true); } });
  eng.on('npcDistress', d => { const nl = d.need === 'health' ? '健康' : d.need === 'stamina' ? '体力' : '精神', ni = d.need === 'health' ? '药剂' : d.need === 'stamina' ? '食物' : '饮水'; showToast(`【求救】${d.name}${nl}耗尽，等待你给予${ni}。可在下方求救栏选择救助。`, 'warn', 4600); state.sheetDirty = true; updateHud(true); });
  eng.on('healthZero', d => { sfx('turn'); showToast(`${d.who === 'player' ? '你的健康值耗尽了！需要一份药剂；重伤使你更难抵抗暴雨、移动更慢。' : `${d.name}受了重伤，健康耗尽，正在等待药剂救助。`}`, 'bad', 3600); state.sheetDirty = true; updateHud(true); });
  eng.on('moraleLash', d => { sfx('turn'); if (state.renderer) state.renderer.addSpark(d.x, d.y, '#ff9a8a', 18); if (d.targetWasPlayer) state.renderer && (state.renderer.cam.shake = 4); showToast(`【失控】${d.actorName}精神过低，失控攻击了${d.targetName}：健康-${d.damage}。精神越低越容易失控——及时补充饮水或让ta休息。`, 'bad', 4200); state.lastLogCount = -1; state.sheetDirty = true; updateHud(true); });
  eng.on('supplyConflict', d => { if (state.renderer) state.renderer.addSpark(d.x || 0, d.y || 0, '#ffb08a', 10); state.sheetDirty = true; });
  eng.on('npcHelped', d => { sfx('heal'); state.sheetDirty = true; updateHud(true); });
  eng.on('playerDistress', d => { state.lastDistressNote = d; });
  eng.on('playerRescued', d => { sfx('heal'); showToast(`${d.name}回应了你的求救（信任越高越可能获救），递来${d.item === 'food' ? '食物' : d.item === 'medicine' ? '药剂' : '饮水'}。`, 'good', 3200); state.sheetDirty = true; updateHud(true); });
  eng.on('playerHelpFailed', d => { if (d && d.name) showToast(`${d.name}听见了你的求救，却犹豫着没有上前……信任越高，ta越可能回应。`, 'warn', 3000); else showToast('你发出了求救信号，但已无人能回应……', 'bad', 2600); updateHud(true); });
  eng.on('rProtected', () => { sfx('shield'); sfx('clue'); const p = eng.s.player; if (state.renderer) state.renderer.addSpark(p.x, p.y, '#a9f4e8', 34); showToast('雨滴在你头顶停住了——这里是非对称核素 R 的保护区。', 'good', 3900); state.sheetDirty = true; });
  eng.on('rRevealed', () => { sfx('clue'); showToast('三十条核素 R 线索已交叉验证：庇护区域已在地图上标出。', 'good', 4200); state.sheetDirty = true; if (state.renderer) state.renderer.invalidateStatic?.(); });
  eng.on('rConfirmed', () => { sfx('clue'); const p = eng.s.player; if (state.renderer) state.renderer.addSpark(p.x, p.y, '#a9f4e8', 34); showToast('亲测属实：你站过的这处地方确有核素 R 庇护。庇护区域已在地图上标明。', 'good', 4200); state.sheetDirty = true; if (state.renderer) state.renderer.invalidateStatic?.(); });
  eng.on('npcDissolved', d => { sfx('dissolve'); if (state.renderer) { state.renderer.addDissolve(d.x, d.y, '#b8e6f0'); state.renderer.cam.shake = 8; } state.fading.push({ id: d.npcId, x: d.x, y: d.y, isPlayer: false, alpha: 1, anim: 'hit', height: 74, name: CHAR_BY_ID[d.npcId].name }); showToast(`${CHAR_BY_ID[d.npcId].name}被暴雨回溯，溶解在雨幕里。`, 'bad', 3600); state.sheetDirty = true; });
  eng.on('collapse', () => { showToast('力竭倒下！连续 6 小时体力为 0：移速仅剩 12%。尽快补充体力到 12 以上才能站起。', 'bad', 5200); state.sheetDirty = true; });
  eng.on('confusion', () => { showToast('精神崩溃 · 行动错乱！方向会偏、搜寻可能落空、甚至拿错物品。把精神恢复到 15 以上。', 'bad', 5200); state.sheetDirty = true; });
  eng.on('confusedMove', () => showToast('行动错乱：你辨错了方向，脚步走向了别处……', 'warn', 1900));
  eng.on('ending', e => {
    if (e.type === 'dissolved') {
      const p = eng.s.player; state.fading.push({ id: eng.s.charId, x: p.x, y: p.y, isPlayer: true, alpha: 1, anim: 'hit', height: 82, name: eng.ch.name });
      if (state.renderer) state.renderer.addDissolve(p.x, p.y, '#d6eff5');
      if (e.cause !== 'knot') setTimeout(() => { if (state.engine === eng && eng.s.ending === e) showEnding(e); }, 1300);
    } else { stopStormLoop(); setTimeout(() => { if (state.engine === eng && eng.s.ending === e) showEnding(e); }, 900); }
  });
  eng.on('arrived', meta => {
    if (!meta) return;
    if (meta.type === 'site') trySearch(meta.id, true);
    else if (meta.type === 'npc') { const npc = eng.s.npcs.find(n => n.id === meta.id); if (npc && npc.status === 'alive') openNpcModal(npc.id, true); }
  });
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ------------------------------------------------------------------ game actions
function showBubble(actorId, kind, text, ttl = 4.5) {
  const eng = state.engine; if (!eng || !text) return;
  if (actorId !== 'player') { const n = eng.s.npcs.find(q => q.id === actorId); if (!n || n.status !== 'alive') return; }
  state.bubbles = state.bubbles.filter(b => b.actorId !== actorId);
  state.bubbles.push({ actorId, kind, text, ttl });
  if (state.bubbles.length > 2) state.bubbles.shift();
}
function handleUseSkill() {
  const eng = state.engine; if (!eng || eng.s.ending) return;
  state.bubbles = state.bubbles.filter(b => b.actorId !== 'player');
  const res = eng.useSkill();
  if (res.ok) { sfx('select'); playSkillEffect(eng.ch); showToast(res.msg, 'good', 3600); const c = eng.ch; if (c.id === 'recoleta' || c.id === 'enigma') showBubble('player', 'speech', c.id === 'recoleta' ? '“这一页，先停在这里。”' : '“安静。让数据自己说话。”', 3.4); state.sheetDirty = true; updateHud(true); }
  else { sfx('tab'); showToast(res.msg, 'info', 2300); }
}
function handleUseUmbrella() {
  const eng = state.engine; if (!eng || eng.s.ending) return;
  const p = eng.s.player, st = eng.s.storm;
  if (p.umbrellaOpen && p.umbrellaGuardMin > 0) { showToast(`平衡伞已经展开了，还可抵挡 ${formatRemain(p.umbrellaGuardMin)}。`, 'info', 2000); return; }
  if (eng.s.inventory.umbrella <= 0) { sfx('tab'); showToast('没有平衡伞了。留意钟楼和零件行的补给。', 'warn', 2600); return; }
  if (!st && !eng.revealNext()) {
    openModal(`<div class="modal-plain"><p class="eyebrow gold">平衡伞 · 调谐仪</p><h3>要提前撑开平衡伞吗？</h3><p>当前没有暴雨预警。提前撑伞会立刻消耗 1 把；每把伞只能抵挡 4 小时暴雨，且当前暴雨强度会使庇护时长缩短 ${Math.round(eng.umbrellaIntensityReduction() * 100)}%。</p><div class="modal-actions"><button class="modal-btn primary" id="mUmbYes">撑开平衡伞</button><button class="modal-btn" data-close>再等等</button></div></div>`, {});
    setTimeout(() => { const b = $('#mUmbYes'); if (b) b.onclick = () => { closeModal(); const r = eng.useUmbrella(); if (r.ok) { sfx('umbrella'); showToast(r.msg, 'good', 2600); state.sheetDirty = true; updateHud(true); } else showToast(r.msg, 'warn'); }; }, 0);
    return;
  }
  const r = eng.useUmbrella();
  if (r.ok) { sfx('umbrella'); showToast(r.msg, 'good', 3000); state.sheetDirty = true; updateHud(true); }
  else showToast(r.msg, 'warn');
}
function handleKnot() {
  const eng = state.engine; if (!eng || eng.s.ending) return;
  const s = eng.s, p = s.player, st = s.storm;
  if (!st || st.phase !== 'active' || !eng.inStorm(p.x, p.y, st)) { sfx('tab'); showToast('霍夫曼结只在暴雨中、无处可逃时才能尝试。', 'warn', 2700); return; }
  if (eng.playerProtection() !== 'none') { showToast('你已有护具或庇护在生效，不需要冒险打结。', 'info', 2400); return; }
  if (s.inventory.knot <= 0) { sfx('tab'); showToast('已经没有霍夫曼结了。', 'warn', 2200); return; }
  const kc = eng.knotChance() * 100, kp = kc < 1 ? kc.toFixed(2) : kc.toFixed(1), kf = kc < 1 ? (100 - kc).toFixed(2) : (100 - kc).toFixed(1); openModal(`<div class="modal-plain"><p class="eyebrow gold">霍夫曼结 · 最后的尝试</p><h3>把命运交给 ${kp}%</h3><p>雨滴正在穿过你的身体，回溯值 ${Math.round(p.wetness)} / 100。你手里握着演算出的扭结：交叉点数为 8，绳圈回环，恰好够把一个人从雨幕里“解”出去。</p><div class="knot-warn">尝试将消耗 <b>1 枚霍夫曼结</b>：<br><b>${kp}%</b> 生还并被推出当前雨幕；<b>${kf}%</b> 立刻在雨中溶解。</div><div class="modal-actions"><button class="modal-btn primary" id="mKnotYes">试着打一个霍夫曼结</button><button class="modal-btn" data-close>不，再跑一段</button></div></div>`, {});
  setTimeout(() => { const b = $('#mKnotYes'); if (b) b.onclick = () => { doKnotAttempt(); }; }, 0);
}
function doKnotAttempt() {
  const eng = state.engine; if (!eng || eng.s.ending) { closeModal(); return; }
  closeModal(true);
  const res = eng.attemptKnot(); state.sheetDirty = true; updateHud(true);
  if (!res.ok) { showToast(res.msg, 'info'); return; }
  if (res.success) {
    recordKnotWin();
    sfx('knot'); setTimeout(() => sfx('knot_win'), 520);
    openModal(`<div class="modal-plain"><p class="eyebrow gold">0.49% · 奇迹生还</p><h3>绳结闭合了。</h3><p>雨水在距离你指尖一寸的地方停住。霍夫曼结自己解开，又在一瞬间重新闭合——第八个交叉点亮起微光，把你推出了雨幕。</p><div class="knot-result">你成为极少数从暴雨里“被解开”的人。回溯值归零，活着感到了吗？你的手还在抖。</div><div class="modal-actions"><button class="modal-btn primary" data-close>握紧这条命，继续走</button></div></div>`, {});
  } else {
    sfx('knot'); setTimeout(() => sfx('dissolve'), 280);
    openModal(`<div class="modal-plain"><p class="eyebrow gold">0.49% · 未被选中</p><h3>绳结散开了。</h3><p>你仔细回想着 37 教过的每一个步骤：穿、绕、回环、收紧。可雨滴没有停下来。它穿过绳圈，也穿过了你。</p><div class="knot-result fail">绳结从指尖滑落。雨幕中最后留下的，是一声很轻的叹息。</div><div class="modal-actions"><button class="modal-btn primary" id="mKnotEnd">接受观测的结局</button></div></div>`, { closable: false });
    setTimeout(() => { const b = $('#mKnotEnd'); if (b) b.onclick = () => { closeModal(true); showEnding(eng.s.ending); }; }, 0);
  }
}
function handleConsume(item) {
  const eng = state.engine; if (!eng || eng.s.ending) return;
  const r = eng.consume(item); sfx(r.ok ? (item === 'medicine' ? 'heal' : 'select') : 'tab'); showToast(r.msg, r.ok ? 'good' : 'warn', 2000); if (r.ok) { const p = eng.s.player; if (state.renderer) state.renderer.addSpark(p.x, p.y, item === 'medicine' ? '#f3bfad' : '#ffe3a3', 12); } state.sheetDirty = true; updateHud(true);
}
function trySearch(id, auto = false) {
  const eng = state.engine; if (!eng || eng.s.ending) return;
  const site = SITE_BY_ID[id]; if (!site) return;
  const c = siteCenter(site), p = eng.s.player;
  if (Math.hypot(c.x - p.x, c.y - p.y) > 3.8) {
    if (!auto) { eng.setDestination(c.x, c.y, { type: 'site', id }); showToast(`正在前往【${site.short}】……`, 'info', 1500); }
    return;
  }
  const res = eng.searchSite(id);
  if (!res.ok) { if (!auto) { sfx('tab'); showToast(res.msg, 'warn', 2200); } return; }
  sfx('search'); if (state.renderer) state.renderer.addSpark(c.x, c.y, res.loot.umbrella || res.loot.knot ? '#ffe3a3' : '#bde8dc', 22);
  const bits = [];
  if (res.loot.food) bits.push(`食物+${res.loot.food}`); if (res.loot.water) bits.push(`饮水+${res.loot.water}`); if (res.loot.medicine) bits.push(`药剂+${res.loot.medicine}`); if (res.loot.umbrella) bits.push(`平衡伞+${res.loot.umbrella}`); if (res.loot.knot) bits.push(`霍夫曼结+${res.loot.knot}`);
  const cbits = bits.length ? bits.join(' · ') : '旧报纸';
  showToast(`${site.short}：${cbits} · 收藏品「${res.collectible.name}」[${qualityName(res.collectible.quality)}]${res.conflict ? ` · 争抢物资：${res.conflict.name}攻击了你，健康-${res.conflict.damage}` : ''}`, res.conflict ? 'warn' : 'good', 4000);
  if (res.clueGain) setTimeout(() => sfx('clue'), 250);
  state.sheetDirty = true; state.lastLogCount = -1; updateHud(true);
  if (res.eventId) setTimeout(() => { if (state.engine === eng && !eng.s.ending) openEventModal(res.eventId); }, 480);
}
function openSiteInfo(id) {
  const site = SITE_BY_ID[id], eng = state.engine, st = eng.siteState(id);
  const c = siteCenter(site), dist = Math.hypot(c.x - eng.s.player.x, c.y - eng.s.player.y), ready = st.nextReadyAt <= eng.s.now;
  openModal(`<div class="modal-plain"><p class="eyebrow gold">补给点 · ${site.subtitle}</p><h3>${site.name}</h3><p>${site.desc}</p><p style="color:${ready ? '#a8e3d4' : '#e4b280'}">${ready ? '物资点可搜寻。' : `这里刚被翻找过，约 ${Math.ceil((st.nextReadyAt - eng.s.now) / 60 * 2) / 2} 小时后能再整理出一些东西。`} ${dist <= 3.8 ? '你已经在这里了。' : `距离 ${dist.toFixed(1)} 格。`}</p><div class="modal-actions"><button class="modal-btn primary" id="mGoSite">${dist <= 3.8 ? (ready ? '立刻搜寻' : '知道了') : '走到这里'}</button><button class="modal-btn" data-close>返回地图</button></div></div>`, {});
  setTimeout(() => { const b = $('#mGoSite'); if (b) b.onclick = () => { closeModal(); if (dist <= 3.8) trySearch(id, false); else { eng.setDestination(c.x, c.y, { type: 'site', id }); showToast(`正在前往【${site.short}】……`, 'info', 1600); } }; }, 0);
}

// ------------------------------------------------------------------ modals
function openModal(html, opts = {}) {
  state.modalOpen = true;
  if (state.engine) state.engine.s.modalOpen = true;
  state.modalOnClose = opts.onClose || null;
  ui.modalRoot.innerHTML = `<div class="modal-overlay" data-overlay><div class="modal-card${opts.cardClass ? ' ' + opts.cardClass : ''}" role="dialog" aria-modal="true">${opts.closable === false ? '' : '<button class="modal-close" data-close type="button" aria-label="关闭">×</button>'}${html}</div></div>`;
  ui.modalRoot.style.pointerEvents = 'auto';
  const overlay = $('[data-overlay]', ui.modalRoot);
  if (opts.closable !== false) overlay.addEventListener('click', e => { if (e.target === overlay || e.target.closest('[data-close]')) closeModal(); });
  else overlay.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
}
function closeModal(silent = false) {
  if (!state.modalOpen) return;
  const cb = state.modalOnClose; state.modalOnClose = null;
  ui.modalRoot.innerHTML = ''; ui.modalRoot.style.pointerEvents = 'none'; state.modalOpen = false;
  if (state.engine) state.engine.s.modalOpen = false;
  state.sheetDirty = true;
  if (cb) cb();
  if (!silent) sfx('click');
}
function showToast(text, tone = 'info', dur = 2400) {
  const root = ui.toastRoot; const el = document.createElement('div'); el.className = 'toast ' + tone; el.textContent = text; root.appendChild(el);
  while (root.children.length > 3) root.removeChild(root.firstElementChild);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, dur);
}
function showTutorial() {
  const items = GENERIC_LINES.tutorial.map((t, i) => `<div class="tutorial-item"><i>${i + 1}</i><p>${t}</p></div>`).join('');
  openModal(`<div class="modal-plain"><p class="eyebrow gold">观测手记 · 出发前</p><h3>欢迎来到第七码头街区</h3><div class="tutorial-list">${items}</div><div class="modal-actions"><button class="modal-btn primary" data-close>开始第 1 天的观测</button></div></div>`, { closable: false, onClose: () => { state.tutorialChipUntil = performance.now() + 18000; } });
}
function showLegend() {
  const rows = [
    ['◉', '蓝色虚线圆圈是即将/正在被暴雨回溯的范围。暴雨会随气流移动（难度越高移动越快），强度也会随难度与进度增强。预警期间请提前离开。', '#8de1df'],
    ['☂', '平衡伞：库存上限 5 把，每把可展开抵挡 4 小时暴雨；暴雨强度会削减庇护时长，最多削减 60%。回溯值达到 55 且没有庇护时会自动撑开下一把。', '#f1d59e'],
    ['⌘', '霍夫曼结：库存上限 1 枚，只能在暴雨中、无其他庇护时尝试。生还概率 0.49%（部分角色可提升），失败立刻溶解。', '#c9b5ee'],
    ['R', '非对称核素 R：每局随机一小块固定区域受它保护。收集 30 条核素 R 线索后，庇护区域会以青色虚线圈显示在地图上；雨中异常、同伴幸存与线索分析都能推进调查。', '#9cebdc'],
    ['✦', '补给点可搜寻物资与收藏品（每次必得 1 件：彩2% / 金8% / 紫20% / 蓝30% / 绿40%）。水、药、伞、结极其稀缺；收藏品按品质绿2/蓝3/紫5/金10/彩20计分。', '#e8c784'],
    ['人', '同伴会使用主动技能与随身物品，并受健康/体力/精神影响。耗尽且无储备时会发出求救信号：给食物回体力、给饮水回精神、给药剂回健康；你求救时每 4 小时可向所有存活同伴广播一次，每位同伴按信任独立决定是否回应。', '#e5dfca'],
  ];
  openModal(`<div class="modal-plain"><p class="eyebrow gold">观测仪 · 图例</p><h3>如何在暴雨里活下去</h3><div class="legend-list">${rows.map(r => `<div class="legend-row"><i style="color:${r[2]};border:1px solid ${r[2]}88;background:${r[2]}14">${r[0]}</i><span>${r[1]}</span></div>`).join('')}</div><div class="modal-actions"><button class="modal-btn primary" data-close>明白了</button></div></div>`, {});
}
function openPauseMenu() {
  const eng = state.engine; if (!eng || eng.s.ending) return; eng.s.paused = true;
  const c = eng.ch, s = eng.s, alive = s.npcs.filter(n => n.status === 'alive').length;
  openModal(`<div class="modal-plain pause-card"><p class="eyebrow gold">OBSERVATION PAUSED</p><h3>观测暂停</h3><div class="sub">${c.name} · ${c.en} · ${s.endless ? '无尽模式（终幕规则）' : eng.diff.name + '难度'}</div><p>雨幕会在你回来时继续流动。现在可以喘口气。</p><div class="pause-stats"><div><b>${s.endless ? `第 ${eng.day()} 天 · 无尽` : `${eng.day()} / 30`}</b>存活天数</div><div><b>${alive} / ${state.engine?.s.npcs.length || 23}</b>同伴在世</div><div><b>${s.rZone.progress} / ${WORLD.rClueNeed}</b>核素 R 线索</div></div><div class="modal-actions"><button class="modal-btn primary" id="mPauseResume">继续观测</button><button class="modal-btn" id="mPauseMusic">♫ 音乐设置</button><button class="modal-btn" id="mPauseSave">保存并返回标题</button><button class="modal-btn danger" id="mPauseGiveUp">结束本次观测</button></div></div>`, { closable: false, onClose: () => { if (state.engine) state.engine.s.paused = false; } });
  setTimeout(() => {
    const resume = $('#mPauseResume'); if (resume) resume.onclick = () => closeModal();
    const musicBtn = $('#mPauseMusic'); if (musicBtn) musicBtn.onclick = () => { setupAudio(); openMusicPanel(); };
    const save = $('#mPauseSave'); if (save) save.onclick = () => { saveNow(); closeModal(); transitionTo(() => { stopStormLoop(); showHome(); }); showToast('进度已保存在本机。', 'good'); };
    const give = $('#mPauseGiveUp'); if (give) give.onclick = () => { closeModal(true); eng.s.paused = false; eng.s.ending = { type: 'abandoned', cause: 'abandoned', day: eng.day() }; state.endingShown = false; showEnding(eng.s.ending); };
  }, 0);
}

// ------------------------------------------------------------------ events
function openEventModal(id) {
  const eng = state.engine; if (!eng || eng.s.ending || state.modalOpen) return;
  const ev = eng.openEvent(id); if (!ev) return;
  sfx('open');
  const speaker = ev.speaker ? CHAR_BY_ID[ev.speaker] : null;
  const av = speaker ? `<span style="display:inline-flex;align-items:center;gap:7px;vertical-align:middle;margin-left:10px"><img src="assets/avatars/${speaker.id}.webp" style="width:24px;height:24px;border-radius:50%;object-fit:cover;border:1px solid #d6ae72"><small style="font-style:normal;letter-spacing:.08em;font-size:11px;color:#e4cfa8">${speaker.name}的见闻</small></span>` : '';
  const html = `<div class="event-art"><img src="${ART[ev.art] || ART.street}" alt=""><div class="event-kicker">${ev.kicker || '随机事件'}${av}</div></div><div class="event-body"><h2>${ev.title}</h2><p class="event-text">${ev.body}</p><div class="thought-box"><p>${ev.thought}</p></div><div class="event-options">${ev.options.map((o, i) => `<button class="event-opt" data-opt="${i}" type="button"><i>${'ABC'[i]}</i><div><b>${o.label}</b><small>${o.detail}</small></div></button>`).join('')}</div></div>`;
  openModal(html, { closable: false });
  $$('.event-opt', ui.modalRoot).forEach(btn => btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.opt); const res = eng.chooseEvent(idx); if (!res) return;
    sfx('clue'); renderEventResult(ev, res);
  }));
}
function renderEventResult(ev, res) {
  const eng = state.engine; if (!eng) return;
  const body = $('.event-body', ui.modalRoot); if (!body) return;
  body.innerHTML = `<h2>${ev.title}</h2><div class="event-result"><div class="er-label">观测记录</div><p>${res.text}</p>${res.applied.length ? `<div class="applied-row">${res.applied.map(x => `<span>${x}</span>`).join('')}</div>` : ''}</div><div class="modal-actions"><button class="modal-btn primary" id="mEventDone">把这一页折好，继续前行</button></div>`;
  const done = $('#mEventDone'); if (done) done.onclick = () => { eng.closeEvent(); closeModal(); state.sheetDirty = true; state.lastLogCount = -1; updateHud(true); };
  state.sheetDirty = true; state.lastLogCount = -1;
}

// ------------------------------------------------------------------ npc modal
function openNpcModal(id, _ignored = false) {
  const eng = state.engine; if (!eng || eng.s.ending) return;
  const npc = eng.s.npcs.find(n => n.id === id), ch = CHAR_BY_ID[id]; if (!npc || !ch) return;
  if (npc.status !== 'alive') { showToast(`${ch.name}已经被暴雨回溯了。`, 'bad', 2400); return; }
  const dist = Math.hypot(npc.x - eng.s.player.x, npc.y - eng.s.player.y);
  if (dist > 3.9) { eng.setDestination(npc.x, npc.y, { type: 'npc', id }); showToast(`正在走近${ch.name}……`, 'info', 1500); return; }
  if (state.modalOpen) return;
  const carry = state._npcReopenSpeech && state._npcReopenSpeech.id === id ? state._npcReopenSpeech.text : null;
  state._npcReopenSpeech = null;
  let speech = carry;
  sfx('open');
  const paint = (sp) => {
    speech = sp;
    const alive = npc.status === 'alive';
    const stNow = eng.s.storm;
    const warnedThisStorm = !!(stNow && npc.warnedStormId === stNow.id);
    const totalLines = ch.npc.greet.length + ((ch.npc.chat || []).length);
    const cdMin = Math.max(0, Math.min(24, Math.ceil(((npc.chatCooldownUntil || 0) - (eng.s.now || 0)) / 60)));
    const chatLabel = cdMin > 0 ? `冷却中 · 约 ${cdMin} 小时后可聊` : (npc.chatIndex > 0 ? `聊几句 · 已聊 ${Math.min(npc.chatIndex, totalLines)}/${totalLines}` : '聊几句');
    const speechHtml = sp ? `<div class="npc-speech">${sp}</div>` : `<div class="npc-speech npc-speech-empty">点击下方「聊几句」，听听 ${ch.name} 想说什么。</div>`;
    const warnLabel = `提醒避雨${warnedThisStorm ? ' · 本场已提醒' : (stNow ? '' : ' · 暂无暴雨')}`;
    openModal(`<div class="npc-grid">
      <div class="npc-art"><img src="assets/portraits/${ch.id}.webp" alt="${ch.name}"><div class="npc-art-role">${ch.role}</div></div>
      <div class="npc-body"><p class="npc-en">${ch.en.toUpperCase()}</p><h2>${ch.name}</h2><div class="npc-role">${ch.role}</div>
        <div class="trust-line"><span>信任</span><b>${npc.trust} / 100</b></div><div class="trust-bar"><i style="width:${npc.trust}%"></i></div>
        <div class="npc-vitals"><span>健康 <b>${Math.round(npc.health ?? 100)}</b></span><span>体力 <b>${Math.round(npc.stamina ?? 80)}</b></span><span>精神 <b>${Math.round(npc.morale ?? 80)}</b></span>${npc.helpNeeded ? `<em>求救中 · 需要${npc.helpNeeded === 'health' ? '药剂' : npc.helpNeeded === 'stamina' ? '食物' : '饮水'}</em>` : (npc.skillImmuneUntil > eng.s.now ? '<em>技能庇护中</em>' : '')}</div><div class="npc-vitals npc-items"><span>自带 食物×${npc.inventory?.food || 0} 饮水×${npc.inventory?.water || 0} 药剂×${npc.inventory?.medicine || 0} 平衡伞×${npc.inventory?.umbrella || 0} 霍夫曼结×${npc.inventory?.knot || 0}</span></div>
        ${npc.helpNeeded ? (() => { const hi = npc.helpNeeded === 'health' ? 'medicine' : npc.helpNeeded === 'stamina' ? 'food' : 'water'; const hn = hi === 'medicine' ? '药剂' : hi === 'food' ? '食物' : '饮水'; return `<div class="npc-help-row"><button class="modal-btn primary" data-npc-help="${hi}" ${eng.s.inventory[hi] <= 0 ? 'disabled' : ''}>给${hn}（${eng.s.inventory[hi]}）</button></div>`; })() : ''}
        <p class="npc-quote">${ch.quote}</p>
        ${speechHtml}
        <div class="npc-actions">
          <button class="modal-btn primary" id="npcTalk" ${cdMin > 0 ? 'disabled' : ''}>${chatLabel}</button>
          <button class="modal-btn" id="npcFood">分享食物（${eng.s.inventory.food}）</button>
          <button class="modal-btn" id="npcWater">分享饮水（${eng.s.inventory.water}）</button>
          <button class="modal-btn" id="npcWarn" ${(!stNow || warnedThisStorm) ? 'disabled' : ''}>${warnLabel}</button>
          <button class="modal-btn wide" data-close>回到街区</button>
        </div>
        <div class="npc-chat-progress">${cdMin > 0 ? `交谈冷却中 · 约 ${cdMin} 小时后可再次聊几句` : '点击「聊几句」开始交谈；每次交谈后进入 3 游戏小时冷却'}</div>
      </div></div>`, { onClose: () => { state.sheetDirty = true; updateHud(true); } });
    setTimeout(() => {
      const reopen = (text) => { state._npcReopenSpeech = { id, text }; closeModal(true); openNpcModal(id); };
      const talk = $('#npcTalk'); if (talk) talk.onclick = () => { const r = eng.talkToNpc(id); if (r.ok) { sfx('talk'); reopen(r.line); } else { sfx('tab'); showToast(r.msg, 'info', 2200); } };
      const bindGift = (sel, item) => { const b = $(sel); if (b) b.onclick = () => { const r = eng.giftToNpc(id, item); if (r && r.ok) { sfx('talk'); reopen(r.msg || speech); } else { sfx('tab'); showToast(r?.msg || '没有成功分享。', 'warn', 2200); } }; };
      bindGift('#npcFood', 'food'); bindGift('#npcWater', 'water');
      $$('[data-npc-help]', ui.modalRoot).forEach(b => { b.onclick = () => { const r = eng.giveNpcHelp(id, b.dataset.npcHelp); if (r.ok) { sfx('heal'); reopen(`你分给${ch.name}一份${b.dataset.npcHelp === 'food' ? '食物' : b.dataset.npcHelp === 'medicine' ? '药剂' : '饮水'}。ta的信任+7。`); state.sheetDirty = true; state.lastDistressSig = ''; } else { sfx('tab'); showToast(r.msg, 'warn', 2200); } }; });
      const warn = $('#npcWarn'); if (warn) warn.onclick = () => { const r = eng.warnNpc(id); if (r.ok) { sfx('turn'); reopen(r.msg); } else { sfx('tab'); showToast(r.msg, 'info', 2200); } };
    }, 0);
  };
  paint(speech);
  state.sheetDirty = true;
}

// ------------------------------------------------------------------ input: map clicks
function viewportPoint(e) {
  const r = ui.viewport.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * state.renderer.w, y: (e.clientY - r.top) / r.height * state.renderer.h };
}
function onViewportPointerDown(e) {
  if (!state.engine || !state.renderer || state.modalOpen || state.engine.s.ending) return;
  // 点击任何按钮/UI 控件时绝不穿透到地图格子。
  if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea, [role="button"], .map-zoom-tools, .joystick, .map-btn, .sheet, .hud')) return;
  e.preventDefault();
  try { ui.viewport.setPointerCapture(e.pointerId); } catch (err) { /* optionally unsupported */ }
  const p = viewportPoint(e); state.pointers.set(e.pointerId, { x: p.x, y: p.y, travel: 0 });
  // v2.4：固定 57% 自由视野，单指/鼠标只做拖动平移或点击移动，不再有双指缩放。
  if (state.pointers.size === 1) { state.pointerMode = 'tap'; state.pinch = null; state.dragTravel = 0; }
  else state.pointerMode = 'ignore';
}
function onViewportPointerMove(e) {
  const rec = state.pointers.get(e.pointerId); if (!rec || !state.renderer || !state.engine) return;
  e.preventDefault();
  const p = viewportPoint(e), ren = state.renderer; const oldX = rec.x, oldY = rec.y; rec.x = p.x; rec.y = p.y;
  if (state.pointerMode === 'ignore' || state.pointerMode === 'cooldown') return;
  const dx = p.x - oldX, dy = p.y - oldY; rec.travel += Math.abs(dx) + Math.abs(dy); state.dragTravel += Math.abs(dx) + Math.abs(dy);
  if (state.pointerMode === 'tap') { if (state.dragTravel > 6) state.pointerMode = 'pan'; else return; }
  if (state.pointerMode === 'pan') ren.panBy(dx, dy);
}
function onViewportPointerUp(e) {
  const rec = state.pointers.get(e.pointerId); if (!rec) return;
  state.pointers.delete(e.pointerId);
  if (state.pointers.size === 0) {
    if (state.pointerMode === 'tap' && rec.travel < 9 && state.engine && !state.modalOpen) { if (!state.engine.s.ending) handleMapTap({ x: rec.x, y: rec.y }); }
    state.pointerMode = 'idle';
  }
}
function onViewportWheel(e) {
  // 固定视野：滚轮不再缩放，只阻止页面滚动。
  if (!state.engine || !state.renderer || state.modalOpen || state.screen !== 'game') return;
  e.preventDefault();
}

function moveByDirection(dir) {
  const eng = state.engine, ren = state.renderer; if (!eng || !ren || eng.s.ending || state.modalOpen) return;
  const p = eng.s.player;
  const dv = { up: [-1, -1], down: [1, 1], left: [-1, 1], right: [1, -1] }[dir]; if (!dv) return;
  let t = nearestWalkable(p.x + dv[0], p.y + dv[1], p), tries = [[dv[0], dv[1]], [dv[0], 0], [0, dv[1]], [dv[0] * .7, dv[1] * .7]];
  if (Math.hypot(t.x - p.x, t.y - p.y) < .3) {
    for (const [ax, ay] of tries.slice(1)) { const q = nearestWalkable(p.x + ax, p.y + ay, p); if (isWalkable(p.x + ax, p.y + ay) && Math.hypot(q.x - p.x, q.y - p.y) > .3) { t = q; break; } }
  }
  if (Math.hypot(t.x - p.x, t.y - p.y) < .25) { sfx('tab'); showToast(dir === 'up' || dir === 'down' ? '前方被建筑挡住了，换个方向试试。' : '侧前方被建筑挡住了，绕一步吧。', 'info', 1400); return; }
  eng.setDestination(t.x, t.y, null); sfx('tab');
}
function bindJoystick() {
  const joy = $('#joystick'), knob = $('#joyKnob'); if (!joy || !knob) return;
  let active = false, lastDir = null, timer = null;
  const directionAt = (e) => {
    const r = joy.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    if (Math.hypot(dx, dy) < .09) return null;
    return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  };
  const moveKnob = (e) => {
    const r = joy.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), len = Math.hypot(dx, dy) || 1, maxR = 60, k = Math.min(1, maxR / len);
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  };
  const stop = () => { if (!active) return; active = false; lastDir = null; clearInterval(timer); knob.style.transform = 'translate(0px,0px)'; state.joyMovedAt = performance.now(); };
  joy.addEventListener('pointerdown', e => {
    if (state.modalOpen) return; e.preventDefault(); active = true; try { joy.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    lastDir = directionAt(e); if (lastDir) moveByDirection(lastDir); moveKnob(e);
    clearInterval(timer); timer = setInterval(() => { if (active && lastDir && !state.modalOpen) moveByDirection(lastDir); }, 440);
  });
  joy.addEventListener('pointermove', e => { if (!active) return; moveKnob(e); const d = directionAt(e); if (d && d !== lastDir) { lastDir = d; moveByDirection(d); } });
  joy.addEventListener('pointerup', stop); joy.addEventListener('pointercancel', stop); joy.addEventListener('lostpointercapture', stop);
  window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop); window.addEventListener('blur', stop);
  $$('#joystick [data-move]').forEach(b => b.addEventListener('click', () => { if (performance.now() - (state.joyMovedAt || 0) < 420) return; moveByDirection(b.dataset.move); }));
}
function handleMapTap(pt) {
  const eng = state.engine, ren = state.renderer; if (!eng || !ren || eng.s.ending) return;
  // 1) 站点浮标
  let hitSite = null;
  for (const h of ren.siteHits) { if (Math.abs(pt.x - h.x) <= h.w / 2 + 5 && Math.abs(pt.y - h.y) <= h.h / 2 + 6) { if (!hitSite || Math.hypot(pt.x - h.x, pt.y - h.y) < Math.hypot(pt.x - hitSite.x, pt.y - hitSite.y)) hitSite = h; } }
  if (hitSite) {
    // 打开站点资料卡，确认后会自动走近并搜寻。
    sfx('tab'); openSiteInfo(hitSite.id); return;
  }
  // 2) 角色命中（基于当前帧屏幕位置）
  let hitActor = null, bd = 34;
  for (const a of ren.lastActors || []) {
    if (!a.alive) continue;
    const d = Math.hypot(pt.x - a.sx, pt.y - (a.sy - a.height * .48));
    if (d < bd) { bd = d; hitActor = a; }
  }
  if (hitActor) {
    if (hitActor.isPlayer) { switchTab('profile'); state.sheetCollapsed = false; ui.sheet.classList.remove('collapsed'); ui.app.classList.remove('sheet-collapsed'); ui.btnSheetToggle.textContent = '收起'; requestAnimationFrame(resizeStage); sfx('tab'); return; }
    if (hitActor.npc) { sfx('select'); openNpcModal(hitActor.npc.id, true); return; }
  }
  // 3) 地面：寻路。
  const tile = ren.screenToTile(pt.x, pt.y);
  if (tile.x < 0 || tile.y < 0 || tile.x > WORLD.cols || tile.y > WORLD.rows) return;
  if (eng.s.now < (eng.s.player.rootedUntil || 0)) { showToast('根系缠绕中：梦境放映的 4 小时内无法移动，但精神已经恢复。', 'info', 2200); return; }
  const ok = eng.setDestination(tile.x, tile.y, null);
  if (ok) { sfx('tab'); const p = eng.s.player; if (state.renderer) state.renderer.addSpark(nearestWalkable(tile.x, tile.y, p).x, nearestWalkable(tile.x, tile.y, p).y, '#a7e3dd', 5); }
}

// ------------------------------------------------------------------ sheet tabs
function switchTab(tab) {
  state.sheetTab = tab;
  $$('button[data-tab]', ui.tabs).forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  ui.tabProfile.classList.toggle('hide', tab !== 'profile'); ui.tabAction.classList.toggle('hide', tab !== 'action'); ui.tabLog.classList.toggle('hide', tab !== 'log');
  renderActiveTab(true);
}
function toggleSheet() {
  state.sheetCollapsed = !state.sheetCollapsed;
  ui.sheet.classList.toggle('collapsed', state.sheetCollapsed);
  ui.btnSheetToggle.textContent = state.sheetCollapsed ? '展开' : '收起';
  ui.app.classList.toggle('sheet-collapsed', state.sheetCollapsed);
  requestAnimationFrame(resizeStage);
}
function renderAllTabs(forceLog = false) {
  if (forceLog) state.lastLogCount = -1;
  renderProfile(); renderAction(); renderLogIfNeeded(); state.sheetDirty = false;
}
function renderActiveTab(force = false) {
  const tab = state.sheetTab;
  const sc = ui.sheet.scrollTop;
  if (tab === 'profile') renderProfile(); else if (tab === 'action') renderAction(); else renderLogIfNeeded(force);
  state.sheetDirty = false; state.lastSheetRefresh = performance.now();
  if (!force) ui.sheet.scrollTop = Math.min(sc, ui.sheet.scrollHeight);
}
function clueProgressHtml(eng) {
  const z = eng.s.rZone, revealed = eng.rMapRevealed();
  const dots = Array.from({ length: WORLD.rClueNeed }, (_, i) => `<i class="${i < z.progress ? 'on' : ''}"></i>`).join('');
  const last = z.clues.length ? z.clues[z.clues.length - 1].text : '';
  const title = z.confirmed ? '已亲测 · 已在地图标出' : revealed ? '已定位 · 已在地图标出' : '未定位';
  const body = (revealed ? '三十条核素 R 线索相互印证，庇护区的边界已在地图上以青色虚线圈标出。雨滴在此折返，站在其中不会累积回溯。' : z.progress > 0 ? GENERIC_LINES.rZoneHint : GENERIC_LINES.rZoneNone) + ' ' + R_FAIL_RULE_TEXT;
  return `<div class="clue-card${revealed ? ' confirmed' : ''}"><div class="clue-head"><b>非对称核素 R · ${title}</b><div class="clue-dots">${dots}</div></div><p>${body}</p>${last ? `<div class="clue-latest">最新痕迹：${last}</div>` : ''}${!revealed && z.progress > 0 ? `<div class="clue-latest" style="color:#a9d8cf">线索进度 ${z.progress} / ${WORLD.rClueNeed}：达到 30 条后，庇护区域会直接显示在地图上。</div>` : ''}</div>`;
}

function qualityName(q) { return ({ orange: '彩', gold: '金', purple: '紫', blue: '蓝', green: '绿' })[q] || q; }
function qualityClass(q) { return 'cq-' + (['orange', 'gold', 'purple', 'blue', 'green'].includes(q) ? q : 'green'); }
function collectiblesProfileHtml(eng) {
  const s = eng.s, list = s.collectibles || [], counts = eng.collectibleCounts(), pts = eng.collectiblePoints();
  const badges = COLLECTIBLE_QUALITY_ORDER.map(q => `<span class="cq-badge ${qualityClass(q)}">${qualityName(q)} <b>${counts[q] || 0}</b></span>`).join('');
  const items = [...list].reverse().map(rec => { const q = COLLECTIBLE_QUALITIES[rec.quality] || COLLECTIBLE_QUALITIES.green; return `<div class="collectible-card ${qualityClass(rec.quality)}" title="${rec.name} · ${qualityName(rec.quality)}品质 · ${q.points}分"><span class="cc-icon"><img src="${rec.icon}" alt="${rec.name}" loading="lazy"></span><b>${rec.name}</b><small>${qualityName(rec.quality)} · ${q.points}分</small></div>`; }).join('');
  return `<div class="section-title collectible-title">收藏品 <small>共 ${list.length} 件 · 品质分 ${pts}（${eng.isEndless() ? `当前无尽倍率 ×${(1 + 0.03 * Math.max(0, Math.floor((s.now - s.startTime) / WORLD.dayMinutes))).toFixed(2)}（每存活1天+0.03）` : `结算×${eng.diff.id === 'finale' ? '2' : eng.diff.id === 'hard' ? '1.5' : '1'}难度倍率`}）</small></div><div class="collectible-badges">${badges}</div>${list.length ? `<div class="collectible-grid">${items}</div>` : `<div class="collectible-empty">尚未收藏到造物。每次成功搜寻必得 1 件（彩2% / 金8% / 紫20% / 蓝30% / 绿40%），事件也有概率获得。</div>`}`;
}
function openMegaEndingModal(d) {
  sfx('win'); if (ui.toastRoot) ui.toastRoot.innerHTML = ''; const list = (d.survivors || []).join('、');
  openModal(`<div class="modal-plain mega-modal"><p class="eyebrow gold">THE CRIMSON VERDICT · CURTAIN</p><h3>赤雨裁定 · 终幕</h3><p class="mega-sub">好结局 · 黎明生还</p><p class="mega-desc">第四十八小时的最后一声雷响过后，深红雨云从第七码头的屋顶上缓缓溃散。雨滴不再逆流，天色由暗红褪回青白。审判没有带走所有人的名字——你们把彼此从雨幕里拉了回来。</p><p class="mega-desc">观测仪重新开始记录。本次赤雨裁定共献出 <b>${d.contributed || 0}</b> 把平衡伞，共享庇护一直撑到了最后一刻；终幕清点存活角色 <b>${d.survivorCount}</b> 位：</p><div class="mega-end-list">${lbEsc(list || '无')}</div><div class="mega-end-bonus">每位存活角色 +0.2 倍率 · 本局倍率 +${Number(d.bonus || 0).toFixed(1)}</div><p class="mega-desc" style="text-align:center;font-size:12px;color:#b9c9c2">该奖励已计入本局最终结算倍率；无尽模式下与「基础 1 + 存活天数 × 0.03」相加。</p><div class="modal-actions"><button class="modal-btn primary" data-close type="button">收下这份黎明</button></div></div>`, {});
}
function openMegaEventModal() {
  const eng = state.engine, s = eng && eng.s, m = s && s.megaEvent, st = s && s.storm; if (!eng || !m) return;
  if (ui.toastRoot) ui.toastRoot.innerHTML = '';
  if (!st || !st.mega || !(st.phase === 'warning' || st.phase === 'active')) { showToast('赤雨裁定当前不在可贡献阶段。', 'warn', 2400); return; }
  const p = s.player, inv = s.inventory; const avail = Math.max(0, inv.umbrella || 0); state.megaSel = Math.max(0, Math.min(avail, Number(state.megaSel) || 0));
  const phaseTxt = st.phase === 'warning' ? `距红雨降临 ${formatRemain(Math.max(0, st.startAt - s.now))}` : `红雨剩余 ${formatRemain(Math.max(0, st.endAt - s.now))}`;
  const ledger = (m.contributions || []).slice(-6).map(x => `<div>· ${lbEsc(x.name)} 献出 ${x.count} 把平衡伞${x.actor === 'player' ? '（你）' : ''}</div>`).join('') || '<div>尚无同行者献出平衡伞。你可以成为第一个撑起共伞的人。</div>';
  const html = `<div class="modal-plain mega-modal"><p class="mega-sub">THE CRIMSON VERDICT · 异常暴雨</p><h3>赤雨裁定</h3><p class="eyebrow gold" style="margin:5px 0 8px">${phaseTxt}</p><p class="mega-desc">观测仪捕获到一种前所未见的深红暴雨。它覆盖整座街区、以更快的速度移动，并将持续固定 48 小时；此次红雨没有任何不落雨的区域，核素 R 庇护同样失效。雨幕存续期间，所有角色的主动技能失效，全员体力、精神与健康消耗加快；但搜寻、事件与补给点仍可正常进行。</p><div class="mega-grid"><div><b>${Math.floor((st.startAt - s.now) / 60)}h</b><span>${st.phase === 'warning' ? '距红雨降临' : '已进入红雨'}</span></div><div><b>48h</b><span>固定持续时间</span></div><div><b>${st.radius.toFixed(0)} 格</b><span>深红雨幕半径</span></div><div><b>${formatRemain(Math.max(0, m.poolMin || 0))}</b><span>共享庇护余量</span></div></div><div class="mega-contrib"><h4>赤雨共伞 · 献出平衡伞</h4><p>每献出 1 把平衡伞，共享庇护池固定增加 1 小时；这一小时不受暴雨强度、任何技能或角色效果影响。所有身处红雨中的角色共同分享这份庇护。共享庇护耗尽后，未贡献的平衡伞仍归个人所有，可自行开启（每把同样固定抵挡 1 小时，仅保护自己）。只要裁定仍在预警或红雨阶段，你随时可以继续献伞；期间搜寻到的平衡伞也可自由决定是否贡献。</p><div class="mega-stepper"><button type="button" id="megaMinus" ${state.megaSel <= 0 ? 'disabled' : ''} aria-label="减少贡献数量">−</button><b id="megaSelNum">${state.megaSel} 把</b><button type="button" id="megaPlus" ${state.megaSel >= avail ? 'disabled' : ''} aria-label="增加贡献数量">＋</button></div><div class="mega-btn-row"><button class="modal-btn primary" id="megaGive" type="button" ${state.megaSel < 1 ? 'disabled' : ''}>献出 ${state.megaSel} 把平衡伞</button></div><p style="text-align:center;font-size:12px;margin-top:7px">背包内可用平衡伞 <b>${avail}</b> 把 · 已献出 <b>${m.contributed}</b> 把 · 同行者共享同一庇护池</p><div class="mega-ledger"><b>共伞名录（最近献出）</b>${ledger}</div></div><div class="modal-actions"><button class="modal-btn" data-close type="button">返回观测</button></div></div>`;
  openModal(html, { onClose: () => { state.megaModalOpen = false; } }); state.megaModalOpen = true;
  const minus = $('#megaMinus'), plus = $('#megaPlus'), give = $('#megaGive'); if (minus) minus.onclick = () => { if (state.megaSel > 0) { state.megaSel--; openMegaEventModal(); } }; if (plus) plus.onclick = () => { if (state.megaSel < avail) { state.megaSel++; openMegaEventModal(); } };
  if (give) give.onclick = () => { const r = eng.contributeUmbrellas('player', state.megaSel); sfx(r.ok ? 'heal' : 'tab'); showToast(r.msg, r.ok ? 'good' : 'warn', 2600); if (r.ok) { state.megaSel = Math.min(1, eng.s.inventory.umbrella || 0); openMegaEventModal(); } updateHud(true); };
}
function openScoreDetail(eng) {
  const sc = eng.scoreBreakdown(), inv = sc.supplyCounts || {};
  const qRows = COLLECTIBLE_QUALITY_ORDER.map(q => { const n = sc.collectibleCounts[q] || 0; const meta = COLLECTIBLE_QUALITIES[q]; if (!n) return ''; return `<div class="sd-qrow ${qualityClass(q)}"><span class="sd-qname">${qualityName(q)}</span><span>${n} 件 × ${meta.points} 分</span><b>${n * meta.points}</b></div>`; }).join('') || `<div class="sd-empty">本局尚未获得收藏品（0 分）</div>`;
  const multTxt = Number(sc.mult.toFixed(3)); const aliveLine = sc.endless
    ? `<div class="score-line"><span>无尽模式 · 存活奖励</span><b>不设上限，不计存活人数</b><small>无尽模式不再以 30 天封顶，不计算存活角色人数 × 5 奖励；仅保留存活小时、剩余物资与收藏品品质分。</small></div>`
    : `<div class="score-line"><span>满30天存活奖励</span><b>${sc.fullSurvive ? `${sc.aliveChars} 人 × 5 = ${sc.aliveBonus}` : '未满30天，不计存活奖励'}</b><small>${sc.fullSurvive ? `完整存活角色 ${sc.aliveChars} 人（你 + 存活同伴 ${sc.aliveNpcs} 人）` : '提前结束/溶解/结失败均不计'}</small></div>`;
  const multLine = sc.endless ? `基础 1 + 存活 ${sc.survivedDays} 天 × 0.03 = ${(1 + 0.03 * sc.survivedDays).toFixed(2)}${sc.megaBonusMult ? ` + 赤雨裁定 ${sc.megaBonusMult.toFixed(1)}` : ''}` : `${eng.diff.name} ×${sc.baseMult}${sc.megaBonusMult ? ` + 赤雨裁定 ${sc.megaBonusMult.toFixed(1)}` : ''}`;
  openModal(`<div class="modal-plain score-detail"><p class="eyebrow gold">SCORE BREAKDOWN</p><h3>详细计分</h3><div class="score-formula">
    <div class="score-line"><span>存活小时</span><b>${sc.hours} × 20 = ${sc.hours * 20}</b></div>
    <div class="score-line"><span>剩余物资</span><b>${sc.supplies} × 8 = ${sc.supplies * 8}</b><small>食物 ${inv.food || 0} · 饮水 ${inv.water || 0} · 药剂 ${inv.medicine || 0} · 平衡伞 ${inv.umbrella || 0} · 霍夫曼结 ${inv.knot || 0}（每件都计入）</small></div>
    ${aliveLine}
    <div class="score-line score-collect-line"><span>收藏品品质分</span><b>${sc.collectiblePoints} 分</b><div class="sd-qlist">${qRows}</div></div>
    <div class="score-total"><span>基础合计</span><b>${sc.base}</b></div>
    <div class="score-total score-final"><span>× ${sc.endless ? '无尽倍率' : '难度倍率'}（${multLine} → ×${multTxt}）</span><b>${sc.score}</b></div>
  </div><div class="modal-actions"><button class="modal-btn primary" data-close>收起计分详情</button></div></div>`, {});
}
// ---- 主动技能特效（74 位角色各有独立配色/图形/粒子种子，重复释放不叠加） ----
const SKILL_FX_PALETTES = [['#ffe3a3', '#8fe8e0', '#2d6e78'], ['#ffb98c', '#ff7b7b', '#6b2638'], ['#b9a1ff', '#74b8ff', '#2a396d'], ['#a5f0b8', '#f6d886', '#265c4f'], ['#ffd1e6', '#b98cff', '#59346b'], ['#9ee8ff', '#6b9dff', '#223b6e'], ['#fff0ba', '#d2a65c', '#5b3c1f'], ['#ff9fbe', '#ffcd84', '#63304b']];
function hashStr(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function hexA(hex, a) { let h = (hex || '#9fe9e1').replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`; }
function skillEffectProfile(c) {
  const accent = c.accent || '#9fe9e1', h = hashStr(c.id + '|' + (c.active?.name || '')), extra = SKILL_FX_PALETTES[h % SKILL_FX_PALETTES.length];
  const palette = [accent, extra[0], extra[1], extra[2]];
  return { charId: c.id, charName: c.name, skillName: c.active?.name || '技能', accent, palette, style: h % 5, shape: h % 6, emblem: (h >>> 3) % 8, rings: 2 + (h % 3), count: 44 + (h % 24), dir: h % 2 ? 1 : -1, spin: 0.45 + (h % 7) * 0.11, seed: h };
}
function drawFxShape(ctx, shape, x, y, r, rot, color, alpha, glow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.strokeStyle = color; if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  if (shape === 0) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }
  else if (shape === 1) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .38 : r * 1.25; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  else if (shape === 2) { ctx.beginPath(); ctx.moveTo(0, -r * 1.4); ctx.quadraticCurveTo(r * 1.0, -r * .2, 0, r * 1.1); ctx.quadraticCurveTo(-r * 1.0, -r * .2, 0, -r * 1.4); ctx.fill(); }
  else if (shape === 3) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .42 : r * 1.2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, r * .22); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * .2, 0, Math.PI * 2); ctx.fill(); }
  else if (shape === 4) { ctx.beginPath(); ctx.ellipse(0, 0, r * .62, r * 1.3, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(0, -r * 1.25); ctx.lineTo(r * .75, 0); ctx.lineTo(0, r * 1.25); ctx.lineTo(-r * .75, 0); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function drawSkillEmblem(ctx, cx, cy, size, prof, fade, spin, t) {
  // 正式1.0：特效中央不再显示文字，改为每位角色稳定哈希得到的星盘/结绳/月相/叶脉等几何纹章。
  const pal = prof.palette, s = prof.emblem | 0;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(spin * .6); ctx.globalAlpha = fade; ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = pal[0]; ctx.shadowBlur = 22;
  const stroke = (color, w = 2.2) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); };
  const ring = (r, w = 2) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); stroke(hexA(pal[0], .88), w); };
  ring(size * 1.04, 2.4); ring(size * .72, 1.2);
  ctx.shadowBlur = 10; ctx.fillStyle = 'rgba(255,247,230,.95)'; ctx.strokeStyle = hexA(pal[1], .9);
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r0 = size * (i % 3 === 0 ? 1.1 : 1.16), r1 = size * 1.28; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.strokeStyle = hexA(pal[i % 2], .42); ctx.lineWidth = i % 3 === 0 ? 2 : 1; ctx.stroke(); }
  ctx.rotate(-spin * .25); // 内层纹章反向缓慢旋转，形成同心视差
  if (s === 0) { // 罗盘 / 星芒
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = size * (i % 2 ? .2 : 1); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = hexA(pal[0], .55); ctx.fill(); stroke('#fff4dc', 2.2);
    ctx.beginPath(); ctx.arc(0, 0, size * .12, 0, Math.PI * 2); ctx.fillStyle = '#fff7e6'; ctx.fill();
  } else if (s === 1) { // 日冕 / 双环炽星
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -size * .26); ctx.quadraticCurveTo(size * .16, -size * .62, 0, -size * .94); ctx.quadraticCurveTo(-size * .16, -size * .62, 0, -size * .26); ctx.fillStyle = hexA(pal[i % 3], .2 + .06 * (i % 4)); ctx.fill(); stroke(hexA(pal[i % 3], .85), 1.6); ctx.restore(); }
    ctx.beginPath(); ctx.arc(0, 0, size * .34, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,244,220,.28)'; ctx.fill(); stroke('#fff4dc', 2.4);
  } else if (s === 2) { // 三相结 / 三叶环
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 - Math.PI / 2, ox = Math.cos(a) * size * .28, oy = Math.sin(a) * size * .28; ctx.beginPath(); ctx.arc(ox, oy, size * .52, 0, Math.PI * 2); stroke(hexA(pal[k % 3], .9), 2.4); }
    ctx.beginPath(); ctx.arc(0, 0, size * .17, 0, Math.PI * 2); ctx.fillStyle = '#fff4dc'; ctx.fill();
  } else if (s === 3) { // 月相 / 弦月
    ctx.beginPath(); ctx.arc(0, 0, size * .68, .35, Math.PI * 2 - .35); ctx.arc(size * .34, 0, size * .58, Math.PI * 2 - .92, .92, true); ctx.closePath(); ctx.fillStyle = hexA(pal[0], .62); ctx.fill(); stroke('#fff4dc', 2.6);
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .4; ctx.moveTo(Math.cos(a) * size * .86, Math.sin(a) * size * .86); ctx.lineTo(Math.cos(a) * size * .98, Math.sin(a) * size * .98); } stroke(hexA(pal[1], .8), 2);
  } else if (s === 4) { // 六瓣莲 / 叶脉
    for (let k = 0; k < 6; k++) { ctx.save(); ctx.rotate(k * Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(size * .5, -size * .34, 0, -size * .94); ctx.quadraticCurveTo(-size * .5, -size * .34, 0, 0); ctx.fillStyle = hexA(pal[k % 3], .16); ctx.fill(); stroke(hexA(pal[k % 2], .85), 1.8); ctx.restore(); }
    ctx.beginPath(); ctx.arc(0, 0, size * .16, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,246,225,.9)'; ctx.fill();
  } else if (s === 5) { // 双结 / 交错方环
    for (let k = 0; k < 2; k++) { ctx.save(); ctx.rotate(k * Math.PI / 4 + .2); ctx.beginPath(); ctx.rect(-size * .46, -size * .46, size * .92, size * .92); stroke(hexA(pal[k], .92), 2.6); ctx.restore(); }
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * size * .22, Math.sin(a) * size * .22); } ctx.closePath(); ctx.fillStyle = hexA('#fff4dc', .9); ctx.fill();
  } else if (s === 6) { // 沙漏 / 时隙
    ctx.beginPath(); ctx.moveTo(-size * .5, -size * .78); ctx.lineTo(size * .5, -size * .78); ctx.lineTo(-size * .5, size * .78); ctx.lineTo(size * .5, size * .78); ctx.closePath(); ctx.fillStyle = hexA(pal[1], .14); ctx.fill(); stroke('#fff4dc', 2.4);
    ctx.beginPath(); ctx.arc(0, -size * .42, size * .16, 0, Math.PI * 2); ctx.fillStyle = hexA(pal[0], .8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -size * .24); stroke(hexA(pal[0], .9), 2);
  } else { // 观测之眼 / 菱形瞳
    ctx.beginPath(); ctx.moveTo(-size, 0); ctx.quadraticCurveTo(0, -size * .72, size, 0); ctx.quadraticCurveTo(0, size * .72, -size, 0); ctx.closePath(); ctx.fillStyle = hexA(pal[0], .12); ctx.fill(); stroke('#fff4dc', 2.4);
    ctx.beginPath(); ctx.arc(0, 0, size * .34, 0, Math.PI * 2); stroke(hexA(pal[1], .95), 2);
    ctx.beginPath(); ctx.moveTo(0, -size * .2); ctx.lineTo(size * .14, 0); ctx.lineTo(0, size * .2); ctx.lineTo(-size * .14, 0); ctx.closePath(); ctx.fillStyle = '#fff7e6'; ctx.fill();
  }
  ctx.restore();
}
function playSkillEffect(c) {
  const cv = ui.skillFxCanvas; if (!cv || !c) return null;
  const pos = state.renderer && state.engine ? state.renderer.tileToScreen(state.engine.s.player.x, state.engine.s.player.y) : null;
  const prof = skillEffectProfile(c); const token = {}; state.skillFxToken = token; state.lastSkillFx = { ...prof, startedAt: performance.now() };
  const app = ui.app; cv.width = Math.round(app.clientWidth || 1280); cv.height = Math.round(app.clientHeight || 720); const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
  const cx = W * .5, cy = H * .46, t0 = performance.now(), dur = 1550;
  let seed = prof.seed || 1; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const parts = Array.from({ length: prof.count }, (_, i) => ({ a: rnd() * Math.PI * 2, d: 0.16 + rnd() * .8, r: 2.2 + rnd() * 5.5, sp: .55 + rnd() * 1.2, sh: (prof.shape + i) % 6, rot: rnd() * 6.28, rise: (rnd() - .3) * 90 }));
  const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const frame = now => {
    if (state.skillFxToken !== token) return;
    const el = (now - t0) / 1000, p = Math.max(0, Math.min(1, el / (dur / 1000))), e = ease(p), fade = Math.max(0, 1 - p);
    ctx.clearRect(0, 0, W, H);
    const pal = prof.palette;
    // 柔光场
    let g = ctx.createRadialGradient(cx, cy, 10, cx, cy, W * (.32 + .18 * e)); g.addColorStop(0, hexA(pal[0], .21 * fade)); g.addColorStop(.35, hexA(pal[1], .12 * fade)); g.addColorStop(1, hexA(pal[2], 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // 光柱 / 弧形 / 星盘
    const rot = (prof.dir * el * prof.spin);
    ctx.save(); ctx.translate(cx, cy + 6); ctx.rotate(rot * .35);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + prof.seed % 7 * .31; const r0 = 72 + e * 54, r1 = Math.min(W, H) * (.34 + .13 * e); const grd = ctx.createLinearGradient(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1); grd.addColorStop(0, hexA(pal[i % 3], .45 * fade)); grd.addColorStop(1, hexA(pal[(i + 1) % 3], 0)); ctx.strokeStyle = grd; ctx.lineWidth = 3 + (i % 3) * 2.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
    ctx.restore();
    // 多重扩散环
    for (let k = 0; k < prof.rings + 2; k++) { const rr = 46 + e * (150 + k * 68) + k * 12; const al = Math.max(0, (1 - p) * (.7 - k * .11)); if (al <= 0) continue; ctx.strokeStyle = hexA(pal[k % 3], al); ctx.lineWidth = k === 0 ? 2.8 : 1 + (k % 2) * .7; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke(); }
    // 旋转符阵
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); const sigR = 103 + Math.sin(el * 9) * 4 + e * 20; ctx.strokeStyle = hexA(pal[0], .55 * fade); ctx.lineWidth = 1.4; ctx.setLineDash([4, 12, 18, 9]); ctx.beginPath(); ctx.arc(0, 0, sigR, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; drawFxShape(ctx, prof.shape, Math.cos(a) * sigR, Math.sin(a) * sigR, 4 + (i % 3), a + rot, pal[i % 3], .8 * fade, 8); } ctx.restore();
    // 风格 0/1/2/3/4：星轨 / 螺旋光带 / 花瓣 / 星座连线 / 上升雨柱
    if (prof.style === 1) { for (let s = -1; s <= 1; s += 2) { ctx.strokeStyle = hexA(pal[s < 0 ? 1 : 0], .5 * fade); ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 44; i++) { const tt = i / 44, ang = tt * Math.PI * 2.2 + rot * 1.3 + (s < 0 ? Math.PI : 0), rr = 24 + tt * 190 * (.5 + .5 * e); const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * .62 + s * 22; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); } }
    else if (prof.style === 2) { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + rot * .8, rr = 38 + e * (90 + (i % 5) * 28); ctx.save(); ctx.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .78); ctx.rotate(a + rot); ctx.globalAlpha = .32 * fade; ctx.fillStyle = hexA(pal[i % 3], .8); ctx.beginPath(); ctx.ellipse(0, 0, 9 + (i % 4) * 2, 3.5 + (i % 3), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }
    else if (prof.style === 3) { ctx.strokeStyle = hexA(pal[1], .35 * fade); ctx.lineWidth = 1; for (let i = 0; i < 9; i++) { const p1 = parts[i], a1 = p1.a + rot * .2, r1 = 46 + e * p1.d * 180; const p2 = parts[(i + 3) % 9], a2 = p2.a + rot * .2, r2 = 46 + e * p2.d * 170; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1 * .8); ctx.lineTo(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2 * .8); ctx.stroke(); } }
    else if (prof.style === 4) { for (let i = 0; i < 13; i++) { const xx = cx + (i - 6) * 38 + (prof.seed % 11) * 3; const grd = ctx.createLinearGradient(0, cy + 140, 0, cy - 200); grd.addColorStop(0, hexA(pal[i % 3], 0)); grd.addColorStop(.5, hexA(pal[i % 3], .25 * fade)); grd.addColorStop(1, hexA(pal[(i + 1) % 3], 0)); ctx.strokeStyle = grd; ctx.lineWidth = 2 + (i % 4) * 2; ctx.beginPath(); ctx.moveTo(xx, cy + 140); ctx.lineTo(xx + Math.sin(el * 4 + i) * 18, cy - 190 - e * 60); ctx.stroke(); } }
    // 粒子
    for (const q of parts) { const rr = 16 + e * (q.d * Math.min(W, H) * .48); const ang = q.a + rot * .32 + p * .25 * prof.dir; const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * .82 - q.rise * e; const al = Math.max(0, Math.sin(Math.min(1, p * 1.25) * Math.PI)) * (.55 + .45 * q.sp / 1.8); drawFxShape(ctx, q.sh, x, y, q.r * (.5 + .7 * (1 - p)), q.rot + el * 2.2 * prof.dir + rot, pal[Math.round((q.a * 10 + prof.seed) % prof.palette.length) % 3], al, 12); }
    ctx.restore();
    // 中心字符徽记与心光
    const midA = Math.sin(Math.min(1, p * 1.15) * Math.PI); ctx.save(); ctx.globalAlpha = Math.max(0, midA);
    let mg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 86); mg.addColorStop(0, hexA('#ffffff', .9)); mg.addColorStop(.28, hexA(pal[0], .74)); mg.addColorStop(.62, hexA(pal[1], .24)); mg.addColorStop(1, hexA(pal[2], 0)); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(cx, cy, 86 + e * 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexA(pal[0], .85); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, 56 + e * 12, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 68 + e * 12, 0.2 + rot, 0.2 + rot + Math.PI * 1.35); ctx.stroke();
    ctx.save(); drawSkillEmblem(ctx, cx, cy - 2, 52 + Math.min(14, e * 10), prof, Math.max(.25, fade), el * prof.spin * prof.dir, el); ctx.restore();
    ctx.shadowBlur = 10; ctx.font = '700 17px "Microsoft YaHei",sans-serif'; ctx.fillStyle = hexA(pal[0], .95); ctx.fillText(prof.charName + ' · 主动技能', cx, cy - 96);
    ctx.font = '900 30px "STZhongsong","SimSun",serif'; ctx.fillStyle = '#fff1d5'; ctx.fillText('「' + prof.skillName + '」', cx, cy + 106);
    ctx.restore();
    if (p < 1) requestAnimationFrame(frame); else { ctx.clearRect(0, 0, W, H); }
  };
  ctx.clearRect(0, 0, W, H); requestAnimationFrame(frame); return prof;
}
function renderDistressPanel(eng) {
  const el = ui.distressPanel; if (!el) return; const s = eng.s, p = s.player, inv = s.inventory;
  const asking = s.npcs.filter(n => n.status === 'alive' && n.helpNeeded && !n.helpDismissed).slice(0, 2);
  const pNeed = p.helpNeeded || null;
  const sig = JSON.stringify([pNeed, asking.map(n => [n.id, n.helpNeeded]), inv.food, inv.water, inv.medicine]);
  if (sig === state.lastDistressSig) return; state.lastDistressSig = sig;
  if (!asking.length && !pNeed) { el.classList.add('hide'); el.innerHTML = ''; return; }
  const needName = need => need === 'health' ? '健康' : need === 'stamina' ? '体力' : '精神';
  const needItem = need => need === 'health' ? '药剂' : need === 'stamina' ? '食物' : '饮水';
  const itemName = item => item === 'medicine' ? '药剂' : item === 'food' ? '食物' : '饮水';
  let html = '';
  if (pNeed) html += `<div class="distress-player"><b>◈ 求救信号已发出</b><span>你的${needName(pNeed)}耗尽，且没有${needItem(pNeed)}。每 4 小时可向所有存活同伴广播一次求救，每位同伴按信任独立决定是否回应。</span></div>`;
  for (const n of asking) {
    const c = CHAR_BY_ID[n.id], need = n.helpNeeded, item = need === 'health' ? 'medicine' : need === 'stamina' ? 'food' : 'water';
    const btn = `<button type="button" class="distress-btn" data-help-npc="${n.id}" data-item="${item}" ${inv[item] <= 0 ? 'disabled' : ''}>给${itemName(item)}（余${inv[item]}）</button>`;
    const desc = need === 'health' ? 'ta受了重伤，需要你分给一份药剂。' : need === 'stamina' ? 'ta没有食物了，需要你分给一份食物。' : 'ta没有饮水了，需要你分给一份饮水。';
    html += `<div class="distress-npc"><img src="assets/avatars/${n.id}.webp" alt=""><div class="distress-text"><b>${c.name} · ${needName(need)}耗尽，正在求救</b><span>${desc}</span></div><div class="distress-actions">${btn}<button type="button" class="distress-btn ghost" data-ignore-npc="${n.id}">稍后</button></div></div>`;
  }
  el.innerHTML = html; el.classList.remove('hide');
  $$('[data-help-npc]', el).forEach(b => { b.onclick = () => { const r = eng.giveNpcHelp(b.dataset.helpNpc, b.dataset.item); sfx(r.ok ? 'heal' : 'tab'); if (r.ok) { showToast(r.msg, 'good', 2800); if (state.renderer) { const n = s.npcs.find(q => q.id === b.dataset.helpNpc); if (n) state.renderer.addSpark(n.x, n.y, '#a8efc9', 16); } } else showToast(r.msg, 'warn', 2200); state.sheetDirty = true; state.lastLogCount = -1; updateHud(true); }; });
  $$('[data-ignore-npc]', el).forEach(b => { b.onclick = () => { eng.ignoreNpcHelp(b.dataset.ignoreNpc); state.lastDistressSig = ''; updateHud(true); }; });
}

function renderProfile() {
  const eng = state.engine; if (!eng) return; const s = eng.s, p = s.player, c = eng.ch, alive = s.npcs.filter(n => n.status === 'alive').length;
  const wet = Math.round(p.wetness), health = Math.round(p.health ?? 100), stamina = Math.round(p.stamina), morale = Math.round(p.morale);
  ui.tabProfile.innerHTML = `<div class="profile-top"><img class="profile-avatar" src="assets/avatars/${c.id}.webp" alt="${c.name}"><div class="profile-intro"><h3>${c.name}<small>${c.en.toUpperCase()}</small></h3><p>${c.role} · ${eng.diff.name}难度 · 幸存同伴 ${alive} / ${state.engine?.s.npcs.length || 23}</p></div></div><div class="status-grid"><div class="status-card wet"><div class="st-head"><span>回溯值</span><b>${wet}</b></div><div class="st-bar"><i style="width:${Math.min(100, wet)}%"></i></div></div><div class="status-card health"><div class="st-head"><span>健康</span><b>${health}</b></div><div class="st-bar"><i style="width:${health}%"></i></div></div><div class="status-card stamina"><div class="st-head"><span>体力</span><b>${stamina}</b></div><div class="st-bar"><i style="width:${stamina}%"></i></div></div><div class="status-card morale"><div class="st-head"><span>精神</span><b>${morale}</b></div><div class="st-bar"><i style="width:${morale}%"></i></div></div></div><p class="profile-quote">${c.quote}</p><div class="section-title">随身技能 <small>${p.activeSkill === c.id && s.now < p.buffUntil ? '技能持续中 · 剩余效果见快捷栏' : '按左下快捷键或点击技能'} </small></div><div class="skill-inline"><div><b>主动 · ${c.active.name}</b><p>${c.active.summary}</p></div><div><b>被动 · ${c.passive.name}</b><p>${c.passive.summary}</p></div></div><div class="section-title">非对称核素 R 调查 <small>线索 ${s.rZone.progress} / ${WORLD.rClueNeed}</small></div>${clueProgressHtml(eng)}<div class="section-title">随身护具 <small>背包物资会随搜寻与事件变化</small></div><div class="skill-inline"><div><b>平衡伞 × ${s.inventory.umbrella} / 3${p.umbrellaOpen && p.umbrellaGuardMin > 0 ? `（已展开 · 余 ${formatRemain(p.umbrellaGuardMin)}）` : ''}</b><p>每把只能抵挡 4 小时暴雨；当前强度 ${Math.round(eng.stormIntensity() * 100)}% 会削减庇护，至多削减 60%（下一把约 ${Math.floor(eng.umbrellaEffectiveMinutes() / 60)} 小时 ${Math.round(eng.umbrellaEffectiveMinutes() % 60)} 分）。雨中回溯达到 55 且无庇护时自动展开下一把。</p></div><div><b>霍夫曼结 × ${s.inventory.knot} / 1</b><p>上限 1 枚，只能在暴雨中且没有其他庇护时尝试。当前生还率 ${eng.knotChance() < .01 ? (eng.knotChance() * 100).toFixed(2) : (eng.knotChance() * 100).toFixed(1)}%，失败立即溶解。</p></div></div>`;
  ui.tabProfile.innerHTML += collectiblesProfileHtml(eng);
}
function nearestReadySite(eng) {
  // 官方1.0：行动页「最近的补给点」只显示当前一定可以搜寻的站点，绝不再显示冷却中/不可搜的点。
  const p = eng.s.player; let best = null, bd = 1e9;
  for (const site of SITE_DATA) {
    const st = eng.siteState(site.id); if (st.nextReadyAt > eng.s.now) continue;
    const c = siteCenter(site), d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bd) { bd = d; best = { site, st, d, ready: true }; }
  }
  return best;
}
function renderAction() {
  const eng = state.engine; if (!eng) return; const s = eng.s, inv = s.inventory, p = s.player;
  const near = nearestReadySite(eng);
  const nearReady = near && near.ready;
  const alive = s.npcs.filter(n => n.status === 'alive').length;
  const rz = s.rZone, rzNeed = rz.progress >= WORLD.rClueNeed, rzLast = rz.clues.length ? rz.clues[rz.clues.length - 1].text : '';
  const rzSmall = (rz.confirmed || eng.rMapRevealed() ? '地图青色虚线内：雨滴折返，站在其中不会累积回溯。' : rzNeed ? '三十条线索已交叉验证，庇护区域已在地图上标出。' : '每局随机出现的一小块固定区域。达到 30 条核素 R 线索后，地图会显示庇护区域。') + ' ' + R_FAIL_RULE_TEXT;
  ui.tabAction.innerHTML = `<div class="section-title">补充状态 <small>会消耗相应物资</small></div><div class="action-grid"><button class="act-btn" data-consume="food" type="button" ${inv.food <= 0 ? 'disabled' : ''}><i class="act-ico food" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V8"/><path d="M12 10C8.5 9.5 6 7.6 5 4c3.4.2 5.8 1.7 7 4.6C13.2 5.7 15.6 4.2 19 4c-1 3.6-3.5 5.5-7 6"/><path d="M12 15c-3 0-5.2-1.2-6.3-3.8 2.8-.2 5 .8 6.3 2.8 1.3-2 3.5-3 6.3-2.8C17.2 13.8 15 15 12 15z"/></svg></i><b>吃食物</b><small>余 ${inv.food} · 体力+16</small></button><button class="act-btn" data-consume="water" type="button" ${inv.water <= 0 ? 'disabled' : ''}><i class="act-ico water" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8c3 3.9 5.8 6.9 5.8 10.7a5.8 5.8 0 0 1-11.6 0C6.2 9.7 9 6.7 12 2.8z"/></svg></i><b>喝饮水</b><small>余 ${inv.water} · 体力+8、精神+6</small></button><button class="act-btn" data-consume="medicine" type="button" ${inv.medicine <= 0 ? 'disabled' : ''}><i class="act-ico med" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.3 3h5.4v6.3H21v5.4h-6.3V21H9.3v-6.3H3V9.3h6.3z"/></svg></i><b>用点药剂</b><small>余 ${inv.medicine} · 健康+24</small></button></div><div class="section-title">最近的补给点 <small>${near ? `距离 ${near.d.toFixed(1)} 格` : ''}</small></div>${near ? `<div class="nearby-card"><div class="nv-ico">${near.site.mark}</div><div class="nv-body"><b>${near.site.name}</b><small>${near.site.subtitle} · 现在可搜寻</small></div><button id="actGoNear" type="button">搜寻</button></div>` : `<div class="nearby-card"><div class="nv-ico" style="background:rgba(15,43,50,.9);color:#9ebcb5">…</div><div class="nv-body"><b>暂时没有可搜寻的补给点</b><small>所有补给点都在冷却中。稍等片刻，或查看地图上的金色站点。</small></div></div>`}<div class="section-title">街区状况 <small>地图点击任意地点可自动前往</small></div><div class="nearby-card"><div class="nv-ico" style="background:radial-gradient(circle at 35% 30%,#b9e4dd,#4d8e98);color:#102f34">R</div><div class="nv-body"><b>核素 R 庇护区 · ${s.rZone.confirmed ? '已确认' : `线索 ${s.rZone.progress} / ${WORLD.rClueNeed}`}</b><small>${rzSmall}</small></div></div><div class="section-title">身边的同伴 <small>${alive} / ${state.engine?.s.npcs.length || 23} 仍在世</small></div>${npcMiniList(eng)}`;
  $$('[data-consume]', ui.tabAction).forEach(b => b.onclick = () => handleConsume(b.dataset.consume));
  const go = $('#actGoNear'); if (go) go.onclick = () => { if (!near || !near.ready) return; if (near.d <= 3.8) trySearch(near.site.id, false); else { eng.setDestination(siteCenter(near.site).x, siteCenter(near.site).y, { type: 'site', id: near.site.id }); showToast(`正在前往【${near.site.short}】……`, 'info', 1500); } };
  $$('[data-npc-open]', ui.tabAction).forEach(b => b.onclick = () => openNpcModal(b.dataset.npcOpen, true));
}
function npcMiniList(eng) {
  const near = eng.nearestAliveNpc();
  if (!near) return `<div class="nearby-card"><div class="nv-body"><b>街区里已经没有同伴的身影。</b><small>雨幕带走了他们。请记住这些名字。</small></div></div>`;
  const c = CHAR_BY_ID[near.id], d = Math.hypot(near.x - eng.s.player.x, near.y - eng.s.player.y);
  return `<div class="nearby-card"><img src="assets/avatars/${c.id}.webp" alt="" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:1px solid #d1a971"><div class="nv-body"><b>${c.name}</b><small>${c.role} · 距离 ${d.toFixed(1)} 格 · 信任 ${near.trust}/100${near.rProtected ? ' · R 庇护中' : near.inStorm ? ` · 淋雨中 ${Math.round(near.wetness)}%` : ''} · 健康${Math.round(near.health ?? 100)} 体力${Math.round(near.stamina ?? 80)} 精神${Math.round(near.morale ?? 80)}${near.helpNeeded ? ' · 求救中' : ''}</small></div><button data-npc-open="${near.id}" type="button">交谈</button></div>`;
}
function renderLogIfNeeded(force = false) {
  const eng = state.engine; if (!eng) return; const logs = eng.s.logs;
  if (!force && state.lastLogCount === logs.length) return;
  state.lastLogCount = logs.length;
  ui.tabLog.innerHTML = logs.length ? `<div class="log-list">${logs.map(l => `<div class="log-item ${l.tone}"><div class="log-meta"><b>第 ${l.day} 日</b>${l.time}</div><div class="log-text">${l.text}</div></div>`).join('')}</div>` : `<div class="log-empty">雨声很大，还没有什么值得记下的。</div>`;
}

// ------------------------------------------------------------------ frame render
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(.08, Math.max(0, (ts - state.lastFrame) / 1000 || 0)); state.lastFrame = ts;
  // 加载进度平滑
  if (state.screen === 'loading') {
    state.loadShown += (state.loadProgress - state.loadShown) * Math.min(1, dt * 6 + .02);
    const pct = Math.round(Math.max(0, Math.min(1, state.loadShown)) * 100);
    if (ui.loadBarFill) ui.loadBarFill.style.width = pct + '%'; if (ui.loadPct) ui.loadPct.textContent = pct + '%';
    return;
  }
  if (state.screen !== 'game' || !state.engine || !state.renderer) return;
  const eng = state.engine, s = eng.s, ren = state.renderer, stage = state.stage;
  eng.update(dt);
  ren.updateCamera(eng, dt); ren.updateParticles(dt);
  // 气泡寿命
  for (const b of state.bubbles) b.ttl -= dt; state.bubbles = state.bubbles.filter(b => b.ttl > 0);
  if (performance.now() >= state.nextBubbleAt && !eng.s.ending) {
    state.nextBubbleAt = performance.now() + 6200 + Math.random() * 6500;
    const alive = s.npcs.filter(n => n.status === 'alive');
    if (alive.length && Math.random() < .76) {
      const n = alive[Math.floor(Math.random() * alive.length)], c = CHAR_BY_ID[n.id];
      if (!n.fleeing) { const pool = (s.storm && s.storm.phase === 'warning') ? c.npc.warning : (s.storm && s.storm.phase === 'active') ? c.npc.storm : c.npc.calm.concat(c.npc.thoughts); const chatLine = n.chattingWith && CHAR_BY_ID[n.chattingWith] ? `“${CHAR_BY_ID[n.chattingWith].name}，你觉得下一场雨会落在哪边？”` : pick(pool); showBubble(n.id, Math.random() < .35 ? 'thought' : 'speech', chatLine, 4.4); }
    } else if (!s.storm) { const c = eng.ch; showBubble('player', 'thought', pick(c.npc.calm.concat(c.npc.thoughts)), 4.3); }
  }
  // 构建演员表
  const actorScale = 1;
  const PIECE_NPC_H = 76, PIECE_PLAYER_H = 80; // 固定 57% 视野下每个角色占一格：高约一格宽，底座投影≈一格宽
  const actors = [];
  for (const n of s.npcs) {
    if (n.status !== 'alive') continue;
    const p = ren.tileToScreen(n.x, n.y), c = CHAR_BY_ID[n.id];
    const walking = n.fleeing || !!n.scavengeTarget || !!n.wanderTarget || !!(n.path && n.path.length);
    const targetX = n.fleeTarget?.x ?? n.scavengeTarget?.x ?? n.wanderTarget?.x ?? (n.x + (n.moveDirX || 1));
    const bob = walking ? -Math.abs(Math.sin(ts / 95 + n.idlePhase)) * 3 : Math.sin(ts / 620 + n.idlePhase) * .8;
    const nProt = s.storm && s.storm.phase === 'active' ? eng.npcProtection(n) : 'outside';
    const umbrella = nProt === 'umbrella', megaUmbrella = nProt === 'megaUmbrella';
    const prot = !!(n.rProtected || (nProt !== 'none' && nProt !== 'outside'));
    actors.push({ id: n.id, name: c.name, isPlayer: false, alive: true, sx: p.x, sy: p.y + bob, height: PIECE_NPC_H * actorScale, scale: actorScale, anim: walking ? 'walk' : 'idle_room', flip: walking ? (targetX < n.x ? -1 : 1) : 1, npc: n, protected: prot, inStorm: n.inStorm && !prot, umbrella, megaUmbrella });
  }
  const pp = ren.tileToScreen(s.player.x, s.player.y);
  const prot = eng.playerProtection();
  const shield = s.player.umbrellaOpen || (s.player.wardLeft || 0) > 0 || (s.storm && s.storm.phase === 'active' && (prot === 'umbrella' || prot === 'skill' || prot === 'paper' || prot === 'ward' || prot === 'immune'));
  actors.push({ id: s.charId, name: eng.ch.name, isPlayer: true, alive: true, sx: pp.x, sy: pp.y + (s.player.moving ? -Math.abs(Math.sin(ts / 90)) * 2.5 : 0), height: PIECE_PLAYER_H * actorScale, scale: actorScale, anim: s.player.moving ? 'walk' : (s.freezeReal > 0 ? 'idle' : 'idle_room'), flip: (s.player.facing || 1), protected: shield || prot === 'r', inStorm: prot === 'none' && s.storm && s.storm.phase === 'active', shield });
  ren.lastActors = actors;
  // 淡出的溶解残影
  const spineItems = [];
  for (const a of actors) if (a.sx > -95 * actorScale && a.sx < ren.w + 95 * actorScale && a.sy > -45 && a.sy < ren.h + 170 * actorScale) spineItems.push({ id: a.id, x: a.sx, y: a.sy, height: a.height, anim: a.anim, flip: a.flip, alpha: 1, timeScale: a.anim === 'walk' ? -1 : 1 });
  for (const f of state.fading) {
    f.alpha -= dt * 1.15; const p = ren.tileToScreen(f.x, f.y);
    if (p.x > -100 && p.x < ren.w + 100 && p.y > -40 && p.y < ren.h + 180) spineItems.push({ id: f.id, x: p.x, y: p.y, height: f.height * actorScale, anim: f.anim, flip: 1, alpha: Math.max(0, f.alpha) });
  }
  state.fading = state.fading.filter(f => f.alpha > 0.02);
  ren.drawBase(eng);
  if (stage && stage.ready) {
    try { stage.render(dt, spineItems); } catch (e) { if (!state.stageRenderWarned) { console.warn('Spine render warning:', e); state.stageRenderWarned = true; } }
  }
  // 叠加层（名字、雨滴、粒子、气泡）：Spine 图的脚底与逻辑格点存在随缩放变化的留白，
  // 经验标定后把光环/名字/气泡统一贴到实际脚底与头顶，避免光环漂在角色中间或头顶。
  const overlayActors = actors.map(a => ({ ...a, sy: a.sy + 2 }));
  const bubbleViews = state.bubbles.map(b => {
    const a = overlayActors.find(x => x.id === (b.actorId === 'player' ? s.charId : b.actorId)); if (!a) return null;
    return { ...b, sx: a.sx, sy: a.sy, height: a.height, name: a.name };
  }).filter(Boolean);
  if (state.chessAtlas) drawFallbackTokens(ren, actors, dt);
  ren.drawOverlay(eng, overlayActors, dt, bubbleViews);
  // HUD 刷新（约 15 fps）
  if (ts - state.lastHud > 66) { updateHud(false); state.lastHud = ts; }
  if (state.sheetDirty && ts - state.lastSheetRefresh > 260) renderActiveTab(false);
  // 自动存档
  if (!eng.s.ending && ts - state.lastSave > 2600 && !state.modalOpen) saveNow();
  // 背景音乐状态
  if (s.storm && s.storm.phase === 'active') { const a = state.audio.storm; if (state.audioOn && a && a.paused) startStormLoop(); }
}
function drawFallbackTokens(ren, actors, dt) {
  // 高清模型精灵：画布后备分辨率随设备 DPR 提升（至少 2×，最高 3×），保持 1024×1440 的高清透明精灵按原始宽高比渲染。
  const cv = ui.spineCanvas; const dpr = Math.max(1, window.devicePixelRatio || 1); const ratio = Math.min(2.25, Math.max(1.25, dpr * 1.25));
  const W = Math.round(ren.w * ratio), H = Math.round(ren.h * ratio);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, ren.w, ren.h);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
  const ts = performance.now();
  for (const a of actors) {
    const img = state.chessImgs && state.chessImgs[a.id];
    const moving = a.anim === 'walk';
    const phase = ts / 92 + (a.npc ? (a.npc.idlePhase || 0) : 0);
    const bob = moving ? Math.abs(Math.sin(phase)) * 4.2 : Math.sin(ts / 520 + (a.npc ? (a.npc.idlePhase || 0) : 0)) * .8;
    const lean = moving ? Math.sin(phase) * .038 : 0;
    const direction = a.flip < 0 ? -1 : 1;
    ctx.save(); ctx.translate(a.sx, a.sy);
    // 棋子底座投影：移动时随步伐轻微伸缩
    const shW = a.height * (moving ? .38 + Math.abs(Math.sin(phase)) * .028 : .36), shH = a.height * .125;
    ctx.fillStyle = 'rgba(0,6,10,.46)'; ctx.beginPath(); ctx.ellipse(0, 1, shW, shH, 0, 0, Math.PI * 2); ctx.fill();
    const h = a.height * 1.62;
    const w = img && img.complete && img.naturalWidth ? h * (img.naturalWidth / img.naturalHeight) : a.height * .86;
    ctx.save(); ctx.rotate(lean);
    if (moving) ctx.scale(direction, 1); // 行走时朝行进方向转身；静止时保持正面展示
    if (img && img.complete && img.naturalWidth) ctx.drawImage(img, -w / 2, -h + a.height * .08 - bob, w, h);
    else { ctx.fillStyle = '#365b66'; ctx.beginPath(); ctx.ellipse(0, -a.height * .45 - bob, a.height * .2, a.height * .45, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    // 行走脚步光尘：让每一步都清晰可读
    if (moving) {
      const ph = ((phase % Math.PI) / Math.PI), aAlpha = .30 * (1 - ph);
      ctx.strokeStyle = `rgba(191,232,222,${aAlpha})`; ctx.lineWidth = 1.4; ctx.beginPath();
      ctx.ellipse(direction * 7 * Math.sin(phase), 1.5, a.height * (.14 + ph * .10), a.height * (.045 + ph * .025), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}

function updateHud(force) {
  const eng = state.engine; if (!eng) return; const s = eng.s, p = s.player, c = eng.ch, inv = s.inventory;
  const set = (el, txt) => { if (el && el.textContent !== txt) el.textContent = txt; };
  set(ui.dayLabel, s.endless ? `第 ${eng.day()} 天 · 无尽` : `第 ${eng.day()} / ${WORLD.days} 天`);
  const h = eng.hour(); const phase = h < 5 ? '深夜' : h < 8 ? '清晨' : h < 12 ? '上午' : h < 17 ? '午后' : h < 20 ? '黄昏' : '夜晚';
  set(ui.timeLabel, `${formatClock(s.now)} · ${phase}`);
  set(ui.resFood, String(inv.food)); set(ui.resWater, String(inv.water)); set(ui.resMedicine, String(inv.medicine));
  set(ui.resCollectibles, String((s.collectibles || []).length)); set(ui.resUmbrella, String(inv.umbrella)); set(ui.resKnot, String(inv.knot));
  const alive = s.npcs.filter(n => n.status === 'alive').length; set(ui.aliveNpc, String(alive));
  // 速度与暂停
  $$('button', ui.speedGroup).forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === s.speed));
  ui.btnMenu.textContent = s.paused ? '‹ 继续' : '‹ 暂停';
  // 暴雨横幅
  const st = s.storm;
  if (st) {
    const mega = !!st.mega;
    ui.stormBanner.classList.remove('hide'); ui.stormBanner.classList.toggle('warning', st.phase === 'warning'); ui.stormBanner.classList.toggle('active', st.phase === 'active'); ui.stormBanner.classList.toggle('mega', mega);
    if (st.phase === 'warning') {
      const left = Math.max(0, st.startAt - s.now);
      const danger = left <= 30;
      const inten = Math.round(eng.stormIntensity() * 100);
      if (mega) ui.stormBanner.innerHTML = `<span class="sb-icon" style="color:#ffb09b">⚠</span><div class="sb-text"><b class="sb-title mega">赤雨裁定 · 深红暴雨预警</b><span class="sb-sub">${formatRemain(left)}后降临 · 持续48小时 · 全图红雨(半径${st.radius.toFixed(0)}格) · 移动更快 · 核素R失效 · 主动技能失效</span></div><span class="sb-count" style="color:#ffb49e">剩 ${formatRemain(left)}</span>`;
      else ui.stormBanner.innerHTML = `<span class="sb-icon">${danger ? '⚠' : '◷'}</span><div class="sb-text"><b class="sb-title">暴雨预警 · 雨幕正在生成并移动</b><span class="sb-sub">强度 ${inten}% · 半径 ${st.radius.toFixed(1)} 格 · ${eng.inStorm(p.x, p.y, st) ? '你正在预警范围内！' : '请远离蓝色虚线圈'}</span></div><span class="sb-count">剩 ${formatRemain(left)}</span>`;
      ui.stormBanner.style.borderColor = mega ? '' : (danger ? 'rgba(255,132,113,.85)' : '');
    } else {
      const left = Math.max(0, st.endAt - s.now);
      const prot = eng.playerProtection();
      const insideTxt = eng.inStorm(p.x, p.y, st) ? (prot === 'none' ? '你正被暴雨淋到！' : prot === 'megaUmbrella' ? '共享庇护生效中' : prot === 'paper' ? '纸伞护盾抵挡中' : '庇护生效中') : '你不在雨圈内';
      const inten = Math.round(eng.stormIntensity() * 100), shieldTxt = Math.round(eng.umbrellaIntensityReduction() * 100);
      if (mega) { const pool = Math.max(0, s.megaEvent?.poolMin || 0); ui.stormBanner.innerHTML = `<span class="sb-icon" style="color:#ffb09b">☂</span><div class="sb-text"><b class="sb-title mega">赤雨裁定 · 深红暴雨持续中</b><span class="sb-sub">共享余 ${formatRemain(pool)} · 每把固定1小时 · 半径${st.radius.toFixed(0)}格 · ${insideTxt}</span></div><span class="sb-count" style="color:#ffb49e">剩 ${formatRemain(left)}</span>`; }
      else ui.stormBanner.innerHTML = `<span class="sb-icon">☂</span><div class="sb-text"><b class="sb-title">暴雨移动中 · 强度 ${inten}%</b><span class="sb-sub">强度越高雨声越大 · 你的伞庇护-${shieldTxt}%（上限60%） · 半径 ${st.radius.toFixed(1)} 格 · ${insideTxt}</span></div><span class="sb-count">剩 ${formatRemain(left)}</span>`;
    }
  } else if (eng.revealNext() && s.nextStormSpec) {
    ui.stormBanner.classList.remove('hide'); ui.stormBanner.classList.remove('active'); ui.stormBanner.classList.remove('warning'); ui.stormBanner.classList.remove('mega'); ui.stormBanner.classList.add('reveal');
    if (s.nextStormSpec.mega) ui.stormBanner.innerHTML = `<span class="sb-icon" style="color:#ff9b8c">◈</span><div class="sb-text"><b class="sb-title mega">赤雨裁定 · 演算落点</b><span class="sb-sub">半径 ${s.nextStormSpec.radius.toFixed(1)} 格；红雨覆盖整座街区，没有不落雨的区域。提前备好并献出平衡伞，准备共伞。</span></div><span class="sb-count" style="color:#ffb09d">剩 ${formatRemain(Math.max(0, s.nextStormAt - s.now))}</span>`;
    else ui.stormBanner.innerHTML = `<span class="sb-icon" style="color:#f2cf95">◈</span><div class="sb-text"><b class="sb-title" style="color:#f5dfb8">演算落点已标出</b><span class="sb-sub">下一次暴雨预计落在【${eng.areaLabel(s.nextStormSpec.center)}】附近 · 半径 ${s.nextStormSpec.radius.toFixed(1)} 格</span></div><span class="sb-count" style="color:#f2cf95">剩 ${formatRemain(Math.max(0, s.nextStormAt - s.now))}</span>`;
  } else { ui.stormBanner.classList.add('hide'); ui.stormBanner.className = 'storm-banner hide'; }
  ui.btnRecenter.classList.toggle('active', !!state.renderer?.follow);
  if (st && st.phase === 'active') applyStormAudio(eng.stormIntensity());
  // 回溯值 HUD
  const inRain = st && st.phase === 'active' && eng.inStorm(p.x, p.y, st), prot = eng.playerProtection();
  const megaShow = !!(eng.megaContext() && s.megaEvent);
  ui.wetnessHud.classList.toggle('mega-hud', megaShow);
  if (ui.megaEventBtn) { ui.megaEventBtn.classList.toggle('hide', !megaShow); ui.megaEventBtn.textContent = s.megaEvent && s.megaEvent.phase === 'ended' ? '终幕' : '赤雨'; }
  if (p.wetness > .5 || inRain || p.paperShieldLeft > 0 || (p.wardLeft || 0) > 0 || megaShow) {
    ui.wetnessHud.classList.remove('hide'); set(ui.wetNum, String(Math.round(p.wetness))); ui.wetFill.style.width = Math.max(0, Math.min(100, p.wetness)) + '%';
    let hint = '持续淋雨将溶解于雨幕'; let col = '#cba5a0';
    if (prot === 'megaUmbrella') { hint = `赤雨共享庇护 · 全体余 ${formatRemain(s.megaEvent?.poolMin || 0)} · 每把固定 1 小时`; col = '#ffc7b0'; } else if (prot === 'umbrella') { hint = st && st.mega ? `个人平衡伞 · 固定余 ${formatRemain(p.umbrellaGuardMin)} · 仅保护自己` : `平衡伞展开中 · 余 ${formatRemain(p.umbrellaGuardMin)} · 强度已削减庇护`; col = '#f0d7a2'; } else if (prot === 'r') { hint = '核素 R 保护区 · 雨滴在你头顶折返'; col = '#9cebdc'; } else if (prot === 'skill' || prot === 'immune') { hint = '技能庇护中 · 暴雨无法回溯你'; col = '#a9e8e2'; } else if (prot === 'ward') { hint = `发条护盾剩余 ${Math.ceil(p.wardLeft)} 点`; col = '#d6ecff'; } else if (prot === 'paper') { hint = `纸伞护盾剩余 ${Math.ceil(p.paperShieldLeft)} 点`; col = '#a9dcef'; } else if (p.umbrellaOpen && p.umbrellaGuardMin > 0 && !inRain) { hint = `平衡伞已展开 · 余 ${formatRemain(p.umbrellaGuardMin)} · 静候暴雨`; col = '#f0d7a2'; }
    if (megaShow && !inRain && hint === '持续淋雨将溶解于雨幕') { hint = s.megaEvent && s.megaEvent.phase === 'warning' ? '赤雨裁定预警中 · 点击右侧「赤雨」查看并贡献' : '赤雨裁定生效中 · 点击右侧「赤雨」查看裁定与贡献'; col = '#ffb49e'; }
    set(ui.wetHint, hint); ui.wetHint.style.color = col;
  } else ui.wetnessHud.classList.add('hide');
  // Buff 标签
  const chips = [];
  const remain = (until) => formatRemain(Math.max(0, until - s.now));
  if (eng.megaActive()) chips.push(['gold', '赤雨裁定 · 所有主动技能失效']);
  else if (p.activeSkill === s.charId && s.now < p.buffUntil) chips.push(['gold', (p.stormBuffCharges || 0) > 0 ? `${c.active.name} · 剩 ${p.stormBuffCharges} 场暴雨` : `${c.active.name} · 剩 ${remain(p.buffUntil)}`]);
  if ((p.wardLeft || 0) > 0) chips.push(['', `发条护盾 ${Math.ceil(p.wardLeft)}`]);
  if ((p.freeCasts || 0) > 0) chips.push(['gold', '幽灵引路 · 下次技能免冷却']);
  if ((p.etudeQueue || []).length) chips.push(['', `四重奏余音 ×${p.etudeQueue.length}`]);
  if ((p.decoyCharges || 0) > 0) chips.push(['gold', `林间替身 ×${p.decoyCharges}`]);
  if ((p.talkChargeLeft || 0) > 0) chips.push(['', `茶会回赠 ×${p.talkChargeLeft}`]);
  if ((p.freeConsumeLeft || 0) > 0) chips.push(['', `蘑菇宴 · 饮食免耗 ×${p.freeConsumeLeft}`]);
  if ((p.restockedSites || []).length && eng.activeData().visitRestock) chips.push(['', `骨笛回访 ${p.restockedSites.length}/24`]);
  if ((p.nextSearchBonus || 0) > 0) chips.push(['gold', `下一搜产出+${Math.round(p.nextSearchBonus * 100)}%`]);
  if ((p.freeConsumeLeft || 0) > 0 && s.now >= (p.freeConsumeUntil || 0)) p.freeConsumeLeft = 0;
  if (s.now < (p.rootedUntil || 0)) chips.push(['', `根系缠绕 · 无法移动 ${remain(p.rootedUntil)}`]);
  if ((p.knotStackBonus || 0) > 0) chips.push(['gold', `霍夫曼结成功率+${Math.round(p.knotStackBonus * 100)}%`]);
  if ((p.permSearch || 0) > 0) chips.push([`gold`, `老街顺风车 · 搜寻永久+${Math.round(p.permSearch * 100)}% / 精神消耗-${Math.round(p.permMoraleCut * 100)}%`]);
  if (p.firstWetShieldUntil > s.now) chips.push(['', `极夜守望 · 回溯累积-50%（剩 ${remain(p.firstWetShieldUntil)}）`]);
  if ((p.guaranteeEvents || 0) > 0) chips.push(['gold', `唯一读者 · 必遇事件 ×${p.guaranteeEvents}`]);
  if ((p.clueCharges || 0) > 0) chips.push(['', `必得线索 ×${p.clueCharges}`]);
  if ((p.afterSearchLeft || 0) > 0) chips.push(['gold', `搜寻余韵 ×${p.afterSearchLeft}`]);
  if ((p.medChargesLeft || 0) > 0) chips.push(['', `改良配方 · 强化药剂 ×${p.medChargesLeft}`]);
  if (p.searchFlat && p.searchFlat.count > 0) chips.push(['', `额外物资搜寻 ×${p.searchFlat.count}`]);
  if (p.searchExtra && p.searchExtra.left > 0) chips.push(['gold', `${c.active.name}加餐 ×${p.searchExtra.left}`]);
  if (p.umbrellaOpen && p.umbrellaGuardMin > 0 && !(st && st.mega)) chips.push(['gold', `平衡伞已展开 · 余 ${formatRemain(p.umbrellaGuardMin)} · 暴雨强度削减${Math.round((1 - p.umbrellaGuardTotal / 240) * 100)}%`]);
  if (p.umbrellaOpen && p.umbrellaGuardMin > 0 && st && st.mega) chips.push(['gold', `个人平衡伞 · 固定余 ${formatRemain(p.umbrellaGuardMin)} · 仅保护自己`]);
  if (s.megaEvent && (s.megaEvent.phase === 'warning' || s.megaEvent.phase === 'active')) chips.push(['gold', `赤雨共伞 · 已献 ${s.megaEvent.contributed} 把 · 共享余 ${formatRemain(s.megaEvent.poolMin || 0)}`]);
  if (st && st.phase === 'active') chips.push(['', `暴雨强度 ${Math.round(eng.stormIntensity() * 100)}% · 移动 ${eng.stormMoveSpeed().toFixed(2)} 格/秒`]);
  if (st && st.phase === 'active' && st.rDisabled && !st.mega) chips.push(['gold', '核素 R 庇护本场失效']);
  if (p.paperShieldLeft > 0) chips.push(['', `纸伞护盾 ${Math.ceil(p.paperShieldLeft)}`]);
  if (s.freezeReal > 0) chips.push(['', `时间凝滞 · ${s.freezeReal.toFixed(1)} 秒`]);
  if (p.doubleSearches > 0) chips.push(['gold', `双倍搜寻 ×${p.doubleSearches}`]);
  if (s.revealedAllUntil > 0) chips.push(['', `全体显露 · ${Math.ceil(s.revealedAllUntil)} 秒`]);
  if (s.drops && s.drops.length) chips.push(['gold', `摆渡遗物 ×${s.drops.length} · 走近自动拾取`]);
  // 正式1.0 体验修订：健康值 / 体力 / 精神状态标签
  const hp = Math.round(p.health ?? 100);
  if (hp < 65 || hp <= 0.01) { chips.push([hp < 35 ? 'gold' : '', `健康 ${hp}/100${hp < 65 ? ` · 移速-${Math.round((1 - eng.healthMoveFactor(p.health)) * 100)}% · 暴雨回溯累积+${Math.round((eng.healthWetMul(p.health) - 1) * 100)}%` : ''}`]); if (hp <= 0.01) chips.push(['gold', '重伤 · 需要一份药剂恢复健康']); }
  if (p.collapsed) chips.push(['gold', '力竭倒下 · 移速-88% · 体力恢复到 12 解除']);
  else if (p.stamina <= .01) chips.push(['gold', `体力耗尽 · 移速-45% · ${formatRemain(360 - (p.staminaZeroMin || 0))}后力竭倒下`]);
  else if (p.stamina < 20) chips.push(['', '精疲力竭 · 移速-22% · 快到极限']);
  else if (p.stamina < 45) chips.push(['', '体力偏低 · 移速-7%']);
  if (p.confused) chips.push(['gold', '行动错乱 · 会走错方向/搜空/拿错物品 · 精神≥15 解除']);
  else if (p.morale <= .01) chips.push(['gold', `精神耗尽 · ${formatRemain(360 - (p.moraleZeroMin || 0))}后行动错乱`]);
  else if (p.morale < 35) chips.push(['gold', `精神不稳 · ${p.morale < 25 ? '搜寻产出-20% · ' : ''}越低越可能失控攻击附近同伴`]);
  const chipHtml = chips.map(ch => `<span class="buff-chip ${ch[0]}">${ch[1]}</span>`).join('');
  if (ui.buffChips.innerHTML !== chipHtml) ui.buffChips.innerHTML = chipHtml;
  // 快捷按钮
  set(ui.skillQuickName, c.active.name);
  const cool = p.cooldownUntil - s.now;
  if (eng.megaActive()) { set(ui.skillQuickCd, '赤雨裁定 · 暂时失效'); ui.btnSkill.classList.add('cooling'); ui.btnSkill.classList.remove('ready'); }
  else if (cool > 0) { set(ui.skillQuickCd, `冷却 ${formatRemain(cool)}`); ui.btnSkill.classList.add('cooling'); ui.btnSkill.classList.remove('ready'); } else { set(ui.skillQuickCd, '就绪 · 点击释放'); ui.btnSkill.classList.remove('cooling'); ui.btnSkill.classList.add('ready'); }
  set(ui.umbrellaCount, String(inv.umbrella)); ui.btnUmbrella.classList.toggle('open', p.umbrellaOpen && p.umbrellaGuardMin > 0);
  set(ui.umbrellaQuick, p.umbrellaOpen && p.umbrellaGuardMin > 0 ? `已展开 · 余 ${formatRemain(p.umbrellaGuardMin)}` : inv.umbrella > 0 ? `每把4时 · 现${Math.floor(eng.umbrellaEffectiveMinutes() / 60)}时${Math.round(eng.umbrellaEffectiveMinutes() % 60)}分` : '已用完 · 搜寻中极其稀有');
  set(ui.knotCount, String(inv.knot));
  const knotPct = eng.knotChance() * 100; const knotSmall = ui.btnKnot.querySelector('small'); if (knotSmall) set(knotSmall, `暴雨中 · 生还 ${(knotPct < 1 ? knotPct.toFixed(2) : knotPct.toFixed(1))}%`);
  const canKnot = !!(st && st.phase === 'active' && eng.inStorm(p.x, p.y, st) && prot === 'none' && inv.knot > 0);
  ui.btnKnot.classList.toggle('ready-in-storm', canKnot);
  // 上下文按钮：优先最近可交互对象（3.8 格内）
  let target = null, bd = 3.85;
  for (const n of s.npcs) { if (n.status !== 'alive') continue; const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd) { bd = d; target = { type: 'npc', id: n.id, name: CHAR_BY_ID[n.id].name, trust: n.trust, d }; } }
  for (const site of SITE_DATA) { const sc = siteCenter(site), stt = eng.siteState(site.id), d = Math.hypot(sc.x - p.x, sc.y - p.y); if (d < bd) { bd = d; target = { type: 'site', id: site.id, name: site.short, ready: stt.nextReadyAt <= s.now, d, nextReadyAt: stt.nextReadyAt }; } }
  state.contextTarget = target;
  if (target) {
    ui.btnContext.classList.remove('disabled'); ui.btnContext.disabled = false;
    if (target.type === 'npc') { set(ui.contextTitle, `交谈 · ${target.name}`); set(ui.contextSub, `信任 ${target.trust} / 100 · 距离 ${target.d.toFixed(1)} 格`); }
    else if (target.ready) { set(ui.contextTitle, `搜寻 · ${target.name}`); set(ui.contextSub, `就在附近 · 点击清点物资`); }
    else { set(ui.contextTitle, `${target.name}（整理中）`); set(ui.contextSub, `约 ${Math.max(1, Math.ceil((target.nextReadyAt - s.now) / 60))} 小时后可再搜寻`); }
  } else { ui.btnContext.classList.add('disabled'); ui.btnContext.disabled = true; set(ui.contextTitle, '走近目标'); set(ui.contextSub, '点击小人或站点'); }
  // 星象 / 线索提示
  let zoneHintOn = false;
    if (!eng.rMapRevealed() && s.rZone.starHint && s.rZone.hintDir) { ui.zoneHint.classList.remove('hide'); set(ui.zoneHint, `✧ 星象提示方向：${s.rZone.hintDir}方 · 线索 ${s.rZone.progress}/${WORLD.rClueNeed}`); zoneHintOn = true; }
    else if (!eng.rMapRevealed() && s.rZone.hintDir) { ui.zoneHint.classList.remove('hide'); set(ui.zoneHint, `✧ 疑似方向：${s.rZone.hintDir}方（继续收集线索至 ${WORLD.rClueNeed} 条可在地图标出）`); zoneHintOn = true; }
  else ui.zoneHint.classList.add('hide');
  renderDistressPanel(eng);
  // 新手提示 chip
  if (performance.now() < state.tutorialChipUntil && !state.modalOpen && !s.storm && !zoneHintOn && p.wetness < .5) { ui.tutorialChip.classList.remove('hide'); set(ui.tutorialChip, '点击街道移动 · 拖动平移地图 · 点击站点或小人交互'); } else ui.tutorialChip.classList.add('hide');
}
function formatRemain(mins) { mins = Math.max(0, mins); if (mins >= 60) return `${Math.floor(mins / 60)}时${String(Math.floor(mins % 60)).padStart(2, '0')}分`; return `${Math.ceil(mins)}分`; }

// ------------------------------------------------------------------ ending
function showEnding(e) {
  const eng = state.engine; if (!eng || state.endingShown) return; state.endingShown = true; closeModal(true); stopStormLoop(); clearSave();
  ui.toastRoot.innerHTML = ''; state.skillFxToken = {}; if (ui.skillFxCanvas) ui.skillFxCanvas.getContext('2d').clearRect(0, 0, ui.skillFxCanvas.width, ui.skillFxCanvas.height);
  const s = eng.s, c = eng.ch, endless = !!s.endless, win = e.type === 'survived' && !endless, abandoned = e.type === 'abandoned';
  setScreen('ending'); const sec = $('#screen-ending'); sec.classList.toggle('win', win); sec.classList.toggle('lose', !win && !abandoned); sec.classList.toggle('abandoned', abandoned);
  ui.endingBg.style.backgroundImage = win ? `url('${ART.home}')` : `url('${ART.street}')`;
  ui.endingKicker.textContent = endless ? (abandoned ? '观测记录 · 无尽收卷' : '观测记录 · 无尽终幕') : win ? '观测记录 · 第三十日终章' : abandoned ? '观测记录 · 提前收卷' : '观测记录 · 雨中遗失页';
  ui.endingEmblem.textContent = endless ? '∞' : win ? '✦' : abandoned ? '✎' : '☂';
  ui.endingTitle.textContent = endless ? (abandoned ? '无尽观测 · 主动收卷' : `无尽观测 · 止于第 ${e.day} 日`) : win ? '第三十日的黎明' : abandoned ? '主动结束的观测' : '被雨幕抹去';
  ui.endingSub.textContent = endless ? `${c.name} · ${c.en} · 完整存活 ${Math.max(0, Math.floor((s.now - s.startTime) / WORLD.dayMinutes))} 天 · 终幕规则` : win ? `${c.name} · ${c.en} · 观测完成` : abandoned ? `${c.name} · ${c.en} · 于第 ${e.day} 日主动收卷` : `${c.name} · ${c.en} · 观测中断于第 ${e.day} 日`;
  let story = '';
  if (win) story = GENERIC_LINES.endingWin + `\n\n${c.name}站在天光里。\n${c.quote}`;
  else if (abandoned) story = `你把手记合上，主动结束了本次观测。\n\n第 ${e.day} 日，雨还在下。\n有些答案还没等到，但你已经决定把这一刻留给自己。\n\n${c.quote}`;
  else if (e.cause === 'knot') story = GENERIC_LINES.endingKnot + '\n\n' + GENERIC_LINES.endingLose.replace('{day}', e.day).replace('{stormArea}', e.area || '街区');
  else story = GENERIC_LINES.endingLose.replace('{day}', e.day).replace('{stormArea}', e.area || '街区');
  if (endless && !abandoned) story = '无尽观测在雨幕中落幕。\n\n' + story;
  ui.endingStory.textContent = story;
  const alive = s.npcs.filter(n => n.status === 'alive').length;
  const sc = eng.scoreBreakdown(); if (!s.endless) recordScore(sc.score); updateHomeRecords(); recordLeaderboardRun(eng, e);
  const stats = [
    [sc.score, '最终得分'],
    [`×${Number(sc.mult.toFixed(2))}`, sc.endless ? `无尽倍率${sc.megaBonusMult ? `（含赤雨+${sc.megaBonusMult.toFixed(1)}）` : ''}` : `难度倍率${sc.megaBonusMult ? `（含赤雨+${sc.megaBonusMult.toFixed(1)}）` : ''}`],
    [win ? 30 : (s.endless ? sc.survivedDays : Math.max(1, e.day - 1)), '存活天数'],
    [s.stats.storms + (s.storm ? 1 : 0), '经历暴雨'],
    [alive, '同伴幸存'],
    [s.npcs.length - alive, '被回溯的同伴'],
    [s.stats.searches, '搜寻次数'],
    [eng.rMapRevealed() ? (s.rZone.confirmed ? '已亲测 · 已标图' : '已定位 · 已标图') : `${s.rZone.progress}/${WORLD.rClueNeed} 未定位`, '核素 R 线索'],
    [s.stats.knotAttempts, '霍夫曼结尝试'],
    [s.stats.savedByUmbrella + s.stats.rProtected, '护具/庇护生效'],
  ];
  ui.endingStats.innerHTML = stats.map((x, i) => i === 1 ? `<div class="score-mult-tile"><b>${x[0]}</b><span>${x[1]}</span><button id="scoreInfoBtn" class="score-info-btn" type="button" aria-label="查看详细计分" title="查看详细计分">?</button></div>` : `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
  const sib = $('#scoreInfoBtn'); if (sib) { const openDetail = (e) => { if (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } if (state.modalOpen) return; sfx('open'); openScoreDetail(eng); }; sib.addEventListener('pointerdown', openDetail); sib.onclick = openDetail; }
  ui.endingEpitaph.textContent = win ? (s.stats.knotAttempts ? '“0.49% 不是零。你们证明了这件事。”——37' : '“只要还有一个人记得，第三十日就不是终点。”——乌尔里希') : '“暴雨会擦掉名字，但擦不掉有人曾为彼此停留过的那几秒。”';
  sfx(win ? 'win' : 'lose');
  startAudioIfAllowed();
  state.endingData = e; state.sheetDirty = true;
}

// ------------------------------------------------------------------ bindings
function initTouchGuards() {
  // 正式1.0：禁止长按按钮/文本时触发系统文字选择、拖拽或上下文菜单，抬起后按钮立即回到常态。
  const editable = t => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]'));
  document.addEventListener('contextmenu', e => { if (!editable(e.target)) e.preventDefault(); }, { capture: true });
  document.addEventListener('selectstart', e => { if (!editable(e.target)) e.preventDefault(); }, { capture: true });
  document.addEventListener('dragstart', e => { if (!editable(e.target)) e.preventDefault(); }, { capture: true });
  const release = e => { const b = e.target && e.target.closest && e.target.closest('button,.event-opt,.modal-btn,.btn,.act-btn,.quick,.map-btn,.roster-card,.diff-btn,.mp-track'); if (b) { if (document.activeElement === b) b.blur(); } };
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
  document.addEventListener('touchend', release, { capture: true, passive: true });
  document.addEventListener('touchcancel', release, { capture: true, passive: true });
  window.addEventListener('blur', () => { const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.blur(); });
}
function bindEvents() {
  initTouchGuards();
  ui.btnStart.addEventListener('click', () => { setupAudio(); startAudioIfAllowed(); sfx('open'); transitionTo(() => { setScreen('select'); renderSelect(true); }); });
  ui.btnContinue.addEventListener('click', () => { setupAudio(); startAudioIfAllowed(); sfx('open'); transitionTo(() => { continueRun(); }); });
  ui.btnHomeSound.addEventListener('click', e => { e.stopPropagation(); setupAudio(); toggleMusicPanel(); });
  if (ui.btnGameMusic) ui.btnGameMusic.addEventListener('click', e => { e.stopPropagation(); setupAudio(); toggleMusicPanel(); });
  ui.btnSelectBack.addEventListener('click', () => { sfx('click'); transitionTo(() => showHome()); });
  ui.btnEmbark.addEventListener('click', () => { setupAudio(); startAudioIfAllowed(); sfx('open'); const char = state.selectedChar, diff = state.selectedDiff; transitionTo(() => newRun(char, diff)); });
  ui.btnMenu.addEventListener('click', () => { if (!state.engine) return; if (state.engine.s.paused) openPauseMenu(); else if (!state.modalOpen) openPauseMenu(); });
  ui.speedGroup.addEventListener('click', e => { const b = e.target.closest('[data-speed]'); if (!b || !state.engine) return; state.engine.s.speed = Number(b.dataset.speed); sfx('tab'); updateHud(true); });
  $$('.res-chip[data-consume]').forEach(b => b.addEventListener('click', () => handleConsume(b.dataset.consume)));
  ui.tabs.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { switchTab(b.dataset.tab); sfx('tab'); } else if (e.target.closest('#btn-sheet-toggle')) { toggleSheet(); sfx('tab'); } });
  ui.btnSkill.addEventListener('click', handleUseSkill); ui.btnUmbrella.addEventListener('click', handleUseUmbrella); ui.btnKnot.addEventListener('click', handleKnot);
  ui.btnContext.addEventListener('click', () => { const t = state.contextTarget; if (!t) return; if (t.type === 'npc') openNpcModal(t.id, true); else trySearch(t.id, false); });
  ui.btnRecenter.addEventListener('click', () => { if (state.engine && state.renderer) { state.renderer.setFollow(state.engine); sfx('tab'); updateHud(true); } });
  if (ui.btnZoomIn) ui.btnZoomIn.addEventListener('click', () => {});
  if (ui.btnZoomOut) ui.btnZoomOut.addEventListener('click', () => {});
  const bindView = (sel, fn) => { const b = document.querySelector(sel); if (b) b.addEventListener('click', fn); };
  bindJoystick();
  ui.btnLegend.addEventListener('click', () => { sfx('open'); showLegend(); });
  ui.viewport.addEventListener('pointerdown', onViewportPointerDown);
  ui.viewport.addEventListener('pointermove', onViewportPointerMove);
  ui.viewport.addEventListener('pointerup', onViewportPointerUp);
  ui.viewport.addEventListener('pointercancel', e => { state.pointers.delete(e.pointerId); if (state.pointers.size < 2) state.pinch = null; if (!state.pointers.size) state.pointerMode = 'idle'; });
  ui.viewport.addEventListener('wheel', onViewportWheel, { passive: false });
  ui.viewport.addEventListener('contextmenu', e => e.preventDefault());
  ui.btnEndingAgain.addEventListener('click', () => { closeModal(true); sfx('open'); transitionTo(() => { setScreen('select'); renderSelect(true); }); });
  ui.btnEndingHome.addEventListener('click', () => { closeModal(true); sfx('open'); transitionTo(() => showHome()); });
  window.addEventListener('keydown', e => {
    if (state.screen !== 'game' || !state.engine) return;
    if (e.key === 'Escape' && state.musicPanelOpen) { closeMusicPanel(); return; }
    if (e.key === 'Escape') { if (state.modalOpen && state.modalOnClose) closeModal(); else if (!state.modalOpen) openPauseMenu(); }
    if (e.key === ' ' && !state.modalOpen) { e.preventDefault(); openPauseMenu(); }
  });
}

// 供本地端到端测试与调试使用（不会上传任何数据）。
window.__storm = {
  state,
  get engine() { return state.engine; },
  get renderer() { return state.renderer; },
  get stage() { return state.stage; },
  startRun(charId = 'lucy', difficulty = 'normal', seed = 19991231) { newRun(charId, difficulty, seed); return state.engine.s; },
  continueRun,
  showHome, showEnding, openEventModal, openNpcModal, openPauseMenu, showTutorial, showLegend,
  handleUseSkill, handleUseUmbrella, handleKnot, doKnotAttempt, handleConsume, trySearch, recordKnotWin, playSkillEffect, skillEffectProfile, skillEffectProfiles: () => ROSTER.map(skillEffectProfile), openScoreDetail, handleUseSkill,
  openMusicPanel, closeMusicPanel, toggleMusicPanel, setMusicEnabled, selectMusicTrack, setMusicMode, setMusicVolume, MUSIC_TRACKS,
  openLeaderboardModal, syncLeaderboard, recordLeaderboardRun, openMegaEventModal, openMegaEndingModal, lbState, lbSerialize, lbParse, lbSnapshotRecords, lbLoad, lbSave, renderLeaderboardModal, lbDeviceId, lbBestPerDevice, lbBoardRows, lbCompactLocal, LB_CLOUD_URL,
  get music() { return state.music; }, get musicEl() { return state.musicEl; },
  updateHud, renderAllTabs, renderActiveTab, saveNow, showToast, showBubble,
  forceStorm(center, radius, phase = 'active') {
    const eng = state.engine; if (!eng) return;
    const s = eng.s; s.stormSeq++;
    const a = Math.random() * Math.PI * 2;
    s.storm = { id: s.stormSeq, phase, center: center || { x: s.player.x, y: s.player.y }, radius: radius || 4, warningAt: s.now - 60, startAt: s.now, durationMin: 600, endAt: s.now + 600, playerInside: false, npcInside: [], affectedNpcIds: [], umbrellaUsed: false, coveredRZone: true, moveVx: Math.cos(a), moveVy: Math.sin(a), moveAngle: a, movedTotal: 0 };
    s.nextStormAt = s.now; s.nextStormSpec = { center: { ...s.storm.center }, radius: s.storm.radius, durationMin: 600 };
    s.flags = { umbrellaSavedThisStorm: false, playerRProtected: false, npcRRescued: [], autoUmbrellaChosen: false };
    eng.emit('stormStart', s.storm); state.sheetDirty = true;
  },
  forceWarning(center, radius) {
    const eng = state.engine; if (!eng) return; const s = eng.s;
    const c = center || { x: s.player.x, y: s.player.y }, r = radius || 4;
    s.storm = null; s.nextStormAt = s.now + 180; s.nextStormSpec = { center: { ...c }, radius: r, durationMin: 600 };
    eng.beginWarning(); state.sheetDirty = true;
  },
};

function initNewFeaturesUi() {
  lbLoad();
  setTimeout(() => { if (!state.lbBusy && (typeof navigator === 'undefined' || navigator.onLine !== false)) syncLeaderboard(false); }, 500);
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => { if (!state.lbBusy) syncLeaderboard(false); });
  if (ui.playerNickname) { ui.playerNickname.value = storedNickname(); ui.playerNickname.addEventListener('input', () => { saveNicknameInput(); }); }
  if (ui.btnLeaderboard) ui.btnLeaderboard.onclick = () => { setupAudio(); startAudioIfAllowed(); openLeaderboardModal(); };
  if (ui.megaEventBtn) ui.megaEventBtn.onclick = () => { sfx('open'); openMegaEventModal(); };
  // 应用在前台时每 4 小时自动拉取一次云榜；离线不影响本机记录与待上传标志。
  if (typeof setInterval === 'function') setInterval(() => { if (!state.lbBusy && typeof document !== 'undefined' && !document.hidden && (state.screen === 'home' || state.lbModalOpen)) syncLeaderboard(false); }, 4 * 60 * 60 * 1000);
}
if (typeof document !== 'undefined') { const _origBoot = boot; boot = async function () { await _origBoot(); initNewFeaturesUi(); }; }
boot().catch(e => { console.error('BOOT FAILED', e); ui.loadStatus && (ui.loadStatus.textContent = '启动失败：' + e.message); });
