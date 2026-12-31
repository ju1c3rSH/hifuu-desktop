/* plugins/particles.js - 内置可插拔 2D 粒子效果集合 */
import { createParticleEffect } from '../particleEmitter.js';

export function registerParticlePlugins(registry) {
  registry.register(createParticleEffect({
    id: 'snow',
    label: '冬雪',
    defaultLayer: 'front',
    shape: 'soft-glow',
    spawnMode: 'edge-top',
    palette: ['#eef4fc', '#dce8f6'],
    minSize: 0.9,
    maxSize: 2.3,
    minSpeedX: -0.012,
    maxSpeedX: 0.022,
    minSpeedY: 0.026,
    maxSpeedY: 0.056,
    minAlpha: 0.24,
    maxAlpha: 0.54,
    swayAmp: 0.012,
    swayFreq: 0.85,
    parallax: 0.022,
    defaults: { count: 48, level: 0.8 }
  }));

  registry.register(createParticleEffect({
    id: 'rain',
    label: '细雨',
    defaultLayer: 'front',
    shape: 'line',
    spawnMode: 'edge-top',
    palette: ['#cde0f2', '#b8cde0'],
    minSize: 1.0,
    maxSize: 1.6,
    minSpeedX: -0.14,
    maxSpeedX: -0.11,
    minSpeedY: 0.82,
    maxSpeedY: 1.32,
    minLen: 0.04,
    maxLen: 0.065,
    minAlpha: 0.14,
    maxAlpha: 0.30,
    swayAmp: 0,
    parallax: 0.018,
    defaults: { count: 72, level: 0.85 }
  }));

  registry.register(createParticleEffect({
    id: 'train-lights',
    label: '列车夜灯',
    defaultLayer: 'back',
    shape: 'streak',
    spawnMode: 'edge-right',
    blendMode: 'screen',
    palette: ['#ffc884', '#ffdfb2', '#bad8ff'],
    yRange: [0.34, 0.62],
    minSize: 1.6,
    maxSize: 4.4,
    minSpeedX: -0.88,
    maxSpeedX: -0.32,
    minSpeedY: 0,
    maxSpeedY: 0,
    minLen: 0.04,
    maxLen: 0.15,
    minAlpha: 0.18,
    maxAlpha: 0.34,
    swayAmp: 0,
    parallax: 0.008,
    defaults: { count: 16, level: 0.9 }
  }));

  registry.register(createParticleEffect({
    id: 'dust',
    label: '浮尘',
    defaultLayer: 'front',
    shape: 'soft-glow',
    spawnMode: 'area',
    blendMode: 'screen',
    palette: ['#ffeed0', '#f6dfc0'],
    yRange: [0.06, 0.86],
    minSize: 0.8,
    maxSize: 1.8,
    minSpeedX: 0.003,
    maxSpeedX: 0.011,
    minSpeedY: -0.006,
    maxSpeedY: 0.009,
    minAlpha: 0.14,
    maxAlpha: 0.30,
    swayAmp: 0.005,
    swayFreq: 0.7,
    twinkleFreq: 1.4,
    parallax: 0.016,
    defaults: { count: 32, level: 0.75 }
  }));

  registry.register(createParticleEffect({
    id: 'petals',
    label: '银杏/落瓣',
    defaultLayer: 'front',
    shape: 'petal',
    spawnMode: 'edge-top',
    palette: ['#e4be6c', '#d8a64c', '#efe2c0'],
    minSize: 2.2,
    maxSize: 4.2,
    minSpeedX: -0.04,
    maxSpeedX: 0.025,
    minSpeedY: 0.045,
    maxSpeedY: 0.095,
    minAlpha: 0.32,
    maxAlpha: 0.68,
    swayAmp: 0.032,
    swayFreq: 1.35,
    spinRange: [-1.8, 1.8],
    parallax: 0.026,
    defaults: { count: 22, level: 0.8 }
  }));

  registry.register(createParticleEffect({
    id: 'embers',
    label: '微光浮粒',
    defaultLayer: 'front',
    shape: 'soft-glow',
    spawnMode: 'vertical-band',
    blendMode: 'lighter',
    palette: ['#fff2d4', '#ffd89c', '#cfe4ff'],
    bandCenter: 0.5,
    bandWidth: 0.34,
    minSize: 0.9,
    maxSize: 2.2,
    minSpeedX: -0.008,
    maxSpeedX: 0.008,
    minSpeedY: -0.045,
    maxSpeedY: -0.015,
    minAlpha: 0.22,
    maxAlpha: 0.56,
    swayAmp: 0.014,
    swayFreq: 1.1,
    twinkleFreq: 2.1,
    parallax: 0.02,
    defaults: { count: 26, level: 0.85 }
  }));

  // 星空 + 双子座偶发流星（自定义插件，展示超越通用发射器的扩展能力）
  registry.register({
    id: 'stars',
    label: '星空流星',
    kind: 'particle',
    defaultLayer: 'back',
    defaults: { level: 0.9, count: 68, speed: 1, meteorRate: 1 },
    schema: [
      { key: 'level', label: '强度', type: 'range', min: 0, max: 1.5, step: 0.05 },
      { key: 'count', label: '星数', type: 'range', min: 12, max: 180, step: 4 },
      { key: 'speed', label: '闪烁速度', type: 'range', min: 0.2, max: 2.5, step: 0.1 },
      { key: 'meteorRate', label: '流星频率', type: 'range', min: 0, max: 3, step: 0.2 }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 0.9, count: 68, speed: 1, meteorRate: 1 }, initialParams);
      let phase = 0;
      let stars = [];
      let meteorTimer = 2.6;
      const meteors = [];

      const syncStars = () => {
        const target = Math.max(0, Math.min(260, Math.round(Number(params.count) || 0)));
        while (stars.length < target) {
          stars.push({
            x: Math.random(),
            y: Math.random() * 0.58,
            r: 0.6 + Math.random() * 1.45,
            tw: Math.random() * Math.PI * 2,
            sp: 0.55 + Math.random() * 1.45
          });
        }
        if (stars.length > target) stars.length = target;
      };
      syncStars();

      const spawnMeteor = () => {
        meteors.push({
          x: 0.32 + Math.random() * 0.6,
          y: 0.04 + Math.random() * 0.22,
          vx: 0.32 + Math.random() * 0.16,
          vy: 0.17 + Math.random() * 0.08,
          life: 0.68,
          maxLife: 0.68
        });
      };

      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
          if (patch.count !== undefined) syncStars();
        },
        getParticleCount() {
          return stars.length + meteors.length;
        },
        update(dt) {
          const sp = Math.max(0.1, Number(params.speed) || 1);
          phase += dt * sp;
          for (let i = meteors.length - 1; i >= 0; i--) {
            const m = meteors[i];
            m.life -= dt;
            m.x -= m.vx * dt;
            m.y += m.vy * dt;
            if (m.life <= 0) meteors.splice(i, 1);
          }
          const rate = Math.max(0, Number(params.meteorRate) || 0);
          if (rate > 0) {
            meteorTimer -= dt * rate;
            if (meteorTimer <= 0) {
              meteorTimer = 4.2 + Math.random() * 5.2;
              spawnMeteor();
            }
          }
        },
        render(ctx2d, w, h, envAlpha = 1, runtimeCtx = {}) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.002) return;
          const ptr = runtimeCtx.pointer || { x: 0, y: 0 };

          for (const s of stars) {
            const a = Math.min(1, (0.3 + 0.58 * (0.5 + 0.5 * Math.sin(phase * s.sp + s.tw))) * level);
            ctx2d.fillStyle = `rgba(235,244,255,${a.toFixed(3)})`;
            ctx2d.beginPath();
            ctx2d.arc(s.x * w - ptr.x * 5, s.y * h - ptr.y * 3, s.r, 0, Math.PI * 2);
            ctx2d.fill();
          }

          for (const m of meteors) {
            const k = Math.max(0, m.life / m.maxLife);
            const x1 = m.x * w;
            const y1 = m.y * h;
            const x2 = (m.x + 0.085) * w;
            const y2 = (m.y - 0.048) * h;
            const grad = ctx2d.createLinearGradient(x1, y1, x2, y2);
            grad.addColorStop(0, `rgba(248,252,255,${Math.min(1, k * 0.88 * level).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(248,252,255,0)');
            ctx2d.strokeStyle = grad;
            ctx2d.lineWidth = 1.6;
            ctx2d.beginPath();
            ctx2d.moveTo(x1, y1);
            ctx2d.lineTo(x2, y2);
            ctx2d.stroke();
          }
        }
      };
    }
  });

  // 时空涡流伪风（Doctor Who 风格漩涡隧穿 + “呼呼”疾驰气流弧线，零每帧渐变分配）
  registry.register({
    id: 'vortex-wind',
    label: '时空涡流伪风',
    kind: 'particle',
    defaultLayer: 'front',
    defaults: { level: 1.0, count: 52, speed: 1.35, swirl: 0.85 },
    schema: [
      { key: 'level', label: '强度', type: 'range', min: 0, max: 1.5, step: 0.05 },
      { key: 'count', label: '风痕数', type: 'range', min: 16, max: 96, step: 4 },
      { key: 'speed', label: '疾速', type: 'range', min: 0.4, max: 2.5, step: 0.05 },
      { key: 'swirl', label: '旋扭', type: 'range', min: 0, max: 1.8, step: 0.05 }
    ],
    create(initialParams = {}) {
      let params = Object.assign({ level: 1.0, count: 52, speed: 1.35, swirl: 0.85 }, initialParams);
      const colors = ['238,244,255', '200,180,240', '255,228,190', '158,196,244'];
      const streaks = [];
      const ribbons = [];

      const makeStreak = (init = false) => ({
        angle: Math.random() * Math.PI * 2,
        r: init ? (0.06 + Math.random() * 0.88) : (0.05 + Math.random() * 0.08),
        vr: 0.36 + Math.random() * 0.62,
        len: 0.08 + Math.random() * 0.14,
        w: 1.0 + Math.random() * 2.1,
        a: 0.24 + Math.random() * 0.48,
        rgb: colors[Math.floor(Math.random() * colors.length)]
      });
      const makeRibbon = (init = false) => ({
        x: 0.10 + Math.random() * 0.80,
        y: init ? Math.random() : (1.06 + Math.random() * 0.25),
        vy: 0.85 + Math.random() * 0.65,
        amp: 0.025 + Math.random() * 0.04,
        len: 0.18 + Math.random() * 0.20,
        w: 1.4 + Math.random() * 2.2,
        a: 0.18 + Math.random() * 0.28,
        rgb: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * Math.PI * 2
      });

      const syncCounts = (init = false) => {
        const target = Math.max(8, Math.min(120, Math.round(Number(params.count) || 52)));
        const rTarget = Math.max(6, Math.round(target * 0.27));
        const sTarget = Math.max(8, target - rTarget);
        while (streaks.length < sTarget) streaks.push(makeStreak(init));
        if (streaks.length > sTarget) streaks.length = sTarget;
        while (ribbons.length < rTarget) ribbons.push(makeRibbon(init));
        if (ribbons.length > rTarget) ribbons.length = rTarget;
      };
      syncCounts(true);

      let t = 0;
      return {
        setParams(patch = {}, merged = null) {
          params = merged ? Object.assign({}, params, merged) : Object.assign({}, params, patch);
          if (patch.count !== undefined) syncCounts(true);
        },
        getParticleCount() { return streaks.length + ribbons.length; },
        update(dt) {
          t += dt;
          const sp = Math.max(0.15, Number(params.speed) || 1.35);
          const sw = Number(params.swirl) || 0.85;
          for (let i = 0; i < streaks.length; i++) {
            const s = streaks[i];
            const accel = 0.6 + s.r * 1.9;
            s.r += s.vr * accel * sp * dt;
            s.angle += sw * (0.45 + s.r * 0.7) * sp * dt;
            if (s.r > 0.98) streaks[i] = makeStreak(false);
          }
          for (let i = 0; i < ribbons.length; i++) {
            const b = ribbons[i];
            b.y -= b.vy * sp * dt;
            if (b.y + b.len < -0.1) ribbons[i] = makeRibbon(false);
          }
        },
        render(ctx2d, w, h, envAlpha = 1) {
          const level = Math.max(0, Number(params.level) || 0) * envAlpha;
          if (level <= 0.002) return;
          const cx = w * 0.5;
          const cy = h * 0.46;
          const maxDim = Math.hypot(w, h) * 0.62;
          const sw = Number(params.swirl) || 0.85;

          ctx2d.save();
          ctx2d.lineCap = 'round';

          for (const s of streaks) {
            const r0 = s.r * maxDim;
            const r1 = (s.r + s.len * (0.55 + s.r)) * maxDim;
            const a0 = s.angle;
            const a1 = s.angle + sw * 0.16;
            const x0 = cx + Math.cos(a0) * r0;
            const y0 = cy + Math.sin(a0) * r0 * 0.76;
            const x1 = cx + Math.cos(a1) * r1;
            const y1 = cy + Math.sin(a1) * r1 * 0.76;
            const edgeFade = s.r < 0.16 ? s.r / 0.16 : (s.r > 0.82 ? (0.98 - s.r) / 0.16 : 1);
            const alpha = Math.max(0, Math.min(1, s.a * edgeFade * level));
            if (alpha <= 0.01) continue;
            ctx2d.strokeStyle = `rgba(${s.rgb},${alpha.toFixed(3)})`;
            ctx2d.lineWidth = s.w * (0.65 + s.r * 0.85);
            ctx2d.beginPath();
            ctx2d.moveTo(x0, y0);
            ctx2d.lineTo(x1, y1);
            ctx2d.stroke();
          }

          // 向上疾扫的“呼呼”伪风弧线
          for (const b of ribbons) {
            const x = b.x * w;
            const y0 = b.y * h;
            const y1 = (b.y + b.len) * h;
            const sway = Math.sin(t * 7.2 + b.phase) * b.amp * w;
            const alpha = Math.max(0, Math.min(1, b.a * level));
            ctx2d.strokeStyle = `rgba(${b.rgb},${alpha.toFixed(3)})`;
            ctx2d.lineWidth = b.w;
            ctx2d.beginPath();
            ctx2d.moveTo(x, y0);
            ctx2d.quadraticCurveTo(x + sway, (y0 + y1) * 0.5, x - sway * 0.45, y1);
            ctx2d.stroke();
          }

          ctx2d.restore();
        },
        destroy() {
          streaks.length = 0;
          ribbons.length = 0;
        }
      };
    }
  });
}
