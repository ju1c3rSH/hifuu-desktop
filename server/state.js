'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { buildWorld, findSite, loadDay } = require('./content');
const ENDINGS = require('./endings');

const DATA = path.join(__dirname, '..', 'data', 'saves');
fs.mkdirSync(DATA, { recursive: true });

const SID_RE = /^[a-f0-9-]{36}$/;

function newState(sid) {
  return {
    sid,
    slot: 1,
    day: 0,
    clock: '2026/11/30 23:47',
    read: {},
    measured: {},
    edits: {},
    logs: [],
    notes: ['她存在。'],
    trash: [],
    shots: [],
    sentMails: [],
    seen: {},
    flags: {},
    ritual: { hat: false, name: '', holdMax: 0, done: false, choice: null },
    ending: null,
    endings: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function file(sid) { return path.join(DATA, sid + '.json'); }

function load(sid) {
  if (!SID_RE.test(sid)) return null;
  const p = file(sid);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; }
}

function save(state) {
  state.updatedAt = Date.now();
  fs.writeFileSync(file(state.sid), JSON.stringify(state));
}

function recompute(state) {
  const f = state.flags;
  f.fog_on = state.day >= 4;
  f.ev_curve = Object.keys(state.measured).filter(k => /^p\d\d$/.test(k)).length >= 13;
  const bounces = buildWorld(state).mails.filter(m => m.kind === 'bounce');
  f.ev_bounce = bounces.filter(m => state.read[m.id]).length >= 3;
  f.met_b = !!state.seen['http://localhost:3170/'];
  if (state.ritual.hat) f.hat_in = true;
  state.evCount = ['ev_curve', 'ev_rec', 'ev_bounce', 'ev_page3170', 'ev_sketch'].filter(k => f[k]).length;
  return state;
}

function clockOf(state) {
  return state.clock;
}

/* ---------------- 命令行 ---------------- */


function runCmd(state, line) {
  const t = String(line || '').trim();
  const w = buildWorld(state);
  const [cmd, ...rest] = t.split(/\s+/);
  const arg = rest.join(' ');
  const lower = (cmd || '').toLowerCase();

  if (!t) return '';
  if (lower === 'help' || lower === '?')
    return [
      '可用命令：',
      '  dir [路径]        列出目录',
      '  type <文件>       显示文件内容',
      '  ping <主机>       测试连通性',
      '  ipconfig          显示本机网络配置',
      '  date / time       显示日期与时间',
      '  tree              目录树',
      '  cls               清屏',
      '  ver               版本'
    ].join('\n');
  if (lower === 'cls') return '\f';
  if (lower === 'ver') return 'Microsoft Windows XP [版本 5.1.2600]';
  if (lower === 'date') return '当前日期: ' + state.clock.slice(0, 10).replace(/\//g, '-');
  if (lower === 'time') return '当前时间: ' + state.clock.slice(11);
  if (lower === 'ipconfig')
    return [
      'Windows IP Configuration',
      '',
      'Ethernet adapter 本地连接:',
      '',
      '        Connection-specific DNS Suffix  . : kyoto-u.example',
      '        IP Address. . . . . . . . . . . . : 10.0.3.17',
      '        Subnet Mask . . . . . . . . . . . : 255.255.255.0',
      '        Default Gateway . . . . . . . . . : 10.0.3.1'
    ].join('\n');
  if (lower === 'tree') {
    const dirs = new Set();
    w.files.forEach(f => {
      const parts = f.path.split('/');
      for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('\\'));
    });
    return Array.from(dirs).sort().map(d => d).join('\n');
  }
  if (lower === 'ping') {
    if (!arg) return '用法: ping <主机>';
    const host = arg.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const lines = ['Pinging ' + host + ' with 32 bytes of data:', ''];
    if (/^(127\.0\.0\.1|localhost)$/.test(host)) {
      if (state.day >= 7) {
        for (let i = 0; i < 4; i++) lines.push('Reply from 127.0.0.1: bytes=32 time=3.17ms TTL=128');
        lines.push('', 'Ping statistics for 127.0.0.1:', '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),',
          'Approximate round trip times in milli-seconds:', '    Minimum = 3.17ms, Maximum = 3.17ms, Average = 3.17ms');
        state.flags.ping317 = true;
      } else {
        for (let i = 0; i < 4; i++) lines.push('Reply from 127.0.0.1: bytes=32 time<1ms TTL=128');
        lines.push('', 'Ping statistics for 127.0.0.1:  Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)');
      }
      return lines.join('\n');
    }
    lines.push('Request timed out.', 'Request timed out.', 'Request timed out.', 'Request timed out.');
    lines.push('', 'Ping statistics for ' + host + ':', '    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),');
    return lines.join('\n');
  }
  if (lower === 'dir') {
    const base = (arg || 'C:/我的文档').replace(/\\/g, '/').replace(/\/$/, '');
    const kids = w.files.filter(f => {
      const p = f.path;
      if (!p.startsWith(base + '/')) return false;
      return p.slice(base.length + 1).indexOf('/') === -1;
    });
    if (!kids.length) return '驱动器 ' + base + ' 中的卷没有标签。\n\n文件不存在。';
    const out = [' 驱动器 ' + base + ' 中的卷没有标签。', ' 卷的序列号是 3C17-0317', '', ' ' + base + ' 的目录', ''];
    kids.forEach(k => out.push(k.mtime.padEnd(20) + String(k.size || 0).padStart(12) + '  ' + k.name));
    out.push('', '               ' + kids.length + ' 个文件');
    return out.join('\n');
  }
  if (lower === 'type' || lower === 'cat') {
    if (!arg) return '文件名错误。';
    const key = arg.replace(/\\/g, '/');
    const hit = w.files.concat(w.trash).find(f => f.path === key || f.name === arg || f.path.endsWith('/' + arg));
    if (!hit) return '系统找不到指定的文件。';
    if (hit.kind === 'text') return (hit.content && hit.content.text) || '';
    if (hit.kind === 'unknown') {
      const hex = (hit.content && hit.content.hex) || '';
      const bytes = hex.replace(/\s+/g, ' ').trim().split(' ')
        .map(h => parseInt(h, 16)).filter(n => !Number.isNaN(n));
      const ascii = bytes.map(b => (b >= 32 && b < 127) ? String.fromCharCode(b) : '\n')
        .join('').split('\n').filter(s => s.trim().length >= 4);
      return 'C:\\WINDOWS\\Temp\\' + hit.name + '\n\n' + hex + '\n\n（可读片段）\n' + ascii.join('\n');
    }
    return '（无法以文本方式显示该文件。）';
  }
  return "'" + cmd + "' 不是内部或外部命令，也不是可运行的程序\n或批处理文件。";
}

/* ---------------- 动作 ---------------- */

function act(state, type, payload) {
  payload = payload || {};
  const w = buildWorld(state);
  let result = null;

  const markRead = id => { state.read[id] = true; };

  switch (type) {
    case 'read': {
      const f = w.files.concat(w.trash).find(x => x.id === payload.id);
      if (!f) return { ok: false };
      markRead(f.id);
      break;
    }
    case 'mail.read':
      markRead(payload.id);
      break;

    case 'measure': {
      const f = w.files.find(x => x.id === payload.id);
      if (!f || !f.content || f.content.kind !== 'notch') return { ok: false, msg: '无法测量。' };
      const target = f.content.notchB - f.content.notchA;
      const d = Math.abs(Number(payload.d));
      if (Math.abs(d - target) > 0.025) {
        return { ok: false, msg: '两条辅助线没有对准刻痕。', hint: true };
      }
      state.measured[f.id] = f.content.answer;
      result = { value: f.content.answer, count: Object.keys(state.measured).length };
      break;
    }

    case 'log.add': {
      const text = String(payload.text || '').slice(0, 2000).trim();
      if (!text) return { ok: false };
      state.logs.push({ t: state.clock, text, conf: payload.conf === 'known' ? 'known' : 'unknown' });
      break;
    }
    case 'log.del':
      state.logs.splice(payload.i, 1);
      break;

    case 'log.extrapolate': {
      if (!state.flags.ev_curve) return { ok: false, msg: '数据不足。还差 ' + (13 - Object.keys(state.measured).length) + ' 个间距值。' };
      state.flags.extrapolated = true;
      result = { at: '2026/12/14 03:17', values: orderedValues(state) };
      break;
    }

    case 'edit': {
      state.edits[payload.id] = String(payload.text || '').slice(0, 20000);
      break;
    }

    case 'note.add': {
      const t = String(payload.text || '').slice(0, 60).trim();
      if (t) state.notes.push(t);
      break;
    }
    case 'note.set': {
      const i = Number(payload.i) || 0;
      if (state.notes[i] != null) state.notes[i] = String(payload.text || '').slice(0, 400);
      break;
    }
    case 'flag': {
      const allow = ['ev_rec', 'ev_page3170', 'cert_title', 'cert_roster', 'ev_sketch', 'ping317'];
      if (allow.includes(payload.key)) state.flags[payload.key] = true;
      break;
    }
    case 'note.del':
      state.notes.splice(payload.i, 1);
      break;

    case 'trash': {
      const f = w.files.find(x => x.id === payload.id);
      if (!f) return { ok: false };
      state.trash.push({ id: f.id, name: f.name, path: f.path, kind: f.kind, icon: f.icon, size: f.size, mtime: state.clock, trashFrom: f.path.split('/').slice(0, -1).join('/') });
      break;
    }
    case 'restore': {
      const i = state.trash.findIndex(x => x.id === payload.id);
      if (i < 0) return { ok: false };
      state.trash.splice(i, 1);
      state.flags.restored = true;
      break;
    }

    case 'visit': {
      const url = String(payload.url || '');
      const site = findSite(url, state);
      state.seen[url] = true;
      if (site && site.flag) state.flags[site.flag] = true;
      if (url.indexOf('localhost:3170') >= 0) state.flags.met_b = true;
      result = { found: !!site };
      break;
    }

    case 'shot': {
      state.flags.ev_sketch = true;
      if (!state.shots.length) {
        state.shots.push({ id: '01', day: state.day, mtime: state.clock });
        result = { saved: true };
      } else result = { saved: false };
      break;
    }

    case 'cmd': {
      const out = runCmd(state, payload.line);
      result = { output: out };
      break;
    }

    case 'ping': {
      result = { output: runCmd(state, 'ping ' + payload.host) };
      break;
    }

    case 'mail.send': {
      const n = state.sentMails.length + 1;
      const reasons = [
        '550 5.1.1 <merry@hifuu.example>: Recipient address rejected: User unknown',
        '550 5.1.1 <merry@hifuu.example>: Recipient address rejected: unknown user',
        '550 5.1.1 <merry@hifuu.example>: DNS Error: 8 DNS type \'mx\' lookup of hifuu.example responded with code NXDOMAIN'
      ];
      state.sentMails.unshift({
        id: 'sent' + n,
        day: state.day,
        kind: 'bounce',
        from: 'Mail Delivery Subsystem <MAILER-DAEMON@hifuu.example>',
        to: 'usami@kyoto-u.example',
        subject: '未送达: ' + (payload.subject || '(无主题)'),
        date: state.clock,
        body: 'This is the mail system at host hifuu.example.\n\n' +
          'I\'m sorry to have to inform you that your message could not\nbe delivered to one or more recipients.\n\n' +
          '<merry@hifuu.example>: host mx.hifuu.example said:\n    ' +
          reasons[Math.min(n - 1, 2)] + '\n\n--- Below this line is a copy of the message.\n\n' +
          'From: usami@kyoto-u.example\nTo: merry@hifuu.example\nSubject: ' + (payload.subject || '') +
          '\nDate: ' + state.clock + '\n\n' + String(payload.body || '').slice(0, 4000)
      });
      result = { bounced: true };
      break;
    }

    case 'day.advance': {
      if (state.day >= 13) return { ok: false, msg: '没有下一天了。' };
      const next = loadDay(state.day + 1);
      state.day += 1;
      state.clock = (next ? next.date : '2026/12/14') + ' 08:10';
      recompute(state);
      result = { day: state.day };
      break;
    }

    case 'ritual.hat':
      state.ritual.hat = true;
      break;
    case 'ritual.name':
      state.ritual.name = String(payload.name || '').slice(0, 40);
      break;
    case 'ritual.hold':
      state.ritual.holdMax = Math.max(state.ritual.holdMax, Number(payload.ms) || 0);
      break;
    case 'ritual.choice':
      state.ritual.choice = payload.choice === 'stay' ? 'stay' : 'return';
      break;

    case 'ritual.finish': {
      const e = decideEnding(state);
      state.ritual.done = true;
      state.ending = e;
      if (!state.endings.includes(e)) state.endings.push(e);
      result = { ending: { id: e, title: ENDINGS[e].title, text: ENDINGS[e].text(state), epilogue: ENDINGS[e].epilogue } };
      break;
    }

    case 'reset': {
      const fresh = newState(state.sid);
      Object.assign(state, fresh);
      break;
    }

    default:
      return { ok: false, msg: '未知操作: ' + type };
  }

  recompute(state);
  save(state);
  return { ok: true, state, world: buildWorld(state), result };
}

function orderedValues(state) {
  const out = [];
  for (let i = 1; i <= 13; i++) {
    const k = 'p' + String(i).padStart(2, '0');
    if (state.measured[k] != null) out.push(state.measured[k]);
  }
  return out;
}

function decideEnding(state) {
  const r = state.ritual;
  if (r.choice === 'stay') return 'E-D';
  const ok = r.hat && r.name.trim().length > 0 && r.holdMax >= 3170;
  if (!ok) return 'E-C';
  const f = state.flags;
  const full = /玛艾露贝莉[·・.]?赫恩/.test(r.name) && r.name.replace(/\s/g, '').length >= 5;
  if (state.evCount >= 5 && f.cert_roster && f.cert_title && full) return 'E-B';
  return 'E-A';
}

module.exports = { newState, load, save, act, buildWorld, recompute, decideEnding };
