/* 启动流程、开始菜单、全局接线 */
(function () {
  const boot = document.getElementById('boot');
  const bios = document.getElementById('bios');
  const winlogo = document.getElementById('winlogo');
  const login = document.getElementById('login');
  const desktop = document.getElementById('desktop');
  const startmenu = document.getElementById('startmenu');
  const startBtn = document.getElementById('start-btn');

  let skipped = false;

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function bootSeq() {
    await sleep(1500);
    if (skipped) return enter();
    bios.classList.add('hidden');
    winlogo.classList.add('on');
    await sleep(1700);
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
    window.Audio && Audio.play('startup');
  }

  boot.addEventListener('click', () => {
    if (desktop.classList.contains('hidden') && !login.classList.contains('on')) {
      skipped = true;
      enter();
    }
  });
  login.addEventListener('click', () => enter());

  /* 开始菜单 */
  function toggleMenu(force) {
    const open = force != null ? force : startmenu.classList.contains('hidden');
    startmenu.classList.toggle('hidden', !open);
    startBtn.classList.toggle('on', open);
  }
  startBtn.addEventListener('click', e => { e.stopPropagation(); toggleMenu(); });
  document.addEventListener('click', e => {
    if (!e.target.closest('#startmenu') && !e.target.closest('#start-btn')) toggleMenu(false);
  });

  startmenu.querySelectorAll('.sm-item').forEach(item => {
    item.addEventListener('click', () => {
      const act = item.dataset.act;
      toggleMenu(false);
      window.Audio && Audio.play('click');
      switch (act) {
        case 'explorer': HU.open('explorer', { path: '我的电脑' }); break;
        case 'explorer-pics': HU.open('explorer', { path: 'C:/我的图片' }); break;
        case 'explorer-club': HU.open('explorer', { path: 'C:/我的文档/秘封俱乐部' }); break;
        case 'explorer-trash': HU.open('explorer', { path: '回收站' }); break;
        case 'mail': HU.open('mail', {}); break;
        case 'browser': HU.open('browser', {}); break;
        case 'notepad': HU.open('notepad', { file: null }); break;
        case 'cmd': HU.open('cmd', {}); break;
        case 'log': HU.open('log', {}); break;
        case 'system': HU.open('system', {}); break;
        case 'nextday': nextDay(); break;
        case 'shutdown': shutdown(); break;
      }
    });
  });

  async function nextDay() {
    if (HU.day() >= 13) { HU.open('ritual', {}); return; }
    const ok = await HU.dialog({
      title: '结束这一天',
      text: `现在是 ${HU.state.clock}。\n\n关掉屏幕，明天还会有新的东西出现在桌面上。`,
      buttons: [{ label: '结束这一天', value: true }, { label: '取消', value: false }]
    });
    if (ok) HU.nextDay();
  }

  async function shutdown() {
    const day = HU.day();
    const label = day >= 13 ? '进入 03:17' : '结束这一天';
    const ok = await HU.dialog({
      title: '关闭计算机',
      text: day >= 13
        ? '今天是 12/13。\n\n03:17 就在今晚。'
        : `现在是 ${HU.state.clock}。\n\n要结束这一天吗？明天还会有新的东西出现在桌面上。`,
      buttons: [{ label: label, value: 'yes' }, { label: '取消', value: false }]
    });
    if (!ok) return;
    if (day >= 13) HU.open('ritual', {});
    else HU.nextDay();
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') toggleMenu(false);
  });

  /* 双击任务栏时钟：显示日期 */
  document.getElementById('clock').addEventListener('dblclick', () => {
    HU.toast('日期和时间', HU.state.clock + '　（系统时间一直很准）');
  });

  /* 初始化 */
  window.addEventListener('DOMContentLoaded', async () => {
    const q = new URLSearchParams(location.search);
    if (q.has('fast')) { skipped = true; enter(); } else bootSeq();
    await HU.init();
    HU.renderDesktop();
    HU.emit('day');
    if (HU.world.notices && HU.world.notices.length) {
      setTimeout(() => HU.world.notices.forEach(n => HU.notify(n.title, n.text, n.sound)), 900);
    }
    const unread = HU.world.unread || 0;
    if (unread) setTimeout(() => HU.notify('Outlook Express', `收件箱中有 ${unread} 封未读邮件。`, 'notify'), 2200);
    // 首次进入的提示
    const dev = Number(q.get('dev') || 0);
    for (let i = 0; i < dev; i++) await HU.act('day.advance');
    if (dev) HU.renderDesktop();
    (q.get('open') || '').split(',').filter(Boolean).forEach(id => HU.open(id, {}));
    if (q.get('url')) HU.open('browser', { url: q.get('url') });
    const of = q.get('openfile');
    if (of) {
      const f = HU.world.files.concat(HU.world.trash).find(x => x.id === of);
      if (f) HU.openFile(f);
    }
    if (HU.day() === 0 && !localStorage.getItem('hifuu_seen')) {
      localStorage.setItem('hifuu_seen', '1');
      setTimeout(() => HU.toast('提示', '双击桌面图标打开。先读「别忘.txt」。'), 3000);
    }
  });
})();
