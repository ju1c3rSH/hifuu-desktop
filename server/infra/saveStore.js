'use strict';
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', '..', 'data', 'saves');
fs.mkdirSync(DATA_DIR, { recursive: true });

const SID_RE = /^[a-f0-9-]{36}$/;

function createState(sid) {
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
    restored: [],
    shots: [],
    sentMails: [],
    imSent: [],
    imAlias: null,
    seen: {},
    flags: {},
    ritual: { hat: false, name: '', holdMax: 0, done: false, choice: null },
    ending: null,
    epilogueActive: false,
    endings: [],
    vn: null,
    vnSlots: {},
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function hydrateState(raw, sid) {
  const base = createState(sid);
  const st = Object.assign(base, raw || {});
  st.read = st.read || {};
  st.measured = st.measured || {};
  st.edits = st.edits || {};
  st.logs = Array.isArray(st.logs) ? st.logs : [];
  st.notes = Array.isArray(st.notes) ? st.notes : ['她存在。'];
  st.trash = Array.isArray(st.trash) ? st.trash : [];
  st.restored = Array.isArray(st.restored) ? st.restored : [];
  st.shots = Array.isArray(st.shots) ? st.shots : [];
  st.sentMails = Array.isArray(st.sentMails) ? st.sentMails : [];
  st.imSent = Array.isArray(st.imSent) ? st.imSent : [];
  st.imAlias = (st.imAlias && typeof st.imAlias === 'object') ? st.imAlias : null;
  st.seen = st.seen || {};
  st.flags = st.flags || {};
  st.ritual = Object.assign({ hat: false, name: '', holdMax: 0, done: false, choice: null }, st.ritual || {});
  st.endings = Array.isArray(st.endings) ? st.endings : [];
  st.vn = (raw && raw.vn && typeof raw.vn === 'object') ? raw.vn : null;
  st.vnSlots = (raw && raw.vnSlots && typeof raw.vnSlots === 'object') ? raw.vnSlots : {};
  return st;
}

function savePath(sid) {
  return path.join(DATA_DIR, sid + '.json');
}

function load(sid) {
  if (!SID_RE.test(sid)) return null;
  const p = savePath(sid);
  if (!fs.existsSync(p)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    return hydrateState(parsed, sid);
  } catch (e) {
    return null;
  }
}

function save(state) {
  state.updatedAt = Date.now();
  const target = savePath(state.sid);
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state));
  fs.renameSync(tmp, target);
}

module.exports = { SID_RE, createState, load, save };
