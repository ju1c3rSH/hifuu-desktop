/* 观测日志 */
(function () {
  HU.apps = HU.apps || {};

  const VALUES = [12.0, 11.0, 10.0, 9.0, 8.0, 7.0, 6.0, 5.0, 4.5, 4.0, 3.6, 3.2, 3.17];

  HU.apps.log = {
    id: 'log',
    title: '观测日志',
    icon: 'log',
    w: 820,
    h: 560,

    mount(body, arg, win) {
      body.innerHTML = `
        <div class="lg-body">
          <div class="lg-left">
            <div class="lg-title">观测日志</div>
            <div class="lg-sub">宇佐见莲子　2026.11.30—</div>
            <div class="lg-tools">
              <button class="xpbtn" data-a="extra">外推</button>
              <button class="xpbtn" data-a="recalc">重算曲线</button>
            </div>
            <div class="lg-note" data-s="stat"></div>
            <div class="lg-note">落款永远写：可信度无法判定。<br>—— 因为确实无法判定。</div>
          </div>
          <div class="lg-main">
            <div class="lg-list"></div>
            <div class="lg-add">
              <textarea placeholder="记录：日期、内容、与现实的交叉验证项……"></textarea>
              <div class="row">
                <label><input type="radio" name="conf" value="unknown" checked> 可信度：无法判定</label>
                <label><input type="radio" name="conf" value="known"> 可判定</label>
                <button class="xpbtn" data-a="add" style="margin-left:auto">记录</button>
              </div>
            </div>
          </div>
        </div>`;

      const listEl = body.querySelector('.lg-list');
      const ta = body.querySelector('textarea');
      const statEl = body.querySelector('[data-s="stat"]');

      function chartSvg(values) {
        const w = 560, h = 120, pad = 18;
        const max = 13, min = 3;
        const x = i => pad + i * (w - pad * 2) / (values.length - 1 || 1);
        const y = v => pad + (max - v) / (max - min) * (h - pad * 2);
        const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
        let dots = values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="#8b1a1a"/>`).join('');
        return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
          <rect width="${w}" height="${h}" fill="#fbf7ea"/>
          <g stroke="#d8cfb8" stroke-width="1">
            ${[3, 5, 7, 9, 11, 13].map(v => `<line x1="${pad}" y1="${y(v)}" x2="${w - pad}" y2="${y(v)}"/>`).join('')}
            ${[0, 4, 8, 12].map(i => `<line x1="${x(i)}" y1="${pad}" x2="${x(i)}" y2="${h - pad}"/>`).join('')}
          </g>
          <polyline points="${pts}" fill="none" stroke="#5c3b2e" stroke-width="1.6"/>
          ${dots}
          <text x="${w - pad}" y="${h - 4}" font-size="9" text-anchor="end" fill="#8a7f6a">13 个间距值 → 3.17 秒</text>
        </svg>`;
      }

      function render() {
        const logs = HU.state.logs || [];
        const n = Object.keys(HU.state.measured || {}).length;
        statEl.innerHTML = `已记录 ${logs.length} 条<br>刻痕测量 ${n} / 13<br>证据 ${HU.state.evCount || 0} / 5`;
        const extra = HU.flags().extrapolated;

        let head = '';
        if (extra) {
          head = `<div class="lg-chart">${chartSvg(VALUES)}</div>
            <div class="lg-concl">拟合：间隔按等比衰减，第十三个点收敛于 <b>3.17 秒</b>。<br>
            反转点（满涨）＝ <b>2026/12/14 03:17</b>。<br>
            窗口持续约三小时，至 06:17 晨光前收拢。</div>`;
        }

        listEl.innerHTML = head + (logs.length ? '' : '<div class="empty-hint">还没有记录。</div>');
        logs.forEach((l, i) => {
          const el = document.createElement('div');
          el.className = 'lg-entry';
          el.innerHTML = `<span class="t">${l.t}</span>${escapeHtml(l.text)}<span class="c ${l.conf === 'known' ? 'known' : ''}">可信度：${l.conf === 'known' ? '可判定' : '无法判定'}</span>`;
          listEl.appendChild(el);
        });

        const btn = body.querySelector('[data-a="extra"]');
        btn.disabled = n < 13;
        btn.title = n < 13 ? '还差 ' + (13 - n) + ' 个间距值' : '';
      }

      function escapeHtml(s) {
        return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      }

      body.querySelector('[data-a="add"]').addEventListener('click', async () => {
        const text = ta.value.trim();
        if (!text) return;
        const conf = body.querySelector('input[name="conf"]:checked').value;
        await HU.act('log.add', { text, conf });
        ta.value = '';
        render();
      });

      body.querySelector('[data-a="extra"]').addEventListener('click', async () => {
        const j = await HU.act('log.extrapolate');
        if (j.ok) {
          HU.notify('观测日志', '外推完成。2026/12/14 03:17。', 'notify');
          render();
        } else if (j.msg) HU.toast('观测日志', j.msg);
      });

      body.querySelector('[data-a="recalc"]').addEventListener('click', () => {
        render();
        HU.toast('观测日志', '曲线已重算。');
      });

      win.onClose = HU.on('update', () => { if (!win.closed) render(); });
      render();
    }
  };
})();
