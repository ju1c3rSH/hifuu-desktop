'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createState, load, save } = require('./infra/saveStore');
const { buildWorld, recomputeFlags } = require('./domain/worldBuilder');
const { dispatch } = require('./actions');

const PORT = Number(process.env.PORT || 3170);
const PUBLIC = path.join(__dirname, '..', 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.script': 'text/plain; charset=utf-8'
};

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function getSession(req, res) {
  const c = parseCookies(req);
  let sid = c.hifuu_sid;
  let state = sid ? load(sid) : null;
  let setCookie = false;
  if (!state) {
    sid = crypto.randomUUID();
    state = createState(sid);
    save(state);
    setCookie = true;
  }
  if (setCookie) {
    res.setHeader('Set-Cookie', `hifuu_sid=${sid}; Path=/; Max-Age=31536000; SameSite=Lax`);
  }
  return state;
}

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 2e6) req.destroy(); });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const p = path.normalize(path.join(PUBLIC, rel));
  if (!p.startsWith(PUBLIC)) { res.writeHead(403); return res.end('forbidden'); }
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('not found'); }
  const stat = fs.statSync(p);
  if (stat.isDirectory()) { res.writeHead(404); return res.end('not found'); }
  const ext = path.extname(p).toLowerCase();
  const isCacheable = /^\/(audio|fonts|img)\//.test(rel) && !/^\/stories\//.test(rel);
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': isCacheable ? 'public, max-age=86400' : 'no-store',
    'Accept-Ranges': 'bytes'
  };
  if (isCacheable) {
    const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
    headers.ETag = etag;
    if (!req.headers.range && req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers);
      return res.end();
    }
  }
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (m) {
      let start = m[1] === '' ? 0 : parseInt(m[1], 10);
      let end = m[2] === '' ? stat.size - 1 : parseInt(m[2], 10);
      if (m[1] === '' && m[2] !== '') {
        const suffix = parseInt(m[2], 10);
        start = Math.max(0, stat.size - suffix);
        end = stat.size - 1;
      }
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        return res.end();
      }
      end = Math.min(end, stat.size - 1);
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
      headers['Content-Length'] = end - start + 1;
      res.writeHead(206, headers);
      return fs.createReadStream(p, { start, end }).pipe(res);
    }
  }
  headers['Content-Length'] = stat.size;
  res.writeHead(200, headers);
  fs.createReadStream(p).pipe(res);
}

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

const UI_SLOT_EXTS = ['.png', '.webp', '.jpg', '.jpeg'];
const UI_SLOT_KEYS = [
  ['introBg', 'intro_bg'],
  ['titleBg', 'title_bg'],
  ['titleChar', 'title_char'],
  ['titleLogo', 'title_logo']
];

function buildPreloadManifest() {
  const slots = { introBg: null, titleBg: null, titleChar: null, titleLogo: null };
  const tier0 = [];
  const tier1 = [];
  const seen0 = new Set();

  const pushTier = (list, seen, relUrl, kind, label) => {
    const clean = relUrl.replace(/\\/g, '/').replace(/^\/+/, '');
    if (seen && seen.has(clean)) return;
    const full = path.normalize(path.join(PUBLIC, clean));
    if (!full.startsWith(PUBLIC) || !fs.existsSync(full)) return;
    const stat = fs.statSync(full);
    if (!stat.isFile()) return;
    if (seen) seen.add(clean);
    list.push({ url: clean, kind, bytes: stat.size, label });
  };

  for (const [key, base] of UI_SLOT_KEYS) {
    for (const ext of UI_SLOT_EXTS) {
      const rel = `img/ui/${base}${ext}`;
      const full = path.normalize(path.join(PUBLIC, rel));
      if (full.startsWith(PUBLIC) && fs.existsSync(full) && fs.statSync(full).isFile()) {
        slots[key] = rel;
        pushTier(tier0, seen0, rel, 'image', '界面立绘与底图');
        break;
      }
    }
  }

  pushTier(tier0, seen0, 'stories/parallel_world.script', 'script', '剧情脚本');

  const uiAudioDir = path.join(PUBLIC, 'audio', 'ui');
  if (fs.existsSync(uiAudioDir)) {
    for (const f of fs.readdirSync(uiAudioDir).sort()) {
      if (f.toLowerCase().endsWith('.wav')) {
        pushTier(tier0, seen0, `audio/ui/${f}`, 'audio', '界面音效');
      }
    }
  }

  const sfxDir = path.join(PUBLIC, 'audio', 'sfx');
  if (fs.existsSync(sfxDir)) {
    for (const f of fs.readdirSync(sfxDir).sort()) {
      if (f.toLowerCase().endsWith('.mp3')) {
        pushTier(tier0, seen0, `audio/sfx/${f}`, 'audio', '情境音效');
      }
    }
  }

  const openingImages = [
    'img/vn/scenes/train_hiroshige.png',
    'img/vn/scenes/clubroom_a.png',
    'img/vn/chars/renko_a/idle_neutral.png',
    'img/vn/chars/maribel_a/idle_neutral.png',
    'img/vn/fg/fg_train_window.png'
  ];
  for (const rel of openingImages) {
    pushTier(tier0, seen0, rel, 'image', '序章场景与立绘');
  }

  const warmupAssets = [
    ['img/vn/scenes/takao_shrine.png', 'image', '场景预热'],
    ['img/vn/scenes/clubroom_b.png', 'image', '场景预热'],
    ['img/vn/chars/renko_b/idle_cold.png', 'image', '立绘预热'],
    ['img/vn/chars/maribel_b/sketch_hollow.png', 'image', '立绘预热'],
    ['audio/amb/train_rail.mp3', 'audio', '环境音预热']
  ];
  for (const [rel, kind, label] of warmupAssets) {
    pushTier(tier1, null, rel, kind, label);
  }

  const totalBytes = tier0.reduce((sum, item) => sum + item.bytes, 0);
  return { slots, tier0, tier1, totalBytes };
}

const server = http.createServer(async (req, res) => {
  const url = req.url || '/';
  const pathname = url.split('?')[0];

  try {
    if (pathname === '/api/preload-manifest' && req.method === 'GET') {
      return json(res, 200, { ok: true, version: '1.20a', ...buildPreloadManifest() });
    }

    if (pathname === '/api/state' && req.method === 'GET') {
      const state = getSession(req, res);
      const world = buildWorld(state);
      recomputeFlags(state, world);
      return json(res, 200, { ok: true, state, world });
    }

    if (pathname === '/api/act' && req.method === 'POST') {
      const state = getSession(req, res);
      const body = await readBody(req);
      return json(res, 200, dispatch(state, body.type, body.payload));
    }

    if (pathname === '/api/reset' && req.method === 'POST') {
      const state = getSession(req, res);
      return json(res, 200, dispatch(state, 'reset', {}));
    }

    if (pathname === '/api/page' && req.method === 'GET') {
      const state = getSession(req, res);
      const target = new URL(url, 'http://x').searchParams.get('url') || '';
      const out = dispatch(state, 'visit', { url: target });
      const site = out.result && out.result.site;
      return json(res, 200, {
        ok: true,
        html: site ? site.html : NOT_FOUND_PAGE,
        found: !!site,
        state: out.state,
        world: out.world
      });
    }

    if (pathname === '/api/health') {
      return json(res, 200, { ok: true, port: PORT });
    }

    return serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    return json(res, 500, { ok: false, msg: String(e.message || e) });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log('');
    console.log('  秘封·平行世界：残留');
    console.log('  http://localhost:' + PORT + '/');
    console.log('');
  });
}

module.exports = server;
