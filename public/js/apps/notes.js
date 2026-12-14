/* 便签 */
(function () {
  HU.apps = HU.apps || {};

  HU.apps.notes = {
    id: 'notes',
    title: '便签',
    icon: 'note',
    w: 300,
    h: 250,

    mount(body, arg, win) {
      const i = arg.i || 0;
      const text = (HU.state.notes || [])[i] || '';
      body.innerHTML = `<div style="flex:1;display:flex;flex-direction:column;background:#fff8b8">
          <textarea spellcheck="false" style="flex:1;border:0;outline:0;background:transparent;resize:none;padding:14px;
            font:14px/1.7 'Segoe UI','Microsoft YaHei',sans-serif;color:#4a3d0c;user-select:text"></textarea>
          <div style="padding:6px 10px;display:flex;align-items:center;gap:6px;background:#f7ec93;border-top:1px solid #e6d878">
            <span class="small" style="color:#8a7a3a">${HU.state.clock}</span>
            <button class="xpbtn" data-a="save" style="margin-left:auto">保存</button>
            <button class="xpbtn" data-a="del">撕掉</button>
          </div>
        </div>`;
      const ta = body.querySelector('textarea');
      ta.value = text;
      ta.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } });

      async function save() {
        await HU.act('note.set', { i, text: ta.value });
        HU.toast('便签', '已贴回桌面。');
      }

      body.querySelector('[data-a="save"]').addEventListener('click', save);
      body.querySelector('[data-a="del"]').addEventListener('click', async () => {
        await HU.act('note.del', { i });
        WM.close(win);
      });
      setTimeout(() => ta.focus(), 60);
    }
  };
})();
