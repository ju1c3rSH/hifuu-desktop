'use strict';
const fs = require('fs');
const path = require('path');
const {
  VALID_OWNERS,
  DEFAULT_OWNER,
  normalizeOwner,
  createOwnerDesktopState
} = require('../domain/owners');

const DATA_DIR = path.join(__dirname, '..', '..', 'data', 'saves');
fs.mkdirSync(DATA_DIR, { recursive: true });

const SID_RE = /^[a-f0-9-]{36}$/;

const DESKTOP_KEYS = [
  'day', 'clock', 'read', 'measured', 'edits', 'logs', 'notes',
  'trash', 'restored', 'shots', 'sentMails', 'imSent', 'imAlias',
  'seen', 'flags', 'ritual', 'ending', 'epilogueActive', 'evCount'
];

function snapshotDesktop(state) {
  const out = {};
  for (const k of DESKTOP_KEYS) {
    const v = state[k];
    if (v === undefined) continue;
    out[k] = (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
  }
  return out;
}

function hydrateDesktop(raw, ownerId) {
  const base = createOwnerDesktopState(ownerId);
  const d = Object.assign(base, raw || {});
  d.read = d.read || {};
  d.measured = d.measured || {};
  d.edits = d.edits || {};
  d.logs = Array.isArray(d.logs) ? d.logs : [];
  d.notes = Array.isArray(d.notes) ? d.notes : base.notes.slice();
  d.trash = Array.isArray(d.trash) ? d.trash : [];
  d.restored = Array.isArray(d.restored) ? d.restored : [];
  d.shots = Array.isArray(d.shots) ? d.shots : [];
  d.sentMails = Array.isArray(d.sentMails) ? d.sentMails : [];
  d.imSent = Array.isArray(d.imSent) ? d.imSent : [];
  d.imAlias = (d.imAlias && typeof d.imAlias === 'object') ? d.imAlias : null;
  d.seen = d.seen || {};
  d.flags = d.flags || {};
  d.ritual = Object.assign({ hat: false, name: '', holdMax: 0, done: false, choice: null }, d.ritual || {});
  return d;
}

function applyDesktopToState(state, desktopObj) {
  for (const k of DESKTOP_KEYS) {
    const v = desktopObj[k];
    state[k] = (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
  }
}

function createState(sid) {
  const owner = DEFAULT_OWNER;
  const desktops = {};
  for (const id of VALID_OWNERS) {
    desktops[id] = createOwnerDesktopState(id);
  }
  const st = {
    sid,
    slot: 1,
    owner,
    desktops,
    endings: [],
    vn: null,
    vnSlots: {},
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  applyDesktopToState(st, desktops[owner]);
  return st;
}

function hydrateState(raw, sid) {
  const base = createState(sid);
  const src = raw || {};
  const owner = normalizeOwner(src.owner);
  const desktops = {};

  for (const id of VALID_OWNERS) {
    const rawDesk = src.desktops && typeof src.desktops === 'object' ? src.desktops[id] : null;
    desktops[id] = hydrateDesktop(rawDesk, id);
  }

  // 兼容旧存档：若无 desktops 分区，则把顶层桌面字段归入当前 owner
  if (!src.desktops || typeof src.desktops !== 'object' || !src.desktops[owner]) {
    const legacy = {};
    for (const k of DESKTOP_KEYS) {
      if (src[k] !== undefined) legacy[k] = src[k];
    }
    desktops[owner] = hydrateDesktop(legacy, owner);
  }

  const st = Object.assign(base, {
    sid,
    slot: src.slot || 1,
    owner,
    desktops,
    endings: Array.isArray(src.endings) ? src.endings : [],
    vn: (src.vn && typeof src.vn === 'object') ? src.vn : null,
    vnSlots: (src.vnSlots && typeof src.vnSlots === 'object') ? src.vnSlots : {},
    createdAt: src.createdAt || base.createdAt,
    updatedAt: src.updatedAt || base.updatedAt
  });
  applyDesktopToState(st, desktops[owner]);
  return st;
}

function switchOwnerState(state, nextOwnerRaw) {
  const curOwner = normalizeOwner(state.owner);
  const nextOwner = normalizeOwner(nextOwnerRaw);
  if (!state.desktops || typeof state.desktops !== 'object') {
    state.desktops = {};
  }
  // 先将当前激活 owner 的顶层桌面状态写回 desktops[curOwner]
  state.desktops[curOwner] = hydrateDesktop(snapshotDesktop(state), curOwner);
  // 若未初始化目标 owner 的桌面状态，按默认模板创建
  if (!state.desktops[nextOwner]) {
    state.desktops[nextOwner] = createOwnerDesktopState(nextOwner);
  } else {
    state.desktops[nextOwner] = hydrateDesktop(state.desktops[nextOwner], nextOwner);
  }
  state.owner = nextOwner;
  applyDesktopToState(state, state.desktops[nextOwner]);
  return nextOwner;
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
  const curOwner = normalizeOwner(state.owner);
  if (!state.desktops || typeof state.desktops !== 'object') {
    state.desktops = {};
  }
  state.desktops[curOwner] = snapshotDesktop(state);
  state.updatedAt = Date.now();
  const target = savePath(state.sid);
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state));
  fs.renameSync(tmp, target);
}

module.exports = {
  SID_RE,
  DESKTOP_KEYS,
  createState,
  hydrateState,
  switchOwnerState,
  load,
  save
};
