/* 控制面板 / 系统信息 / 四结局收集册 */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { wm } from '../ui/wm.js';
import { overlays } from '../ui/overlays.js';
import { CREDITS } from '../data/credits.js';

const ENDING_META = [
  { id: 'E-BAD', tier: 'BAD ENDING', title: '未登记的空白', vague: '如果那天夜里没有伸出手。' },
  { id: 'E-NORMAL', tier: 'NORMAL ENDING', title: '完整地少一块', vague: '也许还有别的天亮方式。' },
  { id: 'E-GOOD', tier: 'GOOD ENDING', title: '没有做出选择的我', vague: '本机深处或许还存着另一页草稿。' },
  { id: 'E-TRUTH', tier: 'TRUTH ENDING', title: '在册：枕石之梦', vague: '把能留下的都留下，再用全名去叫她。' }
];

export const systemApp = {
  id: 'system',
  title: '系统属性',
  icon: 'computer',
  w: 540,
  h: 460,

  mount(body, arg, win) {
    const wd = ['日', '一', '二', '三', '四', '五', '六'];
    let tab = 'general';

    body.innerHTML = `
      <div class="sy-body">
        <div class="sy-tabs">
          <div class="sy-tab on" data-t="general">常规</div>
          <div class="sy-tab" data-t="time">日期和时间</div>
          <div class="sy-tab" data-t="endings">结局记录</div>
          <div class="sy-tab" data-t="about">关于本机</div>
        </div>
        <div class="sy-panel"></div>
      </div>
      <div class="statusbar"><div class="st">USAMI-PC</div><div style="margin-left:auto">Windows XP Professional 2002</div></div>`;

    const panel = body.querySelector('.sy-panel');
    const weekdayOf = clockStr => {
      const [y, m, d] = clockStr.slice(0, 10).split('/').map(Number);
      return new Date(y, m - 1, d).getDay();
    };

    function render() {
      const st = store.state;
      if (tab === 'general') {
        panel.innerHTML = `
          <div class="sy-logo"><div class="flag4"><i></i><i></i><i></i><i></i></div>
            <div class="nm">Microsoft<em> Windows</em> XP</div></div>
          <div class="sy-row"><b>系统</b><span>Microsoft Windows XP<br>Professional<br>版本 2002<br>Service Pack 3</span></div>
          <div class="sy-row"><b>注册到</b><span>USAMI<br>55274-640-3170317-23074</span></div>
          <div class="sy-row"><b>计算机</b><span>Intel(R) Pentium(R) 4 CPU<br>2.40GHz<br>512 MB 的内存</span></div>
          <div class="sy-warn">当前系统日期：${escapeHtml(st.clock.slice(0, 10))}　星期${wd[weekdayOf(st.clock)]}${store.flags().extrapolated ? `<br>距 12/14 03:17：${Math.max(0, 13 - st.day)} 天` : ''}</div>`;
      } else if (tab === 'time') {
        panel.innerHTML = `
          <div class="sy-row"><b>日期</b><span>${escapeHtml(st.clock.slice(0, 10))}</span></div>
          <div class="sy-row"><b>时间</b><span>${escapeHtml(st.clock.slice(11))}</span></div>
          <div class="sy-row"><b>时区</b><span>(GMT+09:00) 大阪、札幌、东京</span></div>
          <div style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap">
            <button class="xpbtn" data-a="day" ${st.epilogueActive ? 'disabled' : ''}>结束这一天</button>
            <button class="xpbtn" data-a="ritual" ${(store.day() < 13 || st.epilogueActive) ? 'disabled' : ''}>进入 03:17</button>
          </div>
          <div class="sy-warn" style="margin-top:16px">系统时间一直是准的。<br>准得让人不舒服。</div>`;
      } else if (tab === 'endings') {
        const seen = st.endings || [];
        panel.innerHTML = `<div class="sy-endlist">${ENDING_META.map(e => {
          const ok = seen.includes(e.id);
          return `<div class="sy-endcard ${ok ? 'seen' : ''}">
            <b>${ok ? '★ ' : '○ '}${escapeHtml(e.tier)} — ${ok ? escapeHtml(e.title) : '？？？'}</b><br>
            <span class="small">${escapeHtml(ok ? '已记录在本机周期档案中。' : e.vague)}</span>
          </div>`;
        }).join('')}</div>`;
      } else {
        panel.innerHTML = `
          <div class="sy-row"><b>用户</b><span>usami（管理员）</span></div>
          <div class="sy-row"><b>工作组</b><span>KYOTO-U</span></div>
          <div class="sy-row"><b>已安装</b><span>秘封通信系统 v1.0<br>观测日志（自用）<br>Outlook Express 6</span></div>
          <div style="margin-top:18px;display:flex;gap:8px">
            <button class="xpbtn" data-a="reset">开始新的周目</button>
          </div>
          <div class="sy-warn">此操作会保留已解锁的结局记录，但清空当前周目文件与日志，从 11/30 重新开始。</div>
          <div class="sy-credits">
            <b>致谢与开源素材</b>
            ${CREDITS.map(c => `<div class="sy-cred-row"><span>${escapeHtml(c.category)}</span> ${escapeHtml(c.title)} — ${escapeHtml(c.author)}（${escapeHtml(c.license)}）</div>`).join('')}
          </div>`;
      }

      panel.querySelectorAll('[data-a]').forEach(b => {
        b.addEventListener('click', async () => {
          const a = b.dataset.a;
          if (a === 'day') { wm.close(win); store.emit('request:nextday'); }
          if (a === 'ritual') { wm.close(win); store.emit('request:ritual'); }
          if (a === 'reset') {
            const ok = await overlays.dialog({
              title: '系统',
              text: '确实要开始新的周目吗？\n当前周目的全部记录将被清空（结局收集记录保留）。',
              buttons: [{ label: '确定', value: true }, { label: '取消', value: false }]
            });
            if (ok) {
              Object.keys(localStorage).forEach(k => { if (k.startsWith('hifuu_mnote_')) localStorage.removeItem(k); });
              Object.keys(sessionStorage).forEach(k => { if (k.startsWith('hifuu_ep_im_')) sessionStorage.removeItem(k); });
              await store.act('reset');
              location.reload();
            }
          }
        });
      });
    }

    body.querySelectorAll('.sy-tab').forEach(t => t.addEventListener('click', () => {
      tab = t.dataset.t;
      body.querySelectorAll('.sy-tab').forEach(x => x.classList.toggle('on', x === t));
      render();
    }));
    win.onDestroy(store.on('update', () => { if (!win.closed) render(); }));
    render();
  }
};
