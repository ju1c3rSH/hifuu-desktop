'use strict';
const fs = require('fs');
const path = require('path');

const DAY_DIR = path.join(__dirname, 'content', 'days');

/* 启动时一次载入：内容有错立刻炸，不留到运行时 */
const DAYS = [];
for (let d = 0; d <= 13; d++) {
  const p = path.join(DAY_DIR, `day${String(d).padStart(2, '0')}.js`);
  if (!fs.existsSync(p)) continue;
  const mod = require(p);
  if (mod.day !== d) throw new Error(`day${d} 的 day 字段写成 ${mod.day}`);
  DAYS.push(mod);
}

const SITES = require('./content/sites.js').sites;

function decor(f, state) {
  const out = Object.assign({}, f);
  out.read = !!state.read[f.id];
  if (f.kind === 'text' && state.edits[f.id] != null) out.content = { text: state.edits[f.id], edited: true };
  if (f.kind === 'image' && state.measured[f.id] != null) out.measured = state.measured[f.id];
  return out;
}

function buildWorld(state) {
  const mods = DAYS.filter(m => m.day <= state.day);
  const files = [];
  const staticTrash = [];
  const mails = [];

  for (const m of mods) {
    for (const f of m.files || []) {
      if (f.goneDay != null && state.day > f.goneDay) continue;
      if (f.inTrash) { staticTrash.push(decor(f, state)); continue; }
      files.push(decor(f, state));
    }
    for (const mail of m.mails || []) mails.push(Object.assign({}, mail, { read: !!state.read[mail.id] }));
  }

  // 玩家自己发出的信：全部退回
  for (const s of state.sentMails) mails.push(Object.assign({}, s, { read: !!state.read[s.id] }));

  // 截图：玩家保存下来的证据
  for (const s of state.shots) {
    files.push(decor({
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

  const trash = staticTrash.concat(state.trash.map(t => Object.assign({}, t, { inTrash: true })));

  mails.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const sites = SITES.filter(s => s.day <= state.day)
    .map(s => ({ url: s.url, title: s.title, day: s.day }));

  const cur = mods[mods.length - 1];
  const today = mods.find(m => m.day === state.day);

  return {
    day: state.day,
    date: cur.date,
    weekday: cur.weekday,
    files,
    mails,
    sites,
    trash,
    notices: today && today.onEnter ? [today.onEnter] : [],
    unread: mails.filter(x => !x.read).length,
    fog: !!state.flags.fog_on
  };
}

function findSite(url) {
  return SITES.find(s => s.url === url) || null;
}

function loadDay(n) {
  return DAYS.find(m => m.day === n) || null;
}

module.exports = { buildWorld, findSite, loadDay, DAYS };
