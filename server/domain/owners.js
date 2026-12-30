'use strict';

const VALID_OWNERS = ['renko', 'usami'];
const DEFAULT_OWNER = 'renko';

const OWNERS = {
  renko: {
    id: 'renko',
    name: '莲子',
    fullName: '宇佐见莲子',
    loginName: '宇佐见',
    avatarChar: '宇',
    account: 'usami',
    email: 'usami@kyoto-u.example',
    computerName: 'USAMI-PC',
    workgroup: 'KYOTO-U',
    homePath: 'C:\\Documents and Settings\\usami',
    imSelfName: '莲子',
    logTitle: '观测日志',
    logAuthor: '宇佐见莲子　2026.11.30—',
    startClock: '2026/11/30 23:47',
    defaultNotes: ['她存在。']
  },
  usami: {
    id: 'usami',
    name: '宇佐见',
    fullName: '宇佐见莲子',
    loginName: '宇佐见',
    avatarChar: '宇',
    account: 'usami_b',
    email: 'usami.lab@kyoto-u.example',
    computerName: 'KYODAI-PHYS-04',
    workgroup: 'KYOTO-U-PHYS',
    homePath: 'C:\\Documents and Settings\\usami_b',
    imSelfName: '宇佐见',
    logTitle: '实验记录',
    logAuthor: '宇佐见　2026.11.30—',
    startClock: '2026/11/30 09:12',
    defaultNotes: ['12/02：样本间隔复核。']
  }
};

function normalizeOwner(id) {
  const key = String(id || '').trim().toLowerCase();
  return VALID_OWNERS.includes(key) ? key : DEFAULT_OWNER;
}

function getOwnerProfile(id) {
  const key = normalizeOwner(id);
  return Object.assign({}, OWNERS[key], { availableOwners: VALID_OWNERS.slice() });
}

function createOwnerDesktopState(ownerId) {
  const profile = OWNERS[normalizeOwner(ownerId)];
  return {
    day: 0,
    clock: profile.startClock,
    read: {},
    measured: {},
    edits: {},
    logs: [],
    notes: profile.defaultNotes.slice(),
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
    evCount: 0
  };
}

module.exports = {
  VALID_OWNERS,
  DEFAULT_OWNER,
  OWNERS,
  normalizeOwner,
  getOwnerProfile,
  createOwnerDesktopState
};
