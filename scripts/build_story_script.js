'use strict';
/* build_story_script.js - 将 f:\秘封平行世界\草稿\第01~16章 无损编译为 public/stories/parallel_world.script (DSL v8.0)
 * 保留所有正文、旁白、题辞、日志与 B 侧微光初遇尾声，并嵌入可交互热点、选项、XP 桌面与 5 结局。
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { SPEAKERS, CHAPTERS } = require('./story_directing');
const { SPRITE_FACING } = require('./char_facing');

const NOVEL_DIR = 'f:/秘封平行世界/草稿';
const OUT_PATH = path.join(__dirname, '..', 'public', 'stories', 'parallel_world.script');
const MAX_LINE_LEN = 112;
const HARD_CAP_LEN = 120;

const ALLOWED_SPRITES = new Set([
  // 42 原脚本差分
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
  'renko_b/turn_hollow', 'renko_b/turn_soft', 'renko_b/turn_surprised',
  // 9 已补齐全量基准与扩展姿态（全部存在于 public/img/vn/chars/）
  'renko_a/idle_neutral', 'renko_a/takao_mud', 'renko_a/watch_check',
  'maribel_a/nohat_soft', 'maribel_a/window_lean',
  'renko_b/coat_rooftop', 'renko_b/camera_aim',
  'maribel_b/pencil_smile', 'maribel_b/coffee_hold',
  // 4 组群像剪影角色（全部存在于 public/img/vn/chars/npc/）
  'npc_colleague/npc_colleague', 'npc_teacher/npc_teacher',
  'npc_caretaker/npc_caretaker', 'npc_monk/npc_monk',
  // 10 个 v3.0 新增高光差分（即插即用，未落盘前由 stageRenderer 自动回退至最贴近的既有姿态）
  'renko_a/pc_focus', 'renko_a/frame_grip', 'renko_a/breakdown_cry',
  'maribel_a/cardigan_chill', 'maribel_a/nohat_worry', 'maribel_a/nohat_smile',
  'renko_b/pen_sign', 'renko_b/sketchbook_offer',
  'maribel_b/kneel_fading', 'maribel_b/street_smile'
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

function resolveSpeaker(ch, quoteText, fullPara, prevSpk, seenText) {
  const overrides = ch.speakerOverrides || [];
  // 1) 优先精确匹配当前引号文本
  for (const ov of overrides) {
    if (ov.afterAnchor && !seenText.includes(ov.afterAnchor)) continue;
    if (quoteText && quoteText.includes(ov.match)) return ov.spk;
  }
  // 2) 再匹配整段上下文
  for (const ov of overrides) {
    if (ov.afterAnchor && !seenText.includes(ov.afterAnchor)) continue;
    if (fullPara && fullPara.includes(ov.match)) return ov.spk;
  }
  // 3) 内联归因兜底（仅检当前对话前后的动作主语）
  const ctx = `${quoteText || ''} ${fullPara || ''}`;
  if (/玛艾露贝莉[^“”]{0,16}(说|问|答|笑|低声|点头|抬头|轻声)/.test(ctx)) return 4;
  if (/梅莉[^“”]{0,16}(说|问|叫|答|轻声|小声|笑|抬起|弯起|偏头|噗嗤|捏着|托腮|摇头|抢上|指尖|轻叹|低语|轻笑|轻答|道|喊|应)/.test(ctx)) {
    return 2;
  }
  if (/莲子[^“”]{0,16}(说|问|叫|答|皱|叹|低声|压低|坐|端详|嗤笑|把笔|重新|别开|一怔|迅速|干脆|轻咳|猛地|双手|嗓音|低头|凝望|咬牙|急喊|探进|轻声)/.test(ctx)) return 1;
  if (/宇佐见[^“”]{0,16}(说|问|答|接下去|隔门|起身|收低|背过|迅速|抬起|开口|声线|淡淡|道)/.test(ctx)) return 3;
  if (/僧人[^“”]{0,10}(说|重复|问|应下|低声)/.test(ctx)) return 14;
  if (/老板|店主/.test(ctx)) return 11;
  if (/老先生|管理员/.test(ctx)) return 6;
  if (/老师/.test(ctx)) return 8;
  if (/山田/.test(ctx)) return 10;
  if (/房东|老太太/.test(ctx)) return 13;
  if (/田中/.test(ctx)) return 12;
  if (prevSpk === ch.defaultSpeakers.primary) return ch.defaultSpeakers.secondary;
  return ch.defaultSpeakers.primary;
}

function parseParagraph(ch, para, prevSpk, seenText) {
  const emitted = [];
  let lastSpk = prevSpk;

  // 多行文中文件/观测日志块（「观测：\n一、……），逐行作为旁白保留
  if (para.includes('\n') && !para.includes('“')) {
    const subLines = para.split('\n').map(l => l.trim()).filter(Boolean);
    for (const sl of subLines) {
      for (const chunk of splitLongText(innerQuoteToCorner(sl))) {
        emitted.push({ spk: 0, text: chunk });
      }
    }
    return { emitted, lastSpk };
  }

  // 纯引用段落：“……”
  const pureMatch = /^“([^”]+)”$/.exec(para);
  if (pureMatch) {
    const spk = resolveSpeaker(ch, pureMatch[1], para, lastSpk, seenText);
    lastSpk = spk;
    for (const chunk of splitLongText(innerQuoteToCorner(pureMatch[1]))) {
      emitted.push({ spk, text: chunk });
    }
    return { emitted, lastSpk };
  }

  // 同一自然段内紧邻的两句对话（可能不同角色）：pre：“d1”“d2”tail
  const adjTwoMatch = /^([^“”]*?)“([^”]+)”\s*“([^”]+)”([^“”]*)$/.exec(para);
  if (adjTwoMatch) {
    const [, pre, d1, d2, tail] = adjTwoMatch;
    const preClean = pre.trim();
    if (preClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(preClean))) emitted.push({ spk: 0, text: chunk });
    }
    const spk1 = resolveSpeaker(ch, d1, `${preClean}“${d1}”`, lastSpk, seenText);
    for (const chunk of splitLongText(innerQuoteToCorner(d1))) emitted.push({ spk: spk1, text: chunk });
    const tailClean = tail.replace(/^[，,]+/, '').trim();
    const spk2 = resolveSpeaker(ch, d2, `“${d2}”${tailClean}`, spk1, seenText);
    for (const chunk of splitLongText(innerQuoteToCorner(d2))) emitted.push({ spk: spk2, text: chunk });
    if (tailClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(tailClean))) emitted.push({ spk: 0, text: chunk });
    }
    return { emitted, lastSpk: spk2 };
  }

  // 双段对话 + 中间动作：“d1” + mid + “d2” + tail
  const twoPartMatch = /^“([^”]+)”([^“”]+?)“([^”]+)”([^“”]*)$/.exec(para);
  if (twoPartMatch) {
    const [, d1, mid, d2, tail] = twoPartMatch;
    const spk = resolveSpeaker(ch, d1, `“${d1}”${mid}`, lastSpk, seenText);
    lastSpk = spk;
    for (const chunk of splitLongText(innerQuoteToCorner(d1))) emitted.push({ spk, text: chunk });
    const midClean = mid.replace(/^[，,]+|[，,：:]+$/g, '').trim();
    if (midClean) {
      const midText = /[。！？…]$/.test(midClean) ? midClean : `${midClean}。`;
      for (const chunk of splitLongText(innerQuoteToCorner(midText))) emitted.push({ spk: 0, text: chunk });
    }
    const spk2 = resolveSpeaker(ch, d2, `${mid}“${d2}”${tail}`, spk, seenText);
    lastSpk = spk2;
    for (const chunk of splitLongText(innerQuoteToCorner(d2))) emitted.push({ spk: spk2, text: chunk });
    const tailClean = tail.replace(/^[，,]+/, '').trim();
    if (tailClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(tailClean))) emitted.push({ spk: 0, text: chunk });
    }
    return { emitted, lastSpk };
  }

  // 前置动作 + 冒号对话：prefix：“d” + tail
  const colonMatch = /^([^“”]+?)[：:]“([^”]+)”([^“”]*)$/.exec(para);
  if (colonMatch) {
    const [, pre, d, tail] = colonMatch;
    const preClean = pre.trim();
    if (preClean) {
      for (const chunk of splitLongText(innerQuoteToCorner(`${preClean}：`))) emitted.push({ spk: 0, text: chunk });
    }
    const spk = resolveSpeaker(ch, d, para, lastSpk, seenText);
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
    const spk = resolveSpeaker(ch, d, para, lastSpk, seenText);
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
    const spk = resolveSpeaker(ch, d, `“${d}”${tail}`, lastSpk, seenText);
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
  if (ch.id === 'ch16') {
    lines.push('IF_FLAG b_epilogue_bright ending_truth_bright');
    lines.push('ENDING E-TRUTH title="在册" subtitle="同一顶帽子，两个抽屉——她没有被抹除，只是被重新记上了账。" credits="truth_finale"');
    lines.push('END');
    lines.push('@ending_truth_bright:');
    lines.push('ENDING E-TRUTH title="在册 · 微光初遇" subtitle="那声初唤的「梅莉」与开篇遥遥闭环——属于她们的秘封俱乐部，冒险才刚刚开始。" credits="truth_finale"');
    lines.push('END');
  }

  return { lines, raw };
}

async function main() {
  const header = [
    '; ============================================================================',
    '; 《秘封·平行世界：残留》 全十六章无损完整台本 (DSL v8.0 · v3.0 精修剧情/去AI味/纠错重编排版)',
    '; 自动编译自 f:\\秘封平行世界\\草稿\\第01~16章（含全部旁白、题辞、日志与 B 侧微光初遇尾声）',
    '; 请勿手改此文件——如需调整演出/选项/归因，请编辑 scripts/story_directing.js 后重跑',
    '; ============================================================================',
    '#! id=parallel_world',
    '#! title=秘封·平行世界：残留',
    '#! subtitle=广重号至 03:17 的十三日 · 全十六章定稿版',
    '#! version=8.0',
    '',
    `@speakers ${SPEAKERS.map(s => `"${s}"`).join(' ')}`,
    '',
    '@props bond "羁绊" 0 100 40',
    '@props resolve "决意" 0 100 30',
    '@props b_trust "镜侧信赖" 0 100 20',
    '@props desktop_clues "桌面证据" 0 5 0',
    '',
    '; ── 29 个剧情场景声明（严格对应 public/img/vn/scenes/<id>.png 与 public/audio/amb/<amb>.mp3） ──',
    '@scene train_night            title="广重号 · 夜行列车"             world=A    bg="img/vn/scenes/train_night.png"            fg="img/vn/fg/fg_train_window.png"    palette=night   amb=train_rail     ambVol=0.38 horizon=0.46',
    '@scene takao_forest_fog       title="高雄参道 · 晨雾石阶"           world=A    bg="img/vn/scenes/takao_forest_fog.png"       fg="img/vn/fg/fg_torii_moss.png"      palette=cave    amb=forest_wind    ambVol=0.34 horizon=0.45',
    '@scene takao_ruins_above      title="高雄废神社 · 塌陷主屋与窄石缝" world=A    bg="img/vn/scenes/takao_ruins_above.png"      fg="img/vn/fg/fg_torii_moss.png"      fallbackImg="img/vn/scenes/takao_forest_fog.png" palette=cave    amb=forest_wind    ambVol=0.34 horizon=0.45',
    '@scene takao_shrine           title="高雄废神社 · 地下石室"         world=A    bg="img/vn/scenes/takao_shrine.png"           fg="img/vn/fg/fg_cave_arch.png"       palette=cave    amb=cave_drip      ambVol=0.36 horizon=0.45',
    '@scene kyoto_street_b         title="京都冬日街头 · 鸭川畔"         world=B    bg="img/vn/scenes/kyoto_street_b.png"                                                 palette=cold    amb=river_kyoto    ambVol=0.28 horizon=0.46',
    '@scene kyodai_corridor_b      title="京都大学理学部馆 · 长廊"       world=B    bg="img/vn/scenes/kyodai_corridor_b.png"                                              palette=cold    amb=lab_hum        ambVol=0.22 horizon=0.45',
    '@scene kyodai_office_b        title="京大二楼 · 教务处"             world=B    bg="img/vn/scenes/kyodai_office_b.png"                                                palette=cold    amb=indoor_quiet   ambVol=0.22 horizon=0.45',
    '@scene clubroom_b             title="文化系馆三楼 · 储物间"         world=B    bg="img/vn/scenes/clubroom_b.png"                                                     palette=cold    amb=indoor_quiet   ambVol=0.20 horizon=0.45',
    '@scene bookstore_b            title="一乘寺 · 旧书店"               world=B    bg="img/vn/scenes/bookstore_b.png"                                                    palette=cold    amb=indoor_quiet   ambVol=0.24 horizon=0.46',
    '@scene empty_classroom_b      title="汤川纪念馆 · 空自习室"         world=B    bg="img/vn/scenes/empty_classroom_b.png"                                              palette=cold    amb=lab_hum        ambVol=0.20 horizon=0.45',
    '@scene merry_room_b           title="梅莉的独居公寓"                world=B    bg="img/vn/scenes/merry_room_b.png"                                                   palette=cold    amb=clubroom_clock ambVol=0.22 horizon=0.46',
    '@scene usami_room_b           title="北门旧楼五楼 · 宇佐见公寓"     world=B    bg="img/vn/scenes/usami_room_b.png"                                                   fallbackImg="img/vn/scenes/merry_room_b.png" palette=cold    amb=indoor_quiet   ambVol=0.22 horizon=0.46',
    '@scene usami_market_b         title="北门超市 · 冷白货架通道"       world=B    bg="img/vn/scenes/usami_market_b.png"                                                 fallbackImg="img/vn/scenes/konbini_b.png" palette=cold    amb=konbini_hum    ambVol=0.26 horizon=0.46',
    '@scene apartment_mailbox_b    title="北门外公寓 · 一楼信箱"         world=B    bg="img/vn/scenes/apartment_mailbox_b.png"                                            palette=cold    amb=rooftop_wind   ambVol=0.26 horizon=0.46',
    '@scene hospital_room_a        title="京都 · 留观病房"               world=A    bg="img/vn/scenes/hospital_room_a.png"                                                palette=warm    amb=indoor_quiet   ambVol=0.20 horizon=0.46',
    '@scene renko_room_a           title="莲子公寓 · 深夜书桌"           world=A    bg="img/vn/scenes/renko_room_a.png"           fg="img/vn/fg/fg_desk_pc_edge.png"    palette=warm    amb=pc_night       ambVol=0.28 horizon=0.46',
    '@scene clubroom_a             title="秘封俱乐部 · 部室"             world=A    bg="img/vn/scenes/clubroom_a.png"                                                     fallbackImg="img/gen/room_chairs.jpg" palette=dusk amb=clubroom_clock ambVol=0.26 horizon=0.46',
    '@scene clubroom_a_single      title="部室 · 只剩一把椅子"           world=A    bg="img/vn/scenes/clubroom_a_single.png"                                              fallbackImg="img/gen/room_chairs_single.jpg" palette=cold amb=clubroom_clock ambVol=0.22 horizon=0.46',
    '@scene lab_b                  title="汤川纪念馆 · 实验室"           world=B    bg="img/vn/scenes/lab_b.png"                  fg="img/vn/fg/fg_lab_glass.png"       palette=cold    amb=lab_hum        ambVol=0.26 horizon=0.45',
    '@scene rooftop_b              title="理学部馆 · 天台星空"           world=B    bg="img/vn/scenes/rooftop_b.png"                                                      palette=night   amb=rooftop_wind   ambVol=0.34 horizon=0.48',
    '@scene konbini_b              title="京都深夜便利店"                world=B    bg="img/vn/scenes/konbini_b.png"                                                      palette=cold    amb=konbini_hum    ambVol=0.30 horizon=0.46',
    '@scene konbini_street_night_b title="京大北门街角 · 冬夜便利店外"   world=B    bg="img/vn/scenes/konbini_street_night_b.png" fg="img/vn/fg/fg_konbini_breath.png" fallbackImg="img/vn/scenes/kyoto_street_b.png" palette=night   amb=rooftop_wind   ambVol=0.28 horizon=0.46',
    '@scene enmado_gate_a          title="千本阎魔堂 · 古木山门"         world=A    bg="img/vn/scenes/enmado_gate_a.png"                                                  palette=dusk    amb=temple_wind    ambVol=0.30 horizon=0.45',
    '@scene rendaino_a             title="莲台野 · 六道珍皇寺井边"       world=A    bg="img/vn/scenes/rendaino_a.png"             fg="img/vn/fg/fg_well_rim.png"        palette=dusk    amb=temple_wind    ambVol=0.30 horizon=0.46',
    '@scene toribeno_stele_a       title="鸟边野 · 风葬地石碑"           world=A    bg="img/vn/scenes/toribeno_stele_a.png"                                               palette=dusk    amb=forest_wind    ambVol=0.32 horizon=0.48',
    '@scene chamber_seam           title="高雄石室 · 03:17 裂缝"         world=SEAM bg="img/vn/scenes/chamber_seam.png"           fg="img/vn/fg/fg_seam_glow.png"       fallbackImg="img/gen/chamber.jpg" palette=seam amb=seam_rift      ambVol=0.38 horizon=0.45',
    '@scene world_fold_seam        title="世界折痕 · 静止之光"           world=SEAM bg="img/vn/scenes/world_fold_seam.png"        fg="img/vn/fg/fg_seam_glow.png"       palette=seam    amb=seam_rift      ambVol=0.34 horizon=0.46',
    '@scene sanjo_bridge_a         title="三条大桥 · 冬日鸭川"           world=A    bg="img/vn/scenes/sanjo_bridge_a.png"                                                 palette=morning amb=river_kyoto    ambVol=0.34 horizon=0.47',
    '@scene train_morning          title="归途 · 晨光列车"               world=A    bg="img/vn/scenes/train_morning.png"          fg="img/vn/fg/fg_train_window.png"    palette=morning amb=train_rail     ambVol=0.30 horizon=0.46',
    '',
    '; ── 4 组角色声明（世界 A 与世界 B 站位镜像） ──',
    '@char renko_a   name="莲子"     world=A defaultSlot=left  dir="img/vn/chars/renko_a"   silhouette=renko_a   accent="#d8a258"',
    '@char maribel_a name="梅莉"     world=A defaultSlot=right dir="img/vn/chars/maribel_a" silhouette=maribel_a accent="#b594d4"',
    '@char renko_b   name="宇佐见"   world=B defaultSlot=right dir="img/vn/chars/renko_b"   silhouette=renko_b   accent="#7fa8cc"',
    '@char maribel_b name="玛艾露贝莉" world=B defaultSlot=left  dir="img/vn/chars/maribel_b" silhouette=maribel_b accent="#9aa8bc"',
    '',
    '; ── 4 组群像剪影角色（同僚 / 教务老师 / 管理员 / 僧人） ──',
    '@char npc_colleague name="同僚"     world=B defaultSlot=left  dir="img/vn/chars/npc" silhouette=npc_colleague accent="#8aa0b2"',
    '@char npc_teacher   name="教务老师" world=B defaultSlot=right dir="img/vn/chars/npc" silhouette=npc_teacher   accent="#8a97a6"',
    '@char npc_caretaker name="管理员"   world=B defaultSlot=right dir="img/vn/chars/npc" silhouette=npc_caretaker accent="#9ca298"',
    '@char npc_monk      name="僧人"     world=A defaultSlot=right dir="img/vn/chars/npc" silhouette=npc_monk      accent="#a6aa9c"',
    '',
    '@bgm calm    "gymnopedie1"',
    '@bgm night   "gymnopedie2"',
    '@bgm tender  "dreamer"',
    '@bgm ache    "heartbreaking"',
    '@bgm cold    "desolation"',
    '@bgm finale  "hifuu_finale"',
    '',
    '@credits truth_finale src="stories/parallel_world.credits.json" bgm="finale" vol=0.56',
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

  // 其余动态多维结局块
  allLines.push('');
  allLines.push('; ── 结局 2：好结局 E-GOOD「看着我的眼睛报时」 ──');
  allLines.push('@ending_good_finish:');
  allLines.push('BGM calm vol=0.36');
  allLines.push('SCENE train_morning trans=fade time="2026/12/14 08:50" place="归途 · 晨光列车"');
  allLines.push('FX_PRESET morning_light level=0.85');
  allLines.push('CHAR renko_a slot=left pose=idle expr=smile motion=enter mood=gentle flip=0');
  allLines.push('CHAR maribel_a slot=right pose=idle expr=soft motion=enter mood=gentle flip=0');
  allLines.push('TEXT 0 "另一侧的门合上了，那些没有算完的余项留在了门背后。"');
  allLines.push('CJUMP b_trust GE 40 ending_good_warm');
  allLines.push('TEXT 2 "……那边的人，大概也会好好生活下去吧。"');
  allLines.push('JUMP ending_good_close');
  allLines.push('@ending_good_warm:');
  allLines.push('TEXT 2 "临走前我看见她把钥匙留在了玄关钩上——那边应该也不会太冷。"');
  allLines.push('@ending_good_close:');
  allLines.push('TEXT 1 "嗯。我们回去把社团室的炉子重新点上吧。"');
  allLines.push('TEXT 0 "晨光列车驶出隧道时，梅莉轻轻靠上了她的肩，睡意来得安静又踏实。"');
  allLines.push('ENDING E-GOOD title="看着我的眼睛报时" subtitle="她回来了，部室里的两把椅子也都在，只是另一侧的账本尚未翻到最后一页。"');
  allLines.push('END');
  allLines.push('');
  allLines.push('; ── 结局 3：普通结局 E-NORMAL「慢了三秒的冬晨」 ──');
  allLines.push('@ending_normal:');
  allLines.push('BGM ache vol=0.34');
  allLines.push('SCENE clubroom_a trans=fade time="2026/12/14 15:30" place="秘封俱乐部 · 部室"');
  allLines.push('FX_PRESET clubroom_sunset level=0.8');
  allLines.push('CHAR renko_a slot=left pose=idle expr=worry motion=enter mood=uneasy flip=0');
  allLines.push('CHAR maribel_a slot=right pose=idle expr=neutral motion=enter mood=calm flip=0');
  allLines.push('TEXT 0 "她们回到了同一间部室。冬日阳光从窗框斜进来，桌上的日程本还停在十二月十四日。"');
  allLines.push('TEXT 2 "……刚才在电车上，我好像听见很远的地方，有人合上了一本很厚的本子。"');
  allLines.push('TEXT 1 "大概是风吹到门框了吧。"');
  allLines.push('TEXT 0 "莲子没接那句话，只低头看了看手腕上的表——不知道从什么时候起，指针比标准报时慢了三秒出头。"');
  allLines.push('TEXT 0 "她没有去拨正它，只是把那页记满数据的草稿纸折好，压进了书桌抽屉最底层。"');
  allLines.push('ENDING E-NORMAL title="慢了三秒的冬晨" subtitle="门合上了。只有腕表慢掉的那三秒，还替她记得那十三天。"');
  allLines.push('END');
  allLines.push('');
  allLines.push('; ── 结局 4：镜面交换分支（根据镜侧信赖与决意动态分叉） ──');
  allLines.push('@ending_stay_eval:');
  allLines.push('CJUMP b_trust GE 48 ending_stay_check_resolve');
  allLines.push('JUMP ending_stay');
  allLines.push('@ending_stay_check_resolve:');
  allLines.push('CJUMP resolve GE 48 ending_stay_pact');
  allLines.push('JUMP ending_stay');
  allLines.push('');
  allLines.push('; ── 结局 4A：E-STAY-PACT「双镜之约」 ──');
  allLines.push('@ending_stay_pact:');
  allLines.push('BGM night vol=0.34');
  allLines.push('SCENE kyoto_street_b trans=split-world time="2026/12/14 06:40" place="镜之京都 · 晨"');
  allLines.push('FX_PRESET world_b_cold level=0.85');
  allLines.push('CHAR renko_a slot=left pose=idle expr=hollow motion=enter mood=uneasy flip=0');
  allLines.push('CHAR renko_b slot=right pose=notebook expr=cold motion=enter mood=focused flip=0');
  allLines.push('TEXT 0 "早晨六点四十分，太阳照常升起来。没有风，没有线，整条街道结实得无处下脚。"');
  allLines.push('TEXT 0 "莲子抬起手腕看了一眼表盘，身后忽然响起一阵干脆的脚步声。另一个她穿着实验服停在路边，手里多了一本深蓝布脊的观察日志。"');
  allLines.push('CHAR renko_b slot=right pose=turn expr=soft mood=gentle flip=0');
  allLines.push('TEXT 3 "别站在风口发呆。十三天还长，回实验室——这次换我帮你把这边算清楚。"');
  allLines.push('TEXT 1 "……行。那你先借我一台离线电脑，别用云端自动同步的。"');
  allLines.push('ENDING E-STAY-PACT title="双镜之约" subtitle="她留在了镜子这边，但这一次，她不再是一个人对着空白的椅子发问。"');
  allLines.push('END');
  allLines.push('');
  allLines.push('; ── 结局 4B：E-STAY「交换」 ──');
  allLines.push('@ending_stay:');
  allLines.push('BGM cold vol=0.34');
  allLines.push('SCENE kyoto_street_b trans=split-world time="2026/12/14 06:40" place="镜之京都 · 晨"');
  allLines.push('FX_PRESET world_b_cold level=1');
  allLines.push('CHAR renko_a slot=left pose=idle expr=hollow motion=enter mood=hollow flip=0');
  allLines.push('CHAR_HIDE right motion=fade');
  allLines.push('TEXT 0 "早晨六点四十分，太阳照常升起来。没有风，没有线，整条街道结实得无处下脚。"');
  allLines.push('TEXT 0 "莲子抬起手腕看了一眼表盘，又抬头望向彻底空了的晴空。兜里那张褪色的便签纸角硌着掌心。"');
  allLines.push('TEXT 1 "……这一次，换我来等下一次十三天。"');
  allLines.push('ENDING E-STAY title="交换" subtitle="站在冬日街口的人换成了莲子。另一边的人，正在替她寻找出口。"');
  allLines.push('END');
  allLines.push('');
  allLines.push('; ── 结局 5：E-FADE「天亮之后」 ──');
  allLines.push('@ending_fade:');
  allLines.push('BGM ache vol=0.32');
  allLines.push('SCENE takao_shrine trans=fade time="2026/12/14 06:17" place="高雄石室 · 拂晓"');
  allLines.push('FX_PRESET world_b_cold level=0.8');
  allLines.push('CHAR_HIDE right motion=fade');
  allLines.push('CHAR renko_a slot=left pose=idle expr=sad motion=enter mood=depressed flip=0');
  allLines.push('TEXT 0 "她把手收了回来，靠着冰凉的石壁一直坐到东壁的光彻底收拢。"');
  allLines.push('TEXT 0 "六点十七分，岩壁严严实实合上了。石室里只剩那一顶白色的荷叶帽，安静地躺在她膝头。"');
  allLines.push('TEXT 1 "……下山吧。天已经亮了。"');
  allLines.push('ENDING E-FADE title="天亮之后" subtitle="东壁合上了。她带回了那顶帽子，也把未竟的答案留在了六点十七分。"');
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
  const moodCounts = {};
  const flipCounts = { flipped: 0, native: 0 };
  const flippedLines = [];
  for (const ins of compiled.instructions) {
    if (ins.op === 'CHAR') {
      const key = `${ins.charId}/${ins.pose}_${ins.expr}`;
      if (!ALLOWED_SPRITES.has(key)) {
        throw new Error(`Undocumented sprite ${key} at line ${ins.line}`);
      }
      if (!SPRITE_FACING[key]) {
        throw new Error(`Missing SPRITE_FACING entry for ${key} at line ${ins.line}`);
      }
      if (typeof ins.flip !== 'boolean') {
        throw new Error(`CHAR missing explicit flip=0|1 at line ${ins.line} (${key})`);
      }
      if (ins.flip) {
        flipCounts.flipped++;
        flippedLines.push(`L${ins.line}:${key}`);
      } else {
        flipCounts.native++;
      }
      const m = ins.mood || '(none)';
      moodCounts[m] = (moodCounts[m] || 0) + 1;
    }
    if (ins.op === 'TEXT' && ins.text.length > HARD_CAP_LEN) {
      throw new Error(`Line exceeds hard cap (${ins.text.length}): ${ins.text}`);
    }
  }
  console.log('MOOD DISTRIBUTION:', JSON.stringify(moodCounts));
  console.log('FLIP DISTRIBUTION:', JSON.stringify(flipCounts), '→', flippedLines.join(', '));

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
