/* 资源管理器 */
(function () {
  HU.apps = HU.apps || {};

  const C = HU;

  function nodeIcon(item) {
    if (item.dir) return HU.icon('folder');
    return HU.icon(item.file.icon || (item.file.kind === 'folder' ? 'folder' : 'text'));
  }

  HU.apps.explorer = {
    id: 'explorer',
    title: '资源管理器',
    icon: 'folder',
    w: 720,
    h: 470,

    mount(body, arg, win) {
      let path = arg.path || '我的电脑';
      const history = [path];
      let hi = 0;

      body.innerHTML = `
        <div class="toolbar">
          <button class="tbtn2" data-nav="back">◀ 后退</button>
          <button class="tbtn2" data-nav="up">▲ 向上</button>
          <div class="tsep"></div>
          <button class="tbtn2" data-nav="restore" disabled>还原</button>
          <div class="tsep"></div>
          <div class="addrbar"><label>地址</label><input readonly value=""></div>
        </div>
        <div class="ex-wrap">
          <div class="ex-side">
            <div class="panel-title"><img src="${HU.icon('computer')}" style="width:16px;height:16px"> 文件夹</div>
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
        const docs = HU.children('C:/我的文档').dirs;
        const list = [
          { label: '桌面', path: '桌面', icon: 'folder' },
          { label: '我的文档', path: 'C:/我的文档', icon: 'folder' }
        ];
        docs.forEach(d => list.push({ label: '　' + d.name, path: d.path, icon: 'folder', sub: true }));
        list.push({ label: '我的音乐', path: 'C:/我的音乐', icon: 'folder' });
        list.push({ label: '我的图片', path: 'C:/我的图片', icon: 'folder' });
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
          el.innerHTML = `<img src="${HU.icon(n.icon)}"><span>${n.label}</span>`;
          el.addEventListener('click', () => go(n.path));
          treeEl.appendChild(el);
        });
      }

      function go(p, push) {
        path = p;
        if (push !== false) { history.splice(hi + 1); history.push(p); hi = history.length - 1; }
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
          const base = path;
          const names = new Set();
          (HU.world.files || []).forEach(f => {
            if (!f.path.startsWith(base)) return;
            const rest = f.path.slice(base.length);
            const i = rest.indexOf('/');
            if (i > 0) names.add(rest.slice(0, i));
          });
          return { dirs: [...names].map(n => ({ name: n, path: base + n })), files: [] };
        }
        if (path === '回收站') {
          return { dirs: [], files: (HU.world.trash || []).map(t => Object.assign({}, t, { _trash: true })) };
        }
        return HU.children(path);
      }

      function render() {
        addr.value = path;
        renderTree();
        const { dirs, files } = items();
        mainEl.innerHTML = '';
        const grid = document.createElement('div');
        grid.className = 'ex-grid';

        dirs.forEach(d => {
          const el = document.createElement('div');
          el.className = 'gitem';
          el.innerHTML = `<img src="${HU.icon(d.drive ? 'computer' : 'folder')}"><span>${d.name}</span>`;
          el.addEventListener('dblclick', () => go(d.path));
          grid.appendChild(el);
        });

        files.forEach(f => {
          const el = document.createElement('div');
          el.className = 'gitem';
          el.innerHTML = `<img src="${nodeIcon({ file: f })}"><span>${f.name}</span>`;
          el.title = f.name + (f.mtime ? '\n' + f.mtime : '');
          el.addEventListener('dblclick', () => {
            if (f._trash) openTrashItem(f);
            else if (f.kind === 'folder') go(f.path);
            else HU.openFile(f);
          });
          grid.appendChild(el);
        });

        if (!dirs.length && !files.length) {
          const e = document.createElement('div');
          e.className = 'empty-hint';
          e.textContent = path === '回收站' ? '回收站是空的。' : '该文件夹为空。';
          mainEl.appendChild(e);
        } else mainEl.appendChild(grid);

        const n = dirs.length + files.length;
        st.textContent = `${n} 个对象`;
        btnRestore.disabled = !(path === '回收站' && n > 0);
      }

      async function openTrashItem(f) {
        const yes = await HU.dialog({
          title: '回收站',
          text: `将「${f.name}」还原到原位置？\n\n原位置：${f.trashFrom || '未知'}`,
          buttons: [{ label: '还原', value: true }, { label: '取消', value: false }]
        });
        if (yes) {
          await HU.act('restore', { id: f.id });
          HU.toast('系统', '已还原 1 个项目。');
          HU.renderDesktop();
          render();
        }
      }

      body.querySelector('[data-nav="back"]').addEventListener('click', () => { if (hi > 0) { hi--; path = history[hi]; render(); } });
      body.querySelector('[data-nav="up"]').addEventListener('click', () => {
        if (path === '我的电脑' || path === '回收站') return;
        const up = HU.dirname(path);
        go(up || '我的电脑');
      });
      btnRestore.addEventListener('click', () => {
        const { files } = items();
        if (files.length) openTrashItem(files[0]);
      });

      win.onClose = HU.on('update', () => { if (!win.closed) render(); });
      render();
    }
  };
})();
