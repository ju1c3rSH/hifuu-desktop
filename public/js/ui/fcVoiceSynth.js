/* fcVoiceSynth.js - NES/FC 2A03 风格 8-bit 脉冲波情绪对话音合成器
 *
 * 状态不变量：
 *   - _session === null 表示空闲；非 null 表示至多一个活动会话（单会话互斥，绝不叠音）。
 *   - 每次 start() 绑定唯一 gen、固定上限时长与硬截止 deadline timer。
 *   - stop() 幂等；ensureStopped() 作为字幕结束的显式边界检查，负责记录 forcedStops 并强制收尾。
 */
import { DEFAULT_EMOTION, CHAR_VOICE_REGISTER, getEmotionProfile } from '../engine/emotion.js';

const HARMONICS = 24;
const waveCache = new WeakMap();

function getPulseWave(ctx, duty) {
  if (typeof ctx.createPeriodicWave !== 'function') return null;
  let byDuty = waveCache.get(ctx);
  if (!byDuty) {
    byDuty = new Map();
    waveCache.set(ctx, byDuty);
  }
  const existing = byDuty.get(duty);
  if (existing) return existing;

  const real = new Float32Array(HARMONICS + 1);
  const imag = new Float32Array(HARMONICS + 1);
  for (let n = 1; n <= HARMONICS; n++) {
    const theta = 2 * Math.PI * n * duty;
    real[n] = (2 / (n * Math.PI)) * Math.sin(theta);
    imag[n] = (2 / (n * Math.PI)) * (1 - Math.cos(theta));
  }
  const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  byDuty.set(duty, wave);
  return wave;
}

export class FcVoiceSynth {
  constructor({
    getContext,
    getGainScale = () => 1,
    isMuted = () => false,
    setTimeoutFn = (...args) => setTimeout(...args),
    clearTimeoutFn = id => clearTimeout(id)
  }) {
    this._getContext = getContext;
    this._getGainScale = getGainScale;
    this._isMuted = isMuted;
    this._setTimeout = setTimeoutFn;
    this._clearTimeout = clearTimeoutFn;

    this._session = null;
    this._gen = 0;
    this.enabled = true;
    this.stats = { started: 0, naturalStops: 0, forcedStops: 0 };
  }

  isPlaying() {
    return this._session !== null;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (!this.enabled) this.stop();
  }

  start(emotion = DEFAULT_EMOTION, { charId = null, maxDurationMs = null } = {}) {
    this.stop();
    if (!this.enabled || this._isMuted()) return false;

    const ctx = this._getContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }

    const profile = getEmotionProfile(emotion);
    const register = CHAR_VOICE_REGISTER[charId] ?? 1;
    const capMs = maxDurationMs != null
      ? Math.max(profile.noteMs + 20, Math.min(maxDurationMs, profile.maxDurationMs))
      : profile.maxDurationMs;
    const beepCount = Math.min(
      profile.maxBeeps,
      Math.max(1, Math.floor(capMs / profile.intervalMs))
    );

    const session = {
      gen: ++this._gen,
      timerId: null,
      deadlineId: null,
      activeOsc: null,
      activeGain: null,
      ctx,
      emotion: profile.id
    };
    this._session = session;
    this.stats.started++;

    // 硬截止兜底：保证无论定时器调度如何波动，语音都会在 capMs 内自然收敛。
    session.deadlineId = this._setTimeout(() => {
      this._finish(session.gen, false);
    }, capMs + 24);

    const playBeep = idx => {
      if (this._session !== session) return;

      const scale = Math.max(0, Math.min(1, this._getGainScale()));
      if (scale <= 0 || this._isMuted()) {
        this._finish(session.gen, true);
        return;
      }

      const ratio = profile.contour[idx % profile.contour.length];
      const freq = Math.round(profile.baseHz * register * ratio);
      const peak = Math.max(0.0002, profile.gain * scale);
      const noteSec = profile.noteMs / 1000;
      const t0 = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const wave = getPulseWave(ctx, profile.duty);
      if (wave) osc.setPeriodicWave(wave);
      else osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.003);
      gain.gain.setValueAtTime(peak, t0 + noteSec);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + noteSec + 0.012);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + noteSec + 0.016);

      session.activeOsc = osc;
      session.activeGain = gain;

      if (idx + 1 < beepCount) {
        session.timerId = this._setTimeout(() => playBeep(idx + 1), profile.intervalMs);
      } else {
        session.timerId = this._setTimeout(() => this._finish(session.gen, false), profile.noteMs + 16);
      }
    };

    playBeep(0);
    return true;
  }

  _finish(gen, forced) {
    if (!this._session || this._session.gen !== gen) return false;
    if (forced) this.stats.forcedStops++;
    else this.stats.naturalStops++;
    this._teardown(this._session);
    return true;
  }

  _teardown(session) {
    this._session = null;
    if (session.timerId !== null) this._clearTimeout(session.timerId);
    if (session.deadlineId !== null) this._clearTimeout(session.deadlineId);

    const { ctx, activeOsc, activeGain } = session;
    if (activeGain && activeOsc && ctx) {
      const t = ctx.currentTime;
      activeGain.gain.cancelScheduledValues(t);
      activeGain.gain.setValueAtTime(Math.max(0.0001, activeGain.gain.value || 0.001), t);
      activeGain.gain.linearRampToValueAtTime(0.0001, t + 0.010);
      activeOsc.stop(t + 0.014);
    }
  }

  stop() {
    if (!this._session) return false;
    this._teardown(this._session);
    return true;
  }

  ensureStopped() {
    if (!this._session) return false;
    return this._finish(this._session.gen, true);
  }
}
