/* 入口、开机序列、开始菜单、托盘面板、统一仪式进场与模块装配 */
import { store } from './core/store.js';
import { clock } from './core/clock.js';
import { audio } from './ui/audio.js';
import { overlays, setOverlayWm } from './ui/overlays.js';
import { wm } from './ui/wm.js';
import { icon } from './ui/icons.js';
import { openFile, renderDesktop, setFogController } from './ui/desktop.js';
import { initContextMenu } from './ui/contextMenu.js';
import { fogController } from './dramaturgy/fogController.js';
import { epilogueController } from './dramaturgy/epilogueController.js';
import { initVnMode } from './engine/vnBootstrap.js';

import { explorerApp } from './apps/explorer.js';
import { notepadApp } from './apps/notepad.js';
import { viewerApp } from './apps/viewer.js';
import { mediaApp } from './apps/media.js';
import { mailApp } from './apps/mail.js';
import { imApp } from './apps/im.js';
import { browserApp } from './apps/browser.js';
import { logApp } from './apps/log.js';
import { cmdApp } from './apps/cmd.js';
import { notesApp } from './apps/notes.js';
import { systemApp } from './apps/system.js';
import { ritualApp } from './apps/ritual.js';

[
  explorerApp, notepadApp, viewerApp, mediaApp, mailApp, imApp,
  browserApp, logApp, cmdApp, notesApp, systemApp, ritualApp
].forEach(app => { store.apps[app.id] = app; });

setFogController(fogController);
setOverlayWm(wm);

const boot = document.getElementById('boot');
const bios = document.getElementById('bios');
const winlogo = document.getElementById('winlogo');
const login = document.getElementById('login');
const desktop = document.getElementById('desktop');
const startmenu = document.getElementById('startmenu');
const startBtn = document.getElementById('start-btn');
const quickLaunch = document.getElementById('quicklaunch');
const dayBtn = document.getElementById('day-btn');
const volPanel = document.getElementById('vol-panel');
const clockPop = document.getElementById('clock-pop');
const volBtn = document.querySelector('#tray .tray-ico');
const clockEl = document.getElementById('clock');

let skipped = false;
let enteringRitual = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function syncAudioForWorld() {
  if (!store.state || !store.world) return;
  if (store.state.epilogueActive) return;
  if (wm.find('ritual')) return;
  audio.bed('hum');
  if (store.world.ambience === 'rain') {
    audio.ambience('rain', { volume: 0.35, fade: 900 });
  } else {
    audio.ambience(null, { fade: 900 });
  }
}

async function bootSeq() {
  await sleep(1400);
  if (skipped) return enter();
  bios.classList.add('hidden');
  winlogo.classList.add('on');
  await sleep(1500);
  if (skipped) return enter();
  winlogo.classList.remove('on');
  login.classList.add('on');
}

function enter() {
  bios.classList.add('hidden');
  winlogo.classList.remove('on');
  login.classList.remove('on');
  boot.classList.add('hidden');
  desktop.classList.remove('hidden');
  audio.play('startup');
  syncAudioForWorld();
}

boot.addEventListener('click', () => {
  if (desktop.classList.contains('hidden') && !login.classList.contains('on')) {
    skipped = true;
    enter();
  }
});
login.addEventListener('click', () => enter());

function closePopovers() {
  startmenu.classList.add('hidden');
  startBtn.classList.remove('on');
  volPanel?.classList.add('hidden');
  clockPop?.classList.add('hidden');
}

function toggleMenu(force) {
  const open = force != null ? force : startmenu.classList.contains('hidden');
  if (open) {
    volPanel?.classList.add('hidden');
    clockPop?.classList.add('hidden');
  }
  startmenu.classList.toggle('hidden', !open);
  startBtn.classList.toggle('on', open);
}
startBtn.addEventListener('click', e => { e.stopPropagation(); toggleMenu(); });

document.addEventListener('click', e => {
  if (!e.target.closest('#startmenu') && !e.target.closest('#start-btn')) {
    startmenu.classList.add('hidden');
    startBtn.classList.remove('on');
  }
  if (!e.target.closest('#vol-panel') && !e.target.closest('#tray .tray-ico')) {
    volPanel?.classList.add('hidden');
  }
  if (!e.target.closest('#clock-pop') && !e.target.closest('#clock')) {
    clockPop?.classList.add('hidden');
  }
});

// Esc 只关最上层对话框、右键菜单与浮层，不关普通窗口
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const dlgs = document.querySelectorAll('.dlg-wrap');
  if (dlgs.length) {
    const top = dlgs[dlgs.length - 1];
    if (typeof top._cancel === 'function') top._cancel();
    else top.remove();
    return;
  }
  const ctxMenu = document.querySelector('.ctx');
  if (ctxMenu) { ctxMenu.remove(); return; }
  closePopovers();
});

async function enterRitual() {
  if (enteringRitual) return;
  if (store.state && store.state.epilogueActive) return;
  if (wm.find('ritual')) {
    wm.focus(wm.find('ritual'));
    return;
  }
  enteringRitual = true;
  closePopovers();
  wm.closeAll();
  audio.ambience(null, { fade: 400 });
  audio.bed('cave');

  const startMs = new Date(2026, 11, 13, 23, 44, 0).getTime();
  const endMs = new Date(2026, 11, 14, 3, 17, 0).getTime();
  const totalMin = Math.round((endMs - startMs) / 60000); // 213 分钟
  const durMs = 4000;
  const t0 = performance.now();

  const ff = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / durMs);
    const curMin = Math.round(totalMin * k);
    clock.setOverride(new Date(startMs + curMin * 60000));
    if (k >= 1) clearInterval(ff);
  }, 40);

  try {
    await overlays.interlude([
      { text: '<span class="dim">2026/12/13</span>', delay: 800 },
      { text: '<span class="il-hand" style="display:block;margin-top:26px">十八点零二分之后，我没有再看表。</span>' }
    ], { lineDelay: 900, endHold: 2200, music: null, skippable: false });
  } finally {
    clearInterval(ff);
    clock.setOverride(new Date(endMs));
  }

  const win = wm.open('ritual', {});
  if (win && win.el.dataset.max !== '1') {
    wm.toggleMax(win);
  }
  enteringRitual = false;
}

function countTodayUnread() {
  const d = store.day();
  const unreadFiles = (store.world.files || []).filter(f => f.day === d && !store.state.read[f.id]).length;
  const unreadMails = (store.world.mails || []).filter(m => m.day === d && !m.read).length;
  const imSegs = (store.world.im && store.world.im.segments) || [];
  const unreadIm = imSegs.filter(s => s.isNew && !s.seen).length;
  return unreadFiles + unreadMails + unreadIm;
}

function countTodaySent() {
  const d = store.day();
  const mails = (store.state.sentMails || []).filter(m => m.day === d).length;
  const ims = (store.state.imSent || []).filter(m => m.day === d).length;
  return mails + ims;
}

async function handleNextDay({ skipConfirm = false } = {}) {
  closePopovers();
  if (store.state && store.state.epilogueActive) {
    overlays.toast('系统', '这一夜已经结束了。可以从「控制面板 → 关于本机」开始新的周目。');
    return;
  }
  if (store.day() >= 13) {
    await enterRitual();
    return;
  }
  if (!skipConfirm) {
    const unreadN = countTodayUnread();
    const extraLine = unreadN > 0 ? `\n\n还有 ${unreadN} 个今天出现的项目没有打开。` : '';
    const ok = await overlays.dialog({
      title: '结束今天，进入明天',
      text: `现在是 ${store.state.clock}。\n\n关掉屏幕，明天还会有新的东西出现在桌面上。${extraLine}`,
      buttons: [{ label: '结束今天', value: true }, { label: '取消', value: false }]
    });
    if (!ok) return;
  }

  const curDate = (store.state.clock || '').slice(0, 10);
  const il = store.world.interlude || { stamp: '23:59', lines: ['你关掉了屏幕。'] };
  const sentN = countTodaySent();
  const lines = [
    { text: `<span class="dim">${curDate} ${il.stamp}</span>` },
    ...(il.lines || []).map((t, i) => ({
      text: `<span class="il-hand" style="display:block;margin-top:${i === 0 ? 26 : 10}px">${t}</span>`
    }))
  ];
  if (sentN > 0) {
    lines.push({
      text: `<span class="il-hand dim-hand" style="display:block;margin-top:20px">你今天给她写了 ${sentN} 句话。都没有送到。</span>`
    });
  }

  await overlays.interlude(lines, { lineDelay: 1100, endHold: 1800, music: 'gymnopedie2', skippable: true });

  const j = await store.act('day.advance');
  if (j.ok) {
    clock.sync();
    renderDesktop();
    syncAudioForWorld();
    (store.world.notices || []).forEach(n =>
      overlays.notify(n.title, n.text, n.sound, n.open ? { open: n.open, arg: n.arg } : {})
    );
    const imSegNew = store.world.im && (store.world.im.segments || []).some(s => s.isNew && !s.seen);
    if (imSegNew) wm.flash('im');
    store.emit('day');
  }
}

async function handleShutdown() {
  closePopovers();
  if (store.state && store.state.epilogueActive) {
    wm.open('system', {});
    return;
  }
  const day = store.day();
  const label = day >= 13 ? '前往 03:17 石室' : '结束今天，进入明天';
  const ok = await overlays.dialog({
    title: '关闭计算机',
    text: day >= 13
      ? '今天是 12/13。\n\n03:17 就在今晚。'
      : `现在是 ${store.state.clock}。\n\n要结束今天，直接进入明天吗？`,
    buttons: [{ label, value: 'yes' }, { label: '取消', value: false }]
  });
  if (!ok) return;
  if (day >= 13) await enterRitual();
  else handleNextDay({ skipConfirm: true });
}

startmenu.querySelectorAll('.sm-item').forEach(item => {
  item.addEventListener('click', () => {
    const act = item.dataset.act;
    toggleMenu(false);
    audio.play('click');
    switch (act) {
      case 'explorer': wm.open('explorer', { path: '我的电脑' }); break;
      case 'explorer-pics': wm.open('explorer', { path: 'C:/我的图片' }); break;
      case 'explorer-club': wm.open('explorer', { path: 'C:/我的文档/秘封俱乐部' }); break;
      case 'explorer-trash': wm.open('explorer', { path: '回收站' }); break;
      case 'mail': wm.open('mail', {}); break;
      case 'im': wm.open('im', {}); break;
      case 'browser': wm.open('browser', {}); break;
      case 'notepad': wm.open('notepad', { file: null }); break;
      case 'cmd': wm.open('cmd', {}); break;
      case 'log': wm.open('log', {}); break;
      case 'system': wm.open('system', {}); break;
      case 'nextday': handleNextDay(); break;
      case 'shutdown': handleShutdown(); break;
    }
  });
});

function syncTaskbarControls() {
  if (!store.state || !store.world) return;
  const st = store.state;
  const isEp = !!st.epilogueActive;
  const isStay = isEp && st.ending === 'E-BAD' && st.ritual && st.ritual.choice === 'stay';

  if (quickLaunch) {
    quickLaunch.classList.toggle('hidden', isStay);
    if (!isStay) {
      const unreadMail = store.world.unread || 0;
      const im = store.world.im;
      const imBadge = im && (
        (im.segments || []).some(s => s.isNew && !s.seen) ||
        (im.segments || []).some(s => s.epilogue && !s.seen)
      );
      const items = [
        { app: 'mail', icon: 'mail', label: '邮件', badge: unreadMail > 0 ? String(unreadMail) : '', title: `Outlook Express${unreadMail ? `（${unreadMail} 封未读）` : ''}` }
      ];
      if (store.day() >= 1 && !(isEp && st.ending === 'E-BAD')) {
        items.push({ app: 'im', icon: 'im', label: '通信', badge: imBadge ? '新' : '', title: '秘封通信' });
      }
      items.push(
        { app: 'browser', icon: 'ie', label: '网页', badge: '', title: 'Internet Explorer' },
        { app: 'log', icon: 'log', label: '日志', badge: '', title: `观测日志（异常线索 ${st.evCount || 0}/5）` },
        { app: 'cmd', icon: 'cmd', label: '命令行', badge: '', title: '命令提示符' }
      );
      quickLaunch.innerHTML = items.map(it =>
        `<button class="ql-btn" data-ql="${it.app}" title="${it.title}">
          <img src="${icon(it.icon)}" width="15" height="15" alt="">
          <span>${it.label}</span>
          ${it.badge ? `<i class="ql-badge">${it.badge}</i>` : ''}
        </button>`
      ).join('');
      quickLaunch.querySelectorAll('.ql-btn').forEach(b => {
        b.addEventListener('click', () => {
          audio.play('click');
          wm.open(b.dataset.ql, {});
        });
      });
    }
  }

  if (dayBtn) {
    dayBtn.classList.toggle('hidden', isEp);
    if (!isEp) {
      const isLast = store.day() >= 13;
      const unreadN = countTodayUnread();
      dayBtn.textContent = isLast ? '前往 03:17 石室' : '结束今天，进入明天';
      dayBtn.classList.toggle('urgent', isLast);
      dayBtn.title = isLast
        ? '12/13 今晚 03:17'
        : `${store.world.date || ''}${unreadN > 0 ? ` · 还有 ${unreadN} 个今日项目未打开` : ''}`;
    }
  }
}

dayBtn?.addEventListener('click', () => handleNextDay());

store.on('request:nextday', handleNextDay);
store.on('request:ritual', enterRitual);
store.on('toast', ({ title, text }) => overlays.toast(title, text));
function syncOwnerUi() {
  const o = store.owner();
  if (desktop) desktop.dataset.owner = o.id || 'renko';
  const loginName = document.querySelector('#login .uname');
  if (loginName) loginName.textContent = o.loginName || '宇佐见';
  const loginAv = document.querySelector('#login .avatar span');
  if (loginAv) loginAv.textContent = o.avatarChar || '宇';
  const loginBarRight = document.querySelector('#login .login-bar .right');
  if (loginBarRight) loginBarRight.innerHTML = `登录到 &nbsp;${o.computerName || 'USAMI-PC'}`;
  const smName = document.querySelector('#startmenu .sm-name');
  if (smName) smName.textContent = o.loginName || '宇佐见';
  const smAv = document.querySelector('#startmenu .sm-avatar');
  if (smAv) smAv.textContent = o.avatarChar || '宇';
}

store.on('update', ({ type } = {}) => {
  if (type === 'read' || type === 'im.seen' || type === 'mail.read' || type === 'desktop.setOwner') {
    syncOwnerUi();
    renderDesktop();
  }
  syncTaskbarControls();
});

// 托盘音量面板
function syncVolUi() {
  if (!volPanel) return;
  const c = audio.getConfig();
  volPanel.querySelectorAll('input[type="range"]').forEach(r => {
    r.value = String(c[r.dataset.ch] ?? 0.7);
  });
  const chk = volPanel.querySelector('#vp-muted');
  if (chk) chk.checked = !!c.muted;
  volBtn?.classList.toggle('muted', !!c.muted);
}

if (volBtn && volPanel) {
  syncVolUi();
  volBtn.addEventListener('click', e => {
    e.stopPropagation();
    const open = volPanel.classList.contains('hidden');
    closePopovers();
    if (open) {
      syncVolUi();
      volPanel.classList.remove('hidden');
    }
  });
  volPanel.querySelectorAll('input[type="range"]').forEach(r => {
    r.addEventListener('input', () => {
      audio.setVolume(r.dataset.ch, parseFloat(r.value));
    });
  });
  volPanel.querySelector('#vp-muted')?.addEventListener('change', e => {
    audio.setMuted(e.target.checked);
    volBtn.classList.toggle('muted', e.target.checked);
  });
}

// 任务栏时钟快捷浮层（直观提供「结束这一天」/「进入 03:17」入口）
if (clockEl && clockPop) {
  const wd = ['日', '一', '二', '三', '四', '五', '六'];
  clockEl.addEventListener('click', e => {
    e.stopPropagation();
    const open = clockPop.classList.contains('hidden');
    closePopovers();
    if (!open || !store.state) return;
    const dStr = (store.state.clock || '').slice(0, 10);
    const [y, m, d] = dStr.split('/').map(Number);
    const w = new Date(y, m - 1, d).getDay();
    clockPop.querySelector('.cp-date').textContent = `${dStr}　星期${wd[w]}`;
    clockPop.querySelector('.cp-time').textContent = clockEl.textContent;
    const btn = clockPop.querySelector('.cp-btn');
    if (store.state.epilogueActive) {
      btn.classList.add('hidden');
    } else {
      btn.classList.remove('hidden');
      btn.textContent = store.day() >= 13 ? '前往 03:17 石室' : '结束今天，进入明天';
    }
    clockPop.classList.remove('hidden');
  });
  clockPop.querySelector('.cp-btn')?.addEventListener('click', () => {
    clockPop.classList.add('hidden');
    handleNextDay();
  });
}

function updateLoginUnread() {
  const stat = document.querySelector('#login .ustat');
  if (!stat || !store.world) return;
  const n = store.world.unread || 0;
  stat.textContent = n > 0 ? `${n} 封未读邮件` : '';
}

window.addEventListener('DOMContentLoaded', async () => {
  const q = new URLSearchParams(location.search);
  const directDesktop = q.get('mode') === 'desktop' || q.has('fast') || q.has('open') || q.has('openfile') || q.has('url') || q.has('dev');

  await store.init();
  const reqOwner = q.get('owner');
  if (reqOwner && (reqOwner === 'renko' || reqOwner === 'usami') && store.owner().id !== reqOwner) {
    await store.act('desktop.setOwner', { owner: reqOwner });
  }
  syncOwnerUi();
  updateLoginUnread();

  window.__HIFUU_DESKTOP__ = {
    getOwner: () => store.owner(),
    async setOwner(owner) {
      const res = await store.act('desktop.setOwner', { owner });
      if (res && res.ok) {
        wm.closeAll();
        clock.sync();
        syncOwnerUi();
        renderDesktop();
        syncTaskbarControls();
        store.emit('day');
      }
      return res;
    }
  };
  clock.start();
  fogController.init();
  initContextMenu({ onRenderDesktop: renderDesktop });

  if (!directDesktop) {
    // 提前初始化经典桌面状态与快捷栏，确保从 VN 切入时立即可用
    clock.sync();
    renderDesktop();
    syncTaskbarControls();
    epilogueController.apply();
    fogController.setPaused(true);
    boot.classList.add('hidden');
    desktop.classList.add('hidden');
    await initVnMode();
    return;
  }

  if (q.has('fast')) { skipped = true; enter(); } else bootSeq();

  const dev = Number(q.get('dev') || 0);
  for (let i = 0; i < dev; i++) await store.act('day.advance');

  clock.sync();
  renderDesktop();
  syncTaskbarControls();
  epilogueController.apply();
  syncAudioForWorld();
  store.emit('day');

  if (!store.state.epilogueActive) {
    if (store.world.notices && store.world.notices.length) {
      setTimeout(() => {
        store.world.notices.forEach(n =>
          overlays.notify(n.title, n.text, n.sound, n.open ? { open: n.open, arg: n.arg } : {})
        );
      }, 900);
    }
    const unread = store.world.unread || 0;
    if (unread) {
      setTimeout(() => overlays.notify('Outlook Express', `收件箱中有 ${unread} 封未读邮件。`, 'notify', { open: 'mail' }), 2200);
    }
  }

  (q.get('open') || '').split(',').filter(Boolean).forEach(id => wm.open(id, {}));
  if (q.get('url')) wm.open('browser', { url: q.get('url') });
  const of = q.get('openfile');
  if (of) {
    const f = store.world.files.concat(store.world.trash).find(x => x.id === of);
    if (f) openFile(f);
  }
  const hasExplicitTarget = q.has('open') || q.has('openfile') || q.has('url') || q.has('dev');
  if (store.day() === 0 && !store.state.epilogueActive && !hasExplicitTarget && !store.state.read.dont_forget) {
    const df = (store.world.files || []).find(f => f.id === 'dont_forget');
    if (df) setTimeout(() => openFile(df), 350);
  }
  if (store.day() === 0 && !localStorage.getItem('hifuu_seen')) {
    localStorage.setItem('hifuu_seen', '1');
    setTimeout(() => overlays.notify('提示', '从桌面的「别忘.txt」开始。左下角快捷栏可直达邮件与日志，右下角可推进下一天。', 'notify'), 1600);
  }
});
