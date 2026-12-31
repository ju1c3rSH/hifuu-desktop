/* vnBootstrap.js - 装配多场景 VN 引擎、可插拔 FX 工坊与模态框（与经典桌面无缝互通） */
import { store } from '../core/store.js';
import { audio } from '../ui/audio.js';
import { FxOverlay, fxRegistry, createParticleEffect } from '../fx/index.js';
import { ShellDirector } from '../shell/shellDirector.js';
import { openMusicRoomModal, openManualModal } from '../shell/submenus.js';
import { parseScript } from './scriptParser.js';
import { StoryRunner } from './storyRunner.js';
import { StageRenderer } from './stageRenderer.js';
import { SceneManager } from './sceneManager.js';

const CHAPTER_CATALOG = [
  { id: 'ch01', num: '01', title: '广重号',           world: 'A',    sub: '11/29 夜 · 东京→京都夜车' },
  { id: 'ch02', num: '02', title: '高雄的脉动',       world: 'A',    sub: '11/30 晨 · 废神社与地下石室' },
  { id: 'ch03', num: '03', title: '不存在的莲子',     world: 'B',    sub: '11/30 晨 · 复诊单与长廊' },
  { id: 'ch04', num: '04', title: '冷漠的物理学者',   world: 'B',    sub: '11/30 · 教务处、八云展与空椅' },
  { id: 'ch05', num: '05', title: '四百页',           world: 'B',    sub: '12/01 夜 · 素描本与留钥退场' },
  { id: 'ch06', num: '06', title: '抽屉里的荷叶帽',   world: 'A',    sub: '12/02 · USAMI-PC 与红笔便签' },
  { id: 'ch07', num: '07', title: '异常常数',         world: 'B',    sub: '12/02 夜 · 3.17 与空白取景', preset: { flags: { saw_sketchbook: true }, props: { bond: 52, resolve: 42 } } },
  { id: 'ch08', num: '08', title: '13→3.17',         world: 'A',    sub: '12/04 · 波形拟合与首梦日志', preset: { flags: { saw_sketchbook: true }, props: { bond: 54, resolve: 46, b_trust: 38 } } },
  { id: 'ch09', num: '09', title: '消失',             world: 'B',    sub: '12/04 · 便利店与五楼同屋',   preset: { flags: { saw_sketchbook: true }, props: { bond: 56, resolve: 48, b_trust: 44 } } },
  { id: 'ch10', num: '10', title: '两个世界的同一天', world: 'A',    sub: '12/09 · 扣相框与微笑正脸',   preset: { flags: { saw_sketchbook: true }, props: { bond: 58, resolve: 50, b_trust: 48 } } },
  { id: 'ch11', num: '11', title: '看星',             world: 'B',    sub: '12/10 夜 · 归零与楼梯间初遇', preset: { flags: { saw_sketchbook: true }, props: { bond: 60, resolve: 52, b_trust: 50 } } },
  { id: 'ch12', num: '12', title: '空白之页',         world: 'A',    sub: '12/11 · 低侧光压痕与失声',   preset: { flags: { saw_sketchbook: true }, props: { bond: 60, resolve: 56, b_trust: 56 } } },
  { id: 'ch13', num: '13', title: '十三天',           world: 'A',    sub: '12/13 · 莲台野与井底「留」', preset: { flags: { saw_sketchbook: true }, props: { bond: 62, resolve: 60, b_trust: 56 } } },
  { id: 'ch14', num: '14', title: '三点十七分',       world: 'SEAM', sub: '12/14 03:17 · 虚化死局与重逢', preset: { flags: { saw_sketchbook: true, rendaino_registered: true }, props: { bond: 68, resolve: 68, b_trust: 60, desktop_clues: 3 } } },
  { id: 'ch15', num: '15', title: '此前的消失者',     world: 'SEAM', sub: '12/14 04:20 · 亲笔立据与折痕', preset: { flags: { saw_sketchbook: true, rendaino_registered: true }, props: { bond: 72, resolve: 72, b_trust: 62, desktop_clues: 3 } } },
  { id: 'ch16', num: '16', title: '归途',             world: 'A',    sub: '12/14 破晓 · 报时之约与初遇', preset: { flags: { saw_sketchbook: true, rendaino_registered: true }, props: { bond: 75, resolve: 75, b_trust: 65, desktop_clues: 4 } } }
];

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDslSnippet(overlay) {
  const active = overlay.getActiveInstances().filter(i => !i.oneShot && !i.removing);
  if (!active.length) return 'FX clear';
  return active.map(inst => {
    const parts = [`FX ${inst.id}`, `layer=${inst.layer}`];
    if (inst.key && inst.key !== inst.id) parts.push(`key=${inst.key}`);
    for (const [k, v] of Object.entries(inst.params || {})) {
      if (v === '' || v == null || k === 'parallax' || k === 'opacity') continue;
      if (typeof v === 'string') parts.push(`${k}="${v}"`);
      else parts.push(`${k}=${Number(v).toFixed(k === 'count' || k === 'width' || k === 'fps' ? 0 : 2).replace(/\.00$/, '')}`);
    }
    return parts.join(' ');
  }).join('\n');
}

export async function initVnMode() {
  const vnRoot = document.getElementById('vn-root');
  const shellRoot = document.getElementById('th-shell');
  if (!vnRoot) return null;

  const modalBackdrop = document.getElementById('vn-modals');
  const modalTitle = modalBackdrop.querySelector('.vn-modal-head h3');
  const modalBody = modalBackdrop.querySelector('.vn-modal-body');
  const isModalOpen = () => !modalBackdrop.classList.contains('hidden');

  const closeModal = () => {
    modalBackdrop.classList.add('hidden');
    modalBackdrop.classList.remove('is-live-preview');
  };
  modalBackdrop.querySelector('.vn-modal-close')?.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', e => {
    if (e.target === modalBackdrop) closeModal();
  });

  // Esc / X 关闭已打开的模态面板
  window.addEventListener('keydown', e => {
    if (!isModalOpen()) return;
    const tag = e.target && e.target.tagName;
    if (e.code === 'Escape' || (e.code === 'KeyX' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT')) {
      e.preventDefault();
      e.stopPropagation();
      audio.play('close');
      closeModal();
    }
  });

  let sceneManager = null;
  let handleMenuAction = () => {};

  const shellDirector = shellRoot
    ? new ShellDirector({
        shellRoot,
        onMenuAction: act => handleMenuAction(act),
        isModalOpen
      })
    : null;

  const skipIntro = new URLSearchParams(location.search).has('skipIntro');
  let preloadResult = null;
  if (shellDirector) {
    preloadResult = skipIntro
      ? await shellDirector.preloadHeadless()
      : await shellDirector.runIntroAndPreload();
  }

  let scriptSrc = preloadResult && preloadResult.scriptSrc;
  if (!scriptSrc) {
    const res = await fetch('stories/parallel_world.script', { cache: 'no-store' });
    if (!res.ok) throw new Error('无法加载剧情脚本 parallel_world.script');
    scriptSrc = await res.text();
  }
  const compiled = parseScript(scriptSrc);
  if (compiled.errors.length) {
    console.error('VN script parse errors:', compiled.errors);
  }

  const runner = new StoryRunner(compiled);

  const getActiveFxTarget = () => {
    if (sceneManager && sceneManager.activeScene === 'title' && sceneManager.titleFx) {
      return sceneManager.titleFx;
    }
    return renderer.fxOverlay;
  };

  const openBacklog = () => {
    if (!runner.backlog.length) return;
    modalBackdrop.classList.remove('is-live-preview');
    modalTitle.textContent = '对话记录';
    const latest = runner.backlog[runner.backlog.length - 1];
    const latestLine = latest ? `${latest.spkName ? `${latest.spkName}：` : ''}${latest.text}` : '';
    const toolbarHtml = `<div class="vn-log-toolbar">
      <span class="vn-log-count">共 ${runner.backlog.length} 条记录</span>
      <button type="button" class="vn-log-copy-btn">复制最近一句</button>
    </div>`;
    const rowsHtml = runner.backlog.slice().reverse().map((entry, idx) => `
      <div class="vn-log-entry ${idx % 2 === 0 ? 'is-even' : 'is-odd'}${entry.isChoice ? ' is-choice' : ''}">
        <div class="vn-log-meta">
          <span class="vn-log-spk">${escapeHtml(entry.spkName || '旁白')}</span>
          <span class="vn-log-ctx">${escapeHtml([entry.time, entry.scene].filter(Boolean).join(' · '))}</span>
        </div>
        <div class="vn-log-txt">${escapeHtml(entry.text)}</div>
      </div>`).join('');
    modalBody.innerHTML = toolbarHtml + rowsHtml;
    const copyBtn = modalBody.querySelector('.vn-log-copy-btn');
    copyBtn?.addEventListener('click', async () => {
      if (!latestLine) return;
      try {
        await navigator.clipboard?.writeText(latestLine);
        copyBtn.textContent = '已复制';
        setTimeout(() => { copyBtn.textContent = '复制最近一句'; }, 1400);
      } catch (_) {
        copyBtn.textContent = '复制失败';
      }
    });
    modalBackdrop.classList.remove('hidden');
  };

  const openChaptersModal = () => {
    modalBackdrop.classList.remove('is-live-preview');
    modalTitle.textContent = '选择章节';
    const worldLabel = w => (w === 'SEAM' ? '接缝' : `世界 ${w}`);
    modalBody.innerHTML = `<div class="vn-chapters-grid">${CHAPTER_CATALOG.map(ch => `
      <button type="button" class="vn-chapter-btn" data-chapter="${ch.id}" data-world="${ch.world}">
        <div class="vn-chapter-head">
          <span class="vn-chapter-num">${ch.num}</span>
          <span class="vn-chapter-world" data-world="${ch.world}">${worldLabel(ch.world)}</span>
        </div>
        <div class="vn-chapter-title">${escapeHtml(ch.title)}</div>
        <div class="vn-chapter-sub">${escapeHtml(ch.sub)}</div>
      </button>`).join('')}</div>`;
    modalBody.querySelectorAll('[data-chapter]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const entry = CHAPTER_CATALOG.find(c => c.id === btn.dataset.chapter);
        if (!entry) return;
        closeModal();
        await sceneManager.jumpToChapter(entry.id, entry.preset || {});
      });
    });
    modalBackdrop.classList.remove('hidden');
  };

  const openSlotsModal = async (mode) => {
    modalBackdrop.classList.remove('is-live-preview');
    modalTitle.textContent = mode === 'save' ? '保存进度' : '读取进度';
    const slots = (store.state && store.state.vnSlots) || {};
    modalBody.innerHTML = `<div class="vn-slots-grid">${[1, 2, 3, 4, 5, 6].map(n => {
      const s = slots[String(n)];
      const empty = !s;
      const disabledAttr = (mode === 'load' && empty) ? ' disabled' : '';
      const info = s
        ? `${escapeHtml(s.placeLabel || '未知场景')} · ${escapeHtml(s.timeStamp || '')}<br>${escapeHtml((s.currentText && s.currentText.text || '').slice(0, 26))}`
        : (mode === 'save' ? '保存到此槽位' : '暂无存档');
      return `<button type="button" class="vn-slot-btn" data-slot="${n}"${disabledAttr}>
        <div class="vn-slot-title">存档位 ${n}</div>
        <div class="vn-slot-sub">${info}</div>
      </button>`;
    }).join('')}</div>`;
    modalBody.querySelectorAll('.vn-slot-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (btn.disabled) return;
        const slot = btn.dataset.slot;
        audio.play('click');
        if (mode === 'save') {
          await sceneManager.saveToSlot(slot);
          openSlotsModal('save');
        } else {
          const ok = await sceneManager.loadFromSlot(slot);
          if (ok) closeModal();
        }
      });
    });
    modalBackdrop.classList.remove('hidden');
  };

  const isDebugMode = new URLSearchParams(location.search).has('debug');

  const openSettings = (tab = 'general') => {
    const targetOverlay = getActiveFxTarget();
    const isFxTab = isDebugMode && tab === 'fx';
    modalBackdrop.classList.toggle('is-live-preview', isFxTab);
    modalTitle.textContent = isFxTab ? '画面特效' : '游戏设置';

    const tabsHtml = isDebugMode ? `
      <div class="vn-tabs">
        <button type="button" class="vn-tab-btn${!isFxTab ? ' is-active' : ''}" data-tab="general">基础设置</button>
        <button type="button" class="vn-tab-btn${isFxTab ? ' is-active' : ''}" data-tab="fx">画面特效</button>
      </div>` : '';

    if (!isFxTab) {
      const c = audio.getConfig();
      const guideOn = !vnRoot.querySelector('.vn-perspective-guide')?.classList.contains('hidden');
      const pct = v => `${Math.round((Number(v) || 0) * 100)}%`;
      const devRowsHtml = isDebugMode ? `
        <div class="vn-set-group">调试辅助</div>
        <label class="vn-set-row"><span>显示透视辅助线</span><input type="checkbox" data-s="guide" ${guideOn ? 'checked' : ''}></label>
        <label class="vn-set-row"><span>显示白模调试属性</span><input type="checkbox" data-s="debugProps" ${renderer.showDebugProps ? 'checked' : ''}></label>` : '';
      modalBody.innerHTML = tabsHtml + `
        <div class="vn-set-group">声音</div>
        <label class="vn-set-row"><span>主音量</span><span class="vn-set-ctrl"><input type="range" min="0" max="1" step="0.02" data-s="master" value="${c.master}"><span class="vn-set-val">${pct(c.master)}</span></span></label>
        <label class="vn-set-row"><span>音乐音量</span><span class="vn-set-ctrl"><input type="range" min="0" max="1" step="0.02" data-s="music" value="${c.music}"><span class="vn-set-val">${pct(c.music)}</span></span></label>
        <label class="vn-set-row"><span>环境音量</span><span class="vn-set-ctrl"><input type="range" min="0" max="1" step="0.02" data-s="amb" value="${c.amb}"><span class="vn-set-val">${pct(c.amb)}</span></span></label>
        <label class="vn-set-row"><span>音效音量</span><span class="vn-set-ctrl"><input type="range" min="0" max="1" step="0.02" data-s="sfx" value="${c.sfx}"><span class="vn-set-val">${pct(c.sfx)}</span></span></label>
        <label class="vn-set-row"><span>开启角色对话音效</span><input type="checkbox" data-s="fcVoice" ${audio.voice.enabled ? 'checked' : ''}></label>
        <div class="vn-set-group">画面与阅读</div>
        <label class="vn-set-row"><span>文字显示速度</span><span class="vn-set-ctrl"><input type="range" min="10" max="70" step="2" data-s="textSpeed" value="${renderer.textSpeedMs}"><span class="vn-set-val">${renderer.textSpeedMs} ms</span></span></label>
        <label class="vn-set-row"><span>画面特效强度</span><span class="vn-set-ctrl"><input type="range" min="0" max="1.5" step="0.05" data-s="fxIntensity" value="${renderer.fxOverlay.globalIntensity}"><span class="vn-set-val">${pct(renderer.fxOverlay.globalIntensity)}</span></span></label>
        <label class="vn-set-row"><span>开启天气与光影粒子</span><input type="checkbox" data-s="fxEnabled" ${renderer.fxOverlay.enabled ? 'checked' : ''}></label>
        <label class="vn-set-row"><span>画面随鼠标微动</span><input type="checkbox" data-s="parallax" ${renderer.parallaxEnabled ? 'checked' : ''}></label>
        ${devRowsHtml}`;

      modalBody.querySelectorAll('input').forEach(inp => {
        inp.addEventListener('input', () => {
          const k = inp.dataset.s;
          const valEl = inp.parentElement?.querySelector('.vn-set-val');
          if (k === 'master' || k === 'music' || k === 'amb' || k === 'sfx') {
            const v = parseFloat(inp.value);
            audio.setVolume(k, v);
            if (valEl) valEl.textContent = pct(v);
          } else if (k === 'textSpeed') {
            const v = parseInt(inp.value, 10);
            renderer.setTextSpeed(v);
            if (valEl) valEl.textContent = `${v} ms`;
          } else if (k === 'fxIntensity') {
            const v = parseFloat(inp.value);
            renderer.fxOverlay.setGlobalIntensity(v);
            sceneManager?.titleFx?.setGlobalIntensity(v);
            if (valEl) valEl.textContent = pct(v);
          } else if (k === 'fxEnabled') {
            renderer.fxOverlay.setEnabled(inp.checked);
            sceneManager?.titleFx?.setEnabled(inp.checked);
          } else if (k === 'fcVoice') audio.voice.setEnabled(inp.checked);
          else if (k === 'parallax') renderer.setParallax(inp.checked);
          else if (k === 'guide') renderer.setPerspectiveGuide(inp.checked);
          else if (k === 'debugProps') renderer.setShowDebugProps(inp.checked);
        });
      });
    } else {
      const presets = fxRegistry.listPresets();
      const plugins = fxRegistry.list({ includeOneShot: false });
      const oneShots = fxRegistry.list({ includeOneShot: true }).filter(p => p.oneShot);
      const activeMap = new Map();
      for (const inst of targetOverlay.getActiveInstances()) {
        if (!inst.removing && !inst.oneShot) activeMap.set(inst.id, inst);
      }

      const presetHtml = presets.map(p =>
        `<button type="button" class="vn-fx-chip" data-preset="${escapeHtml(p.id)}" title="${escapeHtml(p.description)}">${escapeHtml(p.label)}</button>`
      ).join('') + `<button type="button" class="vn-fx-chip is-danger" data-fx-clear="1">清空全部</button>`;

      const oneShotHtml = oneShots.map(p =>
        `<button type="button" class="vn-fx-chip" data-trigger="${escapeHtml(p.id)}">${escapeHtml(p.label)} (${escapeHtml(p.id)})</button>`
      ).join('');

      const listHtml = plugins.map(p => {
        const inst = activeMap.get(p.id);
        const on = !!inst;
        const curLayer = inst ? inst.layer : p.defaultLayer;
        const curParams = inst ? inst.params : p.defaults;
        const paramsHtml = on && p.schema.length ? `
          <div class="vn-fx-params">
            ${p.schema.map(sc => {
              const val = curParams[sc.key] != null ? curParams[sc.key] : (p.defaults[sc.key] ?? '');
              if (sc.type === 'color') {
                return `<label class="vn-fx-param-row"><span>${escapeHtml(sc.label)}</span><input type="color" data-fx-id="${escapeHtml(p.id)}" data-fx-param="${escapeHtml(sc.key)}" value="${/^#/.test(String(val)) ? escapeHtml(val) : '#ffffff'}"><b>${escapeHtml(val || '默认')}</b></label>`;
              }
              return `<label class="vn-fx-param-row"><span>${escapeHtml(sc.label)}</span><input type="range" min="${sc.min}" max="${sc.max}" step="${sc.step}" data-fx-id="${escapeHtml(p.id)}" data-fx-param="${escapeHtml(sc.key)}" value="${escapeHtml(val)}"><b>${escapeHtml(val)}</b></label>`;
            }).join('')}
          </div>` : '';
        return `
          <div class="vn-fx-item${on ? ' is-on' : ''}">
            <div class="vn-fx-item-head">
              <input type="checkbox" data-fx-toggle="${escapeHtml(p.id)}" ${on ? 'checked' : ''}>
              <span>${escapeHtml(p.label)}</span>
              <span class="vn-fx-item-id">${escapeHtml(p.id)}</span>
              <select class="vn-fx-layer-sel" data-fx-layer="${escapeHtml(p.id)}">
                ${['back', 'front', 'screen'].map(l => `<option value="${l}"${l === curLayer ? ' selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
            ${paramsHtml}
          </div>`;
      }).join('');

      modalBody.innerHTML = tabsHtml + `
        <div class="vn-fx-section-title">预设组合 PRESETS</div>
        <div class="vn-fx-chips">${presetHtml}</div>
        <div class="vn-fx-section-title" style="margin-top:8px">一次性触发 TRIGGERS</div>
        <div class="vn-fx-chips">${oneShotHtml}</div>
        <div class="vn-fx-section-title" style="margin-top:8px">已注册插件 PLUGINS（${plugins.length}）</div>
        <div class="vn-fx-list">${listHtml}</div>
        <div class="vn-fx-section-title" style="margin-top:8px">当前 .SCRIPT 指令快照</div>
        <pre class="vn-fx-snippet" id="vn-fx-snippet">${escapeHtml(buildDslSnippet(targetOverlay))}</pre>
        <div class="vn-fx-chips"><button type="button" class="vn-fx-chip" data-fx-copy="1">复制 .script 代码</button></div>`;

      const refreshSnippet = () => {
        const el = modalBody.querySelector('#vn-fx-snippet');
        if (el) el.textContent = buildDslSnippet(targetOverlay);
        renderer._renderSceneWhitebox();
      };

      modalBody.querySelectorAll('[data-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          audio.play('click');
          targetOverlay.applyPreset(btn.dataset.preset, { clearExisting: true, fadeInMs: 240 });
          renderer._renderSceneWhitebox();
          setTimeout(() => openSettings('fx'), 60);
        });
      });

      modalBody.querySelector('[data-fx-clear]')?.addEventListener('click', () => {
        audio.play('click');
        targetOverlay.clear({ fadeOutMs: 0 });
        renderer._renderSceneWhitebox();
        openSettings('fx');
      });

      modalBody.querySelectorAll('[data-trigger]').forEach(btn => {
        btn.addEventListener('click', () => {
          audio.play('tick');
          targetOverlay.trigger(btn.dataset.trigger, {});
        });
      });

      modalBody.querySelectorAll('[data-fx-toggle]').forEach(chk => {
        chk.addEventListener('change', () => {
          const id = chk.dataset.fxToggle;
          const layerSel = modalBody.querySelector(`[data-fx-layer="${id}"]`);
          const layer = layerSel ? layerSel.value : undefined;
          if (chk.checked) {
            targetOverlay.mount(id, {}, { key: id, layer, fadeInMs: 180 });
          } else {
            targetOverlay.unmount(id, { fadeOutMs: 0 });
          }
          renderer._renderSceneWhitebox();
          openSettings('fx');
        });
      });

      modalBody.querySelectorAll('[data-fx-layer]').forEach(sel => {
        sel.addEventListener('change', () => {
          const id = sel.dataset.fxLayer;
          targetOverlay.moveLayer(id, sel.value);
          refreshSnippet();
        });
      });

      modalBody.querySelectorAll('[data-fx-param]').forEach(inp => {
        inp.addEventListener('input', () => {
          const id = inp.dataset.fxId;
          const key = inp.dataset.fxParam;
          const val = inp.type === 'range' ? parseFloat(inp.value) : inp.value;
          const b = inp.parentElement.querySelector('b');
          if (b) b.textContent = String(val);
          targetOverlay.setParams(id, { [key]: val });
          refreshSnippet();
        });
      });

      modalBody.querySelector('[data-fx-copy]')?.addEventListener('click', async e => {
        const text = buildDslSnippet(targetOverlay);
        try {
          await navigator.clipboard.writeText(text);
          e.currentTarget.textContent = '已复制';
          setTimeout(() => { e.currentTarget.textContent = '复制 .script 代码'; }, 1200);
        } catch (err) {}
      });
    }

    modalBody.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.play('click');
        openSettings(btn.dataset.tab);
      });
    });

    modalBackdrop.classList.remove('hidden');
  };

  const renderer = new StageRenderer(vnRoot, runner, {
    onStageClick: () => sceneManager && sceneManager.handleStageClick(),
    onOpenBacklog: openBacklog,
    isModalOpen,
    onSkipStopped: () => {
      vnRoot.querySelector('[data-hud="skip"]')?.classList.remove('is-on');
    }
  });

  sceneManager = new SceneManager({
    runner,
    renderer,
    vnRoot,
    shellDirector,
    desktopEl: document.getElementById('desktop'),
    bootEl: document.getElementById('boot'),
    desktopBarEl: document.getElementById('vn-desktop-bar'),
    endingEl: document.getElementById('vn-ending'),
    onShowModal: openSettings,
    isModalOpen
  });

  // 独立 Shell 主菜单事件路由
  handleMenuAction = act => {
    if (act === 'new') sceneManager.startNewGame();
    else if (act === 'continue') sceneManager.continueGame();
    else if (act === 'chapters') openChaptersModal();
    else if (act === 'load') openSlotsModal('load');
    else if (act === 'desktop') sceneManager.enterStandaloneDesktop();
    else if (act === 'music') openMusicRoomModal({ modalBackdrop, modalTitle, modalBody });
    else if (act === 'settings') openSettings('general');
    else if (act === 'manual') openManualModal({ modalBackdrop, modalTitle, modalBody });
    else if (act === 'intro') shellDirector?.replayIntro();
  };

  // 舞台底部鼠标工具栏
  vnRoot.querySelectorAll('[data-hud]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const act = btn.dataset.hud;
      audio.play('click');
      if (act === 'log') openBacklog();
      else if (act === 'chapters') openChaptersModal();
      else if (act === 'auto') {
        const next = !renderer.autoMode;
        renderer.setAuto(next);
        btn.classList.toggle('is-on', next);
      } else if (act === 'skip') {
        const next = !renderer.skipMode;
        renderer.setSkip(next);
        btn.classList.toggle('is-on', next);
      } else if (act === 'save') openSlotsModal('save');
      else if (act === 'load') openSlotsModal('load');
      else if (act === 'hide') renderer.setUiHidden(true);
      else if (act === 'settings') openSettings('general');
      else if (act === 'title') {
        sceneManager.autoSave();
        sceneManager.switchToTitle();
      }
    });
  });

  // 暴露便于自动化校验、调试与第三方粒子插件热插拔的接口
  window.__HIFUU_SHELL__ = shellDirector;

  window.__HIFUU_FX__ = {
    registry: fxRegistry,
    stageOverlay: renderer.fxOverlay,
    get titleOverlay() { return sceneManager.titleFx; },
    createParticleEffect,
    FxOverlay
  };

  window.__HIFUU_VN__ = {
    getState() {
      return {
        activeScene: sceneManager.activeScene,
        linkedDesktop: sceneManager.linkedDesktop,
        vmState: runner.state,
        stage: runner.stage,
        scene: runner.currentScene,
        amb: runner.currentAmb,
        world: runner.worldMode,
        place: runner.placeLabel,
        time: runner.timeStamp,
        props: Object.assign({}, runner.props),
        flags: Object.assign({}, runner.flags),
        activeFx: renderer.fxOverlay.getActiveInstances(),
        errors: compiled.errors
      };
    },
    scenes: Object.keys(compiled.scenes),
    chars: Object.keys(compiled.chars),
    sceneManager,
    creditsPlayer: sceneManager.creditsPlayer,
    runner,
    renderer,
    voice: audio.voice
  };

  await sceneManager.switchToTitle();
  return sceneManager;
}
