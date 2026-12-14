/* 录音机 */
(function () {
  HU.apps = HU.apps || {};

  HU.apps.media = {
    id: 'media',
    title: '录音机',
    icon: 'audio',
    w: 480,
    h: 300,

    mount(body, arg, win) {
      const file = arg.file;
      const dur = (file.content && file.content.duration) || 13;
      let t = 0, playing = false, reached = false, raf = null;

      body.innerHTML = `
        <div class="md-body">
          <div class="md-wave"><canvas></canvas></div>
          <div class="md-ctrl">
            <button class="xpbtn" data-a="play">▶ 播放</button>
            <div class="md-time">00:00</div>
            <button class="xpbtn" data-a="reset">■ 停止</button>
            <div class="small" style="margin-left:auto">${file.name}</div>
          </div>
          <div class="md-cap">${(file.content.caption || '')}<br>${(file.content.note || '')}</div>
        </div>`;

      const cv = body.querySelector('canvas');
      const timeEl = body.querySelector('.md-time');
      const btn = body.querySelector('[data-a="play"]');
      const ctx = cv.getContext('2d');
      let peaks = null;

      function build() {
        const w = cv.width = cv.clientWidth * (window.devicePixelRatio || 1);
        const h = cv.height = cv.clientHeight * (window.devicePixelRatio || 1);
        const seed = (file.content.seed || 7) | 0;
        let s = seed;
        const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
        const n = 420;
        peaks = new Array(n).fill(0).map((_, i) => {
          const k = i / n;
          const pulse = k > .87 ? Math.max(0, 1 - Math.abs(k - .93) / .06) * .05 : 0;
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
          const amp = peaks[i] * h;
          ctx.strokeStyle = '#4a7f6a';
          ctx.beginPath(); ctx.moveTo(x, mid - amp); ctx.lineTo(x, mid + amp); ctx.stroke();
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

      function loop() {
        if (!playing) return;
        t += 1 / 60;
        if (t >= dur) t = dur;
        timeEl.textContent = fmt(t);
        draw();
        if (!reached && t >= 12.4) {
          reached = true;
          HU.act('flag', { key: 'ev_rec' });
          HU.act('read', { id: file.id });
          HU.toast('录音机', '录到了她听不见的地方。');
        }
        if (t >= dur) { playing = false; btn.textContent = '▶ 播放'; return; }
        raf = requestAnimationFrame(loop);
      }

      btn.addEventListener('click', () => {
        playing = !playing;
        btn.textContent = playing ? '❚❚ 暂停' : '▶ 播放';
        if (playing) { HU.act('read', { id: file.id }); loop(); }
        else cancelAnimationFrame(raf);
      });
      body.querySelector('[data-a="reset"]').addEventListener('click', () => {
        playing = false; t = 0; btn.textContent = '▶ 播放';
        timeEl.textContent = '00:00'; draw();
      });

      setTimeout(build, 40);
      window.addEventListener('resize', build);
      win.onClose = () => window.removeEventListener('resize', build);
      HU.act('read', { id: file.id });
      win.title.textContent = file.name + ' - 录音机';
    }
  };
})();
