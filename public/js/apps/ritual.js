/* 03:17 —— 高雄石室归返仪式（具身化交互 + 拂晓倒计时压力） */
import { store } from '../core/store.js';
import { clock } from '../core/clock.js';
import { audio } from '../ui/audio.js';
import { overlays } from '../ui/overlays.js';
import { epilogueController } from '../dramaturgy/epilogueController.js';

export const ritualApp = {
  id: 'ritual',
  title: '03:17 — 高雄石室',
  icon: 'app',
  w: 960,
  h: 620,

  mount(body, arg, win) {
    const startMs = new Date(2026, 11, 14, 3, 17, 0).getTime();
    let elapsedMin = 0; // 1 真实秒 = 1 游戏分钟，180 分钟 -> 06:17
    let paused = false;
    let finishing = false;
    let enteredEnding = false;

    let holding = false;
    let holdStart = 0;
    let holdCueTimer = null;
    let steleStatus = (store.state.ritual && store.state.ritual.holdMax >= 3170) ? 'warm' : 'cold';

    const initR = store.state.ritual || { hat: false, name: '', holdMax: 0, choice: null };
    let everTypedName = !!(initR.name && initR.name.length > 0);
    let erasedToZero = false;

    clock.setOverride(new Date(startMs));
    const desk = document.getElementById('desktop');
    desk.classList.add('night');
    audio.bed(null);
    audio.ambience('cave_drip', { volume: 0.36, fade: 900 });

    body.innerHTML = `
      <div class="rt-body">
        <div class="rt-left">
          <div class="rt-scene">
            <img class="rt-bg" src="img/gen/chamber.jpg" alt="">
            <div class="rt-dawn"></div>
            <div class="rt-seam${initR.hat ? ' open' : ''}"></div>
            <button class="rt-reach hidden" data-a="reach">握住她的手</button>
            <div class="rt-hat${initR.hat ? ' in' : ''}"><img src="img/gen/hat.jpg" alt=""></div>
            <div class="rt-stele" tabindex="0" role="button" aria-label="石碑"></div>
            <div class="rt-warmth"></div>
          </div>
          <div class="rt-tray${initR.hat ? ' empty' : ''}" tabindex="${initR.hat ? '-1' : '0'}" role="button" aria-label="白色荷叶帽">
            <img src="img/gen/hat.jpg" alt="">
          </div>
        </div>
        <div class="rt-right">
          <div class="rt-line" data-l="hat">帽子 —— <span class="rt-val">在怀里</span></div>
          <div class="rt-line" data-l="name">名字 —— <input class="rt-name-line" type="text" maxlength="40" value="${(initR.name || '').replace(/"/g, '&quot;')}" autocomplete="off" spellcheck="false"></div>
          <div class="rt-line" data-l="stele">石碑 —— <span class="rt-val">凉的</span></div>
          <div class="rt-foot">
            <button class="rt-quiet-btn hidden" data-a="stay">由我过去</button>
            <button class="rt-quiet-btn" data-a="leave">靠着石壁坐到天亮</button>
          </div>
        </div>
      </div>`;

    const scene = body.querySelector('.rt-scene');
    const dawnEl = body.querySelector('.rt-dawn');
    const seamEl = body.querySelector('.rt-seam');
    const reachBtn = body.querySelector('.rt-reach');
    const hatEl = body.querySelector('.rt-hat');
    const trayEl = body.querySelector('.rt-tray');
    const steleEl = body.querySelector('.rt-stele');
    const warmthEl = body.querySelector('.rt-warmth');
    const nameInput = body.querySelector('.rt-name-line');
    const hatVal = body.querySelector('[data-l="hat"] .rt-val');
    const steleVal = body.querySelector('[data-l="stele"] .rt-val');
    const stayBtn = body.querySelector('[data-a="stay"]');
    const leaveBtn = body.querySelector('[data-a="leave"]');

    function refresh() {
      const r = store.state.ritual || {};
      const hatOk = !!r.hat;
      const nameOk = !!(r.name && r.name.trim());
      const holdOk = r.holdMax >= 3170;

      hatVal.textContent = hatOk ? '递过去了' : '在怀里';
      seamEl.classList.toggle('open', hatOk);
      hatEl.classList.toggle('in', hatOk);
      trayEl.classList.toggle('empty', hatOk);
      trayEl.setAttribute('tabindex', hatOk ? '-1' : '0');

      if (holdOk) {
        steleStatus = 'warm';
        steleVal.textContent = '温的';
      } else {
        steleVal.textContent = steleStatus === 'short' ? '还是凉的' : '凉的';
      }

      if (erasedToZero) stayBtn.classList.remove('hidden');

      const allDone = hatOk && nameOk && holdOk;
      reachBtn.classList.toggle('hidden', !allDone);
    }

    async function dropHat() {
      if (store.state.ritual && store.state.ritual.hat) return;
      await store.act('ritual.hat');
      audio.play('drop');
      refresh();
    }

    // 托盘帽子：Pointer 拖动进裂缝，或聚焦按 Enter
    trayEl.addEventListener('pointerdown', e => {
      if (e.button !== 0 || (store.state.ritual && store.state.ritual.hat)) return;
      e.preventDefault();
      const ghost = document.createElement('div');
      ghost.className = 'rt-hat-ghost';
      ghost.innerHTML = '<img src="img/gen/hat.jpg" alt="">';
      ghost.style.left = (e.clientX - 32) + 'px';
      ghost.style.top = (e.clientY - 32) + 'px';
      document.body.appendChild(ghost);
      trayEl.classList.add('dragging');

      const onMove = ev => {
        ghost.style.left = (ev.clientX - 32) + 'px';
        ghost.style.top = (ev.clientY - 32) + 'px';
        const sr = seamEl.getBoundingClientRect();
        const over = ev.clientX >= sr.left - 36 && ev.clientX <= sr.right + 36 &&
          ev.clientY >= sr.top && ev.clientY <= sr.bottom;
        seamEl.classList.toggle('hover', over);
      };
      const onUp = async ev => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        ghost.remove();
        trayEl.classList.remove('dragging');
        seamEl.classList.remove('hover');
        const sr = seamEl.getBoundingClientRect();
        if (ev.clientX >= sr.left - 36 && ev.clientX <= sr.right + 36 &&
            ev.clientY >= sr.top && ev.clientY <= sr.bottom) {
          await dropHat();
        }
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
    trayEl.addEventListener('keydown', async e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        await dropHat();
      }
    });

    // 支持从桌面拖 hat.svg 进裂缝
    const offDeskDrop = store.on('desk:drop', async ({ id, x, y }) => {
      if (win.closed || id !== 'hat') return;
      const sr = seamEl.getBoundingClientRect();
      if (x >= sr.left - 48 && x <= sr.right + 48 && y >= sr.top && y <= sr.bottom) {
        await dropHat();
      }
    });

    // 名字输入：失焦或回车提交，删除至空解锁「由我过去」
    const commitName = async () => {
      const v = nameInput.value.trim();
      if (!v) return;
      await store.act('ritual.name', { name: v });
      refresh();
    };
    nameInput.addEventListener('input', () => {
      const v = nameInput.value;
      const boost = Math.min(1, v.trim().length / 8);
      seamEl.style.filter = boost > 0 ? `brightness(${1 + boost * 0.45})` : '';
      if (v.trim().length > 0) everTypedName = true;
      else if (everTypedName && v.length === 0) {
        erasedToZero = true;
        stayBtn.classList.remove('hidden');
      }
    });
    nameInput.addEventListener('blur', commitName);
    nameInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitName();
        nameInput.blur();
      }
    });

    // 石碑长按（无进度条，径向暖光 + 3.17s 震动脉冲）
    function beginHold(px, py) {
      if (holding || finishing) return;
      holding = true;
      holdStart = performance.now();
      const sr = scene.getBoundingClientRect();
      const rx = px != null ? ((px - sr.left) / sr.width * 100) : 25;
      const ry = py != null ? ((py - sr.top) / sr.height * 100) : 70;
      warmthEl.style.setProperty('--wx', rx + '%');
      warmthEl.style.setProperty('--wy', ry + '%');
      warmthEl.classList.add('on');
      seamEl.classList.add('holding');
      audio.hold(true);
      clearTimeout(holdCueTimer);
      holdCueTimer = setTimeout(() => {
        if (!holding) return;
        audio.play('pulse');
        scene.classList.add('shake');
        desk.classList.add('rt-flash');
        setTimeout(() => {
          scene.classList.remove('shake');
          desk.classList.remove('rt-flash');
        }, 220);
      }, 3170);
    }

    async function endHold() {
      if (!holding) return;
      holding = false;
      clearTimeout(holdCueTimer);
      audio.hold(false);
      warmthEl.classList.remove('on');
      seamEl.classList.remove('holding');
      const ms = performance.now() - holdStart;
      if (ms >= 3170) {
        steleStatus = 'warm';
      } else if (!(store.state.ritual && store.state.ritual.holdMax >= 3170)) {
        steleStatus = 'short';
      }
      await store.act('ritual.hold', { ms });
      refresh();
    }

    steleEl.addEventListener('pointerdown', e => {
      e.preventDefault();
      beginHold(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', endHold);
    window.addEventListener('pointercancel', endHold);
    steleEl.addEventListener('keydown', e => {
      if (e.key === ' ' && !e.repeat) {
        e.preventDefault();
        beginHold(null, null);
      }
    });
    steleEl.addEventListener('keyup', e => {
      if (e.key === ' ') {
        e.preventDefault();
        endHold();
      }
    });

    // 03:17 → 06:17 时间压力（1 真实秒 = 1 游戏分钟）
    const tickTimer = setInterval(() => {
      if (win.closed || paused || finishing) return;
      elapsedMin = Math.min(180, elapsedMin + 1);
      clock.setOverride(new Date(startMs + elapsedMin * 60000));
      const frac = elapsedMin / 180;
      dawnEl.style.opacity = String(Math.min(0.45, frac * 0.45));
      if (elapsedMin >= 90) desk.classList.add('rt-dusk');
      if (elapsedMin >= 150) {
        seamEl.classList.add('urgent');
        desk.classList.add('rt-urgent');
      }
      if (elapsedMin >= 180) {
        finish();
      }
    }, 1000);

    async function finish() {
      if (finishing) return;
      finishing = true;
      paused = true;
      clearTimeout(holdCueTimer);
      clearInterval(tickTimer);
      audio.hold(false);
      // 若输入框里还有未失焦的名字，顺手提交一次
      const pendingName = nameInput.value.trim();
      if (pendingName && pendingName !== (store.state.ritual.name || '')) {
        await store.act('ritual.name', { name: pendingName });
      }
      const isVnLinked = document.getElementById('desktop')?.classList.contains('vn-linked');
      const j = await store.act('ritual.finish');
      if (!j.ok) {
        finishing = false;
        paused = false;
        overlays.toast('', j.msg || '无法完成。');
        return;
      }
      enteredEnding = true;
      clock.setOverride(null);
      desk.classList.remove('night', 'rt-dusk', 'rt-urgent', 'rt-flash');
      if (isVnLinked && window.__HIFUU_VN__?.sceneManager) {
        desk.classList.add('rt-flash');
        setTimeout(() => {
          desk.classList.remove('rt-flash');
          window.__HIFUU_VN__.sceneManager.returnToStoryFromDesktop();
        }, 480);
        return;
      }
      const e = j.result.ending;
      overlays.showEnding(e, {
        onEnterEpilogue(end) {
          epilogueController.apply(end);
        },
        async onNewLoop() {
          Object.keys(localStorage).forEach(k => { if (k.startsWith('hifuu_mnote_')) localStorage.removeItem(k); });
          Object.keys(sessionStorage).forEach(k => { if (k.startsWith('hifuu_ep_im_')) sessionStorage.removeItem(k); });
          await store.act('reset');
          location.reload();
        }
      });
    }

    reachBtn.addEventListener('click', () => finish());

    stayBtn.addEventListener('click', async () => {
      if (finishing) return;
      paused = true;
      await store.act('ritual.choice', { choice: 'stay' });
      finish();
    });

    const leaveFoot = body.querySelector('.rt-foot');
    leaveBtn.addEventListener('click', () => {
      if (finishing || leaveFoot.querySelector('.rt-inline-confirm')) return;
      paused = true;
      leaveBtn.classList.add('hidden');
      const box = document.createElement('div');
      box.className = 'rt-inline-confirm';
      box.innerHTML = `
        <span>确定收回手，靠着石壁坐到天亮？</span>
        <div class="rt-cf-btns">
          <button type="button" class="rt-quiet-btn" data-cf="ok">确认坐到天亮</button>
          <button type="button" class="rt-quiet-btn" data-cf="cancel">继续尝试</button>
        </div>`;
      leaveFoot.appendChild(box);
      box.querySelector('[data-cf="cancel"]').addEventListener('click', () => {
        box.remove();
        leaveBtn.classList.remove('hidden');
        paused = false;
      });
      box.querySelector('[data-cf="ok"]').addEventListener('click', async () => {
        box.remove();
        // 2 秒快进至 06:17
        const fromMin = elapsedMin;
        const steps = 20;
        for (let i = 1; i <= steps; i++) {
          const m = Math.round(fromMin + (180 - fromMin) * (i / steps));
          clock.setOverride(new Date(startMs + m * 60000));
          dawnEl.style.opacity = String(Math.min(0.45, (m / 180) * 0.45));
          await new Promise(r => setTimeout(r, 100));
        }
        await store.act('ritual.choice', { choice: 'leave' });
        finish();
      });
    });

    win.onDestroy(() => {
      clearTimeout(holdCueTimer);
      clearInterval(tickTimer);
      offDeskDrop();
      window.removeEventListener('pointerup', endHold);
      window.removeEventListener('pointercancel', endHold);
      audio.hold(false);
      desk.classList.remove('night');
      if (!enteredEnding) {
        clock.setOverride(null);
        audio.bed('hum');
        if (store.world && store.world.ambience === 'rain') {
          audio.ambience('rain', { volume: 0.32, fade: 700 });
        } else {
          audio.ambience(null, { fade: 600 });
        }
      }
    });

    refresh();
  }
};
