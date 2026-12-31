/* fxRegistry.js - 可插拔粒子 / 屏幕特效插件注册表（零依赖、可复用）
 *
 * 插件契约：
 * {
 *   id: string,                          // 唯一标识
 *   label?: string,                      // 可读名称（工坊 UI 使用）
 *   kind: 'particle' | 'screen' | 'hybrid',
 *   defaultLayer: 'back' | 'front' | 'screen',
 *   oneShot?: boolean,                   // true 表示一次性触发效果（isAlive() 返回 false 后自动销毁）
 *   defaults?: Record<string, any>,      // 默认参数
 *   schema?: Array<{ key, label, type, min?, max?, step?, options? }>,
 *   create(params, ctx): {
 *     update(dt, ctx),
 *     render(ctx2d, width, height, alpha, ctx),
 *     setParams?(patch, merged),
 *     isAlive?(): boolean,
 *     getParticleCount?(): number,
 *     destroy?()
 *   }
 * }
 */
import { createParticleEffect } from './particleEmitter.js';

export class FxRegistry {
  constructor() {
    this._plugins = new Map();
    this._presets = new Map();
    this._listeners = new Set();
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit(evt) {
    this._listeners.forEach(fn => {
      try { fn(evt); } catch (e) {}
    });
  }

  register(plugin) {
    if (!plugin || !plugin.id || typeof plugin.create !== 'function') {
      throw new Error('FX 插件必须包含 id 与 create(params, ctx) 工厂函数');
    }
    const normalized = {
      id: String(plugin.id),
      label: plugin.label || plugin.id,
      kind: plugin.kind || 'particle',
      defaultLayer: ['back', 'front', 'screen'].includes(plugin.defaultLayer) ? plugin.defaultLayer : 'front',
      oneShot: !!plugin.oneShot,
      defaults: Object.assign({ level: 1 }, plugin.defaults || {}),
      schema: Array.isArray(plugin.schema) ? plugin.schema.slice() : [],
      create: plugin.create
    };
    this._plugins.set(normalized.id, normalized);
    this._emit({ type: 'register', id: normalized.id, plugin: normalized });
    return normalized;
  }

  unregister(id) {
    const removed = this._plugins.delete(String(id));
    if (removed) this._emit({ type: 'unregister', id: String(id) });
    return removed;
  }

  has(id) {
    return this._plugins.has(String(id));
  }

  get(id) {
    return this._plugins.get(String(id)) || null;
  }

  list({ kind = null, includeOneShot = true } = {}) {
    const out = [];
    for (const p of this._plugins.values()) {
      if (kind && p.kind !== kind) continue;
      if (!includeOneShot && p.oneShot) continue;
      out.push(p);
    }
    return out;
  }

  /**
   * 声明式快捷接口：一行代码热插拔一个自定义 2D 粒子效果
   */
  defineParticle(id, config = {}) {
    const plugin = createParticleEffect(Object.assign({}, config, { id }));
    return this.register(plugin);
  }

  registerPreset(id, preset) {
    if (!id || !preset || !Array.isArray(preset.effects)) {
      throw new Error('FX 预设必须包含 id 与 effects 数组');
    }
    const normalized = {
      id: String(id),
      label: preset.label || id,
      description: preset.description || '',
      effects: preset.effects.map(e => ({
        id: e.id,
        key: e.key || e.id,
        layer: e.layer || null,
        params: Object.assign({}, e.params || {})
      }))
    };
    this._presets.set(normalized.id, normalized);
    this._emit({ type: 'preset', id: normalized.id, preset: normalized });
    return normalized;
  }

  getPreset(id) {
    return this._presets.get(String(id)) || null;
  }

  listPresets() {
    return Array.from(this._presets.values());
  }
}

export const fxRegistry = new FxRegistry();
