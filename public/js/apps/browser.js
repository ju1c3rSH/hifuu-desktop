/* Internet Explorer 6 */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { overlays } from '../ui/overlays.js';

const HOME = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  body{background:#f4f1e6;font:13px/1.7 "宋体",serif;color:#222;margin:0}
  .wrap{width:720px;margin:26px auto}
  h1{font:normal 20px/1.4 "宋体";border-bottom:2px solid #2a4f8f;padding-bottom:6px;color:#2a4f8f}
  .tip{color:#777;font-size:11px}
  ul{list-style:none;padding:0}
  li{padding:5px 0;border-bottom:1px dashed #d5cdb8}
  a{color:#0638b5}
  .meta{color:#8a8272;font-size:11px;margin-left:8px}
</style></head><body><div class="wrap">
  <h1>本机起始页</h1>
  <p class="tip">收藏夹中已保存的页面如下。也可在上方地址栏直接输入本地或校内网址。</p>
  <ul>__LIST__</ul>
  <p class="tip">—— 最后更新：无法确定 ——</p>
</div></body></html>`;

export const browserApp = {
  id: 'browser',
  title: 'Microsoft Internet Explorer',
  icon: 'ie',
  w: 860,
  h: 600,

  mount(body, arg, win) {
    const hist = [];
    let hi = -1;

    body.innerHTML = `
      <div class="toolbar">
        <button class="tbtn2" data-a="back">◀ 后退</button>
        <button class="tbtn2" data-a="fwd">前进 ▶</button>
        <button class="tbtn2" data-a="stop">停止</button>
        <button class="tbtn2" data-a="reload">刷新</button>
        <button class="tbtn2" data-a="home">主页</button>
        <div class="tsep"></div>
        <div class="addrbar"><label>地址</label><input data-a="url" value="about:home"></div>
        <button class="tbtn2" data-a="go">转到</button>
      </div>
      <div class="br-body">
        <div class="br-frame">
          <iframe sandbox="allow-same-origin" title="page"></iframe>
          <div class="br-loading hidden">正在打开网页…</div>
        </div>
        <div class="br-links"></div>
      </div>
      <div class="statusbar"><div class="st">完成</div><div style="margin-left:auto">Internet</div></div>`;

    const frame = body.querySelector('iframe');
    const addr = body.querySelector('[data-a="url"]');
    const loading = body.querySelector('.br-loading');
    const st = body.querySelector('.st');
    const links = body.querySelector('.br-links');

    function homeHtml() {
      const sites = (store.world && store.world.sites) || [];
      const list = sites.map(s =>
        `<li><a href="#" data-href="${escapeHtml(s.url)}">${escapeHtml(s.title || s.url)}</a><span class="meta">${escapeHtml(s.url)}</span></li>`).join('')
        || '<li class="meta">（没有保存的页面）</li>';
      return HOME.replace('__LIST__', list);
    }

    function renderLinks() {
      const sites = (store.world && store.world.sites) || [];
      links.innerHTML = '<span class="small" style="color:#666">收藏夹：</span>';
      sites.forEach(s => {
        const a = document.createElement('a');
        a.textContent = s.title || s.url;
        a.addEventListener('click', () => go(s.url));
        links.appendChild(a);
      });
    }

    function normalizeUrl(raw) {
      let u = String(raw || '').trim();
      if (!u) return '';
      if (u === 'about:home') return u;
      if (/^localhost:3170$/i.test(u)) return 'http://localhost:3170/';
      if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
      return u;
    }

    async function go(rawUrl) {
      const url = normalizeUrl(rawUrl);
      if (!url) return;
      if (url === 'about:home') {
        show(homeHtml(), 'about:home');
        return;
      }
      loading.classList.remove('hidden');
      st.textContent = '正在打开 ' + url + ' …';
      await new Promise(r => setTimeout(r, 320));
      const j = await store.page(url);
      loading.classList.add('hidden');
      show(j.html, url);
      st.textContent = j.found ? '完成' : '无法找到该网页';
      if (!j.found) overlays.notify('Internet Explorer', '无法显示该网页。', 'error');
    }

    function bindFrameLinks() {
      const doc = frame.contentDocument;
      if (!doc) return;
      doc.querySelectorAll('[data-href]').forEach(a => {
        a.style.cursor = 'pointer';
        a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.href); });
      });
      doc.querySelectorAll('a[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));
    }

    function show(html, url) {
      addr.value = url;
      hist.splice(hi + 1);
      hist.push(url);
      hi = hist.length - 1;
      frame.onload = bindFrameLinks;
      frame.srcdoc = html;
      renderLinks();
    }

    function showHistory(url) {
      if (url === 'about:home') {
        addr.value = url;
        frame.onload = bindFrameLinks;
        frame.srcdoc = homeHtml();
        return;
      }
      store.page(url).then(j => {
        addr.value = url;
        frame.onload = bindFrameLinks;
        frame.srcdoc = j.html;
      });
    }

    body.querySelector('[data-a="go"]').addEventListener('click', () => go(addr.value));
    addr.addEventListener('keydown', e => { if (e.key === 'Enter') go(addr.value); });
    body.querySelector('[data-a="home"]').addEventListener('click', () => go('about:home'));
    body.querySelector('[data-a="reload"]').addEventListener('click', () => go(addr.value));
    body.querySelector('[data-a="back"]').addEventListener('click', () => { if (hi > 0) { hi--; showHistory(hist[hi]); } });
    body.querySelector('[data-a="fwd"]').addEventListener('click', () => { if (hi < hist.length - 1) { hi++; showHistory(hist[hi]); } });
    body.querySelector('[data-a="stop"]').addEventListener('click', () => { loading.classList.add('hidden'); st.textContent = '已停止'; });

    win.onDestroy(store.on('update', () => { if (!win.closed) renderLinks(); }));
    go(arg.url || 'about:home');
  }
};
