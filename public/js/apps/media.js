/* 录音机 */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { audio } from '../ui/audio.js';

export const mediaApp = {
  id: 'media',
  title: '录音机',
  icon: 'audio',
  w: 480,
  h: 300,

  mount(body, arg, win) {
    const file = arg.file;
    const content = file.content || {};
    const dur = content.duration || 13;
    const isLaugh = content.variant === 'laugh';
    let t = 0, playing = false, reached = false, highlight124 = false, raf = null, lastTs = 0;

    body.innerHTML = `
      <div class="md-body">
        <div class="md-wave"><canvas></canvas></div>
        <div class="md-ctrl">
          <button class="xpbtn" data-a="play">▶ 播放</button>
          <div class="md-time">00:00</div>
          <button class="xpbtn" data-a="reset">■ 停止</button>
          <div class="small" style="margin-left:auto">${escapeHtml(file.name)}</div>
        </div>
        <div class="md-cap">${escapeHtml(content.caption || '')}<br>${escapeHtml(content.note || '')}</div>
      </div>`;

    const cv = body.querySelector('canvas');
    const timeEl = body.querySelector('.md-time');
    const btn = body.querySelector('[data-a="play"]');
    const capEl = body.querySelector('.md-cap');
    const ctx = cv.getContext('2d');
    let peaks = null;

    function build() {
      if (!cv.clientWidth) return;
      const w = cv.width = cv.clientWidth * (window.devicePixelRatio || 1);
      const h = cv.height = cv.clientHeight * (window.devicePixelRatio || 1);
      let s = (content.seed || 7) | 0;
      const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      const n = 420;
      peaks = new Array(n).fill(0).map((_, i) => {
        const k = i / n;
        if (isLaugh) {
          const burst = (Math.sin(k * Math.PI * 5) > 0.2 && k > 0.15 && k < 0.88) ? 0.14 * rnd() : 0;
          return 0.02 + rnd() * 0.03 + burst;
        }
        const pulse = k > 0.87 ? Math.max(0, 1 - Math.abs(k - 0.93) / 0.06) * 0.05 : 0;
        return 0.012 + rnd() * 0.008 + pulse;
      });
      draw();
    }

    function draw() {
      if (!peaks) return;
      const w = cv.width, h = cv.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#101418';
      ctx.fillRect(0, 0, w, h);
      const mid = h / 2;
      ctx.strokeStyle = '#2a3138';
      ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(w, mid); ctx.stroke();
      const n = peaks.length;
      for (let i = 0; i < n; i++) {
        const x = i / n * w;
        const sec = i / n * dur;
        const amp = peaks[i] * h;
        if (highlight124 && !isLaugh && Math.abs(sec - 12.4) <= 0.45) {
          ctx.strokeStyle = '#ff6b57';
        } else {
          ctx.strokeStyle = isLaugh ? '#7d9e6b' : '#4a7f6a';
        }
        ctx.beginPath(); ctx.moveTo(x, mid - amp); ctx.lineTo(x, mid + amp); ctx.stroke();
      }
      if (highlight124 && !isLaugh) {
        const hx = 12.4 / dur * w;
        ctx.fillStyle = 'rgba(255,107,87,0.16)';
        ctx.fillRect(hx - 14, 0, 28, h);
      }
      const px = t / dur * w;
      ctx.strokeStyle = '#7fe27f';
      ctx.lineWidth = 2 * (window.devicePixelRatio || 1);
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
      ctx.fillStyle = 'rgba(127,226,127,.10)';
      ctx.fillRect(0, 0, px, h);
    }

    function fmt(x) {
      const s = Math.floor(x);
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    function loop(ts) {
      if (!playing) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60;
      lastTs = ts;
      t += dt;
      if (t >= dur) t = dur;
      timeEl.textContent = fmt(t);
      draw();

      if (!isLaugh && !reached && t >= 12.4) {
        reached = true;
        highlight124 = true;
        audio.play('pulse');
        store.act('flag', { key: 'ev_rec' });
        store.act('read', { id: file.id });
        if (capEl && !capEl.querySelector('.md-tech')) {
          const tech = document.createElement('div');
          tech.className = 'md-tech';
          tech.textContent = '12.4 s　低频分量';
          capEl.appendChild(tech);
        }
        draw();
      }
      if (isLaugh && !reached && t >= 6.5) {
        reached = true;
      }
      if (t >= dur) {
        playing = false;
        lastTs = 0;
        btn.textContent = '▶ 播放';
        return;
      }
      raf = requestAnimationFrame(loop);
    }

    btn.addEventListener('click', () => {
      playing = !playing;
      btn.textContent = playing ? '❚❚ 暂停' : '▶ 播放';
      if (playing) {
        lastTs = 0;
        store.act('read', { id: file.id });
        if (isLaugh && t < 0.2) audio.play('festival');
        raf = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(raf);
      }
    });

    body.querySelector('[data-a="reset"]').addEventListener('click', () => {
      playing = false;
      cancelAnimationFrame(raf);
      lastTs = 0;
      t = 0;
      btn.textContent = '▶ 播放';
      timeEl.textContent = '00:00';
      draw();
    });

    const timer = setTimeout(build, 40);
    window.addEventListener('resize', build);
    win.onDestroy(() => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', build);
    });
    store.act('read', { id: file.id });
    win.title.textContent = file.name + ' - 录音机';
  }
};
