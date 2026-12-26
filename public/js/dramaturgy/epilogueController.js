/* 结局后持久化桌面控制器（含晨光桌面 6 秒后梅莉新消息提醒） */
import { store } from '../core/store.js';
import { clock } from '../core/clock.js';
import { audio } from '../ui/audio.js';
import { wm } from '../ui/wm.js';
import { renderDesktop } from '../ui/desktop.js';
import { overlays } from '../ui/overlays.js';

let epImTimer = null;

export const epilogueController = {
  clearTimers() {
    clearTimeout(epImTimer);
    epImTimer = null;
  },

  apply(endingResult) {
    this.clearTimers();
    const st = store.state;
    const desk = document.getElementById('desktop');
    const startBtn = document.getElementById('start-btn');
    const trayVol = document.querySelector('#tray .tray-ico');

    if (!st || !st.epilogueActive) {
      desk?.classList.remove('ep-classic', 'ep-morning', 'ep-empty');
      startBtn?.classList.remove('hidden');
      trayVol?.classList.remove('hidden');
      return;
    }

    desk.classList.remove('night', 'ep-classic', 'ep-morning', 'ep-empty');
    const isStay = st.ending === 'E-BAD' && st.ritual && st.ritual.choice === 'stay';

    if (isStay) {
      desk.classList.add('ep-classic');
      startBtn?.classList.add('hidden');
      trayVol?.classList.add('hidden');
      document.getElementById('quicklaunch')?.classList.add('hidden');
      document.getElementById('day-btn')?.classList.add('hidden');
      document.getElementById('vol-panel')?.classList.add('hidden');
      document.getElementById('clock-pop')?.classList.add('hidden');
      audio.music(null, { fade: 400 });
      audio.ambience(null, { fade: 400 });
      audio.bed(null);
      clock.setOverride(new Date(2026, 11, 14, 3, 17, 0));
      wm.closeAll();
      renderDesktop();
      setTimeout(() => wm.open('notepad', { file: null }), 150);
      return;
    }

    if (st.ending === 'E-BAD') {
      desk.classList.add('ep-empty');
      trayVol?.classList.remove('hidden');
      audio.ambience(null, { fade: 400 });
      audio.bed('hum');
      clock.sync();
      wm.closeAll();
      renderDesktop();
      overlays.toast('磁盘清理', '已释放空间 3.17 GB。');
      return;
    }

    // E-NORMAL / E-GOOD / E-TRUTH：晨光桌面
    desk.classList.add('ep-morning');
    startBtn?.classList.remove('hidden');
    trayVol?.classList.remove('hidden');
    audio.ambience(null, { fade: 600 });
    audio.bed('hum');
    clock.setOverride(null);
    clock.sync();
    wm.closeAll();
    renderDesktop();

    if (endingResult && endingResult.epilogue) {
      overlays.toast(endingResult.tier || '06:40', endingResult.epilogue);
    }

    // 进入晨光尾声 6 秒后弹 IM 新消息提醒（每会话/结局只提醒一次）
    const dedupKey = `hifuu_ep_im_${st.sid}_${st.ending}`;
    const hasSent = Array.isArray(st.imSent) && st.imSent.length > 0;
    const msgCount = (st.ending === 'E-TRUTH' && hasSent) ? 2 : 1;
    if (!sessionStorage.getItem(dedupKey)) {
      epImTimer = setTimeout(() => {
        epImTimer = null;
        if (!store.state || !store.state.epilogueActive) return;
        sessionStorage.setItem(dedupKey, '1');
        overlays.notify('秘封通信', `梅莉 发来 ${msgCount} 条消息`, 'notify', { open: 'im' });
        const imIcon = document.querySelector('.dicon[data-key="im"]');
        if (imIcon) imIcon.classList.add('new');
        wm.flash('im');
      }, 6000);
    }
  }
};
