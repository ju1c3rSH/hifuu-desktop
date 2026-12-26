/* 认知遗忘发作（按时间触发：入日 90s 首次，之后 150–240s 随机，每天最多 2 次） */
import { store } from '../core/store.js';
import { clock } from '../core/clock.js';
import { audio } from '../ui/audio.js';
import { overlays } from '../ui/overlays.js';
import { renderDesktop } from '../ui/desktop.js';

let active = false;
let paused = false;
let fogTimer = null;
let pulseTimer = null;
let todayCount = 0;
let lastDay = -1;

function clearFogTimer() {
  clearTimeout(fogTimer);
  fogTimer = null;
}

function scheduleNextFog(isFirst) {
  clearFogTimer();
  if (paused) return;
  const d = store.day();
  if (d < 4 || (store.state && store.state.epilogueActive)) return;
  if (todayCount >= 2) return;
  const waitMs = isFirst ? 90000 : (150000 + Math.floor(Math.random() * 90000));
  fogTimer = setTimeout(() => {
    fogTimer = null;
    if (!paused && !active && store.day() >= 4 && !(store.state && store.state.epilogueActive) && todayCount < 2) {
      fogController.trigger();
    }
  }, waitMs);
}

function schedulePulse() {
  clearTimeout(pulseTimer);
  if (paused) return;
  const d = store.day();
  if (d < 8 || (store.state && store.state.epilogueActive)) return;
  const intervalMs = Math.max(4800, 14000 - (d - 8) * 1800);
  pulseTimer = setTimeout(() => {
    if (!paused && !active && store.day() >= 8 && !(store.state && store.state.epilogueActive)) {
      audio.play('pulse');
    }
    schedulePulse();
  }, intervalMs);
}

export const fogController = {
  isActive() { return active; },
  isPaused() { return paused; },

  setPaused(on) {
    paused = !!on;
    if (paused) {
      clearFogTimer();
      clearTimeout(pulseTimer);
      if (active) this.clear(false);
    } else {
      scheduleNextFog(true);
      schedulePulse();
    }
  },

  init() {
    lastDay = store.day();
    todayCount = 0;
    scheduleNextFog(true);
    schedulePulse();

    store.on('day', () => {
      lastDay = store.day();
      todayCount = 0;
      if (active) this.clear(false);
      scheduleNextFog(true);
      schedulePulse();
    });

    store.on('update', ({ type } = {}) => {
      if (type === 'reset') {
        todayCount = 0;
        lastDay = 0;
        clearFogTimer();
        clearTimeout(pulseTimer);
        this.clear(false);
      }
    });
  },

  trigger() {
    if (active) return;
    if (store.day() !== lastDay) {
      lastDay = store.day();
      todayCount = 0;
    }
    if (todayCount >= 2) return;
    todayCount++;
    active = true;
    const d = store.day();
    const fogEl = document.getElementById('fog');
    if (fogEl) fogEl.classList.add('on');
    document.getElementById('desktop')?.classList.add('fog-active');

    if (d >= 6) {
      audio.setDissociated(true);
      clock.setDrift(13);
    } else {
      audio.ding(0.45);
      overlays.toast('系统', '显示设置已短暂重置。');
    }

    store.emit('fog', true);
    renderDesktop();
  },

  anchor(source) {
    if (!active) return;
    this.clear(true, source);
  },

  clear(recordFlag = true) {
    const wasActive = active;
    active = false;
    audio.setDissociated(false);
    clock.setDrift(0);
    const fogEl = document.getElementById('fog');
    if (fogEl) fogEl.classList.remove('on');
    document.getElementById('desktop')?.classList.remove('fog-active');
    store.emit('fog', false);
    renderDesktop();
    if (recordFlag && wasActive) {
      store.act('flag', { key: 'reanchored' });
      audio.ding(0.6);
      if (todayCount < 2) scheduleNextFog(false);
    }
  }
};
