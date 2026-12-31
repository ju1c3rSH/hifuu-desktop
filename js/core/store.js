/* 状态存储与 API 通信 */
const listeners = {};
let busyCount = 0;
let busyTimer = null;

function beginBusy() {
  busyCount++;
  if (busyCount === 1 && !busyTimer) {
    busyTimer = setTimeout(() => {
      busyTimer = null;
      if (busyCount > 0) document.body.classList.add('busy');
    }, 120);
  }
}

function endBusy() {
  busyCount = Math.max(0, busyCount - 1);
  if (busyCount === 0) {
    clearTimeout(busyTimer);
    busyTimer = null;
    document.body.classList.remove('busy');
  }
}

export const store = {
  state: null,
  world: null,
  apps: {},
  loadedAt: Date.now(),

  on(evt, fn) {
    (listeners[evt] = listeners[evt] || []).push(fn);
    return () => {
      listeners[evt] = (listeners[evt] || []).filter(f => f !== fn);
    };
  },

  emit(evt, data) {
    (listeners[evt] || []).slice().forEach(f => f(data));
  },

  flags() {
    return (this.state && this.state.flags) || {};
  },

  day() {
    return this.state ? this.state.day : 0;
  },

  owner() {
    return (this.world && this.world.owner) || {
      id: 'renko',
      name: '莲子',
      fullName: '宇佐见莲子',
      loginName: '宇佐见',
      avatarChar: '宇',
      account: 'usami',
      email: 'usami@kyoto-u.example',
      computerName: 'USAMI-PC',
      workgroup: 'KYOTO-U',
      homePath: 'C:\\Documents and Settings\\usami',
      imSelfName: '莲子',
      logTitle: '观测日志',
      logAuthor: '宇佐见莲子　2026.11.30—',
      availableOwners: ['renko', 'usami']
    };
  },

  async init() {
    const sb = typeof window !== 'undefined' && window.__HIFUU_STATIC_BACKEND__;
    const j = sb ? sb.getState() : await (await fetch('/api/state')).json();
    this.state = j.state;
    this.world = j.world;
    this.loadedAt = Date.now();
    this.emit('sync');
    this.emit('update');
    return j;
  },

  async act(type, payload) {
    const led = document.getElementById('led');
    if (led) {
      led.classList.add('on');
      setTimeout(() => led.classList.remove('on'), 170);
    }
    beginBusy();
    try {
      const sb = typeof window !== 'undefined' && window.__HIFUU_STATIC_BACKEND__;
      const j = sb
        ? sb.act(type, payload || {})
        : await (await fetch('/api/act', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type, payload: payload || {} })
          })).json();
      if (j.state) {
        this.state = j.state;
        this.world = j.world;
        this.emit('update', { type, result: j.result });
      }
      if (!j.ok && j.msg) {
        this.emit('toast', { title: '系统', text: j.msg });
      }
      return j;
    } finally {
      endBusy();
    }
  },

  async page(url) {
    const sb = typeof window !== 'undefined' && window.__HIFUU_STATIC_BACKEND__;
    const j = sb
      ? sb.page(url)
      : await (await fetch('/api/page?url=' + encodeURIComponent(url))).json();
    if (j.state) {
      this.state = j.state;
      this.world = j.world;
      this.emit('update', { type: 'visit' });
    }
    return j;
  }
};
