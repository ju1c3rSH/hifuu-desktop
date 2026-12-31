/* scriptParser.js - MicroStory 风格扩展版 .script 文本 DSL 解析器（零依赖、可复用）
 *
 * 支持指令：
 *   声明：#! key=val, @speakers, @props, @scene, @char, @bgm
 *   流程：@label:, TEXT, SCENE, WORLD, STAGE, CHAR, CHAR_HIDE, SHOW_PROP, HIDE_PROP,
 *         FX, BGM, SFX, SET, ADD, SET_FLAG, CLEAR_FLAG, JUMP, CJUMP, IF_FLAG, IF_NOT_FLAG,
 *         CHOICE_START..OPT..CHOICE_END, CHOICE (单行兼容), HOTSPOT, EXPLORE, DESKTOP, ENDING, END
 */
import { isValidEmotion, EMOTION_ORDER } from './emotion.js';

export function hashScript(src) {
  let h = 2166136261 >>> 0;
  const s = String(src || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function unescapeStr(s) {
  return s
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

/**
 * 将一行拆成 token：双引号字符串（含转义）、`->` 箭头、裸词。
 */
function tokenize(line) {
  const tokens = [];
  let i = 0;
  const n = line.length;
  while (i < n) {
    while (i < n && /\s/.test(line[i])) i++;
    if (i >= n) break;
    if (line[i] === ';') break; // 行内注释（双引号外）
    if (line[i] === '"') {
      let j = i + 1;
      let raw = '';
      while (j < n && line[j] !== '"') {
        if (line[j] === '\\' && j + 1 < n) {
          raw += line[j] + line[j + 1];
          j += 2;
        } else {
          raw += line[j];
          j++;
        }
      }
      if (j >= n) throw new Error('未闭合的双引号字符串');
      tokens.push({ type: 'str', value: unescapeStr(raw) });
      i = j + 1;
      continue;
    }
    if (line[i] === '-' && line[i + 1] === '>') {
      tokens.push({ type: 'arrow', value: '->' });
      i += 2;
      continue;
    }
    let j = i;
    while (j < n && !/\s/.test(line[j]) && line[j] !== ';') {
      if (line[j] === '"' && j > i && line[j - 1] === '=') {
        // key="value" 形式的复合属性
        let k = j + 1;
        while (k < n && line[k] !== '"') {
          if (line[k] === '\\' && k + 1 < n) k += 2;
          else k++;
        }
        if (k >= n) throw new Error('未闭合的属性引号');
        const key = line.slice(i, j - 1);
        const val = unescapeStr(line.slice(j + 1, k));
        tokens.push({ type: 'kv', key, value: val });
        j = k + 1;
        i = j;
        break;
      }
      j++;
    }
    if (j > i) {
      const word = line.slice(i, j);
      const eq = word.indexOf('=');
      if (eq > 0 && eq < word.length - 1) {
        tokens.push({ type: 'kv', key: word.slice(0, eq), value: word.slice(eq + 1) });
      } else {
        tokens.push({ type: 'word', value: word });
      }
      i = j;
    }
  }
  return tokens;
}

function collectKv(tokens, startIdx) {
  const map = {};
  for (let i = startIdx; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'kv') map[t.key] = t.value;
  }
  return map;
}

function toNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function parseScript(sourceText) {
  const src = String(sourceText || '').replace(/\r\n?/g, '\n');
  const lines = src.split('\n');

  const meta = { id: 'default', title: 'Untitled', subtitle: '', version: '2.0' };
  const speakers = [];
  const props = []; // { key, label, min, max, defaultVal }
  const propByKey = {};
  const scenes = {};
  const chars = {};
  const bgms = {};
  const credits = {};
  const instructions = [];
  const labels = {};
  const errors = [];

  let inChoice = null; // { prompt, options: [] }

  const pushError = (lineNo, msg) => {
    errors.push({ line: lineNo, message: msg });
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    const raw = lines[idx].trim();
    if (!raw || raw.startsWith(';')) continue;

    if (raw.startsWith('#!')) {
      const body = raw.slice(2).trim();
      const eq = body.indexOf('=');
      if (eq > 0) {
        meta[body.slice(0, eq).trim()] = body.slice(eq + 1).trim();
      }
      continue;
    }

    let tokens;
    try {
      tokens = tokenize(raw);
    } catch (err) {
      pushError(lineNo, err.message);
      continue;
    }
    if (!tokens.length) continue;

    const head = tokens[0];

    // @label:
    if (head.type === 'word' && head.value.startsWith('@') && head.value.endsWith(':') && tokens.length === 1) {
      const lbl = head.value.slice(1, -1);
      if (!lbl) {
        pushError(lineNo, '空标签名');
        continue;
      }
      if (labels[lbl] != null) {
        pushError(lineNo, `重复标签: ${lbl}`);
        continue;
      }
      labels[lbl] = instructions.length;
      continue;
    }

    // 声明指令
    if (head.type === 'word' && head.value.startsWith('@')) {
      const dir = head.value.slice(1).toLowerCase();
      if (dir === 'speakers') {
        for (let i = 1; i < tokens.length; i++) {
          if (tokens[i].type === 'str' || tokens[i].type === 'word') {
            speakers.push(tokens[i].value);
          }
        }
        continue;
      }
      if (dir === 'props') {
        const key = tokens[1] && tokens[1].value;
        const label = tokens[2] && tokens[2].value;
        const min = toNum(tokens[3] && tokens[3].value, 0);
        const max = toNum(tokens[4] && tokens[4].value, 100);
        const def = toNum(tokens[5] && tokens[5].value, 0);
        if (!key) { pushError(lineNo, '@props 缺少键名'); continue; }
        const p = { key, label: label || key, min, max, defaultVal: def, index: props.length };
        props.push(p);
        propByKey[key] = p;
        continue;
      }
      if (dir === 'scene') {
        const id = tokens[1] && tokens[1].value;
        if (!id) { pushError(lineNo, '@scene 缺少 id'); continue; }
        const kv = collectKv(tokens, 2);
        scenes[id] = {
          id,
          title: kv.title || id,
          world: (kv.world || 'A').toUpperCase(),
          bg: kv.bg || '',
          fg: kv.fg || '',
          fallbackImg: kv.fallbackImg || '',
          palette: kv.palette || 'warm',
          amb: kv.amb || 'none',
          ambVol: kv.ambVol != null ? toNum(kv.ambVol, 0.35) : 0.35,
          horizon: kv.horizon != null ? toNum(kv.horizon, 0.45) : 0.45
        };
        continue;
      }
      if (dir === 'char') {
        const id = tokens[1] && tokens[1].value;
        if (!id) { pushError(lineNo, '@char 缺少 id'); continue; }
        const kv = collectKv(tokens, 2);
        chars[id] = {
          id,
          name: kv.name || id,
          world: (kv.world || 'A').toUpperCase(),
          defaultSlot: kv.defaultSlot === 'right' ? 'right' : 'left',
          dir: kv.dir || `img/vn/chars/${id}`,
          silhouette: kv.silhouette || id,
          accent: kv.accent || '#c4b8a4'
        };
        continue;
      }
      if (dir === 'bgm') {
        const id = tokens[1] && tokens[1].value;
        const track = tokens[2] && tokens[2].value;
        if (!id || !track) { pushError(lineNo, '@bgm 需提供 id 与音轨名'); continue; }
        bgms[id] = track;
        continue;
      }
      if (dir === 'credits') {
        const id = tokens[1] && tokens[1].value;
        if (!id) { pushError(lineNo, '@credits 缺少 id'); continue; }
        const kv = collectKv(tokens, 2);
        credits[id] = {
          id,
          src: kv.src || '',
          bgm: kv.bgm || '',
          vol: kv.vol != null ? toNum(kv.vol, 0.52) : null
        };
        continue;
      }
      pushError(lineNo, `未知声明指令: ${head.value}`);
      continue;
    }

    const op = head.value.toUpperCase();

    // CHOICE_START ... OPT ... CHOICE_END 块
    if (op === 'CHOICE_START') {
      if (inChoice) { pushError(lineNo, '嵌套的 CHOICE_START'); continue; }
      const kv = collectKv(tokens, 1);
      inChoice = { op: 'CHOICE', prompt: kv.prompt || '', options: [], line: lineNo };
      continue;
    }
    if (op === 'OPT') {
      if (!inChoice) { pushError(lineNo, 'OPT 必须在 CHOICE_START 块内'); continue; }
      const textTok = tokens[1];
      const arrowIdx = tokens.findIndex(t => t.type === 'arrow');
      if (!textTok || textTok.type !== 'str' || arrowIdx < 2 || !tokens[arrowIdx + 1]) {
        pushError(lineNo, 'OPT 语法错误，应为: OPT "文案" -> label [tag="..."] [if="..."]');
        continue;
      }
      const target = tokens[arrowIdx + 1].value;
      const kv = collectKv(tokens, arrowIdx + 2);
      inChoice.options.push({
        text: textTok.value,
        target,
        tag: kv.tag || '',
        cond: kv.if || ''
      });
      continue;
    }
    if (op === 'CHOICE_END') {
      if (!inChoice) { pushError(lineNo, '多余的 CHOICE_END'); continue; }
      if (!inChoice.options.length) pushError(lineNo, 'CHOICE 块没有选项');
      instructions.push(inChoice);
      inChoice = null;
      continue;
    }

    if (inChoice) {
      pushError(lineNo, `CHOICE 块内不允许指令 ${op}`);
      continue;
    }

    switch (op) {
      case 'TEXT': {
        const spkTok = tokens[1];
        const txtTok = tokens[2];
        if (!spkTok || !txtTok || txtTok.type !== 'str') {
          pushError(lineNo, 'TEXT 语法错误，应为: TEXT <spk> "正文"');
          break;
        }
        const spk = /^\d+$/.test(spkTok.value) ? Number(spkTok.value) : speakers.indexOf(spkTok.value);
        instructions.push({ op: 'TEXT', spk: spk >= 0 ? spk : 0, text: txtTok.value, line: lineNo });
        break;
      }
      case 'CHOICE': {
        // 单行兼容：CHOICE "a" lbl1 "b" lbl2
        const options = [];
        let ok = true;
        for (let i = 1; i < tokens.length; i += 2) {
          const t = tokens[i];
          const lbl = tokens[i + 1];
          if (!t || t.type !== 'str' || !lbl) { ok = false; break; }
          options.push({ text: t.value, target: lbl.value, tag: '', cond: '' });
        }
        if (!ok || !options.length) {
          pushError(lineNo, 'CHOICE 语法错误');
          break;
        }
        instructions.push({ op: 'CHOICE', prompt: '', options, line: lineNo });
        break;
      }
      case 'SCENE': {
        const sceneId = tokens[1] && tokens[1].value;
        if (!sceneId) { pushError(lineNo, 'SCENE 缺少 scene_id'); break; }
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'SCENE',
          sceneId,
          trans: kv.trans || 'fade',
          time: kv.time || null,
          place: kv.place || null,
          line: lineNo
        });
        break;
      }
      case 'WORLD': {
        const w = (tokens[1] && tokens[1].value || 'A').toUpperCase();
        instructions.push({ op: 'WORLD', world: w, line: lineNo });
        break;
      }
      case 'STAGE': {
        const id = tokens[1] && tokens[1].value;
        const label = (tokens[2] && tokens[2].value) || id;
        if (!id) { pushError(lineNo, 'STAGE 缺少 stage_id'); break; }
        instructions.push({ op: 'STAGE', id, label, line: lineNo });
        break;
      }
      case 'CHAR': {
        const charId = tokens[1] && tokens[1].value;
        if (!charId) { pushError(lineNo, 'CHAR 缺少 char_id'); break; }
        const kv = collectKv(tokens, 2);
        const rawMood = kv.mood != null ? String(kv.mood).trim().toLowerCase() : null;
        if (rawMood !== null && rawMood !== 'none' && !isValidEmotion(rawMood)) {
          pushError(lineNo, `未知情绪枚举 mood=${rawMood}（合法值: ${EMOTION_ORDER.join('/')}/none）`);
        }
        let flip = null;
        if (kv.flip != null) {
          const rawFlip = String(kv.flip).trim().toLowerCase();
          if (rawFlip === '1' || rawFlip === 'true') {
            flip = true;
          } else if (rawFlip === '0' || rawFlip === 'false') {
            flip = false;
          } else {
            pushError(lineNo, `非法镜像字段 flip=${kv.flip}（合法值: 0/1/true/false）`);
            flip = false;
          }
        }
        instructions.push({
          op: 'CHAR',
          charId,
          slot: kv.slot || null,
          pose: kv.pose || 'idle',
          expr: kv.expr || 'neutral',
          motion: kv.motion || 'none',
          alpha: kv.alpha != null ? Math.max(0, Math.min(1, toNum(kv.alpha, 1))) : null,
          mood: rawMood,
          flip,
          line: lineNo
        });
        break;
      }
      case 'CHAR_HIDE': {
        const target = (tokens[1] && tokens[1].value) || 'all';
        const kv = collectKv(tokens, 2);
        instructions.push({ op: 'CHAR_HIDE', target, motion: kv.motion || 'fade', line: lineNo });
        break;
      }
      case 'SHOW_PROP': {
        const id = tokens[1] && tokens[1].value;
        const kv = collectKv(tokens, 2);
        if (!id) { pushError(lineNo, 'SHOW_PROP 缺少 id'); break; }
        instructions.push({
          op: 'SHOW_PROP',
          id,
          img: kv.img || `img/vn/props/${id}.png`,
          title: kv.title || '',
          caption: kv.caption || '',
          pos: kv.pos || 'center',
          line: lineNo
        });
        break;
      }
      case 'HIDE_PROP': {
        instructions.push({ op: 'HIDE_PROP', line: lineNo });
        break;
      }
      case 'CG': {
        const id = tokens[1] && tokens[1].value;
        const kv = collectKv(tokens, 2);
        if (!id) { pushError(lineNo, 'CG 缺少 id'); break; }
        instructions.push({
          op: 'CG',
          id,
          img: kv.img || `img/vn/cg/${id}.png`,
          trans: kv.trans || 'fade',
          title: kv.title || '',
          caption: kv.caption || '',
          line: lineNo
        });
        break;
      }
      case 'CG_HIDE': {
        const kv = collectKv(tokens, 1);
        instructions.push({ op: 'CG_HIDE', trans: kv.trans || 'fade', line: lineNo });
        break;
      }
      case 'FX': {
        const mode = (tokens[1] && tokens[1].value) || 'clear';
        const kv = collectKv(tokens, 2);
        const params = {};
        for (const [k, v] of Object.entries(kv)) {
          if (k === 'key' || k === 'layer' || k === 'fade') continue;
          const num = Number(v);
          params[k] = (v !== '' && Number.isFinite(num) && !/^#/.test(v)) ? num : v;
        }
        instructions.push({
          op: 'FX',
          mode,
          id: mode,
          key: kv.key || null,
          layer: kv.layer || null,
          fade: kv.fade != null ? toNum(kv.fade, 360) : null,
          level: params.level != null ? params.level : 1,
          params,
          line: lineNo
        });
        break;
      }
      case 'FX_OFF': {
        const key = tokens[1] && tokens[1].value;
        if (!key) { pushError(lineNo, 'FX_OFF 缺少 key 或 id'); break; }
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'FX_OFF',
          key,
          fade: kv.fade != null ? toNum(kv.fade, 420) : 420,
          line: lineNo
        });
        break;
      }
      case 'FX_PRESET': {
        const presetId = tokens[1] && tokens[1].value;
        if (!presetId) { pushError(lineNo, 'FX_PRESET 缺少预设 id'); break; }
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'FX_PRESET',
          presetId,
          level: kv.level != null ? toNum(kv.level, 1) : 1,
          clear: kv.clear == null ? true : (kv.clear !== '0' && kv.clear !== 'false'),
          fade: kv.fade != null ? toNum(kv.fade, 450) : 450,
          line: lineNo
        });
        break;
      }
      case 'FX_TRIGGER': {
        const id = tokens[1] && tokens[1].value;
        if (!id) { pushError(lineNo, 'FX_TRIGGER 缺少效果 id'); break; }
        const kv = collectKv(tokens, 2);
        const params = {};
        for (const [k, v] of Object.entries(kv)) {
          if (k === 'layer') continue;
          const num = Number(v);
          params[k] = (v !== '' && Number.isFinite(num) && !/^#/.test(v)) ? num : v;
        }
        instructions.push({
          op: 'FX_TRIGGER',
          id,
          layer: kv.layer || null,
          params,
          line: lineNo
        });
        break;
      }
      case 'BGM': {
        const id = (tokens[1] && tokens[1].value) || 'stop';
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'BGM',
          id,
          vol: kv.vol != null ? toNum(kv.vol, 0.45) : 0.45,
          fade: kv.fade != null ? toNum(kv.fade, 1200) : null,
          loop: kv.loop == null ? true : (kv.loop !== '0' && kv.loop !== 'false'),
          offset: kv.offset != null ? toNum(kv.offset, 0) : 0,
          line: lineNo
        });
        break;
      }
      case 'AMB': {
        const id = (tokens[1] && tokens[1].value) || 'stop';
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'AMB',
          id,
          vol: kv.vol != null ? toNum(kv.vol, 0.35) : 0.35,
          fade: kv.fade != null ? toNum(kv.fade, 900) : 900,
          line: lineNo
        });
        break;
      }
      case 'SFX': {
        const name = tokens[1] && tokens[1].value;
        if (!name) { pushError(lineNo, 'SFX 缺少音效名'); break; }
        instructions.push({ op: 'SFX', name, line: lineNo });
        break;
      }
      case 'CAM': {
        const mode = tokens[1] && tokens[1].value;
        if (!['wide', 'close', 'drift-l', 'drift-r', 'reset'].includes(mode)) {
          pushError(lineNo, `CAM 镜头模式非法: ${mode || '(空)'}（仅允许 wide|close|drift-l|drift-r|reset）`);
          break;
        }
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'CAM',
          mode,
          zoom: kv.zoom != null ? toNum(kv.zoom, 1) : null,
          dur: kv.dur != null ? toNum(kv.dur, 4800) : 4800,
          line: lineNo
        });
        break;
      }
      case 'BARS': {
        const mode = tokens[1] && tokens[1].value;
        if (!['none', 'subtle', 'scope'].includes(mode)) {
          pushError(lineNo, `BARS 遮幅模式非法: ${mode || '(空)'}（仅允许 none|subtle|scope）`);
          break;
        }
        instructions.push({ op: 'BARS', mode, line: lineNo });
        break;
      }
      case 'WAIT': {
        const ms = toNum(tokens[1] && tokens[1].value, NaN);
        if (!Number.isFinite(ms) || ms < 50 || ms > 15000) {
          pushError(lineNo, `WAIT 时长非法: ${tokens[1] && tokens[1].value}（需 50–15000 ms）`);
          break;
        }
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'WAIT',
          ms,
          skippable: kv.skippable !== '0' && kv.skippable !== 'false',
          line: lineNo
        });
        break;
      }
      case 'SET': {
        const key = tokens[1] && tokens[1].value;
        const val = toNum(tokens[2] && tokens[2].value, 0);
        if (!key) { pushError(lineNo, 'SET 缺少属性名'); break; }
        instructions.push({ op: 'SET', prop: key, val, line: lineNo });
        break;
      }
      case 'ADD': {
        const key = tokens[1] && tokens[1].value;
        const delta = toNum(tokens[2] && tokens[2].value, 0);
        if (!key) { pushError(lineNo, 'ADD 缺少属性名'); break; }
        instructions.push({ op: 'ADD', prop: key, delta, line: lineNo });
        break;
      }
      case 'SET_FLAG': {
        const flag = tokens[1] && tokens[1].value;
        if (!flag) { pushError(lineNo, 'SET_FLAG 缺少 flag'); break; }
        instructions.push({ op: 'SET_FLAG', flag, line: lineNo });
        break;
      }
      case 'CLEAR_FLAG': {
        const flag = tokens[1] && tokens[1].value;
        if (!flag) { pushError(lineNo, 'CLEAR_FLAG 缺少 flag'); break; }
        instructions.push({ op: 'CLEAR_FLAG', flag, line: lineNo });
        break;
      }
      case 'JUMP': {
        const target = tokens[1] && tokens[1].value;
        if (!target) { pushError(lineNo, 'JUMP 缺少目标标签'); break; }
        instructions.push({ op: 'JUMP', target, line: lineNo });
        break;
      }
      case 'CJUMP': {
        const prop = tokens[1] && tokens[1].value;
        const cmp = (tokens[2] && tokens[2].value || '').toUpperCase();
        const val = toNum(tokens[3] && tokens[3].value, 0);
        const target = tokens[4] && tokens[4].value;
        if (!prop || !['LT', 'LE', 'EQ', 'GE', 'GT'].includes(cmp) || !target) {
          pushError(lineNo, 'CJUMP 语法错误，应为: CJUMP <prop> <LT|LE|EQ|GE|GT> <val> <label>');
          break;
        }
        instructions.push({ op: 'CJUMP', prop, cmp, val, target, line: lineNo });
        break;
      }
      case 'IF_FLAG':
      case 'IF_NOT_FLAG': {
        const flag = tokens[1] && tokens[1].value;
        const target = tokens[2] && tokens[2].value;
        if (!flag || !target) { pushError(lineNo, `${op} 语法错误`); break; }
        instructions.push({ op, flag, target, line: lineNo });
        break;
      }
      case 'HOTSPOT': {
        const id = tokens[1] && tokens[1].value;
        const arrowIdx = tokens.findIndex(t => t.type === 'arrow');
        if (!id || arrowIdx < 2 || !tokens[arrowIdx + 1]) {
          pushError(lineNo, 'HOTSPOT 语法错误，应为: HOTSPOT id x=.. y=.. w=.. h=.. label=".." -> target');
          break;
        }
        const kv = Object.assign({}, collectKv(tokens, 2), collectKv(tokens, arrowIdx + 2));
        const target = tokens[arrowIdx + 1].value;
        instructions.push({
          op: 'HOTSPOT',
          id,
          x: toNum(kv.x, 50),
          y: toNum(kv.y, 50),
          w: toNum(kv.w, 12),
          h: toNum(kv.h, 12),
          label: kv.label || id,
          target,
          once: kv.once === '1' || kv.once === 'true',
          cond: kv.if || '',
          line: lineNo
        });
        break;
      }
      case 'EXPLORE': {
        const hint = (tokens[1] && tokens[1].type === 'str') ? tokens[1].value : '';
        const kv = collectKv(tokens, hint ? 2 : 1);
        instructions.push({
          op: 'EXPLORE',
          hint,
          exitLabel: kv.exitLabel || null,
          exitText: kv.exitText || '离开此处 · 继续',
          minVisited: toNum(kv.minVisited, 0),
          line: lineNo
        });
        break;
      }
      case 'DESKTOP': {
        const kv = collectKv(tokens, 1);
        instructions.push({
          op: 'DESKTOP',
          day: toNum(kv.day, 0),
          goal: kv.goal || '检查电脑里的记录与文件。',
          open: kv.open || '',
          returnLabel: kv.returnLabel || null,
          line: lineNo
        });
        break;
      }
      case 'ENDING': {
        const id = tokens[1] && tokens[1].value;
        const kv = collectKv(tokens, 2);
        if (!id) { pushError(lineNo, 'ENDING 缺少结局 id'); break; }
        instructions.push({
          op: 'ENDING',
          id,
          title: kv.title || id,
          subtitle: kv.subtitle || '',
          credits: kv.credits || '',
          creditsSrc: kv.creditsSrc || '',
          line: lineNo
        });
        break;
      }
      case 'CREDITS': {
        const id = tokens[1] && tokens[1].value;
        if (!id) { pushError(lineNo, 'CREDITS 缺少 id'); break; }
        const kv = collectKv(tokens, 2);
        instructions.push({
          op: 'CREDITS',
          id,
          src: kv.src || '',
          bgm: kv.bgm || '',
          vol: kv.vol != null ? toNum(kv.vol, 0.52) : null,
          fade: kv.fade != null ? toNum(kv.fade, 1800) : 1800,
          keepBgm: kv.keepBgm == null ? true : (kv.keepBgm !== '0' && kv.keepBgm !== 'false'),
          line: lineNo
        });
        break;
      }
      case 'END': {
        instructions.push({ op: 'END', line: lineNo });
        break;
      }
      default:
        pushError(lineNo, `未知指令: ${op}`);
    }
  }

  if (inChoice) pushError(inChoice.line, '未闭合的 CHOICE_START（缺少 CHOICE_END）');

  // 静态引用校验
  const checkLabel = (lbl, line) => {
    if (lbl && labels[lbl] == null) pushError(line, `未定义的标签: ${lbl}`);
  };
  for (const ins of instructions) {
    if (ins.op === 'JUMP' || ins.op === 'CJUMP' || ins.op === 'IF_FLAG' || ins.op === 'IF_NOT_FLAG') {
      checkLabel(ins.target, ins.line);
    } else if (ins.op === 'CHOICE') {
      for (const opt of ins.options) checkLabel(opt.target, ins.line);
    } else if (ins.op === 'HOTSPOT') {
      checkLabel(ins.target, ins.line);
    } else if (ins.op === 'EXPLORE') {
      checkLabel(ins.exitLabel, ins.line);
    } else if (ins.op === 'DESKTOP') {
      checkLabel(ins.returnLabel, ins.line);
    } else if (ins.op === 'SCENE' && !scenes[ins.sceneId]) {
      pushError(ins.line, `未声明的场景: ${ins.sceneId}`);
    } else if (ins.op === 'CHAR' && !chars[ins.charId]) {
      pushError(ins.line, `未声明的角色: ${ins.charId}`);
    } else if (ins.op === 'BGM' && ins.id !== 'stop' && !bgms[ins.id]) {
      pushError(ins.line, `未声明的 BGM: ${ins.id}`);
    } else if (ins.op === 'ENDING' && ins.credits && !credits[ins.credits] && !ins.creditsSrc) {
      pushError(ins.line, `未声明的 CREDITS 配置: ${ins.credits}`);
    } else if (ins.op === 'CREDITS' && !credits[ins.id] && !ins.src) {
      pushError(ins.line, `未声明的 CREDITS 配置: ${ins.id}`);
    }
  }

  return {
    meta,
    hash: hashScript(src),
    speakers,
    props,
    propByKey,
    scenes,
    chars,
    bgms,
    credits,
    instructions,
    labels,
    errors
  };
}
