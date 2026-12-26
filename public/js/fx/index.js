/* fx/index.js - 可插拔粒子与屏幕特效架构统一入口 */
import { FxRegistry, fxRegistry } from './fxRegistry.js';
import { FxOverlay } from './fxOverlay.js';
import { createParticleEffect } from './particleEmitter.js';
import { registerParticlePlugins } from './plugins/particles.js';
import { registerScreenFxPlugins } from './plugins/screenFx.js';
import { registerBuiltinPresets } from './plugins/presets.js';

let builtinsRegistered = false;

export function registerBuiltinFx(registry = fxRegistry) {
  registerParticlePlugins(registry);
  registerScreenFxPlugins(registry);
  registerBuiltinPresets(registry);
  if (registry === fxRegistry) builtinsRegistered = true;
  return registry;
}

if (!builtinsRegistered) {
  registerBuiltinFx(fxRegistry);
}

export { FxRegistry, fxRegistry, FxOverlay, createParticleEffect };
