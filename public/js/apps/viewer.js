/* 图片查看器 / 文档查看器（含刻痕测量、素描闪现） */
(function () {
  HU.apps = HU.apps || {};

  const rng = seed => { let s = seed | 0 || 1; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };

  function photo(inner, seed, opts) {
    opts = opts || {};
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
      <rect width="800" height="600" filter="url(#g${seed})" opacity=".75"/>
      <rect width="800" height="600" fill="url(#v${seed})"/>
    </svg>`;
  }

  /* ---------- 刻痕石壁 ---------- */
  function notchArt(c, seed) {
    const r = rng(seed);
    let mottle = '';
    for (let i = 0; i < 30; i++) {
      const cx = r() * 800, cy = r() * 600;
      mottle += `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${(30 + r() * 150).toFixed(0)}" ry="${(20 + r() * 90).toFixed(0)}" fill="${r() > .5 ? '#5d5343' : '#0d0b08'}" opacity="${(0.05 + r() * 0.09).toFixed(2)}"/>`;
    }
    let seams = '';
    for (let i = 0; i < 5; i++) {
      const y = 40 + i * 128 + r() * 24;
      seams += `<path d="M0 ${y.toFixed(0)} q 200 ${(-8 + r() * 16).toFixed(0)} 430 ${(2 + r() * 8).toFixed(0)} t 370 ${(-6 + r() * 12).toFixed(0)}" stroke="#0a0906" stroke-width="${(1.4 + r() * 1.6).toFixed(1)}" opacity=".55" fill="none"/>`;
    }
    let marks = '';
    for (let i = 0; i < 11; i++) {
      const x = 30 + r() * 740;
      if (Math.abs(x / 800 - c.notchA) < 0.07 || Math.abs(x / 800 - c.notchB) < 0.07) continue;
      const h = 90 + r() * 330, y = 50 + r() * 220;
      marks += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${((r() - .5) * 8).toFixed(1)} ${h.toFixed(0)}" stroke="#0c0a07" stroke-width="${(1 + r() * 2.4).toFixed(1)}" opacity="${(.22 + r() * .35).toFixed(2)}" stroke-linecap="round"/>`;
    }
    const groove = (frac, w) => {
      const x = frac * 800;
      return `<path d="M${x.toFixed(1)} 34 l-2.5 532" stroke="#070604" stroke-width="${w}" stroke-linecap="round"/>
              <path d="M${(x + w / 2).toFixed(1)} 36 l-2 528" stroke="#8f8064" stroke-width="1.7" opacity=".5" stroke-linecap="round"/>
              <path d="M${(x - w * .9).toFixed(1)} 38 l-1.5 524" stroke="#b9a781" stroke-width="1.1" opacity=".26" stroke-linecap="round"/>`;
    };
    const cx = (c.notchA + c.notchB) / 2 * 800;
    return photo(`
      <defs>
        <linearGradient id="w${seed}" x1="0" y1="0" x2=".8" y2="1">
          <stop offset="0" stop-color="#4b4234"/><stop offset=".5" stop-color="#2c261d"/><stop offset="1" stop-color="#14110d"/>
        </linearGradient>
        <radialGradient id="f${seed}" cx="${(cx / 800).toFixed(3)}" cy=".38" r=".55">
          <stop offset="0" stop-color="#e2cf9f" stop-opacity=".34"/><stop offset=".55" stop-color="#c9b48a" stop-opacity=".12"/><stop offset="1" stop-color="#c9b48a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="600" fill="url(#w${seed})"/>
      ${mottle}
      <rect width="800" height="600" fill="url(#f${seed})"/>
      ${seams}
      ${marks}
      ${groove(c.notchA, 8)}${groove(c.notchB, 8)}
      <path d="M0 556 q 160 -18 320 2 t 260 -8 t 220 10 v40 H0z" fill="#0c0a07" opacity=".8"/>
    `, seed, { grain: 0.34 });
  }

  /* ---------- 室内照 ---------- */
  function roomArt(c, seed) {
    const variant = c.variant || 'chairs';
    const chairs = (x, y, s, flip) => `<g transform="translate(${x} ${y}) scale(${s * (flip ? -1 : 1)} 1)">
        <path d="M0 0 h74 l-4 10 h-66z" fill="#4a3a2c"/>
        <path d="M4 2 v-78 h7 v78z" fill="#54432f"/>
        <path d="M4 -78 h56 l-4 9 h-52z" fill="#5c4a34"/>
        <path d="M66 8 v56 h-5 v-56z" fill="#3b2e22"/>
        <path d="M8 8 v56 h-5 v-56z" fill="#3b2e22"/>
        <path d="M18 8 v56 h-4 v-56z" fill="#3b2e22" opacity=".6"/>
        <path d="M0 0 h74 v4 h-74z" fill="#2e2319" opacity=".4"/>
      </g>`;
    let inner = `
      <defs>
        <linearGradient id="wl${seed}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#d8d2c0"/><stop offset="1" stop-color="#a89f8c"/>
        </linearGradient>
        <linearGradient id="wn${seed}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fdfaf0"/><stop offset=".6" stop-color="#e9e3d2"/><stop offset="1" stop-color="#cfd8d0"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#wl${seed})"/>
      <rect y="430" width="800" height="170" fill="#8b7f6c"/>
      <path d="M0 430 h800 v6 h-800z" fill="#6e6353"/>`;

    if (variant === 'window') {
      inner += `
        <rect x="440" y="90" width="300" height="250" fill="url(#wn${seed})" stroke="#6b5f4c" stroke-width="10"/>
        <path d="M590 90 v250 M440 215 h300" stroke="#6b5f4c" stroke-width="8"/>
        <path d="M440 340 l-120 90 h420 l-300 -90z" fill="#fff8e6" opacity=".18"/>
        ${chairs(150, 430, 1.05, false)}`;
    } else if (variant === 'corner') {
      inner += `
        <rect x="560" y="150" width="200" height="280" fill="#7d7060"/>
        <path d="M560 150 h200 M560 220 h200 M560 290 h200 M560 360 h200" stroke="#63584a" stroke-width="6"/>
        <rect x="60" y="120" width="130" height="180" fill="#c9c2b0" stroke="#8a7f6a" stroke-width="4"/>
        ${chairs(300, 440, 1.0, false)}`;
    } else {
      inner += `
        <rect x="470" y="100" width="280" height="240" fill="url(#wn${seed})" stroke="#6b5f4c" stroke-width="9"/>
        <path d="M610 100 v240 M470 220 h280" stroke="#6b5f4c" stroke-width="7"/>
        <path d="M470 340 l-160 90 h480 l-320 -90z" fill="#fff8e6" opacity=".16"/>
        ${chairs(120, 450, 1.1, false)}
        ${chairs(270, 468, .95, false)}
        <rect x="0" y="330" width="150" height="14" fill="#6a5947"/>`;
    }
    return photo(inner, seed, { grain: 0.26 });
  }

  /* ---------- 素描页 ---------- */
  function sketchArt(c, seed) {
    const r = rng(seed);
    let lines = '';
    for (let i = 0; i < (c.lines || 6); i++) {
      const y = 470 + i * 10;
      lines += `<path d="M120 ${y} q ${100 + r() * 200} ${-6 + r() * 12} ${300 + r() * 220} 2" stroke="#9a8f76" stroke-width="1" opacity=".35" fill="none"/>`;
    }
    return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="p${seed}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fbf8ee"/><stop offset="1" stop-color="#efe9d9"/></linearGradient></defs>
      <rect width="800" height="600" fill="url(#p${seed})"/>
      <g stroke="#6d6656" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M330 168 q 70 -44 140 0 q 10 40 -68 46 q -78 -6 -72 -46z" stroke-width="2.4" opacity=".78"/>
        <path d="M300 176 q 100 -30 200 6" stroke-width="1.6" opacity=".5"/>
        <path d="M368 214 q -8 46 -40 62 q 40 6 46 40" stroke-width="2.2" opacity=".72"/>
        <path d="M474 212 q 8 46 38 62 q -42 8 -46 40" stroke-width="2.2" opacity=".72"/>
        <path d="M392 240 q 16 26 40 2" stroke-width="1.6" opacity=".55"/>
        <path d="M352 300 q 44 26 96 0 q 16 96 8 176 q -60 18 -116 0 q 4 -104 12 -176z" stroke-width="2.6" opacity=".8"/>
        <path d="M362 312 q 42 20 78 -2" stroke-width="1.4" opacity=".45"/>
        <path d="M356 380 q 44 14 84 0" stroke-width="1.2" opacity=".35"/>
        <path d="M420 476 q 26 40 20 76" stroke-width="2" opacity=".5"/>
        <path d="M380 478 q -18 40 -10 74" stroke-width="2" opacity=".5"/>
        <path d="M348 300 q -44 30 -52 92 q -6 40 12 44" stroke-width="2" opacity=".45"/>
        <path d="M452 300 q 44 30 52 92 q 6 40 -12 44" stroke-width="2" opacity=".45"/>
      </g>
      ${lines}
      <text x="690" y="566" font-size="14" fill="#8d8371" font-family="serif" opacity=".6">− 387 −</text>
    </svg>`;
  }

  /* ---------- 物件 ---------- */
  function objectArt(c, seed) {
    if (c.object === 'hat') {
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="600" fill="#e9e5d8"/>
        <ellipse cx="400" cy="380" rx="300" ry="96" fill="#00000018"/>
        <ellipse cx="400" cy="356" rx="290" ry="92" fill="#fbf8ef" stroke="#cfc8b4" stroke-width="2"/>
        <path d="M232 356 q 6 -170 168 -170 q 162 0 168 170z" fill="#fffdf6" stroke="#d3ccb8" stroke-width="2"/>
        <path d="M234 300 q 166 -46 332 0 q 4 34 -4 52 q -162 -40 -324 0 q -8 -18 -4 -52z" fill="#e7d6c6"/>
        <path d="M236 306 q 164 -42 328 2" stroke="#c9b09c" stroke-width="3" fill="none"/>
        <path d="M556 306 q 34 8 30 26 q -4 16 -30 12" fill="#dcc4b0" stroke="#c9b09c" stroke-width="1.5"/>
        <path d="M300 250 q 100 -30 200 0" stroke="#efe7d6" stroke-width="2" fill="none"/>
      </svg>`;
    }
    if (c.object === 'drawer') {
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="600" fill="#6d6455"/>
        <rect x="90" y="120" width="620" height="360" fill="#5a5245" stroke="#463f34" stroke-width="6"/>
        <rect x="110" y="150" width="580" height="300" fill="#2b261f"/>
        <rect x="96" y="126" width="608" height="26" fill="#c8bda4"/>
        <rect x="370" y="132" width="60" height="12" rx="5" fill="#9d927c"/>
        <path d="M140 420 q 260 -70 520 0 v30 h-520z" fill="#847a67" opacity=".9"/>
        <ellipse cx="400" cy="392" rx="150" ry="58" fill="#b9ae96" opacity=".22"/>
        <ellipse cx="400" cy="392" rx="118" ry="44" fill="#5f5849" opacity=".5"/>
        <ellipse cx="352" cy="372" rx="26" ry="20" fill="#c6bba3" opacity=".25"/>
        <rect width="800" height="600" fill="#000" opacity=".12"/>
      </svg>`;
    }
    if (c.object === 'poster') {
      return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="600" fill="#3a3630"/>
        <rect x="150" y="60" width="500" height="480" fill="#f7f4e9" stroke="#cfc8b4"/>
        <g fill="none" stroke="#2b3a5a" stroke-width="3" stroke-linecap="round">
          <path d="M250 150 q 60 -22 118 -4"/>
          <path d="M600 140 q -60 30 -110 8"/>
        </g>
        <g font-family="'Yu Mincho','Songti SC',serif" fill="#1f2a44">
          <text x="400" y="240" font-size="58" text-anchor="middle" letter-spacing="8">秘封倶楽部</text>
          <text x="400" y="300" font-size="20" text-anchor="middle" letter-spacing="4" fill="#3a4560">文化系館 三階　木曜　十八時</text>
          <text x="400" y="360" font-size="16" text-anchor="middle" fill="#4a5468">見える人だけ、来てください。</text>
          <text x="400" y="470" font-size="14" text-anchor="middle" fill="#7a7464" letter-spacing="2">（連絡先は書かない。書くと人が来るから）</text>
        </g>
        <path d="M150 60 h500 v480 h-500z" fill="none" stroke="#00000022"/>
      </svg>`;
    }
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
        <div class="pdf-head">燕石博物志　${p.title || ''}</div>
        <div class="pdf-body ${pencil ? 'pencil' : ''}">${(p.body || '').replace(/\n/g, '<br>')}</div>
        <div class="pdf-foot">— ${p.title || ''} —</div>
      </div>`;
    }).join('');
    const blank = c.blank ? `<div class="pdf-blank">（其余 ${300 + ((c.pages || []).length)} 页为空白）</div>` : '';
    return `<div class="pdf-wrap">${pages}${blank}</div>`;
  }

  const ART = { notch: notchArt, room: roomArt, sketch: sketchArt, object: objectArt };

  /* ---------- 应用 ---------- */
  HU.apps.viewer = {
    id: 'viewer',
    title: '图片和传真查看器',
    icon: 'photo',
    w: 760,
    h: 560,

    mount(body, arg, win) {
      const file = arg.file;
      const isPdf = file.kind === 'pdf';
      const dir = HU.dirname(file.path);
      const siblings = isPdf ? [file] : (HU.children(dir).files.filter(f => f.kind === 'image'));
      let idx = Math.max(0, siblings.findIndex(f => f.id === file.id));
      let measuring = false;
      let ghost = false;
      let flashTimer = null;

      body.innerHTML = `
        <div class="toolbar">
          <button class="tbtn2" data-a="prev">◀ 上一张</button>
          <button class="tbtn2" data-a="next">下一张 ▶</button>
          <div class="tsep"></div>
          ${isPdf ? '' : '<button class="tbtn2" data-a="measure">测量</button>'}
          <button class="tbtn2" data-a="shot">截图</button>
          <div class="tsep"></div>
          <span class="small" style="margin-left:6px">${file.name}</span>
        </div>
        <div class="vw-body">
          <div class="vw-canvas"><div class="vw-stage"></div></div>
        </div>
        <div class="statusbar"><div class="st">就绪</div><div style="margin-left:auto">${file.size ? Math.round(file.size / 1024) + ' KB' : ''}</div></div>`;

      const stage = body.querySelector('.vw-stage');
      const canvas = body.querySelector('.vw-canvas');
      const st = body.querySelector('.st');

      function fit() {
        const r = canvas.getBoundingClientRect();
        if (!r.width) return;
        const s = Math.min(r.width / 800, r.height / 600);
        stage.style.width = 800 * s + 'px';
        stage.style.height = 600 * s + 'px';
        stage.style.position = 'absolute';
        stage.style.left = (r.width - 800 * s) / 2 + 'px';
        stage.style.top = (r.height - 600 * s) / 2 + 'px';
      }

      function render() {
        const f = siblings[idx];
        if (!f) return;
        win.title.textContent = f.name + ' - 图片和传真查看器';
        clearTimeout(flashTimer);
        measuring = false; ghost = false;
        const c = f.content || {};
        if (f.kind === 'pdf') {
          stage.style.position = 'relative';
          stage.style.left = '0'; stage.style.top = '0';
          stage.style.width = '100%'; stage.style.height = '100%';
          stage.innerHTML = pdfArt(c);
          stage.classList.add('pdf-mode');
        } else {
          stage.classList.remove('pdf-mode');
          stage.innerHTML = c.photo
            ? `<img class="vw-photo" src="img/${c.photo}" alt="">`
            : (ART[c.kind] || objectArt)(c, c.seed || 1);
          stage.style.position = 'relative';
          fit();
          const cap = document.createElement('div');
          cap.className = 'vw-caption';
          cap.innerHTML = [c.caption, c.note].filter(Boolean).join('　　');
          stage.appendChild(cap);
        }
        HU.act('read', { id: f.id });
        st.textContent = `${idx + 1} / ${siblings.length}`;

        if (!isPdf && HU.day() >= 6 && !HU.flags().ev_sketch && (c.kind === 'notch' || c.kind === 'room')) {
          flashTimer = setTimeout(() => showFlash(c), 1500);
        }
      }

      /* 闪现 + 残影 */
      function showFlash(c) {
        if (ghost) return;
        ghost = true;
        const el = document.createElement('div');
        el.className = 'vw-flash';
        el.innerHTML = `<img class="vw-photo" src="img/gen/sketch.jpg" alt="">`;
        stage.appendChild(el);
        window.Audio && Audio.glitch && Audio.glitch();
        setTimeout(() => {
          el.style.transition = 'opacity 1.2s';
          el.style.opacity = '0.13';
          el.style.pointerEvents = 'none';
        }, 900);
        st.textContent = '画面异常';
      }

      /* 测量 */
      function startMeasure() {
        if (isPdf) { HU.toast('查看器', '该文件没有可测量的内容。'); return; }
        const f = siblings[idx];
        const c = f.content || {};
        if (c.kind !== 'notch') { HU.toast('查看器', '这张照片里没有可测量的刻痕。'); return; }
        if (measuring) return;
        measuring = true;
        const g1 = document.createElement('div');
        const g2 = document.createElement('div');
        g1.className = 'vw-guide'; g2.className = 'vw-guide';
        g1.innerHTML = '<div class="hdl"></div>'; g2.innerHTML = '<div class="hdl"></div>';
        g1.style.left = '35%'; g2.style.left = '55%';
        stage.appendChild(g1); stage.appendChild(g2);
        let active = null;
        const pos = el => parseFloat(el.style.left) / 100 * stage.clientWidth;

        [g1, g2].forEach(g => {
          g.addEventListener('mousedown', e => { active = g; e.preventDefault(); });
        });
        const move = e => {
          if (!active) return;
          const r = stage.getBoundingClientRect();
          let x = (e.clientX - r.left) / r.width * 100;
          x = Math.max(1, Math.min(99, x));
          active.style.left = x + '%';
          readout();
        };
        const up = () => { active = null; };
        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', up);

        const panel = document.createElement('div');
        panel.className = 'vw-measure';
        panel.innerHTML = `<b>测量刻痕间距</b>
          <div class="small">把两条黄色辅助线分别对准两根刻痕。</div>
          <div class="read">—</div>
          <div style="display:flex;gap:6px"><button class="xpbtn" data-m="rec">记录</button><button class="xpbtn" data-m="cancel">取消</button></div>
          <div class="small" data-m="hint" style="margin-top:6px"></div>`;
        stage.appendChild(panel);
        const readEl = panel.querySelector('.read');
        const hint = panel.querySelector('[data-m="hint"]');

        let snapped = false;
        function readout() {
          const d = Math.abs(pos(g2) - pos(g1)) / stage.clientWidth;
          const near = Math.abs(d - (c.notchB - c.notchA)) <= 0.025;
          readEl.textContent = d.toFixed(4) + ' 帧';
          readEl.style.color = near ? '#2c5c2c' : '#1a1a1a';
          if (near && !snapped) { window.Audio && Audio.play('tick'); snapped = true; }
          if (!near) snapped = false;
          return d;
        }
        readout();

        panel.querySelector('[data-m="cancel"]').addEventListener('click', cleanup);
        panel.querySelector('[data-m="rec"]').addEventListener('click', async () => {
          const d = readout();
          const j = await HU.act('measure', { id: f.id, d });
          if (j.ok && j.result) {
            hint.innerHTML = `<span style="color:#2c5c2c">已记录：${j.result.value.toFixed(2)} 秒（${j.result.count} / 13）</span>`;
            st.textContent = '已记录 ' + j.result.value.toFixed(2) + ' 秒';
            if (j.result.count >= 13) HU.toast('查看器', '13 个间距值已齐。打开观测日志可以外推。');
          } else {
            hint.innerHTML = `<span style="color:#8b1a1a">${(j.msg || '不对')}</span>`;
          }
        });

        function cleanup() {
          window.removeEventListener('mousemove', move);
          window.removeEventListener('mouseup', up);
          g1.remove(); g2.remove(); panel.remove();
          measuring = false;
        }
      }

      /* 截图 */
      async function shot() {
        if (!ghost) { HU.toast('查看器', '没有可保存的画面。'); return; }
        const j = await HU.act('shot', { id: siblings[idx].id });
        if (j.ok) {
          HU.toast('查看器', '画面已保存到「我的文档／秘封俱乐部／截图」。');
          st.textContent = '已截图';
          const g = stage.querySelector('.vw-flash');
          if (g) g.remove();
        }
      }

      body.querySelector('[data-a="prev"]').addEventListener('click', () => { idx = (idx - 1 + siblings.length) % siblings.length; render(); });
      body.querySelector('[data-a="next"]').addEventListener('click', () => { idx = (idx + 1) % siblings.length; render(); });
      body.querySelector('[data-a="measure"]').addEventListener('click', startMeasure);
      body.querySelector('[data-a="shot"]').addEventListener('click', shot);

      window.addEventListener('resize', fit);
      win.onClose = () => window.removeEventListener('resize', fit);
      if (!isPdf) setTimeout(fit, 30);
      render();
    }
  };
})();
