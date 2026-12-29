/* particleEmitter.js - 数据驱动的可复用 2D 粒子发射器原语
 *
 * 通过纯配置即可衍生出雪、雨、微尘、花瓣、银杏叶、余烬、列车流光、爆发星屑等任意粒子效果。
 */

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function hexToRgb(input) {
  const s = String(input || '').trim();
  if (/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(s)) return s;
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (!m) return '240,245,252';
  let hex = m[1];
  if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  const n = parseInt(hex, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

const glowStampCache = new Map();
function getGlowStamp(rgb) {
  if (typeof document === 'undefined') return null;
  if (glowStampCache.has(rgb)) return glowStampCache.get(rgb);
  const sz = 32;
  const cv = document.createElement('canvas');
  cv.width = sz;
  cv.height = sz;
  const c = cv.getContext('2d');
  if (!c) return null;
  const grad = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.42, `rgba(${rgb},0.42)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = grad;
  c.fillRect(0, 0, sz, sz);
  if (glowStampCache.size >= 32) {
    glowStampCache.delete(glowStampCache.keys().next().value);
  }
  glowStampCache.set(rgb, cv);
  return cv;
}

export function createParticleEffect(config = {}) {
  const {
    id,
    label = id,
    defaultLayer = 'front',
    oneShot = false,
    shape = 'circle',         // circle | soft-glow | streak | line | petal | diamond | ring
    spawnMode = 'area',       // area | edge-top | edge-right | vertical-band | burst
    blendMode = 'source-over',
    palette = ['#f0f5fc'],
    minSize = 1.0,
    maxSize = 2.8,
    minSpeedX = 0,
    maxSpeedX = 0,
    minSpeedY = 0.02,
    maxSpeedY = 0.05,
    minAlpha = 0.22,
    maxAlpha = 0.62,
    minLen = 0.03,
    maxLen = 0.07,
    yRange = [0, 1],
    bandCenter = 0.5,
    bandWidth = 0.1,
    swayAmp = 0.008,
    swayFreq = 0.9,
    twinkleFreq = 0,
    gravity = 0,
    drag = 0,
    spinRange = [-0.6, 0.6],
    minLife = 0.8,
    maxLife = 1.8,
    wrap = true,
    parallax = 0.015,
    defaults: customDefaults = {},
    schema: customSchema = null
  } = config;

  const baseDefaults = Object.assign({
    level: 1,
    count: 40,
    speed: 1,
    wind: 0,
    size: 1,
    opacity: 1,
    color: '',
    parallax
  }, customDefaults);

  const defaultSchema = customSchema || [
    { key: 'level', label: '强度', type: 'range', min: 0, max: 1.5, step: 0.05 },
    { key: 'count', label: '数量', type: 'range', min: 4, max: 160, step: 2 },
    { key: 'speed', label: '速度', type: 'range', min: 0.1, max: 2.5, step: 0.05 },
    { key: 'wind', label: '风偏', type: 'range', min: -1, max: 1, step: 0.05 },
    { key: 'size', label: '尺寸', type: 'range', min: 0.4, max: 2.5, step: 0.05 },
    { key: 'color', label: '色偏', type: 'color' }
  ];

  return {
    id,
    label,
    kind: 'particle',
    defaultLayer,
    oneShot,
    defaults: baseDefaults,
    schema: defaultSchema,

    create(initialParams = {}, ctx = {}) {
      let params = Object.assign({}, baseDefaults, initialParams);
      let phase = 0;
      let alive = true;
      const particles = [];

      const pickColor = () => {
        if (params.color) return hexToRgb(params.color);
        const raw = palette[Math.floor(Math.random() * palette.length)] || '#f0f5fc';
        return hexToRgb(raw);
      };

      const spawnOne = (initialFill = false) => {
        const z = rand(0.38, 1.0);
        let x = Math.random();
        let y = rand(yRange[0], yRange[1]);
        let vx = rand(minSpeedX, maxSpeedX);
        let vy = rand(minSpeedY, maxSpeedY);

        if (spawnMode === 'edge-top' && !initialFill) {
          y = -0.04;
          x = rand(-0.08, 1.08);
        } else if (spawnMode === 'edge-right' && !initialFill) {
          x = 1.08 + rand(0, 0.2);
          y = rand(yRange[0], yRange[1]);
        } else if (spawnMode === 'vertical-band') {
          x = bandCenter + rand(-bandWidth * 0.5, bandWidth * 0.5);
          if (!initialFill) y = vy < 0 ? 1.03 : -0.03;
        } else if (spawnMode === 'burst') {
          x = params.x != null ? Number(params.x) : 0.5;
          y = params.y != null ? Number(params.y) : 0.5;
          const a = rand(0, Math.PI * 2);
          const mag = rand(0.08, 0.42);
          vx = Math.cos(a) * mag;
          vy = Math.sin(a) * mag;
        }

        const life = rand(minLife, maxLife);
        return {
          x,
          y,
          vx,
          vy,
          z,
          r: rand(minSize, maxSize),
          len: rand(minLen, maxLen),
          a: rand(minAlpha, maxAlpha),
          sway: rand(0, Math.PI * 2),
          tw: rand(0, Math.PI * 2),
          angle: rand(0, Math.PI * 2),
          spin: rand(spinRange[0], spinRange[1]),
          rgb: pickColor(),
          age: 0,
          life
        };
      };

      const syncCount = (initialFill = false) => {
        const target = Math.max(0, Math.min(320, Math.round(Number(params.count) || 0)));
        if (oneShot && spawnMode === 'burst' && particles.length > 0 && !initialFill) return;
        while (particles.length < target) {
          particles.push(spawnOne(initialFill));
        }
        if (particles.length > target) {
          particles.length = target;
        }
      };

      syncCount(true);

      return {
        setParams(patch = {}, merged = null) {
          const prevColor = params.color;
          params = merged ? Object.assign({}, baseDefaults, merged) : Object.assign({}, params, patch);
          if (patch.color !== undefined && patch.color !== prevColor) {
            const override = params.color ? hexToRgb(params.color) : null;
            for (const p of particles) {
              p.rgb = override || hexToRgb(palette[Math.floor(Math.random() * palette.length)]);
            }
          }
          if (patch.count !== undefined) syncCount(true);
        },

        getParticleCount() {
          return particles.length;
        },

        isAlive() {
          return alive;
        },

        update(dt) {
          phase += dt;
          const speed = Math.max(0, Number(params.speed) || 1);
          const wind = (Number(params.wind) || 0) * 0.14;
          const hasLife = !wrap || oneShot;

          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.age += dt;
            if (drag > 0) {
              const damp = Math.max(0, 1 - drag * dt);
              p.vx *= damp;
              p.vy *= damp;
            }
            p.vy += gravity * dt;
            const sway = swayAmp > 0 ? Math.sin(phase * swayFreq + p.sway) * swayAmp : 0;
            p.x += (p.vx + wind + sway) * p.z * speed * dt;
            p.y += p.vy * p.z * speed * dt;
            p.angle += p.spin * dt;

            if (hasLife && p.age >= p.life) {
              if (oneShot) {
                particles.splice(i, 1);
              } else {
                particles[i] = spawnOne(false);
              }
              continue;
            }

            if (wrap && !oneShot) {
              if (spawnMode === 'edge-right') {
                if (p.x + p.len < -0.14) particles[i] = spawnOne(false);
              } else if (spawnMode === 'vertical-band') {
                if ((p.vy < 0 && p.y < -0.04) || (p.vy >= 0 && p.y > 1.04)) {
                  particles[i] = spawnOne(false);
                }
              } else {
                if (p.y > 1.06) {
                  p.y = -0.04;
                  p.x = rand(-0.04, 1.04);
                } else if (p.y < -0.06) {
                  p.y = 1.04;
                  p.x = rand(-0.04, 1.04);
                }
                if (p.x > 1.12) p.x = -0.08;
                else if (p.x < -0.12) p.x = 1.08;
              }
            }
          }

          if (oneShot && particles.length === 0) {
            alive = false;
          }
        },

        render(ctx2d, w, h, envAlpha = 1, runtimeCtx = {}) {
          const level = Math.max(0, Number(params.level) || 0);
          const opacity = Math.max(0, Number(params.opacity) || 1);
          const sizeMul = Math.max(0.2, Number(params.size) || 1);
          const master = envAlpha * level * opacity;
          if (master <= 0.002) return;

          const ptr = runtimeCtx.pointer || { x: 0, y: 0 };
          const pxAmt = (Number(params.parallax) || 0) * w;
          const pyAmt = (Number(params.parallax) || 0) * h * 0.6;

          ctx2d.save();
          if (blendMode && blendMode !== 'source-over') {
            ctx2d.globalCompositeOperation = blendMode;
          }

          for (const p of particles) {
            let lifeFade = 1;
            if (!wrap || oneShot) {
              const k = clamp(p.age / Math.max(0.001, p.life), 0, 1);
              lifeFade = k < 0.15 ? k / 0.15 : (1 - (k - 0.15) / 0.85);
            }
            const tw = twinkleFreq > 0
              ? (0.62 + 0.38 * Math.sin(phase * twinkleFreq + p.tw))
              : 1;
            const alpha = clamp(p.a * (0.55 + 0.45 * p.z) * tw * lifeFade * master, 0, 1);
            if (alpha <= 0.004) continue;

            const sx = (p.x * w) - ptr.x * pxAmt * p.z;
            const sy = (p.y * h) - ptr.y * pyAmt * p.z;
            const r = p.r * (0.65 + 0.5 * p.z) * sizeMul;

            if (shape === 'circle') {
              ctx2d.fillStyle = `rgba(${p.rgb},${alpha.toFixed(3)})`;
              ctx2d.beginPath();
              ctx2d.arc(sx, sy, r, 0, Math.PI * 2);
              ctx2d.fill();
            } else if (shape === 'soft-glow') {
              const gr = r * 2.8;
              const stamp = getGlowStamp(p.rgb);
              if (stamp) {
                const prevAlpha = ctx2d.globalAlpha;
                ctx2d.globalAlpha = prevAlpha * alpha;
                ctx2d.drawImage(stamp, sx - gr, sy - gr, gr * 2, gr * 2);
                ctx2d.globalAlpha = prevAlpha;
              } else {
                const grad = ctx2d.createRadialGradient(sx, sy, 0, sx, sy, gr);
                grad.addColorStop(0, `rgba(${p.rgb},${alpha.toFixed(3)})`);
                grad.addColorStop(0.42, `rgba(${p.rgb},${(alpha * 0.42).toFixed(3)})`);
                grad.addColorStop(1, `rgba(${p.rgb},0)`);
                ctx2d.fillStyle = grad;
                ctx2d.beginPath();
                ctx2d.arc(sx, sy, gr, 0, Math.PI * 2);
                ctx2d.fill();
              }
            } else if (shape === 'streak') {
              const len = p.len * w * (0.6 + 0.6 * p.z);
              const grad = ctx2d.createLinearGradient(sx, sy, sx + len, sy);
              grad.addColorStop(0, `rgba(${p.rgb},0)`);
              grad.addColorStop(0.5, `rgba(${p.rgb},${alpha.toFixed(3)})`);
              grad.addColorStop(1, `rgba(${p.rgb},0)`);
              ctx2d.strokeStyle = grad;
              ctx2d.lineWidth = r;
              ctx2d.lineCap = 'round';
              ctx2d.beginPath();
              ctx2d.moveTo(sx, sy);
              ctx2d.lineTo(sx + len, sy);
              ctx2d.stroke();
            } else if (shape === 'line') {
              const dx = (p.vx + (Number(params.wind) || 0) * 0.14) * p.len * h * 1.4;
              const dy = p.vy * p.len * h * 1.1;
              ctx2d.strokeStyle = `rgba(${p.rgb},${alpha.toFixed(3)})`;
              ctx2d.lineWidth = Math.max(0.75, r * 0.65);
              ctx2d.beginPath();
              ctx2d.moveTo(sx, sy);
              ctx2d.lineTo(sx - dx, sy - dy);
              ctx2d.stroke();
            } else if (shape === 'petal') {
              ctx2d.save();
              ctx2d.translate(sx, sy);
              ctx2d.rotate(p.angle);
              ctx2d.fillStyle = `rgba(${p.rgb},${alpha.toFixed(3)})`;
              ctx2d.beginPath();
              ctx2d.ellipse(0, 0, r * 1.8, r * 0.85, 0, 0, Math.PI * 2);
              ctx2d.fill();
              ctx2d.restore();
            } else if (shape === 'diamond') {
              ctx2d.save();
              ctx2d.translate(sx, sy);
              ctx2d.rotate(p.angle);
              ctx2d.fillStyle = `rgba(${p.rgb},${alpha.toFixed(3)})`;
              ctx2d.beginPath();
              ctx2d.moveTo(0, -r * 1.3);
              ctx2d.lineTo(r * 0.9, 0);
              ctx2d.lineTo(0, r * 1.3);
              ctx2d.lineTo(-r * 0.9, 0);
              ctx2d.closePath();
              ctx2d.fill();
              ctx2d.restore();
            } else if (shape === 'ring') {
              ctx2d.strokeStyle = `rgba(${p.rgb},${alpha.toFixed(3)})`;
              ctx2d.lineWidth = Math.max(1, r * 0.35);
              ctx2d.beginPath();
              ctx2d.arc(sx, sy, r * 2.2, 0, Math.PI * 2);
              ctx2d.stroke();
            }
          }

          ctx2d.restore();
        },

        destroy() {
          particles.length = 0;
        }
      };
    }
  };
}
