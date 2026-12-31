'use strict';
const DAYS = [
  require('../content/days/day00.js'),
  require('../content/days/day01.js'),
  require('../content/days/day02.js'),
  require('../content/days/day03.js'),
  require('../content/days/day04.js'),
  require('../content/days/day05.js'),
  require('../content/days/day06.js'),
  require('../content/days/day07.js'),
  require('../content/days/day08.js'),
  require('../content/days/day09.js'),
  require('../content/days/day10.js'),
  require('../content/days/day11.js'),
  require('../content/days/day12.js'),
  require('../content/days/day13.js')
];
DAYS.forEach((mod, d) => {
  if (mod.day !== d) throw new Error(`day${d} 的 day 字段写成 ${mod.day}`);
});

const { sites: SITES } = require('../content/sites.js');
const IM_DATA = require('../content/im.js');
const USAMI_PACK = require('../content/owners/usami.js');
const { normalizeOwner, getOwnerProfile } = require('./owners');

function getContentPack(ownerId) {
  const owner = normalizeOwner(ownerId);
  if (owner === 'usami') {
    return {
      owner,
      days: USAMI_PACK.days || [],
      sites: USAMI_PACK.sites || [],
      im: USAMI_PACK.im || { contacts: {}, segments: [] }
    };
  }
  return {
    owner: 'renko',
    days: DAYS,
    sites: SITES,
    im: IM_DATA
  };
}

function cloneFile(f) {
  const out = Object.assign({}, f);
  if (f.content && typeof f.content === 'object') {
    out.content = Object.assign({}, f.content);
    if (Array.isArray(f.content.pages)) {
      out.content.pages = f.content.pages.map(p => Object.assign({}, p));
    }
  }
  return out;
}

function applyErasureDrift(f, state) {
  // 渐进式除籍：系统静默更改元数据与视觉内容，不弹窗提醒
  if (f.id === 'room01' && state.day >= 10) {
    f.content.variant = 'chairs_single';
    f.content.photo = 'gen/room_chairs_single.jpg';
    f.content.note = '拍的时候没开灯（总觉得少了一点什么）';
    f.size = 2_018_412;
  }
  if (f.id === 'rec_laugh' && state.day >= 9) {
    f.content.caption = '2026/11/18 16:10  （位置未知）';
    f.content.note = '数据还在。文件属性里的第二个人名空了。';
  }
  if (f.id === 'd10_photo' && state.day >= 12) {
    f.content.fadedMore = true;
    f.content.photo = 'gen/bike_hand_d12.jpg';
    f.content.note = '车把还在。放在上面那只手更淡了。';
  }
  return f;
}

function decorFile(f, state) {
  const out = applyErasureDrift(cloneFile(f), state);
  out.read = !!state.read[f.id];
  if (out.kind === 'text' && state.edits[f.id] != null) {
    out.content = { text: state.edits[f.id], edited: true };
  }
  if (out.kind === 'image' && state.measured[f.id] != null) {
    out.measured = state.measured[f.id];
  }
  return out;
}

function buildIm(state, pack) {
  const imData = (pack && pack.im) || IM_DATA;
  const sentRaw = Array.isArray(state.imSent) ? state.imSent : [];
  const ep = !!state.epilogueActive;

  if (ep && state.ending === 'E-BAD') {
    return {
      contacts: imData.contacts,
      segments: [],
      sent: [],
      drift: { avatarGrey: true, listed: false, faded: true, nameBlank: true },
      alias: null,
      empty: true
    };
  }

  const segments = (imData.segments || [])
    .filter(s => s.day <= state.day)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(s => ({
      day: s.day,
      date: s.date,
      lines: s.lines.map(l => l.slice()),
      seen: !!state.read['im_seg_' + s.day],
      isNew: !ep && s.day === state.day
    }));

  if (ep && state.ending !== 'E-BAD') {
    const epLines = [];
    if (state.ending === 'E-TRUTH') {
      epLines.push(['09:03', 'm', '到家啦。帽子还湿哒哒的呢 (´・ω・`)']);
      if (sentRaw.length > 0) {
        epLines.push(['09:04', 'm', '你这十几天发过来的那些，我全都一条一条看完了哦。笨蛋 (´∀｀*)']);
      }
    } else if (state.ending === 'E-GOOD') {
      epLines.push(['07:12', 'm', '部室的两把椅子都在呢。我刚才顺手又往窗边挪了一点点 (´∀｀*)']);
    } else if (state.ending === 'E-NORMAL') {
      epLines.push(['07:30', 'm', '到家了哦～……不过你刚才在电车上，又报错时间了呢 (￣▽￣;)']);
    }
    if (epLines.length) {
      segments.push({
        day: 14,
        date: '2026/12/14',
        lines: epLines,
        seen: !!state.read.im_seg_14,
        isNew: false,
        epilogue: true
      });
    }
  }

  let drift;
  let alias = null;
  if (ep) {
    drift = { avatarGrey: false, listed: true, faded: false, nameBlank: false };
  } else {
    drift = {
      avatarGrey: state.day >= 6,
      listed: state.day < 9,
      faded: state.day >= 9,
      nameBlank: state.day >= 12
    };
    if (state.imAlias && state.imAlias.day === state.day && state.imAlias.text) {
      drift.nameBlank = false;
      alias = state.imAlias.text;
    }
  }

  const sentStatus = ep
    ? (state.ending === 'E-TRUTH' ? 'read' : 'delivered')
    : (state.day >= 9 ? 'rejected' : 'pending');

  const sent = sentRaw.map(m => Object.assign({}, m, { status: sentStatus }));

  return {
    contacts: imData.contacts,
    segments,
    sent,
    drift,
    alias,
    empty: false
  };
}

function buildWorld(state) {
  const pack = getContentPack(state.owner);
  const ownerProfile = getOwnerProfile(pack.owner);
  const mods = pack.days.filter(m => m.day <= state.day);
  const files = [];
  const staticTrash = [];
  const mails = [];
  const userTrashIds = new Set((state.trash || []).map(t => t.id));

  for (const m of mods) {
    for (const f of m.files || []) {
      if (f.goneDay != null && state.day > f.goneDay) continue;
      if (userTrashIds.has(f.id)) continue;
      if (f.inTrash && !(state.restored || []).includes(f.id)) {
        staticTrash.push(decorFile(f, state));
        continue;
      }
      files.push(decorFile(f, state));
    }
    for (const mail of m.mails || []) {
      mails.push(Object.assign({}, mail, { read: !!state.read[mail.id] }));
    }
  }

  for (const s of state.sentMails || []) {
    const copy = Object.assign({}, s, { read: s.kind === 'sent' ? true : !!state.read[s.id] });
    // 第9天起，退信记录里的收件人地址逐渐被抹成 <undisclosed>
    if (state.day >= 9 && copy.kind === 'bounce' && copy.body) {
      copy.body = copy.body.replace(/To: merry@hifuu\.example/g, 'To: <undisclosed>');
    }
    mails.push(copy);
  }

  for (const s of state.shots || []) {
    files.push(decorFile({
      id: s.id,
      path: 'C:/我的文档/秘封俱乐部/截图/截图_' + s.id + '.png',
      name: '截图_' + s.id + '.png',
      kind: 'image',
      icon: 'photo',
      day: s.day,
      size: 402_118,
      mtime: s.mtime,
      content: { kind: 'sketch', photo: 'gen/sketch.jpg', seed: 606, caption: '截图', note: '来自一个不该出现在这里的画面。' }
    }, state));
  }

  const trash = staticTrash.concat((state.trash || []).map(t => Object.assign({}, t, { inTrash: true })));
  mails.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  // localhost:3170 需要玩家在 day >= 7 后通过 CMD 或地址栏主动发现；访问过才会进入收藏夹
  const sites = pack.sites.filter(s => {
    if (s.day > state.day) return false;
    if (s.discoverOnly && !state.seen[s.url]) return false;
    return true;
  }).map(s => ({ url: s.url, title: s.title, day: s.day }));

  const cur = mods[mods.length - 1] || pack.days[0];
  const today = mods.find(m => m.day === state.day);
  const im = buildIm(state, pack);
  const notices = today && today.onEnter ? [Object.assign({}, today.onEnter)] : [];
  if (!state.epilogueActive && pack.owner === 'renko' && state.day >= 1) {
    const newSeg = im.segments.find(s => s.isNew && !s.epilogue);
    if (newSeg) {
      notices.push({
        title: '秘封通信',
        text: `已恢复 1 段本地记录（${newSeg.date}）`,
        sound: 'notify',
        open: 'im'
      });
    }
  }

  return {
    owner: ownerProfile,
    day: state.day,
    date: cur.date,
    weekday: cur.weekday,
    files,
    mails,
    sites,
    trash,
    im,
    notices,
    unread: mails.filter(x => !x.read).length,
    fog: !!state.flags.fog_on,
    autocompleteMerry: state.day < 6,
    epilogueActive: !!state.epilogueActive,
    ending: state.ending || null,
    morningNote: (today && today.morningNote) || null,
    interlude: (today && today.interlude) || null,
    ambience: (today && today.ambience) || null
  };
}

function recomputeFlags(state, world) {
  const f = state.flags;
  f.fog_on = state.day >= 4 && !state.epilogueActive;
  f.ev_curve = Object.keys(state.measured).filter(k => /^p\d\d$/.test(k)).length >= 13;
  const bounces = world.mails.filter(m => m.kind === 'bounce');
  f.ev_bounce = bounces.filter(m => state.read[m.id]).length >= 3;
  f.met_b = !!state.seen['http://localhost:3170/'];
  f.note_kept = (state.notes || []).some(n => /她存在/.test(n));
  f.all_logs_unknown = (state.logs || []).length > 0 && state.logs.every(l => l.conf === 'unknown');
  if (state.ritual.hat) f.hat_in = true;
  state.evCount = ['ev_curve', 'ev_rec', 'ev_bounce', 'ev_page3170', 'ev_sketch'].filter(k => f[k]).length;
  return state;
}

function findSite(url, ownerId) {
  const pack = getContentPack(ownerId);
  return pack.sites.find(s => s.url === url) || null;
}

function loadDay(n, ownerId) {
  const pack = getContentPack(ownerId);
  return pack.days.find(m => m.day === n) || null;
}

function orderedMeasurements(state) {
  const out = [];
  for (let i = 1; i <= 13; i++) {
    const k = 'p' + String(i).padStart(2, '0');
    if (state.measured[k] != null) out.push(state.measured[k]);
  }
  return out;
}

module.exports = { buildWorld, recomputeFlags, findSite, loadDay, orderedMeasurements, DAYS };
