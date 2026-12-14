'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { newState, load, save, act, buildWorld } = require('./state');
const { findSite } = require('./content');

const PORT = Number(process.env.PORT || 3170);
const PUBLIC = path.join(__dirname, '..', 'public');
const SID_RE = /^[a-f0-9-]{36}$/;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function session(req, res) {
  const c = parseCookies(req);
  let sid = c.hifuu_sid;
  let state = sid ? load(sid) : null;
  let setCookie = false;
  if (!state) {
    sid = crypto.randomUUID();
    state = newState(sid);
    save(state);
    setCookie = true;
  }
  if (setCookie) res.setHeader('Set-Cookie', `hifuu_sid=${sid}; Path=/; Max-Age=31536000; SameSite=Lax`);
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
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  const ext = path.extname(p).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store'
  });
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

const server = http.createServer(async (req, res) => {
  const url = req.url || '/';
  const pathname = url.split('?')[0];

  try {
    if (pathname === '/api/state' && req.method === 'GET') {
      const state = session(req, res);
      return json(res, 200, { ok: true, state, world: buildWorld(state) });
    }

    if (pathname === '/api/act' && req.method === 'POST') {
      const state = session(req, res);
      const body = await readBody(req);
      const out = act(state, body.type, body.payload);
      return json(res, 200, out);
    }

    if (pathname === '/api/reset' && req.method === 'POST') {
      const state = session(req, res);
      const out = act(state, 'reset', {});
      return json(res, 200, out);
    }

    if (pathname === '/api/page' && req.method === 'GET') {
      const state = session(req, res);
      const target = new URL(url, 'http://x').searchParams.get('url') || '';
      const site = findSite(target, state);
      state.seen[target] = true;
      if (site && site.flag) state.flags[site.flag] = true;
      if (target.indexOf('localhost:3170') >= 0) state.flags.met_b = true;
      save(state);
      return json(res, 200, {
        ok: true,
        html: site ? site.html : NOT_FOUND_PAGE,
        found: !!site,
        state,
        world: buildWorld(state)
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

server.listen(PORT, () => {
  console.log('');
  console.log('  秘封·平行世界：残留');
  console.log('  http://localhost:' + PORT + '/');
  console.log('');
});

module.exports = server;
