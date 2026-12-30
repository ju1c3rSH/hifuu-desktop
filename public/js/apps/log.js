/* 观测日志 —— 莲子的核验清单 + 快捷归档 + 周期外推曲线 */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { overlays } from '../ui/overlays.js';
import { wm } from '../ui/wm.js';
import { openFile } from '../ui/desktop.js';

function buildPresets(st, world) {
  const f = st.flags || {};
  const d = st.day;
  const presets = [];
  if (f.ev_curve && !f.extrapolated) {
    presets.push('十三组刻痕间距已全部量完，序列单调递减，准备进行外推。');
  } else if (d >= 2 && !f.ev_curve) {
    const n = Object.keys(st.measured || {}).filter(k => /^p\d\d$/.test(k)).length;
    presets.push(`已测得 ${n} / 13 组石室刻痕间距，衰减趋势明显。`);
  }
  if (f.ev_rec) presets.push('17:39 录音在 12.4 秒处存在低频振动，来源不明。');
  if (f.ev_bounce) presets.push('三封致 merry@hifuu.example 的邮件全部退回，报错指向用户不存在。');
  if (f.ev_sketch) presets.push('查看照片时捕捉到素描残影并已截图保存，内容为背影。');
  if (f.ev_page3170) presets.push('本机 3170 端口存在未登记服务，页面语气与我高度相似。');
  if (f.read_blank) presets.push('紫外灯下《燕石博物志》卷四空白页显现铅笔字迹。');
  if (!presets.length) {
    if (d <= 1) presets.push('2026/11/30 17:41 之后出现记忆断层，先保留全部原始文件。');
    else presets.push(`第 ${d} 天，继续整理桌面与邮箱记录，寻找可验证异常。`);
  }
  return presets.slice(0, 2);
}

export const logApp = {
  id: 'log',
  title: '观测日志',
  icon: 'log',
  w: 880,
  h: 590,

  mount(body, arg, win) {
    let fittedValues = null;
    let animateNextChart = false;

    const owner = store.owner();
    win.title.textContent = owner.logTitle || '观测日志';
    body.innerHTML = `
      <div class="lg-body">
        <div class="lg-left">
          <div class="lg-title">${escapeHtml(owner.logTitle || '观测日志')}</div>
          <div class="lg-sub">${escapeHtml(owner.logAuthor || '宇佐见莲子　2026.11.30—')}</div>
          <div class="lg-tools">
            <button class="xpbtn" data-a="extra">计算周期终点</button>
            <button class="xpbtn" data-a="recalc">重新绘制曲线</button>
          </div>
          <div class="lg-check-title">核验清单</div>
          <div class="lg-checklist" data-s="checklist"></div>
          <div class="lg-note">落款永远写：可信度无法判定。</div>
        </div>
        <div class="lg-main">
          <div class="lg-list"></div>
          <div class="lg-add">
            <div class="lg-presets" data-s="presets"></div>
            <textarea placeholder="写下新的观测记录…"></textarea>
            <div class="row">
              <label><input type="radio" name="conf" value="unknown" checked> 可信度：无法判定</label>
              <label><input type="radio" name="conf" value="known"> 可判定</label>
              <button class="xpbtn" data-a="add" style="margin-left:auto">保存这条记录</button>
            </div>
          </div>
        </div>
      </div>`;

    const listEl = body.querySelector('.lg-list');
    const ta = body.querySelector('textarea');
    const checkEl = body.querySelector('[data-s="checklist"]');
    const presetsEl = body.querySelector('[data-s="presets"]');

    function chartSvg(values) {
      const w = 560, h = 126, pad = 20;
      const max = 13, min = 3;
      const x = i => pad + i * (w - pad * 2) / (values.length - 1 || 1);
      const y = v => pad + (max - v) / (max - min) * (h - pad * 2);
      const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      const dots = values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="#8b1a1a"/>`).join('');
      return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <rect width="${w}" height="${h}" fill="#fbf7ea"/>
        <g stroke="#d8cfb8" stroke-width="1">
          ${[3, 5, 7, 9, 11, 13].map(v => `<line x1="${pad}" y1="${y(v)}" x2="${w - pad}" y2="${y(v)}"/>`).join('')}
          ${[0, 4, 8, 12].map(i => `<line x1="${x(i)}" y1="${pad}" x2="${x(i)}" y2="${h - pad}"/>`).join('')}
        </g>
        <polyline class="lg-curve" points="${pts}" fill="none" stroke="#5c3b2e" stroke-width="1.8"/>
        ${dots}
        <text x="${w - pad}" y="${h - 4}" font-size="9" text-anchor="end" fill="#8a7f6a">13 个间距值 → 3.17 秒</text>
      </svg>`;
    }

    function currentValues() {
      if (fittedValues && fittedValues.length) return fittedValues;
      const out = [];
      for (let i = 1; i <= 13; i++) {
        const k = 'p' + String(i).padStart(2, '0');
        if (store.state.measured && store.state.measured[k] != null) out.push(store.state.measured[k]);
      }
      return out;
    }

    function renderChecklist(st, world) {
      const f = st.flags || {};
      const d = st.day;
      const nMeas = Object.keys(st.measured || {}).filter(k => /^p\d\d$/.test(k)).length;
      const bounces = (world.mails || []).filter(m => m.kind === 'bounce');
      const nBounceRead = bounces.filter(m => st.read[m.id]).length;

      const findFile = id => (world.files || []).concat(world.trash || []).find(x => x.id === id);
      const rows = [
        { done: !!f.ev_curve, label: `刻痕周期（${nMeas}/13）`, hint: '在「我的文档/刻痕」用查看器标尺测量', action: () => { const fl = findFile('p01'); if (fl) openFile(fl); else wm.open('explorer', { path: 'C:/我的文档/刻痕' }); } },
        { done: !!f.ev_rec, label: '现场录音', hint: '听完「我的音乐/1130_1739.wav」', action: () => { const fl = findFile('rec1130'); if (fl) openFile(fl); else wm.open('explorer', { path: 'C:/我的音乐' }); } },
        { done: !!f.ev_bounce, label: `退信记录（${Math.min(3, nBounceRead)}/3）`, hint: '打开收件箱阅读未送达报告', action: () => wm.open('mail', {}) }
      ];
      if (d >= 6 || f.ev_sketch) {
        rows.push({ done: !!f.ev_sketch, label: '异常残影', hint: '查看照片时留意闪现画面并保存', action: () => { const fl = findFile('d06_poster') || findFile('p01'); if (fl) openFile(fl); } });
      }
      if (d >= 7 || f.ev_page3170) {
        rows.push({ done: !!f.ev_page3170, label: '本机异常端口', hint: '在命令行查 ping / netstat', action: () => wm.open('cmd', {}) });
      }
      if (f.ev_page3170 || f.cert_title) {
        rows.push({ done: !!f.cert_title, label: '手稿扉页', hint: '打开 localhost:3170 的第二页', action: () => wm.open('browser', { url: 'http://localhost:3170/' }) });
      }
      if (d >= 10 || f.cert_roster) {
        rows.push({ done: !!f.cert_roster, label: '莲台野名录', hint: '查看浏览器收藏夹里的名录页', action: () => wm.open('browser', { url: 'http://www.kyoto-u.ac.jp/~rendaino/meibo' }) });
      }
      if (d >= 11 || f.read_blank) {
        rows.push({ done: !!f.read_blank, label: '卷四空白页', hint: '用紫外光查看燕石_卷四.pdf', action: () => { const fl = findFile('book4'); if (fl) openFile(fl); else wm.open('explorer', { path: 'C:/我的文档' }); } });
      }

      checkEl.innerHTML = rows.map((r, i) => `
        <button type="button" class="lg-chk ${r.done ? 'done' : ''}" data-chk="${i}">
          <span class="mk">${r.done ? '✓' : '○'}</span>
          <div class="tx">
            <b>${escapeHtml(r.label)}</b>
            ${r.done ? '' : `<span>${escapeHtml(r.hint)}</span>`}
          </div>
        </button>`).join('');
      checkEl.querySelectorAll('[data-chk]').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = rows[Number(btn.dataset.chk)];
          if (item && typeof item.action === 'function') item.action();
        });
      });
    }

    function renderPresets(st, world) {
      const presets = buildPresets(st, world);
      presetsEl.innerHTML = '<span class="lb">快捷归档：</span>' + presets.map((p, i) =>
        `<button type="button" class="lg-chip" data-p="${i}">${escapeHtml(p)}</button>`
      ).join('');
      presetsEl.querySelectorAll('.lg-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          ta.value = presets[+btn.dataset.p];
          ta.focus();
        });
      });
    }

    function render() {
      const st = store.state;
      const logs = st.logs || [];
      const n = Object.keys(st.measured || {}).filter(k => /^p\d\d$/.test(k)).length;
      const f = store.flags();

      renderChecklist(st, store.world);
      renderPresets(st, store.world);

      let head = '';
      if (f.extrapolated) {
        const vals = currentValues();
        head = `<div class="lg-chart">${vals.length ? chartSvg(vals) : ''}</div>
          <div class="lg-concl">拟合：间隔单调递减，第十三个点收敛于 <b>3.17 秒</b>。<br>
          反转点（满涨）＝ <b>2026/12/14 03:17</b>。<br>
          窗口持续约三小时，至 06:17 晨光前收拢。</div>`;
      }

      listEl.innerHTML = head + (logs.length ? '' : '<div class="empty-hint">暂无观测记录</div>');
      logs.forEach(l => {
        const el = document.createElement('div');
        el.className = 'lg-entry';
        el.innerHTML = `<span class="t">${escapeHtml(l.t)}</span>${escapeHtml(l.text)}<span class="c ${l.conf === 'known' ? 'known' : ''}">可信度：${l.conf === 'known' ? '可判定' : '无法判定'}</span>`;
        listEl.appendChild(el);
      });

      const btn = body.querySelector('[data-a="extra"]');
      btn.disabled = n < 13;
      btn.classList.toggle('ready', n >= 13 && !f.extrapolated);
      btn.title = n < 13 ? '还差 ' + (13 - n) + ' 个间距值' : '';

      if (animateNextChart) {
        animateNextChart = false;
        const poly = listEl.querySelector('.lg-curve');
        if (poly && typeof poly.getTotalLength === 'function') {
          const len = poly.getTotalLength();
          poly.style.strokeDasharray = String(len);
          poly.style.strokeDashoffset = String(len);
          poly.style.transition = 'none';
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              poly.style.transition = 'stroke-dashoffset 1.6s ease-out';
              poly.style.strokeDashoffset = '0';
            });
          });
        }
      }
    }

    body.querySelector('[data-a="add"]').addEventListener('click', async () => {
      const text = ta.value.trim();
      if (!text) return;
      const conf = body.querySelector('input[name="conf"]:checked').value;
      await store.act('log.add', { text, conf });
      ta.value = '';
      render();
    });

    body.querySelector('[data-a="extra"]').addEventListener('click', async () => {
      const j = await store.act('log.extrapolate');
      if (j.ok) {
        fittedValues = (j.result && j.result.values) || null;
        animateNextChart = true;
        overlays.notify('观测日志', '外推完成。2026/12/14 03:17。', 'notify');
        render();
      } else if (j.msg) {
        overlays.toast('观测日志', j.msg);
      }
    });

    body.querySelector('[data-a="recalc"]').addEventListener('click', () => {
      animateNextChart = true;
      render();
      overlays.toast('观测日志', '曲线已重算。');
    });

    win.onDestroy(store.on('update', () => { if (!win.closed) render(); }));
    render();
  }
};
