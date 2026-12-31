/* sceneManager.js - 顶层可复用场景控制器（Title / VN Stage / XP Desktop / Ending） */
import { store } from '../core/store.js';
import { clock } from '../core/clock.js';
import { audio } from '../ui/audio.js';
import { wm } from '../ui/wm.js';
import { renderDesktop, openFile } from '../ui/desktop.js';
import { fogController } from '../dramaturgy/fogController.js';
import { VM_STATE } from './storyRunner.js';
import { revealFlipButton } from './choiceFlip.js';
import { EndingCreditsPlayer } from './endingCreditsPlayer.js';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SceneManager {
  constructor({ runner, renderer, vnRoot, shellDirector, desktopEl, bootEl, desktopBarEl, endingEl, onShowModal, isModalOpen }) {
    this.runner = runner;
    this.renderer = renderer;
    this.vnRoot = vnRoot;
    this.shellDirector = shellDirector || null;
    this.desktopEl = desktopEl;
    this.bootEl = bootEl;
    this.desktopBarEl = desktopBarEl;
    this.endingEl = endingEl;
    this.onShowModal = onShowModal || (() => {});
    this.isModalOpen = isModalOpen || (() => false);

    this.activeScene = null; // 'title' | 'stage' | 'desktop' | 'ending'
    this.linkedDesktop = false;
    this.pendingDesktopReturn = false;
    this.creditsPlayer = new EndingCreditsPlayer({ host: document.body });

    this._syncBarListener = null;
  }

  get titleFx() {
    return this.shellDirector ? this.shellDirector.getTitleFx() : null;
  }

  _hideAll() {
    this.vnRoot?.querySelector('#vn-stage-wrap')?.classList.add('hidden');
    this.endingEl?.classList.add('hidden');
    this.desktopBarEl?.classList.add('hidden');
  }

  async switchToTitle() {
    this.activeScene = 'title';
    this.linkedDesktop = false;
    this.creditsPlayer?.stop();
    this.renderer.stop();
    this.renderer.hideCg?.('none');
    fogController.setPaused(true);

    this.bootEl?.classList.add('hidden');
    this.desktopEl?.classList.add('hidden');
    this.desktopEl?.classList.remove('vn-linked');
    this.vnRoot?.classList.add('hidden');
    this._hideAll();

    const hasAuto = !!(store.state && store.state.vn && store.state.vn.storyId === this.runner.compiled.meta.id && store.state.vn.hash === this.runner.compiled.hash);
    if (this.shellDirector) {
      await this.shellDirector.showTitle({ hasAutoSave: hasAuto });
    }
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
    this.renderer.hideCg?.('none');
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
    this.shellDirector?.hide();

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

    clearTimeout(this._waitBeatTimer);
    this._waitBeatTimer = null;
    const st = this.runner.state;
    if (st === VM_STATE.WAIT_TEXT) {
      this.renderer.renderText(this.runner.currentText);
    } else if (st === VM_STATE.WAIT_BEAT && this.runner.waitBeat) {
      const wb = this.runner.waitBeat;
      this.renderer.textboxEl?.classList.add('hidden');
      const delay = this.renderer.skipMode ? 30 : wb.ms;
      this._waitBeatTimer = setTimeout(() => {
        this._waitBeatTimer = null;
        if (this.activeScene === 'stage' && this.runner.state === VM_STATE.WAIT_BEAT) {
          this.runner.finishWaitBeat();
          this.syncStageFromRunner();
        }
      }, delay);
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
    } else if (st === VM_STATE.WAIT_CREDITS && this.runner.pendingCredits) {
      const pc = this.runner.pendingCredits;
      const manifestRef = pc.src || `stories/${pc.id}.credits.json`;
      this.activeScene = 'ending';
      this.renderer.stop();
      this.creditsPlayer.play(manifestRef, {
        audio,
        bgm: pc.bgm,
        vol: pc.vol,
        stats: {
          bond: this.runner.getProp('bond'),
          resolve: this.runner.getProp('resolve'),
          bTrust: this.runner.getProp('b_trust'),
          clues: this.runner.getProp('desktop_clues')
        },
        onReturnMainPage: () => {
          this.runner.finishCredits();
          if (this.runner.state === VM_STATE.END) this.switchToTitle();
          else {
            this._enterStage();
            this.syncStageFromRunner();
          }
        }
      });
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
    if (this.runner.state === VM_STATE.WAIT_BEAT) {
      if (this.runner.waitBeat && this.runner.waitBeat.skippable) {
        clearTimeout(this._waitBeatTimer);
        this._waitBeatTimer = null;
        this.runner.finishWaitBeat();
        this.syncStageFromRunner();
      }
      return;
    }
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
    audio.voice.ensureStopped();
    audio.crtPower('in');
    audio.ambience(null, { fade: 450 });
    this.activeScene = 'desktop';
    this.linkedDesktop = true;

    await Promise.all([
      store.act('vn.syncDesktop', { day: task.day }),
      new Promise(r => setTimeout(r, 380))
    ]);
    this.renderer.stop();
    this.shellDirector?.hide();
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
    this.shellDirector?.hide();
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
        <button type="button" class="vn-db-return" data-act="back-title">返回主菜单</button>`;
      const btn = this.desktopBarEl.querySelector('[data-act="back-title"]');
      if (btn) {
        revealFlipButton(btn, 180);
        btn.addEventListener('click', () => this.switchToTitle());
      }
    }
  }

  _buildDesktopObjectives(day) {
    const st = store.state || {};
    const f = st.flags || {};
    const r = st.ritual || {};
    const openById = async id => {
      const file = (store.world?.files || []).concat(store.world?.trash || []).find(x => x.id === id);
      if (file) openFile(file);
    };
    if (day >= 13) {
      return [
        { done: !!r.hat, label: '归还帽子', action: () => wm.open('ritual', {}) },
        { done: !!(r.name && r.name.trim()), label: '写下全名', action: () => wm.open('ritual', {}) },
        { done: Number(r.holdMax) >= 3170, label: '长按石碑 3.17s', action: () => wm.open('ritual', {}) }
      ];
    }
    if (day >= 12) {
      return [
        { done: !!f.met_b, label: '查明 localhost:3170', action: () => wm.open('cmd', {}) },
        { done: !!f.read_blank, label: '显影燕石卷四', action: () => openById('book4') },
        { done: !!f.extrapolated, label: '观测日志外推', action: () => wm.open('log', {}) },
        { done: !!f.cert_roster, label: '查看名录页', action: () => wm.open('browser', {}) }
      ];
    }
    return [
      { done: !!f.ev_bounce, label: '阅读退信报告', action: () => wm.open('mail', {}) },
      { done: !!f.ev_rec, label: '听取现场录音', action: () => openById('rec1130') },
      { done: !!f.ev_curve, label: '比对刻痕间距', action: () => openById('p01') },
      { done: !!f.note_kept, label: '写下「她存在」便签', action: () => wm.open('notes', {}) }
    ];
  }

  _mountDesktopReturnBar(task) {
    if (!this.desktopBarEl) return;
    let collapsed = false;
    const render = () => {
      const evCount = (store.state && store.state.evCount) || 0;
      const day = store.day();
      const objs = this._buildDesktopObjectives(day);
      const pillsHtml = objs.map((o, i) => `
        <button type="button" class="vn-db-pill${o.done ? ' is-done' : ''}" data-obj-idx="${i}">
          <span class="vn-db-mark">${o.done ? '✓' : '○'}</span>${escapeHtml(o.label)}
        </button>`).join('');
      this.desktopBarEl.classList.remove('hidden');
      this.desktopBarEl.classList.toggle('is-collapsed', collapsed);
      this.desktopBarEl.innerHTML = `
        <div class="vn-db-top">
          <div class="vn-db-badge">第 ${day} 天</div>
          <div class="vn-db-goal">${escapeHtml(task.goal || '检查电脑中的线索')}</div>
          <div class="vn-db-ev">证据 <b>${evCount}/5</b></div>
          <button type="button" class="vn-db-toggle" data-act="toggle-tray">${collapsed ? '展开清单' : '收起清单'}</button>
          <button type="button" class="vn-db-return" data-act="return-story">合上电脑，回到现场</button>
        </div>
        ${collapsed ? '' : `<div class="vn-db-pills">${pillsHtml}</div>`}`;
      this.desktopBarEl.querySelectorAll('[data-obj-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          audio.play('click');
          const item = objs[Number(btn.dataset.objIdx)];
          if (item && item.action) item.action();
        });
      });
      this.desktopBarEl.querySelector('[data-act="toggle-tray"]')?.addEventListener('click', () => {
        collapsed = !collapsed;
        render();
      });
      const retBtn = this.desktopBarEl.querySelector('[data-act="return-story"]');
      if (retBtn) {
        revealFlipButton(retBtn, 80);
        retBtn.addEventListener('click', () => this.returnToStoryFromDesktop());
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
    const r = st.ritual || {};
    const extFlags = {};
    [
      'ev_curve', 'ev_rec', 'ev_bounce', 'ev_page3170', 'ev_sketch',
      'cert_roster', 'cert_title', 'extrapolated', 'read_blank',
      'met_b', 'ping317', 'note_kept'
    ].forEach(k => {
      if (f[k]) extFlags[k] = true;
    });
    if (Array.isArray(st.imSent) && st.imSent.length > 0) extFlags.im_has_sent = true;
    if (r.hat) extFlags.ritual_hat = true;
    if (r.hat && r.name && String(r.name).trim() && Number(r.holdMax) >= 3170) extFlags.ritual_done = true;
    if (r.choice === 'stay') extFlags.ritual_choice_stay = true;
    if (r.choice === 'leave') extFlags.ritual_choice_leave = true;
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
    audio.crtPower('out');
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
    this.shellDirector?.hide();
    if (!this.endingEl) return;
    this.vnRoot?.classList.remove('hidden');
    this._hideAll();
    this.endingEl.classList.remove('hidden');
    this.endingEl.dataset.ending = info.id;
    const clues = this.runner.getProp('desktop_clues');
    const bond = this.runner.getProp('bond');
    const resolve = this.runner.getProp('resolve');
    const bTrust = this.runner.getProp('b_trust');

    if (info.creditsSrc || info.creditsId) {
      const manifestRef = info.creditsSrc || `stories/${info.creditsId}.credits.json`;
      this.endingEl.classList.add('hidden');
      this.creditsPlayer.play(manifestRef, {
        audio,
        bgm: info.creditsBgm || null,
        vol: info.creditsVol != null ? info.creditsVol : null,
        stats: { bond, resolve, bTrust, clues },
        onReturnMainPage: () => this.switchToTitle()
      });
      return;
    }

    this.endingEl.innerHTML = `
      <div class="vn-end-card">
        <div class="vn-end-code">${escapeHtml(info.id)}</div>
        <h2 class="vn-end-title">${escapeHtml(info.title)}</h2>
        <p class="vn-end-sub">${escapeHtml(info.subtitle)}</p>
        <div class="vn-end-stats">
          <span>羁绊 ${bond}</span>
          <span>决意 ${resolve}</span>
          <span>镜侧信赖 ${bTrust}</span>
          <span>桌面证据 ${clues}/5</span>
        </div>
        <div class="vn-end-actions">
          <button type="button" class="vn-title-btn" data-end="title">返回标题</button>
          <button type="button" class="vn-title-btn" data-end="restart">重走十三日</button>
        </div>
      </div>`;

    const btns = this.endingEl.querySelectorAll('.vn-title-btn');
    btns.forEach((b, i) => revealFlipButton(b, 260 + i * 110));
    this.endingEl.querySelector('[data-end="title"]')?.addEventListener('click', () => this.switchToTitle());
    this.endingEl.querySelector('[data-end="restart"]')?.addEventListener('click', () => this.startNewGame());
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
