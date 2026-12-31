/* 三通道音频系统：WebAudio UI 采样 + 情境 SFX + BGM HTMLAudio + WebAudio 无缝双声部环境音循环 + 合成底噪床 + FC 8-bit 情绪语音 */
import { FcVoiceSynth } from './fcVoiceSynth.js';
const STORAGE_KEY = 'hifuu_audio';
const UI_SOUNDS = [
  'click', 'open', 'close', 'minimize', 'maximize',
  'error', 'notify', 'tick', 'glitch', 'drop', 'select', 'toggle'
];
const STORY_SFX = ['train_tunnel', 'footsteps', 'camera_shutter', 'wind_chime'];

let ctx = null;
let unlocked = false;
let preloadStarted = false;
let dissociated = false;
let duckFactor = 1;
let drone = null;
let bedState = null; // { name, src, filter, gain, dropTimer }
let ambState = null; // WebAudio 或 HTMLAudio 回退状态
let ambToken = 0;
let musicState = null; // { name, el, baseVol, fadeTimer }
const buffers = {};
const sfxLoading = {};
const ambBuffers = {};
const ambLoading = {};
const pending = { music: null, amb: null, bed: null };

function loadCfg() {
  const def = { muted: false, master: 0.85, sfx: 0.9, music: 0.65, amb: 0.7 };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (raw && typeof raw === 'object') {
      return {
        muted: !!raw.muted,
        master: clamp01(raw.master, def.master),
        sfx: clamp01(raw.sfx, def.sfx),
        music: clamp01(raw.music, def.music),
        amb: clamp01(raw.amb, def.amb)
      };
    }
  } catch (e) {}
  return def;
}

function clamp01(v, fallback = 0.7) {
  const n = Number(v);
  if (Number.isNaN(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

const cfg = loadCfg();

function saveCfg() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (e) {}
}

function ensureCtx() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    ctx = null;
  }
  return ctx;
}

function preloadSamples() {
  if (preloadStarted) return;
  preloadStarted = true;
  const c = ensureCtx();
  if (!c) return;
  UI_SOUNDS.forEach(async name => {
    try {
      const res = await fetch(`audio/ui/${name}.wav`);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      buffers[name] = await c.decodeAudioData(arr);
    } catch (e) {
      // 失败则自动回退到合成音
    }
  });
  STORY_SFX.forEach(name => {
    loadStorySfx(name);
  });
}

function loadStorySfx(name) {
  if (buffers[name]) return Promise.resolve(buffers[name]);
  if (sfxLoading[name]) return sfxLoading[name];
  const c = ensureCtx();
  if (!c) return Promise.resolve(null);
  sfxLoading[name] = (async () => {
    try {
      const res = await fetch(`audio/sfx/${name}.mp3`);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await c.decodeAudioData(arr);
      buffers[name] = decoded;
      return decoded;
    } catch (e) {
      return null;
    } finally {
      delete sfxLoading[name];
    }
  })();
  return sfxLoading[name];
}

function loadAmbBuffer(name) {
  if (ambBuffers[name]) return Promise.resolve(ambBuffers[name]);
  if (ambLoading[name]) return ambLoading[name];
  const c = ensureCtx();
  if (!c) return Promise.resolve(null);
  ambLoading[name] = (async () => {
    try {
      const res = await fetch(`audio/amb/${name}.mp3`);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await c.decodeAudioData(arr);
      ambBuffers[name] = decoded;
      return decoded;
    } catch (e) {
      return null;
    } finally {
      delete ambLoading[name];
    }
  })();
  return ambLoading[name];
}

function effectiveSfxVol(mult = 1) {
  if (cfg.muted) return 0;
  return clamp01(cfg.master * cfg.sfx * mult, 0);
}

function effectiveMusicVol(baseVol) {
  if (cfg.muted) return 0;
  return Math.max(0, Math.min(1, baseVol * cfg.master * cfg.music * duckFactor));
}

function effectiveAmbVol(baseVol) {
  if (cfg.muted) return 0;
  return Math.max(0, Math.min(1, baseVol * cfg.master * cfg.amb * duckFactor));
}

function tone(freq, dur, opt = {}) {
  if (cfg.muted) return;
  if (dissociated && !opt.force) return;
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + (opt.delay || 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = opt.type || 'sine';
  o.frequency.value = freq;
  const target = Math.max(0.0002, (opt.gain || 0.06) * cfg.master * cfg.sfx);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(target, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function playBuffer(name, mult = 0.55, force = false) {
  if (cfg.muted) return true;
  if (dissociated && !force) return true;
  const buf = buffers[name];
  const c = ensureCtx();
  if (!buf || !c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.value = effectiveSfxVol(mult);
  src.connect(g).connect(c.destination);
  src.start();
  return true;
}

function makeBrownNoiseBuffer(c, seconds = 3) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    d[i] = last * 3.5;
  }
  return buf;
}

function fadeElement(el, targetVol, ms, onDone) {
  const start = el.volume;
  const t0 = performance.now();
  let timer = null;
  const step = () => {
    const k = ms > 0 ? Math.min(1, (performance.now() - t0) / ms) : 1;
    el.volume = Math.max(0, Math.min(1, start + (targetVol - start) * k));
    if (k < 1) {
      timer = requestAnimationFrame(step);
    } else if (onDone) {
      onDone();
    }
  };
  timer = requestAnimationFrame(step);
  return () => { if (timer) cancelAnimationFrame(timer); };
}

function updateLiveVolumes() {
  if (musicState && musicState.el) {
    musicState.el.volume = effectiveMusicVol(musicState.baseVol);
  }
  if (ambState) {
    if (ambState.mode === 'webaudio' && ambState.masterGain && ctx) {
      const target = effectiveAmbVol(ambState.baseVol);
      const t = ctx.currentTime;
      ambState.masterGain.gain.cancelScheduledValues(t);
      ambState.masterGain.gain.setTargetAtTime(target, t, 0.09);
    } else if (ambState.el) {
      ambState.el.volume = effectiveAmbVol(ambState.baseVol);
    }
  }
  if (bedState && bedState.gain && ctx) {
    const base = bedState.name === 'cave' ? 0.02 : 0.012;
    const v = cfg.muted ? 0 : base * cfg.master * cfg.amb * duckFactor;
    bedState.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.12);
  }
}

function fallbackSynth(name) {
  switch (name) {
    case 'notify':
      tone(880, 0.12, { gain: 0.045 });
      tone(1174.7, 0.22, { delay: 0.11, gain: 0.04 });
      break;
    case 'error':
      tone(196, 0.18, { gain: 0.045, type: 'square' });
      tone(146.8, 0.3, { delay: 0.1, gain: 0.045, type: 'square' });
      break;
    case 'click':
    case 'select':
    case 'toggle':
      tone(1400, 0.04, { gain: 0.018, type: 'triangle' });
      break;
    case 'open':
      tone(420, 0.06, { gain: 0.018, type: 'triangle' });
      tone(660, 0.08, { delay: 0.03, gain: 0.015, type: 'triangle' });
      break;
    case 'close':
    case 'minimize':
      tone(520, 0.06, { gain: 0.02, type: 'triangle' });
      tone(320, 0.09, { delay: 0.04, gain: 0.016, type: 'triangle' });
      break;
    case 'maximize':
      tone(500, 0.05, { gain: 0.016, type: 'triangle' });
      tone(780, 0.08, { delay: 0.03, gain: 0.014, type: 'triangle' });
      break;
    case 'drop':
      tone(220, 0.09, { gain: 0.028, type: 'sine' });
      break;
    case 'tick':
      tone(1760, 0.03, { gain: 0.026, type: 'square' });
      break;
    case 'glitch':
      playGlitchSynth();
      break;
  }
}

function playGlitchSynth() {
  if (cfg.muted) return;
  const c = ensureCtx();
  if (!c) return;
  const dur = 0.16;
  const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * 0.14 * cfg.master * cfg.sfx;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1800;
  src.connect(f).connect(c.destination);
  src.start();
}

function playFestivalSynth() {
  if (cfg.muted) return;
  const c = ensureCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const t0 = c.currentTime;

  // 0–7s 棕噪声“风”（bandpass 500Hz + 0.3Hz LFO）
  const src = c.createBufferSource();
  src.buffer = makeBrownNoiseBuffer(c, 7.2);
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 500;
  bp.Q.value = 1.2;
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 0.3;
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(bp.frequency);

  const windGain = c.createGain();
  const wv = Math.max(0.0002, 0.09 * cfg.master * cfg.sfx);
  windGain.gain.setValueAtTime(0.0001, t0);
  windGain.gain.linearRampToValueAtTime(wv, t0 + 0.8);
  windGain.gain.setValueAtTime(wv, t0 + 5.8);
  windGain.gain.linearRampToValueAtTime(0.0001, t0 + 7.1);

  src.connect(bp).connect(windGain).connect(c.destination);
  src.start(t0);
  src.stop(t0 + 7.2);
  lfo.start(t0);
  lfo.stop(t0 + 7.2);

  // 远处笑声（lowpass 900Hz，增益减半）
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  lp.connect(c.destination);
  [659.25, 783.99, 987.77, 880, 1046.5].forEach((f, i) => {
    const start = t0 + i * 0.65 + 0.55;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const amp = Math.max(0.0002, 0.008 * cfg.master * cfg.sfx);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(amp, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
    o.connect(g).connect(lp);
    o.start(start);
    o.stop(start + 0.38);
  });
}

function stopBedImmediate() {
  if (!bedState) return;
  clearTimeout(bedState.dropTimer);
  try { bedState.src.stop(); } catch (e) {}
  try { bedState.src.disconnect(); } catch (e) {}
  bedState = null;
}

function applyBed(name) {
  if (!name) { stopBedImmediate(); return; }
  if (bedState && bedState.name === name) { updateLiveVolumes(); return; }
  stopBedImmediate();
  const c = ensureCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});

  const src = c.createBufferSource();
  src.buffer = makeBrownNoiseBuffer(c, 4);
  src.loop = true;

  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = name === 'cave' ? 400 : 180;

  const gain = c.createGain();
  const base = name === 'cave' ? 0.02 : 0.012;
  gain.gain.value = cfg.muted ? 0 : base * cfg.master * cfg.amb * duckFactor;

  src.connect(filter).connect(gain).connect(c.destination);
  src.start();

  const state = { name, src, filter, gain, dropTimer: null };
  bedState = state;

  if (name === 'cave') {
    const scheduleDrop = () => {
      if (bedState !== state) return;
      const wait = 4000 + Math.random() * 5000;
      state.dropTimer = setTimeout(() => {
        if (bedState !== state) return;
        if (!cfg.muted) {
          if (!playBuffer('drop', 0.14 * cfg.amb * duckFactor, true)) {
            tone(340 + Math.random() * 140, 0.08, { gain: 0.008 * cfg.amb * duckFactor, type: 'sine', force: true });
          }
        }
        scheduleDrop();
      }, wait);
    };
    scheduleDrop();
  }
}

function applyMusic(name, opts = {}) {
  const { volume = 0.5, fade = 1200, offset = 0, loop = false } = opts;
  if (musicState && musicState.cancelFade) musicState.cancelFade();

  if (!name) {
    if (!musicState) return;
    const old = musicState;
    musicState = null;
    old.cancelFade = fadeElement(old.el, 0, Math.min(fade, 900), () => {
      try { old.el.pause(); old.el.src = ''; } catch (e) {}
    });
    return;
  }

  if (musicState && musicState.name === name) {
    musicState.baseVol = volume;
    musicState.el.loop = !!loop;
    musicState.cancelFade = fadeElement(musicState.el, effectiveMusicVol(volume), fade);
    return;
  }

  if (musicState) {
    const prev = musicState;
    prev.cancelFade = fadeElement(prev.el, 0, Math.min(fade, 1600), () => {
      try { prev.el.pause(); prev.el.src = ''; } catch (e) {}
    });
  }

  const el = new Audio(`audio/bgm/${name}.mp3`);
  el.preload = 'auto';
  el.loop = !!loop;
  el.volume = 0;

  if (offset > 0) {
    el.addEventListener('loadedmetadata', () => {
      try {
        if (el.duration > offset + 2) el.currentTime = offset;
      } catch (e) {}
    }, { once: true });
  }

  const entry = { name, el, baseVol: volume, cancelFade: null };
  musicState = entry;

  el.play().then(() => {
    if (musicState === entry) {
      entry.cancelFade = fadeElement(el, effectiveMusicVol(volume), fade);
    }
  }).catch(() => {});
}

function stopAmbState(st, fadeMs) {
  if (!st) return;
  if (st.cancelFade) st.cancelFade();
  if (st.mode === 'webaudio') {
    st.stopped = true;
    clearTimeout(st.nextTimer);
    clearTimeout(st.cleanupTimer);
    const c = st.ctx;
    const fadeSec = Math.max(0.05, (fadeMs || 0) / 1000);
    if (c && st.masterGain) {
      try {
        const now = c.currentTime;
        const curVal = st.masterGain.gain.value;
        st.masterGain.gain.cancelScheduledValues(now);
        st.masterGain.gain.setValueAtTime(Math.max(0, curVal), now);
        st.masterGain.gain.linearRampToValueAtTime(0, now + fadeSec);
      } catch (e) {}
    }
    const sources = st.sources.slice();
    st.sources.length = 0;
    st.cleanupTimer = setTimeout(() => {
      sources.forEach(node => {
        try { node.src.stop(); } catch (e) {}
        try { node.src.disconnect(); } catch (e) {}
        try { node.gain.disconnect(); } catch (e) {}
      });
      try { st.masterGain.disconnect(); } catch (e) {}
    }, Math.max(80, fadeMs + 120));
    return;
  }
  if (st.el) {
    st.cancelFade = fadeElement(st.el, 0, fadeMs, () => {
      try { st.el.pause(); st.el.src = ''; } catch (e) {}
    });
  }
}

function startWebAudioAmbience(name, buf, volume, fadeMs, token) {
  const c = ensureCtx();
  if (!c || token !== ambToken) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});

  const masterGain = c.createGain();
  const fadeSec = Math.max(0.05, fadeMs / 1000);
  const now = c.currentTime;
  masterGain.gain.setValueAtTime(0, now);
  masterGain.gain.linearRampToValueAtTime(effectiveAmbVol(volume), now + fadeSec);
  masterGain.connect(c.destination);

  const entry = {
    mode: 'webaudio',
    name,
    ctx: c,
    masterGain,
    baseVol: volume,
    sources: [],
    nextTimer: null,
    cleanupTimer: null,
    stopped: false,
    cancelFade: null
  };
  ambState = entry;

  // 跳过 MP3 头尾编码帧填充（40ms），并用等功率双声部重叠消除任何接缝咔哒声
  const trimStart = Math.min(0.04, buf.duration * 0.02);
  const trimEnd = Math.min(0.04, buf.duration * 0.02);
  const playDur = Math.max(0.8, buf.duration - trimStart - trimEnd);
  const overlapSec = Math.min(1.5, Math.max(0.4, playDur * 0.15));
  const stepSec = Math.max(0.35, playDur - overlapSec);

  const scheduleVoice = (startAt, firstVoice) => {
    if (entry.stopped || ambState !== entry) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();

    const voiceObj = { src, gain: g };
    entry.sources.push(voiceObj);

    const fi = firstVoice ? 0.02 : overlapSec;
    const foStart = startAt + stepSec;
    const endAt = startAt + playDur;

    g.gain.setValueAtTime(firstVoice ? 1 : 0, startAt);
    if (!firstVoice) {
      g.gain.linearRampToValueAtTime(1, startAt + fi);
    }
    g.gain.setValueAtTime(1, foStart);
    g.gain.linearRampToValueAtTime(0, endAt);

    src.connect(g).connect(masterGain);
    try {
      src.start(startAt, trimStart, playDur);
    } catch (e) {
      return;
    }

    src.onended = () => {
      const idx = entry.sources.indexOf(voiceObj);
      if (idx >= 0) entry.sources.splice(idx, 1);
      try { src.disconnect(); } catch (e) {}
      try { g.disconnect(); } catch (e) {}
    };

    // 在下次重叠起点前 ~180ms 预约下一个声部，确保音频时钟无缝衔接
    const nextStart = startAt + stepSec;
    const delayMs = Math.max(50, (nextStart - c.currentTime - 0.18) * 1000);
    entry.nextTimer = setTimeout(() => {
      if (entry.stopped || ambState !== entry) return;
      scheduleVoice(Math.max(nextStart, c.currentTime + 0.02), false);
    }, delayMs);
  };

  scheduleVoice(now + 0.02, true);
  return true;
}

function startHtmlAmbience(name, volume, fadeMs, token) {
  if (token !== ambToken) return;
  const el = new Audio(`audio/amb/${name}.mp3`);
  el.loop = true;
  el.preload = 'auto';
  el.volume = 0;
  const entry = { mode: 'html', name, el, baseVol: volume, cancelFade: null };
  ambState = entry;
  el.play().then(() => {
    if (ambState === entry && token === ambToken) {
      entry.cancelFade = fadeElement(el, effectiveAmbVol(volume), fadeMs);
    } else {
      try { el.pause(); el.src = ''; } catch (e) {}
    }
  }).catch(() => {});
}

function applyAmbience(name, opts = {}) {
  const { volume = 0.35, fade = 1100 } = opts;

  if (!name || name === 'none') {
    ambToken++;
    const old = ambState;
    ambState = null;
    stopAmbState(old, fade);
    return;
  }

  // 同名音轨仅做音量平滑过渡，不打断无缝循环
  if (ambState && ambState.name === name && !ambState.stopped) {
    ambState.baseVol = volume;
    if (ambState.mode === 'webaudio' && ambState.masterGain && ctx) {
      const t = ctx.currentTime;
      const curVal = ambState.masterGain.gain.value;
      ambState.masterGain.gain.cancelScheduledValues(t);
      ambState.masterGain.gain.setValueAtTime(Math.max(0, curVal), t);
      ambState.masterGain.gain.linearRampToValueAtTime(effectiveAmbVol(volume), t + Math.max(0.05, fade / 1000));
    } else if (ambState.el) {
      if (ambState.cancelFade) ambState.cancelFade();
      ambState.cancelFade = fadeElement(ambState.el, effectiveAmbVol(volume), fade);
    }
    return;
  }

  const token = ++ambToken;
  const old = ambState;
  ambState = null;
  stopAmbState(old, Math.min(fade, 1100));

  const c = ensureCtx();
  if (!c) {
    startHtmlAmbience(name, volume, fade, token);
    return;
  }
  if (ambBuffers[name]) {
    startWebAudioAmbience(name, ambBuffers[name], volume, fade, token);
    return;
  }
  loadAmbBuffer(name).then(buf => {
    if (token !== ambToken) return;
    if (buf) {
      startWebAudioAmbience(name, buf, volume, fade, token);
    } else {
      startHtmlAmbience(name, volume, fade, token);
    }
  });
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  preloadSamples();
  if (pending.bed !== null) {
    const n = pending.bed;
    pending.bed = null;
    applyBed(n);
  }
  if (pending.amb !== null) {
    const a = pending.amb;
    pending.amb = null;
    applyAmbience(a.name, a.opts);
  }
  if (pending.music !== null) {
    const m = pending.music;
    pending.music = null;
    applyMusic(m.name, m.opts);
  }
}

document.addEventListener('pointerdown', unlock, { once: true });
document.addEventListener('keydown', unlock, { once: true });

const voice = new FcVoiceSynth({
  getContext: () => (unlocked ? ensureCtx() : null),
  getGainScale: () => cfg.master * cfg.sfx,
  isMuted: () => cfg.muted || dissociated
});

export const audio = {
  voice,
  isMuted() { return cfg.muted; },
  getConfig() { return Object.assign({}, cfg); },

  setMuted(v) {
    cfg.muted = !!v;
    saveCfg();
    if (cfg.muted) {
      this.hold(false);
      voice.stop();
    }
    updateLiveVolumes();
  },

  setVolume(channel, val) {
    if (!['master', 'sfx', 'music', 'amb'].includes(channel)) return;
    cfg[channel] = clamp01(val, cfg[channel]);
    saveCfg();
    updateLiveVolumes();
  },

  setDissociated(v) {
    dissociated = !!v;
    if (dissociated) voice.stop();
  },

  duck(on) {
    duckFactor = on ? 0.3 : 1;
    updateLiveVolumes();
  },

  music(name, opts = {}) {
    if (!unlocked) {
      pending.music = name ? { name, opts } : null;
      if (!name) applyMusic(null, opts);
      return;
    }
    applyMusic(name, opts);
  },

  getCurrentMusic() {
    if (!musicState || !musicState.el) return null;
    return {
      name: musicState.name,
      baseVol: musicState.baseVol,
      loop: !!musicState.el.loop,
      currentTime: Number(musicState.el.currentTime) || 0,
      paused: !!musicState.el.paused
    };
  },

  ambience(name, opts = {}) {
    if (!unlocked) {
      pending.amb = name ? { name, opts } : null;
      if (!name) applyAmbience(null, opts);
      return;
    }
    applyAmbience(name, opts);
  },

  bed(name) {
    if (!unlocked) {
      pending.bed = name || null;
      if (!name) applyBed(null);
      return;
    }
    applyBed(name);
  },

  play(name) {
    const c = ensureCtx();
    if (c && c.state === 'suspended' && unlocked) c.resume().catch(() => {});
    if (name === 'startup') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.6, { delay: i * 0.14, gain: 0.045, type: 'sine', force: true }));
      tone(261.63, 1.8, { delay: 0.2, gain: 0.025, type: 'triangle', force: true });
      return;
    }
    if (name === 'pulse') {
      tone(55, 0.55, { gain: 0.024, type: 'sine', force: true });
      return;
    }
    if (name === 'festival') {
      playFestivalSynth();
      return;
    }
    if (STORY_SFX.includes(name)) {
      if (!playBuffer(name, 0.62)) {
        loadStorySfx(name).then(buf => {
          if (buf && unlocked && !cfg.muted && !dissociated) playBuffer(name, 0.62);
        });
      }
      return;
    }
    if (UI_SOUNDS.includes(name)) {
      const mult = name === 'tick' || name === 'select' ? 0.35 : (name === 'click' ? 0.42 : 0.55);
      if (!playBuffer(name, mult)) fallbackSynth(name);
      return;
    }
    fallbackSynth(name);
  },

  ding(v = 1) {
    if (!playBuffer('notify', 0.35 * v)) {
      tone(1046, 0.5, { gain: 0.028 * v, type: 'sine' });
    }
  },

  hold(on) {
    if (cfg.muted && on) return;
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    if (on) {
      if (drone) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.value = 58;
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.024 * cfg.master), c.currentTime + 3.17);
      o.connect(g).connect(c.destination);
      o.start();
      drone = { o, g };
    } else if (drone) {
      const { o, g } = drone;
      try {
        g.gain.cancelScheduledValues(c.currentTime);
        g.gain.setValueAtTime(Math.max(0.0002, g.gain.value || 0.005), c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.14);
        o.stop(c.currentTime + 0.18);
      } catch (e) {}
      drone = null;
    }
  },

  crtPower(dir = 'in') {
    if (cfg.muted) return;
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    const startF = dir === 'in' ? 1480 : 120;
    const endF = dir === 'in' ? 92 : 1120;
    osc.frequency.setValueAtTime(startF, t0);
    osc.frequency.exponentialRampToValueAtTime(endF, t0 + 0.32);
    const vol = Math.max(0.0002, 0.045 * cfg.master * cfg.sfx);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    osc.connect(lp).connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + 0.38);
  },

  glitch() {
    if (!playBuffer('glitch', 0.5, true)) playGlitchSynth();
  }
};
