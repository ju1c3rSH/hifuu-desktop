'use strict';
/**
 * build_gh_pages.js — 零依赖构建 GitHub Pages 静态包（dist-pages/）
 *
 * 将 server/ 中的纯逻辑模块（content / domain / actions）与浏览器 localStorage 存档层
 * 打包为 dist-pages/js/staticBackend.js，使整部《秘封·平行世界：残留》+ Windows XP 桌面
 * 可在无 Node.js 后端的静态托管环境（GitHub Pages）100% 完整运行。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SERVER_DIR = path.join(ROOT, 'server');
const OUT_DIR = path.join(ROOT, 'dist-pages');

const NOT_FOUND_PAGE = `<html><head><meta charset="utf-8"><style>
body{background:#fff;color:#000;font:13px/1.5 宋体,serif;padding:40px 60px}
h1{font:bold 24px/1.4 宋体,serif;margin:0 0 8px}
hr{border:0;border-top:1px solid #999;margin:16px 0}
.small{color:#555;font-size:12px}
</style></head><body>
<h1>无法显示网页</h1>
<p>您要访问的网页目前无法显示。</p>
<hr>
<p class="small">无法找到服务器或 DNS 错误<br>
Internet Explorer</p>
</body></html>`;

const BROWSER_SAVE_STORE_SRC = `'use strict';
const {
  VALID_OWNERS,
  DEFAULT_OWNER,
  normalizeOwner,
  createOwnerDesktopState
} = require('../domain/owners');

const STORAGE_PREFIX = 'hifuu_static_save_v1:';
const SID_RE = /^[a-f0-9-]{36}$/;

const DESKTOP_KEYS = [
  'day', 'clock', 'read', 'measured', 'edits', 'logs', 'notes',
  'trash', 'restored', 'shots', 'sentMails', 'imSent', 'imAlias',
  'seen', 'flags', 'ritual', 'ending', 'epilogueActive', 'evCount'
];

const memStore = Object.create(null);

function storageGet(key) {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
  } catch (_) {}
  return memStore[key] || null;
}

function storageSet(key, val) {
  memStore[key] = val;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, val);
  } catch (_) {}
}

function snapshotDesktop(state) {
  const out = {};
  for (const k of DESKTOP_KEYS) {
    const v = state[k];
    if (v === undefined) continue;
    out[k] = (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
  }
  return out;
}

function hydrateDesktop(raw, ownerId) {
  const base = createOwnerDesktopState(ownerId);
  const d = Object.assign(base, raw || {});
  d.read = d.read || {};
  d.measured = d.measured || {};
  d.edits = d.edits || {};
  d.logs = Array.isArray(d.logs) ? d.logs : [];
  d.notes = Array.isArray(d.notes) ? d.notes : base.notes.slice();
  d.trash = Array.isArray(d.trash) ? d.trash : [];
  d.restored = Array.isArray(d.restored) ? d.restored : [];
  d.shots = Array.isArray(d.shots) ? d.shots : [];
  d.sentMails = Array.isArray(d.sentMails) ? d.sentMails : [];
  d.imSent = Array.isArray(d.imSent) ? d.imSent : [];
  d.imAlias = (d.imAlias && typeof d.imAlias === 'object') ? d.imAlias : null;
  d.seen = d.seen || {};
  d.flags = d.flags || {};
  d.ritual = Object.assign({ hat: false, name: '', holdMax: 0, done: false, choice: null }, d.ritual || {});
  return d;
}

function applyDesktopToState(state, desktopObj) {
  for (const k of DESKTOP_KEYS) {
    const v = desktopObj[k];
    state[k] = (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
  }
}

function createState(sid) {
  const owner = DEFAULT_OWNER;
  const desktops = {};
  for (const id of VALID_OWNERS) {
    desktops[id] = createOwnerDesktopState(id);
  }
  const st = {
    sid,
    slot: 1,
    owner,
    desktops,
    endings: [],
    vn: null,
    vnSlots: {},
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  applyDesktopToState(st, desktops[owner]);
  return st;
}

function hydrateState(raw, sid) {
  const base = createState(sid);
  const src = raw || {};
  const owner = normalizeOwner(src.owner);
  const desktops = {};
  for (const id of VALID_OWNERS) {
    const rawDesk = src.desktops && typeof src.desktops === 'object' ? src.desktops[id] : null;
    desktops[id] = hydrateDesktop(rawDesk, id);
  }
  const st = Object.assign(base, {
    sid,
    slot: src.slot || 1,
    owner,
    desktops,
    endings: Array.isArray(src.endings) ? src.endings : [],
    vn: (src.vn && typeof src.vn === 'object') ? src.vn : null,
    vnSlots: (src.vnSlots && typeof src.vnSlots === 'object') ? src.vnSlots : {},
    createdAt: src.createdAt || base.createdAt,
    updatedAt: src.updatedAt || base.updatedAt
  });
  applyDesktopToState(st, desktops[owner]);
  return st;
}

function switchOwnerState(state, nextOwnerRaw) {
  const curOwner = normalizeOwner(state.owner);
  const nextOwner = normalizeOwner(nextOwnerRaw);
  if (!state.desktops || typeof state.desktops !== 'object') {
    state.desktops = {};
  }
  state.desktops[curOwner] = hydrateDesktop(snapshotDesktop(state), curOwner);
  if (!state.desktops[nextOwner]) {
    state.desktops[nextOwner] = createOwnerDesktopState(nextOwner);
  } else {
    state.desktops[nextOwner] = hydrateDesktop(state.desktops[nextOwner], nextOwner);
  }
  state.owner = nextOwner;
  applyDesktopToState(state, state.desktops[nextOwner]);
  return nextOwner;
}

function load(sid) {
  if (!SID_RE.test(sid)) return null;
  const raw = storageGet(STORAGE_PREFIX + sid);
  if (!raw) return null;
  try {
    return hydrateState(JSON.parse(raw), sid);
  } catch (_) {
    return null;
  }
}

function save(state) {
  const curOwner = normalizeOwner(state.owner);
  if (!state.desktops || typeof state.desktops !== 'object') {
    state.desktops = {};
  }
  state.desktops[curOwner] = snapshotDesktop(state);
  state.updatedAt = Date.now();
  storageSet(STORAGE_PREFIX + state.sid, JSON.stringify(state));
}

module.exports = {
  SID_RE,
  DESKTOP_KEYS,
  createState,
  hydrateState,
  switchOwnerState,
  load,
  save
};
`;

function collectServerModules(dir, baseDir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const files = [];
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      files.push(...collectServerModules(full, baseDir));
    } else if (ent.isFile() && ent.name.endsWith('.js')) {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      if (rel === 'index.js') continue;
      files.push({ rel, full });
    }
  }
  return files;
}

function buildStaticBackendBundle() {
  const mods = collectServerModules(SERVER_DIR, SERVER_DIR);
  const chunks = [];
  for (const m of mods) {
    const src = (m.rel === 'infra/saveStore.js')
      ? BROWSER_SAVE_STORE_SRC
      : fs.readFileSync(m.full, 'utf8');
    chunks.push(
      `  ${JSON.stringify(m.rel)}: function(require, module, exports) {\n${src}\n  }`
    );
  }

  return `/* Auto-generated by scripts/build_gh_pages.js — zero-dependency browser runtime for GitHub Pages */
(function(globalScope) {
  'use strict';

  var MODULES = {
${chunks.join(',\n')}
  };

  var CACHE = Object.create(null);

  function normalizePath(baseFile, request) {
    var baseParts = baseFile.split('/');
    baseParts.pop();
    var reqParts = request.split('/');
    for (var i = 0; i < reqParts.length; i++) {
      var p = reqParts[i];
      if (!p || p === '.') continue;
      if (p === '..') baseParts.pop();
      else baseParts.push(p);
    }
    var joined = baseParts.join('/');
    if (MODULES[joined]) return joined;
    if (MODULES[joined + '.js']) return joined + '.js';
    if (MODULES[joined + '/index.js']) return joined + '/index.js';
    throw new Error('Static backend module not found: ' + request + ' (from ' + baseFile + ')');
  }

  function loadModule(id) {
    if (CACHE[id]) return CACHE[id].exports;
    var mod = { exports: {} };
    CACHE[id] = mod;
    var localRequire = function(req) {
      var resolved = normalizePath(id, req);
      return loadModule(resolved);
    };
    MODULES[id](localRequire, mod, mod.exports);
    return mod.exports;
  }

  var saveStore = loadModule('infra/saveStore.js');
  var worldBuilder = loadModule('domain/worldBuilder.js');
  var actions = loadModule('actions/index.js');
  var NOT_FOUND_PAGE = ${JSON.stringify(NOT_FOUND_PAGE)};
  var SID_STORAGE_KEY = 'hifuu_static_sid_v1';

  function makeUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0;
      var v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function getSid() {
    var sid = null;
    try {
      if (typeof localStorage !== 'undefined') sid = localStorage.getItem(SID_STORAGE_KEY);
    } catch (_) {}
    if (!sid || !saveStore.SID_RE.test(sid)) {
      sid = makeUuid();
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(SID_STORAGE_KEY, sid);
      } catch (_) {}
    }
    return sid;
  }

  function getSessionState() {
    var sid = getSid();
    var st = saveStore.load(sid);
    if (!st) {
      st = saveStore.createState(sid);
      saveStore.save(st);
    }
    return st;
  }

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  globalScope.__HIFUU_STATIC_BACKEND__ = {
    getState: function() {
      var state = getSessionState();
      var world = worldBuilder.buildWorld(state);
      worldBuilder.recomputeFlags(state, world);
      return cloneJson({ ok: true, state: state, world: world });
    },
    act: function(type, payload) {
      var state = getSessionState();
      var res = actions.dispatch(state, type, payload || {});
      return cloneJson(res);
    },
    page: function(url) {
      var state = getSessionState();
      var out = actions.dispatch(state, 'visit', { url: String(url || '') });
      var site = out.result && out.result.site;
      return cloneJson({
        ok: true,
        html: site ? site.html : NOT_FOUND_PAGE,
        found: !!site,
        state: out.state,
        world: out.world
      });
    },
    reset: function() {
      var state = getSessionState();
      return cloneJson(actions.dispatch(state, 'reset', {}));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
`;
}

function buildPreloadManifest() {
  const UI_SLOT_EXTS = ['.png', '.webp', '.jpg', '.jpeg'];
  const UI_SLOT_KEYS = [
    ['introBg', 'intro_bg'],
    ['titleBg', 'title_bg'],
    ['titleChar', 'title_char'],
    ['titleLogo', 'title_logo']
  ];
  const slots = { introBg: null, titleBg: null, titleChar: null, titleLogo: null };
  const tier0 = [];
  const tier1 = [];
  const seen0 = new Set();

  const pushTier = (list, seen, relUrl, kind, label) => {
    const clean = relUrl.replace(/\\/g, '/').replace(/^\/+/, '');
    if (seen && seen.has(clean)) return;
    const full = path.normalize(path.join(PUBLIC_DIR, clean));
    if (!full.startsWith(PUBLIC_DIR) || !fs.existsSync(full)) return;
    const stat = fs.statSync(full);
    if (!stat.isFile()) return;
    if (seen) seen.add(clean);
    list.push({ url: clean, kind, bytes: stat.size, label });
  };

  for (const [key, base] of UI_SLOT_KEYS) {
    for (const ext of UI_SLOT_EXTS) {
      const rel = `img/ui/${base}${ext}`;
      const full = path.normalize(path.join(PUBLIC_DIR, rel));
      if (full.startsWith(PUBLIC_DIR) && fs.existsSync(full) && fs.statSync(full).isFile()) {
        slots[key] = rel;
        pushTier(tier0, seen0, rel, 'image', '界面立绘与底图');
        break;
      }
    }
  }

  pushTier(tier0, seen0, 'stories/parallel_world.script', 'script', '剧情脚本');

  const uiAudioDir = path.join(PUBLIC_DIR, 'audio', 'ui');
  if (fs.existsSync(uiAudioDir)) {
    for (const f of fs.readdirSync(uiAudioDir).sort()) {
      if (f.toLowerCase().endsWith('.wav')) {
        pushTier(tier0, seen0, `audio/ui/${f}`, 'audio', '界面音效');
      }
    }
  }

  const sfxDir = path.join(PUBLIC_DIR, 'audio', 'sfx');
  if (fs.existsSync(sfxDir)) {
    for (const f of fs.readdirSync(sfxDir).sort()) {
      if (f.toLowerCase().endsWith('.mp3')) {
        pushTier(tier0, seen0, `audio/sfx/${f}`, 'audio', '情境音效');
      }
    }
  }

  for (const rel of [
    'img/vn/scenes/train_night.png',
    'img/vn/scenes/clubroom_a.png',
    'img/vn/chars/renko_a/idle_neutral.png',
    'img/vn/chars/maribel_a/idle_neutral.png',
    'img/vn/fg/fg_train_window.png'
  ]) {
    pushTier(tier0, seen0, rel, 'image', '序章场景与立绘');
  }

  for (const [rel, kind, label] of [
    ['img/vn/scenes/takao_shrine.png', 'image', '场景预热'],
    ['img/vn/scenes/clubroom_b.png', 'image', '场景预热'],
    ['img/vn/chars/renko_b/idle_cold.png', 'image', '立绘预热'],
    ['img/vn/chars/maribel_b/sketch_hollow.png', 'image', '立绘预热'],
    ['audio/amb/train_rail.mp3', 'audio', '环境音预热']
  ]) {
    pushTier(tier1, null, rel, kind, label);
  }

  const totalBytes = tier0.reduce((sum, item) => sum + item.bytes, 0);
  return { ok: true, version: '1.20a', slots, tier0, tier1, totalBytes };
}

function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.cpSync(PUBLIC_DIR, OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '', 'utf8');

  const manifest = buildPreloadManifest();
  fs.writeFileSync(
    path.join(OUT_DIR, 'preload-manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );

  const bundle = buildStaticBackendBundle();
  fs.writeFileSync(path.join(OUT_DIR, 'js', 'staticBackend.js'), bundle, 'utf8');

  const indexPath = path.join(OUT_DIR, 'index.html');
  const html = fs.readFileSync(indexPath, 'utf8');
  const target = '<script type="module" src="js/main.js"></script>';
  if (!html.includes(target)) {
    throw new Error('dist-pages/index.html missing main.js script tag');
  }
  const injected = html.replace(
    target,
    '<script src="js/staticBackend.js"></script>\n' + target
  );
  fs.writeFileSync(indexPath, injected, 'utf8');

  console.log(`Built GitHub Pages static site -> ${OUT_DIR}`);
  console.log(`  staticBackend.js: ${(Buffer.byteLength(bundle) / 1024).toFixed(1)} KB`);
  console.log(`  preload-manifest.json: ${manifest.tier0.length} tier0, ${manifest.tier1.length} tier1`);
}

if (require.main === module) {
  main();
}
