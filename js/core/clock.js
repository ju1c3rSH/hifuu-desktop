/* 任务栏时钟服务（含莲子报时偏置与 03:17 凝滞） */
import { store } from './store.js';

let clockBase = Date.now();
let loadedAt = Date.now();
let clockOverride = null;
let driftMinutes = 0;
let timer = null;

export const clock = {
  sync() {
    if (!store.state || !store.state.clock) return;
    const [date, time] = store.state.clock.split(' ');
    const [y, mo, d] = date.split('/').map(Number);
    const [h, mi] = time.split(':').map(Number);
    clockBase = new Date(y, mo - 1, d, h, mi).getTime();
    loadedAt = Date.now();
    this.tick();
  },

  setOverride(dateObj) {
    clockOverride = dateObj ? dateObj.getTime() : null;
    this.tick();
  },

  setDrift(mins) {
    driftMinutes = Number(mins) || 0;
    this.tick();
  },

  tick() {
    const el = document.getElementById('clock');
    if (!el) return;
    const ms = clockOverride != null
      ? clockOverride
      : clockBase + (Date.now() - loadedAt) + driftMinutes * 60000;
    const d = new Date(ms);
    const h = d.getHours();
    const hh = String(h).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    el.textContent = hh + ':' + mm;
    el.title = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${hh}:${mm}`;
    const desk = document.getElementById('desktop');
    if (desk) {
      desk.dataset.hourBand = (h <= 5 || h >= 22) ? 'night' : (h === 6 || h === 7 ? 'dawn' : 'day');
    }
  },

  start() {
    if (timer) return;
    this.sync();
    timer = setInterval(() => this.tick(), 1000);
    store.on('sync', () => this.sync());
    store.on('update', () => {
      if (store.state && store.state.epilogueActive) this.sync();
    });
  }
};
