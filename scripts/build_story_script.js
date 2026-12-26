'use strict';
/* build_story_script.js - 将 f:\秘封平行世界\草稿\第01~18章 无损编译为 public/stories/parallel_world.script (DSL v5.0)
 * 保留所有正文、旁白、题辞、日志、记录与 B 侧尾声，并嵌入可交互热点、选项、XP 桌面与 4 结局。
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { SPEAKERS, CHAPTERS } = require('./story_directing');

const NOVEL_DIR = 'f:/秘封平行世界/草稿';
const OUT_PATH = path.join(__dirname, '..', 'public', 'stories', 'parallel_world.script');
const MAX_LINE_LEN = 112;
const HARD_CAP_LEN = 120;

const ALLOWED_SPRITES = new Set([
  'maribel_a/hold_cry', 'maribel_a/hold_sad', 'maribel_a/idle_flustered', 'maribel_a/idle_hollow',
  'maribel_a/idle_neutral', 'maribel_a/idle_sad', 'maribel_a/idle_serious', 'maribel_a/idle_smile',
  'maribel_a/idle_soft', 'maribel_a/idle_surprised', 'maribel_a/idle_think', 'maribel_a/idle_worry',
  'maribel_a/reach_flustered', 'maribel_a/reach_surprised', 'maribel_a/talk_worry',
  'maribel_a/turn_neutral', 'maribel_a/turn_soft',
  'maribel_b/coat_sad', 'maribel_b/sketch_hollow', 'maribel_b/sketch_soft',
  'renko_a/idle_hollow', 'renko_a/idle_sad', 'renko_a/idle_smile', 'renko_a/idle_soft',
  'renko_a/idle_worry', 'renko_a/notebook_neutral', 'renko_a/notebook_resolve', 'renko_a/notebook_worry',
  'renko_a/reach_cry', 'renko_a/reach_resolve', 'renko_a/reach_soft',
  'renko_a/talk_neutral', 'renko_a/talk_resolve', 'renko_a/talk_serious', 'renko_a/talk_surprised',
  'renko_b/hold_cold', 'renko_b/hold_serious', 'renko_b/idle_cold', 'renko_b/notebook_cold',
  'renko_b/turn_hollow', 'renko_b/turn_soft', 'renko_b/turn_surprised'
]);

function normalizeForCoverage(s) {
  return String(s || '')
    .replace(/^#.*$/gm, '')
    .replace(/[“”"'「」『』《》〔〕（）()\s—…·,，。！？；：、\-|>*`]/g, '')
    .replace(/第\d{2}章完/g, '')
    .replace(/全文完/g, '')
    .toLowerCase();
}

function safeDslText(s) {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '「')
    .replace(/\{([a-zA-Z0-9_]+)\}/g, '｛$1｝')
    .replace(/\s+/g, ' ')
    .trim();
}

function innerQuoteToCorner(s) {
  let open = true;
  return String(s || '').replace(/[“”]/g, ch => {
    if (ch === '“') { open = false; return '「'; }
    open = true;
    return '」';
  });
}

function splitLongText(str, maxLen = MAX_LINE_LEN) {
  const s = str.trim();
  if (s.length <= maxLen) return [s];

  // 按中文句末标点切分
  const parts = [];
  let buf = '';
  for (let i = 0; i < s.length; i++) {
    buf += s[i];
    const ch = s[i];
    const next = s[i + 1] || '';
    const isEnd = (ch === '。' || ch === '！' || ch === '？' || ch === '；') &&
      next !== '」' && next !== '”' && next !== '’';
    const isQuoteEnd = (ch === '」' || ch === '”') &&
      (s[i - 1] === '。' || s[i - 1] === '！' || s[i - 1] === '？');
    if (isEnd || isQuoteEnd) {
      parts.push(buf);
      buf = '';
    }
  }
  if (buf.trim()) parts.push(buf);

  // 合并短句到接近 maxLen，超长单句再按逗号/破折号二次切分
  const out = [];
  let cur = '';
  const flush = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = '';
  };

  for (const part of parts) {
    if (part.length > maxLen) {
      flush();
      const subParts = part.split(/(?<=[，、：；—])/);
      let sub = '';
      for (const sp of subParts) {
        if ((sub + sp).length > maxLen && sub) {
          out.push(sub.trim());
          sub = sp;
        } else {
          sub += sp;
        }
      }
      if (sub.trim()) {
        // 极端无标点长句硬切
        let rem = sub.trim();
        while (rem.length > maxLen) {
          out.push(rem.slice(0, maxLen));
          rem = rem.slice(maxLen);
        }
        if (rem) out.push(rem);
      }
    } else if ((cur + part).length > maxLen && cur) {
      flush();
      cur = part;
    } else {
      cur += part;
    }
  }
  flush();
  return out;
}

function resolveSpeaker(ch, text, prevSpk, seenText) {
  const overrides = ch.speakerOverrides || [];
  for (const ov of overrides) {
    if (ov.afterAnchor && !seenText.includes(ov.afterAnchor)) continue;
    if (text.includes(ov.match)) return ov.spk;
  }
  // 常见内联归因兜底
  if (/梅莉[^”]{0,8}(说|问|叫|答|轻声|小声|笑)/.test(text)) return ch.id === 'ch09' && seenText.includes('便利店') && !seenText.includes('北门外') ? 4 : 2;
  if (/莲子[^”]{0,8}(说|问|叫|答|皱|叹|低声|压低)/.test(text)) return 1;
  if (/宇佐见[^”]{0,8}(说|问|答|接下去)/.test(text)) return 3;
  if (/僧人[^”]{0,8}(说|重复|问)/.test(text)) return 14;
  if (/老板|店主/.test(text)) return 11;
  if (/老先生|管理员/.test(text)) return 6;
  if (/老师/.test(text)) return 8;
  if (/山田/.test(text)) return 10;
  if (/房东/.test(text)) return 13;
  if (/田中/.test(text)) return 12;
  if (prevSpk === ch.defaultSpeakers.primary) return ch.defaultSpeakers.secondary;
  return ch.defaultSpeakers.primary;
}

function parseParagraph(ch, para, prevSpk, seenText) {
  const emitted = [];
  let lastSpk = prevSpk;

  // 纯引用段落（以“开头，只含一段或两段引号对话 + 简短归因）
  const pureMatch = /^“([^”]+)”$/.exec(para);
  if (pureMatch) {
    const spk = resolveSpeaker(ch, para, lastSpk, seenText);
    lastSpk = spk;
    for (const chunk of splitLongText(innerQuoteToCorner(pureMatch[1]))) {
      emitted.push({ spk, text: chunk });
    }
    return { emitted, lastSpk };
  }

  // 双段对话 + 中间动作：“d1” + mid + “d2”
  const twoPartMatch = /^“([^”]+)”([^“”]+?)“([^”]+)”([^“”]*)$/.exec(para);
  if (twoPartMatch) {
    const [, d1, mid, d2, tail] = twoPartMatch;
    const spk = resolveSpeaker(ch, para, lastSpk, seenText);
    lastSpk = spk;
    for (const chunk of splitLongText(innerQuoteToCorner(d1))) emitted.push({ spk, text: chunk });
    const midClean = mid.replace(/^[，,]+|[，,：:]+$/g, '').trim();
    if (midClean) {
      const midText = /[。！？…]$/.test(midClean) ? midClean : `${midClean}。`;
      for (const chunk of splitLongText(innerQuoteToCorner(midText))) emitted.push({ spk: 0, text: chunk });
    }
    for (const chunk of splitLongText(innerQuoteToCorner(d2))) emitted.push({ spk, text: chunk });
    const tailClean = tail.replace(/^[，,]+/, '').trim();
    if (tailClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(tailClean))) emitted.push({ spk: 0, text: chunk });
    }
    return { emitted, lastSpk };
  }

  // 前置动作 + 冒号对话：prefix：“d”
  const colonMatch = /^([^“”]+?)[：:]“([^”]+)”([^“”]*)$/.exec(para);
  if (colonMatch) {
    const [, pre, d, tail] = colonMatch;
    const preClean = pre.trim();
    if (preClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(`${preClean}：`))) emitted.push({ spk: 0, text: chunk });
    }
    const spk = resolveSpeaker(ch, para, lastSpk, seenText);
    lastSpk = spk;
    for (const chunk of splitLongText(innerQuoteToCorner(d))) emitted.push({ spk, text: chunk });
    const tailClean = tail.replace(/^[，,]+/, '').trim();
    if (tailClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(tailClean))) emitted.push({ spk: 0, text: chunk });
    }
    return { emitted, lastSpk };
  }

  // 对话开头 + 尾随旁白：“d” + tail
  const leadMatch = /^“([^”]+)”([^“”]+)$/.exec(para);
  if (leadMatch) {
    const [, d, tail] = leadMatch;
    const spk = resolveSpeaker(ch, para, lastSpk, seenText);
    lastSpk = spk;
    for (const chunk of splitLongText(innerQuoteToCorner(d))) emitted.push({ spk, text: chunk });
    const tailClean = tail.replace(/^[，,]+/, '').trim();
    if (tailClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(tailClean))) emitted.push({ spk: 0, text: chunk });
    }
    return { emitted, lastSpk };
  }

  // 旁白 + 句末独立对话（前句以句号结束，再起“……”）
  const narrPlusQuote = /^([^“”]+[。！？…])“([^”]+)”([^“”]*)$/.exec(para);
  if (narrPlusQuote) {
    const [, n1, d, tail] = narrPlusQuote;
    for (const chunk of splitLongText(innerQuoteToCorner(n1))) emitted.push({ spk: 0, text: chunk });
    const spk = resolveSpeaker(ch, para, lastSpk, seenText);
    lastSpk = spk;
    for (const chunk of splitLongText(innerQuoteToCorner(d))) emitted.push({ spk, text: chunk });
    const tailClean = tail.replace(/^[，,]+/, '').trim();
    if (tailClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(tailClean))) emitted.push({ spk: 0, text: chunk });
    }
    return { emitted, lastSpk };
  }

  // 默认：作为旁白保留全部内嵌文字（把“”替换为「」）
  const clean = innerQuoteToCorner(para.replace(/\n+/g, ' '));
  for (const chunk of splitLongText(clean)) {
    emitted.push({ spk: 0, text: chunk });
  }
  return { emitted, lastSpk };
}

function buildChapter(ch, isFirstChapter) {
  const mdPath = path.join(NOVEL_DIR, ch.file);
  const raw = fs.readFileSync(mdPath, 'utf8').replace(/\r\n?/g, '\n');
  const blocks = raw.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);

  const lines = [];
  lines.push('');
  lines.push(`; ── ${ch.stageTitle}（来源：${ch.file}） ──`);
  lines.push(`@${ch.id}:`);
  if (isFirstChapter) {
    // 保留 @start 入口指向 ch01
  }
  for (const initLine of ch.init) lines.push(initLine);

  const cuesBefore = (ch.cues || []).filter(c => c.before);
  const cuesAfter = (ch.cues || []).filter(c => c.after);
  const cueHits = new Map();
  for (const c of (ch.cues || [])) cueHits.set(c, 0);

  let seenText = '';
  let lastSpk = ch.defaultSpeakers.secondary;
  let epigraphDone = false;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];

    // 跳过章节标题与完结标记
    if (/^#\s+第\d{2}章/.test(b)) continue;
    if (/^（第\d{2}章\s*完）$/.test(b) || b === '（全文完）') continue;

    // 触发 before cues（支持单块或双块合并匹配）
    const nextB = blocks[i + 1] ? `${b}\n\n${blocks[i + 1]}` : b;
    for (const c of cuesBefore) {
      if (cueHits.get(c) > 0) continue;
      if (b.includes(c.before) || (c.before.includes('\n\n') && nextB.includes(c.before))) {
        lines.push(...c.lines);
        cueHits.set(c, cueHits.get(c) + 1);
      }
    }

    // 分隔线
    if (b === '---' || b === '……') {
      continue;
    }

    // 引用块 > ...
    if (b.startsWith('>')) {
      const qLines = b.split('\n').map(l => l.replace(/^>\s?/, '').trim()).filter(Boolean);
      const joined = qLines.join(' ');
      const prefix = !epigraphDone && i <= 2 ? '〔题辞〕' : '〔记录〕';
      epigraphDone = true;
      for (const chunk of splitLongText(`${prefix}${innerQuoteToCorner(joined)}`, MAX_LINE_LEN - 4)) {
        lines.push(`TEXT 0 "${safeDslText(chunk)}"`);
      }
      seenText += '\n' + b;
    } else {
      const { emitted, lastSpk: nextSpk } = parseParagraph(ch, b, lastSpk, seenText);
      lastSpk = nextSpk;
      for (const item of emitted) {
        lines.push(`TEXT ${item.spk} "${safeDslText(item.text)}"`);
      }
      seenText += '\n' + b;
    }

    // 触发 after cues
    for (const c of cuesAfter) {
      if (cueHits.get(c) > 0) continue;
      if (b.includes(c.after)) {
        lines.push(...c.lines);
        cueHits.set(c, cueHits.get(c) + 1);
      }
    }
  }

  // 确认每个 cue 均命中恰好 1 次
  for (const c of (ch.cues || [])) {
    if (cueHits.get(c) !== 1) {
      throw new Error(`[${ch.id}] cue anchor did not match exactly once (${cueHits.get(c)}): ${c.before || c.after}`);
    }
  }

  // 章节结束动作
  if (ch.id === 'ch18') {
    lines.push('ENDING E-TRUTH title="在册" subtitle="同一顶帽子，两个抽屉——她没有被抹除，只是被重新记上了账。"');
    lines.push('END');
  }

  return { lines, raw };
}

async function main() {
  const header = [
    '; ============================================================================',
    '; 《秘封·平行世界：残留》 全十八章无损完整台本 (DSL v5.0)',
    '; 自动编译自 f:\\秘封平行世界\\草稿\\第01~18章（含全部旁白、题辞、日志与 B 侧尾声）',
    '; 请勿手改此文件——如需调整演出/选项/归因，请编辑 scripts/story_directing.js 后重跑',
    '; ============================================================================',
    '#! id=parallel_world',
    '#! title=秘封·平行世界：残留',
    '#! subtitle=广重号至 03:17 的十三日 · 全十八章完整版',
    '#! version=5.0',
    '',
    `@speakers ${SPEAKERS.map(s => `"${s}"`).join(' ')}`,
    '',
    '@props bond "羁绊" 0 100 40',
    '@props resolve "决意" 0 100 30',
    '@props b_trust "镜侧信赖" 0 100 20',
    '@props desktop_clues "桌面证据" 0 5 0',
    '',
    '; ── 15 个剧情场景声明（严格对应 public/img/vn/scenes/<id>.png） ──',
    '@scene train_night       title="广重号 · 夜行列车"         world=A    bg="img/vn/scenes/train_night.png"       fg="img/vn/fg/fg_train_window.png" palette=night   horizon=0.46',
    '@scene takao_shrine      title="高雄废神社 · 地下石室"     world=A    bg="img/vn/scenes/takao_shrine.png"      fg="img/vn/fg/fg_shrine_pillar.png" palette=cave    horizon=0.45',
    '@scene kyoto_street_b    title="京都冬日街头 · 鸭川畔"     world=B    bg="img/vn/scenes/kyoto_street_b.png"    palette=cold    horizon=0.46',
    '@scene kyodai_corridor_b title="京都大学理学部馆 · 长廊"   world=B    bg="img/vn/scenes/kyodai_corridor_b.png" palette=cold    horizon=0.45',
    '@scene clubroom_b        title="文化系馆三楼 · 储物间"     world=B    bg="img/vn/scenes/clubroom_b.png"        palette=cold    horizon=0.45',
    '@scene merry_room_b      title="梅莉的独居公寓"            world=B    bg="img/vn/scenes/merry_room_b.png"      palette=cold    horizon=0.46',
    '@scene renko_room_a      title="莲子公寓 · 深夜书桌"       world=A    bg="img/vn/scenes/renko_room_a.png"      fg="img/vn/fg/fg_desk_pc_edge.png" palette=warm    horizon=0.46',
    '@scene clubroom_a        title="秘封俱乐部 · 部室"         world=A    bg="img/vn/scenes/clubroom_a.png"        fallbackImg="img/gen/room_chairs.jpg" palette=dusk    horizon=0.46',
    '@scene clubroom_a_single title="部室 · 只剩一把椅子"       world=A    bg="img/vn/scenes/clubroom_a_single.png" fallbackImg="img/gen/room_chairs_single.jpg" palette=cold    horizon=0.46',
    '@scene lab_b             title="汤川纪念馆 · 实验室"       world=B    bg="img/vn/scenes/lab_b.png"             fg="img/vn/fg/fg_lab_glass.png" palette=cold    horizon=0.45',
    '@scene rooftop_b         title="理学部馆 · 天台星空"       world=B    bg="img/vn/scenes/rooftop_b.png"         palette=night   horizon=0.48',
    '@scene konbini_b         title="京都深夜便利店"            world=B    bg="img/vn/scenes/konbini_b.png"         palette=cold    horizon=0.46',
    '@scene rendaino_a        title="莲台野 · 六道珍皇寺井边"   world=A    bg="img/vn/scenes/rendaino_a.png"        palette=dusk    horizon=0.46',
    '@scene chamber_seam      title="高雄石室 · 03:17 裂缝"     world=SEAM bg="img/vn/scenes/chamber_seam.png"      fallbackImg="img/gen/chamber.jpg" palette=seam    horizon=0.45',
    '@scene train_morning     title="归途 · 晨光列车"           world=A    bg="img/vn/scenes/train_morning.png"     fg="img/vn/fg/fg_train_window.png" palette=morning horizon=0.46',
    '',
    '; ── 4 组角色声明（世界 A 与世界 B 站位镜像） ──',
    '@char renko_a   name="莲子"     world=A defaultSlot=left  dir="img/vn/chars/renko_a"   silhouette=renko_a   accent="#d8a258"',
    '@char maribel_a name="梅莉"     world=A defaultSlot=right dir="img/vn/chars/maribel_a" silhouette=maribel_a accent="#b594d4"',
    '@char renko_b   name="宇佐见"   world=B defaultSlot=right dir="img/vn/chars/renko_b"   silhouette=renko_b   accent="#7fa8cc"',
    '@char maribel_b name="梅莉（B）" world=B defaultSlot=left  dir="img/vn/chars/maribel_b" silhouette=maribel_b accent="#9aa8bc"',
    '',
    '@bgm calm    "gymnopedie1"',
    '@bgm night   "gymnopedie2"',
    '@bgm tender  "dreamer"',
    '@bgm ache    "heartbreaking"',
    '@bgm cold    "desolation"',
    '',
    '@start:',
    'JUMP ch01'
  ];

  const allLines = [...header];
  const stats = [];

  for (let i = 0; i < CHAPTERS.length; i++) {
    const ch = CHAPTERS[i];
    const { lines, raw } = buildChapter(ch, i === 0);
    allLines.push(...lines);
    const chText = lines.filter(l => l.startsWith('TEXT '));
    const chDialog = chText.filter(l => !l.startsWith('TEXT 0 '));
    const chScriptJoined = chText.map(l => l.replace(/^TEXT\s+\d+\s+"(.*)"$/, '$1')).join('');
    const normMd = normalizeForCoverage(raw);
    const normSc = normalizeForCoverage(chScriptJoined);
    // 计算 4-gram 覆盖率（稳定衡量逐字搬运完整度）
    let hit = 0;
    const total = Math.max(1, normMd.length - 3);
    for (let k = 0; k <= normMd.length - 4; k++) {
      if (normSc.includes(normMd.slice(k, k + 4))) hit++;
    }
    const cov = (hit / total) * 100;
    const maxLen = Math.max(0, ...chText.map(l => {
      const m = /^TEXT\s+\d+\s+"(.*)"$/.exec(l);
      return m ? m[1].length : 0;
    }));
    stats.push({ id: ch.id, lines: chText.length, dialog: chDialog.length, maxLen, cov, mdLen: normMd.length });
  }

  // 其余 3 结局块
  allLines.push('');
  allLines.push('; ── 结局 2：好结局 E-GOOD「看着我的眼睛报时」 ──');
  allLines.push('@ending_good_finish:');
  allLines.push('BGM calm vol=0.36');
  allLines.push('SCENE train_morning trans=fade time="2026/12/14 07:18" place="归途 · 晨光列车"');
  allLines.push('FX_PRESET morning_light level=0.85');
  allLines.push('CHAR renko_a slot=left pose=idle expr=smile motion=enter');
  allLines.push('CHAR maribel_a slot=right pose=idle expr=soft motion=enter');
  allLines.push('TEXT 0 "另一侧的后续留在门背后，没有再被翻开。晨光列车驶出隧道时，梅莉轻轻靠上了她的肩。"');
  allLines.push('ENDING E-GOOD title="看着我的眼睛报时" subtitle="她回来了，部室里的两把椅子也都在。"');
  allLines.push('END');
  allLines.push('');
  allLines.push('; ── 结局 3：普通结局 E-NORMAL「被光照过的忧伤」 ──');
  allLines.push('@ending_normal:');
  allLines.push('BGM ache vol=0.34');
  allLines.push('SCENE clubroom_a trans=fade time="2026/12/14 15:30" place="秘封俱乐部 · 部室"');
  allLines.push('FX_PRESET clubroom_sunset level=0.8');
  allLines.push('CHAR renko_a slot=left pose=idle expr=worry motion=enter');
  allLines.push('CHAR maribel_a slot=right pose=idle expr=neutral motion=enter');
  allLines.push('TEXT 0 "她们回到了同一间部室。两把木椅并排摆着，窗外的冬日阳光照得很直白。"');
  allLines.push('TEXT 2 "……刚才，好像听见很远的地方，有人合上了一本很厚的本子呢。"');
  allLines.push('TEXT 1 "大概是风吧。"');
  allLines.push('TEXT 0 "莲子没有抬头看那把右边的椅子，只是默默把温热的茶往梅莉那边推了推。"');
  allLines.push('ENDING E-NORMAL title="被光照过的忧伤" subtitle="门合上了，只有少数几行数字还记得那十三天。"');
  allLines.push('END');
  allLines.push('');
  allLines.push('; ── 结局 4：镜面结局 E-STAY「交换」 ──');
  allLines.push('@ending_stay:');
  allLines.push('BGM cold vol=0.34');
  allLines.push('SCENE kyoto_street_b trans=split-world time="2026/12/14 06:40" place="镜之京都 · 晨"');
  allLines.push('FX_PRESET world_b_cold level=1');
  allLines.push('CHAR renko_a slot=left pose=idle expr=hollow motion=enter');
  allLines.push('CHAR_HIDE right motion=fade');
  allLines.push('TEXT 0 "没有谁被扔下。只是太阳升起来的时候，站在没有接缝的街道上的，换成了莲子。"');
  allLines.push('TEXT 0 "天空冷清得像一张刚打印出来的白纸。她低头看了一眼自己的表——六点四十分，一分不差。"');
  allLines.push('TEXT 1 "……这一次，换我来等下一次十三天。"');
  allLines.push('ENDING E-STAY title="交换" subtitle="桌面染成了镜之侧的灰白，另一边的人正在替你寻找出口。"');
  allLines.push('END');

  const finalSrc = allLines.join('\n') + '\n';
  fs.writeFileSync(OUT_PATH, finalSrc, 'utf8');

  // 内置编译审计
  const parserUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'scriptParser.js')).href;
  const { parseScript } = await import(parserUrl);
  const compiled = parseScript(finalSrc);
  if (compiled.errors.length) {
    console.error('PARSE ERRORS:', compiled.errors.slice(0, 20));
    process.exit(1);
  }
  for (const ins of compiled.instructions) {
    if (ins.op === 'CHAR') {
      const key = `${ins.charId}/${ins.pose}_${ins.expr}`;
      if (!ALLOWED_SPRITES.has(key)) {
        throw new Error(`Undocumented sprite ${key} at line ${ins.line}`);
      }
    }
    if (ins.op === 'TEXT' && ins.text.length > HARD_CAP_LEN) {
      throw new Error(`Line exceeds hard cap (${ins.text.length}): ${ins.text}`);
    }
  }

  let totalLines = 0, totalDialog = 0, maxAll = 0, wCov = 0, wSum = 0;
  console.log('\nCH    | TEXT | DLG  | MAX | COVERAGE');
  console.log('------|------|------|-----|---------');
  for (const st of stats) {
    totalLines += st.lines;
    totalDialog += st.dialog;
    if (st.maxLen > maxAll) maxAll = st.maxLen;
    wCov += st.cov * st.mdLen;
    wSum += st.mdLen;
    console.log(`${st.id.padEnd(5)} | ${String(st.lines).padStart(4)} | ${String(st.dialog).padStart(4)} | ${String(st.maxLen).padStart(3)} | ${st.cov.toFixed(1)}%`);
  }
  const avgCov = wCov / Math.max(1, wSum);
  console.log('------|------|------|-----|---------');
  console.log(`TOTAL | ${String(totalLines).padStart(4)} | ${String(totalDialog).padStart(4)} | ${String(maxAll).padStart(3)} | ${avgCov.toFixed(2)}%`);
  console.log(`Wrote ${OUT_PATH} (${finalSrc.length} bytes, ${allLines.length} lines, 0 parse errors)`);

  for (const st of stats) {
    if (st.cov < 96) {
      throw new Error(`Coverage below 96% for ${st.id}: ${st.cov.toFixed(2)}%`);
    }
  }
  if (avgCov < 97) {
    throw new Error(`Total coverage below 97%: ${avgCov.toFixed(2)}%`);
  }
}

main().catch(err => {
  console.error('BUILD FAILED:', err);
  process.exit(1);
});
