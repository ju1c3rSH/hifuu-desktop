/* introScene.js — 无框全画幅梦核序幕（去 SaaS 居中大圆角卡片） */
import {
  SHELL_CONFIG,
  drawDreamcoreSky,
  drawAeroBubble,
  createWaterRippleController
} from './shellConfig.js';

export class IntroScene {
  constructor() {
    this.container = null;
    this.canvas = null;
    this.ctx = null;
    this.bgImg = null;
    this.ripple = null;
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.raf = null;
    this.startTime = 0;
    this.lastFrameTime = 0;
    this.reducedMotion = false;

    this.bubbles = [];
    this.progress = 0;
    this.statusLabel = '正在准备';
    this.ready = false;
    this.readyAt = 0;
    this.done = false;
    this.minDurationMs = SHELL_CONFIG.intro.minDurationMs;
    this._resolveDone = null;
    this._donePromise = null;
    this._skipHandler = null;
    this._rippleHandler = null;
    this._resizeHandler = null;
    this._heroEl = null;
    this._barFillEl = null;
    this._statusEl = null;
    this._skipHintEl = null;
  }

  mount(container, { slots = {}, minDurationMs = SHELL_CONFIG.intro.minDurationMs } = {}) {
    this.unmount();
    this.container = container;
    this.reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.minDurationMs = minDurationMs;
    this.progress = 0;
    this.statusLabel = '正在准备';
    this.ready = false;
    this.readyAt = 0;
    this.done = false;
    this.bubbles = [];
    this.startTime = performance.now();
    this.lastFrameTime = this.startTime;

    this._donePromise = new Promise(resolve => {
      this._resolveDone = resolve;
    });

    const cfg = SHELL_CONFIG.intro;
    this.container.innerHTML = `
      <canvas class="th-intro-canvas" aria-hidden="true"></canvas>
      <div class="th-intro-ripple-host" aria-hidden="true"></div>
      <div class="th-intro-stage">
        <div class="th-intro-hero">
          <h1 class="th-intro-title">${escapeHtml(cfg.title)}</h1>
          <div class="th-intro-sub">${escapeHtml(cfg.fanWork)}</div>
          <div class="th-intro-original">${escapeHtml(cfg.original)}</div>
        </div>

        <div class="th-intro-footer">
          <div class="th-intro-loader" aria-live="polite">
            <div class="th-intro-loader-head">
              <span class="th-intro-prayer">${escapeHtml(cfg.prayerMain)}</span>
              <span class="th-intro-meta">0% · ${escapeHtml(this.statusLabel)}</span>
            </div>
            <div class="fj-progress-bar th-intro-progress-bar">
              <div class="fj-progress-fill th-intro-progress-fill" style="width:0%"></div>
            </div>
          </div>
          <div class="th-intro-skip-hint hidden">点击画面或按任意键进入</div>
        </div>
      </div>`;

    this.canvas = this.container.querySelector('.th-intro-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this._heroEl = this.container.querySelector('.th-intro-hero');
    this._barFillEl = this.container.querySelector('.th-intro-progress-fill');
    this._statusEl = this.container.querySelector('.th-intro-meta');
    this._skipHintEl = this.container.querySelector('.th-intro-skip-hint');
    this.ripple = createWaterRippleController(
      this.container.querySelector('.th-intro-ripple-host'),
      { reducedMotion: this.reducedMotion }
    );

    if (slots.introBg) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { this.bgImg = img; };
      img.src = slots.introBg;
    } else {
      this.bgImg = null;
    }

    this._resize();
    this._resizeHandler = () => {
      this._resize();
      this.ripple?.resize();
    };
    window.addEventListener('resize', this._resizeHandler);

    this._rippleHandler = e => {
      this.ripple?.spawn(e.clientX, e.clientY);
    };
    this.container.addEventListener('pointerdown', this._rippleHandler);

    this._skipHandler = e => {
      if (!this.ready || this.done) return;
      if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return;
      this._finish();
    };
    this.container.addEventListener('pointerdown', this._skipHandler);
    window.addEventListener('keydown', this._skipHandler);

    for (let i = 0; i < 8; i++) {
      this._spawnBubble(true);
    }

    this.container.classList.remove('hidden');
    requestAnimationFrame(() => {
      this._heroEl?.classList.add('is-shown');
    });

    this._renderFrame(this.startTime);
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

  setProgress({ percent = 0, label = '', done = false } = {}) {
    this.progress = Math.max(0, Math.min(100, Number(percent) || 0));
    if (label) this.statusLabel = label;
    if (this._barFillEl) {
      this._barFillEl.style.width = `${this.progress}%`;
    }
    if (this._statusEl) {
      this._statusEl.textContent = `${Math.round(this.progress)}% · ${this.statusLabel}`;
    }
    if (done) this.markReady();
  }

  markReady() {
    if (this.ready) return;
    this.ready = true;
    this.readyAt = performance.now();
    this.setProgress({ percent: 100, label: '已就绪' });
    this._skipHintEl?.classList.remove('hidden');
  }

  waitUntilDone() {
    return this._donePromise || Promise.resolve();
  }

  _finish() {
    if (this.done) return;
    this.done = true;
    if (this._resolveDone) {
      const fn = this._resolveDone;
      this._resolveDone = null;
      fn();
    }
  }

  _spawnBubble(prewarm = false) {
    this.bubbles.push({
      x: Math.random() * this.width,
      y: prewarm ? Math.random() * this.height : this.height + 32,
      r: 8 + Math.random() * 24,
      vy: 8 + Math.random() * 14,
      swayAmp: 6 + Math.random() * 10,
      swayFreq: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.24 + Math.random() * 0.32
    });
  }

  _drawImageCover(ctx, img, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
  }

  _renderFrame(now) {
    if (!this.ctx || !this.container) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    const elapsedMs = now - this.startTime;
    const elapsedSec = elapsedMs / 1000;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.bgImg) {
      this._drawImageCover(ctx, this.bgImg, this.width, this.height);
    } else {
      drawDreamcoreSky(ctx, this.width, this.height, elapsedSec, {
        reducedMotion: this.reducedMotion,
        mode: 'intro'
      });
    }

    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      if (!this.reducedMotion) {
        b.y -= b.vy * dt;
        if (b.y + b.r < -20) {
          b.y = this.height + b.r + 12;
          b.x = Math.random() * this.width;
        }
      }
      const bx = b.x + Math.sin(elapsedSec * b.swayFreq + b.phase) * b.swayAmp;
      drawAeroBubble(ctx, bx, b.y, b.r, b.alpha);
    }

    if (this.ready && !this.done && elapsedMs >= this.minDurationMs && (now - this.readyAt) >= 420) {
      this._finish();
    }

    if (!this.done) {
      this.raf = requestAnimationFrame(t => this._renderFrame(t));
    }
  }

  unmount() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
      this._resizeHandler = null;
    }
    if (this._rippleHandler) {
      this.container?.removeEventListener('pointerdown', this._rippleHandler);
      this._rippleHandler = null;
    }
    if (this._skipHandler) {
      this.container?.removeEventListener('pointerdown', this._skipHandler);
      window.removeEventListener('keydown', this._skipHandler);
      this._skipHandler = null;
    }
    this.ripple?.destroy();
    this.ripple = null;
    if (this.container) {
      this.container.classList.add('hidden');
      this.container.innerHTML = '';
    }
    this.canvas = null;
    this.ctx = null;
    this.bgImg = null;
    this._heroEl = null;
    this._barFillEl = null;
    this._statusEl = null;
    this._skipHintEl = null;
  }
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
