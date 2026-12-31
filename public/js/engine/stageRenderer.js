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
import { EMOTION_LABELS, getEmotionProfile } from './emotion.js';
import { assetLoader } from './assetLoader.js';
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
  faint: '淡去',
  focus: '专注',
  grip: '按紧',
  chill: '畏寒',
  sign: '落笔',
  offer: '递本',
  fading: '虚化',
  aim: '取景',
  mud: '山泥',
  check: '看表',
  rooftop: '天台',
  lean: '倚窗',
  colleague: '同僚',
  teacher: '教务',
  caretaker: '管理员',
  monk: '僧人'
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
  sketch: '抱本',
  pc: '主机',
  frame: '按框',
  breakdown: '决堤',
  cardigan: '拢衣',
  nohat: '摘帽',
  pen: '执笔',
  sketchbook: '递本',
  kneel: '跪扶',
  street: '街灯',
  window: '倚窗',
  takao: '山泥',
  watch: '看表',
  camera: '取景',
  pencil: '执铅',
  coffee: '捧杯',
  npc: '群像'
};

const PROP_SEALS = {
  bond: '绊',
  resolve: '决',
  b_trust: '镜',
  desktop_clues: '证'
};

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
    this.cgLayer = rootEl.querySelector('.vn-cg-layer');
    this.cgImg = rootEl.querySelector('.vn-cg-img');
    this.cgWb = rootEl.querySelector('.vn-cg-whitebox');
    this.propStage = rootEl.querySelector('.vn-prop-stage');
    this.hotspotsLayer = rootEl.querySelector('.vn-hotspots-layer');
    this.exploreBar = rootEl.querySelector('.vn-explore-bar');
    this.choicesEl = rootEl.querySelector('.vn-choices');
    this.hudEl = rootEl.querySelector('.vn-hud-top');
    this.kizunaToastEl = rootEl.querySelector('.vn-kizuna-toast');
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
    this.cgRenderToken = 0;
    this._kizunaTimer = null;
    this._lastSpeakerKey = '';

    // 视差平滑状态（按需唤醒、静止休眠，避免空转 rAF）
    this.pTarget = { x: 0, y: 0 };
    this.pCurr = { x: 0, y: 0 };
    this.pRaf = null;
    this.activeStage = false;
    this.charRenderToken = { left: 0, right: 0 };
    this.bgRenderToken = 0;

    // 缓存舞台尺寸，避免 pointermove / rAF 内高频触发布局测量
    this.frameW = 1280;
    this.frameH = 720;
    this.frameRect = null;
    this._measureFrame = () => {
      if (!this.frame) return;
      const r = this.frame.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        this.frameRect = r;
        this.frameW = r.width;
        this.frameH = r.height;
      }
    };
    this._onWinResize = () => this._measureFrame();
    this._onVisibility = () => {
      if (document.hidden && this.pRaf) {
        cancelAnimationFrame(this.pRaf);
        this.pRaf = null;
      } else if (!document.hidden && this.activeStage) {
        this._wakeParallax();
      }
    };
    if (typeof ResizeObserver !== 'undefined' && this.frame) {
      this._ro = new ResizeObserver(() => this._measureFrame());
      this._ro.observe(this.frame);
    }
    window.addEventListener('resize', this._onWinResize);
    document.addEventListener('visibilitychange', this._onVisibility);

    this._bindInteractions();
  }

  _wakeParallax() {
    if (!this.activeStage || document.hidden || this.pRaf) return;
    this.pRaf = requestAnimationFrame(() => this._tickParallax());
  }

  _bindInteractions() {
    this.root.addEventListener('pointermove', e => {
      if (!this.activeStage || !this.parallaxEnabled) return;
      const r = this.frameRect || this.frame.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.frameRect = r;
      this.pTarget.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      this.pTarget.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      this._wakeParallax();
    }, { passive: true });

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
    this._measureFrame();
    this.fxOverlay.start();
    this._applyParallaxTransforms();
    this._wakeParallax();
  }

  stop() {
    this.activeStage = false;
    this.stopAuto();
    this.stopSkip();
    audio.voice.ensureStopped();
    this.fxOverlay.stop();
    if (this.pRaf) {
      cancelAnimationFrame(this.pRaf);
      this.pRaf = null;
    }
  }

  _applyParallaxTransforms() {
    const w = this.frameW || 1280;
    const h = this.frameH || 720;
    const x = this.parallaxEnabled ? this.pCurr.x : 0;
    const y = this.parallaxEnabled ? this.pCurr.y : 0;
    // 严格按画幅比例钳制偏移，数学保证所有出血层/立绘绝不穿帮露边
    const bx = (-x * w * 0.011).toFixed(2);
    const by = (-y * h * 0.008).toFixed(2);
    const cx = (-x * w * 0.009).toFixed(2);
    const cy = Math.max(-h * 0.003, -y * h * 0.007).toFixed(2);
    const fx = (-x * w * 0.019).toFixed(2);
    const fy = (-y * h * 0.013).toFixed(2);
    const gx = (-x * w * 0.006).toFixed(2);
    const gy = (-y * h * 0.004).toFixed(2);
    if (this.bgLayer) this.bgLayer.style.transform = `translate3d(${bx}px,${by}px,0)`;
    if (this.charsLayer) this.charsLayer.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    if (this.fgLayer) this.fgLayer.style.transform = `translate3d(${fx}px,${fy}px,0)`;
    if (this.cgLayer) this.cgLayer.style.transform = `translate3d(${gx}px,${gy}px,0)`;
    this.fxOverlay.setPointer(x, y);
  }

  _tickParallax() {
    this.pRaf = null;
    if (!this.activeStage || document.hidden) return;
    const tx = this.parallaxEnabled ? this.pTarget.x : 0;
    const ty = this.parallaxEnabled ? this.pTarget.y : 0;
    const dx = tx - this.pCurr.x;
    const dy = ty - this.pCurr.y;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
      this.pCurr.x = tx;
      this.pCurr.y = ty;
      this._applyParallaxTransforms();
      return; // 收敛后休眠 rAF，直到下一次指针移动
    }
    this.pCurr.x += dx * 0.12;
    this.pCurr.y += dy * 0.12;
    this._applyParallaxTransforms();
    this.pRaf = requestAnimationFrame(() => this._tickParallax());
  }

  setParallax(on) {
    this.parallaxEnabled = !!on;
    this._applyParallaxTransforms();
    if (this.parallaxEnabled) this._wakeParallax();
  }

  setPerspectiveGuide(on) {
    if (this.guideEl) this.guideEl.classList.toggle('hidden', !on);
  }

  setShowDebugProps(on) {
    this.showDebugProps = !!on;
    this.frame.classList.toggle('hide-debug-props', !this.showDebugProps);
    if (this.lastSceneMeta) {
      if (!this.lastSceneMeta.hasExactBg && this.lastSceneMeta.scene.fallbackImg) {
        this.applyScene(this.lastSceneMeta.scene, { trans: 'none' });
      } else {
        this._renderSceneWhitebox();
      }
    }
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
    if (this.runner.state === 'WAIT_TEXT' || this.runner.state === 'WAIT_BEAT') {
      if (this.isTyping) this.finishTyping();
      this.skipTimer = setTimeout(() => {
        if (this.skipMode && this.activeStage && (this.runner.state === 'WAIT_TEXT' || this.runner.state === 'WAIT_BEAT')) {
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
      ['AMB', this.runner.currentAmb || 'none'],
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

    const ambTrack = (scene.amb && scene.amb !== 'none') ? scene.amb : null;
    const ambVol = scene.ambVol != null ? scene.ambVol : 0.35;
    audio.ambience(ambTrack, { volume: ambVol, fade: 1100 });

    if (this.bgBackdrop) {
      this.bgBackdrop.className = `vn-bg-backdrop pal-${scene.palette || 'warm'} sc-${scene.id}`;
    }

    // 仅探测真实目标 VN 背景图（通过 assetLoader 异步解码 + LRU 缓存）
    const baseBg = scene.bg || `img/vn/scenes/${scene.id}.png`;
    const altBg = baseBg.endsWith('.png') ? baseBg.replace(/\.png$/, '.webp') : '';
    const exactBg = await assetLoader.resolveFirst([baseBg, altBg]);
    if (token !== this.bgRenderToken) return;

    let resolved = exactBg;
    if (!resolved && !this.showDebugProps && scene.fallbackImg) {
      resolved = await assetLoader.resolveFirst([scene.fallbackImg]);
      if (token !== this.bgRenderToken) return;
    }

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
      fgUrl = await assetLoader.resolveFirst([scene.fg, scene.fg.replace(/\.png$/, '.webp')]);
      if (token !== this.bgRenderToken) return;
    }

    this.lastSceneMeta = { scene, trans, bgUrl: resolved, hasExactBg: !!exactBg, fgUrl };
    this._renderSceneWhitebox();
    this._renderFgWhitebox(scene, fgUrl);
  }

  updateHud(world, time, place) {
    if (!this.hudEl) return;
    const w = world || 'A';
    const shortTime = time ? String(time).replace(/^\d{4}\//, '') : '';
    const placeParts = String(place || '').split(/\s*[·・]\s*/).filter(Boolean);
    const mainPlace = placeParts[0] || '';
    const subPlace = placeParts.slice(1).join(' ');
    const cleanStage = String(this.runner.stageLabel || '').replace(/\s*[·・]\s*/g, ' ').trim();
    this.hudEl.dataset.world = w;
    this.hudEl.innerHTML = `
      <div class="vn-plaque-body">
        <div class="vn-plaque-place">
          <span class="vn-plaque-main">${escapeHtml(mainPlace)}</span>
          ${subPlace ? `<span class="vn-plaque-sub">${escapeHtml(subPlace)}</span>` : ''}
        </div>
        ${(cleanStage || shortTime) ? `
          <div class="vn-plaque-meta">
            ${cleanStage ? `<span class="vn-plaque-stage">${escapeHtml(cleanStage)}</span>` : ''}
            ${shortTime ? `<span class="vn-plaque-time">${escapeHtml(shortTime)}</span>` : ''}
          </div>` : ''}
      </div>`;
  }

  async showCg(cg) {
    if (!this.cgLayer || !this.cgImg || !this.cgWb || !cg) return;
    const token = ++this.cgRenderToken;
    if (cg.trans && cg.trans !== 'none') this.playTransition(cg.trans);
    const found = await assetLoader.resolveFirst([cg.img, cg.img.replace(/\.png$/, '.webp')]);
    if (token !== this.cgRenderToken) return;

    this.cgLayer.classList.remove('hidden');
    if (found) {
      this.cgImg.src = found;
      this.cgImg.classList.remove('hidden');
      this.cgWb.classList.add('hidden');
    } else {
      this.cgImg.classList.add('hidden');
      this.cgWb.classList.remove('hidden');
      this.cgWb.innerHTML = `
        <div class="vn-cg-wb-card">
          <div class="vn-wb-head">EVENT CG · 1920×1080</div>
          <div class="vn-cg-wb-title">${escapeHtml(cg.title || cg.id)}</div>
          <div class="vn-cg-wb-sub">${escapeHtml(cg.caption || cg.img)}</div>
        </div>`;
    }
    this.frame.classList.add('has-cg');
    requestAnimationFrame(() => this.cgLayer.classList.add('is-shown'));
  }

  hideCg(trans = 'none') {
    if (!this.cgLayer) return;
    ++this.cgRenderToken;
    if (trans && trans !== 'none' && this.cgLayer.classList.contains('is-shown')) {
      this.playTransition(trans);
    }
    this.cgLayer.classList.remove('is-shown');
    this.frame.classList.remove('has-cg');
    setTimeout(() => {
      if (!this.cgLayer.classList.contains('is-shown')) {
        this.cgLayer.classList.add('hidden');
        this.cgImg?.classList.add('hidden');
        this.cgWb?.classList.add('hidden');
      }
    }, 320);
  }

  async renderChar(slot, charState) {
    const el = this.slotEls[slot];
    if (!el) return;
    const token = ++this.charRenderToken[slot];

    if (!charState) {
      el.classList.remove('is-present', 'is-speaking', 'is-dimmed', 'is-flipped', 'is-npc');
      el.dataset.char = '';
      el.dataset.flip = '0';
      setTimeout(() => {
        if (this.charRenderToken[slot] === token) el.innerHTML = '';
      }, 280);
      return;
    }

    const isFlipped = Boolean(charState.flip);
    const isNpc = charState.id.startsWith('npc_');
    el.dataset.char = charState.id;
    el.dataset.world = charState.world || 'A';
    el.dataset.flip = isFlipped ? '1' : '0';
    el.classList.toggle('is-flipped', isFlipped);
    el.classList.toggle('is-npc', isNpc);
    el.style.setProperty('--char-alpha', String(charState.alpha != null ? charState.alpha : 1));
    const isErasing = charState.id === 'maribel_b' || (!isNpc && charState.alpha != null && charState.alpha < 0.85);
    el.classList.toggle('is-erasing', isErasing);

    const BASE_SPRITE_FALLBACK = {
      renko_a: 'idle_neutral.png',
      maribel_a: 'idle_neutral.png',
      renko_b: 'idle_cold.png',
      maribel_b: 'sketch_hollow.png',
      npc_colleague: 'npc_colleague.png',
      npc_teacher: 'npc_teacher.png',
      npc_caretaker: 'npc_caretaker.png',
      npc_monk: 'npc_monk.png'
    };
    const VARIANT_SPRITE_FALLBACK = {
      'renko_a/pc_focus': 'notebook_resolve.png',
      'renko_a/frame_grip': 'talk_serious.png',
      'renko_a/breakdown_cry': 'reach_cry.png',
      'maribel_a/cardigan_chill': 'talk_worry.png',
      'maribel_a/nohat_worry': 'nohat_soft.png',
      'maribel_a/nohat_smile': 'nohat_soft.png',
      'renko_b/pen_sign': 'notebook_cold.png',
      'renko_b/sketchbook_offer': 'turn_soft.png',
      'maribel_b/kneel_fading': 'coat_sad.png',
      'maribel_b/street_smile': 'sketch_soft.png'
    };
    const pngUrl = `${charState.dir}/${charState.pose}_${charState.expr}.png`;
    const webpUrl = `${charState.dir}/${charState.pose}_${charState.expr}.webp`;
    const variantKey = `${charState.id}/${charState.pose}_${charState.expr}`;
    const variantFallbackUrl = VARIANT_SPRITE_FALLBACK[variantKey]
      ? `${charState.dir}/${VARIANT_SPRITE_FALLBACK[variantKey]}`
      : '';
    const fallbackName = BASE_SPRITE_FALLBACK[charState.id] || 'idle_neutral.png';
    const neutralUrl = `${charState.dir}/${fallbackName}`;
    const found = await assetLoader.resolveFirst([pngUrl, webpUrl, variantFallbackUrl, neutralUrl]);
    if (token !== this.charRenderToken[slot]) return;

    const exprTxt = EXPR_LABELS[charState.expr] || charState.expr;
    const poseTxt = POSE_LABELS[charState.pose] || charState.pose;
    const facingTxt = slot === 'left'
      ? (isFlipped ? 'LEFT SLOT · ← FLIPPED' : 'LEFT SLOT · FACING → +20°')
      : (isFlipped ? 'RIGHT SLOT · FLIPPED →' : 'RIGHT SLOT · ← -20° FACING');
    const focusTxt = !this.activeFocusCharId
      ? 'IDLE'
      : (this.activeFocusCharId === charState.id ? 'SPEAKING' : 'DIMMED');

    if (found) {
      const tagText = `${charState.id} · ${charState.pose}_${charState.expr}${isFlipped ? ' · FLIP' : ''}`;
      const existingImg = el.querySelector('.vn-char-flip-wrap .vn-char-img');
      if (existingImg) {
        if (existingImg.getAttribute('src') !== found) existingImg.src = found;
        existingImg.alt = charState.name || '';
        const tag = el.querySelector('.vn-char-loaded-tag');
        if (tag) tag.textContent = tagText;
      } else {
        el.innerHTML = `
          <div class="vn-char-flip-wrap">
            <img class="vn-char-img" src="${found}" alt="${escapeHtml(charState.name)}">
          </div>
          <div class="vn-char-loaded-tag">${escapeHtml(tagText)}</div>`;
      }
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
        ['FLIP', isFlipped ? '1 (MIRRORED)' : '0 (NATIVE)'],
        ['MOOD', `${charState.mood || 'calm'} (${EMOTION_LABELS[charState.mood] || '平静'}) · ${charState.voiceBlip ? 'FC_VOICE ON' : 'SILENT'}`],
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
    const found = await assetLoader.resolveFirst([prop.img, prop.img.replace(/\.png$/, '.webp')]);
    this.propStage.dataset.pos = prop.pos || 'center';
    if (found) {
      this.propStage.innerHTML = `
        <div class="vn-prop-card">
          <div class="vn-prop-visual">
            <div class="vn-prop-skel app-skeleton app-skeleton--dark" aria-hidden="true"></div>
            <img class="vn-prop-img" width="156" height="156" src="${found}" alt="${escapeHtml(prop.title)}">
          </div>
          <div class="vn-prop-info">
            <div class="vn-prop-eyebrow">现场物证</div>
            ${prop.title ? `<div class="vn-prop-title">${escapeHtml(prop.title)}</div>` : ''}
            <div class="vn-prop-rule" aria-hidden="true"></div>
            ${prop.caption ? `<div class="vn-prop-caption">${escapeHtml(prop.caption)}</div>` : ''}
          </div>
        </div>`;
      const img = this.propStage.querySelector('.vn-prop-img');
      const skel = this.propStage.querySelector('.vn-prop-skel');
      if (img) {
        const ready = () => {
          img.classList.add('is-ready');
          skel?.classList.add('is-hidden');
        };
        if (img.complete && img.naturalWidth > 0) ready();
        else img.addEventListener('load', ready, { once: true });
      }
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

  _completeTyping() {
    clearTimeout(this.typingTimer);
    this.isTyping = false;
    this.nextMarkEl.classList.add('is-ready');
    // 字幕收尾的显式边界检查：无论语音是否已自然结束，此处必须保证已停止。
    audio.voice.ensureStopped();
    if (this.autoMode) this._scheduleAuto();
  }

  renderText(textData, { instant = false } = {}) {
    this.frame?.classList.remove('is-choosing');
    clearFlipChoices(this.choicesEl);
    this.clearHotspots();
    audio.voice.ensureStopped();
    if (!textData) return;

    this.textboxEl.classList.remove('hidden');
    assetLoader.preloadAhead(this.runner, 14);
    const isNarr = !textData.spkName || textData.spkName === '旁白';
    this.textboxEl.classList.toggle('is-narration', isNarr);

    if (isNarr) {
      this.speakerEl.classList.add('hidden');
      this.speakerEl.textContent = '';
      this._lastSpeakerKey = '';
    } else {
      const side = textData.slot || 'left';
      const key = `${textData.spkName}|${side}`;
      this.speakerEl.classList.remove('hidden');
      this.speakerEl.dataset.side = side;
      this.speakerEl.textContent = textData.spkName;
      if (textData.accent) this.speakerEl.style.setProperty('--spk-accent', textData.accent);
      if (key !== this._lastSpeakerKey) {
        this._lastSpeakerKey = key;
        this.speakerEl.classList.add('is-swapping');
        requestAnimationFrame(() => this.speakerEl.classList.remove('is-swapping'));
      }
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

    if (!isNarr && textData.voiceBlip) {
      const profile = getEmotionProfile(textData.emotion);
      const estTypingMs = Math.max(120, this.typingFull.length * this.textSpeedMs);
      audio.voice.start(textData.emotion, {
        charId: textData.charId,
        maxDurationMs: Math.min(profile.maxDurationMs, estTypingMs)
      });
    }

    this.isTyping = true;
    this.textEl.textContent = '';
    const step = () => {
      if (!this.isTyping) return;
      if (this.typingIdx >= this.typingFull.length) {
        this._completeTyping();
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
    this.textEl.textContent = this.typingFull;
    this.typingIdx = this.typingFull.length;
    this._completeTyping();
  }

  renderChoices(choiceData, onSelect) {
    this.stopAuto();
    this.stopSkip();
    audio.voice.ensureStopped();
    this.clearHotspots();
    this.frame.classList.add('is-choosing');
    renderFlipChoices(this.choicesEl, choiceData, {
      world: this.runner.worldMode,
      onSelect
    });
  }

  renderExplore(hotspots, cfg, onClickHotspot, onExit) {
    this.stopAuto();
    this.stopSkip();
    audio.voice.ensureStopped();
    clearFlipChoices(this.choicesEl);
    this.frame.classList.remove('is-choosing');
    this.frame.classList.add('is-exploring');
    this.textboxEl.classList.add('hidden');
    this.hotspotsLayer.innerHTML = '';
    this.hotspotsLayer.classList.remove('hidden');

    const pinMap = new Map();
    const trayMap = new Map();
    const linkHover = (id, on) => {
      pinMap.get(id)?.classList.toggle('is-linked-hover', on);
      trayMap.get(id)?.classList.toggle('is-linked-hover', on);
    };

    hotspots.forEach((hs, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.hsId = hs.id;
      btn.className = 'vn-hotspot' + (hs.visited ? ' is-visited' : '');
      btn.style.left = `${hs.x}%`;
      btn.style.top = `${hs.y}%`;
      btn.style.width = `${Math.max(10, hs.w)}%`;
      btn.style.height = `${Math.max(12, hs.h)}%`;
      btn.innerHTML = `
        <span class="vn-hs-reticle" aria-hidden="true">
          <span class="vn-hs-ring"></span>
          <span class="vn-hs-core"></span>
        </span>
        <span class="vn-hs-tag">
          <span class="vn-hs-name">${escapeHtml(hs.label)}</span>
          ${hs.visited ? '<span class="vn-hs-state">✓</span>' : ''}
        </span>`;
      btn.addEventListener('pointerenter', () => {
        audio.play('select');
        linkHover(hs.id, true);
      });
      btn.addEventListener('pointerleave', () => linkHover(hs.id, false));
      btn.addEventListener('click', e => {
        e.stopPropagation();
        audio.play('click');
        onClickHotspot(hs.id);
      });
      this.hotspotsLayer.appendChild(btn);
      pinMap.set(hs.id, btn);
      setTimeout(() => btn.classList.add('is-shown'), 60 + idx * 80);
    });

    if (this.exploreBar) {
      const visitedHere = hotspots.filter(h => h.visited).length;
      const canExit = cfg.exitLabel && (Object.keys(this.runner.visitedHotspots).length >= (cfg.minVisited || 0));
      const cleanExit = String(cfg.exitText || '离开此处 继续').replace(/\s*[·・]\s*/g, ' ').trim();
      const cardsHtml = hotspots.map((hs, idx) => `
        <button type="button" class="vn-explore-item${hs.visited ? ' is-visited' : ''}" data-tray-hs="${escapeHtml(hs.id)}">
          <span class="vn-ei-num">${String(idx + 1).padStart(2, '0')}</span>
          <span class="vn-ei-name">${escapeHtml(hs.label)}</span>
          ${hs.visited ? '<span class="vn-ei-badge">✓</span>' : ''}
        </button>`).join('');
      this.exploreBar.innerHTML = `
        <div class="vn-explore-head">
          <div class="vn-explore-title-wrap">
            <span class="vn-explore-title">现场检视</span>
            <span class="vn-explore-prog">已查 ${visitedHere} / ${hotspots.length}</span>
            ${cfg.hint ? `<span class="vn-explore-hint">${escapeHtml(cfg.hint)}</span>` : ''}
          </div>
          ${cfg.exitLabel ? `<button type="button" class="vn-explore-exit" ${canExit ? '' : 'disabled'}>${escapeHtml(cleanExit)}</button>` : ''}
        </div>
        <div class="vn-explore-cards">${cardsHtml}</div>`;
      this.exploreBar.classList.remove('hidden');

      this.exploreBar.querySelectorAll('[data-tray-hs]').forEach(card => {
        const hsId = card.dataset.trayHs;
        trayMap.set(hsId, card);
        card.addEventListener('pointerenter', () => {
          audio.play('select');
          linkHover(hsId, true);
        });
        card.addEventListener('pointerleave', () => linkHover(hsId, false));
        card.addEventListener('click', e => {
          e.stopPropagation();
          audio.play('click');
          onClickHotspot(hsId);
        });
      });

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
    this.frame?.classList.remove('is-exploring');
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
    audio.ambience(r.currentAmb || null, { volume: r.currentAmbVol != null ? r.currentAmbVol : 0.35, fade: 900 });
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
    if (r.activeCg) await this.showCg(r.activeCg);
    else this.hideCg('none');
    this.applyBars(r.bars || 'none');
    this.applyCamera(r.camera || { mode: 'wide', zoom: 1, dur: 0 });

    if (r.state === 'WAIT_TEXT' && r.currentText) {
      this.renderText(r.currentText, { instant: true });
    } else if (r.state === 'WAIT_CHOICE' && r.pendingChoice) {
      if (r.currentText) this.renderText(r.currentText, { instant: true });
      this.renderChoices(r.pendingChoice, callbacks.onChoose);
    } else if (r.state === 'WAIT_EXPLORE' && r.exploreConfig) {
      this.renderExplore(r.hotspots, r.exploreConfig, callbacks.onHotspot, callbacks.onExitExplore);
    }
  }

  showPropDelta({ prop, label, delta, value }) {
    if (!this.kizunaToastEl || !delta) return;
    clearTimeout(this._kizunaTimer);
    const seal = PROP_SEALS[prop] || '录';
    const isPos = delta > 0;
    const sign = isPos ? `+${delta}` : String(delta);
    this.kizunaToastEl.innerHTML = `
      <span class="vn-kizuna-seal">${seal}</span>
      <span class="vn-kizuna-label">${escapeHtml(label || prop)}</span>
      <span class="vn-kizuna-delta ${isPos ? 'is-pos' : 'is-neg'}">${sign}</span>`;
    this.kizunaToastEl.classList.remove('hidden');
    requestAnimationFrame(() => this.kizunaToastEl.classList.add('is-shown'));
    this._kizunaTimer = setTimeout(() => {
      this.kizunaToastEl.classList.remove('is-shown');
      setTimeout(() => {
        if (!this.kizunaToastEl.classList.contains('is-shown')) {
          this.kizunaToastEl.classList.add('hidden');
        }
      }, 280);
    }, 1850);
  }

  applyEvents(events) {
    for (const ev of events || []) {
      if (ev.type === 'scene') {
        this.applyScene(ev.scene, { trans: ev.trans, time: ev.time, place: ev.place });
      } else if (ev.type === 'prop_delta') {
        this.showPropDelta(ev);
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
      } else if (ev.type === 'cg') {
        this.showCg(ev.cg);
      } else if (ev.type === 'cg_hide') {
        this.hideCg(ev.trans);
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
        if (!ev.track) {
          audio.music(null, { fade: ev.fade != null ? ev.fade : 900 });
        } else {
          audio.music(ev.track, {
            volume: ev.vol,
            fade: ev.fade != null ? ev.fade : 1200,
            loop: ev.loop !== false,
            offset: ev.offset || 0
          });
        }
        this._renderSceneWhitebox();
      } else if (ev.type === 'amb') {
        audio.ambience(ev.track || null, { volume: ev.vol, fade: ev.fade != null ? ev.fade : 1000 });
        this._renderSceneWhitebox();
      } else if (ev.type === 'sfx') {
        audio.play(ev.name);
      } else if (ev.type === 'cam') {
        this.applyCamera(ev.camera);
      } else if (ev.type === 'bars') {
        this.applyBars(ev.mode);
      }
    }
  }

  applyBars(mode = 'none') {
    if (!this.frame) return;
    if (mode && mode !== 'none') this.frame.dataset.bars = mode;
    else delete this.frame.dataset.bars;
  }

  applyCamera(cam = { mode: 'wide', zoom: 1, dur: 4800 }) {
    if (!this.frame) return;
    const mode = cam.mode || 'wide';
    const zoom = Number(cam.zoom) || 1;
    const dur = this.skipMode ? 0 : (Number(cam.dur) || 4800);
    let tx = '0%';
    let ty = '0%';
    if (mode === 'close') { ty = '-1.2%'; }
    else if (mode === 'drift-l') { tx = '-1.8%'; }
    else if (mode === 'drift-r') { tx = '1.8%'; }
    this.frame.dataset.cam = mode;
    this.frame.style.setProperty('--cam-scale', String(zoom));
    this.frame.style.setProperty('--cam-x', tx);
    this.frame.style.setProperty('--cam-y', ty);
    this.frame.style.setProperty('--cam-dur', `${dur}ms`);
  }
}
