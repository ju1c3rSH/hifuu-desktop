/* sceneManager.js - 顶层可复用场景控制器（Title / VN Stage / XP Desktop / Ending） */
import { store } from '../core/store.js';
import { clock } from '../core/clock.js';
import { audio } from '../ui/audio.js';
import { wm } from '../ui/wm.js';
import { renderDesktop, openFile } from '../ui/desktop.js';
import { fogController } from '../dramaturgy/fogController.js';
import { FxOverlay, fxRegistry } from '../fx/index.js';
import { VM_STATE } from './storyRunner.js';
import { revealFlipButton } from './choiceFlip.js';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SceneManager {
  constructor({ runner, renderer, vnRoot, titleEl, desktopEl, bootEl, desktopBarEl, endingEl, onShowModal, isModalOpen }) {
    this.runner = runner;
    this.renderer = renderer;
    this.vnRoot = vnRoot;
    this.titleEl = titleEl;
    this.desktopEl = desktopEl;
    this.bootEl = bootEl;
    this.desktopBarEl = desktopBarEl;
    this.endingEl = endingEl;
    this.onShowModal = onShowModal || (() => {});
    this.isModalOpen = isModalOpen || (() => false);

    this.activeScene = null; // 'title' | 'stage' | 'desktop' | 'ending'
    this.linkedDesktop = false;
    this.pendingDesktopReturn = false;

    const titleFxHost = this.titleEl && this.titleEl.querySelector('.vn-title-fx-host');
    this.titleFx = titleFxHost
      ? new FxOverlay({ container: titleFxHost, layers: ['back', 'front', 'screen'], registry: fxRegistry })
      : null;

    this._syncBarListener = null;
  }

  _hideAll() {
    this.titleEl?.classList.add('hidden');
    this.vnRoot?.querySelector('#vn-stage-wrap')?.classList.add('hidden');
    this.endingEl?.classList.add('hidden');
    this.desktopBarEl?.classList.add('hidden');
  }

  switchToTitle() {
    this.activeScene = 'title';
    this.linkedDesktop = false;
    this.renderer.stop();
    fogController.setPaused(true);

    this.bootEl?.classList.add('hidden');
    this.desktopEl?.classList.add('hidden');
    this.desktopEl?.classList.remove('vn-linked');
    this.vnRoot?.classList.remove('hidden');
    this._hideAll();
    this.titleEl?.classList.remove('hidden');

    if (this.titleFx) {
      this.titleFx.start();
      this.titleFx.setState([
        { id: 'dust', layer: 'front', params: { level: 0.72, count: 32, color: '#f5dfc0' } },
        { id: 'vignette', layer: 'screen', params: { level: 0.36, color: '#070a10' } }
      ]);
    }

    // 标题按钮「翻转 -> 显示」交错入场
    const btns = Array.from(this.titleEl?.querySelectorAll('.vn-title-btn') || []);
    const hasAuto = !!(store.state && store.state.vn && store.state.vn.storyId === this.runner.compiled.meta.id && store.state.vn.hash === this.runner.compiled.hash);
    const contBtn = this.titleEl?.querySelector('[data-title-act="continue"]');
    if (contBtn) contBtn.classList.toggle('hidden', !hasAuto);

    let delay = 140;
    btns.forEach(btn => {
      if (btn.classList.contains('hidden')) return;
      revealFlipButton(btn, delay);
      delay += 85;
    });

    audio.music('gymnopedie1', { volume: 0.32, fade: 1400, loop: true });
    audio.ambience(null, { fade: 800 });
  }

  async startNewGame() {
    audio.play('click');
    await store.act('vn.reset', { resetDesktop: false });
    this.runner.reset();
    this._enterStage();
    this.runner.proceed();
    this.syncStageFromRunner();
    this.autoSave();
  }

  async jumpToChapter(label, preset = {}) {
    audio.play('click');
    if (!this.runner.jumpToLabel(label, preset)) {
      audio.play('error');
      return false;
    }
    this._enterStage();
    this.renderer.hideProp?.();
    this.renderer.clearChoices?.();
    this.renderer.clearExplore?.();
    this.runner.proceed();
    this.syncStageFromRunner();
    this.autoSave();
    return true;
  }

  async continueGame() {
    const snap = store.state && store.state.vn;
    if (!snap) return this.startNewGame();
    await this.loadSnapshot(snap);
  }

  async loadSnapshot(snap) {
    if (!this.runner.deserialize(snap)) {
      audio.play('error');
      return false;
    }
    this._enterStage();
    if (this.runner.state === VM_STATE.WAIT_DESKTOP && this.runner.desktopTask) {
      await this.enterDesktopFromStory(this.runner.desktopTask);
      return true;
    }
    if (this.runner.state === VM_STATE.ENDING && this.runner.endingInfo) {
      this._showEnding(this.runner.endingInfo);
      return true;
    }
    await this.renderer.restoreFromRunner({
      onChoose: idx => this.handleChoose(idx),
      onHotspot: id => this.handleHotspot(id),
      onExitExplore: () => this.handleExitExplore()
    });
    if (this.runner.currentBgm) {
      audio.music(this.runner.currentBgm, { volume: this.runner.currentBgmVol, fade: 900, loop: true });
    }
    return true;
  }

  _enterStage() {
    this.activeScene = 'stage';
    this.linkedDesktop = false;
    fogController.setPaused(true);
    this.titleFx?.stop();

    this.bootEl?.classList.add('hidden');
    this.desktopEl?.classList.add('hidden');
    this.desktopEl?.classList.remove('vn-linked');
    this.vnRoot?.classList.remove('hidden');
    this._hideAll();
    this.vnRoot?.querySelector('#vn-stage-wrap')?.classList.remove('hidden');
    this.renderer.start();
  }

  syncStageFromRunner() {
    const events = this.runner.drainEvents();
    this.renderer.applyEvents(events);

    const st = this.runner.state;
    if (st === VM_STATE.WAIT_TEXT) {
      this.renderer.renderText(this.runner.currentText);
    } else if (st === VM_STATE.WAIT_CHOICE) {
      this.renderer.renderChoices(this.runner.pendingChoice, idx => this.handleChoose(idx));
    } else if (st === VM_STATE.WAIT_EXPLORE) {
      this.renderer.renderExplore(
        this.runner.hotspots,
        this.runner.exploreConfig,
        id => this.handleHotspot(id),
        () => this.handleExitExplore()
      );
    } else if (st === VM_STATE.WAIT_DESKTOP && this.runner.desktopTask) {
      this.autoSave();
      setTimeout(() => {
        if (this.activeScene === 'stage' && this.runner.state === VM_STATE.WAIT_DESKTOP) {
          this.enterDesktopFromStory(this.runner.desktopTask);
        }
      }, 240);
    } else if (st === VM_STATE.ENDING && this.runner.endingInfo) {
      this.autoSave();
      this._showEnding(this.runner.endingInfo);
    } else if (st === VM_STATE.END) {
      this.switchToTitle();
    } else if (st === VM_STATE.ERROR) {
      console.error('StoryRunner ERROR:', this.runner.error);
      this.renderer.renderText({ spkName: '系统', text: `脚本运行异常：${this.runner.error}` }, { instant: true });
    }
  }

  handleStageClick() {
    if (this.activeScene !== 'stage' || this.isModalOpen()) return;
    if (this.runner.state !== VM_STATE.WAIT_TEXT) return;
    if (this.renderer.isTyping) {
      this.renderer.finishTyping();
      return;
    }
    this.runner.advanceText();
    this.syncStageFromRunner();
    if (this.runner.state === VM_STATE.WAIT_TEXT && this.runner.pc % 6 === 0) {
      this.autoSave();
    }
  }

  handleChoose(visibleIndex) {
    if (this.activeScene !== 'stage') return;
    this.runner.choose(visibleIndex);
    this.syncStageFromRunner();
    this.autoSave();
  }

  handleHotspot(id) {
    if (this.activeScene !== 'stage') return;
    this.runner.clickHotspot(id);
    this.syncStageFromRunner();
    this.autoSave();
  }

  handleExitExplore() {
    if (this.activeScene !== 'stage') return;
    this.runner.exitExplore();
    this.syncStageFromRunner();
    this.autoSave();
  }

  /**
   * 从多场景演出切入 Windows XP 桌面调查模式
   */
  async enterDesktopFromStory(task) {
    this.renderer.playTransition('crt-in');
    this.renderer.stop();
    this.titleFx?.stop();
    this.activeScene = 'desktop';
    this.linkedDesktop = true;

    await store.act('vn.syncDesktop', { day: task.day });
    clock.sync();

    this.vnRoot?.classList.add('hidden');
    this.bootEl?.classList.add('hidden');
    this.desktopEl?.classList.remove('hidden');
    this.desktopEl?.classList.add('vn-linked');
    renderDesktop();
    store.emit('day');

    audio.play('open');
    audio.bed('hum');
    if (store.world && store.world.ambience === 'rain') {
      audio.ambience('rain', { volume: 0.3, fade: 900 });
    } else {
      audio.ambience(null, { fade: 700 });
    }
    fogController.setPaused(false);

    this._mountDesktopReturnBar(task);

    // 若剧本指定了默认打开的应用或文件
    if (task.open) {
      const appNames = ['mail', 'im', 'browser', 'log', 'cmd', 'explorer', 'system', 'ritual'];
      if (appNames.includes(task.open)) {
        setTimeout(() => wm.open(task.open, {}), 260);
      } else {
        const file = (store.world.files || []).concat(store.world.trash || []).find(f => f.id === task.open);
        if (file) setTimeout(() => openFile(file), 260);
      }
    }
  }

  /**
   * 从标题页进入经典完整版 XP 桌面（独立模式，带返回标题按钮）
   */
  enterStandaloneDesktop() {
    audio.play('startup');
    this.renderer.stop();
    this.titleFx?.stop();
    this.activeScene = 'desktop';
    this.linkedDesktop = false;

    this.vnRoot?.classList.add('hidden');
    this.bootEl?.classList.add('hidden');
    this.desktopEl?.classList.remove('hidden');
    this.desktopEl?.classList.remove('vn-linked');
    renderDesktop();
    clock.sync();
    store.emit('update', { type: 'mode' });
    audio.bed('hum');
    if (store.world && store.world.ambience === 'rain') {
      audio.ambience('rain', { volume: 0.32, fade: 900 });
    }
    fogController.setPaused(false);

    if (this.desktopBarEl) {
      this.desktopBarEl.classList.remove('hidden');
      this.desktopBarEl.innerHTML = `
        <div class="vn-db-goal">经典桌面模式 · ${escapeHtml((store.world && store.world.date) || '')}</div>
        <button type="button" class="vn-db-return" data-act="back-title">返回标题画面</button>`;
      const btn = this.desktopBarEl.querySelector('[data-act="back-title"]');
      if (btn) {
        revealFlipButton(btn, 180);
        btn.addEventListener('click', () => this.switchToTitle());
      }
    }
  }

  _mountDesktopReturnBar(task) {
    if (!this.desktopBarEl) return;
    const render = () => {
      const evCount = (store.state && store.state.evCount) || 0;
      const day = store.day();
      this.desktopBarEl.classList.remove('hidden');
      this.desktopBarEl.innerHTML = `
        <div class="vn-db-badge">PC · DAY ${String(day).padStart(2, '0')}</div>
        <div class="vn-db-goal">${escapeHtml(task.goal || '检查电脑中的线索')}</div>
        <div class="vn-db-ev">异常证据 <b>${evCount}/5</b></div>
        <button type="button" class="vn-db-return" data-act="return-story">离开电脑 · 回到场景</button>`;
      const btn = this.desktopBarEl.querySelector('[data-act="return-story"]');
      if (btn) {
        revealFlipButton(btn, 120);
        btn.addEventListener('click', () => this.returnToStoryFromDesktop());
      }
    };
    render();
    if (this._syncBarListener) this._syncBarListener();
    this._syncBarListener = store.on('update', () => {
      if (this.activeScene === 'desktop' && this.linkedDesktop) render();
    });
  }

  _collectDesktopSyncData() {
    const st = store.state || {};
    const f = st.flags || {};
    const extFlags = {};
    [
      'ev_curve', 'ev_rec', 'ev_bounce', 'ev_page3170', 'ev_sketch',
      'cert_roster', 'cert_title', 'extrapolated', 'read_blank',
      'met_b', 'ping317', 'note_kept'
    ].forEach(k => {
      if (f[k]) extFlags[k] = true;
    });
    if (Array.isArray(st.imSent) && st.imSent.length > 0) extFlags.im_has_sent = true;
    if (st.ritual && st.ritual.hat) extFlags.ritual_hat = true;
    return {
      extFlags,
      extProps: { desktop_clues: Number(st.evCount) || 0 }
    };
  }

  returnToStoryFromDesktop() {
    if (this.pendingDesktopReturn) return;
    this.pendingDesktopReturn = true;
    audio.play('close');
    audio.bed(null);
    audio.ambience(null, { fade: 500 });
    fogController.setPaused(true);
    if (this._syncBarListener) {
      this._syncBarListener();
      this._syncBarListener = null;
    }

    const { extFlags, extProps } = this._collectDesktopSyncData();
    this._enterStage();
    this.renderer.playTransition('crt-out');
    this.runner.returnFromDesktop(extFlags, extProps);
    this.syncStageFromRunner();
    this.autoSave();
    this.pendingDesktopReturn = false;
  }

  _showEnding(info) {
    this.activeScene = 'ending';
    this.renderer.stop();
    if (!this.endingEl) return;
    this._hideAll();
    this.endingEl.classList.remove('hidden');
    this.endingEl.dataset.ending = info.id;
    const clues = this.runner.getProp('desktop_clues');
    const bond = this.runner.getProp('bond');
    const bTrust = this.runner.getProp('b_trust');

    this.endingEl.innerHTML = `
      <div class="vn-end-card">
        <div class="vn-end-code">${escapeHtml(info.id)}</div>
        <h2 class="vn-end-title">${escapeHtml(info.title)}</h2>
        <p class="vn-end-sub">${escapeHtml(info.subtitle)}</p>
        <div class="vn-end-stats">
          <span>羁绊 ${bond}</span>
          <span>镜侧信赖 ${bTrust}</span>
          <span>桌面证据 ${clues}/5</span>
        </div>
        <div class="vn-end-actions">
          <button type="button" class="vn-title-btn" data-end="title">返回标题</button>
          <button type="button" class="vn-title-btn" data-end="desktop">前往尾声桌面</button>
        </div>
      </div>`;

    const btns = this.endingEl.querySelectorAll('.vn-title-btn');
    btns.forEach((b, i) => revealFlipButton(b, 260 + i * 110));
    this.endingEl.querySelector('[data-end="title"]')?.addEventListener('click', () => this.switchToTitle());
    this.endingEl.querySelector('[data-end="desktop"]')?.addEventListener('click', () => this.enterStandaloneDesktop());
  }

  autoSave() {
    if (!store.state || this.runner.state === VM_STATE.IDLE || this.runner.state === VM_STATE.ERROR) return;
    const snap = this.runner.serialize();
    store.act('vn.save', { slot: 'auto', snapshot: snap });
  }

  async saveToSlot(slot) {
    const snap = this.runner.serialize();
    const res = await store.act('vn.save', { slot: String(slot), snapshot: snap });
    return res && res.ok;
  }

  async loadFromSlot(slot) {
    const res = await store.act('vn.load', { slot: String(slot) });
    const snap = res && res.result && res.result.snapshot;
    if (!snap) return false;
    return this.loadSnapshot(snap);
  }
}
