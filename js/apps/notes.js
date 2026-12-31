/* 便签 */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { overlays } from '../ui/overlays.js';
import { wm } from '../ui/wm.js';

export const notesApp = {
  id: 'notes',
  title: '便签',
  icon: 'note',
  w: 300,
  h: 250,

  mount(body, arg, win) {
    const i = arg.i || 0;
    const text = (store.state.notes || [])[i] || '';
    body.innerHTML = `<div style="flex:1;display:flex;flex-direction:column;background:#fff8b8">
        <textarea spellcheck="false" style="flex:1;border:0;outline:0;background:transparent;resize:none;padding:14px;
          font:14px/1.7 'Segoe UI','Microsoft YaHei',sans-serif;color:#4a3d0c;user-select:text"></textarea>
        <div class="nt-foot" style="padding:6px 10px;display:flex;align-items:center;gap:6px;background:#f7ec93;border-top:1px solid #e6d878">
          <span class="small" style="color:#8a7a3a">${escapeHtml(store.state.clock)}</span>
          <button class="xpbtn" data-a="save" style="margin-left:auto">贴回桌面</button>
          <button class="xpbtn" data-a="del">撕掉便签</button>
        </div>
      </div>`;
    const ta = body.querySelector('textarea');
    const foot = body.querySelector('.nt-foot');
    const defaultFootHtml = foot.innerHTML;
    ta.value = text;
    ta.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } });

    async function save() {
      await store.act('note.set', { i, text: ta.value });
      overlays.toast('便签', '已贴回桌面。');
    }

    function bindDefaultFoot() {
      foot.innerHTML = defaultFootHtml;
      foot.querySelector('[data-a="save"]').addEventListener('click', save);
      foot.querySelector('[data-a="del"]').addEventListener('click', async () => {
        if (/她存在/.test(ta.value)) {
          foot.innerHTML = `
            <div class="nt-inline-confirm">
              <span>撕掉后将失去记号</span>
              <button type="button" class="xpbtn" data-a="del-ok">确认撕掉</button>
              <button type="button" class="xpbtn" data-a="del-cancel">保留便签</button>
            </div>`;
          foot.querySelector('[data-a="del-ok"]').addEventListener('click', async () => {
            await store.act('note.del', { i });
            wm.close(win);
          });
          foot.querySelector('[data-a="del-cancel"]').addEventListener('click', bindDefaultFoot);
          return;
        }
        await store.act('note.del', { i });
        wm.close(win);
      });
    }

    bindDefaultFoot();
    setTimeout(() => ta.focus(), 60);
  }
};
