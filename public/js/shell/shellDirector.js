/* shellDirector.js — 独立 Shell 架构总控（Intro 序幕预缓存 ↔ Title 主菜单 ↔ Curtain 淡入淡出） */
import { audio } from '../ui/audio.js';
import { FxOverlay, fxRegistry } from '../fx/index.js';
import { Preloader } from './preloader.js';
import { IntroScene } from './introScene.js';
import { TitleMenuScene } from './titleMenuScene.js';

export class ShellDirector {
  constructor({ shellRoot, onMenuAction = () => {}, isModalOpen = () => false } = {}) {
    this.shellRoot = shellRoot;
    this.onMenuAction = onMenuAction;
    this.isModalOpen = isModalOpen;

    this.preloader = new Preloader();
    this.introScene = new IntroScene();
    this.titleScene = new TitleMenuScene();
    this.titleFx = null;

    this.slots = { introBg: null, titleBg: null, titleChar: null, titleLogo: null };
    this.tier1 = [];
    this.activeScreen = null; // null | 'intro' | 'title'
    this._titleMounted = false;
    this._lastHasAutoSave = false;

    this.introEl = null;
    this.titleEl = null;
    this.curtainEl = null;
    this._ensureDom();
  }

  _ensureDom() {
    if (!this.shellRoot) return;
    this.shellRoot.innerHTML = `
      <section id="th-intro" class="hidden" aria-label="序幕与资源预缓存"></section>
      <section id="th-title" class="hidden" aria-label="标题主菜单"></section>
      <div class="th-shell-curtain" aria-hidden="true"></div>`;
    this.introEl = this.shellRoot.querySelector('#th-intro');
    this.titleEl = this.shellRoot.querySelector('#th-title');
    this.curtainEl = this.shellRoot.querySelector('.th-shell-curtain');
  }

  _fadeCurtain(on, ms = 320) {
    if (!this.curtainEl) return Promise.resolve();
    this.curtainEl.style.transitionDuration = `${ms}ms`;
    this.curtainEl.classList.toggle('is-black', !!on);
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async runIntroAndPreload() {
    this.activeScreen = 'intro';
    this.shellRoot?.classList.remove('hidden');
    this.titleScene.hide();
    this.introScene.mount(this.introEl, { slots: this.slots });

    const result = await this.preloader.run(progress => {
      this.introScene.setProgress(progress);
    });

    this.slots = result.slots || this.slots;
    this.tier1 = result.tier1 || [];

    // 若服务端存在自定义 introBg，立即热更新给当前 Intro 展示
    if (this.slots.introBg && !this.introScene.bgImg) {
      const img = new Image();
      img.onload = () => { this.introScene.bgImg = img; };
      img.src = this.slots.introBg;
    }

    await this.introScene.waitUntilDone();
    await this._fadeCurtain(true, 340);
    this.introScene.unmount();
    return result;
  }

  async preloadHeadless() {
    const result = await this.preloader.run(() => {});
    this.slots = result.slots || this.slots;
    this.tier1 = result.tier1 || [];
    return result;
  }

  _mountTitleIfNeeded() {
    if (this._titleMounted || !this.titleEl) return;
    this._titleMounted = true;
    this.titleScene.mount(this.titleEl, {
      slots: this.slots,
      onAction: act => this.onMenuAction(act),
      isModalOpen: () => this.isModalOpen()
    });
    const fxHost = this.titleScene.getFxHost();
    if (fxHost) {
      this.titleFx = new FxOverlay({
        container: fxHost,
        layers: ['back', 'front', 'screen'],
        registry: fxRegistry
      });
    }
  }

  async showTitle({ hasAutoSave = false, animate = true } = {}) {
    this._lastHasAutoSave = !!hasAutoSave;
    this.activeScreen = 'title';
    this.shellRoot?.classList.remove('hidden');
    this.introScene.unmount();
    this._mountTitleIfNeeded();

    if (animate && !this.curtainEl?.classList.contains('is-black')) {
      await this._fadeCurtain(true, 220);
    }

    this.titleScene.show({ hasAutoSave: !!hasAutoSave });

    if (this.titleFx) {
      this.titleFx.start();
      this.titleFx.setState([
        { id: 'dust', layer: 'front', params: { level: 0.65, count: 28, color: '#eef8ff' } },
        { id: 'vignette', layer: 'screen', params: { level: 0.26, color: '#070a12' } }
      ]);
    }

    audio.music('gymnopedie1', { volume: 0.34, fade: 1400, loop: true });
    audio.bed(null);
    audio.ambience(null, { fade: 800 });

    this.preloader.warmTier1(this.tier1);

    await this._fadeCurtain(false, 420);
  }

  async replayIntro() {
    await this._fadeCurtain(true, 280);
    this.titleFx?.stop();
    this.titleScene.hide();
    this.activeScreen = 'intro';

    this.introScene.mount(this.introEl, {
      slots: this.slots,
      minDurationMs: 2200,
      replayMode: true
    });
    await this._fadeCurtain(false, 280);

    const steps = [
      [18, '读取青海波纹样...'],
      [42, '核验界面槽位缓存...'],
      [68, '预热音频与立绘...'],
      [92, '校对 03:17 边界...'],
      [100, '准备就绪']
    ];
    let i = 0;
    const timer = setInterval(() => {
      if (this.activeScreen !== 'intro' || i >= steps.length) {
        clearInterval(timer);
        return;
      }
      const [percent, label] = steps[i++];
      this.introScene.setProgress({ percent, label, done: percent >= 100 });
    }, 360);

    await this.introScene.waitUntilDone();
    clearInterval(timer);
    await this._fadeCurtain(true, 320);
    this.introScene.unmount();
    await this.showTitle({ hasAutoSave: this._lastHasAutoSave, animate: false });
  }

  hide() {
    this.activeScreen = null;
    this.introScene.unmount();
    this.titleScene.hide();
    this.titleFx?.stop();
    this.curtainEl?.classList.remove('is-black');
    this.shellRoot?.classList.add('hidden');
  }

  getTitleFx() {
    return this.titleFx;
  }
}
