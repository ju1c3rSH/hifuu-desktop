/* endingCreditsPlayer.js - 可复用真结局「黑屏升华 → Rolling 借物表 → Press any button」播放器
 *
 * 设计目标：
 *   1. 与具体剧情解耦：任意 .script 只需声明 `@credits <id> src="stories/xxx.credits.json"`
 *      并挂载到 `ENDING ... credits="<id>"` 或独立指令 `CREDITS <id>` 即可直接复用。
 *   2. 音频无缝续播：若进入前 BGM（如 hifuu_finale）已经在淡入播放，则不重头播放，仅平滑微调音量。
 *   3. 三段式演出：黑场升华幻灯片 → 垂直平滑 Rolling 借物表（支持按住 Space/左键加速） →
 *      定格显示 "Press any button to return main page"（兼容键盘、鼠标、触摸、手柄）。
 */

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const DEFAULT_RETURN_TEXT = 'Press any button to return main page';
const IGNORED_KEYS = new Set([
  'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock',
  'F5', 'F11', 'F12'
]);

const FALLBACK_MANIFEST = {
  id: 'default',
  audio: { track: null, volume: 0.56, fadeMs: 2200, loop: true },
  theme: { accent: '#e6dcc2', subAccent: '#b8b09c' },
  blackLeadInMs: 900,
  sublimation: { slides: [] },
  rolling: {
    speedPxPerSec: 44,
    fastMultiplier: 3.6,
    hero: { title: '秘封俱乐部：〇', sub: 'Touhou Project Fan Work' },
    sections: [
      { title: 'STAFF', items: [{ role: '文案', name: '太玄' }, { role: '程序', name: '芙芷汀兰' }] },
      { title: '原作', items: [{ role: '原作', name: '上海爱丽丝幻乐团' }] }
    ],
    notice: { text: '本作品使用生成式人工智能辅助创作' },
    fin: { quote: 'Fin.' }
  },
  returnPrompt: {
    text: DEFAULT_RETURN_TEXT,
    delayMs: 650,
    armDelayMs: 500
  }
};

export class EndingCreditsPlayer {
  constructor({ host = document.body } = {}) {
    this.host = host;
    this.rootEl = null;
    this.isPlaying = false;
    this._phase = 'idle'; // idle | lead | sublimation | rolling | final | leaving
    this._runToken = 0;
    this._rafId = null;
    this._gpRafId = null;
    this._timers = new Set();
    this._listeners = [];
    this._onReturn = null;
    this._audio = null;
    this._manifest = null;
    this._stats = null;
    this._fastHeld = false;
    this._advanceSlideFn = null;
    this._hintTimer = null;
    this._returnArmed = false;
    this._returnTriggered = false;
    this._finReady = false;
    this._prevGpButtons = [];
  }

  _setTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _clearTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    if (this._hintTimer) {
      clearTimeout(this._hintTimer);
      this._hintTimer = null;
    }
  }

  _listen(target, type, handler, opts) {
    target.addEventListener(type, handler, opts);
    this._listeners.push(() => target.removeEventListener(type, handler, opts));
  }

  _clearListeners() {
    for (const off of this._listeners) off();
    this._listeners.length = 0;
  }

  async _loadManifest(manifestOrUrl) {
    if (manifestOrUrl && typeof manifestOrUrl === 'object') {
      return Object.assign({}, FALLBACK_MANIFEST, manifestOrUrl);
    }
    if (typeof manifestOrUrl === 'string' && manifestOrUrl.trim()) {
      try {
        const res = await fetch(manifestOrUrl, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json && typeof json === 'object') {
            return Object.assign({}, FALLBACK_MANIFEST, json);
          }
        }
      } catch (_) {}
    }
    return FALLBACK_MANIFEST;
  }

  _renderShell(manifest, stats) {
    const theme = manifest.theme || {};
    const rolling = manifest.rolling || {};
    const hero = rolling.hero || {};
    const fin = rolling.fin || {};
    const notice = rolling.notice || null;
    const promptText = (manifest.returnPrompt && manifest.returnPrompt.text) || DEFAULT_RETURN_TEXT;

    const sectionsHtml = (rolling.sections || []).map(sec => {
      const secTitle = sec.title || '';
      const hideDupRole = (sec.items || []).length === 1 && sec.items[0].role === secTitle;
      return `
      <div class="cr-section">
        <div class="cr-section-head">
          <div class="cr-section-title">${escapeHtml(secTitle)}</div>
        </div>
        ${(sec.items || []).map(item => `
          <div class="cr-row">
            ${(item.role && !hideDupRole) ? `<div class="cr-role">${escapeHtml(item.role)}</div>` : ''}
            ${item.name ? `<div class="cr-name">${escapeHtml(item.name)}</div>` : ''}
            ${item.detail ? `<div class="cr-detail">${escapeHtml(item.detail)}</div>` : ''}
          </div>
        `).join('')}
      </div>
    `;
    }).join('');

    const noticeHtml = notice && notice.text
      ? `<div class="cr-notice">${escapeHtml(notice.text)}</div>`
      : '';

    const el = document.createElement('div');
    el.className = 'vn-credits-root';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '片尾与制作人员');
    if (theme.accent) el.style.setProperty('--cr-accent', theme.accent);
    if (theme.subAccent) el.style.setProperty('--cr-sub-accent', theme.subAccent);

    el.innerHTML = `
      <div class="cr-ambient" aria-hidden="true"></div>
      <div class="cr-sublimation-stage"></div>
      <div class="cr-roll-viewport">
        <div class="cr-roll-track">
          <div class="cr-hero">
            ${hero.sub ? `<div class="cr-hero-sub">${escapeHtml(hero.sub)}</div>` : ''}
            <h1 class="cr-hero-title">${escapeHtml(hero.title || '')}</h1>
          </div>
          ${sectionsHtml}
          ${noticeHtml}
          <div class="cr-fin-block">
            ${fin.quote ? `<div class="cr-fin-quote">${escapeHtml(fin.quote)}</div>` : ''}
            ${fin.thanks ? `<div class="cr-fin-thanks">${escapeHtml(fin.thanks)}</div>` : ''}
          </div>
        </div>
      </div>
      <div class="cr-final-stage">
        ${fin.quote ? `<div class="cr-fin-quote">${escapeHtml(fin.quote)}</div>` : ''}
        ${fin.thanks ? `<div class="cr-fin-thanks">${escapeHtml(fin.thanks)}</div>` : ''}
        <div class="cr-press-any">${escapeHtml(promptText)}</div>
      </div>
      <div class="cr-hint">按住 Space / 鼠标左键 加速 · Esc 跳至终幕</div>
      <div class="cr-speed-badge">&gt;&gt;&gt; 3.6×</div>
    `;
    return el;
  }

  _flashHint() {
    const hint = this.rootEl?.querySelector('.cr-hint');
    if (!hint) return;
    hint.classList.add('is-shown');
    if (this._hintTimer) clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => {
      hint.classList.remove('is-shown');
    }, 3400);
  }

  _setFast(on) {
    this._fastHeld = !!on;
    const badge = this.rootEl?.querySelector('.cr-speed-badge');
    if (badge) badge.classList.toggle('is-fast', this._fastHeld && this._phase === 'rolling');
  }

  _syncAudio(audio, manifest, overrideBgm = null, overrideVol = null) {
    if (!audio) return;
    audio.ambience?.(null, { fade: 1400 });
    audio.bed?.(null);

    const cfg = manifest.audio || {};
    const targetTrack = overrideBgm || cfg.track;
    if (!targetTrack) return;

    const targetVol = overrideVol != null ? overrideVol : (cfg.volume != null ? cfg.volume : 0.56);
    const fadeMs = cfg.fadeMs != null ? cfg.fadeMs : 2200;
    const loop = cfg.loop !== false;

    const cur = audio.getCurrentMusic ? audio.getCurrentMusic() : null;
    if (cur && cur.name === targetTrack && !cur.paused) {
      // 同曲无缝续播：仅平滑微调音量，不重置进度
      audio.music(targetTrack, { volume: targetVol, fade: Math.min(fadeMs, 1600), loop });
    } else {
      audio.music(targetTrack, { volume: targetVol, fade: fadeMs, loop });
    }
  }

  async play(manifestOrUrl, { audio = null, stats = null, onReturnMainPage = null, bgm = null, vol = null } = {}) {
    this.stop();
    const token = ++this._runToken;
    this.isPlaying = true;
    this._audio = audio;
    this._onReturn = onReturnMainPage;
    this._stats = stats;
    this._returnArmed = false;
    this._returnTriggered = false;
    this._finReady = false;
    this._prevGpButtons = [];

    const manifest = await this._loadManifest(manifestOrUrl);
    if (token !== this._runToken) return;
    this._manifest = manifest;

    this.rootEl = this._renderShell(manifest, stats);
    this.host.appendChild(this.rootEl);
    void this.rootEl.offsetWidth;
    this.rootEl.classList.add('is-visible');

    this._syncAudio(audio, manifest, bgm, vol);
    this._bindControls(token);

    this._phase = 'lead';
    const leadMs = manifest.blackLeadInMs != null ? manifest.blackLeadInMs : 950;
    this._setTimer(() => {
      if (token !== this._runToken) return;
      this._flashHint();
      this._runSublimation(token);
    }, leadMs);
  }

  _bindControls(token) {
    this._listen(window, 'keydown', e => {
      if (token !== this._runToken || !this.isPlaying) return;

      if (this._phase === 'final') {
        if (!this._returnArmed || this._returnTriggered) return;
        if (IGNORED_KEYS.has(e.key) || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        e.stopPropagation();
        this._triggerReturn();
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this._enterFinalStage(token);
        return;
      }

      if (this._phase === 'sublimation') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (this._advanceSlideFn) this._advanceSlideFn();
        }
        return;
      }

      if (this._phase === 'rolling') {
        if (e.code === 'Space' || e.code === 'ArrowDown') {
          e.preventDefault();
          this._setFast(true);
        }
      }
    }, true);

    this._listen(window, 'keyup', e => {
      if (e.code === 'Space' || e.code === 'ArrowDown') this._setFast(false);
    });

    this._listen(this.rootEl, 'pointermove', () => {
      if (this._phase === 'sublimation' || this._phase === 'rolling') this._flashHint();
    }, { passive: true });

    this._listen(this.rootEl, 'pointerdown', e => {
      if (token !== this._runToken || !this.isPlaying) return;
      if (this._phase === 'final') {
        if (!this._returnArmed || this._returnTriggered) return;
        e.preventDefault();
        e.stopPropagation();
        this._triggerReturn();
        return;
      }
      if (this._phase === 'sublimation') {
        if (this._advanceSlideFn) this._advanceSlideFn();
        return;
      }
      if (this._phase === 'rolling') {
        this._setFast(true);
      }
    });

    this._listen(window, 'pointerup', () => this._setFast(false));
    this._listen(window, 'pointercancel', () => this._setFast(false));
  }

  _runSublimation(token) {
    const slides = (this._manifest.sublimation && Array.isArray(this._manifest.sublimation.slides))
      ? this._manifest.sublimation.slides
      : [];
    const stage = this.rootEl?.querySelector('.cr-sublimation-stage');
    if (!stage || !slides.length) {
      this._startRolling(token);
      return;
    }

    this._phase = 'sublimation';
    stage.classList.add('is-active');
    let idx = 0;

    const showSlide = () => {
      if (token !== this._runToken || this._phase !== 'sublimation') return;
      if (idx >= slides.length) {
        stage.classList.remove('is-active');
        this._advanceSlideFn = null;
        this._setTimer(() => {
          if (token === this._runToken && this._phase === 'sublimation') {
            this._startRolling(token);
          }
        }, 700);
        return;
      }

      const sl = slides[idx++];
      const lines = Array.isArray(sl.lines) ? sl.lines : [];
      const lineDelay = sl.lineDelayMs != null ? sl.lineDelayMs : 820;
      const holdMs = sl.holdMs != null ? sl.holdMs : 3400;

      const card = document.createElement('div');
      card.className = 'cr-slide';
      card.innerHTML = lines.map(ln => {
        const isObj = ln && typeof ln === 'object';
        const txt = isObj ? ln.text : String(ln || '');
        const cls = isObj && ln.accent ? 'cr-slide-line cr-soft-text is-accent' : 'cr-slide-line cr-soft-text';
        return `<div class="${cls}">${escapeHtml(txt)}</div>`;
      }).join('');
      stage.innerHTML = '';
      stage.appendChild(card);

      const lineEls = Array.from(card.querySelectorAll('.cr-slide-line'));
      let revealedAll = false;
      let leaving = false;
      let autoAdvanceId = null;

      const dismiss = () => {
        if (leaving || token !== this._runToken || this._phase !== 'sublimation') return;
        leaving = true;
        if (autoAdvanceId) clearTimeout(autoAdvanceId);
        this._advanceSlideFn = null;
        card.classList.remove('is-shown');
        card.classList.add('is-fading');
        this._setTimer(() => showSlide(), 900);
      };

      this._advanceSlideFn = () => {
        if (!revealedAll) {
          revealedAll = true;
          lineEls.forEach(el => el.classList.add('is-revealed'));
          if (autoAdvanceId) clearTimeout(autoAdvanceId);
          autoAdvanceId = this._setTimer(dismiss, Math.min(2200, holdMs));
        } else {
          dismiss();
        }
      };

      requestAnimationFrame(() => {
        card.classList.add('is-shown');
        lineEls.forEach((el, i) => {
          this._setTimer(() => {
            if (token !== this._runToken || leaving) return;
            el.classList.add('is-revealed');
            if (i === lineEls.length - 1) {
              revealedAll = true;
              autoAdvanceId = this._setTimer(dismiss, holdMs);
            }
          }, 260 + i * lineDelay);
        });
      });
    };

    showSlide();
  }

  _startRolling(token) {
    if (token !== this._runToken) return;
    const viewport = this.rootEl?.querySelector('.cr-roll-viewport');
    const track = this.rootEl?.querySelector('.cr-roll-track');
    const finEl = this.rootEl?.querySelector('.cr-roll-track .cr-fin-block');
    if (!viewport || !track) {
      this._enterFinalStage(token);
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      this._enterFinalStage(token);
      return;
    }

    this._phase = 'rolling';
    this._setFast(false);
    viewport.classList.add('is-active');

    const rollCfg = this._manifest.rolling || {};
    const baseSpeed = rollCfg.speedPxPerSec != null ? rollCfg.speedPxPerSec : 46;
    const fastMult = rollCfg.fastMultiplier != null ? rollCfg.fastMultiplier : 3.6;

    const vh = viewport.clientHeight || window.innerHeight;
    let y = vh * 0.92;
    const finCenterOffset = finEl
      ? (finEl.offsetTop + finEl.offsetHeight / 2)
      : (track.scrollHeight * 0.88);
    const stopY = vh * 0.5 - finCenterOffset;
    let lastTs = performance.now();

    track.style.transform = `translate3d(-50%, ${y.toFixed(1)}px, 0)`;

    const tick = ts => {
      if (token !== this._runToken || this._phase !== 'rolling') return;
      const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const mult = this._fastHeld ? fastMult : 1;
      y -= baseSpeed * mult * dt;
      if (y <= stopY) {
        y = stopY;
        track.style.transform = `translate3d(-50%, ${y.toFixed(1)}px, 0)`;
        this._rafId = null;
        this._setFast(false);
        this._enterFinalStage(token, { smoothHandoff: true });
        return;
      }
      track.style.transform = `translate3d(-50%, ${y.toFixed(1)}px, 0)`;
      this._rafId = requestAnimationFrame(tick);
    };

    this._rafId = requestAnimationFrame(tick);
  }

  _enterFinalStage(token, { smoothHandoff = false } = {}) {
    if (token !== this._runToken || this._phase === 'final' || this._phase === 'leaving') return;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._clearTimers();
    this._advanceSlideFn = null;
    this._setFast(false);
    this._phase = 'final';

    const sub = this.rootEl?.querySelector('.cr-sublimation-stage');
    const roll = this.rootEl?.querySelector('.cr-roll-viewport');
    const finStage = this.rootEl?.querySelector('.cr-final-stage');
    const promptEl = this.rootEl?.querySelector('.cr-press-any');
    const hint = this.rootEl?.querySelector('.cr-hint');

    hint?.classList.remove('is-shown');
    sub?.classList.remove('is-active');
    if (smoothHandoff) {
      roll?.classList.remove('is-active');
    } else if (roll) {
      roll.classList.remove('is-active');
    }
    finStage?.classList.add('is-active');

    const promptCfg = this._manifest.returnPrompt || {};
    const delayMs = promptCfg.delayMs != null ? promptCfg.delayMs : 650;
    const armDelayMs = promptCfg.armDelayMs != null ? promptCfg.armDelayMs : 500;

    this._setTimer(() => {
      if (token !== this._runToken || this._phase !== 'final') return;
      this._finReady = true;
      promptEl?.classList.add('is-shown');
      this._setTimer(() => {
        if (token !== this._runToken || this._phase !== 'final') return;
        this._returnArmed = true;
        this._startGamepadPoll(token);
      }, armDelayMs);
    }, delayMs);
  }

  _startGamepadPoll(token) {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const poll = () => {
      if (token !== this._runToken || this._phase !== 'final' || this._returnTriggered) return;
      const pads = navigator.getGamepads() || [];
      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (!gp || !gp.buttons) continue;
        const prev = this._prevGpButtons[i] || [];
        const pressedNow = gp.buttons.some((b, bi) => b && b.pressed && !prev[bi]);
        this._prevGpButtons[i] = gp.buttons.map(b => !!(b && b.pressed));
        if (pressedNow) {
          this._triggerReturn();
          return;
        }
      }
      this._gpRafId = requestAnimationFrame(poll);
    };
    // 记录初始按键快照，避免长按带入直接跳过
    const pads = navigator.getGamepads() || [];
    this._prevGpButtons = Array.from(pads).map(gp => gp && gp.buttons ? gp.buttons.map(b => !!(b && b.pressed)) : []);
    this._gpRafId = requestAnimationFrame(poll);
  }

  _triggerReturn() {
    if (this._returnTriggered) return;
    this._returnTriggered = true;
    this._returnArmed = false;
    this._phase = 'leaving';
    this._audio?.play?.('select');

    const cb = this._onReturn;
    this.rootEl?.classList.add('is-leaving');
    this.rootEl?.classList.remove('is-visible');
    this._setTimer(() => {
      this.stop();
      if (typeof cb === 'function') cb();
    }, 660);
  }

  stop() {
    this._runToken++;
    this.isPlaying = false;
    this._phase = 'idle';
    this._returnArmed = false;
    this._returnTriggered = false;
    this._advanceSlideFn = null;
    this._clearTimers();
    this._clearListeners();
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._gpRafId) {
      cancelAnimationFrame(this._gpRafId);
      this._gpRafId = null;
    }
    if (this.rootEl && this.rootEl.parentNode) {
      this.rootEl.parentNode.removeChild(this.rootEl);
    }
    this.rootEl = null;
  }
}
