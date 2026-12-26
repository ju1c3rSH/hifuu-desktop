/* stageRenderer.js - 透视锁定 16:9 多场景视觉小说舞台渲染器（含精确尺寸白模调试占位框）
 *
 * 特性：
 * - 16:9 等比锁定画框，保证背景地平线、左右立绘站位与热区坐标跨分辨率严格一致
 * - 鼠标视差分层（背景 0.22 / 立绘 0.48 / 前景抠图 0.85）
 * - 智能素材加载与白模调试占位框：
 *   * 背景（1920×1080 16:9）：优先加载真实 scene.bg (.png/.webp)；缺失时显示带地平线/灭点/站位净空与完整 properties 的白模框
 *   * 人物立绘（1024×1536 2:3）：严格锁定 2:3 比例占位框、头顶/眼线/肩线/腰线锚点刻度与实时 properties（含 SPEAKING/DIMMED）
 *   * 前景抠图（1920×1080 16:9）：非遮挡角标与技术属性铭牌
 *   * 道具抠图（512×512 1:1）：精确 1:1 线框占位盒与完整属性
 * - 全鼠标交互：左键推进、右键隐藏界面、滚轮上打开历史、滚轮下关闭/推进
 */
import { audio } from '../ui/audio.js';
import { FxOverlay, fxRegistry } from '../fx/index.js';
import { renderFlipChoices, clearFlipChoices, revealFlipButton } from './choiceFlip.js';

const EXPR_LABELS = {
  neutral: '平静',
  smile: '微笑',
  soft: '轻笑',
  think: '思索',
  worry: '担忧',
  surprised: '微怔',
  sad: '低落',
  serious: '严肃',
  cold: '冷淡',
  flustered: '慌神',
  cry: '含泪',
  resolve: '坚定',
  hollow: '恍惚',
  faint: '淡去'
};

const POSE_LABELS = {
  idle: '站姿',
  talk: '交谈',
  think: '思考',
  reach: '伸手',
  hold: '持有',
  sit: '坐姿',
  turn: '侧身',
  notebook: '持本',
  coat: '外套',
  sketch: '抱本'
};

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function probeImage(url) {
  return new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

const imageCache = new Map();
async function resolveFirstImage(candidates) {
  for (const url of candidates) {
    if (!url) continue;
    if (imageCache.has(url)) {
      if (imageCache.get(url)) return url;
      continue;
    }
    const ok = await probeImage(url);
    imageCache.set(url, !!ok);
    if (ok) return url;
  }
  return null;
}

function buildPropRows(rows) {
  return rows.map(([k, v, cls]) =>
    `<div class="vn-wb-row"><span class="vn-wb-k">${escapeHtml(k)}</span><span class="vn-wb-v${cls ? ' ' + cls : ''}">${escapeHtml(v)}</span></div>`
  ).join('');
}

export class StageRenderer {
  constructor(rootEl, runner, callbacks = {}) {
    this.root = rootEl;
    this.frame = rootEl.querySelector('#vn-stage-frame');
    this.bgA = rootEl.querySelector('.vn-bg-img-a');
    this.bgB = rootEl.querySelector('.vn-bg-img-b');
    this.bgBackdrop = rootEl.querySelector('.vn-bg-backdrop');
    this.sceneWb = rootEl.querySelector('.vn-scene-whitebox');
    this.bgLayer = rootEl.querySelector('.vn-bg-layer');
    this.charsLayer = rootEl.querySelector('.vn-chars-layer');
    this.slotEls = {
      left: rootEl.querySelector('.vn-slot-left'),
      right: rootEl.querySelector('.vn-slot-right')
    };
    this.fgLayer = rootEl.querySelector('.vn-fg-layer');
    this.fgImg = rootEl.querySelector('.vn-fg-img');
    this.fgWb = rootEl.querySelector('.vn-fg-whitebox');
    this.propStage = rootEl.querySelector('.vn-prop-stage');
    this.hotspotsLayer = rootEl.querySelector('.vn-hotspots-layer');
    this.exploreBar = rootEl.querySelector('.vn-explore-bar');
    this.choicesEl = rootEl.querySelector('.vn-choices');
    this.hudEl = rootEl.querySelector('.vn-hud-top');
    this.textboxEl = rootEl.querySelector('.vn-textbox');
    this.speakerEl = rootEl.querySelector('.vn-speaker');
    this.textEl = rootEl.querySelector('.vn-text');
    this.nextMarkEl = rootEl.querySelector('.vn-next-mark');
    this.transEl = rootEl.querySelector('.vn-transition');
    this.guideEl = rootEl.querySelector('.vn-perspective-guide');
    this.fxOverlay = new FxOverlay({
      canvases: {
        back: rootEl.querySelector('.vn-fx-back'),
        front: rootEl.querySelector('.vn-fx-front'),
        screen: rootEl.querySelector('.vn-fx-screen')
      },
      registry: fxRegistry
    });

    this.runner = runner;
    this.cb = callbacks;

    this.activeBgBuf = 0;
    this.typingTimer = null;
    this.typingFull = '';
    this.typingIdx = 0;
    this.isTyping = false;
    this.uiHidden = false;
    this.autoMode = false;
    this.autoTimer = null;
    this.skipMode = false;
    this.skipTimer = null;
    this.parallaxEnabled = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.textSpeedMs = 26;
    this.autoDelayMs = 1700;
    this.showDebugProps = true; // 缺失素材默认自动开启白模调试属性

    this.lastSceneMeta = null; // { scene, trans, bgUrl, fgUrl }
    this.activeFocusCharId = null;

    // 视差平滑状态
    this.pTarget = { x: 0, y: 0 };
    this.pCurr = { x: 0, y: 0 };
    this.pRaf = null;
    this.activeStage = false;
    this.charRenderToken = { left: 0, right: 0 };
    this.bgRenderToken = 0;

    this._bindInteractions();
  }

  _bindInteractions() {
    this.root.addEventListener('pointermove', e => {
      if (!this.activeStage || !this.parallaxEnabled) return;
      const r = this.frame.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.pTarget.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      this.pTarget.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    });

    this.frame.addEventListener('click', e => {
      if (!this.activeStage) return;
      if (e.target.closest('.vn-choice-card') || e.target.closest('.vn-hud-btn') ||
          e.target.closest('.vn-hotspot') || e.target.closest('.vn-explore-bar') ||
          e.target.closest('.vn-modal-card')) return;
      if (this.uiHidden) {
        this.setUiHidden(false);
        return;
      }
      if (this.cb.onStageClick) this.cb.onStageClick();
    });

    this.frame.addEventListener('contextmenu', e => {
      if (!this.activeStage) return;
      e.preventDefault();
      this.setUiHidden(!this.uiHidden);
    });

    this.frame.addEventListener('wheel', e => {
      if (!this.activeStage) return;
      if (this.cb.isModalOpen && this.cb.isModalOpen()) return;
      if (e.deltaY < -20) {
        if (this.cb.onOpenBacklog) this.cb.onOpenBacklog();
      } else if (e.deltaY > 24 && !this.uiHidden) {
        if (this.cb.onStageClick) this.cb.onStageClick();
      }
    }, { passive: true });
  }

  start() {
    this.activeStage = true;
    this.fxOverlay.start();
    if (!this.pRaf) this.pRaf = requestAnimationFrame(() => this._tickParallax());
  }

  stop() {
    this.activeStage = false;
    this.stopAuto();
    this.stopSkip();
    this.fxOverlay.stop();
    if (this.pRaf) {
      cancelAnimationFrame(this.pRaf);
      this.pRaf = null;
    }
  }

  _tickParallax() {
    this.pRaf = null;
    if (!this.activeStage) return;
    if (this.parallaxEnabled) {
      this.pCurr.x += (this.pTarget.x - this.pCurr.x) * 0.08;
      this.pCurr.y += (this.pTarget.y - this.pCurr.y) * 0.08;
    } else {
      this.pCurr.x = 0;
      this.pCurr.y = 0;
    }
    const bx = (-this.pCurr.x * 10).toFixed(2);
    const by = (-this.pCurr.y * 6).toFixed(2);
    const cx = (-this.pCurr.x * 20).toFixed(2);
    const cy = (-this.pCurr.y * 8).toFixed(2);
    const fx = (-this.pCurr.x * 32).toFixed(2);
    const fy = (-this.pCurr.y * 12).toFixed(2);
    if (this.bgLayer) this.bgLayer.style.transform = `translate3d(${bx}px,${by}px,0) scale(1.045)`;
    if (this.charsLayer) this.charsLayer.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    if (this.fgLayer) this.fgLayer.style.transform = `translate3d(${fx}px,${fy}px,0) scale(1.05)`;
    this.fxOverlay.setPointer(this.pCurr.x, this.pCurr.y);
    this.pRaf = requestAnimationFrame(() => this._tickParallax());
  }

  setParallax(on) {
    this.parallaxEnabled = !!on;
  }

  setPerspectiveGuide(on) {
    if (this.guideEl) this.guideEl.classList.toggle('hidden', !on);
  }

  setShowDebugProps(on) {
    this.showDebugProps = !!on;
    this.frame.classList.toggle('hide-debug-props', !this.showDebugProps);
    if (this.lastSceneMeta) this._renderSceneWhitebox();
  }

  setTextSpeed(ms) {
    this.textSpeedMs = Math.max(8, Math.min(80, Number(ms) || 26));
  }

  setUiHidden(hidden) {
    this.uiHidden = !!hidden;
    this.frame.classList.toggle('ui-hidden', this.uiHidden);
  }

  setAuto(on) {
    this.autoMode = !!on;
    if (!on) this.stopAuto();
    else if (!this.isTyping && this.runner.state === 'WAIT_TEXT') this._scheduleAuto();
  }

  stopAuto() {
    clearTimeout(this.autoTimer);
    this.autoTimer = null;
  }

  _scheduleAuto() {
    clearTimeout(this.autoTimer);
    if (!this.autoMode || !this.activeStage) return;
    const extra = Math.min(1800, (this.typingFull.length || 0) * 32);
    this.autoTimer = setTimeout(() => {
      if (this.autoMode && this.activeStage && !this.isTyping && this.runner.state === 'WAIT_TEXT') {
        if (this.cb.onStageClick) this.cb.onStageClick();
      }
    }, this.autoDelayMs + extra);
  }

  setSkip(on) {
    this.skipMode = !!on;
    if (!on) this.stopSkip();
    else this._tickSkip();
  }

  stopSkip() {
    clearTimeout(this.skipTimer);
    this.skipTimer = null;
  }

  _tickSkip() {
    clearTimeout(this.skipTimer);
    if (!this.skipMode || !this.activeStage) return;
    if (this.runner.state === 'WAIT_TEXT') {
      if (this.isTyping) this.finishTyping();
      this.skipTimer = setTimeout(() => {
        if (this.skipMode && this.activeStage && this.runner.state === 'WAIT_TEXT') {
          if (this.cb.onStageClick) this.cb.onStageClick();
          this._tickSkip();
        }
      }, 95);
    } else {
      this.skipMode = false;
      if (this.cb.onSkipStopped) this.cb.onSkipStopped();
    }
  }

  playTransition(trans = 'fade') {
    if (!this.transEl) return;
    this.transEl.className = 'vn-transition';
    void this.transEl.offsetWidth;
    this.transEl.classList.add(`trans-${trans}`, 'is-active');
    setTimeout(() => {
      this.transEl.classList.remove('is-active');
    }, trans === 'split-world' ? 780 : 620);
  }

  triggerOnceFx(mode, params = {}) {
    if (mode === 'shake') {
      this.frame.classList.remove('fx-shake');
      void this.frame.offsetWidth;
      this.frame.classList.add('fx-shake');
      setTimeout(() => this.frame.classList.remove('fx-shake'), 460);
    } else if (mode === 'flash') {
      this.fxOverlay.trigger('flash', params);
    } else if (mode === 'glitch') {
      this.fxOverlay.trigger('glitch', params);
      this.frame.classList.remove('fx-glitch');
      void this.frame.offsetWidth;
      this.frame.classList.add('fx-glitch');
      audio.glitch();
      setTimeout(() => this.frame.classList.remove('fx-glitch'), 340);
    } else {
      this.fxOverlay.trigger(mode, params);
    }
  }

  _renderSceneWhitebox() {
    if (!this.sceneWb || !this.lastSceneMeta) return;
    const { scene, trans, bgUrl, fgUrl } = this.lastSceneMeta;
    const horizonPct = Math.round((scene.horizon || 0.45) * 100);
    const liveFx = this.fxOverlay.getActiveInstances().filter(i => !i.removing && !i.oneShot);
    const fxNames = liveFx.length
      ? liveFx.map(i => `${i.id}[${i.layer[0]}]`).join(', ')
      : ((this.runner.activeFx || []).map(f => f.id || f.mode).join(', ') || 'none');
    const stageStr = this.runner.stageLabel
      ? `${this.runner.stage} (${this.runner.stageLabel})`
      : (this.runner.stage || 'prologue');
    const bgAsset = scene.bg || `img/vn/scenes/${scene.id}.png`;
    const fgStatus = scene.fg
      ? (fgUrl ? `${scene.fg.split('/').pop()} [OK]` : `${scene.fg.split('/').pop()} [MISS]`)
      : 'none';

    const showWb = !bgUrl;
    this.sceneWb.classList.toggle('hidden', !showWb);
    this.sceneWb.dataset.world = scene.world || 'A';
    if (!showWb) return;

    const rows = [
      ['TYPE', 'SCENE_BG · WHITEBOX', 'is-tag'],
      ['ASSET', `${bgAsset} [MISSING]`, 'is-miss'],
      ['TARGET', '1920×1080 (16:9)'],
      ['SCENE_ID', `${scene.id} (${scene.title})`],
      ['WORLD', `${scene.world} / pal=${scene.palette}`],
      ['CAMERA', `35-45mm · eye-level · H=${horizonPct}%`],
      ['TRANS', trans || 'fade'],
      ['STAGE', stageStr],
      ['FX', fxNames],
      ['BGM', this.runner.currentBgm || 'none'],
      ['FG_CUTOUT', fgStatus, scene.fg && !fgUrl ? 'is-miss' : '']
    ];

    this.sceneWb.innerHTML = `
      <div class="vn-wb-grid"></div>
      <div class="vn-wb-horizon" style="top:${horizonPct}%">
        <span class="vn-wb-hlabel">HORIZON ${horizonPct}%</span>
        <span class="vn-wb-vp" title="Vanishing Point"></span>
      </div>
      <div class="vn-wb-seam-band"></div>
      <div class="vn-wb-pocket vn-wb-pocket-l"><span>LEFT SLOT · x=24%</span></div>
      <div class="vn-wb-pocket vn-wb-pocket-r"><span>RIGHT SLOT · x=76%</span></div>
      <div class="vn-wb-scene-props">
        <div class="vn-wb-head">SCENE WHITEBOX · 1920×1080</div>
        ${buildPropRows(rows)}
      </div>`;
  }

  _renderFgWhitebox(scene, fgUrl) {
    if (!this.fgLayer || !this.fgImg || !this.fgWb) return;
    if (!scene.fg) {
      this.fgLayer.classList.add('hidden');
      this.fgImg.classList.add('hidden');
      this.fgWb.classList.add('hidden');
      return;
    }
    this.fgLayer.classList.remove('hidden');
    if (fgUrl) {
      this.fgImg.src = fgUrl;
      this.fgImg.classList.remove('hidden');
      this.fgWb.classList.add('hidden');
    } else {
      this.fgImg.classList.add('hidden');
      this.fgWb.classList.remove('hidden');
      this.fgWb.innerHTML = `
        <div class="vn-wb-fg-badge">
          <b>FG_CUTOUT · WHITEBOX</b>
          <span>${escapeHtml(scene.fg)} · 1920×1080 (16:9) · parallax=0.85x · MISSING</span>
        </div>`;
    }
  }

  async applyScene(scene, { trans = 'fade', time = null, place = null } = {}) {
    if (!scene) return;
    const token = ++this.bgRenderToken;
    this.frame.dataset.world = scene.world || 'A';
    this.frame.dataset.palette = scene.palette || 'warm';
    this.frame.dataset.scene = scene.id;
    this.frame.style.setProperty('--horizon-y', `${Math.round((scene.horizon || 0.45) * 100)}%`);

    if (trans && trans !== 'none') this.playTransition(trans);
    this.updateHud(scene.world, time || this.runner.timeStamp, place || scene.title);

    if (this.bgBackdrop) {
      this.bgBackdrop.className = `vn-bg-backdrop pal-${scene.palette || 'warm'} sc-${scene.id}`;
    }

    // 仅探测真实目标 VN 背景图（不拿旧图悄悄遮盖白模）
    const baseBg = scene.bg || `img/vn/scenes/${scene.id}.png`;
    const altBg = baseBg.endsWith('.png') ? baseBg.replace(/\.png$/, '.webp') : '';
    const resolved = await resolveFirstImage([baseBg, altBg]);
    if (token !== this.bgRenderToken) return;

    const nextBuf = this.activeBgBuf === 0 ? 1 : 0;
    const showEl = nextBuf === 0 ? this.bgA : this.bgB;
    const hideEl = nextBuf === 0 ? this.bgB : this.bgA;
    if (resolved) {
      showEl.src = resolved;
      showEl.classList.add('is-shown');
      hideEl.classList.remove('is-shown');
      this.bgBackdrop.classList.add('has-photo');
    } else {
      showEl.classList.remove('is-shown');
      hideEl.classList.remove('is-shown');
      this.bgBackdrop.classList.remove('has-photo');
    }
    this.activeBgBuf = nextBuf;

    // 探测前景抠图
    let fgUrl = null;
    if (scene.fg) {
      fgUrl = await resolveFirstImage([scene.fg, scene.fg.replace(/\.png$/, '.webp')]);
      if (token !== this.bgRenderToken) return;
    }

    this.lastSceneMeta = { scene, trans, bgUrl: resolved, fgUrl };
    this._renderSceneWhitebox();
    this._renderFgWhitebox(scene, fgUrl);
  }

  updateHud(world, time, place) {
    if (!this.hudEl) return;
    const worldTag = world === 'B' ? 'WORLD B · 镜之侧' : (world === 'SEAM' ? '03:17 · 界线裂缝' : 'WORLD A · 原初');
    const stageLbl = this.runner.stageLabel ? `<span class="vn-hud-stage">${escapeHtml(this.runner.stageLabel)}</span>` : '';
    this.hudEl.innerHTML = `
      <span class="vn-world-pill" data-world="${escapeHtml(world || 'A')}">${worldTag}</span>
      ${time ? `<span class="vn-hud-time">${escapeHtml(time)}</span>` : ''}
      ${place ? `<span class="vn-hud-place">${escapeHtml(place)}</span>` : ''}
      ${stageLbl}`;
  }

  async renderChar(slot, charState) {
    const el = this.slotEls[slot];
    if (!el) return;
    const token = ++this.charRenderToken[slot];

    if (!charState) {
      el.classList.remove('is-present', 'is-speaking', 'is-dimmed');
      el.dataset.char = '';
      setTimeout(() => {
        if (this.charRenderToken[slot] === token) el.innerHTML = '';
      }, 280);
      return;
    }

    el.dataset.char = charState.id;
    el.dataset.world = charState.world || 'A';
    el.style.setProperty('--char-alpha', String(charState.alpha != null ? charState.alpha : 1));
    const isErasing = charState.id === 'maribel_b' || (charState.alpha != null && charState.alpha < 0.85);
    el.classList.toggle('is-erasing', isErasing);

    const BASE_SPRITE_FALLBACK = {
      renko_a: 'idle_neutral.png',
      maribel_a: 'idle_neutral.png',
      renko_b: 'idle_cold.png',
      maribel_b: 'sketch_hollow.png'
    };
    const pngUrl = `${charState.dir}/${charState.pose}_${charState.expr}.png`;
    const webpUrl = `${charState.dir}/${charState.pose}_${charState.expr}.webp`;
    const fallbackName = BASE_SPRITE_FALLBACK[charState.id] || 'idle_neutral.png';
    const neutralUrl = `${charState.dir}/${fallbackName}`;
    const found = await resolveFirstImage([pngUrl, webpUrl, neutralUrl]);
    if (token !== this.charRenderToken[slot]) return;

    const exprTxt = EXPR_LABELS[charState.expr] || charState.expr;
    const poseTxt = POSE_LABELS[charState.pose] || charState.pose;
    const facingTxt = slot === 'left' ? 'LEFT SLOT · FACING → +20°' : 'RIGHT SLOT · ← -20° FACING';
    const focusTxt = !this.activeFocusCharId
      ? 'IDLE'
      : (this.activeFocusCharId === charState.id ? 'SPEAKING' : 'DIMMED');

    if (found) {
      el.innerHTML = `
        <img class="vn-char-img" src="${found}" alt="${escapeHtml(charState.name)}">
        <div class="vn-char-loaded-tag">${escapeHtml(charState.id)} · ${escapeHtml(charState.pose)}_${escapeHtml(charState.expr)}</div>`;
    } else {
      const rows = [
        ['TYPE', 'CHAR_SPRITE · WHITEBOX', 'is-tag'],
        ['ASSET', `${pngUrl} [MISSING]`, 'is-miss'],
        ['TARGET', '1024×1536 (2:3 PNG alpha)'],
        ['CHAR', `${charState.id} (${charState.name})`],
        ['WORLD', `WORLD ${charState.world} · ${slot.toUpperCase()} (x=${slot === 'left' ? '24%' : '76%'})`],
        ['POSE', `${charState.pose} (${poseTxt})`],
        ['EXPR', `${charState.expr} (${exprTxt})`],
        ['MOTION', charState.motion || 'none'],
        ['ALPHA', Number(charState.alpha != null ? charState.alpha : 1).toFixed(2)],
        ['FOCUS', focusTxt, focusTxt === 'SPEAKING' ? 'is-focus' : '']
      ];
      el.innerHTML = `
        <div class="vn-char-whitebox${isErasing ? ' is-erasing' : ''}" data-world="${escapeHtml(charState.world || 'A')}" data-slot="${slot}">
          ${isErasing ? '<div class="vn-wb-ghost" aria-hidden="true"></div>' : ''}
          <div class="vn-wb-corner tl"></div><div class="vn-wb-corner tr"></div>
          <div class="vn-wb-corner bl"></div><div class="vn-wb-corner br"></div>
          <div class="vn-wb-facing">${facingTxt}</div>
          <div class="vn-wb-tick" style="top:14%"><span>14% HEAD_TOP</span></div>
          <div class="vn-wb-tick is-eye" style="top:24%"><span>24% EYE_LINE</span></div>
          <div class="vn-wb-tick" style="top:35%"><span>35% SHOULDER</span></div>
          <div class="vn-wb-tick" style="top:56%"><span>56% WAIST</span></div>
          <div class="vn-wb-char-props">
            <div class="vn-wb-char-title">${escapeHtml(charState.name)} <small>${escapeHtml(charState.id)}</small></div>
            ${buildPropRows(rows)}
          </div>
          <div class="vn-wb-crop-bottom">100% MID-THIGH CROP · 1024×1536</div>
        </div>`;
    }

    el.classList.add('is-present');
    if (charState.motion && charState.motion !== 'none') {
      el.classList.remove('mot-enter', 'mot-lean', 'mot-step', 'mot-tremble', 'mot-nod', 'mot-fade');
      void el.offsetWidth;
      el.classList.add(`mot-${charState.motion}`);
    }
    this.updateSpeakerFocus(this.activeFocusCharId);
  }

  hideChar(target = 'all') {
    if (target === 'all') {
      this.renderChar('left', null);
      this.renderChar('right', null);
    } else {
      this.renderChar(target, null);
    }
  }

  updateSpeakerFocus(activeCharId) {
    this.activeFocusCharId = activeCharId || null;
    ['left', 'right'].forEach(slot => {
      const el = this.slotEls[slot];
      const st = this.runner.slots[slot];
      if (!el || !st) return;
      let focusTxt = 'IDLE';
      if (!activeCharId) {
        el.classList.remove('is-speaking', 'is-dimmed');
      } else if (st.id === activeCharId) {
        el.classList.add('is-speaking');
        el.classList.remove('is-dimmed');
        focusTxt = 'SPEAKING';
      } else {
        el.classList.remove('is-speaking');
        el.classList.add('is-dimmed');
        focusTxt = 'DIMMED';
      }
      // 实时刷新白模卡片内的 FOCUS 行
      el.querySelectorAll('.vn-wb-row').forEach(row => {
        const k = row.querySelector('.vn-wb-k');
        if (k && k.textContent === 'FOCUS') {
          const v = row.querySelector('.vn-wb-v');
          if (v) {
            v.textContent = focusTxt;
            v.classList.toggle('is-focus', focusTxt === 'SPEAKING');
          }
        }
      });
    });
  }

  async showProp(prop) {
    if (!this.propStage || !prop) return;
    const found = await resolveFirstImage([prop.img, prop.img.replace(/\.png$/, '.webp')]);
    this.propStage.dataset.pos = prop.pos || 'center';
    if (found) {
      this.propStage.innerHTML = `
        <div class="vn-prop-card">
          <img class="vn-prop-img" src="${found}" alt="${escapeHtml(prop.title)}">
          ${prop.title ? `<div class="vn-prop-title">${escapeHtml(prop.title)}</div>` : ''}
          ${prop.caption ? `<div class="vn-prop-caption">${escapeHtml(prop.caption)}</div>` : ''}
        </div>`;
    } else {
      const rows = [
        ['TYPE', 'PROP_CUTOUT · WHITEBOX', 'is-tag'],
        ['ASSET', `${prop.img} [MISSING]`, 'is-miss'],
        ['TARGET', '512×512 (1:1 PNG alpha)'],
        ['PROP_ID', prop.id],
        ['POS', prop.pos || 'center']
      ];
      this.propStage.innerHTML = `
        <div class="vn-prop-whitebox">
          <div class="vn-wb-crosshair" aria-hidden="true"></div>
          <div class="vn-wb-prop-meta">
            <div class="vn-wb-head">PROP WHITEBOX · 512×512</div>
            ${buildPropRows(rows)}
            ${prop.title ? `<div class="vn-prop-title">${escapeHtml(prop.title)}</div>` : ''}
            ${prop.caption ? `<div class="vn-prop-caption">${escapeHtml(prop.caption)}</div>` : ''}
          </div>
        </div>`;
    }
    this.propStage.classList.remove('hidden');
    requestAnimationFrame(() => this.propStage.classList.add('is-open'));
  }

  hideProp() {
    if (!this.propStage) return;
    this.propStage.classList.remove('is-open');
    setTimeout(() => this.propStage.classList.add('hidden'), 240);
  }

  renderText(textData, { instant = false } = {}) {
    clearFlipChoices(this.choicesEl);
    this.clearHotspots();
    if (!textData) return;

    this.textboxEl.classList.remove('hidden');
    const isNarr = !textData.spkName || textData.spkName === '旁白';
    this.textboxEl.classList.toggle('is-narration', isNarr);

    if (isNarr) {
      this.speakerEl.classList.add('hidden');
      this.speakerEl.textContent = '';
    } else {
      this.speakerEl.classList.remove('hidden');
      this.speakerEl.textContent = textData.spkName;
      if (textData.accent) this.speakerEl.style.setProperty('--spk-accent', textData.accent);
    }

    this.updateSpeakerFocus(isNarr ? null : textData.charId);

    clearTimeout(this.typingTimer);
    this.typingFull = textData.text || '';
    this.typingIdx = 0;
    this.nextMarkEl.classList.remove('is-ready');

    if (instant || this.skipMode) {
      this.textEl.textContent = this.typingFull;
      this.typingIdx = this.typingFull.length;
      this.isTyping = false;
      this.nextMarkEl.classList.add('is-ready');
      return;
    }

    this.isTyping = true;
    this.textEl.textContent = '';
    const step = () => {
      if (!this.isTyping) return;
      if (this.typingIdx >= this.typingFull.length) {
        this.isTyping = false;
        this.nextMarkEl.classList.add('is-ready');
        if (this.autoMode) this._scheduleAuto();
        return;
      }
      const ch = this.typingFull[this.typingIdx++];
      this.textEl.textContent += ch;
      let delay = this.textSpeedMs;
      if ('。！？'.includes(ch)) delay += 170;
      else if ('，、；：'.includes(ch)) delay += 75;
      else if (ch === '…' || ch === '—') delay += 95;
      this.typingTimer = setTimeout(step, delay);
    };
    step();
  }

  finishTyping() {
    clearTimeout(this.typingTimer);
    this.textEl.textContent = this.typingFull;
    this.typingIdx = this.typingFull.length;
    this.isTyping = false;
    this.nextMarkEl.classList.add('is-ready');
    if (this.autoMode) this._scheduleAuto();
  }

  renderChoices(choiceData, onSelect) {
    this.stopAuto();
    this.stopSkip();
    this.clearHotspots();
    renderFlipChoices(this.choicesEl, choiceData, {
      world: this.runner.worldMode,
      onSelect
    });
  }

  renderExplore(hotspots, cfg, onClickHotspot, onExit) {
    this.stopAuto();
    this.stopSkip();
    clearFlipChoices(this.choicesEl);
    this.textboxEl.classList.add('hidden');
    this.hotspotsLayer.innerHTML = '';
    this.hotspotsLayer.classList.remove('hidden');

    hotspots.forEach((hs, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vn-hotspot' + (hs.visited ? ' is-visited' : '');
      btn.style.left = `${hs.x}%`;
      btn.style.top = `${hs.y}%`;
      btn.style.width = `${Math.max(8, hs.w)}%`;
      btn.style.height = `${Math.max(8, hs.h)}%`;
      btn.innerHTML = `
        <span class="vn-hs-diamond"></span>
        <span class="vn-hs-label">${escapeHtml(hs.label)}</span>`;
      btn.addEventListener('pointerenter', () => audio.play('select'));
      btn.addEventListener('click', e => {
        e.stopPropagation();
        audio.play('click');
        onClickHotspot(hs.id);
      });
      this.hotspotsLayer.appendChild(btn);
      setTimeout(() => btn.classList.add('is-shown'), 60 + idx * 80);
    });

    if (this.exploreBar) {
      const canExit = cfg.exitLabel && (Object.keys(this.runner.visitedHotspots).length >= (cfg.minVisited || 0));
      this.exploreBar.innerHTML = `
        <div class="vn-explore-hint">${escapeHtml(cfg.hint || '移动鼠标并点击画面中的光点进行查看')}</div>
        ${cfg.exitLabel ? `<button type="button" class="vn-explore-exit" ${canExit ? '' : 'disabled'}>${escapeHtml(cfg.exitText || '离开此处 · 继续')}</button>` : ''}`;
      this.exploreBar.classList.remove('hidden');
      const exitBtn = this.exploreBar.querySelector('.vn-explore-exit');
      if (exitBtn) {
        revealFlipButton(exitBtn, 140);
        exitBtn.addEventListener('click', e => {
          e.stopPropagation();
          audio.play('click');
          onExit();
        });
      }
    }
  }

  clearHotspots() {
    if (this.hotspotsLayer) {
      this.hotspotsLayer.innerHTML = '';
      this.hotspotsLayer.classList.add('hidden');
    }
    if (this.exploreBar) {
      this.exploreBar.classList.add('hidden');
      this.exploreBar.innerHTML = '';
    }
  }

  async restoreFromRunner(callbacks) {
    const r = this.runner;
    const sc = r.currentScene ? r.compiled.scenes[r.currentScene] : null;
    if (sc) {
      await this.applyScene(sc, { trans: 'none', time: r.timeStamp, place: r.placeLabel });
    }
    if (r.activePreset && (!r.activeFx || !r.activeFx.length)) {
      this.fxOverlay.applyPreset(r.activePreset, { clearExisting: true, fadeInMs: 0 });
    } else {
      this.fxOverlay.setState(r.activeFx || []);
    }
    this._renderSceneWhitebox();
    await this.renderChar('left', r.slots.left);
    await this.renderChar('right', r.slots.right);
    if (r.activeProp) await this.showProp(r.activeProp);
    else this.hideProp();

    if (r.state === 'WAIT_TEXT' && r.currentText) {
      this.renderText(r.currentText, { instant: true });
    } else if (r.state === 'WAIT_CHOICE' && r.pendingChoice) {
      if (r.currentText) this.renderText(r.currentText, { instant: true });
      this.renderChoices(r.pendingChoice, callbacks.onChoose);
    } else if (r.state === 'WAIT_EXPLORE' && r.exploreConfig) {
      this.renderExplore(r.hotspots, r.exploreConfig, callbacks.onHotspot, callbacks.onExitExplore);
    }
  }

  applyEvents(events) {
    for (const ev of events || []) {
      if (ev.type === 'scene') {
        this.applyScene(ev.scene, { trans: ev.trans, time: ev.time, place: ev.place });
      } else if (ev.type === 'world') {
        this.frame.dataset.world = ev.world;
        this.updateHud(ev.world, this.runner.timeStamp, this.runner.placeLabel);
        this._renderSceneWhitebox();
      } else if (ev.type === 'stage') {
        this.updateHud(this.runner.worldMode, this.runner.timeStamp, this.runner.placeLabel);
        this._renderSceneWhitebox();
      } else if (ev.type === 'char') {
        this.renderChar(ev.slot, ev.char);
      } else if (ev.type === 'char_hide') {
        this.hideChar(ev.target);
      } else if (ev.type === 'show_prop') {
        this.showProp(ev.prop);
      } else if (ev.type === 'hide_prop') {
        this.hideProp();
      } else if (ev.type === 'fx') {
        this.fxOverlay.setState(ev.modes);
        this._renderSceneWhitebox();
      } else if (ev.type === 'fx_off') {
        this.fxOverlay.unmount(ev.key, { fadeOutMs: ev.fade != null ? ev.fade : 420 });
        setTimeout(() => this._renderSceneWhitebox(), 40);
      } else if (ev.type === 'fx_preset') {
        this.fxOverlay.applyPreset(ev.presetId, {
          level: ev.level != null ? ev.level : 1,
          clearExisting: ev.clear !== false,
          fadeInMs: ev.fade != null ? ev.fade : 450
        });
        this._renderSceneWhitebox();
      } else if (ev.type === 'fx_trigger') {
        this.fxOverlay.trigger(ev.id, ev.params || {}, { layer: ev.layer || undefined });
      } else if (ev.type === 'fx_once') {
        this.triggerOnceFx(ev.mode, Object.assign({ level: ev.level }, ev.params || {}));
      } else if (ev.type === 'bgm') {
        if (!ev.track) audio.music(null, { fade: 900 });
        else audio.music(ev.track, { volume: ev.vol, fade: 1200, loop: true });
        this._renderSceneWhitebox();
      } else if (ev.type === 'sfx') {
        audio.play(ev.name);
      }
    }
  }
}
