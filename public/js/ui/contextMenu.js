/* 桌面与图标右键菜单（区分普通文件与固定系统/应用图标） */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { icon } from './icons.js';
import { audio } from './audio.js';
import { overlays } from './overlays.js';
import { wm } from './wm.js';

const FIXED_PROPS = {
  mycomputer: {
    title: '系统属性',
    text: () => `计算机：USAMI-PC\n系统：Microsoft Windows XP Professional SP3\n用户：usami（宇佐见莲子）\n工作组：KYOTO-U`
  },
  mydocs: {
    title: '我的文档 属性',
    text: () => `位置：C:/我的文档\n包含：秘封俱乐部、刻痕\n状态：本地目录`
  },
  trash: {
    title: '回收站 属性',
    text: () => `位置：系统\n包含项目：${(store.world.trash || []).length} 个\n\n有些东西不会被清空，只是不再出现在记录里。`
  },
  im: {
    title: '秘封通信 属性',
    text: () => {
      const im = store.world && store.world.im;
      const segN = im ? (im.segments || []).filter(s => !s.epilogue).length : 0;
      const status = store.state && store.state.epilogueActive && store.state.ending !== 'E-BAD'
        ? '已重新连线'
        : (im && !im.drift.listed ? '联系人已从名录移除' : '离线（本地缓存逐段恢复中）');
      return `程序：秘封通信系统 v1.0\n状态：${status}\n已恢复记录：${segN} 段`;
    }
  },
  club: {
    title: '秘封俱乐部 属性',
    text: () => `位置：C:/我的文档/秘封俱乐部\n構成員数：1`
  }
};

export function closeContextMenu() {
  const old = document.getElementById('ctxmenu');
  if (old) old.remove();
}

export function initContextMenu({ onRenderDesktop }) {
  document.addEventListener('contextmenu', e => {
    e.preventDefault();
    closeContextMenu();
    const dicon = e.target.closest('.dicon');
    let items = [];

    if (dicon) {
      const key = dicon.dataset.key;
      const f = (store.world.files || []).find(x => x.id === key);
      const fixedMeta = FIXED_PROPS[key];

      if (f) {
        items = [
          { label: '打开', icon: 'app', run: () => dicon.dispatchEvent(new MouseEvent('dblclick')) },
          { sep: true },
          {
            label: '删除到回收站',
            icon: 'recycle',
            run: async () => {
              await store.act('trash', { id: key });
              audio.play('drop');
              onRenderDesktop();
              overlays.toast('回收站', `「${f.name}」已移入回收站。`);
            }
          },
          {
            label: '属性',
            icon: 'text',
            run: () => overlays.dialog({
              title: f.name + ' 属性',
              icon: 'info',
              text: `类型：${f.kind === 'folder' ? '文件夹' : '文件'}\n位置：${f.path}\n大小：${f.size || 0} 字节\n修改时间：${f.mtime || '未知'}\n\n（创建时间无法显示：该记录已被系统修订）`
            })
          }
        ];
      } else if (fixedMeta) {
        items = [
          { label: '打开', icon: key === 'trash' ? 'recycle' : (key === 'im' ? 'im' : 'app'), run: () => dicon.dispatchEvent(new MouseEvent('dblclick')) },
          { sep: true },
          {
            label: '属性',
            icon: 'text',
            run: () => overlays.dialog({
              title: fixedMeta.title,
              icon: 'info',
              text: fixedMeta.text()
            })
          }
        ];
      } else {
        items = [
          { label: '打开', icon: 'app', run: () => dicon.dispatchEvent(new MouseEvent('dblclick')) }
        ];
      }
    } else {
      items = [
        { label: '刷新', icon: 'computer', run: () => onRenderDesktop() },
        {
          label: '新建便签',
          icon: 'note',
          run: async () => {
            await store.act('note.add', { text: '新建便签' });
            onRenderDesktop();
            wm.open('notes', { i: store.state.notes.length - 1 });
          }
        },
        { sep: true },
        { label: '显示属性', icon: 'computer', run: () => wm.open('system', {}) }
      ];
    }

    const menu = document.createElement('div');
    menu.id = 'ctxmenu';
    menu.className = 'ctx';
    menu.style.left = Math.min(e.clientX, window.innerWidth - 190) + 'px';
    menu.style.top = Math.min(e.clientY, window.innerHeight - 30 - items.length * 28) + 'px';
    menu.innerHTML = items.map((it, idx) => it.sep
      ? '<div class="ctx-sep"></div>'
      : `<div class="ctx-item" data-i="${idx}"><img src="${icon(it.icon)}" width="16" height="16" alt=""><span>${escapeHtml(it.label)}</span></div>`).join('');

    document.getElementById('desktop').appendChild(menu);
    menu.querySelectorAll('.ctx-item').forEach(row => {
      row.addEventListener('click', () => {
        closeContextMenu();
        items[+row.dataset.i].run();
      });
    });
  });

  document.addEventListener('mousedown', e => {
    if (!e.target.closest('#ctxmenu')) closeContextMenu();
  });
}
