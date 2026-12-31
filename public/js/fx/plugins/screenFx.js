/* plugins/screenFx.js - 内置可插拔屏幕空间叠层效果（默认挂载于 screen 层） */

function hexToRgb(input, fallback = '255,250,240') {
  const s = String(input || '').trim();
  if (/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(s)) return s;
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (!m) return fallback;
  let hex = m[1];
  if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  const n = parseInt(hex, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

export function registerScreenFxPlugins(registry) {
  // 1. 03:17 竖直边界裂缝（持续脉动 + 双侧冷暖溢光 + 浮粒）
  registry.register({
    id: 'seam',
    label: '03:17 接缝',
    kind: 'hybrid',
    defaultLayer: 'screen',
    defaults: { level: 0.9, x: 0.5, width: 110, period: 3.17 },
    schema: [
      { key: 'level', label: '强度', type: 'range', min: 0, max: 1.5, step: 0.05 },
      { key: 'x', label: '横向位置', type: 'range', min: 0.15, max: 0.85, step: 0.01 },
      { key: 'width', label: '光晕宽度', type: 'range', min: 40, max: 260, step: 5 },
      { key: 'period', label: '脉动周期', type: 'range', min: 1.2, max: 6.0, step: 0.05 }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 0.9, x: 0.5, width: 110, period: 3.17 }, initialParams);
      let phase = 0;
      const motes = Array.from({ length: 24 }, () => ({
        ox: (Math.random() - 0.5) * 0.09,
        y: Math.random(),
        vy: -0.018 - Math.random() * 0.028,
        r: 0.9 + Math.random() * 1.9,
        a: 0.25 + Math.random() * 0.45
      }));

      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
        },
        getParticleCount() { return motes.length; },
        update(dt) {
          phase += dt;
          for (const p of motes) {
            p.y += p.vy * dt;
            if (p.y < -0.02) {
              p.y = 1.02;
              p.ox = (Math.random() - 0.5) * 0.09;
            }
          }
        },
        render(ctx2d, w, h, envAlpha = 1) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.002) return;
          const period = Math.max(0.6, Number(params.period) || 3.17);
          const pulse = 0.78 + 0.22 * Math.sin(phase * (Math.PI * 2 / period));
          const cx = w * Number(params.x || 0.5);
          const hw = Math.max(20, Number(params.width) || 110);

          const glow = ctx2d.createLinearGradient(cx - hw, 0, cx + hw, 0);
          glow.addColorStop(0, 'rgba(255,244,218,0)');
          glow.addColorStop(0.45, `rgba(255,232,188,${(0.11 * pulse * level).toFixed(3)})`);
          glow.addColorStop(0.5, `rgba(255,251,240,${(0.48 * pulse * level).toFixed(3)})`);
          glow.addColorStop(0.55, `rgba(182,212,248,${(0.12 * pulse * level).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(182,212,248,0)');
          ctx2d.fillStyle = glow;
          ctx2d.fillRect(cx - hw, 0, hw * 2, h);

          ctx2d.fillStyle = `rgba(255,252,244,${Math.min(1, 0.82 * pulse * level).toFixed(3)})`;
          ctx2d.fillRect(cx - 1.25, 0, 2.5, h);

          for (const p of motes) {
            ctx2d.fillStyle = `rgba(255,248,230,${Math.min(1, p.a * pulse * level).toFixed(3)})`;
            ctx2d.beginPath();
            ctx2d.arc(cx + p.ox * w, p.y * h, p.r, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }
      };
    }
  });

  // 2. 除籍扫带（世界 B 冷色扫描漂移 + 偶发细微水平撕裂）
  registry.register({
    id: 'erasure',
    label: '除籍扫带',
    kind: 'screen',
    defaultLayer: 'screen',
    defaults: { level: 0.7, speed: 1, color: '#9ab6d4' },
    schema: [
      { key: 'level', label: '强度', type: 'range', min: 0, max: 1.5, step: 0.05 },
      { key: 'speed', label: '扫速', type: 'range', min: 0.2, max: 3, step: 0.1 },
      { key: 'color', label: '色调', type: 'color' }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 0.7, speed: 1, color: '#9ab6d4' }, initialParams);
      let bandY = 0.22;
      let tickAcc = 0;
      const lines = [];

      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
        },
        update(dt) {
          const sp = Math.max(0.1, Number(params.speed) || 1);
          bandY += 0.14 * sp * dt;
          if (bandY > 1.16) bandY = -0.16;
          tickAcc += dt;
          if (tickAcc >= 0.18) {
            tickAcc = 0;
            lines.length = 0;
            if (Math.random() < 0.45) {
              const n = 1 + Math.floor(Math.random() * 3);
              for (let i = 0; i < n; i++) {
                lines.push({ y: Math.random(), x: Math.random() * 0.4, w: 0.25 + Math.random() * 0.65, a: 0.06 + Math.random() * 0.12 });
              }
            }
          }
        },
        render(ctx2d, w, h, envAlpha = 1) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.002) return;
          const rgb = hexToRgb(params.color, '154,182,212');
          const by = bandY * h;
          const grad = ctx2d.createLinearGradient(0, by - 42, 0, by + 42);
          grad.addColorStop(0, `rgba(${rgb},0)`);
          grad.addColorStop(0.5, `rgba(${rgb},${(0.08 * level).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb},0)`);
          ctx2d.fillStyle = grad;
          ctx2d.fillRect(0, by - 42, w, 84);

          for (const l of lines) {
            ctx2d.fillStyle = `rgba(${rgb},${(l.a * level).toFixed(3)})`;
            ctx2d.fillRect(l.x * w, l.y * h, l.w * w, 1);
          }
        }
      };
    }
  });

  // 3. 电影感光学暗角（Vignette）
  registry.register({
    id: 'vignette',
    label: '光学暗角',
    kind: 'screen',
    defaultLayer: 'screen',
    defaults: { level: 0.5, softness: 0.58, color: '#06080d' },
    schema: [
      { key: 'level', label: '浓度', type: 'range', min: 0, max: 1.2, step: 0.05 },
      { key: 'softness', label: '内圈半径', type: 'range', min: 0.25, max: 0.85, step: 0.02 },
      { key: 'color', label: '边缘色', type: 'color' }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 0.5, softness: 0.58, color: '#06080d' }, initialParams);
      let cachedGrad = null;
      let cachedKey = '';
      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
          cachedKey = '';
        },
        update() {},
        render(ctx2d, w, h, envAlpha = 1) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.002) return;
          const rgb = hexToRgb(params.color, '6,8,13');
          const soft = Math.max(0.15, Number(params.softness) || 0.58);
          const alphaQ = Math.round(Math.min(0.92, level * 0.72) * 100);
          const key = `${w}x${h}|${soft.toFixed(2)}|${rgb}|${alphaQ}`;
          if (!cachedGrad || cachedKey !== key) {
            const rInner = Math.min(w, h) * soft * 0.6;
            const rOuter = Math.hypot(w, h) * 0.58;
            const grad = ctx2d.createRadialGradient(w * 0.5, h * 0.48, rInner, w * 0.5, h * 0.5, rOuter);
            grad.addColorStop(0, `rgba(${rgb},0)`);
            grad.addColorStop(1, `rgba(${rgb},${(alphaQ / 100).toFixed(3)})`);
            cachedGrad = grad;
            cachedKey = key;
          }
          ctx2d.fillStyle = cachedGrad;
          ctx2d.fillRect(0, 0, w, h);
        }
      };
    }
  });

  // 4. 35mm 轻量胶片颗粒（低帧率随机采样，省 CPU 且更有胶片感）
  registry.register({
    id: 'film-grain',
    label: '胶片颗粒',
    kind: 'screen',
    defaultLayer: 'screen',
    defaults: { level: 0.35, fps: 12 },
    schema: [
      { key: 'level', label: '强度', type: 'range', min: 0, max: 1.2, step: 0.05 },
      { key: 'fps', label: '刷新率', type: 'range', min: 4, max: 24, step: 1 }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 0.35, fps: 12 }, initialParams);
      let acc = 0;
      const dots = Array.from({ length: 140 }, () => ({
        x: Math.random(),
        y: Math.random(),
        s: Math.random() > 0.75 ? 2 : 1,
        light: Math.random() > 0.45
      }));

      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
        },
        update(dt) {
          const interval = 1 / Math.max(2, Number(params.fps) || 12);
          acc += dt;
          if (acc >= interval) {
            acc = 0;
            for (const d of dots) {
              d.x = Math.random();
              d.y = Math.random();
              d.light = Math.random() > 0.45;
            }
          }
        },
        render(ctx2d, w, h, envAlpha = 1) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.002) return;
          const a = Math.min(0.18, 0.09 * level);
          for (const d of dots) {
            ctx2d.fillStyle = d.light
              ? `rgba(245,240,228,${a.toFixed(3)})`
              : `rgba(8,10,14,${(a * 1.1).toFixed(3)})`;
            ctx2d.fillRect(d.x * w, d.y * h, d.s, d.s);
          }
        }
      };
    }
  });

  // 5. 玻璃水珠滑落（雨夜列车 / 窗边）
  registry.register({
    id: 'rain-glass',
    label: '玻璃雨痕',
    kind: 'screen',
    defaultLayer: 'screen',
    defaults: { level: 0.65, count: 18, speed: 1 },
    schema: [
      { key: 'level', label: '强度', type: 'range', min: 0, max: 1.5, step: 0.05 },
      { key: 'count', label: '水珠数', type: 'range', min: 4, max: 48, step: 2 },
      { key: 'speed', label: '滑速', type: 'range', min: 0.2, max: 2.5, step: 0.1 }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 0.65, count: 18, speed: 1 }, initialParams);
      const drops = [];
      const spawn = (init = false) => ({
        x: Math.random(),
        y: init ? Math.random() : -0.05,
        vy: 0.03 + Math.random() * 0.08,
        r: 1.4 + Math.random() * 2.2,
        tail: 0.03 + Math.random() * 0.07,
        pause: Math.random() > 0.6 ? Math.random() * 1.2 : 0
      });
      const sync = () => {
        const target = Math.max(0, Math.min(80, Math.round(Number(params.count) || 0)));
        while (drops.length < target) drops.push(spawn(true));
        if (drops.length > target) drops.length = target;
      };
      sync();

      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
          if (patch.count !== undefined) sync();
        },
        getParticleCount() { return drops.length; },
        update(dt) {
          const sp = Math.max(0.1, Number(params.speed) || 1);
          for (let i = 0; i < drops.length; i++) {
            const d = drops[i];
            if (d.pause > 0) {
              d.pause -= dt;
              continue;
            }
            d.y += d.vy * sp * dt;
            if (Math.random() < 0.02) d.pause = 0.2 + Math.random() * 0.5;
            if (d.y > 1.08) drops[i] = spawn(false);
          }
        },
        render(ctx2d, w, h, envAlpha = 1) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.002) return;
          for (const d of drops) {
            const x = d.x * w;
            const y = d.y * h;
            const grad = ctx2d.createLinearGradient(x, y - d.tail * h, x, y);
            grad.addColorStop(0, 'rgba(220,235,250,0)');
            grad.addColorStop(1, `rgba(220,235,250,${Math.min(0.45, 0.22 * level).toFixed(3)})`);
            ctx2d.strokeStyle = grad;
            ctx2d.lineWidth = Math.max(1, d.r * 0.55);
            ctx2d.beginPath();
            ctx2d.moveTo(x, y - d.tail * h);
            ctx2d.lineTo(x, y);
            ctx2d.stroke();

            ctx2d.fillStyle = `rgba(236,246,255,${Math.min(0.7, 0.42 * level).toFixed(3)})`;
            ctx2d.beginPath();
            ctx2d.arc(x, y, d.r, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }
      };
    }
  });

  // ── 一次性触发屏幕效果（自动退休） ──

  registry.register({
    id: 'flash',
    label: '闪白',
    kind: 'screen',
    defaultLayer: 'screen',
    oneShot: true,
    defaults: { level: 0.9, duration: 480, color: '#f5f0e6' },
    create(initialParams = {}) {
      const dur = Math.max(0.08, (Number(initialParams.duration) || 480) / 1000);
      const level = Math.max(0, Number(initialParams.level) || 0.9);
      const rgb = hexToRgb(initialParams.color, '245,240,230');
      let t = 0;
      return {
        isAlive() { return t < dur; },
        update(dt) { t += dt; },
        render(ctx2d, w, h, envAlpha = 1) {
          const k = Math.max(0, 1 - t / dur);
          ctx2d.fillStyle = `rgba(${rgb},${Math.min(1, k * k * level * envAlpha).toFixed(3)})`;
          ctx2d.fillRect(0, 0, w, h);
        }
      };
    }
  });

  registry.register({
    id: 'glitch',
    label: '信号撕裂',
    kind: 'screen',
    defaultLayer: 'screen',
    oneShot: true,
    defaults: { level: 0.9, duration: 340 },
    create(initialParams = {}) {
      const dur = Math.max(0.08, (Number(initialParams.duration) || 340) / 1000);
      const level = Math.max(0, Number(initialParams.level) || 0.9);
      let t = 0;
      let bars = [];
      let nextStep = 0;
      return {
        isAlive() { return t < dur; },
        update(dt) {
          t += dt;
          if (t >= nextStep) {
            nextStep = t + 0.045;
            bars = Array.from({ length: 7 }, () => ({
              y: Math.random(),
              h: 0.008 + Math.random() * 0.04,
              cyan: Math.random() > 0.5
            }));
          }
        },
        render(ctx2d, w, h, envAlpha = 1) {
          const k = Math.max(0, 1 - t / dur);
          for (const b of bars) {
            ctx2d.fillStyle = b.cyan
              ? `rgba(110,185,238,${(0.28 * k * level * envAlpha).toFixed(3)})`
              : `rgba(235,172,110,${(0.24 * k * level * envAlpha).toFixed(3)})`;
            ctx2d.fillRect(0, b.y * h, w, b.h * h);
          }
        }
      };
    }
  });

  registry.register({
    id: 'pulse-ring',
    label: '脉动波纹',
    kind: 'screen',
    defaultLayer: 'screen',
    oneShot: true,
    defaults: { level: 0.85, x: 0.5, y: 0.46, duration: 1100, color: '#f0e2c4' },
    create(initialParams = {}) {
      const dur = Math.max(0.2, (Number(initialParams.duration) || 1100) / 1000);
      const level = Math.max(0, Number(initialParams.level) || 0.85);
      const cx = initialParams.x != null ? Number(initialParams.x) : 0.5;
      const cy = initialParams.y != null ? Number(initialParams.y) : 0.46;
      const rgb = hexToRgb(initialParams.color, '240,226,196');
      let t = 0;
      return {
        isAlive() { return t < dur; },
        update(dt) { t += dt; },
        render(ctx2d, w, h, envAlpha = 1) {
          const k = Math.min(1, t / dur);
          const ease = 1 - Math.pow(1 - k, 3);
          const maxR = Math.hypot(w, h) * 0.46;
          for (let i = 0; i < 2; i++) {
            const delay = i * 0.16;
            const lk = Math.max(0, Math.min(1, (k - delay) / (1 - delay)));
            if (lk <= 0) continue;
            const r = ease * maxR * (i === 0 ? 1 : 0.72);
            const a = (1 - lk) * 0.58 * level * envAlpha;
            ctx2d.strokeStyle = `rgba(${rgb},${a.toFixed(3)})`;
            ctx2d.lineWidth = Math.max(1, (1 - lk) * 3.2);
            ctx2d.beginPath();
            ctx2d.arc(w * cx, h * cy, r, 0, Math.PI * 2);
            ctx2d.stroke();
          }
        }
      };
    }
  });

  // 8. 变形宽银幕横向光晕（Anamorphic Halation — SEAM 高潮电影胶片感）
  registry.register({
    id: 'halation',
    label: '宽银幕光晕',
    kind: 'screen',
    defaultLayer: 'screen',
    defaults: { level: 0.8, color: '#cfe6ff' },
    schema: [
      { key: 'level', label: '强度', type: 'range', min: 0, max: 1.5, step: 0.05 }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 0.8, color: '#cfe6ff' }, initialParams);
      let t = 0;
      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
        },
        update(dt) { t += dt; },
        render(ctx2d, w, h, envAlpha = 1) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.005) return;
          const pulse = 0.84 + 0.16 * Math.sin(t * 1.98);
          const a = Math.min(0.32, 0.16 * level * pulse);
          const cy = h * 0.48;
          ctx2d.save();
          ctx2d.globalCompositeOperation = 'screen';
          const grad = ctx2d.createLinearGradient(0, cy - h * 0.12, 0, cy + h * 0.12);
          grad.addColorStop(0, 'rgba(180, 214, 255, 0)');
          grad.addColorStop(0.45, `rgba(180, 214, 255, ${(a * 0.7).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(255, 246, 224, ${a.toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(180, 214, 255, ${(a * 0.7).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(180, 214, 255, 0)');
          ctx2d.fillStyle = grad;
          ctx2d.fillRect(0, cy - h * 0.12, w, h * 0.24);
          ctx2d.restore();
        }
      };
    }
  });
}
