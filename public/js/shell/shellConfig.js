/* shellConfig.js — Shell 层配置与克制梦核晴空 / 水波纹绘制原语 */

export const SHELL_CONFIG = {
  version: 'ver 1.20a',
  fanWork: 'Touhou Project Fan Work',
  original: '原作：上海爱丽丝幻乐团',

  intro: {
    title: '秘封俱乐部：〇',
    fanWork: 'Touhou Project Fan Work',
    original: '原作：上海爱丽丝幻乐团',
    prayerMain: '少女祈祷中',
    minDurationMs: 2000
  },

  defaultTitleChars: [
    { src: 'img/vn/chars/renko_a/idle_neutral.png', alt: '宇佐见莲子', cls: 'is-renko' },
    { src: 'img/vn/chars/maribel_a/idle_soft.png', alt: '玛艾露贝莉·赫恩', cls: 'is-maribel' }
  ],

  navItems: [
    { id: 'chapters', label: '选择章节' },
    { id: 'load',     label: '读取存档' },
    { id: 'desktop',  label: '进入电脑桌面' }
  ],

  toolItems: [
    { id: 'music',    label: '音乐鉴赏' },
    { id: 'settings', label: '游戏设置' },
    { id: 'manual',   label: '操作说明' }
  ],

  BGM_CATALOG: [
    { id: 'gymnopedie1',  num: '01', title: 'Gymnopedie No.1',                 zh: '标题与夜行列车',       mood: '沉静' },
    { id: 'gymnopedie2',  num: '02', title: 'Gymnopedie No.2',                 zh: '午夜切换与过场',       mood: '克制' },
    { id: 'dreamer',      num: '03', title: 'Dreamer',                         zh: '平行边界与残像',       mood: '飘忽' },
    { id: 'heartbreaking',num: '04', title: 'Heartbreaking',                   zh: '消失与空白之页',       mood: '低回' },
    { id: 'desolation',   num: '05', title: 'Peaceful Desolation',             zh: '石室深处与破晓',       mood: '空旷' },
    { id: 'hifuu_finale', num: '06', title: '少女秘封倶楽部 ~ Finale Arrange', zh: '新秘封俱乐部与片尾',   mood: '明澄' }
  ],

  MANUAL_SECTIONS: [
    {
      title: '主页面操作',
      items: [
        { keys: ['↑', '↓'],     desc: '上下切换菜单按钮' },
        { keys: ['Z', 'Enter'], desc: '确认执行当前选中操作' },
        { keys: ['X', 'Esc'],   desc: '关闭当前弹窗面板' },
        { keys: ['点击背景'],   desc: '在水面上激起涟漪' }
      ]
    },
    {
      title: '剧情舞台',
      items: [
        { keys: ['左键'],   desc: '显示完整台词或进入下一句' },
        { keys: ['右键'],   desc: '隐藏或恢复界面' },
        { keys: ['滚轮上'], desc: '打开对话记录' },
        { keys: ['滚轮下'], desc: '推进至下一句' }
      ]
    },
    {
      title: '电脑桌面（USAMI-PC）',
      items: [
        { keys: ['顶部清单'],   desc: '查看当前日期线索，并随时回到剧情' },
        { keys: ['Esc'],        desc: '关闭最上层对话框或右键菜单' },
        { keys: ['左下快捷栏'], desc: '快速打开邮件、通信、网页、日志与命令行' }
      ]
    }
  ]
};

/**
 * 绘制克制静谧的 Frutiger Aero × 梦核晴空背景
 * 去除刺眼斜光束与过量高饱和渐变，保留微冷天青、远山淡雾与极轻水面透视线
 */
export function drawDreamcoreSky(ctx, w, h, elapsedSec, { reducedMotion = false, mode = 'title' } = {}) {
  const drift = reducedMotion ? 0 : Math.sin(elapsedSec * 0.18) * 18;
  const horizonY = h * 0.71;

  // 清澈而微褪色的千禧年晴空（梦核记忆胶片感）
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (mode === 'intro') {
    sky.addColorStop(0.00, '#72c2ea');
    sky.addColorStop(0.42, '#bae6f7');
    sky.addColorStop(0.70, '#e8f6f7');
    sky.addColorStop(0.84, '#c7e9df');
    sky.addColorStop(1.00, '#9ac9c6');
  } else {
    sky.addColorStop(0.00, '#4d9fd4');
    sky.addColorStop(0.36, '#9cd4ee');
    sky.addColorStop(0.68, '#dceef5');
    sky.addColorStop(0.76, '#cbe6df');
    sky.addColorStop(1.00, '#7fb4bd');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 两团极柔和的远处水雾光晕（避免多色“极光 Blob”）
  const glowA = ctx.createRadialGradient(w * 0.24 + drift * 0.5, h * 0.16, 0, w * 0.24 + drift * 0.5, h * 0.16, w * 0.42);
  glowA.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
  glowA.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, w, h * 0.75);

  const glowB = ctx.createRadialGradient(w * 0.70 - drift * 0.4, h * 0.62, 0, w * 0.70 - drift * 0.4, h * 0.62, w * 0.36);
  glowB.addColorStop(0, 'rgba(240, 253, 250, 0.42)');
  glowB.addColorStop(1, 'rgba(240, 253, 250, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, h * 0.2, w, h * 0.8);

  // 平缓远景坡线与薄水倒影
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 8);
  ctx.bezierCurveTo(w * 0.24, horizonY - 26, w * 0.50, horizonY + 20, w * 0.78, horizonY - 14);
  ctx.bezierCurveTo(w * 0.90, horizonY - 24, w * 0.96, horizonY - 4, w, horizonY - 2);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const hill = ctx.createLinearGradient(0, horizonY - 20, 0, h);
  hill.addColorStop(0, 'rgba(232, 248, 244, 0.66)');
  hill.addColorStop(0.28, 'rgba(156, 214, 198, 0.52)');
  hill.addColorStop(1, 'rgba(84, 152, 168, 0.38)');
  ctx.fillStyle = hill;
  ctx.fill();

  // 地平线细白高光带
  const band = ctx.createLinearGradient(0, horizonY - 2, 0, horizonY + 22);
  band.addColorStop(0, 'rgba(255, 255, 255, 0)');
  band.addColorStop(0.35, 'rgba(255, 255, 255, 0.32)');
  band.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, horizonY - 2, w, 24);
  ctx.restore();

  // 地平线以下极克制的水面透视网格（微淡）
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  const vanishX = w * 0.42;
  for (let i = -7; i <= 7; i++) {
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 32, horizonY);
    ctx.lineTo(vanishX + i * w * 0.18, h);
    ctx.stroke();
  }
  const scroll = reducedMotion ? 0 : (elapsedSec * 0.12) % 1;
  for (let k = 0; k < 6; k++) {
    const t = Math.pow((k + scroll) / 6, 1.9);
    const y = horizonY + t * (h - horizonY);
    ctx.globalAlpha = 0.05 + t * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 绘制一颗克制通透的玻璃气泡（无廉价彩边）
 */
export function drawAeroBubble(ctx, x, y, r, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  body.addColorStop(0.00, 'rgba(255, 255, 255, 0.56)');
  body.addColorStop(0.38, 'rgba(235, 249, 255, 0.14)');
  body.addColorStop(0.84, 'rgba(186, 232, 248, 0.12)');
  body.addColorStop(1.00, 'rgba(255, 255, 255, 0.54)');

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = Math.max(0.7, r * 0.028);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.32, r * 0.26, r * 0.14, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();

  ctx.restore();
}

/**
 * 挂载轻量交互式水波纹层（复用 @frutiger.js/core .fj-water-ripple 类名）
 */
export function createWaterRippleController(hostEl, { reducedMotion = false } = {}) {
  if (!hostEl) return { spawn() {}, resize() {}, destroy() {} };
  const wrap = document.createElement('div');
  wrap.className = 'fj-water-ripple fj-water-ripple--relative';
  wrap.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'fj-water-ripple__canvas';
  wrap.appendChild(canvas);
  hostEl.appendChild(wrap);

  const ctx = canvas.getContext('2d');
  const ripples = [];
  let raf = null;
  let width = 1280;
  let height = 720;
  let dpr = 1;

  const resize = () => {
    const rect = hostEl.getBoundingClientRect();
    width = Math.max(320, Math.round(rect.width || window.innerWidth));
    height = Math.max(240, Math.round(rect.height || window.innerHeight));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const tick = () => {
    raf = null;
    ctx.clearRect(0, 0, width, height);
    const now = performance.now();
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      const p = (now - rp.start) / rp.dur;
      if (p >= 1) {
        ripples.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - p, 3);
      const r = 10 + ease * rp.maxR;
      const a = (1 - p) * 0.48;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, 2.0 * (1 - p));
      ctx.stroke();

      if (p > 0.16) {
        const r2 = Math.max(4, r - 18);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, r2, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(220, 246, 255, ${(a * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    if (ripples.length) {
      raf = requestAnimationFrame(tick);
    }
  };

  const spawn = (clientX, clientY) => {
    if (reducedMotion) return;
    const rect = hostEl.getBoundingClientRect();
    ripples.push({
      x: clientX - rect.left,
      y: clientY - rect.top,
      start: performance.now(),
      dur: 980,
      maxR: 110 + Math.random() * 44
    });
    if (ripples.length > 6) ripples.shift();
    if (!raf) raf = requestAnimationFrame(tick);
  };

  resize();
  return {
    spawn,
    resize,
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      wrap.remove();
    }
  };
}
