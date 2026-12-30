/* 桌面图标（Pointer 拖动、网格吸附、持久化、键盘导航、「新」角标）、晨间便条与文件打开路由 */
import { store } from '../core/store.js';
import { dirname, escapeHtml } from '../core/vfs.js';
import { icon } from './icons.js';
import { audio } from './audio.js';
import { wm } from './wm.js';
import { overlays } from './overlays.js';

const ICON_POS_KEY = 'hifuu_icons';
const GRID_W = 86;
const GRID_H = 84;
const PAD_X = 8;
const PAD_Y = 8;

let fogControllerRef = null;
let currentItems = [];

export function setFogController(ctrl) {
  fogControllerRef = ctrl;
}

function loadIconPositions() {
  try {
    const raw = JSON.parse(localStorage.getItem(ICON_POS_KEY) || '{}');
    return (raw && typeof raw === 'object') ? raw : {};
  } catch (e) {
    return {};
  }
}

function saveIconPositions(map) {
  try { localStorage.setItem(ICON_POS_KEY, JSON.stringify(map)); } catch (e) {}
}

export function openFile(f) {
  if (!f) return null;
  if (f.id === 'dont_forget' && fogControllerRef && fogControllerRef.isActive()) {
    fogControllerRef.anchor('别忘.txt');
  }
  if (f.kind === 'folder') return wm.open('explorer', { path: dirname(f.path) });
  if (f.kind === 'text') return wm.open('notepad', { file: f });
  if (f.kind === 'image' || f.kind === 'pdf') return wm.open('viewer', { file: f });
  if (f.kind === 'audio') return wm.open('media', { file: f });
  return wm.open('notepad', { file: f });
}

export function renderNotes() {
  let box = document.getElementById('desknotes');
  if (!box) {
    box = document.createElement('div');
    box.id = 'desknotes';
    document.getElementById('desktop').appendChild(box);
  }
  box.innerHTML = '';

  const ep = !!(store.state && store.state.epilogueActive);
  const morningNote = !ep && store.world && store.world.morningNote;
  if (morningNote) {
    const foldKey = `hifuu_mnote_${store.day()}`;
    const isFolded = localStorage.getItem(foldKey) === '1';
    const mn = document.createElement('div');
    mn.className = 'dnote morning' + (isFolded ? ' folded' : '');
    mn.title = isFolded ? '点击展开晨间便条' : '点击折叠便条';
    mn.innerHTML = `<div class="mn-head"><span>${escapeHtml((store.world.date || '').slice(5))}</span><i>${isFolded ? '展开' : '折叠'}</i></div><div class="mn-body">${escapeHtml(morningNote)}</div>`;
    mn.addEventListener('click', () => {
      const next = !mn.classList.contains('folded');
      mn.classList.toggle('folded', next);
      mn.querySelector('i').textContent = next ? '展开' : '折叠';
      mn.title = next ? '点击展开晨间便条' : '点击折叠便条';
      try { localStorage.setItem(foldKey, next ? '1' : '0'); } catch (e) {}
    });
    box.appendChild(mn);
  }

  const notes = (store.state && store.state.notes) || [];
  const fogOn = fogControllerRef && fogControllerRef.isActive();

  notes.slice(0, 3).forEach((t, i) => {
    const n = document.createElement('div');
    n.className = 'dnote' + (fogOn && /她存在/.test(t) ? ' blurred' : '');
    const display = (fogOn && /她存在/.test(t)) ? '＿＿存在。' : t;
    n.innerHTML = `${escapeHtml(display).replace(/\n/g, '<br>')}<small>${escapeHtml((store.state.clock || '').slice(0, 10))}</small>`;
    n.addEventListener('click', () => {
      if (fogControllerRef && fogControllerRef.isActive()) {
        fogControllerRef.anchor('便签');
        return;
      }
      wm.open('notes', { i });
    });
    box.appendChild(n);
  });
}

function nextFreeCell(occupied, maxRows) {
  for (let col = 0; col < 20; col++) {
    for (let row = 0; row < maxRows; row++) {
      const k = `${col},${row}`;
      if (!occupied.has(k)) {
        occupied.add(k);
        return { col, row };
      }
    }
  }
  return { col: 0, row: 0 };
}

function activateItem(it) {
  if (!it) return;
  if (it.file) openFile(it.file);
  else wm.open(it.app, it.arg);
}

export function renderDesktop() {
  const box = document.getElementById('icons');
  if (!box || !store.world || !store.state) return;

  const files = (store.world.files || []).filter(f => f.path.startsWith('桌面/'));
  const icons = [];

  const isBadEp = store.state.epilogueActive && store.state.ending === 'E-BAD';
  if (isBadEp) {
    if (store.state.ritual && store.state.ritual.choice === 'stay') {
      // 交换线：灰白桌面几乎空无一物
    } else {
      icons.push({ key: 'club', name: '秘封俱乐部', icon: 'folder', app: 'explorer', arg: { path: 'C:/我的文档/秘封俱乐部' } });
    }
  } else {
    icons.push({ key: 'mycomputer', name: '我的电脑', icon: 'computer', app: 'explorer', arg: { path: '我的电脑', root: true } });
    icons.push({ key: 'mydocs', name: '我的文档', icon: 'folder', app: 'explorer', arg: { path: 'C:/我的文档' } });
    const trashN = (store.world.trash || []).length;
    icons.push({ key: 'trash', name: '回收站' + (trashN ? ` (${trashN})` : ''), icon: 'recycle', app: 'explorer', arg: { path: '回收站' } });
    if (store.day() >= 1) {
      const im = store.world.im;
      const imNew = im && (
        (im.segments || []).some(s => s.isNew && !s.seen) ||
        (im.segments || []).some(s => s.epilogue && !s.seen)
      );
      icons.push({ key: 'im', name: '秘封通信', icon: 'im', app: 'im', arg: {}, isNew: !!imNew });
    }
    for (const f of files) {
      icons.push({
        key: f.id,
        name: f.name,
        icon: f.icon || 'text',
        file: f,
        isNew: f.day === store.day() && !store.state.read[f.id]
      });
    }
  }

  currentItems = icons;
  const fogOn = fogControllerRef && fogControllerRef.isActive();
  const prevSelKey = box.querySelector('.dicon.sel')?.dataset.key || null;

  const savedPos = loadIconPositions();
  const boxH = Math.max(200, box.clientHeight || (window.innerHeight - 52));
  const maxRows = Math.max(1, Math.floor((boxH - PAD_Y) / GRID_H));
  const occupied = new Set();

  // 先占位已有自定义坐标
  icons.forEach(it => {
    const p = savedPos[it.key];
    if (p && Number.isInteger(p.col) && Number.isInteger(p.row) && p.col >= 0 && p.row >= 0) {
      occupied.add(`${p.col},${p.row}`);
    }
  });

  box.innerHTML = '';

  for (const it of icons) {
    let cell = savedPos[it.key];
    if (!(cell && Number.isInteger(cell.col) && Number.isInteger(cell.row) && cell.col >= 0 && cell.row >= 0)) {
      cell = nextFreeCell(occupied, maxRows);
    }

    const el = document.createElement('div');
    el.className = 'dicon' + (it.isNew ? ' new' : '') + (prevSelKey === it.key ? ' sel' : '');
    el.dataset.key = it.key;
    el.style.left = (PAD_X + cell.col * GRID_W) + 'px';
    el.style.top = (PAD_Y + cell.row * GRID_H) + 'px';

    const isMerryAnchor = it.file && /别忘|hat|梦_/.test(it.file.name);
    const label = (fogOn && isMerryAnchor) ? '＿＿＿' : it.name;
    if (fogOn && isMerryAnchor) el.classList.add('faded');
    el.innerHTML = `<img src="${icon(it.icon)}" width="32" height="32" alt=""><span></span>`;
    el.querySelector('span').textContent = label;
    el.dataset.origName = it.name;

    if (it.file && store.state.read[it.file.id]) el.classList.add('read');

    el.addEventListener('click', e => {
      e.stopPropagation();
      document.querySelectorAll('.dicon.sel').forEach(x => x.classList.remove('sel'));
      el.classList.add('sel');
    });

    el.addEventListener('dblclick', () => activateItem(it));

    // Pointer 拖动管理器（取代 HTML5 DnD）
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const sx = e.clientX, sy = e.clientY;
      let dragging = false;
      let ghost = null;
      let lastTrashHover = null;

      const onMove = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!dragging && Math.hypot(dx, dy) < 5) return;
        if (!dragging) {
          dragging = true;
          el.classList.add('dragging');
          ghost = el.cloneNode(true);
          ghost.className = 'dicon drag-ghost';
          ghost.style.left = (ev.clientX - 40) + 'px';
          ghost.style.top = (ev.clientY - 30) + 'px';
          document.body.appendChild(ghost);
        }
        ghost.style.left = (ev.clientX - 40) + 'px';
        ghost.style.top = (ev.clientY - 30) + 'px';

        // 悬停回收站高亮
        const trashEl = box.querySelector('.dicon[data-key="trash"]');
        if (trashEl && it.file) {
          const r = trashEl.getBoundingClientRect();
          const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
          trashEl.classList.toggle('drop', inside);
          lastTrashHover = inside ? trashEl : null;
        }
      };

      const onUp = async ev => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (ghost) ghost.remove();
        el.classList.remove('dragging');
        if (lastTrashHover) lastTrashHover.classList.remove('drop');
        if (!dragging) return;

        // 通知仪式窗口（例如从桌面拖入 hat.svg）
        store.emit('desk:drop', { id: it.file ? it.file.id : null, key: it.key, x: ev.clientX, y: ev.clientY });

        // 落点在回收站
        const trashEl = box.querySelector('.dicon[data-key="trash"]');
        if (trashEl && it.file) {
          const r = trashEl.getBoundingClientRect();
          if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
            await store.act('trash', { id: it.file.id });
            audio.play('drop');
            overlays.toast('回收站', `「${it.file.name}」已移入回收站。`);
            renderDesktop();
            return;
          }
        }

        // 吸附网格并持久化
        const br = box.getBoundingClientRect();
        const maxCol = Math.max(0, Math.floor((br.width - PAD_X) / GRID_W) - 1);
        const curMaxRow = Math.max(0, Math.floor((br.height - PAD_Y) / GRID_H) - 1);
        const col = Math.max(0, Math.min(maxCol, Math.round((ev.clientX - br.left - PAD_X - 40) / GRID_W)));
        const row = Math.max(0, Math.min(curMaxRow, Math.round((ev.clientY - br.top - PAD_Y - 24) / GRID_H)));
        const map = loadIconPositions();
        map[it.key] = { col, row };
        saveIconPositions(map);
        el.style.left = (PAD_X + col * GRID_W) + 'px';
        el.style.top = (PAD_Y + row * GRID_H) + 'px';
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    box.appendChild(el);
  }

  renderNotes();
}

document.addEventListener('click', e => {
  if (!e.target.closest('.dicon')) {
    document.querySelectorAll('.dicon.sel').forEach(x => x.classList.remove('sel'));
  }
});

// 桌面键盘导航（方向键移动选中、Enter 打开、Delete 移入回收站）
document.addEventListener('keydown', async e => {
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (document.querySelector('.dlg-wrap') || !document.getElementById('overlay').classList.contains('hidden')) return;
  const topWin = wm.list.find(w => !w.closed && !w.min && !w.el.classList.contains('inactive'));
  if (topWin) return;

  const box = document.getElementById('icons');
  if (!box) return;
  const els = Array.from(box.querySelectorAll('.dicon'));
  if (!els.length) return;
  const curIdx = els.findIndex(x => x.classList.contains('sel'));

  if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    let next = curIdx < 0 ? 0 : curIdx;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (curIdx + 1) % els.length;
    else next = (curIdx <= 0 ? els.length - 1 : curIdx - 1);
    els.forEach(x => x.classList.remove('sel'));
    els[next].classList.add('sel');
    audio.play('select');
    return;
  }

  if (e.key === 'Enter' && curIdx >= 0) {
    const key = els[curIdx].dataset.key;
    const it = currentItems.find(x => x.key === key);
    if (it) activateItem(it);
    return;
  }

  if (e.key === 'Delete' && curIdx >= 0) {
    const key = els[curIdx].dataset.key;
    const it = currentItems.find(x => x.key === key);
    if (it && it.file) {
      await store.act('trash', { id: it.file.id });
      audio.play('drop');
      overlays.toast('回收站', `「${it.file.name}」已移入回收站。`);
      renderDesktop();
    }
  }
});
