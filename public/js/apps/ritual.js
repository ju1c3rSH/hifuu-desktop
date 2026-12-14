/* 03:17 —— 仪式 */
(function () {
  HU.apps = HU.apps || {};

  
  HU.apps.ritual = {
    id: 'ritual',
    title: '03:17',
    icon: 'app',
    w: 880,
    h: 580,

    mount(body, arg, win) {
      HU.clockOverride = new Date(2026, 11, 14, 3, 17, 0);
      HU.tickClock();
      const r = HU.state.ritual || { hat: false, name: '', holdMax: 0, choice: null };
      let holding = false, holdStart = 0;

      body.innerHTML = `
        <div class="rt-body">
          <div class="rt-left">
            <img class="rt-bg" src="img/gen/chamber.jpg" alt="">
            <div class="rt-seam ${r.hat ? 'open' : ''}"></div>
            <div class="rt-hat ${r.hat ? 'in' : ''}"><img src="${HU.icon('hat')}"></div>
          </div>
          <div class="rt-right">
            <div style="color:#e8e2cf;font:13px/1.7 '宋体'">石室里的刻痕已经停了。<br>现在轮到外面的人动手。</div>
            <div class="rt-step" data-s="1">
              <b>① 锚点</b>
              <div class="hint">帽子必须在另一侧。它在你桌面上。</div>
              <div class="rt-token" draggable="true" title="拖进缝里"><img src="${HU.icon('hat')}"></div>
              <button class="xpbtn" data-a="hat" style="margin-top:6px">把帽子推进缝里</button>
            </div>
            <div class="rt-step" data-s="2">
              <b>② 意志</b>
              <div class="hint">她得知道自己被叫回去。</div>
              <input class="rt-input" placeholder="写下她的名字" style="margin-top:6px">
              <button class="xpbtn" data-a="name" style="margin-top:6px">写上去</button>
            </div>
            <div class="rt-step" data-s="3">
              <b>③ 牵引</b>
              <div class="hint">按住石碑，直到 3.17 秒。</div>
              <button class="rt-hold" data-a="hold"><span class="fill"></span><span class="lb">按住</span></button>
            </div>
            <div style="display:flex;gap:6px;margin-top:auto">
              <button class="xpbtn" data-a="finish" style="flex:1">完成归返</button>
              <button class="xpbtn" data-a="stay" style="flex:1">我过去</button>
            </div>
            <div class="rt-verdict"></div>
          </div>
        </div>`;

      const desk = document.getElementById('desktop');
      desk.classList.add('night');
      win.onClose = () => { desk.classList.remove('night'); window.Audio && Audio.hold(false); };

      const seamDrop = body.querySelector('.rt-left');
      seamDrop.addEventListener('dragover', e => { e.preventDefault(); seamDrop.classList.add('drop'); });
      seamDrop.addEventListener('dragleave', () => seamDrop.classList.remove('drop'));
      seamDrop.addEventListener('drop', async e => {
        e.preventDefault();
        seamDrop.classList.remove('drop');
        const d = JSON.parse(e.dataTransfer.getData('text/plain') || '{}');
        if (d.id !== 'hat') { HU.toast('', '只有帽子能穿过去。'); return; }
        await HU.act('ritual.hat');
        window.Audio && Audio.play('notify');
        refresh();
      });
      body.querySelector('.rt-token').addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', JSON.stringify({ id: 'hat', name: 'hat.svg' }));
        e.dataTransfer.effectAllowed = 'move';
      });

      const verdict = body.querySelector('.rt-verdict');
      const step1 = body.querySelector('[data-s="1"]');
      const step2 = body.querySelector('[data-s="2"]');
      const step3 = body.querySelector('[data-s="3"]');
      const seam = body.querySelector('.rt-seam');
      const hatEl = body.querySelector('.rt-hat');

      function refresh() {
        const rr = HU.state.ritual;
        step1.classList.toggle('done', rr.hat);
        step2.classList.toggle('done', !!rr.name);
        step3.classList.toggle('done', rr.holdMax >= 3170);
        if (rr.hat) { seam.classList.add('open'); hatEl.classList.add('in'); }
        const parts = [];
        parts.push(rr.hat ? '锚点：已置于缝中' : '锚点：仍在桌面');
        parts.push(rr.name ? '意志：' + rr.name : '意志：未写');
        parts.push(rr.holdMax >= 3170 ? `牵引：${(rr.holdMax / 1000).toFixed(2)} 秒` : `牵引：${(rr.holdMax / 1000).toFixed(2)} 秒（不足）`);
        verdict.innerHTML = parts.join('<br>');
        if (!HU.flags().extrapolated) verdict.innerHTML += '<br><span style="color:#8d5a4a">（你没有算出时间。窗口也许不会开。）</span>';
      }

      body.querySelector('[data-a="hat"]').addEventListener('click', async () => {
        await HU.act('ritual.hat');
        window.Audio && Audio.play('notify');
        HU.toast('', '帽子滑进了缝里。缝变宽了一点。');
        refresh();
      });

      body.querySelector('[data-a="name"]').addEventListener('click', async () => {
        const v = body.querySelector('.rt-input').value.trim();
        if (!v) { HU.toast('', '写点什么。'); return; }
        await HU.act('ritual.name', { name: v });
        refresh();
      });

      const holdBtn = body.querySelector('[data-a="hold"]');
      const lb = holdBtn.querySelector('.lb');
      holdBtn.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (holding) return;
        holding = true;
        holdStart = performance.now();
        holdBtn.classList.add('on');
        lb.textContent = '按住…';
        window.Audio && Audio.hold(true);
      });
      const up = async () => {
        if (!holding) return;
        holding = false;
        window.Audio && Audio.hold(false);
        const ms = performance.now() - holdStart;
        holdBtn.classList.remove('on');
        lb.textContent = ms >= 3170 ? '已按住 ' + (ms / 1000).toFixed(2) + ' 秒' : '太短了';
        await HU.act('ritual.hold', { ms });
        refresh();
      };
      holdBtn.addEventListener('pointerup', up);
      holdBtn.addEventListener('pointerleave', () => { if (holding) up(); });

      body.querySelector('[data-a="stay"]').addEventListener('click', async () => {
        const ok = await HU.dialog({
          title: '03:17',
          text: '这个选择不能撤销。\n\n你会留在没有人的那一侧。',
          buttons: [{ label: '我过去', value: true }, { label: '算了', value: false }]
        });
        if (!ok) return;
        await HU.act('ritual.choice', { choice: 'stay' });
        finish();
      });

      body.querySelector('[data-a="finish"]').addEventListener('click', finish);

      async function finish() {
        const j = await HU.act('ritual.finish');
        if (!j.ok) { HU.toast('', j.msg || '无法完成。'); return; }
        const e = j.result.ending;
        HU.clockOverride = null;
        showEnding(e);
      }

      function showEnding(e) {
        const ov = document.getElementById('overlay');
        const inner = document.getElementById('overlay-inner');
        ov.classList.remove('hidden');
        ov.classList.add('fade');
        inner.innerHTML = `
          <h1>${e.title}</h1>
          <div>${e.text.replace(/\n/g, '<br>')}</div>
          <div class="dim" style="margin-top:30px">${e.epilogue || ''}</div>
          <div style="display:flex;gap:14px">
            <button data-a="back">回到桌面</button>
            <button data-a="again">再来一次</button>
          </div>`;
        inner.querySelector('[data-a="back"]').addEventListener('click', async () => {
          ov.classList.add('hidden');
          await HU.act('reset');
          WM.closeAll();
          HU.syncClock();
          HU.renderDesktop();
          HU.toast('系统', '桌面已恢复。也许不该恢复。');
        });
        inner.querySelector('[data-a="again"]').addEventListener('click', async () => {
          await HU.act('reset');
          location.reload();
        });
        window.Audio && Audio.play('startup');
      }

      refresh();
    }
  };
})();
