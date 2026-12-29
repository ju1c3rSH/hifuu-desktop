/* fxOverlay.js - 独立可复用的多层叠加画布合成器（零业务耦合）
 *
 * 支持两种挂载方式：
 *   1. 传入容器 container，自动创建 back / front / screen 三层 pointer-events:none 叠加画布；
 *   2. 传入 canvases: { back, front, screen } 复用既有 DOM 画布（精确控制 z-index 插入位置）。
 *
 * 提供无头确定性 step(dt) 接口，可在 Node 环境直接做单元测试。
 */
import { fxRegistry as defaultRegistry } from './fxRegistry.js';

const DEFAULT_LAYER_Z = { back: 2, front: 7, screen: 32 };

export class FxOverlay {
  constructor({
    container = null,
    canvases = null,
    registry = defaultRegistry,
    layers = ['back', 'front', 'screen'],
    maxDpr = 1.25
  } = {}) {
    this.container = container;
    this.registry = registry;
    this.layerNames = layers.slice();
    this.maxDpr = maxDpr;
    this.ownedCanvases = false;

    this.layers = {}; // name -> { canvas, ctx, width, height }
    this.instances = new Map(); // key -> InstanceEntry
    this._seq = 0;

    this.running = false;
    this.enabled = true;
    this.globalIntensity = 1;
    this.reducedMotion = typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
    this.pointer = { x: 0, y: 0 };
    this.width = 1280;
    this.height = 720;

    this.raf = null;
    this.lastT = 0;
    this._layerHasContent = {};
    this._docHidden = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
    this._resizeObserver = null;
    this._onWinResize = () => this.resize();
    this._onVisibility = () => {
      this._docHidden = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
      if (this._docHidden) {
        if (this.raf && typeof cancelAnimationFrame !== 'undefined') {
          cancelAnimationFrame(this.raf);
          this.raf = null;
        }
      } else if (this.running && this.enabled && this.instances.size > 0) {
        this._wake();
      }
    };

    this._initLayers(canvases);
    this.resize();

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('resize', this._onWinResize);
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', this._onVisibility);
    }
    if (typeof ResizeObserver !== 'undefined' && this.container) {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(this.container);
    }
  }

  _initLayers(canvases) {
    if (canvases) {
      for (const name of this.layerNames) {
        const cv = canvases[name];
        if (!cv) continue;
        this.layers[name] = { canvas: cv, ctx: cv.getContext('2d'), width: 1280, height: 720 };
      }
      return;
    }
    if (!this.container || typeof document === 'undefined') return;
    this.ownedCanvases = true;
    for (const name of this.layerNames) {
      const cv = document.createElement('canvas');
      cv.className = `fx-overlay-canvas fx-layer-${name}`;
      cv.dataset.fxLayer = name;
      cv.style.position = 'absolute';
      cv.style.inset = '0';
      cv.style.width = '100%';
      cv.style.height = '100%';
      cv.style.pointerEvents = 'none';
      cv.style.zIndex = String(DEFAULT_LAYER_Z[name] || 10);
      this.container.appendChild(cv);
      this.layers[name] = { canvas: cv, ctx: cv.getContext('2d'), width: 1280, height: 720 };
    }
  }

  resize() {
    const dpr = (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, this.maxDpr) : 1);
    for (const name of Object.keys(this.layers)) {
      const l = this.layers[name];
      const host = this.container || l.canvas.parentElement;
      const rect = host && host.getBoundingClientRect ? host.getBoundingClientRect() : null;
      const w = Math.max(160, Math.round((rect && rect.width) || 1280));
      const h = Math.max(90, Math.round((rect && rect.height) || 720));
      l.width = w;
      l.height = h;
      this.width = w;
      this.height = h;
      l.canvas.width = Math.round(w * dpr);
      l.canvas.height = Math.round(h * dpr);
      if (l.ctx && l.ctx.setTransform) l.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  _pickLayer(requested) {
    if (requested && this.layers[requested]) return requested;
    if (this.layers.front) return 'front';
    const keys = Object.keys(this.layers);
    return keys[0] || null;
  }

  _makeCtx() {
    return {
      width: this.width,
      height: this.height,
      pointer: this.pointer,
      reducedMotion: this.reducedMotion,
      overlay: this
    };
  }

  _wake() {
    if (this.running && this.enabled && !this._docHidden && !this.raf && typeof requestAnimationFrame !== 'undefined') {
      this.lastT = performance.now();
      this.raf = requestAnimationFrame(t => this._loop(t));
    }
  }

  mount(effectId, params = {}, opts = {}) {
    const plugin = this.registry.get(effectId);
    if (!plugin) return null;

    const key = opts.key || effectId;
    const layer = this._pickLayer(opts.layer || plugin.defaultLayer);
    if (!layer) return null;
    const fadeInMs = opts.fadeInMs != null ? Number(opts.fadeInMs) : 380;

    // 已挂载且同类型同层则直接更新参数并恢复淡入
    const existing = this.instances.get(key);
    if (existing && existing.id === effectId && existing.layer === layer && !existing.oneShot) {
      existing.params = Object.assign({}, plugin.defaults, existing.params, params);
      if (typeof existing.impl.setParams === 'function') {
        existing.impl.setParams(params, existing.params);
      }
      existing.fadeTarget = 1;
      existing.fadeDur = Math.max(0.05, fadeInMs / 1000);
      existing.removing = false;
      this._wake();
      return key;
    }

    if (existing) {
      try { existing.impl.destroy && existing.impl.destroy(); } catch (e) {}
      this.instances.delete(key);
    }

    const merged = Object.assign({}, plugin.defaults, params);
    const impl = plugin.create(merged, this._makeCtx());
    const entry = {
      key,
      id: plugin.id,
      label: plugin.label,
      kind: plugin.kind,
      layer,
      oneShot: !!(plugin.oneShot || opts.oneShot),
      params: merged,
      impl,
      alpha: fadeInMs <= 0 || plugin.oneShot ? 1 : 0,
      fadeTarget: 1,
      fadeDur: Math.max(0.05, fadeInMs / 1000),
      removing: false
    };
    this.instances.set(key, entry);
    this._wake();
    return key;
  }

  unmount(key, { fadeOutMs = 420 } = {}) {
    const entry = this.instances.get(key);
    if (!entry) return false;
    if (fadeOutMs <= 0 || !this.running) {
      try { entry.impl.destroy && entry.impl.destroy(); } catch (e) {}
      this.instances.delete(key);
      this._clearEmptyLayers();
      return true;
    }
    entry.removing = true;
    entry.fadeTarget = 0;
    entry.fadeDur = Math.max(0.05, fadeOutMs / 1000);
    return true;
  }

  setParams(key, patch = {}) {
    const entry = this.instances.get(key);
    if (!entry) return false;
    entry.params = Object.assign({}, entry.params, patch);
    if (typeof entry.impl.setParams === 'function') {
      entry.impl.setParams(patch, entry.params);
    }
    this._wake();
    return true;
  }

  moveLayer(key, layer) {
    const entry = this.instances.get(key);
    if (!entry || !this.layers[layer]) return false;
    entry.layer = layer;
    this._wake();
    return true;
  }

  trigger(effectId, params = {}, opts = {}) {
    const plugin = this.registry.get(effectId);
    if (!plugin) return null;
    const key = opts.key || `${effectId}#${++this._seq}`;
    return this.mount(effectId, params, Object.assign({}, opts, {
      key,
      fadeInMs: 0,
      oneShot: true
    }));
  }

  applyPreset(presetId, { level = 1, clearExisting = true, fadeInMs = 450 } = {}) {
    const preset = this.registry.getPreset(presetId);
    if (!preset) return false;
    const nextKeys = new Set();
    for (const item of preset.effects) {
      const scaled = Object.assign({}, item.params);
      if (scaled.level != null) scaled.level = Number(scaled.level) * level;
      else scaled.level = level;
      const key = this.mount(item.id, scaled, { key: item.key || item.id, layer: item.layer, fadeInMs });
      if (key) nextKeys.add(key);
    }
    if (clearExisting) {
      for (const [k, entry] of Array.from(this.instances.entries())) {
        if (!entry.oneShot && !nextKeys.has(k)) {
          this.unmount(k, { fadeOutMs: 420 });
        }
      }
    }
    return true;
  }

  /**
   * 声明式差量同步（供 StoryRunner 与读档重建使用）
   */
  setState(activeList = []) {
    const wanted = new Set();
    for (const item of activeList) {
      const id = item.id || item.mode;
      if (!id || id === 'clear') continue;
      const key = item.key || id;
      const params = Object.assign({}, item.params || {});
      if (item.level != null && params.level == null) params.level = item.level;
      const mountedKey = this.mount(id, params, {
        key,
        layer: item.layer || null,
        fadeInMs: item.fadeInMs != null ? item.fadeInMs : 360
      });
      if (mountedKey) wanted.add(mountedKey);
    }
    for (const [k, entry] of Array.from(this.instances.entries())) {
      if (!entry.oneShot && !wanted.has(k)) {
        this.unmount(k, { fadeOutMs: 360 });
      }
    }
  }

  clear({ layer = null, fadeOutMs = 350 } = {}) {
    for (const [k, entry] of Array.from(this.instances.entries())) {
      if (!layer || entry.layer === layer) {
        this.unmount(k, { fadeOutMs });
      }
    }
    if (fadeOutMs <= 0) this._clearEmptyLayers();
  }

  setPointer(nx, ny) {
    this.pointer.x = Math.max(-1, Math.min(1, Number(nx) || 0));
    this.pointer.y = Math.max(-1, Math.min(1, Number(ny) || 0));
  }

  setGlobalIntensity(v) {
    this.globalIntensity = Math.max(0, Math.min(1.5, Number(v) || 0));
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (!this.enabled) {
      this._clearAllLayers();
    } else {
      this._wake();
    }
  }

  _clearAllLayers() {
    for (const name of Object.keys(this.layers)) {
      const l = this.layers[name];
      if (l.ctx && l.ctx.clearRect) l.ctx.clearRect(0, 0, l.width, l.height);
    }
  }

  _clearEmptyLayers() {
    for (const name of Object.keys(this.layers)) {
      let used = false;
      for (const entry of this.instances.values()) {
        if (entry.layer === name) { used = true; break; }
      }
      if (!used) {
        const l = this.layers[name];
        if (l.ctx && l.ctx.clearRect) l.ctx.clearRect(0, 0, l.width, l.height);
      }
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    this._wake();
  }

  stop() {
    this.running = false;
    if (this.raf && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  /**
   * 单帧确定性步进与绘制（浏览器 rAF 与 Node 测试共用）
   */
  step(dt) {
    const safeDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
    const dirtyLayers = new Set();
    for (const entry of this.instances.values()) dirtyLayers.add(entry.layer);

    // 脏层清理：上一帧空且本帧空的画布绝不调用 clearRect
    for (const name of Object.keys(this.layers)) {
      if (dirtyLayers.has(name) || this._layerHasContent[name]) {
        const l = this.layers[name];
        if (l.ctx && l.ctx.clearRect) l.ctx.clearRect(0, 0, l.width, l.height);
        this._layerHasContent[name] = dirtyLayers.has(name);
      }
    }
    if (!this.enabled) return;

    const ctx = this._makeCtx();

    for (const [k, entry] of Array.from(this.instances.entries())) {
      // 平滑淡入/淡出
      if (entry.alpha !== entry.fadeTarget) {
        const stepAmt = safeDt / entry.fadeDur;
        if (entry.alpha < entry.fadeTarget) entry.alpha = Math.min(entry.fadeTarget, entry.alpha + stepAmt);
        else entry.alpha = Math.max(entry.fadeTarget, entry.alpha - stepAmt);
      }

      if (entry.removing && entry.alpha <= 0.005) {
        try { entry.impl.destroy && entry.impl.destroy(); } catch (e) {}
        this.instances.delete(k);
        continue;
      }

      entry.impl.update(safeDt, ctx);
      if (typeof entry.impl.isAlive === 'function' && !entry.impl.isAlive()) {
        try { entry.impl.destroy && entry.impl.destroy(); } catch (e) {}
        this.instances.delete(k);
        continue;
      }

      const layerObj = this.layers[entry.layer];
      if (!layerObj || !layerObj.ctx) continue;
      const effAlpha = entry.alpha * this.globalIntensity;
      if (effAlpha > 0.002) {
        entry.impl.render(layerObj.ctx, layerObj.width, layerObj.height, effAlpha, ctx);
        this._layerHasContent[entry.layer] = true;
      }
    }
  }

  _loop(now) {
    this.raf = null;
    if (!this.running || !this.enabled) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastT) / 1000));
    this.lastT = now;

    this.step(dt);

    if (this.instances.size > 0) {
      this.raf = requestAnimationFrame(t => this._loop(t));
    }
  }

  getActiveInstances() {
    const out = [];
    for (const entry of this.instances.values()) {
      out.push({
        key: entry.key,
        id: entry.id,
        label: entry.label,
        kind: entry.kind,
        layer: entry.layer,
        oneShot: entry.oneShot,
        alpha: Number(entry.alpha.toFixed(2)),
        removing: entry.removing,
        params: Object.assign({}, entry.params),
        particleCount: typeof entry.impl.getParticleCount === 'function' ? entry.impl.getParticleCount() : 0
      });
    }
    return out;
  }

  serialize() {
    return this.getActiveInstances()
      .filter(i => !i.oneShot && !i.removing)
      .map(({ key, id, layer, params }) => ({ key, id, layer, params }));
  }

  destroy() {
    this.stop();
    for (const entry of this.instances.values()) {
      try { entry.impl.destroy && entry.impl.destroy(); } catch (e) {}
    }
    this.instances.clear();
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('resize', this._onWinResize);
    }
    if (typeof document !== 'undefined' && document.removeEventListener) {
      document.removeEventListener('visibilitychange', this._onVisibility);
    }
    if (this.ownedCanvases) {
      for (const name of Object.keys(this.layers)) {
        const cv = this.layers[name].canvas;
        if (cv && cv.parentElement) cv.parentElement.removeChild(cv);
      }
    }
    this.layers = {};
  }
}
