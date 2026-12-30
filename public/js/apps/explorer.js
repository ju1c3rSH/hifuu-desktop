/* 资源管理器 */
import { store } from '../core/store.js';
import { children, dirname, escapeHtml } from '../core/vfs.js';
import { icon } from '../ui/icons.js';
import { overlays } from '../ui/overlays.js';
import { openFile, renderDesktop } from '../ui/desktop.js';

function nodeIcon(item) {
  if (item.dir) return icon('folder');
  const f = item.file;
  return icon(f.icon || (f.kind === 'folder' ? 'folder' : 'text'));
}

export const explorerApp = {
  id: 'explorer',
  title: '资源管理器',
  icon: 'folder',
  w: 720,
  h: 470,

  mount(body, arg, win) {
    let path = arg.path || '我的电脑';
    const history = [path];
    let hi = 0;
    let pendingRestore = null;

    body.innerHTML = `
      <div class="toolbar">
        <button class="tbtn2" data-nav="back">◀ 返回</button>
        <button class="tbtn2" data-nav="up">▲ 上一级</button>
        <div class="tsep"></div>
        <button class="tbtn2" data-nav="restore" disabled>还原所选文件</button>
        <div class="tsep"></div>
        <div class="addrbar"><label>地址</label><input readonly value=""></div>
      </div>
      <div class="ex-wrap">
        <div class="ex-side">
          <div class="panel-title"><img src="${icon('computer')}" width="16" height="16" alt=""> 文件夹</div>
          <div class="ex-tree"></div>
        </div>
        <div class="ex-main"></div>
      </div>
      <div class="statusbar"><div class="st">就绪</div><div style="margin-left:auto">我的电脑</div></div>`;

    const treeEl = body.querySelector('.ex-tree');
    const mainEl = body.querySelector('.ex-main');
    const addr = body.querySelector('.addrbar input');
    const st = body.querySelector('.st');
    const btnRestore = body.querySelector('[data-nav="restore"]');

    function treeNodes() {
      const docs = children(store.world, 'C:/我的文档').dirs;
      const list = [
        { label: '桌面', path: '桌面', icon: 'folder' },
        { label: '我的文档', path: 'C:/我的文档', icon: 'folder' }
      ];
      docs.forEach(d => list.push({ label: '　' + d.name, path: d.path, icon: 'folder', sub: true }));
      list.push({ label: '我的音乐', path: 'C:/我的音乐', icon: 'folder' });
      list.push({ label: '我的图片', path: 'C:/我的图片', icon: 'folder' });
      if (store.day() >= 11) {
        list.push({ label: 'WINDOWS\\Temp', path: 'C:/WINDOWS/Temp', icon: 'folder' });
      }
      list.push({ label: '我的电脑', path: '我的电脑', icon: 'computer' });
      list.push({ label: '回收站', path: '回收站', icon: 'recycle' });
      return list;
    }

    function renderTree() {
      treeEl.innerHTML = '';
      treeNodes().forEach(n => {
        const el = document.createElement('div');
        el.className = 'tnode' + (n.path === path ? ' on' : '');
        el.style.paddingLeft = n.sub ? '22px' : '4px';
        el.innerHTML = `<img src="${icon(n.icon)}" width="16" height="16" alt=""><span></span>`;
        el.querySelector('span').textContent = n.label;
        el.addEventListener('click', () => go(n.path));
        treeEl.appendChild(el);
      });
    }

    function go(p, push = true) {
      path = p;
      pendingRestore = null;
      if (push) {
        history.splice(hi + 1);
        history.push(p);
        hi = history.length - 1;
      }
      render();
    }

    function items() {
      if (path === '我的电脑') {
        return {
          dirs: [
            { name: '本地磁盘 (C:)', path: 'C:/', drive: true },
            { name: '备份 (D:)', path: 'D:/', drive: true }
          ],
          files: []
        };
      }
      if (path === 'C:/' || path === 'D:/') {
        const names = new Set();
        (store.world.files || []).forEach(f => {
          if (!f.path.startsWith(path)) return;
          const rest = f.path.slice(path.length);
          const i = rest.indexOf('/');
          if (i > 0) names.add(rest.slice(0, i));
        });
        return { dirs: [...names].map(n => ({ name: n, path: path + n })), files: [] };
      }
      if (path === '回收站') {
        return { dirs: [], files: (store.world.trash || []).map(t => Object.assign({}, t, { _trash: true })) };
      }
      return children(store.world, path);
    }

    function render() {
      addr.value = path;
      renderTree();
      const { dirs, files } = items();
      mainEl.innerHTML = '';
      if (path === '回收站' && pendingRestore) {
        const bar = document.createElement('div');
        bar.className = 'ex-inline-confirm';
        bar.innerHTML = `
          <span class="ex-cf-txt">将「${escapeHtml(pendingRestore.name)}」还原到原位置：${escapeHtml(pendingRestore.trashFrom || '未知')}</span>
          <button type="button" class="xpbtn" data-cf="ok">还原到原位置</button>
          <button type="button" class="xpbtn" data-cf="cancel">取消</button>`;
        bar.querySelector('[data-cf="ok"]').addEventListener('click', async () => {
          const target = pendingRestore;
          pendingRestore = null;
          await store.act('restore', { id: target.id });
          overlays.toast('系统', `已还原「${target.name}」。`);
          renderDesktop();
          render();
        });
        bar.querySelector('[data-cf="cancel"]').addEventListener('click', () => {
          pendingRestore = null;
          render();
        });
        mainEl.appendChild(bar);
      }
      const grid = document.createElement('div');
      grid.className = 'ex-grid';

      dirs.forEach(d => {
        const el = document.createElement('div');
        el.className = 'gitem';
        el.innerHTML = `<img src="${icon(d.drive ? 'computer' : 'folder')}" width="32" height="32" alt=""><span></span>`;
        el.querySelector('span').textContent = d.name;
        el.addEventListener('click', () => {
          grid.querySelectorAll('.gitem.sel').forEach(x => x.classList.remove('sel'));
          el.classList.add('sel');
        });
        el.addEventListener('dblclick', () => go(d.path));
        grid.appendChild(el);
      });

      files.forEach(f => {
        const el = document.createElement('div');
        const isNew = !f._trash && f.day === store.day() && !(store.state.read && store.state.read[f.id]);
        el.className = 'gitem' + (isNew ? ' new' : '') + (pendingRestore && pendingRestore.id === f.id ? ' sel' : '');
        el.innerHTML = `<img src="${nodeIcon({ file: f })}" width="32" height="32" alt=""><span></span>`;
        el.querySelector('span').textContent = f.name;
        el.title = f.name + (f.mtime ? '\n' + f.mtime : '');
        el.addEventListener('click', () => {
          grid.querySelectorAll('.gitem.sel').forEach(x => x.classList.remove('sel'));
          el.classList.add('sel');
          if (f._trash) openTrashItem(f);
        });
        el.addEventListener('dblclick', () => {
          if (f._trash) openTrashItem(f);
          else if (f.kind === 'folder') go(f.path);
          else openFile(f);
        });
        grid.appendChild(el);
      });

      if (!dirs.length && !files.length) {
        const e = document.createElement('div');
        e.className = 'empty-hint';
        e.textContent = path === '回收站' ? '回收站是空的。' : '该文件夹为空。';
        mainEl.appendChild(e);
      } else {
        mainEl.appendChild(grid);
      }

      const n = dirs.length + files.length;
      st.textContent = `${n} 个对象`;
      btnRestore.disabled = !(path === '回收站' && n > 0);
    }

    function openTrashItem(f) {
      pendingRestore = f;
      render();
    }

    body.querySelector('[data-nav="back"]').addEventListener('click', () => {
      if (hi > 0) { hi--; path = history[hi]; render(); }
    });
    body.querySelector('[data-nav="up"]').addEventListener('click', () => {
      if (path === '我的电脑' || path === '回收站') return;
      const up = dirname(path);
      go(up || '我的电脑');
    });
    btnRestore.addEventListener('click', () => {
      const { files } = items();
      if (files.length) openTrashItem(files[0]);
    });

    win.onDestroy(store.on('update', () => { if (!win.closed) render(); }));
    render();
  }
};
