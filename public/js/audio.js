/* 极简音效合成：无外部音频文件 */
(function () {
  let ctx = null;
  let enabled = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, opt) {
    opt = opt || {};
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (opt.delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opt.type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opt.gain || 0.06, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  const Audio = window.Audio = {
    play(name) {
      const c = ensure();
      if (!c) return;
      if (c.state === 'suspended') c.resume();
      switch (name) {
        case 'startup':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.6, { delay: i * 0.14, gain: 0.05, type: 'sine' }));
          tone(261.63, 1.8, { delay: 0.2, gain: 0.03, type: 'triangle' });
          break;
        case 'notify':
          tone(880, 0.12, { gain: 0.05 });
          tone(1174.7, 0.22, { delay: 0.11, gain: 0.045 });
          break;
        case 'error':
          tone(196, 0.18, { gain: 0.05, type: 'square' });
          tone(146.8, 0.3, { delay: 0.1, gain: 0.05, type: 'square' });
          break;
        case 'click':
          tone(1400, 0.04, { gain: 0.02, type: 'triangle' });
          break;
        case 'close':
          tone(520, 0.06, { gain: 0.025, type: 'triangle' });
          tone(320, 0.09, { delay: 0.04, gain: 0.02, type: 'triangle' });
          break;
        case 'tick':
          tone(1760, 0.03, { gain: 0.03, type: 'square' });
          break;
      }
    },
    ding(v) {
      tone(1046, 0.5, { gain: 0.03 * (v || 1), type: 'sine' });
    },
    hold(on) {
      const c = ensure();
      if (!c) return;
      if (on) {
        if (Audio._drone) return;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.value = 62;
        g.gain.setValueAtTime(0.0001, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.018, c.currentTime + 0.1);
        o.connect(g).connect(c.destination); o.start();
        Audio._drone = { o, g };
      } else if (Audio._drone) {
        const { o, g } = Audio._drone;
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.12);
        o.stop(c.currentTime + 0.16);
        Audio._drone = null;
      }
    },
    glitch() {
      const c = ensure();
      if (!c) return;
      const dur = 0.18;
      const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * 0.18;
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1800;
      src.connect(f).connect(c.destination);
      src.start();
    }
  };

  document.addEventListener('pointerdown', function once() {
    document.removeEventListener('pointerdown', once);
    const c = ensure();
    if (c && c.state === 'suspended') c.resume();
  });

  window.addEventListener('error', () => {});
})();
