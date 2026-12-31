/* titleMenuScene.js — 去 AI 味梦核主页面（无框排印 + 通高 Aero 轻磨砂玻璃侧栏 + 预留图位骨架屏） */
import { audio } from '../ui/audio.js';
import {
  SHELL_CONFIG,
  drawDreamcoreSky,
  drawAeroBubble,
  createWaterRippleController
} from './shellConfig.js';

export class TitleMenuScene {
  constructor() {
    this.container = null;
    this.canvas = null;
    this.ctx = null;
    this.ripple = null;
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.raf = null;
    this.active = false;
    this.startTime = 0;
    this.lastFrameTime = 0;
    this.reducedMotion = false;

    this.slots = { introBg: null, titleBg: null, titleChar: null, titleLogo: null };
    this.onAction = () => {};
    this.isModalOpen = () => false;

    this.bubbles = [];
    this.menuEls = [];
    this.activeIndex = 0;
    this.confirming = false;
    this.hasAutoSave = false;

    this._resizeHandler = null;
    this._rippleHandler = null;
    this._keyHandler = null;
  }

  mount(container, { slots = {}, onAction = () => {}, isModalOpen = () => false } = {}) {
    this.unmount();
    this.container = container;
    this.slots = Object.assign(
      { introBg: null, titleBg: null, titleChar: null, titleLogo: null },
      slots || {}
    );
    this.onAction = onAction;
    this.isModalOpen = isModalOpen;
    this.reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._renderDom();
    this._bindGlobalListeners();
    this._resize();
  }

  _buildArtHtml() {
    if (this.slots.titleChar) {
      return `
        <div class="th-char-frame is-single" data-char-frame="1">
          <div class="th-char-skeleton app-skeleton" aria-hidden="true">
            <span class="app-skel-circle"></span>
            <span class="app-skel-block"></span>
          </div>
          <img class="th-title-char-img is-loading" src="${escapeHtml(this.slots.titleChar)}" alt="主视觉立绘" decoding="async">
        </div>`;
    }
    return SHELL_CONFIG.defaultTitleChars.map(ch => `
      <div class="th-char-frame ${escapeHtml(ch.cls)}" data-char-frame="1">
        <div class="th-char-skeleton app-skeleton" aria-hidden="true">
          <span class="app-skel-circle"></span>
          <span class="app-skel-block"></span>
        </div>
        <img class="th-title-char-img is-loading" src="${escapeHtml(ch.src)}" alt="${escapeHtml(ch.alt)}" decoding="async">
      </div>`).join('');
  }

  _buildBrandHtml() {
    if (this.slots.titleLogo) {
      return `
        <div class="th-brand-logo-wrap">
          <div class="th-logo-skeleton app-skeleton" aria-hidden="true"></div>
          <img class="th-title-logo-img is-loading" src="${escapeHtml(this.slots.titleLogo)}" alt="秘封俱乐部：〇" decoding="async">
        </div>`;
    }
    return `
      <div class="th-brand-open">
        <h1 class="th-brand-title">秘封俱乐部：<span class="th-brand-zero">〇</span></h1>
        <div class="th-brand-fan">${escapeHtml(SHELL_CONFIG.fanWork)}</div>
      </div>`;
  }

  _buildMenuHtml() {
    const primaryHtml = this.hasAutoSave
      ? `
        <button type="button" class="th-primary-btn fj-button fj-button--primary" data-title-act="continue">继续上次进度</button>
        <button type="button" class="th-nav-row" data-title-act="new">开始新旅程</button>`
      : `
        <button type="button" class="th-primary-btn fj-button fj-button--primary" data-title-act="new">开始新旅程</button>`;

    const navHtml = SHELL_CONFIG.navItems.map(item => `
      <button type="button" class="th-nav-row" data-title-act="${escapeHtml(item.id)}">${escapeHtml(item.label)}</button>`).join('');

    const toolHtml = SHELL_CONFIG.toolItems.map(item => `
      <button type="button" class="th-nav-row th-nav-row--sub" data-title-act="${escapeHtml(item.id)}">${escapeHtml(item.label)}</button>`).join('');

    return `
      <div class="th-menu-primary">${primaryHtml}</div>
      <div class="th-menu-list">${navHtml}</div>
      <div class="th-menu-divider" aria-hidden="true"></div>
      <div class="th-menu-list">${toolHtml}</div>`;
  }

  _renderDom() {
    const bgHtml = this.slots.titleBg
      ? `<img class="th-title-bg-img" src="${escapeHtml(this.slots.titleBg)}" alt="">`
      : '';

    this.container.innerHTML = `
      ${bgHtml}
      <canvas class="th-title-canvas" aria-hidden="true"></canvas>
      <div class="vn-title-fx-host" aria-hidden="true"></div>
      <div class="th-title-ripple-host" aria-hidden="true"></div>

      <div class="th-init-layout">
        <div class="th-init-visual">
          <div class="th-title-brand">${this._buildBrandHtml()}</div>
          <div class="th-title-chars">${this._buildArtHtml()}</div>
        </div>

        <aside class="th-init-sidebar fj-glass" aria-label="主菜单">
          <nav class="th-sidebar-nav">${this._buildMenuHtml()}</nav>
          <footer class="th-sidebar-foot">
            <div>${escapeHtml(SHELL_CONFIG.original)}</div>
            <div class="th-sidebar-ver">${escapeHtml(SHELL_CONFIG.fanWork)} · ${escapeHtml(SHELL_CONFIG.version)}</div>
          </footer>
        </aside>
      </div>`;

    this.canvas = this.container.querySelector('.th-title-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.ripple?.destroy();
    this.ripple = createWaterRippleController(
      this.container.querySelector('.th-title-ripple-host'),
      { reducedMotion: this.reducedMotion }
    );

    this._wireAsyncImages();
    this._wireMenuButtons();
    this._seedBubbles();
  }

  _wireAsyncImages() {
    this.container.querySelectorAll('.th-title-char-img, .th-title-logo-img').forEach(img => {
      const done = () => {
        img.classList.remove('is-loading');
        img.classList.add('is-ready');
        const skel = img.parentElement?.querySelector('.app-skeleton');
        if (skel) skel.classList.add('is-hidden');
      };
      if (img.complete && img.naturalWidth > 0) done();
      else {
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', () => {
          const skel = img.parentElement?.querySelector('.app-skeleton');
          if (skel) skel.classList.add('is-hidden');
          img.style.display = 'none';
        }, { once: true });
      }
    });
  }

  _wireMenuButtons() {
    this.menuEls = Array.from(this.container.querySelectorAll('[data-title-act]'));
    this.menuEls.forEach((btn, idx) => {
      btn.addEventListener('pointerenter', () => {
        if (this.confirming) return;
        this._setActiveIndex(idx, { playSound: this.activeIndex !== idx });
      });
      btn.addEventListener('click', () => {
        if (this.confirming) return;
        this._setActiveIndex(idx, { playSound: false });
        this._confirmActive();
      });
    });
  }

  _refreshMenuDom() {
    const nav = this.container?.querySelector('.th-sidebar-nav');
    if (!nav) return;
    nav.innerHTML = this._buildMenuHtml();
    this._wireMenuButtons();
  }

  _bindGlobalListeners() {
    this._resizeHandler = () => {
      this._resize();
      this.ripple?.resize();
    };
    window.addEventListener('resize', this._resizeHandler);

    this._rippleHandler = e => {
      if (!this.active) return;
      if (e.target.closest('button') || e.target.closest('.th-init-sidebar')) return;
      this.ripple?.spawn(e.clientX, e.clientY);
    };
    this.container.addEventListener('pointerdown', this._rippleHandler);

    this._keyHandler = e => {
      if (!this.active || this.confirming) return;
      if (this.isModalOpen && this.isModalOpen()) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this._moveSelection(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this._moveSelection(-1);
      } else if (e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'Space') {
        e.preventDefault();
        this._confirmActive();
      }
    };
    window.addEventListener('keydown', this._keyHandler);
  }

  _seedBubbles() {
    this.bubbles = [];
    for (let i = 0; i < 9; i++) {
      this.bubbles.push({
        x: Math.random() * this.width * 0.78,
        y: Math.random() * this.height,
        r: 8 + Math.random() * 26,
        vy: 6 + Math.random() * 12,
        swayAmp: 6 + Math.random() * 12,
        swayFreq: 0.3 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.22 + Math.random() * 0.30
      });
    }
  }

  getFxHost() {
    return this.container ? this.container.querySelector('.vn-title-fx-host') : null;
  }

  show({ hasAutoSave = false } = {}) {
    if (!this.container) return;
    this.hasAutoSave = !!hasAutoSave;
    this._refreshMenuDom();
    this.active = true;
    this.confirming = false;
    this.startTime = performance.now();
    this.lastFrameTime = this.startTime;
    this.container.classList.remove('hidden');

    this._setActiveIndex(0, { playSound: false });
    this._resize();
    if (this.raf) cancelAnimationFrame(this.raf);
    this._renderLoop(performance.now());
  }

  hide() {
    this.active = false;
    this.confirming = false;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    this.container?.classList.add('hidden');
  }

  _moveSelection(delta) {
    const n = this.menuEls.length;
    if (!n) return;
    const next = (this.activeIndex + delta + n) % n;
    this._setActiveIndex(next, { playSound: true });
  }

  _setActiveIndex(idx, { playSound = false } = {}) {
    if (!this.menuEls[idx]) return;
    this.activeIndex = idx;
    this.menuEls.forEach((btn, i) => {
      btn.classList.toggle('is-active', i === idx);
    });
    if (playSound) audio.play('select');
  }

  _confirmActive() {
    const btn = this.menuEls[this.activeIndex];
    if (!btn || this.confirming) return;
    const act = btn.dataset.titleAct;
    this.confirming = true;
    audio.play('click');
    btn.classList.add('is-confirming');
    setTimeout(() => {
      btn.classList.remove('is-confirming');
      this.confirming = false;
      this.onAction(act);
    }, 120);
  }

  _resize() {
    if (!this.container || !this.canvas) return;
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(240, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  _renderLoop(now) {
    if (!this.active || !this.ctx) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    const t = (now - this.startTime) / 1000;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.slots.titleBg) {
      drawDreamcoreSky(ctx, this.width, this.height, t, {
        reducedMotion: this.reducedMotion,
        mode: 'title'
      });
    }

    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      if (!this.reducedMotion) {
        b.y -= b.vy * dt;
        if (b.y + b.r < -24) {
          b.y = this.height + b.r + 16;
          b.x = Math.random() * this.width * 0.78;
        }
      }
      const bx = b.x + Math.sin(t * b.swayFreq + b.phase) * b.swayAmp;
      drawAeroBubble(ctx, bx, b.y, b.r, b.alpha);
    }

    if (!this.reducedMotion) {
      this.raf = requestAnimationFrame(n => this._renderLoop(n));
    }
  }

  unmount() {
    this.hide();
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
      this._resizeHandler = null;
    }
    if (this._rippleHandler) {
      this.container?.removeEventListener('pointerdown', this._rippleHandler);
      this._rippleHandler = null;
    }
    if (this._keyHandler) {
      window.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    this.ripple?.destroy();
    this.ripple = null;
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.menuEls = [];
    this.canvas = null;
    this.ctx = null;
  }
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
