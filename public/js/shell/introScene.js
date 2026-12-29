/* introScene.js — 东方虹龙洞（TH18）风格序幕与「少女祈祷中」预缓存动画层 */
import { SHELL_CONFIG, renderOutlinedHtml } from './shellConfig.js';

const BUBBLE_COLORS = [15, 42, 78, 128, 178, 212, 268, 318];

export class IntroScene {
  constructor() {
    this.container = null;
    this.canvas = null;
    this.ctx = null;
    this.bgImg = null;
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.raf = null;
    this.startTime = 0;
    this.lastFrameTime = 0;
    this.reducedMotion = false;

    this.bubbles = [];
    this.bubbleSpawnAcc = 0;

    this.progress = 0;
    this.statusLabel = '正在连接服务器...';
    this.ready = false;
    this.readyAt = 0;
    this.done = false;
    this.minDurationMs = SHELL_CONFIG.intro.minDurationMs;
    this._resolveDone = null;
    this._donePromise = null;
    this._skipHandler = null;
    this._resizeHandler = null;
    this._bandEl = null;
    this._prayerEl = null;
    this._barFillEl = null;
    this._statusEl = null;
  }

  mount(container, { slots = {}, minDurationMs = SHELL_CONFIG.intro.minDurationMs, replayMode = false } = {}) {
    this.unmount();
    this.container = container;
    this.reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.minDurationMs = minDurationMs;
    this.progress = 0;
    this.statusLabel = replayMode ? '重播序幕预演' : '正在获取资源清单...';
    this.ready = false;
    this.readyAt = 0;
    this.done = false;
    this.bubbles = [];
    this.bubbleSpawnAcc = 0;
    this.startTime = performance.now();
    this.lastFrameTime = this.startTime;

    this._donePromise = new Promise(resolve => {
      this._resolveDone = resolve;
    });

    const cfg = SHELL_CONFIG.intro;
    const isWhitebox = !slots.introBg;

    this.container.innerHTML = `
      <canvas class="th-intro-canvas" aria-hidden="true"></canvas>
      ${isWhitebox ? `<div class="th-wb-pill is-intro-tag" aria-hidden="true">INTRO_BG · 默认白模（可放 public/img/ui/intro_bg.png 替换）</div>` : ''}
      <div class="th-intro-band">
        <div class="th-intro-line th-intro-title">${escapeHtml(cfg.title)}</div>
        <div class="th-intro-line th-intro-subtitle">${escapeHtml(cfg.subtitle)}</div>
        <div class="th-intro-line th-intro-disclaimer">${escapeHtml(cfg.disclaimer)}</div>
        <div class="th-intro-line th-intro-credit">
          <span class="th-intro-credit-pre">${escapeHtml(cfg.creditPrefix)}</span>
          <span class="th-intro-credit-name">${escapeHtml(cfg.creditName)}</span>
        </div>
      </div>
      <div class="th-prayer-box" aria-live="polite">
        <div class="th-prayer-main">${renderOutlinedHtml(cfg.prayerMain, 'prayer')}</div>
        <div class="th-prayer-sub">${escapeHtml(cfg.prayerSub)}</div>
        <div class="th-prayer-progress">
          <div class="th-prayer-bar"><div class="th-prayer-bar-fill"></div></div>
          <div class="th-prayer-meta">0% · ${escapeHtml(this.statusLabel)}</div>
        </div>
      </div>
      <div class="th-intro-skip-hint hidden">${replayMode ? '点击或按任意键返回菜单' : '点击或按任意键跳过等待'}</div>`;

    this.canvas = this.container.querySelector('.th-intro-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this._bandEl = this.container.querySelector('.th-intro-band');
    this._prayerEl = this.container.querySelector('.th-prayer-main');
    this._barFillEl = this.container.querySelector('.th-prayer-bar-fill');
    this._statusEl = this.container.querySelector('.th-prayer-meta');
    this._skipHintEl = this.container.querySelector('.th-intro-skip-hint');

    if (slots.introBg) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { this.bgImg = img; };
      img.src = slots.introBg;
    } else {
      this.bgImg = null;
    }

    this._resize();
    this._resizeHandler = () => this._resize();
    window.addEventListener('resize', this._resizeHandler);

    this._skipHandler = (e) => {
      if (!this.ready || this.done) return;
      if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return;
      this._finish();
    };
    this.container.addEventListener('pointerdown', this._skipHandler);
    window.addEventListener('keydown', this._skipHandler);

    // 预置若干光环气泡，避免首帧右下角空旷
    for (let i = 0; i < 11; i++) {
      this._spawnBubble(true);
    }

    this.container.classList.remove('hidden');
    requestAnimationFrame(() => {
      this._bandEl?.classList.add('is-shown');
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
    this.setProgress({ percent: 100, label: '准备就绪' });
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
    const anchorX = this.width - Math.min(220, this.width * 0.16);
    const anchorY = this.height - Math.min(96, this.height * 0.14);
    const spreadX = Math.min(280, this.width * 0.24);
    const spreadY = 72;
    const baseHue = BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)] + (Math.random() * 24 - 12);
    const maxLife = 1.6 + Math.random() * 1.4;
    const ringCount = Math.random() < 0.45 ? 3 : 2;
    const rings = [];
    for (let i = 0; i < ringCount; i++) {
      rings.push({
        ratio: 1 - i * 0.24,
        hueShift: i * 32,
        lw: i === 0 ? 1.8 : 1.15
      });
    }
    this.bubbles.push({
      x: anchorX + (Math.random() - 0.5) * spreadX,
      y: anchorY + (Math.random() - 0.5) * spreadY,
      baseR: 9 + Math.random() * 17,
      hue: (baseHue + 360) % 360,
      life: prewarm ? Math.random() * maxLife * 0.85 : 0,
      maxLife,
      vy: 14 + Math.random() * 22,
      swayAmp: 6 + Math.random() * 10,
      swayFreq: 1.4 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      rings
    });
  }

  _drawDefaultBackdrop(ctx, w, h, elapsedSec) {
    // 仿 TH18 序幕：上半部清新薄荷/天青/暖金，下半部柔粉/浅金/鸢尾光晕，衬托中央暗带
    const topGrad = ctx.createLinearGradient(0, 0, w, h * 0.56);
    topGrad.addColorStop(0, '#c8ecd6');
    topGrad.addColorStop(0.32, '#8cd6e6');
    topGrad.addColorStop(0.68, '#d9f0b0');
    topGrad.addColorStop(1, '#f4e89c');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, h * 0.55);

    const botGrad = ctx.createLinearGradient(0, h * 0.48, w, h);
    botGrad.addColorStop(0, '#e8d8b0');
    botGrad.addColorStop(0.38, '#f0a6d4');
    botGrad.addColorStop(0.72, '#ffd28e');
    botGrad.addColorStop(1, '#c8b8f2');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h * 0.48, w, h * 0.52);

    // 柔和光斑（隐喻花丛与棱镜散射）
    const drift = this.reducedMotion ? 0 : Math.sin(elapsedSec * 0.35) * 24;
    const spots = [
      { x: w * 0.16 + drift, y: h * 0.14, r: w * 0.24, col: 'rgba(255, 252, 210, 0.45)' },
      { x: w * 0.52 - drift * 0.7, y: h * 0.10, r: w * 0.20, col: 'rgba(110, 178, 255, 0.34)' },
      { x: w * 0.84 + drift * 0.5, y: h * 0.18, r: w * 0.22, col: 'rgba(130, 232, 166, 0.40)' },
      { x: w * 0.22 - drift * 0.5, y: h * 0.88, r: w * 0.26, col: 'rgba(255, 164, 198, 0.48)' },
      { x: w * 0.62 + drift * 0.6, y: h * 0.92, r: w * 0.28, col: 'rgba(255, 216, 134, 0.46)' },
      { x: w * 0.90 - drift * 0.4, y: h * 0.84, r: w * 0.22, col: 'rgba(196, 152, 255, 0.44)' }
    ];
    for (const sp of spots) {
      const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r);
      g.addColorStop(0, sp.col);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sp.x - sp.r, sp.y - sp.r, sp.r * 2, sp.r * 2);
    }

    // 几束斜向浅青/浅紫光带（呼应 TH18 顶部彩带）
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#4e7ae6';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.26);
    ctx.quadraticCurveTo(w * 0.32, h * 0.08, w * 0.68, h * 0.22);
    ctx.lineTo(w * 0.68, h * 0.16);
    ctx.quadraticCurveTo(w * 0.32, h * 0.02, 0, h * 0.20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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

  _drawSeigaiha(ctx, w, h, elapsedSec) {
    const r = Math.max(82, Math.min(126, w * 0.088));
    const dx = r * 1.92;
    const dy = r * 0.66;
    const shiftX = this.reducedMotion ? 0 : (elapsedSec * 14) % dx;
    const shiftY = this.reducedMotion ? 0 : Math.sin(elapsedSec * 0.22) * 8;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.34)';
    ctx.lineWidth = Math.max(6, r * 0.095);
    ctx.lineCap = 'butt';

    const rows = Math.ceil(h / dy) + 3;
    const cols = Math.ceil(w / dx) + 3;
    for (let row = -1; row < rows; row++) {
      const cy = row * dy + shiftY;
      const odd = (row & 1) ? dx * 0.5 : 0;
      for (let col = -2; col < cols; col++) {
        const cx = col * dx + odd + shiftX;
        for (let k = 0; k < 4; k++) {
          const rad = r * (1 - k * 0.21);
          if (rad <= 4) continue;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, Math.PI * 1.06, Math.PI * 1.94, false);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  _updateAndDrawBubbles(ctx, dt, elapsedSec) {
    if (!this.reducedMotion) {
      this.bubbleSpawnAcc += dt;
      if (this.bubbleSpawnAcc >= 0.16 && this.bubbles.length < 18) {
        this.bubbleSpawnAcc = 0;
        this._spawnBubble(false);
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      if (!this.reducedMotion) {
        b.life += dt;
        b.y -= b.vy * dt;
      }
      if (b.life >= b.maxLife) {
        this.bubbles.splice(i, 1);
        continue;
      }
      const p = b.life / b.maxLife;
      const alpha = p < 0.18 ? (p / 0.18) : (1 - (p - 0.18) / 0.82);
      const scale = 0.55 + p * 0.72;
      const cx = b.x + Math.sin(elapsedSec * b.swayFreq + b.phase) * b.swayAmp;
      const cy = b.y;

      for (const ring of b.rings) {
        const rad = b.baseR * ring.ratio * scale;
        const hue = (b.hue + ring.hueShift + elapsedSec * 18) % 360;
        ctx.strokeStyle = `hsla(${hue.toFixed(0)}, 90%, 72%, ${(alpha * 0.82).toFixed(3)})`;
        ctx.lineWidth = ring.lw;
        ctx.shadowColor = `hsla(${hue.toFixed(0)}, 95%, 68%, ${(alpha * 0.75).toFixed(3)})`;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderFrame(now) {
    if (!this.ctx || !this.container) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    const elapsedMs = now - this.startTime;
    const elapsedSec = elapsedMs / 1000;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    if (this.bgImg) {
      this._drawImageCover(ctx, this.bgImg, w, h);
    } else {
      this._drawDefaultBackdrop(ctx, w, h, elapsedSec);
    }

    this._drawSeigaiha(ctx, w, h, elapsedSec);
    this._updateAndDrawBubbles(ctx, dt, elapsedSec);

    // 「少女祈祷中」柔和呼吸脉冲（0.45 ↔ 1.0）
    if (this._prayerEl) {
      const pulse = this.reducedMotion ? 1 : (0.72 + 0.28 * Math.sin(elapsedSec * 4.4));
      this._prayerEl.style.opacity = pulse.toFixed(3);
    }

    // 至少展示 minDurationMs 且资源预缓存完成后自动进入菜单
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
    if (this._skipHandler) {
      this.container?.removeEventListener('pointerdown', this._skipHandler);
      window.removeEventListener('keydown', this._skipHandler);
      this._skipHandler = null;
    }
    if (this.container) {
      this.container.classList.add('hidden');
      this.container.innerHTML = '';
    }
    this.canvas = null;
    this.ctx = null;
    this.bgImg = null;
    this._bandEl = null;
    this._prayerEl = null;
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
