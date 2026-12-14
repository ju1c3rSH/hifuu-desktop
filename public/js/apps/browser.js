/* Internet Explorer 6 */
(function () {
  HU.apps = HU.apps || {};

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
    <p class="tip">收藏夹中已保存的页面如下。双击地址栏可以重新输入。</p>
    <ul>__LIST__</ul>
    <p class="tip">—— 最后更新：无法确定 ——</p>
  </div></body></html>`;

  HU.apps.browser = {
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
        const sites = HU.world.sites || [];
        const list = sites.map(s =>
          `<li><a href="#" data-href="${s.url}">${s.title || s.url}</a><span class="meta">${s.url}</span></li>`).join('')
          || '<li class="meta">（没有保存的页面）</li>';
        return HOME.replace('__LIST__', list);
      }

      function renderLinks() {
        const sites = HU.world.sites || [];
        links.innerHTML = '<span class="small" style="color:#666">收藏夹：</span>' +
          sites.map(s => `<a data-href="${s.url}">${s.title || s.url}</a>`).join('');
        links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => go(a.dataset.href)));
      }

      async function go(url) {
        if (!url) return;
        if (url === 'about:home') {
          show(homeHtml(), 'about:home');
          return;
        }
        loading.classList.remove('hidden');
        st.textContent = '正在打开 ' + url + ' …';
        await new Promise(r => setTimeout(r, 420));
        const j = await HU.page(url);
        loading.classList.add('hidden');
        show(j.html, url);
        st.textContent = j.found ? '完成' : '无法找到该网页';
        if (!j.found) HU.notify('Internet Explorer', '无法显示该网页。', 'error');
      }

      function show(html, url) {
        addr.value = url;
        hist.splice(hi + 1);
        hist.push(url); hi = hist.length - 1;
        frame.srcdoc = html;
        frame.onload = () => {
          const doc = frame.contentDocument;
          doc.querySelectorAll('[data-href]').forEach(a => {
            a.style.cursor = 'pointer';
            a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.href); });
          });
          doc.querySelectorAll('a[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));
        };
        renderLinks();
      }

      body.querySelector('[data-a="go"]').addEventListener('click', () => go(addr.value.trim()));
      addr.addEventListener('keydown', e => { if (e.key === 'Enter') go(addr.value.trim()); });
      body.querySelector('[data-a="home"]').addEventListener('click', () => go('about:home'));
      body.querySelector('[data-a="reload"]').addEventListener('click', () => go(addr.value));
      body.querySelector('[data-a="back"]').addEventListener('click', () => { if (hi > 0) { hi--; show2(hist[hi]); } });
      body.querySelector('[data-a="fwd"]').addEventListener('click', () => { if (hi < hist.length - 1) { hi++; show2(hist[hi]); } });
      body.querySelector('[data-a="stop"]').addEventListener('click', () => { loading.classList.add('hidden'); st.textContent = '已停止'; });

      function show2(url) {
        if (url === 'about:home') { addr.value = url; frame.srcdoc = homeHtml(); return; }
        HU.page(url).then(j => { addr.value = url; frame.srcdoc = j.html; });
      }

      win.onClose = HU.on('update', () => { if (!win.closed) renderLinks(); });
      go(arg.url || 'about:home');
    }
  };
})();
