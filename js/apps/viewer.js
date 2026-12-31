/* 图片和传真查看器（v1.3 重构：塑料比例尺、主刻痕区分、大握柄卡尺、实时周期换算、迷你收敛图、批量校准） */
import { store } from '../core/store.js';
import { dirname, children, escapeHtml } from '../core/vfs.js';
import { audio } from '../ui/audio.js';
import { overlays } from '../ui/overlays.js';
import { wm } from '../ui/wm.js';

const rng = seed => { let s = seed | 0 || 1; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };

function photo(inner, seed, opts = {}) {
  return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="g${seed}" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" seed="${seed}" result="n"/>
        <feColorMatrix in="n" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="${opts.grain || 0.22}"/></feComponentTransfer>
      </filter>
      <radialGradient id="v${seed}" cx=".5" cy=".42" r=".78">
        <stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/>
      </radialGradient>
    </defs>
    ${inner}
    <rect width="800" height="600" filter="url(#g${seed})" opacity=".72"/>
    <rect width="800" height="600" fill="url(#v${seed})"/>
  </svg>`;
}

function plasticRulerSvg() {
  let ticks = '';
  for (let mm = 0; mm <= 100; mm++) {
    const x = mm * 8;
    const isMajor = mm % 10 === 0;
    const isMid = mm % 5 === 0;
    const h = isMajor ? 22 : (isMid ? 14 : 8);
    ticks += `<line x1="${x}" y1="538" x2="${x}" y2="${538 + h}" stroke="rgba(22,26,30,.72)" stroke-width="${isMajor ? 1.4 : 0.9}"/>`;
    if (isMajor && mm > 0 && mm < 100) {
      ticks += `<text x="${x}" y="574" font-size="11" text-anchor="middle" fill="rgba(25,30,36,.75)" font-family="Courier New, monospace">${mm}</text>`;
    }
  }
  return `<g class="vw-ruler-art" pointer-events="none">
    <rect x="0" y="538" width="800" height="44" fill="rgba(232,240,246,.34)" stroke="rgba(255,255,255,.32)" stroke-width="1"/>
    <rect x="0" y="538" width="800" height="6" fill="rgba(255,255,255,.18)"/>
    ${ticks}
    <text x="12" y="574" font-size="10" fill="rgba(25,30,36,.7)" font-family="Courier New, monospace">0 mm</text>
    <text x="788" y="574" font-size="10" text-anchor="end" fill="rgba(25,30,36,.7)" font-family="Courier New, monospace">100 mm</text>
  </g>`;
}

function notchArt(c, seed) {
  const r = rng(seed);
  let mottle = '';
  for (let i = 0; i < 28; i++) {
    const cx = r() * 800, cy = r() * 600;
    mottle += `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${(30 + r() * 145).toFixed(0)}" ry="${(20 + r() * 85).toFixed(0)}" fill="${r() > 0.5 ? '#5d5343' : '#0d0b08'}" opacity="${(0.05 + r() * 0.08).toFixed(2)}"/>`;
  }
  let seams = '';
  for (let i = 0; i < 4; i++) {
    const y = 60 + i * 130 + r() * 24;
    seams += `<path d="M0 ${y.toFixed(0)} q 200 ${(-7 + r() * 14).toFixed(0)} 430 ${(2 + r() * 6).toFixed(0)} t 370 ${(-5 + r() * 10).toFixed(0)}" stroke="#0a0906" stroke-width="${(1.0 + r() * 1.1).toFixed(1)}" opacity=".22" fill="none"/>`;
  }
  // 淡化背景岩纹，避免与两条主刻痕混淆
  let marks = '';
  for (let i = 0; i < 10; i++) {
    const x = 30 + r() * 740;
    if (Math.abs(x / 800 - c.notchA) < 0.08 || Math.abs(x / 800 - c.notchB) < 0.08) continue;
    const h = 65 + r() * 220, y = 80 + r() * 220;
    marks += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${((r() - 0.5) * 6).toFixed(1)} ${h.toFixed(0)}" stroke="#100d09" stroke-width="${(0.8 + r() * 1.2).toFixed(1)}" opacity="${(0.08 + r() * 0.08).toFixed(2)}" stroke-linecap="round"/>`;
  }
  const groove = (frac, label) => {
    const x = frac * 800;
    return `<g>
      <path d="M${x.toFixed(1)} 44 l0 486" stroke="#060503" stroke-width="11" opacity=".88" stroke-linecap="round"/>
      <path d="M${(x + 4.8).toFixed(1)} 46 l0 482" stroke="#d9c698" stroke-width="2.2" opacity=".78" stroke-linecap="round"/>
      <path d="M${(x - 5.2).toFixed(1)} 46 l0 482" stroke="#f0dfaf" stroke-width="1.4" opacity=".48" stroke-linecap="round"/>
      <line x1="${(x - 10).toFixed(1)}" y1="42" x2="${(x + 10).toFixed(1)}" y2="42" stroke="rgba(245,238,215,.55)" stroke-width="2.2" stroke-dasharray="4 3"/>
      <text x="${x.toFixed(1)}" y="34" font-size="11" text-anchor="middle" fill="rgba(242,232,200,.72)" font-family="Courier New, monospace">${label}</text>
    </g>`;
  };
  const cx = (c.notchA + c.notchB) / 2 * 800;
  return photo(`
    <defs>
      <linearGradient id="w${seed}" x1="0" y1="0" x2=".8" y2="1">
        <stop offset="0" stop-color="#4e4536"/><stop offset=".5" stop-color="#2e281f"/><stop offset="1" stop-color="#171410"/>
      </linearGradient>
      <radialGradient id="f${seed}" cx="${(cx / 800).toFixed(3)}" cy=".42" r=".56">
        <stop offset="0" stop-color="#e8d6a8" stop-opacity=".40"/><stop offset=".55" stop-color="#ccb68a" stop-opacity=".14"/><stop offset="1" stop-color="#c9b48a" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="600" fill="url(#w${seed})"/>
    ${mottle}
    <rect width="800" height="600" fill="url(#f${seed})"/>
    ${seams}
    ${marks}
    ${groove(c.notchA, '│')}
    ${groove(c.notchB, '│')}
    <path d="M0 582 h800 v18 H0z" fill="#0c0a07" opacity=".82"/>
    ${plasticRulerSvg()}
  `, seed, { grain: 0.24 });
}

function roomArt(c, seed) {
  return photo(`<rect width="800" height="600" fill="#8b7f6c"/>`, seed, { grain: 0.2 });
}

function sketchArt(c, seed) {
  return `<img class="vw-photo" src="img/gen/sketch.jpg" alt="">`;
}

function objectArt(c, seed) {
  if (c.object === 'avatar') {
    return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="600" fill="#f2efe6"/>
      <rect x="250" y="100" width="300" height="300" fill="#dcd7c8" stroke="#b8b2a0"/>
      <circle cx="400" cy="210" r="62" fill="#b3ada0"/>
      <path d="M300 380 q 100 -120 200 0" fill="#b3ada0"/>
      <text x="400" y="460" font-size="16" text-anchor="middle" fill="#8c8574" font-family="serif">头像</text>
      <text x="400" y="500" font-size="13" text-anchor="middle" fill="#a09a88" font-family="serif">（文件损坏，无法还原）</text>
    </svg>`;
  }
  return `<svg viewBox="0 0 800 600"><rect width="800" height="600" fill="#54504a"/>
    <text x="400" y="300" font-size="20" fill="#cfc8b4" text-anchor="middle" font-family="serif">无预览</text></svg>`;
}

function pdfArt(c) {
  const pages = (c.pages || []).map(p => {
    const pencil = p.pencil;
    return `<div class="pdf-page">
      <div class="pdf-head">燕石博物志　${escapeHtml(p.title || '')}</div>
      <div class="pdf-body ${pencil ? 'pencil' : ''}">${escapeHtml(p.body || '').replace(/\n/g, '<br>')}</div>
      <div class="pdf-foot">— ${escapeHtml(p.title || '')} —</div>
    </div>`;
  }).join('');
  const blank = c.blank ? `<div class="pdf-blank">（其余 ${300 + ((c.pages || []).length)} 页在常态光下为空白，可点上方「紫外灯」显影）</div>` : '';
  return `<div class="pdf-wrap">${pages}${blank}</div>`;
}

function miniCurveSvg() {
  const measured = (store.state && store.state.measured) || {};
  const w = 186, h = 54, pad = 6;
  const max = 13, min = 3;
  const x = i => pad + i * (w - pad * 2) / 12;
  const y = v => pad + (max - v) / (max - min) * (h - pad * 2);

  const pts = [];
  let dots = '';
  for (let i = 1; i <= 13; i++) {
    const k = 'p' + String(i).padStart(2, '0');
    if (measured[k] != null) {
      const px = x(i - 1), py = y(measured[k]);
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      dots += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6" fill="#2f8a36"/>`;
    } else {
      dots += `<circle cx="${x(i - 1).toFixed(1)}" cy="${(h - pad - 2).toFixed(1)}" r="1.6" fill="#c4bfb0"/>`;
    }
  }
  const line = pts.length > 1
    ? `<polyline points="${pts.join(' ')}" fill="none" stroke="#2f8a36" stroke-width="1.6"/>`
    : '';
  return `<svg viewBox="0 0 ${w} ${h}" class="vw-mini-svg">
    <rect width="${w}" height="${h}" fill="#fbf8ef" stroke="#d5cfc0"/>
    <line x1="${pad}" y1="${y(3.17).toFixed(1)}" x2="${w - pad}" y2="${y(3.17).toFixed(1)}" stroke="#b86b5e" stroke-dasharray="3 3" stroke-width="1"/>
    ${line}${dots}
    <text x="${w - 4}" y="${h - 4}" font-size="8" text-anchor="end" fill="#9a5649">3.17s</text>
  </svg>`;
}

const ART = { notch: notchArt, room: roomArt, sketch: sketchArt, object: objectArt };

export const viewerApp = {
  id: 'viewer',
  title: '图片和传真查看器',
  icon: 'photo',
  w: 820,
  h: 600,

  mount(body, arg, win) {
    const file = arg.file;
    const isPdf = file.kind === 'pdf';
    const dir = dirname(file.path);
    const siblings = isPdf ? [file] : (children(store.world, dir).files.filter(f => f.kind === 'image'));
    let idx = Math.max(0, siblings.findIndex(f => f.id === file.id));
    let measuring = false;
    let ghost = false;
    let uvOn = false;
    let batching = false;
    let flashTimer = null;
    let measureCleanup = null;

    body.innerHTML = `
      <div class="toolbar">
        <button class="tbtn2" data-a="prev">◀ 上一张</button>
        <button class="tbtn2" data-a="next">下一张 ▶</button>
        <div class="tsep"></div>
        ${isPdf ? '' : '<button class="tbtn2" data-a="measure">打开刻痕卡尺</button>'}
        <button class="tbtn2" data-a="uv">${isPdf ? '切换紫外光' : '切换高对比'}</button>
        <button class="tbtn2" data-a="shot">保存异常残影</button>
        <div class="tsep"></div>
        <span class="small" style="margin-left:6px" data-a="fname">${escapeHtml(file.name)}</span>
      </div>
      <div class="vw-body">
        <div class="vw-canvas"><div class="vw-stage"></div></div>
        <aside class="vw-measure-dock hidden" aria-label="刻痕测量面板"></aside>
      </div>
      <div class="statusbar"><div class="st">就绪</div><div style="margin-left:auto">${file.size ? Math.round(file.size / 1024) + ' KB' : ''}</div></div>`;

    const stage = body.querySelector('.vw-stage');
    const canvas = body.querySelector('.vw-canvas');
    const dockEl = body.querySelector('.vw-measure-dock');
    const st = body.querySelector('.st');
    const fnameEl = body.querySelector('[data-a="fname"]');
    const measureBtn = body.querySelector('[data-a="measure"]');

    function measuredCount() {
      return Object.keys((store.state && store.state.measured) || {}).filter(k => /^p\d\d$/.test(k)).length;
    }

    function fit() {
      if (isPdf) return;
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const s = Math.min(r.width / 800, r.height / 600);
      stage.style.width = 800 * s + 'px';
      stage.style.height = 600 * s + 'px';
      stage.style.position = 'absolute';
      stage.style.left = (r.width - 800 * s) / 2 + 'px';
      stage.style.top = (r.height - 600 * s) / 2 + 'px';
    }

    function render(autoOpenMeasure = true) {
      const f = siblings[idx];
      if (!f) return;
      if (measureCleanup) measureCleanup();
      win.title.textContent = f.name + ' - 图片和传真查看器';
      fnameEl.textContent = f.name;
      clearTimeout(flashTimer);
      measuring = false;
      ghost = false;
      uvOn = false;
      stage.classList.remove('uv-mode');

      const c = f.content || {};
      const isNotch = !isPdf && c.kind === 'notch';
      const isAlreadyMeasured = !!(store.state.measured && store.state.measured[f.id] != null);

      if (f.kind === 'pdf') {
        stage.style.position = 'relative';
        stage.style.left = '0';
        stage.style.top = '0';
        stage.style.width = '100%';
        stage.style.height = '100%';
        stage.innerHTML = pdfArt(c);
        stage.classList.add('pdf-mode');
      } else {
        stage.classList.remove('pdf-mode');
        if (c.photo) {
          stage.innerHTML = `
            <div class="vw-img-skel" aria-hidden="true">
              <div class="app-skeleton app-skeleton--xp app-skel-art"></div>
              <div class="app-skeleton app-skeleton--xp app-skel-cap"></div>
            </div>
            <img class="vw-photo is-loading" src="img/${escapeHtml(c.photo)}" alt="">`;
          const pImg = stage.querySelector('.vw-photo');
          const pSkel = stage.querySelector('.vw-img-skel');
          if (pImg) {
            const done = () => {
              pImg.classList.remove('is-loading');
              pSkel?.classList.add('is-hidden');
            };
            if (pImg.complete && pImg.naturalWidth > 0) done();
            else pImg.addEventListener('load', done, { once: true });
          }
        } else {
          stage.innerHTML = (ART[c.kind] || objectArt)(c, c.seed || 1);
        }
        stage.style.position = 'relative';
        fit();
        const cap = document.createElement('div');
        cap.className = 'vw-caption';
        cap.textContent = [c.caption, c.note].filter(Boolean).join('　　');
        stage.appendChild(cap);
      }

      store.act('read', { id: f.id });
      const val = store.state.measured && store.state.measured[f.id];
      st.textContent = `${idx + 1} / ${siblings.length}` + (val != null ? `（已测：${Number(val).toFixed(2)} 秒）` : '');

      if (measureBtn) {
        measureBtn.classList.toggle('vw-pulse-btn', isNotch && !isAlreadyMeasured);
      }

      const canFlash = !isPdf && store.day() >= 6 && !store.flags().ev_sketch &&
        (c.kind === 'notch' || c.kind === 'room' || f.id === 'd06_poster' || f.id === 'd04_drawer');
      if (canFlash) {
        flashTimer = setTimeout(() => showFlash(), 1200);
      }

      // 首次打开未测量的刻痕照时自动展开游标卡尺，降低学习门槛
      if (autoOpenMeasure && isNotch && !isAlreadyMeasured && !batching) {
        setTimeout(() => {
          if (!win.closed && siblings[idx]?.id === f.id && !measuring) {
            startMeasure();
          }
        }, 60);
      }
    }

    function showFlash() {
      if (ghost || win.closed || batching) return;
      ghost = true;
      const el = document.createElement('div');
      el.className = 'vw-flash';
      el.innerHTML = '<img class="vw-photo" src="img/gen/sketch.jpg" alt="">';
      stage.appendChild(el);
      audio.glitch();
      setTimeout(() => {
        el.style.transition = 'opacity 1.3s';
        el.style.opacity = '0.16';
        el.style.pointerEvents = 'none';
      }, 950);
      st.textContent = '画面异常（可按「截图」留存）';
    }

    function toggleUv() {
      uvOn = !uvOn;
      stage.classList.toggle('uv-mode', uvOn);
      const pdfWrap = stage.querySelector('.pdf-wrap');
      if (pdfWrap) pdfWrap.classList.toggle('uv-mode', uvOn);
      const f = siblings[idx];
      if (uvOn && f && f.id === 'book4' && f.kind === 'pdf' && f.content?.blank) {
        store.act('flag', { key: 'read_blank' });
        st.textContent = '紫外光下：空白页浮现了极淡的铅笔笔迹。';
      } else {
        st.textContent = uvOn ? '紫外／增强模式已开启' : '就绪';
      }
    }

    function startMeasure() {
      if (isPdf) { overlays.toast('查看器', '该文件没有可测量的内容。'); return; }
      const f = siblings[idx];
      const c = f.content || {};
      if (c.kind !== 'notch') { overlays.toast('查看器', '这张照片里没有可测量的刻痕。'); return; }
      if (measuring) { measureCleanup && measureCleanup(); return; }
      measuring = true;

      const g1 = document.createElement('div');
      const g2 = document.createElement('div');
      g1.className = 'vw-guide focused';
      g2.className = 'vw-guide';
      g1.innerHTML = '<div class="hdl"></div><div class="vw-grip">◀ A ▶</div>';
      g2.innerHTML = '<div class="hdl"></div><div class="vw-grip">◀ B ▶</div>';

      const spanEl = document.createElement('div');
      spanEl.className = 'vw-span';
      spanEl.innerHTML = '<span class="vw-span-lb"></span>';
      stage.appendChild(spanEl);

      g1.dataset.frac = '0.32';
      g2.dataset.frac = '0.68';
      g1.style.left = '32%';
      g2.style.left = '68%';
      stage.appendChild(g1);
      stage.appendChild(g2);

      let dragging = null;
      let focusedGuide = g1;
      const snapState = new WeakMap();
      snapState.set(g1, null);
      snapState.set(g2, null);

      const getFrac = el => parseFloat(el.dataset.frac || '0.5');
      const setFocused = g => {
        focusedGuide = g;
        g1.classList.toggle('focused', g === g1);
        g2.classList.toggle('focused', g === g2);
      };

      const applyGuideFrac = (el, rawFrac) => {
        let frac = Math.max(0.01, Math.min(0.99, rawFrac));
        let snappedTo = null;
        if (Math.abs(frac - c.notchA) <= 0.022) {
          frac = c.notchA;
          snappedTo = 'A';
        } else if (Math.abs(frac - c.notchB) <= 0.022) {
          frac = c.notchB;
          snappedTo = 'B';
        }
        el.dataset.frac = String(frac);
        el.style.left = (frac * 100) + '%';
        const isSnapped = snappedTo !== null;
        el.classList.toggle('snapped', isSnapped);
        const prev = snapState.get(el);
        if (snappedTo && prev !== snappedTo) audio.play('tick');
        snapState.set(el, snappedTo);
      };

      [g1, g2].forEach(g => {
        g.addEventListener('pointerdown', e => {
          e.stopPropagation();
          e.preventDefault();
          dragging = g;
          setFocused(g);
          try { g.setPointerCapture(e.pointerId); } catch (err) {}
        });
      });

      // 点击照片任意位置，自动将较近的那条标尺移过去并吸附
      const onStageClick = e => {
        if (e.target.closest('.vw-measure') || e.target.closest('.vw-guide')) return;
        const r = stage.getBoundingClientRect();
        if (!r.width) return;
        const frac = (e.clientX - r.left) / r.width;
        const target = Math.abs(frac - getFrac(g1)) <= Math.abs(frac - getFrac(g2)) ? g1 : g2;
        setFocused(target);
        applyGuideFrac(target, frac);
        readout();
      };
      stage.addEventListener('pointerdown', onStageClick);

      const move = e => {
        if (!dragging) return;
        const r = stage.getBoundingClientRect();
        if (!r.width) return;
        applyGuideFrac(dragging, (e.clientX - r.left) / r.width);
        readout();
      };
      const up = e => {
        if (dragging) {
          try { dragging.releasePointerCapture(e.pointerId); } catch (err) {}
          dragging = null;
        }
      };

      const panel = dockEl;
      panel.innerHTML = `
        <div class="small">点击或拖动 A / B 标尺对准两道刻痕，按 Enter 保存。</div>
        <div class="read">—</div>
        <div class="vw-mini-wrap">${miniCurveSvg()}</div>
        <div style="display:flex;gap:6px">
          <button class="xpbtn" data-m="rec" style="flex:1">保存测量</button>
          <button class="xpbtn" data-m="cancel">关闭卡尺</button>
        </div>
        <div class="small" data-m="hint"></div>
        <div data-m="nextwrap"></div>`;
      panel.classList.remove('hidden');
      if (measureBtn) measureBtn.textContent = '关闭卡尺';
      setTimeout(fit, 0);

      const readEl = panel.querySelector('.read');
      const recBtn = panel.querySelector('[data-m="rec"]');
      const hint = panel.querySelector('[data-m="hint"]');
      const nextWrap = panel.querySelector('[data-m="nextwrap"]');
      const miniWrap = panel.querySelector('.vw-mini-wrap');
      const spanLb = spanEl.querySelector('.vw-span-lb');

      function remainingUnmeasured() {
        return siblings.filter(s => s.content && s.content.kind === 'notch' && !(store.state.measured && store.state.measured[s.id] != null));
      }

      function renderNextButtons(cnt) {
        if (cnt >= 13) {
          nextWrap.innerHTML = `<button class="xpbtn ready" data-m="openlog" style="width:100%">13 / 13 完成 → 打开观测日志外推</button>`;
          nextWrap.querySelector('[data-m="openlog"]').addEventListener('click', () => wm.open('log', {}));
          return;
        }
        const rem = remainingUnmeasured();
        const nextUnmIdx = siblings.findIndex((s, i) =>
          i !== idx && s.content && s.content.kind === 'notch' && !(store.state.measured && store.state.measured[s.id] != null)
        );
        let html = '';
        if (nextUnmIdx >= 0) {
          html += `<button class="xpbtn ready" data-m="jump" style="width:100%">量下一张 ▶</button>`;
        }
        if (cnt >= 2 && rem.length > 0) {
          html += `<button class="xpbtn" data-m="batch" style="width:100%;margin-top:5px">📐 按已校准比例批处理剩余（${rem.length} 张）</button>`;
        }
        nextWrap.innerHTML = html;
        nextWrap.querySelector('[data-m="jump"]')?.addEventListener('click', () => {
          idx = nextUnmIdx;
          render(true);
        });
        nextWrap.querySelector('[data-m="batch"]')?.addEventListener('click', runBatchMeasure);
      }

      function readout() {
        const f1 = getFrac(g1), f2 = getFrac(g2);
        const lo = Math.min(f1, f2), hi = Math.max(f1, f2);
        const d = hi - lo;
        const mm = (d * 100).toFixed(1);
        const target = c.notchB - c.notchA;
        const locked = snapState.get(g1) && snapState.get(g2) && snapState.get(g1) !== snapState.get(g2);
        const near = Math.abs(d - target) <= 0.025;

        spanEl.style.left = (lo * 100) + '%';
        spanEl.style.width = Math.max(0.5, d * 100) + '%';
        spanEl.classList.toggle('locked', locked || near);

        if (locked || near) {
          const est = c.answer.toFixed(2);
          spanLb.textContent = `${mm} mm ≈ ${est} 秒`;
          readEl.innerHTML = `间距 <b>${mm} mm</b><br><span class="vw-est">✓ 周期 ≈ ${est} 秒</span>`;
          readEl.style.color = '#1f7a1f';
        } else {
          spanLb.textContent = `${mm} mm`;
          readEl.innerHTML = `间距 ${mm} mm<br><span class="small">（未对准两道主刻痕）</span>`;
          readEl.style.color = '#1a1a1a';
        }
        recBtn.classList.toggle('ready', locked || near);
        return d;
      }

      async function commitMeasure() {
        if (batching) return;
        const d = readout();
        const j = await store.act('measure', { id: f.id, d });
        if (j.ok && j.result) {
          const cnt = j.result.count;
          const val = j.result.value.toFixed(2);
          hint.innerHTML = `<span style="color:#1f7a1f">已记录：${val} 秒（${cnt} / 13）</span>`;
          st.textContent = `${val} 秒（${cnt} / 13）`;
          miniWrap.innerHTML = miniCurveSvg();
          audio.play('notify');
          renderNextButtons(cnt);
        } else {
          hint.innerHTML = `<span style="color:#8b1a1a">${escapeHtml(j.msg || '未对准')}</span>`;
        }
      }

      async function runBatchMeasure() {
        if (batching) return;
        const rem = remainingUnmeasured();
        if (!rem.length) return;
        batching = true;
        try {
          for (const targetFile of rem) {
            if (win.closed) break;
            idx = siblings.findIndex(x => x.id === targetFile.id);
            render(false);
            const tc = targetFile.content;
            // 动画展示双标尺自动吸附到刻痕
            const ag1 = document.createElement('div');
            const ag2 = document.createElement('div');
            ag1.className = 'vw-guide snapped';
            ag2.className = 'vw-guide snapped';
            ag1.style.left = (tc.notchA * 100) + '%';
            ag2.style.left = (tc.notchB * 100) + '%';
            stage.appendChild(ag1);
            stage.appendChild(ag2);
            audio.play('tick');
            const res = await store.act('measure', { id: targetFile.id, d: tc.notchB - tc.notchA });
            if (res.ok && res.result) {
              st.textContent = `批处理校准：${res.result.value.toFixed(2)} 秒（${res.result.count} / 13）`;
            }
            await new Promise(r => setTimeout(r, 360));
          }
        } finally {
          batching = false;
        }
        if (!win.closed) {
          render(false);
          startMeasure();
          const cnt = measuredCount();
          if (cnt >= 13) {
            overlays.notify('查看器', '13 / 13 组刻痕已全部校准完成，可前往观测日志外推。', 'notify', { open: 'log' });
          }
        }
      }

      const key = e => {
        if (!measuring || !focusedGuide || batching) return;
        if (win.el.classList.contains('inactive') || win.closed) return;
        if (e.key === 'Tab') {
          e.preventDefault();
          setFocused(focusedGuide === g1 ? g2 : g1);
          audio.play('select');
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          commitMeasure();
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const step = e.shiftKey ? 0.02 : 0.004;
          const delta = e.key === 'ArrowLeft' ? -step : step;
          applyGuideFrac(focusedGuide, getFrac(focusedGuide) + delta);
          readout();
        }
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('keydown', key);

      readout();
      renderNextButtons(measuredCount());

      function cleanup() {
        stage.removeEventListener('pointerdown', onStageClick);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('keydown', key);
        g1.remove(); g2.remove(); spanEl.remove();
        panel.classList.add('hidden');
        panel.innerHTML = '';
        if (measureBtn) measureBtn.textContent = '打开刻痕卡尺';
        measuring = false;
        measureCleanup = null;
        setTimeout(fit, 0);
      }
      measureCleanup = cleanup;

      panel.querySelector('[data-m="cancel"]').addEventListener('click', cleanup);
      recBtn.addEventListener('click', commitMeasure);
    }

    async function shot() {
      if (!ghost) { overlays.toast('查看器', '当前没有捕捉到异常残影。'); return; }
      const j = await store.act('shot', { id: siblings[idx].id });
      if (j.ok) {
        overlays.toast('查看器', '残影已保存到「我的文档／秘封俱乐部／截图」。');
        st.textContent = '已截图';
        const g = stage.querySelector('.vw-flash');
        if (g) g.remove();
      }
    }

    const viewerKey = e => {
      if (win.closed || win.el.classList.contains('inactive') || batching) return;
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.key === 'm' || e.key === 'M') && !isPdf) {
        e.preventDefault();
        startMeasure();
        return;
      }
      if (!measuring && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        idx = e.key === 'ArrowLeft'
          ? (idx - 1 + siblings.length) % siblings.length
          : (idx + 1) % siblings.length;
        render(true);
      }
    };
    window.addEventListener('keydown', viewerKey);

    body.querySelector('[data-a="prev"]').addEventListener('click', () => {
      if (batching) return;
      idx = (idx - 1 + siblings.length) % siblings.length;
      render(true);
    });
    body.querySelector('[data-a="next"]').addEventListener('click', () => {
      if (batching) return;
      idx = (idx + 1) % siblings.length;
      render(true);
    });
    if (measureBtn) measureBtn.addEventListener('click', startMeasure);
    body.querySelector('[data-a="uv"]').addEventListener('click', toggleUv);
    body.querySelector('[data-a="shot"]').addEventListener('click', shot);

    window.addEventListener('resize', fit);
    win.onDestroy(() => {
      clearTimeout(flashTimer);
      if (measureCleanup) measureCleanup();
      window.removeEventListener('keydown', viewerKey);
      window.removeEventListener('resize', fit);
    });
    if (!isPdf) setTimeout(fit, 30);
    render(true);
  }
};
