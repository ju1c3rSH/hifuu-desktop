/* 记事本 */
import { store } from '../core/store.js';
import { overlays } from '../ui/overlays.js';

export const notepadApp = {
  id: 'notepad',
  title: '记事本',
  icon: 'text',
  w: 600,
  h: 460,

  mount(body, arg, win) {
    const file = arg.file || null;
    const isStayEpilogue = !file && store.state && store.state.epilogueActive && store.state.ending === 'E-BAD' && store.state.ritual?.choice === 'stay';

    let text = '';
    if (isStayEpilogue) {
      text = '她存在。\n';
    } else if (file && file.kind === 'unknown') {
      text = '（二进制文件，以文本方式打开。可用命令提示符 type 查看可读片段）\n\n' + (file.content.hex || '');
    } else if (file && file.content && file.content.text != null) {
      text = file.content.text;
    }

    const readonly = !!(file && file.kind === 'unknown');
    const name = file ? file.name : '无标题.txt';
    if (file && !readonly) store.act('read', { id: file.id });

    body.innerHTML = `
      <div class="np-menu"><span data-m="save">文件(F)</span><span data-m="edit">编辑(E)</span><span data-m="wrap">格式(O)</span></div>
      <div class="np-area"><textarea spellcheck="false" ${readonly ? 'readonly' : ''}></textarea></div>
      <div class="np-status"><span class="c">0 字</span></div>`;
    const ta = body.querySelector('textarea');
    const cnt = body.querySelector('.c');
    ta.value = text;

    const upd = () => {
      const n = ta.value.replace(/\s/g, '').length;
      cnt.textContent = `${n} 字　${name}${file && file.content && file.content.edited ? '（已改）' : ''}`;
    };
    upd();
    ta.addEventListener('input', upd);
    ta.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } });

    async function save() {
      if (readonly) return;
      if (!file) {
        await store.act('note.add', { text: ta.value.slice(0, 60) });
        overlays.toast('记事本', '已抄录到桌面便签。');
        return;
      }
      await store.act('edit', { id: file.id, text: ta.value });
      overlays.toast('记事本', '已保存。');
      upd();
    }

    body.querySelectorAll('.np-menu span').forEach(s => {
      s.addEventListener('click', () => {
        const m = s.dataset.m;
        if (m === 'save') save();
        if (m === 'edit') ta.focus();
        if (m === 'wrap') overlays.toast('记事本', '自动换行已启用。');
      });
    });

    win.title.textContent = name + ' - 记事本';
    ta.scrollTop = 0;
    setTimeout(() => {
      ta.scrollTop = 0;
      if (!readonly) ta.focus();
      ta.setSelectionRange(0, 0);
    }, 60);
  }
};
