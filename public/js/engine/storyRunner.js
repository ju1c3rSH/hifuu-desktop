/* storyRunner.js - 确定性多场景视觉小说虚拟机（零依赖、可序列化存档） */
import { DEFAULT_EMOTION } from './emotion.js';

export const VM_STATE = {
  IDLE: 'IDLE',
  WAIT_TEXT: 'WAIT_TEXT',
  WAIT_BEAT: 'WAIT_BEAT',
  WAIT_CHOICE: 'WAIT_CHOICE',
  WAIT_EXPLORE: 'WAIT_EXPLORE',
  WAIT_DESKTOP: 'WAIT_DESKTOP',
  WAIT_CREDITS: 'WAIT_CREDITS',
  ENDING: 'ENDING',
  END: 'END',
  ERROR: 'ERROR'
};

const MAX_BACKLOG = 600;
const MAX_STEPS_PER_TICK = 400;

export class StoryRunner {
  constructor(compiled) {
    this.compiled = compiled;
    this.reset();
  }

  reset() {
    const c = this.compiled;
    this.pc = 0;
    this.state = VM_STATE.IDLE;
    this.error = null;

    this.props = {};
    for (const p of c.props) {
      this.props[p.key] = p.defaultVal;
    }

    this.flags = {};
    this.stage = 'prologue';
    this.stageLabel = '';
    this.worldMode = 'A';
    this.currentScene = null;
    this.lastSceneTrans = 'fade';
    this.timeStamp = '';
    this.placeLabel = '';

    this.slots = { left: null, right: null };
    this.activeProp = null;
    this.activeCg = null;
    this.activeFx = []; // [{ id, mode, key, layer, params, level }]
    this.activePreset = null;
    this.currentBgm = null;
    this.currentBgmVol = 0.45;
    this.currentBgmLoop = true;
    this.currentAmb = null;
    this.currentAmbVol = 0.35;
    this.camera = { mode: 'wide', zoom: 1, dur: 4800 };
    this.bars = 'none';
    this.waitBeat = null;

    this.hotspots = [];
    this.visitedHotspots = {};
    this.exploreConfig = null;
    this.exploreReturnPc = null;

    this.currentText = null; // { spk, spkName, text, charId, accent }
    this.pendingChoice = null; // { prompt, options: [{ text, target, tag, origIdx }] }
    this.desktopTask = null; // { day, goal, open, returnLabel }
    this.pendingCredits = null; // { id, src, bgm, vol, fade, keepBgm }
    this.endingInfo = null; // { id, title, subtitle, creditsId, creditsSrc, creditsBgm, creditsVol }
    this.backlog = [];
    this.events = []; // 单次 proceed() 产出的瞬时视觉/音效事件队列
  }

  _resolvePropKey(nameOrIdx) {
    if (this.compiled.propByKey[nameOrIdx]) return nameOrIdx;
    if (/^\d+$/.test(String(nameOrIdx))) {
      const p = this.compiled.props[Number(nameOrIdx)];
      if (p) return p.key;
    }
    return nameOrIdx;
  }

  getProp(key) {
    const k = this._resolvePropKey(key);
    return this.props[k] != null ? this.props[k] : 0;
  }

  setProp(key, val) {
    const k = this._resolvePropKey(key);
    const def = this.compiled.propByKey[k];
    let n = Number(val) || 0;
    if (def) n = Math.max(def.min, Math.min(def.max, n));
    this.props[k] = n;
  }

  addProp(key, delta) {
    this.setProp(key, this.getProp(key) + (Number(delta) || 0));
  }

  evalCond(cond) {
    const raw = String(cond || '').trim();
    if (!raw) return true;
    // 支持 && 组合
    if (raw.includes('&&')) {
      return raw.split('&&').every(part => this.evalCond(part));
    }
    // 比较表达式 prop>=60
    const m = /^([a-zA-Z0-9_]+)\s*(>=|<=|==|!=|>|<)\s*(-?\d+)$/.exec(raw);
    if (m) {
      const lhs = this.getProp(m[1]);
      const rhs = Number(m[3]);
      switch (m[2]) {
        case '>=': return lhs >= rhs;
        case '<=': return lhs <= rhs;
        case '==': return lhs === rhs;
        case '!=': return lhs !== rhs;
        case '>': return lhs > rhs;
        case '<': return lhs < rhs;
      }
    }
    if (raw.startsWith('!')) {
      return !this.flags[raw.slice(1).trim()];
    }
    return !!this.flags[raw];
  }

  _interpolate(text) {
    return String(text || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => {
      if (this.props[k] != null) return String(this.props[k]);
      return `{${k}}`;
    });
  }

  _guessCharBySpeakerName(spkName) {
    for (const id of Object.keys(this.compiled.chars)) {
      const ch = this.compiled.chars[id];
      if (ch.name === spkName) return ch;
    }
    if (spkName === '莲子') return this.compiled.chars.renko_a || null;
    if (spkName === '梅莉') return this.compiled.chars.maribel_a || null;
    if (spkName === '同学') return this.compiled.chars.npc_colleague || null;
    if (spkName === '店主') return this.compiled.chars.npc_caretaker || null;
    return null;
  }

  _compare(lhs, cmp, rhs) {
    switch (cmp) {
      case 'LT': return lhs < rhs;
      case 'LE': return lhs <= rhs;
      case 'EQ': return lhs === rhs;
      case 'GE': return lhs >= rhs;
      case 'GT': return lhs > rhs;
      default: return false;
    }
  }

  _jump(target) {
    const addr = this.compiled.labels[target];
    if (addr == null) {
      this.error = `未定义标签: ${target}`;
      this.state = VM_STATE.ERROR;
      return false;
    }
    this.pc = addr;
    return true;
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  proceed() {
    if (this.state !== VM_STATE.IDLE) return this.state;
    const insList = this.compiled.instructions;
    let steps = 0;

    while (this.pc < insList.length && steps < MAX_STEPS_PER_TICK) {
      steps++;
      const ins = insList[this.pc++];
      switch (ins.op) {
        case 'TEXT': {
          const spkName = this.compiled.speakers[ins.spk] || '';
          const text = this._interpolate(ins.text);
          const ch = this._guessCharBySpeakerName(spkName);
          const activeSlot = ch
            ? (this.slots.left?.id === ch.id ? this.slots.left : (this.slots.right?.id === ch.id ? this.slots.right : null))
            : null;
          this.currentText = {
            spk: ins.spk,
            spkName,
            text,
            charId: ch ? ch.id : null,
            slot: activeSlot ? activeSlot.slot : null,
            accent: ch ? ch.accent : null,
            emotion: activeSlot ? activeSlot.mood : DEFAULT_EMOTION,
            voiceBlip: Boolean(activeSlot && activeSlot.voiceBlip)
          };
          if (this.backlog.length >= MAX_BACKLOG) this.backlog.shift();
          this.backlog.push({ spkName, text, scene: this.placeLabel || '', time: this.timeStamp || '' });
          this.state = VM_STATE.WAIT_TEXT;
          return this.state;
        }
        case 'SCENE': {
          const sc = this.compiled.scenes[ins.sceneId];
          if (sc) {
            this.currentScene = sc.id;
            this.worldMode = sc.world;
            this.placeLabel = ins.place || sc.title;
            if (ins.time) this.timeStamp = ins.time;
            this.lastSceneTrans = ins.trans || 'fade';
            this.hotspots = [];
            this.currentAmb = (sc.amb && sc.amb !== 'none') ? sc.amb : null;
            this.currentAmbVol = sc.ambVol != null ? sc.ambVol : 0.35;
            this.events.push({ type: 'scene', scene: sc, trans: ins.trans || 'fade', time: this.timeStamp, place: this.placeLabel });
          }
          break;
        }
        case 'WORLD': {
          this.worldMode = ins.world;
          this.events.push({ type: 'world', world: ins.world });
          break;
        }
        case 'STAGE': {
          this.stage = ins.id;
          this.stageLabel = ins.label;
          this.events.push({ type: 'stage', id: ins.id, label: ins.label });
          break;
        }
        case 'CHAR': {
          const def = this.compiled.chars[ins.charId];
          if (def) {
            const slot = ins.slot || def.defaultSlot || 'left';
            const prev = this.slots[slot];
            const isSameChar = prev && prev.id === def.id;
            const mood = (ins.mood && ins.mood !== 'none')
              ? ins.mood
              : (isSameChar && prev.mood ? prev.mood : DEFAULT_EMOTION);
            const voiceBlip = ins.mood === 'none'
              ? false
              : (ins.mood != null ? true : (isSameChar ? Boolean(prev.voiceBlip) : false));
            const flip = ins.flip != null ? Boolean(ins.flip) : (isSameChar ? Boolean(prev.flip) : false);
            const nextState = {
              id: def.id,
              name: def.name,
              world: def.world,
              slot,
              pose: ins.pose || (isSameChar ? prev.pose : 'idle'),
              expr: ins.expr || (isSameChar ? prev.expr : 'neutral'),
              motion: ins.motion || 'none',
              alpha: ins.alpha != null ? ins.alpha : (isSameChar && prev.alpha != null ? prev.alpha : 1),
              mood,
              voiceBlip,
              flip,
              dir: def.dir,
              silhouette: def.silhouette,
              accent: def.accent,
              seq: (prev ? prev.seq : 0) + 1
            };
            this.slots[slot] = nextState;
            this.events.push({ type: 'char', slot, char: nextState });
          }
          break;
        }
        case 'CHAR_HIDE': {
          if (ins.target === 'all') {
            this.slots.left = null;
            this.slots.right = null;
          } else if (ins.target === 'left' || ins.target === 'right') {
            this.slots[ins.target] = null;
          }
          this.events.push({ type: 'char_hide', target: ins.target, motion: ins.motion || 'fade' });
          break;
        }
        case 'SHOW_PROP': {
          this.activeProp = {
            id: ins.id,
            img: ins.img,
            title: ins.title,
            caption: ins.caption,
            pos: ins.pos || 'center'
          };
          this.events.push({ type: 'show_prop', prop: this.activeProp });
          break;
        }
        case 'HIDE_PROP': {
          this.activeProp = null;
          this.events.push({ type: 'hide_prop' });
          break;
        }
        case 'CG': {
          this.activeCg = {
            id: ins.id,
            img: ins.img,
            trans: ins.trans || 'fade',
            title: ins.title || '',
            caption: ins.caption || ''
          };
          this.events.push({ type: 'cg', cg: this.activeCg });
          break;
        }
        case 'CG_HIDE': {
          this.activeCg = null;
          this.events.push({ type: 'cg_hide', trans: ins.trans || 'fade' });
          break;
        }
        case 'FX': {
          if (ins.mode === 'clear') {
            this.activeFx = [];
            this.activePreset = null;
            this.events.push({ type: 'fx', modes: [] });
          } else if (ins.mode === 'shake' || ins.mode === 'flash' || ins.mode === 'glitch') {
            this.events.push({ type: 'fx_once', mode: ins.mode, level: ins.level, params: ins.params || {} });
          } else {
            const key = ins.key || ins.mode;
            const entry = {
              id: ins.mode,
              mode: ins.mode,
              key,
              layer: ins.layer || null,
              level: ins.level != null ? ins.level : 1,
              params: Object.assign({}, ins.params || {})
            };
            this.activeFx = this.activeFx.filter(f => (f.key || f.mode) !== key);
            this.activeFx.push(entry);
            this.events.push({ type: 'fx', modes: this.activeFx.slice() });
          }
          break;
        }
        case 'FX_OFF': {
          this.activeFx = this.activeFx.filter(f => (f.key || f.mode) !== ins.key && f.id !== ins.key);
          this.events.push({ type: 'fx_off', key: ins.key, fade: ins.fade });
          break;
        }
        case 'FX_PRESET': {
          if (ins.clear) this.activeFx = [];
          this.activePreset = ins.presetId;
          this.events.push({
            type: 'fx_preset',
            presetId: ins.presetId,
            level: ins.level,
            clear: ins.clear,
            fade: ins.fade
          });
          break;
        }
        case 'FX_TRIGGER': {
          this.events.push({
            type: 'fx_trigger',
            id: ins.id,
            layer: ins.layer,
            params: ins.params || {}
          });
          break;
        }
        case 'BGM': {
          if (ins.id === 'stop') {
            this.currentBgm = null;
            this.events.push({ type: 'bgm', track: null, vol: 0, fade: ins.fade });
          } else {
            const track = this.compiled.bgms[ins.id] || ins.id;
            this.currentBgm = track;
            this.currentBgmVol = ins.vol;
            this.currentBgmLoop = ins.loop !== false;
            this.events.push({
              type: 'bgm',
              track,
              vol: ins.vol,
              fade: ins.fade,
              loop: ins.loop !== false,
              offset: ins.offset || 0
            });
          }
          break;
        }
        case 'AMB': {
          if (ins.id === 'stop' || ins.id === 'none') {
            this.currentAmb = null;
            this.events.push({ type: 'amb', track: null, vol: 0, fade: ins.fade });
          } else {
            this.currentAmb = ins.id;
            this.currentAmbVol = ins.vol;
            this.events.push({ type: 'amb', track: ins.id, vol: ins.vol, fade: ins.fade });
          }
          break;
        }
        case 'SFX': {
          this.events.push({ type: 'sfx', name: ins.name });
          break;
        }
        case 'CAM': {
          const defaultZoom = ins.mode === 'close' ? 1.075 : (ins.mode === 'drift-l' || ins.mode === 'drift-r' ? 1.055 : 1);
          this.camera = {
            mode: ins.mode === 'reset' ? 'wide' : ins.mode,
            zoom: ins.zoom != null ? ins.zoom : defaultZoom,
            dur: ins.dur != null ? ins.dur : 4800
          };
          this.events.push({ type: 'cam', camera: Object.assign({}, this.camera) });
          break;
        }
        case 'BARS': {
          this.bars = ins.mode;
          this.events.push({ type: 'bars', mode: ins.mode });
          break;
        }
        case 'WAIT': {
          this.waitBeat = { ms: ins.ms, skippable: ins.skippable !== false };
          this.state = VM_STATE.WAIT_BEAT;
          this.events.push({ type: 'wait', wait: Object.assign({}, this.waitBeat) });
          return this.state;
        }
        case 'SET': {
          this.setProp(ins.prop, ins.val);
          break;
        }
        case 'ADD': {
          const k = this._resolvePropKey(ins.prop);
          const def = this.compiled.propByKey[k];
          const before = this.getProp(k);
          this.addProp(k, ins.delta);
          const after = this.getProp(k);
          if (after !== before) {
            this.events.push({
              type: 'prop_delta',
              prop: def ? def.key : k,
              label: def ? def.label : k,
              delta: after - before,
              value: after
            });
          }
          break;
        }
        case 'SET_FLAG': {
          this.flags[ins.flag] = true;
          break;
        }
        case 'CLEAR_FLAG': {
          delete this.flags[ins.flag];
          break;
        }
        case 'JUMP': {
          if (!this._jump(ins.target)) return this.state;
          break;
        }
        case 'CJUMP': {
          if (this._compare(this.getProp(ins.prop), ins.cmp, ins.val)) {
            if (!this._jump(ins.target)) return this.state;
          }
          break;
        }
        case 'IF_FLAG': {
          if (this.flags[ins.flag]) {
            if (!this._jump(ins.target)) return this.state;
          }
          break;
        }
        case 'IF_NOT_FLAG': {
          if (!this.flags[ins.flag]) {
            if (!this._jump(ins.target)) return this.state;
          }
          break;
        }
        case 'CHOICE': {
          const visible = [];
          ins.options.forEach((opt, origIdx) => {
            if (!opt.cond || this.evalCond(opt.cond)) {
              visible.push({ text: this._interpolate(opt.text), target: opt.target, tag: opt.tag || '', origIdx });
            }
          });
          if (!visible.length) {
            this.error = `CHOICE 在第 ${ins.line} 行无可用选项`;
            this.state = VM_STATE.ERROR;
            return this.state;
          }
          this.pendingChoice = { prompt: this._interpolate(ins.prompt || ''), options: visible };
          this.state = VM_STATE.WAIT_CHOICE;
          return this.state;
        }
        case 'HOTSPOT': {
          if (!ins.cond || this.evalCond(ins.cond)) {
            if (!(ins.once && this.visitedHotspots[ins.id])) {
              this.hotspots = this.hotspots.filter(h => h.id !== ins.id);
              this.hotspots.push({
                id: ins.id,
                x: ins.x,
                y: ins.y,
                w: ins.w,
                h: ins.h,
                label: ins.label,
                target: ins.target,
                once: ins.once,
                visited: !!this.visitedHotspots[ins.id]
              });
            }
          }
          break;
        }
        case 'EXPLORE': {
          this.exploreConfig = {
            hint: this._interpolate(ins.hint || ''),
            exitLabel: ins.exitLabel || null,
            exitText: ins.exitText || '离开此处 · 继续',
            minVisited: ins.minVisited || 0
          };
          this.exploreReturnPc = this.pc - 1;
          this.state = VM_STATE.WAIT_EXPLORE;
          return this.state;
        }
        case 'DESKTOP': {
          this.desktopTask = {
            day: ins.day,
            goal: this._interpolate(ins.goal || ''),
            open: ins.open || '',
            returnLabel: ins.returnLabel || null
          };
          this.state = VM_STATE.WAIT_DESKTOP;
          return this.state;
        }
        case 'CREDITS': {
          const cDef = this.compiled.credits && this.compiled.credits[ins.id];
          const bgmTrack = ins.bgm ? (this.compiled.bgms[ins.bgm] || ins.bgm) : (cDef && cDef.bgm ? (this.compiled.bgms[cDef.bgm] || cDef.bgm) : null);
          this.pendingCredits = {
            id: ins.id,
            src: ins.src || (cDef && cDef.src) || '',
            bgm: bgmTrack,
            vol: ins.vol != null ? ins.vol : (cDef && cDef.vol != null ? cDef.vol : null),
            fade: ins.fade != null ? ins.fade : 1800,
            keepBgm: ins.keepBgm !== false
          };
          this.state = VM_STATE.WAIT_CREDITS;
          this.events.push({ type: 'credits', credits: this.pendingCredits });
          return this.state;
        }
        case 'ENDING': {
          const cDef = ins.credits ? (this.compiled.credits && this.compiled.credits[ins.credits]) : null;
          this.endingInfo = {
            id: ins.id,
            title: ins.title,
            subtitle: ins.subtitle,
            creditsId: ins.credits || null,
            creditsSrc: ins.creditsSrc || (cDef && cDef.src) || null,
            creditsBgm: cDef && cDef.bgm ? (this.compiled.bgms[cDef.bgm] || cDef.bgm) : null,
            creditsVol: cDef && cDef.vol != null ? cDef.vol : null
          };
          this.flags[`ending_${ins.id}`] = true;
          this.state = VM_STATE.ENDING;
          this.events.push({ type: 'ending', ending: this.endingInfo });
          return this.state;
        }
        case 'END': {
          this.state = VM_STATE.END;
          return this.state;
        }
      }
    }

    if (steps >= MAX_STEPS_PER_TICK) {
      this.error = '脚本执行步数超出上限（可能存在死循环跳转）';
      this.state = VM_STATE.ERROR;
      return this.state;
    }

    this.state = VM_STATE.END;
    return this.state;
  }

  advanceText() {
    if (this.state !== VM_STATE.WAIT_TEXT) return this.state;
    this.state = VM_STATE.IDLE;
    return this.proceed();
  }

  finishWaitBeat() {
    if (this.state !== VM_STATE.WAIT_BEAT) return this.state;
    this.waitBeat = null;
    this.state = VM_STATE.IDLE;
    return this.proceed();
  }

  choose(visibleIndex) {
    if (this.state !== VM_STATE.WAIT_CHOICE || !this.pendingChoice) return this.state;
    const opt = this.pendingChoice.options[visibleIndex];
    if (!opt) return this.state;
    this.pendingChoice = null;
    if (this.backlog.length >= MAX_BACKLOG) this.backlog.shift();
    this.backlog.push({ spkName: '选择', text: `▸ ${opt.text}`, scene: this.placeLabel || '', time: this.timeStamp || '', isChoice: true });
    if (!this._jump(opt.target)) return this.state;
    this.state = VM_STATE.IDLE;
    return this.proceed();
  }

  clickHotspot(id) {
    if (this.state !== VM_STATE.WAIT_EXPLORE) return this.state;
    const hs = this.hotspots.find(h => h.id === id);
    if (!hs) return this.state;
    this.visitedHotspots[id] = true;
    hs.visited = true;
    this.hotspots = [];
    this.exploreConfig = null;
    if (!this._jump(hs.target)) return this.state;
    this.state = VM_STATE.IDLE;
    return this.proceed();
  }

  exitExplore() {
    if (this.state !== VM_STATE.WAIT_EXPLORE || !this.exploreConfig || !this.exploreConfig.exitLabel) {
      return this.state;
    }
    const lbl = this.exploreConfig.exitLabel;
    this.hotspots = [];
    this.exploreConfig = null;
    if (!this._jump(lbl)) return this.state;
    this.state = VM_STATE.IDLE;
    return this.proceed();
  }

  syncExternalFlags(externalFlags = {}, externalProps = {}) {
    for (const k of Object.keys(externalFlags)) {
      if (externalFlags[k]) this.flags[k] = true;
    }
    for (const k of Object.keys(externalProps)) {
      this.setProp(k, externalProps[k]);
    }
  }

  returnFromDesktop(externalFlags = {}, externalProps = {}) {
    if (this.state !== VM_STATE.WAIT_DESKTOP) return this.state;
    this.syncExternalFlags(externalFlags, externalProps);
    const task = this.desktopTask;
    this.desktopTask = null;
    if (task && task.returnLabel) {
      if (!this._jump(task.returnLabel)) return this.state;
    }
    this.state = VM_STATE.IDLE;
    return this.proceed();
  }

  finishCredits() {
    if (this.state !== VM_STATE.WAIT_CREDITS) return this.state;
    this.pendingCredits = null;
    this.state = VM_STATE.IDLE;
    return this.proceed();
  }

  jumpToLabel(label, { flags = {}, props = {} } = {}) {
    if (this.compiled.labels[label] == null) return false;
    this.reset();
    for (const k of Object.keys(flags)) {
      if (flags[k]) this.flags[k] = true;
    }
    for (const k of Object.keys(props)) {
      this.setProp(k, props[k]);
    }
    return this._jump(label);
  }

  getVisitedCountFor(ids = []) {
    return ids.filter(id => this.visitedHotspots[id]).length;
  }

  serialize() {
    return {
      storyId: this.compiled.meta.id,
      hash: this.compiled.hash,
      pc: this.pc,
      state: this.state,
      props: Object.assign({}, this.props),
      flags: Object.assign({}, this.flags),
      stage: this.stage,
      stageLabel: this.stageLabel,
      worldMode: this.worldMode,
      currentScene: this.currentScene,
      lastSceneTrans: this.lastSceneTrans,
      timeStamp: this.timeStamp,
      placeLabel: this.placeLabel,
      slots: {
        left: this.slots.left ? Object.assign({}, this.slots.left) : null,
        right: this.slots.right ? Object.assign({}, this.slots.right) : null
      },
      activeProp: this.activeProp ? Object.assign({}, this.activeProp) : null,
      activeCg: this.activeCg ? Object.assign({}, this.activeCg) : null,
      activeFx: this.activeFx.map(f => Object.assign({}, f, { params: Object.assign({}, f.params || {}) })),
      activePreset: this.activePreset || null,
      currentBgm: this.currentBgm,
      currentBgmVol: this.currentBgmVol,
      currentBgmLoop: this.currentBgmLoop,
      currentAmb: this.currentAmb,
      currentAmbVol: this.currentAmbVol,
      camera: Object.assign({}, this.camera),
      bars: this.bars,
      hotspots: this.hotspots.map(h => Object.assign({}, h)),
      visitedHotspots: Object.assign({}, this.visitedHotspots),
      exploreConfig: this.exploreConfig ? Object.assign({}, this.exploreConfig) : null,
      currentText: this.currentText ? Object.assign({}, this.currentText) : null,
      pendingChoice: this.pendingChoice ? {
        prompt: this.pendingChoice.prompt,
        options: this.pendingChoice.options.map(o => Object.assign({}, o))
      } : null,
      desktopTask: this.desktopTask ? Object.assign({}, this.desktopTask) : null,
      pendingCredits: this.pendingCredits ? Object.assign({}, this.pendingCredits) : null,
      endingInfo: this.endingInfo ? Object.assign({}, this.endingInfo) : null,
      backlog: this.backlog.slice(-160)
    };
  }

  deserialize(snap) {
    if (!snap || typeof snap !== 'object') return false;
    if (snap.storyId !== this.compiled.meta.id) return false;
    if (snap.hash !== this.compiled.hash) return false;

    this.pc = Number(snap.pc) || 0;
    this.state = snap.state === VM_STATE.WAIT_BEAT ? VM_STATE.IDLE : (snap.state || VM_STATE.IDLE);
    this.waitBeat = null;
    this.camera = snap.camera ? Object.assign({}, snap.camera) : { mode: 'wide', zoom: 1, dur: 4800 };
    this.bars = snap.bars || 'none';
    this.error = null;
    this.props = Object.assign({}, this.props, snap.props || {});
    this.flags = Object.assign({}, snap.flags || {});
    this.stage = snap.stage || 'prologue';
    this.stageLabel = snap.stageLabel || '';
    this.worldMode = snap.worldMode || 'A';
    this.currentScene = snap.currentScene || null;
    this.lastSceneTrans = snap.lastSceneTrans || 'fade';
    this.timeStamp = snap.timeStamp || '';
    this.placeLabel = snap.placeLabel || '';
    this.slots = {
      left: snap.slots && snap.slots.left ? Object.assign({}, snap.slots.left) : null,
      right: snap.slots && snap.slots.right ? Object.assign({}, snap.slots.right) : null
    };
    this.activeProp = snap.activeProp ? Object.assign({}, snap.activeProp) : null;
    this.activeCg = snap.activeCg ? Object.assign({}, snap.activeCg) : null;
    this.activeFx = Array.isArray(snap.activeFx)
      ? snap.activeFx.map(f => Object.assign({}, f, { params: Object.assign({}, f.params || {}) }))
      : [];
    this.activePreset = snap.activePreset || null;
    this.currentBgm = snap.currentBgm || null;
    this.currentBgmVol = snap.currentBgmVol != null ? snap.currentBgmVol : 0.45;
    this.currentBgmLoop = snap.currentBgmLoop !== false;
    if (snap.currentAmb !== undefined) {
      this.currentAmb = snap.currentAmb || null;
      this.currentAmbVol = snap.currentAmbVol != null ? snap.currentAmbVol : 0.35;
    } else if (this.currentScene && this.compiled.scenes[this.currentScene]) {
      const sc = this.compiled.scenes[this.currentScene];
      this.currentAmb = (sc.amb && sc.amb !== 'none') ? sc.amb : null;
      this.currentAmbVol = sc.ambVol != null ? sc.ambVol : 0.35;
    } else {
      this.currentAmb = null;
      this.currentAmbVol = 0.35;
    }
    this.hotspots = Array.isArray(snap.hotspots) ? snap.hotspots.map(h => Object.assign({}, h)) : [];
    this.visitedHotspots = Object.assign({}, snap.visitedHotspots || {});
    this.exploreConfig = snap.exploreConfig ? Object.assign({}, snap.exploreConfig) : null;
    this.currentText = snap.currentText ? Object.assign({}, snap.currentText) : null;
    this.pendingChoice = snap.pendingChoice ? {
      prompt: snap.pendingChoice.prompt || '',
      options: (snap.pendingChoice.options || []).map(o => Object.assign({}, o))
    } : null;
    this.desktopTask = snap.desktopTask ? Object.assign({}, snap.desktopTask) : null;
    this.pendingCredits = snap.pendingCredits ? Object.assign({}, snap.pendingCredits) : null;
    this.endingInfo = snap.endingInfo ? Object.assign({}, snap.endingInfo) : null;
    this.backlog = Array.isArray(snap.backlog) ? snap.backlog.slice() : [];
    this.events = [];
    return true;
  }
}
