/* 核心：状态、API、事件、桌面、通知 */
(function () {
  const ICONS = window.HU_ICONS;

  const HU = window.HU = {
    state: null,
    world: null,
    apps: {},
    listeners: {},
    clockBase: null,
    wins: [],
    fogCount: 0,

    icon(name) { return ICONS[name] || ICONS.app; },

    on(evt, fn) {
      (this.listeners[evt] = this.listeners[evt] || []).push(fn);
      return () => { this.listeners[evt] = this.listeners[evt].filter(f => f !== fn); };
    },
    emit(evt, data) { (this.listeners[evt] || []).forEach(f => f(data)); },

    async init() {
      const r = await fetch('/api/state');
      const j = await r.json();
      this.state = j.state;
      this.world = j.world;
      this._loaded = Date.now();
      this.syncClock();
      this.emit('update');
    },

    async act(type, payload) {
      const led = document.getElementById('led');
      if (led) { led.classList.add('on'); setTimeout(() => led.classList.remove('on'), 170); }
      const r = await fetch('/api/act', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, payload: payload || {} })
      });
      const j = await r.json();
      if (j.state) {
        this.state = j.state;
        this.world = j.world;
        this.emit('update');
      }
      if (!j.ok && j.msg) this.toast('系统', j.msg);
      return j;
    },

    async page(url) {
      const r = await fetch('/api/page?url=' + encodeURIComponent(url));
      const j = await r.json();
      if (j.state) { this.state = j.state; this.world = j.world; this.emit('update'); }
      return j;
    },

    flags() { return (this.state && this.state.flags) || {}; },
    day() { return this.state ? this.state.day : 0; },

    /* ---------- 时间 ---------- */
    syncClock() {
      if (!this.state) return;
      const [date, time] = this.state.clock.split(' ');
      const [y, mo, d] = date.split('/').map(Number);
      const [h, mi] = time.split(':').map(Number);
      this.clockBase = new Date(y, mo - 1, d, h, mi).getTime();
      this._loaded = Date.now();
      this.tickClock();
    },
    clockOverride: null,
    tickClock() {
      const el = document.getElementById('clock');
      if (!el) return;
      let d;
      if (this.clockOverride) d = new Date(this.clockOverride);
      else d = new Date(this.clockBase + (Date.now() - this._loaded));
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      el.textContent = hh + ':' + mm;
      el.title = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${hh}:${mm}`;
    },

    /* ---------- 桌面 ---------- */
    renderDesktop() {
      const box = document.getElementById('icons');
      if (!box) return;
      const files = (this.world.files || []).filter(f => f.path.startsWith('桌面/'));
      const icons = [];
      icons.push({ key: 'mycomputer', name: '我的电脑', icon: 'computer', app: 'explorer', arg: { path: '我的电脑', root: true } });
      icons.push({ key: 'mydocs', name: '我的文档', icon: 'folder', app: 'explorer', arg: { path: 'C:/我的文档' } });
      const trashN = (this.world.trash || []).length;
      icons.push({ key: 'trash', name: '回收站' + (trashN ? ` (${trashN})` : ''), icon: 'recycle', app: 'explorer', arg: { path: '回收站' } });
      for (const f of files) icons.push({ key: f.id, name: f.name, icon: f.icon || 'text', file: f });

      box.innerHTML = '';
      for (const it of icons) {
        const el = document.createElement('div');
        el.className = 'dicon';
        el.dataset.key = it.key;
        el.innerHTML = `<img src="${this.icon(it.icon)}" alt=""><span>${it.name}</span>`;
        if (it.file && this.state.read[it.file.id]) el.classList.add('read');
        el.addEventListener('click', e => {
          e.stopPropagation();
          document.querySelectorAll('.dicon.sel').forEach(x => x.classList.remove('sel'));
          el.classList.add('sel');
        });
        el.addEventListener('dblclick', () => {
          this.clearFog();
          if (it.file) this.openFile(it.file);
          else this.open(it.app, it.arg);
        });
        if (it.file) {
          el.draggable = true;
          el.addEventListener('dragstart', e => {
            e.dataTransfer.setData('text/plain', JSON.stringify({ id: it.file.id, name: it.file.name }));
            e.dataTransfer.effectAllowed = 'move';
            el.classList.add('dragging');
          });
          el.addEventListener('dragend', () => el.classList.remove('dragging'));
        }
        if (it.key === 'trash') {
          el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drop'); });
          el.addEventListener('dragleave', () => el.classList.remove('drop'));
          el.addEventListener('drop', async e => {
            e.preventDefault();
            el.classList.remove('drop');
            const d = JSON.parse(e.dataTransfer.getData('text/plain') || '{}');
            if (!d.id) return;
            await this.act('trash', { id: d.id });
            this.toast('回收站', `「${d.name}」已移入回收站。`);
            this.renderDesktop();
          });
        }
        box.appendChild(el);
      }
      this.renderNotes();
    },

    renderNotes() {
      let box = document.getElementById('desknotes');
      if (!box) {
        box = document.createElement('div');
        box.id = 'desknotes';
        document.getElementById('desktop').appendChild(box);
      }
      box.innerHTML = '';
      const notes = this.state.notes || [];
      notes.slice(0, 3).forEach((t, i) => {
        const n = document.createElement('div');
        n.className = 'dnote';
        n.innerHTML = t.replace(/\n/g, '<br>') + `<small>${this.state.clock.slice(0, 10)}</small>`;
        n.addEventListener('click', () => {
          if (this.fogActive) { this.clearFog(); return; }
          this.open('notes', { i });
        });
        box.appendChild(n);
      });
    },

    /* ---------- 遗忘发作 ---------- */
    fogActive: false,
    noteWindowOpen() {
      if (!this.flags().fog_on || this.fogActive) return;
      this.fogCount++;
      if (this.fogCount % 4 !== 0) return;
      this.startFog();
    },
    startFog() {
      this.fogActive = true;
      document.getElementById('fog').classList.add('on');
      document.querySelectorAll('.dicon').forEach(x => x.classList.add('faded'));
      document.querySelectorAll('.dicon span').forEach(x => { x.dataset.t = x.textContent; x.textContent = '＿＿＿'; });
      window.Audio && Audio.ding && Audio.ding(0.6);
      this.toast('系统', '显示设置已重置。桌面图标暂时不可用。');
    },
    clearFog() {
      if (!this.fogActive) return;
      this.fogActive = false;
      this.fogCount = 0;
      document.getElementById('fog').classList.remove('on');
      document.querySelectorAll('.dicon').forEach(x => x.classList.remove('faded'));
      document.querySelectorAll('.dicon span').forEach(x => { if (x.dataset.t) x.textContent = x.dataset.t; });
    },

    /* ---------- 打开文件 ---------- */
    openFile(f) {
      if (f.kind === 'folder') return this.open('explorer', { path: this.dirname(f.path) });
      if (f.kind === 'text') return this.open('notepad', { file: f });
      if (f.kind === 'image') return this.open('viewer', { file: f });
      if (f.kind === 'audio') return this.open('media', { file: f });
      if (f.kind === 'pdf') return this.open('viewer', { file: f });
      return this.open('notepad', { file: f });
    },
    open(app, arg, opts) {
      if (!window.WM) return;
      const w = WM.open(app, arg, opts);
      this.noteWindowOpen();
      return w;
    },

    /* ---------- 路径 ---------- */
    dirname(p) { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); },
    basename(p) { return p.slice(p.lastIndexOf('/') + 1); },
    children(dir) {
      const clean = dir.replace(/\/+$/, '');
      const prefix = clean + '/';
      const dirs = new Map();
      const files = [];
      for (const f of (this.world.files || [])) {
        if (!f.path.startsWith(prefix)) continue;
        const rest = f.path.slice(prefix.length);
        const i = rest.indexOf('/');
        if (i === -1) files.push(f);
        else {
          const name = rest.slice(0, i);
          if (!dirs.has(name)) dirs.set(name, { name, path: prefix + name });
        }
      }
      return { dirs: [...dirs.values()], files };
    },

    /* ---------- 提示与对话框 ---------- */
    toast(title, text) {
      const box = document.getElementById('toasts');
      const el = document.createElement('div');
      el.className = 'toast';
      el.innerHTML = `<b>${title}</b>${text || ''}`;
      box.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .5s'; }, 4200);
      setTimeout(() => el.remove(), 4900);
    },
    notify(title, text, sound) {
      this.toast(title, text);
      if (sound && window.Audio) Audio.play(sound);
    },
    dialog({ title, text, buttons, width }) {
      return new Promise(resolve => {
        const wrap = document.createElement('div');
        wrap.className = 'dlg-wrap';
        const btns = (buttons || [{ label: '确定', value: true }]);
        wrap.innerHTML = `<div class="dlg" style="width:${width || 360}px">
          <div class="dlg-title">${title || '系统'}</div>
          <div class="dlg-body">${String(text).replace(/\n/g, '<br>')}</div>
          <div class="dlg-btns">${btns.map((b, i) => `<button class="xpbtn" data-i="${i}">${b.label}</button>`).join('')}</div>
        </div>`;
        document.getElementById('desktop').appendChild(wrap);
        wrap.querySelectorAll('button').forEach(btn => {
          btn.addEventListener('click', () => {
            const v = btns[+btn.dataset.i].value;
            wrap.remove();
            resolve(v);
          });
        });
      });
    },

    /* ---------- 过场 ---------- */
    async interlude(lines, ms) {
      const ov = document.getElementById('overlay');
      const inner = document.getElementById('overlay-inner');
      ov.classList.remove('hidden');
      ov.classList.add('fade', 'crt');
      inner.innerHTML = '';
      for (const line of lines) {
        const p = document.createElement('div');
        p.className = line.cls || '';
        p.innerHTML = line.text;
        inner.appendChild(p);
        await new Promise(r => setTimeout(r, 120));
        p.style.opacity = '1';
      }
      await new Promise(r => setTimeout(r, ms || 1500));
      ov.classList.add('hidden');
      ov.classList.remove('fade', 'crt');
      inner.innerHTML = '';
    },

    /* ---------- 推进一天 ---------- */
    async nextDay() {
      if (this.day() >= 13) {
        this.toast('系统', '没有下一天了。');
        return;
      }
      const d = this.day();
      const stamp = ['23:47', '23:10', '01:32', '03:04', '02:11', '23:58', '04:40', '03:17', '01:09', '02:52', '04:17', '03:31', '23:44'][d] || '23:59';
      await this.interlude([
        { text: `<span class="dim">${this.state.clock.slice(0, 10)} ${stamp}</span>` },
        { text: '<span class="dim" style="display:block;margin-top:26px">你关掉了屏幕。</span>' },
        { text: '<span class="dim" style="display:block;margin-top:8px">房间比昨天安静一点。</span>' }
      ], 1400);
      const j = await this.act('day.advance');
      if (j.ok) {
        this.syncClock();
        this.renderDesktop();
        (this.world.notices || []).forEach(n => this.notify(n.title, n.text, n.sound));
        this.emit('day');
      }
    },

    saveNote(i, text) {
      const notes = this.state.notes.slice();
      notes[i] = text;
      this.state.notes = notes;
      this.renderNotes();
    }
  };

  /* 时钟 */
  setInterval(() => HU.tickClock(), 1000);

  document.addEventListener('click', e => {
    if (!e.target.closest('.dicon')) document.querySelectorAll('.dicon.sel').forEach(x => x.classList.remove('sel'));
  });
  function closeCtx() {
    const old = document.getElementById('ctxmenu');
    if (old) old.remove();
  }

  document.addEventListener('contextmenu', async e => {
    e.preventDefault();
    closeCtx();
    const icon = e.target.closest('.dicon');
    let items = [];

    if (icon && icon.dataset.key !== 'trash') {
      const f = HU.world.files.find(x => x.id === icon.dataset.key);
      items = [
        { label: '打开', icon: 'app', run: () => icon.dispatchEvent(new MouseEvent('dblclick')) },
        { sep: true },
        { label: '删除到回收站', icon: 'recycle', run: async () => {
          await HU.act('trash', { id: icon.dataset.key });
          HU.renderDesktop();
          HU.toast('系统', '项目已移入回收站。');
        } },
        { label: '属性', icon: 'text', run: () => HU.dialog({
          title: (f ? f.name : '项目') + ' 属性',
          text: f ? `类型：${f.kind === 'folder' ? '文件夹' : '文件'}\n位置：${f.path}\n大小：${f.size || 0} 字节\n修改时间：${f.mtime || '未知'}\n\n（创建时间无法显示：该记录已被系统修订）` : '该项目已不存在。'
        }) }
      ];
    } else if (icon && icon.dataset.key === 'trash') {
      items = [
        { label: '打开', icon: 'recycle', run: () => icon.dispatchEvent(new MouseEvent('dblclick')) },
        { sep: true },
        { label: '属性', icon: 'text', run: () => HU.dialog({ title: '回收站 属性', text: '位置：系统\n包含项目：' + (HU.world.trash || []).length + ' 个\n\n有些东西不会被清空，只是不再出现在记录里。' }) }
      ];
    } else {
      items = [
        { label: '刷新', icon: 'computer', run: () => HU.renderDesktop() },
        { label: '新建便签', icon: 'note', run: async () => {
          await HU.act('note.add', { text: '新建便签' });
          HU.renderDesktop();
          HU.open('notes', { i: HU.state.notes.length - 1 });
        } },
        { sep: true },
        { label: '显示属性', icon: 'computer', run: () => HU.open('system', {}) }
      ];
    }

    const menu = document.createElement('div');
    menu.id = 'ctxmenu';
    menu.className = 'ctx';
    menu.style.left = Math.min(e.clientX, window.innerWidth - 190) + 'px';
    menu.style.top = Math.min(e.clientY, window.innerHeight - 30 - items.length * 28) + 'px';
    menu.innerHTML = items.map(it => it.sep ? '<div class="ctx-sep"></div>'
      : `<div class="ctx-item" data-i="${items.indexOf(it)}"><img src="${HU.icon(it.icon)}"><span>${it.label}</span></div>`).join('');
    document.getElementById('desktop').appendChild(menu);
    menu.querySelectorAll('.ctx-item').forEach(row => {
      row.addEventListener('click', () => { closeCtx(); items[+row.dataset.i].run(); });
    });
  });

  document.addEventListener('mousedown', e => {
    if (!e.target.closest('#ctxmenu')) closeCtx();
  });

  window.addEventListener('load', () => { HU._loaded = Date.now(); });
})();
