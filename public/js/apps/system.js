/* 控制面板 / 系统信息 / 关机 */
(function () {
  HU.apps = HU.apps || {};

  HU.apps.system = {
    id: 'system',
    title: '系统属性',
    icon: 'computer',
    w: 520,
    h: 430,

    mount(body, arg, win) {
      const st = HU.state;
      const wd = ['日', '一', '二', '三', '四', '五', '六'];
      let tab = 'general';

      body.innerHTML = `
        <div class="sy-body">
          <div class="sy-tabs">
            <div class="sy-tab on" data-t="general">常规</div>
            <div class="sy-tab" data-t="time">日期和时间</div>
            <div class="sy-tab" data-t="about">关于本机</div>
          </div>
          <div class="sy-panel"></div>
        </div>
        <div class="statusbar"><div class="st">USAMI-PC</div><div style="margin-left:auto">Windows XP Professional 2002</div></div>`;

      const panel = body.querySelector('.sy-panel');
      const weekdayOf = clock => {
        const [y, m, d] = clock.slice(0, 10).split('/').map(Number);
        return new Date(y, m - 1, d).getDay();
      };

      function render() {
        if (tab === 'general') {
          panel.innerHTML = `
            <div class="sy-logo"><div class="flag4"><i></i><i></i><i></i><i></i></div>
              <div class="nm">Microsoft<em> Windows</em> XP</div></div>
            <div class="sy-row"><b>系统</b><span>Microsoft Windows XP<br>Professional<br>版本 2002<br>Service Pack 3</span></div>
            <div class="sy-row"><b>注册到</b><span>USAMI<br>55274-640-3170317-23074</span></div>
            <div class="sy-row"><b>计算机</b><span>Intel(R) Pentium(R) 4 CPU<br>2.40GHz<br>512 MB 的内存</span></div>
            <div class="sy-warn">当前系统日期：${st.clock.slice(0, 10)}　星期${wd[weekdayOf(st.clock)]}<br>
            距 12/14 03:17：${Math.max(0, 13 - st.day)} 天</div>`;
        } else if (tab === 'time') {
          panel.innerHTML = `
            <div class="sy-row"><b>日期</b><span>${st.clock.slice(0, 10)}</span></div>
            <div class="sy-row"><b>时间</b><span>${st.clock.slice(11)}</span></div>
            <div class="sy-row"><b>时区</b><span>(GMT+09:00) 大阪、札幌、东京</span></div>
            <div style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap">
              <button class="xpbtn" data-a="day">结束这一天</button>
              <button class="xpbtn" data-a="ritual" ${HU.day() < 13 ? 'disabled' : ''}>进入 03:17</button>
            </div>
            <div class="sy-warn" style="margin-top:16px">系统时间一直是准的。<br>准得让人不舒服。</div>`;
        } else {
          panel.innerHTML = `
            <div class="sy-row"><b>用户</b><span>usami（管理员）</span></div>
            <div class="sy-row"><b>工作组</b><span>KYOTO-U</span></div>
            <div class="sy-row"><b>已安装</b><span>秘封通信系统 v1.0<br>观测日志（自用）<br>Outlook Express 6</span></div>
            <div style="margin-top:18px;display:flex;gap:8px">
              <button class="xpbtn" data-a="reset">开始新的周目</button>
            </div>
            <div class="sy-warn">此操作会清空全部记录，从 11/30 重新开始。</div>`;
        }
        panel.querySelectorAll('[data-a]').forEach(b => {
          b.addEventListener('click', async () => {
            const a = b.dataset.a;
            if (a === 'day') { WM.close(win); HU.nextDay(); }
            if (a === 'ritual') { WM.close(win); HU.open('ritual', {}); }
            if (a === 'reset') {
              const ok = await HU.dialog({ title: '系统', text: '确实要开始新的周目吗？\n全部记录将被清空。', buttons: [{ label: '确定', value: true }, { label: '取消', value: false }] });
              if (ok) { await HU.act('reset'); location.reload(); }
            }
          });
        });
      }

      body.querySelectorAll('.sy-tab').forEach(t => t.addEventListener('click', () => {
        tab = t.dataset.t;
        body.querySelectorAll('.sy-tab').forEach(x => x.classList.toggle('on', x === t));
        render();
      }));
      render();
    }
  };
})();
