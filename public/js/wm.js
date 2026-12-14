/* 窗口管理器 */
(function () {
  const layer = () => document.getElementById('windows');
  const tasks = () => document.getElementById('tasks');
  let z = 100;
  let seq = 0;
  const wins = [];

  const WM = window.WM = {
    list: wins,

    open(appId, arg, opts) {
      const app = (window.HU.apps || {})[appId];
      if (!app) { HU.toast('系统', '找不到程序：' + appId); return null; }
      const key = appId + '::' + JSON.stringify(arg || {});
      const exist = wins.find(w => w.key === key && !w.closed);
      if (exist) { this.focus(exist); if (exist.min) this.restore(exist); return exist; }

      const n = wins.length;
      const width = (opts && opts.w) || app.w || 640;
      const height = (opts && opts.h) || app.h || 440;
      let x = (opts && opts.x) != null ? opts.x : 40 + ((n * 40) % 300);
      let y = (opts && opts.y) != null ? opts.y : 24 + ((n * 34) % 200);
      const maxX = window.innerWidth - 80, maxY = window.innerHeight - 90;
      x = Math.max(4, Math.min(x, maxX - 40));
      y = Math.max(4, Math.min(y, maxY - 40));

      const el = document.createElement('div');
      el.className = 'win';
      el.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
      el.innerHTML = `
        <div class="win-title">
          <img src="${HU.icon(app.icon || 'app')}" alt="">
          <div class="tt"></div>
          <div class="win-btns">
            <button class="wbtn min" title="最小化">_</button>
            <button class="wbtn max" title="最大化">□</button>
            <button class="wbtn close" title="关闭">×</button>
          </div>
        </div>
        <div class="win-body"></div>
        <div class="win-resize"></div>`;
      layer().appendChild(el);
      el.classList.add('opening');
      window.Audio && Audio.play('click');

      const win = { el, body: el.querySelector('.win-body'), title: el.querySelector('.tt'), app, key, id: 'w' + (++seq), min: false, closed: false };
      win.title.textContent = app.title || appId;
      wins.push(win);
      el.style.zIndex = ++z;

      el.addEventListener('mousedown', () => this.focus(win), true);
      el.querySelector('.close').addEventListener('click', e => { e.stopPropagation(); this.close(win); });
      el.querySelector('.min').addEventListener('click', e => { e.stopPropagation(); this.minimize(win); });
      el.querySelector('.max').addEventListener('click', e => { e.stopPropagation(); this.toggleMax(win); });
      this.drag(win);
      this.addTask(win);

      app.mount(win.body, arg || {}, win);
      this.focus(win);
      return win;
    },

    focus(win) {
      if (win.closed) return;
      elSetActive(win);
      win.el.style.zIndex = ++z;
    },

    el: null,
    close(win) {
      if (win.closed) return;
      win.closed = true;
      window.Audio && Audio.play('close');
      win.el.remove();
      const t = document.querySelector(`[data-win="${win.id}"]`);
      if (t) t.remove();
      if (win.onClose) win.onClose();
    },
    closeAll(exceptApp) {
      wins.slice().forEach(w => { if (!exceptApp || w.app.id !== exceptApp) this.close(w); });
    },
    minimize(win) {
      win.min = true;
      win.el.style.display = 'none';
      const t = document.querySelector(`[data-win="${win.id}"]`);
      if (t) t.classList.remove('active');
    },
    restore(win) {
      win.min = false;
      win.el.style.display = '';
      this.focus(win);
      const t = document.querySelector(`[data-win="${win.id}"]`);
      if (t) t.classList.add('active');
    },
    toggleMax(win) {
      const el = win.el;
      if (el.dataset.max === '1') {
        const r = JSON.parse(el.dataset.prev);
        el.style.left = r.l + 'px'; el.style.top = r.t + 'px';
        el.style.width = r.w + 'px'; el.style.height = r.h + 'px';
        el.dataset.max = '0';
        el.style.borderRadius = '8px 8px 0 0';
      } else {
        el.dataset.prev = JSON.stringify({
          l: parseInt(el.style.left), t: parseInt(el.style.top),
          w: parseInt(el.style.width), h: parseInt(el.style.height)
        });
        el.style.left = '0px'; el.style.top = '0px';
        el.style.width = window.innerWidth + 'px';
        el.style.height = (window.innerHeight - 34) + 'px';
        el.dataset.max = '1';
        el.style.borderRadius = '0';
      }
    },

    addTask(win) {
      const b = document.createElement('div');
      b.className = 'tbtn active';
      b.dataset.win = win.id;
      b.innerHTML = `<img src="${HU.icon(win.app.icon || 'app')}"><span>${win.app.title}</span>`;
      b.addEventListener('click', () => {
        if (win.closed) return;
        if (win.min) this.restore(win);
        else if (+win.el.style.zIndex === Math.max(...wins.filter(w => !w.closed && !w.min).map(w => +w.el.style.zIndex))) this.minimize(win);
        else this.focus(win);
      });
      tasks().appendChild(b);
    },

    drag(win) {
      const el = win.el;
      const bar = el.querySelector('.win-title');
      let sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
      bar.addEventListener('mousedown', e => {
        if (e.target.closest('.wbtn')) return;
        drag = true;
        sx = e.clientX; sy = e.clientY;
        ox = parseInt(el.style.left); oy = parseInt(el.style.top);
        document.body.style.cursor = 'move';
      });
      window.addEventListener('mousemove', e => {
        if (!drag) return;
        el.style.left = Math.max(-el.offsetWidth + 90, ox + e.clientX - sx) + 'px';
        el.style.top = Math.max(0, Math.min(window.innerHeight - 60, oy + e.clientY - sy)) + 'px';
      });
      window.addEventListener('mouseup', () => { drag = false; document.body.style.cursor = ''; });
      bar.addEventListener('dblclick', e => { if (!e.target.closest('.wbtn')) this.toggleMax(win); });

      const hd = el.querySelector('.win-resize');
      let rz = false, rw = 0, rh = 0;
      hd.addEventListener('mousedown', e => {
        e.stopPropagation();
        rz = true; sx = e.clientX; sy = e.clientY;
        rw = el.offsetWidth; rh = el.offsetHeight;
      });
      window.addEventListener('mousemove', e => {
        if (!rz) return;
        el.style.width = Math.max(260, rw + e.clientX - sx) + 'px';
        el.style.height = Math.max(140, rh + e.clientY - sy) + 'px';
      });
      window.addEventListener('mouseup', () => { rz = false; });
    }
  };

  function elSetActive(win) {
    wins.forEach(w => w.el.classList.toggle('inactive', w !== win));
    document.querySelectorAll('.tbtn').forEach(b => b.classList.toggle('active', b.dataset.win === win.id));
  }
})();
