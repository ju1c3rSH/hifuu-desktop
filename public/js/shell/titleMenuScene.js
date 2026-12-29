/* titleMenuScene.js — 东方虹龙洞（TH18）风格主菜单与 Default 白模槽位层 */
import { audio } from '../ui/audio.js';
import { SHELL_CONFIG, renderOutlinedHtml } from './shellConfig.js';

export class TitleMenuScene {
  constructor() {
    this.container = null;
    this.canvas = null;
    this.ctx = null;
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.raf = null;
    this.active = false;
    this.startTime = 0;
    this.reducedMotion = false;

    this.slots = { introBg: null, titleBg: null, titleChar: null, titleLogo: null };
    this.onAction = () => {};
    this.isModalOpen = () => false;

    this.menuEls = [];
    this.activeIndex = 0;
    this.confirming = false;
    this.showGuides = true;

    this._resizeHandler = null;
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

    const hasAnyWhitebox = !this.slots.titleBg || !this.slots.titleChar || !this.slots.titleLogo;

    const bgHtml = this.slots.titleBg
      ? `<img class="th-title-bg-img" src="${escapeHtml(this.slots.titleBg)}" alt="">`
      : '';

    const charHtml = this.slots.titleChar
      ? `<img class="th-title-char-img" src="${escapeHtml(this.slots.titleChar)}" alt="主视觉立绘">`
      : `
        <div class="th-wb-char" aria-label="人物立绘白模占位">
          <div class="th-wb-char-ring" aria-hidden="true"></div>
          <div class="th-wb-char-silhouette" aria-hidden="true">
            <span class="th-wb-char-hat"></span>
            <span class="th-wb-char-head"></span>
            <span class="th-wb-char-torso"></span>
          </div>
          <div class="th-wb-guide th-wb-char-spec">
            <b>${escapeHtml(SHELL_CONFIG.whiteboxSlots.titleChar.label)}</b>
            <span>${escapeHtml(SHELL_CONFIG.whiteboxSlots.titleChar.spec)}</span>
            <small>${escapeHtml(SHELL_CONFIG.whiteboxSlots.titleChar.path)}</small>
          </div>
        </div>`;

    const logoHtml = this.slots.titleLogo
      ? `<img class="th-title-logo-img" src="${escapeHtml(this.slots.titleLogo)}" alt="秘封·平行世界：残留">`
      : `
        <div class="th-wb-logo" aria-label="秘封·平行世界：残留">
          <div class="th-wb-logo-row">
            <span class="th-wb-logo-prefix">
              ${renderOutlinedHtml('秘封', 'logo')}
            </span>
            <span class="th-wb-logo-main">
              ${renderOutlinedHtml('平行', 'accent')}${renderOutlinedHtml('世界', 'logo')}
            </span>
            <span class="th-wb-logo-seal" aria-hidden="true">残留</span>
          </div>
          <div class="th-wb-logo-sub-bar">
            <span class="th-wb-logo-sub">Parallel World : Residue</span>
          </div>
          <div class="th-wb-guide th-wb-logo-spec">
            ${escapeHtml(SHELL_CONFIG.whiteboxSlots.titleLogo.label)} · ${escapeHtml(SHELL_CONFIG.whiteboxSlots.titleLogo.spec)}
          </div>
        </div>`;

    const menuHtml = SHELL_CONFIG.menuItems.map((item, idx) => `
      <button type="button" class="th-menu-item" data-title-act="${escapeHtml(item.id)}" data-idx="${idx}" aria-label="${escapeHtml(item.zh)} (${escapeHtml(item.en)})">
        <span class="th-menu-zh">${escapeHtml(item.zh)}</span>
        <span class="th-menu-label">
          <span class="th-menu-layer-normal">${renderOutlinedHtml(item.en, 'normal')}</span>
          <span class="th-menu-layer-active">${renderOutlinedHtml(item.en, 'active')}</span>
          <span class="th-menu-layer-disabled">${renderOutlinedHtml(item.en, 'disabled')}</span>
        </span>
      </button>`).join('');

    this.container.innerHTML = `
      ${bgHtml}
      <canvas class="th-title-canvas" aria-hidden="true"></canvas>
      <div class="vn-title-fx-host" aria-hidden="true"></div>
      <div class="th-title-char-slot">${charHtml}</div>
      <div class="th-title-logo-slot">${logoHtml}</div>
      <nav class="th-title-menu" aria-label="主菜单">${menuHtml}</nav>
      <div class="th-title-footer">
        <div class="th-title-version">${renderOutlinedHtml(SHELL_CONFIG.version, 'logo')}</div>
        <div class="th-title-copy">${escapeHtml(SHELL_CONFIG.copyright)}</div>
      </div>
      ${hasAnyWhitebox ? `
        <div class="th-wb-controls">
          ${!this.slots.titleBg ? `<span class="th-wb-pill th-wb-guide">TITLE_BG · 1920×1080 白模</span>` : ''}
          <button type="button" class="th-btn th-wb-toggle" data-wb-toggle="1">隐藏白模标尺</button>
        </div>` : ''}`;

    this.canvas = this.container.querySelector('.th-title-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.menuEls = Array.from(this.container.querySelectorAll('.th-menu-item'));

    this.menuEls.forEach((btn, idx) => {
      btn.addEventListener('pointerenter', () => {
        if (this.confirming || btn.classList.contains('is-disabled')) return;
        this._setActiveIndex(idx, { playSound: this.activeIndex !== idx });
      });
      btn.addEventListener('click', () => {
        if (this.confirming || btn.classList.contains('is-disabled')) return;
        this._setActiveIndex(idx, { playSound: false });
        this._confirmActive();
      });
    });

    const wbBtn = this.container.querySelector('[data-wb-toggle]');
    wbBtn?.addEventListener('click', e => {
      e.stopPropagation();
      audio.play('toggle');
      this.setWhiteboxGuides(!this.showGuides);
    });

    this._resizeHandler = () => this._resize();
    window.addEventListener('resize', this._resizeHandler);

    this._keyHandler = (e) => {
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
      } else if (e.code === 'Escape' || e.code === 'KeyX') {
        e.preventDefault();
        const lastIdx = this._findLastEnabledIndex();
        if (lastIdx >= 0 && lastIdx !== this.activeIndex) {
          audio.play('close');
          this._setActiveIndex(lastIdx, { playSound: false });
        }
      }
    };
    window.addEventListener('keydown', this._keyHandler);

    this._resize();
  }

  getFxHost() {
    return this.container ? this.container.querySelector('.vn-title-fx-host') : null;
  }

  setWhiteboxGuides(on) {
    this.showGuides = !!on;
    this.container?.classList.toggle('hide-wb-guides', !this.showGuides);
    const btn = this.container?.querySelector('[data-wb-toggle]');
    if (btn) btn.textContent = this.showGuides ? '隐藏白模标尺' : '显示白模标尺';
  }

  show({ hasAutoSave = false } = {}) {
    if (!this.container) return;
    this.active = true;
    this.confirming = false;
    this.startTime = performance.now();
    this.container.classList.remove('hidden');

    // 更新 Continue 禁用状态
    this.menuEls.forEach((btn, idx) => {
      const item = SHELL_CONFIG.menuItems[idx];
      const disabled = Boolean(item.requiresAutoSave && !hasAutoSave);
      btn.classList.toggle('is-disabled', disabled);
      btn.disabled = disabled;
      btn.classList.remove('is-entered', 'is-confirming', 'is-shake');
    });

    // 恢复或重置高亮到首个可用项（Game Start）
    const defaultIdx = this.menuEls.findIndex(b => !b.classList.contains('is-disabled'));
    this._setActiveIndex(defaultIdx >= 0 ? defaultIdx : 0, { playSound: false, skipShake: true });

    // 仿 TH18 右侧逐项交错滑入
    this.menuEls.forEach((btn, idx) => {
      setTimeout(() => {
        if (this.active && this.container?.contains(btn)) {
          btn.classList.add('is-entered');
        }
      }, 60 + idx * 52);
    });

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

  _findLastEnabledIndex() {
    for (let i = this.menuEls.length - 1; i >= 0; i--) {
      if (!this.menuEls[i].classList.contains('is-disabled')) return i;
    }
    return -1;
  }

  _moveSelection(delta) {
    const n = this.menuEls.length;
    if (!n) return;
    let idx = this.activeIndex;
    for (let step = 0; step < n; step++) {
      idx = (idx + delta + n) % n;
      if (!this.menuEls[idx].classList.contains('is-disabled')) {
        this._setActiveIndex(idx, { playSound: true });
        return;
      }
    }
  }

  _setActiveIndex(idx, { playSound = false, skipShake = false } = {}) {
    if (!this.menuEls[idx] || this.menuEls[idx].classList.contains('is-disabled')) return;
    this.activeIndex = idx;
    this.menuEls.forEach((btn, i) => {
      const isAct = i === idx;
      btn.classList.toggle('is-active', isAct);
      btn.classList.remove('is-shake');
    });
    if (!skipShake) {
      const target = this.menuEls[idx];
      void target.offsetWidth;
      target.classList.add('is-shake');
    }
    if (playSound) audio.play('select');
  }

  _confirmActive() {
    const btn = this.menuEls[this.activeIndex];
    if (!btn || btn.classList.contains('is-disabled') || this.confirming) return;
    const act = btn.dataset.titleAct;
    this.confirming = true;
    audio.play('click');
    btn.classList.add('is-confirming');
    setTimeout(() => {
      btn.classList.remove('is-confirming');
      this.confirming = false;
      this.onAction(act);
    }, 200);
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

  _drawDefaultBg(ctx, w, h, t) {
    // 仿 TH18 主菜单棱镜彩虹雾光底（低明度对比区域保护右侧白字）
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#4f3a6e');
    base.addColorStop(0.32, '#2d5c7c');
    base.addColorStop(0.65, '#3b7376');
    base.addColorStop(1, '#4c4666');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const wave = this.reducedMotion ? 0 : Math.sin(t * 0.45) * 28;
    const auroras = [
      { x: w * 0.14 + wave, y: h * 0.28, r: w * 0.42, c: 'rgba(255, 118, 212, 0.44)' },
      { x: w * 0.56 - wave, y: h * 0.34, r: w * 0.40, c: 'rgba(72, 245, 208, 0.36)' },
      { x: w * 0.88, y: h * 0.16 + wave * 0.5, r: w * 0.34, c: 'rgba(244, 232, 128, 0.34)' },
      { x: w * 0.12, y: h * 0.84, r: w * 0.36, c: 'rgba(130, 152, 255, 0.32)' },
      { x: w * 0.78 - wave * 0.6, y: h * 0.78, r: w * 0.36, c: 'rgba(156, 235, 148, 0.28)' }
    ];
    for (const a of auroras) {
      const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r);
      g.addColorStop(0, a.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // 柔和暗化遮罩（保证秘封夜间气质 + 右侧菜单清晰可读）
    const veil = ctx.createLinearGradient(0, 0, w, 0);
    veil.addColorStop(0, 'rgba(10, 12, 24, 0.24)');
    veil.addColorStop(0.55, 'rgba(8, 12, 22, 0.16)');
    veil.addColorStop(1, 'rgba(8, 12, 22, 0.46)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);

    // 纤细星轨与树枝剪影（静态轻描）
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 238, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, h * 0.92);
    ctx.quadraticCurveTo(w * 0.16, h * 0.42, w * 0.28, h * 0.06);
    ctx.moveTo(w * 0.94, h * 0.94);
    ctx.quadraticCurveTo(w * 0.80, h * 0.46, w * 0.70, h * 0.02);
    ctx.stroke();

    // 中央淡淡 03:17 接缝竖线
    const seamGrad = ctx.createLinearGradient(0, 0, 0, h);
    seamGrad.addColorStop(0, 'rgba(255,255,255,0)');
    seamGrad.addColorStop(0.5, 'rgba(255, 246, 222, 0.26)');
    seamGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = seamGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();
    ctx.restore();
  }

  _drawPaperStreamers(ctx, w, h, t) {
    // 仿 TH18 右侧主菜单后方的飘动纸垂 / 彩带
    ctx.save();
    const sway = this.reducedMotion ? 0 : Math.sin(t * 0.9) * 14;
    ctx.beginPath();
    ctx.moveTo(w * 0.84, h * 0.14);
    ctx.bezierCurveTo(w * 0.92 + sway, h * 0.30, w * 0.76 - sway * 0.5, h * 0.50, w * 0.91 + sway * 0.8, h * 0.68);
    ctx.bezierCurveTo(w * 0.95 + sway, h * 0.74, w * 0.80, h * 0.84, w * 0.68, h * 0.88);
    ctx.lineTo(w * 0.66, h * 0.85);
    ctx.bezierCurveTo(w * 0.78, h * 0.80, w * 0.90 + sway * 0.6, h * 0.72, w * 0.87 + sway * 0.7, h * 0.66);
    ctx.bezierCurveTo(w * 0.72 - sway * 0.5, h * 0.48, w * 0.88 + sway, h * 0.28, w * 0.80, h * 0.14);
    ctx.closePath();

    const grad = ctx.createLinearGradient(w * 0.68, h * 0.14, w * 0.94, h * 0.88);
    grad.addColorStop(0, 'rgba(240, 250, 255, 0.72)');
    grad.addColorStop(0.5, 'rgba(208, 226, 255, 0.56)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.68)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 36, 56, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 第二条较细纸带
    ctx.beginPath();
    ctx.moveTo(w * 0.78, h * 0.26);
    ctx.quadraticCurveTo(w * 0.95 - sway * 0.7, h * 0.46, w * 0.86 + sway * 0.5, h * 0.76);
    ctx.strokeStyle = 'rgba(232, 244, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  _renderLoop(now) {
    if (!this.active || !this.ctx) return;
    const t = (now - this.startTime) / 1000;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (!this.slots.titleBg) {
      this._drawDefaultBg(ctx, this.width, this.height, t);
    }
    this._drawPaperStreamers(ctx, this.width, this.height, t);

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
    if (this._keyHandler) {
      window.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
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
