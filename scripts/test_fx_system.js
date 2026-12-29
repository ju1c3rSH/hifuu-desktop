'use strict';
const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');

function makeMockCanvas() {
  const ops = [];
  const makeGrad = () => ({ addColorStop() {} });
  const ctx = {
    globalCompositeOperation: 'source-over',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    setTransform() {},
    clearRect(...a) { ops.push(['clear', a]); },
    fillRect(...a) { ops.push(['fillRect', a]); },
    beginPath() {},
    closePath() {},
    arc(...a) { ops.push(['arc', a]); },
    ellipse(...a) { ops.push(['ellipse', a]); },
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    fill() { ops.push(['fill']); },
    stroke() { ops.push(['stroke']); },
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    createLinearGradient: makeGrad,
    createRadialGradient: makeGrad
  };
  return {
    width: 1280,
    height: 720,
    getContext: () => ctx,
    _ops: ops
  };
}

async function run() {
  const fxUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'fx', 'index.js')).href;
  const { FxRegistry, fxRegistry, FxOverlay } = await import(fxUrl);

  // 1. 内置插件与预设检查
  const builtins = fxRegistry.list({ includeOneShot: true }).map(p => p.id);
  for (const id of ['snow', 'rain', 'stars', 'train-lights', 'dust', 'petals', 'embers', 'vortex-wind', 'seam', 'erasure', 'vignette', 'film-grain', 'rain-glass', 'flash', 'glitch', 'pulse-ring']) {
    assert.ok(builtins.includes(id), `Missing builtin plugin: ${id}`);
  }
  assert.ok(fxRegistry.listPresets().length >= 9, 'Expected at least 9 builtin presets');
  console.log(`PASS: builtin registry loaded (${builtins.length} plugins, ${fxRegistry.listPresets().length} presets)`);

  // 2. 独立 Registry + 三层无头 Canvas 合成测试
  const back = makeMockCanvas();
  const front = makeMockCanvas();
  const screen = makeMockCanvas();
  const overlay = new FxOverlay({
    canvases: { back, front, screen },
    registry: fxRegistry
  });

  // 预设应用（含 vortex_fall 与脏层跳过验证）
  assert.strictEqual(overlay.applyPreset('vortex_fall', { clearExisting: true, fadeInMs: 0 }), true);
  overlay.step(0.016);
  assert.ok(front._ops.some(o => o[0] === 'stroke'), 'vortex-wind should draw streaking wind lines');

  assert.strictEqual(overlay.applyPreset('seam_0317', { clearExisting: true, fadeInMs: 0 }), true);
  let active = overlay.getActiveInstances();
  assert.ok(active.some(i => i.id === 'stars' && i.layer === 'back'));
  assert.ok(active.some(i => i.id === 'embers' && i.layer === 'front'));
  assert.ok(active.some(i => i.id === 'seam' && i.layer === 'screen'));
  overlay.step(0.016);
  assert.ok(back._ops.some(o => o[0] === 'arc'), 'back layer should draw stars');
  assert.ok(front._ops.some(o => o[0] === 'arc'), 'front layer should draw embers');
  assert.ok(screen._ops.some(o => o[0] === 'fillRect'), 'screen layer should draw seam');
  console.log('PASS: 3-layer preset mount & render verified (vortex_fall + seam_0317)');

  // 脏层跳过：清空并完成收敛后，连续 step() 不应再触发 clearRect
  overlay.clear({ fadeOutMs: 0 });
  overlay.step(0.016); // 清一次残帧
  const clearsBefore = back._ops.filter(o => o[0] === 'clear').length;
  overlay.step(0.016);
  overlay.step(0.016);
  const clearsAfter = back._ops.filter(o => o[0] === 'clear').length;
  assert.strictEqual(clearsAfter, clearsBefore, 'Empty idle layers must skip redundant clearRect');
  console.log('PASS: dirty-layer clearRect skip verified');

  // 重新挂载预设供后续测试
  overlay.applyPreset('seam_0317', { clearExisting: true, fadeInMs: 0 });

  // 3. 热插拔自定义粒子插件（同类型多 key 叠放 + 动态 count + moveLayer）
  fxRegistry.defineParticle('test_firefly', {
    label: '测试萤火',
    defaultLayer: 'front',
    shape: 'soft-glow',
    palette: ['#f5e898'],
    twinkleFreq: 2.0,
    defaults: { count: 10, level: 0.9 }
  });
  const k1 = overlay.mount('test_firefly', { count: 12 }, { key: 'ff_a', layer: 'front', fadeInMs: 0 });
  const k2 = overlay.mount('test_firefly', { count: 6 }, { key: 'ff_b', layer: 'back', fadeInMs: 0 });
  assert.strictEqual(k1, 'ff_a');
  assert.strictEqual(k2, 'ff_b');
  overlay.setParams('ff_a', { count: 20, wind: 0.4 });
  let ffA = overlay.getActiveInstances().find(i => i.key === 'ff_a');
  assert.strictEqual(ffA.particleCount, 20, 'Dynamic count resize failed');
  assert.strictEqual(overlay.moveLayer('ff_a', 'screen'), true);
  ffA = overlay.getActiveInstances().find(i => i.key === 'ff_a');
  assert.strictEqual(ffA.layer, 'screen');
  overlay.unmount('ff_a', { fadeOutMs: 0 });
  overlay.unmount('ff_b', { fadeOutMs: 0 });
  fxRegistry.unregister('test_firefly');
  console.log('PASS: hot-plug defineParticle, multi-key stack, dynamic count resize, moveLayer');

  // 4. 一次性 trigger 自动退休
  overlay.trigger('pulse-ring', { duration: 120, level: 0.9 });
  overlay.trigger('flash', { duration: 100, level: 0.9 });
  overlay.trigger('glitch', { duration: 100, level: 0.9 });
  assert.strictEqual(overlay.getActiveInstances().filter(i => i.oneShot).length, 3);
  for (let i = 0; i < 12; i++) overlay.step(0.03);
  assert.strictEqual(overlay.getActiveInstances().filter(i => i.oneShot).length, 0, 'One-shot FX should auto-retire');
  console.log('PASS: one-shot triggers (pulse-ring / flash / glitch) auto-retire');

  // 5. 平滑淡出卸载 & 序列化
  overlay.start();
  const snap = overlay.serialize();
  assert.ok(Array.isArray(snap) && snap.length > 0);
  overlay.clear({ fadeOutMs: 100 });
  for (let i = 0; i < 10; i++) overlay.step(0.03);
  assert.strictEqual(overlay.getActiveInstances().length, 0, 'Fade-out unmount should clear all instances');
  overlay.setState(snap);
  assert.strictEqual(overlay.getActiveInstances().length, snap.length, 'setState should restore serialized FX');
  overlay.destroy();
  console.log('PASS: fade-out unmount & serialize/setState restore');

  // 6. 验证新实例 FxRegistry 完全隔离
  const isolated = new FxRegistry();
  assert.strictEqual(isolated.list().length, 0);
  console.log('PASS: isolated FxRegistry independence');

  console.log('ALL FX SYSTEM CHECKS PASSED');
}

run().catch(err => {
  console.error('FX TEST FAILED:', err);
  process.exit(1);
});
