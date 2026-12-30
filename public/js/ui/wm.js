/* 窗口管理器：Pointer 拖拽/缩放、动画、任务栏闪烁、iframe 聚焦修复 */
import { store } from '../core/store.js';
import { icon } from './icons.js';
import { audio } from './audio.js';
import { overlays } from './overlays.js';

const wins = [];
let z = 100;
let seq = 0;

function layer() { return document.getElementById('windows'); }
function tasks() { return document.getElementById('tasks'); }

function setActiveTask(win) {
  wins.forEach(w => w.el.classList.toggle('inactive', w !== win));
  document.querySelectorAll('.tbtn').forEach(b => {
    const isThis = win && b.dataset.win === win.id;
    b.classList.toggle('active', !!isThis);
    if (isThis) {
      b.classList.remove('flashing', 'flash-hold');
    }
  });
}

function stableKey(appId, arg) {
  if (!arg) return appId;
  if (arg.file && arg.file.id) return `${appId}::file:${arg.file.id}`;
  if (arg.path) return `${appId}::path:${arg.path}`;
  if (arg.url) return `${appId}::url:${arg.url}`;
  if (arg.i != null) return `${appId}::note:${arg.i}`;
  return appId;
}

window.addEventListener('resize', () => {
  wins.forEach(w => {
    if (!w.closed && w.el.dataset.max === '1') {
      w.el.style.width = window.innerWidth + 'px';
      w.el.style.height = (window.innerHeight - 34) + 'px';
    }
  });
});

// iframe 吞掉点击事件导致窗口不聚焦的修复
window.addEventListener('blur', () => {
  setTimeout(() => {
    const ae = document.activeElement;
    if (ae && ae.tagName === 'IFRAME') {
      const host = ae.closest('.win');
      if (host) {
        const w = wins.find(x => x.el === host && !x.closed);
        if (w) wm.focus(w);
      }
    }
  }, 0);
});

export const wm = {
  list: wins,

  find(appId) {
    return wins.find(w => w.app.id === appId && !w.closed) || null;
  },

  open(appId, arg = {}, opts = {}) {
    const app = store.apps[appId];
    if (!app) {
      overlays.toast('系统', '找不到程序：' + appId);
      return null;
    }
    const key = stableKey(appId, arg);
    const exist = wins.find(w => w.key === key && !w.closed);
    if (exist) {
      if (exist.min) this.restore(exist);
      else this.focus(exist);
      return exist;
    }

    const n = wins.filter(w => !w.closed).length;
    const width = opts.w || app.w || 640;
    const height = opts.h || app.h || 440;
    let x = opts.x != null ? opts.x : 40 + ((n * 38) % 280);
    let y = opts.y != null ? opts.y : 24 + ((n * 32) % 190);
    const maxX = Math.max(140, window.innerWidth - 80);
    const maxY = Math.max(140, window.innerHeight - 90);
    x = Math.max(4, Math.min(x, maxX - 40));
    y = Math.max(4, Math.min(y, maxY - 40));

    const el = document.createElement('div');
    el.className = 'win window opening';
    el.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
    el.innerHTML = `
      <div class="win-title title-bar">
        <div class="title-bar-text win-tt-wrap">
          <img src="${icon(app.icon || 'app')}" width="16" height="16" alt="">
          <span class="tt"></span>
        </div>
        <div class="win-btns title-bar-controls">
          <button type="button" class="min" aria-label="Minimize" title="最小化"></button>
          <button type="button" class="max" aria-label="Maximize" title="最大化"></button>
          <button type="button" class="close" aria-label="Close" title="关闭"></button>
        </div>
      </div>
      <div class="win-body window-body"></div>
      <div class="win-resize"></div>`;
    layer().appendChild(el);
    audio.play('open');

    const cleanups = [];
    const win = {
      el,
      body: el.querySelector('.win-body'),
      title: el.querySelector('.tt'),
      app,
      key,
      id: 'w' + (++seq),
      min: false,
      closed: false,
      onDestroy(fn) { if (typeof fn === 'function') cleanups.push(fn); },
      _runDestroy() {
        while (cleanups.length) {
          try { cleanups.pop()(); } catch (e) {}
        }
        if (typeof win.onClose === 'function') {
          try { win.onClose(); } catch (e) {}
        }
      }
    };
    win.title.textContent = app.title || appId;
    wins.push(win);
    el.style.zIndex = ++z;

    el.addEventListener('pointerdown', () => this.focus(win), true);
    el.querySelector('.close').addEventListener('click', e => { e.stopPropagation(); this.close(win); });
    el.querySelector('.min').addEventListener('click', e => { e.stopPropagation(); this.minimize(win); });
    el.querySelector('.max').addEventListener('click', e => { e.stopPropagation(); this.toggleMax(win); });

    // Pointer 拖动（超过 3px 才开始）
    const bar = el.querySelector('.win-title');
    bar.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('.title-bar-controls') || el.dataset.max === '1') return;
      const sx = e.clientX, sy = e.clientY;
      const ox = parseInt(el.style.left, 10) || 0;
      const oy = parseInt(el.style.top, 10) || 0;
      let started = false;
      bar.setPointerCapture(e.pointerId);

      const onMove = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!started && Math.hypot(dx, dy) < 3) return;
        started = true;
        document.body.style.cursor = 'move';
        el.style.left = Math.max(-el.offsetWidth + 90, ox + dx) + 'px';
        el.style.top = Math.max(0, Math.min(window.innerHeight - 60, oy + dy)) + 'px';
      };
      const onUp = ev => {
        try { bar.releasePointerCapture(ev.pointerId); } catch (err) {}
        bar.removeEventListener('pointermove', onMove);
        bar.removeEventListener('pointerup', onUp);
        bar.removeEventListener('pointercancel', onUp);
        if (started) document.body.style.cursor = '';
      };
      bar.addEventListener('pointermove', onMove);
      bar.addEventListener('pointerup', onUp);
      bar.addEventListener('pointercancel', onUp);
    });
    bar.addEventListener('dblclick', e => { if (!e.target.closest('.title-bar-controls')) this.toggleMax(win); });

    // Pointer 缩放
    const handle = el.querySelector('.win-resize');
    handle.addEventListener('pointerdown', e => {
      if (e.button !== 0 || el.dataset.max === '1') return;
      e.stopPropagation();
      const sx = e.clientX, sy = e.clientY;
      const rw = el.offsetWidth, rh = el.offsetHeight;
      handle.setPointerCapture(e.pointerId);
      const onMove = ev => {
        el.style.width = Math.max(260, rw + ev.clientX - sx) + 'px';
        el.style.height = Math.max(140, rh + ev.clientY - sy) + 'px';
      };
      const onUp = ev => {
        try { handle.releasePointerCapture(ev.pointerId); } catch (err) {}
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });

    this.addTask(win);
    app.mount(win.body, arg, win);
    this.focus(win);
    store.emit('app:open', { appId, arg, win });
    return win;
  },

  focus(win) {
    if (!win || win.closed) return;
    setActiveTask(win);
    win.el.style.zIndex = ++z;
  },

  flash(target) {
    const win = typeof target === 'string' ? this.find(target) : target;
    if (!win || win.closed) return;
    const t = document.querySelector(`[data-win="${win.id}"]`);
    if (!t || (t.classList.contains('active') && !win.min)) return;
    t.classList.remove('flashing', 'flash-hold');
    void t.offsetWidth;
    t.classList.add('flashing');
    setTimeout(() => {
      if (!win.closed && !t.classList.contains('active')) {
        t.classList.remove('flashing');
        t.classList.add('flash-hold');
      }
    }, 1550);
  },

  close(win) {
    if (!win || win.closed) return;
    win.closed = true;
    audio.play('close');
    const idx = wins.indexOf(win);
    if (idx >= 0) wins.splice(idx, 1);
    const t = document.querySelector(`[data-win="${win.id}"]`);
    if (t) t.remove();
    win._runDestroy();
    win.el.classList.add('closing');
    setTimeout(() => win.el.remove(), 125);
  },

  closeAll(exceptApp) {
    wins.slice().forEach(w => { if (!exceptApp || w.app.id !== exceptApp) this.close(w); });
  },

  minimize(win) {
    if (!win || win.closed || win.min) return;
    win.min = true;
    audio.play('minimize');
    const t = document.querySelector(`[data-win="${win.id}"]`);
    if (t) t.classList.remove('active');
    const el = win.el;
    if (t) {
      const wr = el.getBoundingClientRect();
      const tr = t.getBoundingClientRect();
      const dx = (tr.left + tr.width / 2) - (wr.left + wr.width / 2);
      const dy = (tr.top + tr.height / 2) - (wr.top + wr.height / 2);
      el.style.transition = 'transform 180ms ease-in, opacity 180ms ease-in';
      el.style.transform = `translate(${dx}px, ${dy}px) scale(0.12)`;
      el.style.opacity = '0';
      setTimeout(() => {
        if (win.min && !win.closed) {
          el.style.display = 'none';
          el.style.transition = '';
          el.style.transform = '';
          el.style.opacity = '';
        }
      }, 190);
    } else {
      el.style.display = 'none';
    }
  },

  restore(win) {
    if (!win || win.closed || !win.min) return;
    win.min = false;
    audio.play('open');
    const el = win.el;
    const t = document.querySelector(`[data-win="${win.id}"]`);
    el.style.display = '';
    if (t) {
      const wr = el.getBoundingClientRect();
      const tr = t.getBoundingClientRect();
      const dx = (tr.left + tr.width / 2) - (wr.left + wr.width / 2);
      const dy = (tr.top + tr.height / 2) - (wr.top + wr.height / 2);
      el.style.transition = 'none';
      el.style.transform = `translate(${dx}px, ${dy}px) scale(0.12)`;
      el.style.opacity = '0';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.style.transition = 'transform 180ms ease-out, opacity 180ms ease-out';
          el.style.transform = 'translate(0, 0) scale(1)';
          el.style.opacity = '1';
          setTimeout(() => {
            el.style.transition = '';
            el.style.transform = '';
            el.style.opacity = '';
          }, 190);
        });
      });
    }
    this.focus(win);
  },

  toggleMax(win) {
    if (!win || win.closed) return;
    const el = win.el;
    audio.play('maximize');
    const maxBtn = el.querySelector('.title-bar-controls .max');
    if (el.dataset.max === '1') {
      const r = JSON.parse(el.dataset.prev || '{"l":40,"t":30,"w":640,"h":440}');
      el.style.left = r.l + 'px'; el.style.top = r.t + 'px';
      el.style.width = r.w + 'px'; el.style.height = r.h + 'px';
      el.dataset.max = '0';
      el.style.borderRadius = '';
      if (maxBtn) { maxBtn.setAttribute('aria-label', 'Maximize'); maxBtn.title = '最大化'; }
    } else {
      el.dataset.prev = JSON.stringify({
        l: parseInt(el.style.left, 10) || 0,
        t: parseInt(el.style.top, 10) || 0,
        w: parseInt(el.style.width, 10) || 640,
        h: parseInt(el.style.height, 10) || 440
      });
      el.style.left = '0px'; el.style.top = '0px';
      el.style.width = window.innerWidth + 'px';
      el.style.height = (window.innerHeight - 34) + 'px';
      el.dataset.max = '1';
      el.style.borderRadius = '0';
      if (maxBtn) { maxBtn.setAttribute('aria-label', 'Restore'); maxBtn.title = '还原'; }
    }
  },

  addTask(win) {
    const b = document.createElement('div');
    b.className = 'tbtn active';
    b.dataset.win = win.id;
    b.innerHTML = `<img src="${icon(win.app.icon || 'app')}" width="16" height="16" alt=""><span></span>`;
    b.querySelector('span').textContent = win.app.title || win.app.id;
    b.addEventListener('click', () => {
      if (win.closed) return;
      if (win.min) this.restore(win);
      else {
        const visible = wins.filter(w => !w.closed && !w.min);
        const topZ = Math.max(0, ...visible.map(w => +w.el.style.zIndex || 0));
        if (+win.el.style.zIndex === topZ) this.minimize(win);
        else this.focus(win);
      }
    });
    tasks().appendChild(b);
  }
};
