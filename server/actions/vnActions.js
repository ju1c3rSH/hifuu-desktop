'use strict';
const { loadDay } = require('../domain/worldBuilder');
const { createState, switchOwnerState } = require('../infra/saveStore');
const { getOwnerProfile } = require('../domain/owners');

const VALID_SLOTS = new Set(['1', '2', '3', '4', '5', '6']);

function sanitizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const serialized = JSON.stringify(raw);
  if (serialized.length > 500_000) return null;
  return JSON.parse(serialized);
}

module.exports = {
  'vn.save'(ctx) {
    const slot = ctx.payload.slot == null ? 'auto' : String(ctx.payload.slot);
    const snapshot = sanitizeSnapshot(ctx.payload.snapshot);
    if (!snapshot) return { ok: false, msg: '无效的剧情存档数据。' };
    snapshot.savedAt = Date.now();
    if (slot === 'auto') {
      ctx.state.vn = snapshot;
    } else if (VALID_SLOTS.has(slot)) {
      if (!ctx.state.vnSlots || typeof ctx.state.vnSlots !== 'object') {
        ctx.state.vnSlots = {};
      }
      ctx.state.vnSlots[slot] = snapshot;
    } else {
      return { ok: false, msg: '无效的存档槽位。' };
    }
    return { result: { slot, savedAt: snapshot.savedAt } };
  },

  'vn.load'(ctx) {
    const slot = ctx.payload.slot == null ? 'auto' : String(ctx.payload.slot);
    if (slot === 'auto') {
      return { result: { slot, snapshot: ctx.state.vn || null } };
    }
    if (VALID_SLOTS.has(slot)) {
      const slots = ctx.state.vnSlots || {};
      return { result: { slot, snapshot: slots[slot] || null } };
    }
    return { ok: false, msg: '无效的存档槽位。' };
  },

  'desktop.setOwner'(ctx) {
    const nextOwner = switchOwnerState(ctx.state, ctx.payload.owner);
    return { result: { owner: getOwnerProfile(nextOwner) } };
  },

  'vn.syncDesktop'(ctx) {
    if (ctx.payload.owner) {
      switchOwnerState(ctx.state, ctx.payload.owner);
    }
    const reqDay = Math.max(0, Math.min(13, Number(ctx.payload.day) || 0));
    if (reqDay > ctx.state.day) {
      ctx.state.day = reqDay;
      const mod = loadDay(ctx.state.day, ctx.state.owner);
      ctx.state.clock = (mod ? mod.date : '2026/12/13') + (ctx.state.day === 0 ? ' 23:47' : ' 08:10');
    }
    return { result: { owner: ctx.state.owner, day: ctx.state.day, clock: ctx.state.clock } };
  },

  'vn.reset'(ctx) {
    const preservedEndings = Array.isArray(ctx.state.endings) ? ctx.state.endings.slice() : [];
    const preservedSlots = (ctx.state.vnSlots && typeof ctx.state.vnSlots === 'object')
      ? Object.assign({}, ctx.state.vnSlots)
      : {};
    if (ctx.payload.resetDesktop) {
      const fresh = createState(ctx.state.sid);
      fresh.endings = preservedEndings;
      fresh.vnSlots = preservedSlots;
      fresh.vn = null;
      Object.assign(ctx.state, fresh);
    } else {
      ctx.state.vn = null;
    }
    return { result: { reset: true } };
  }
};
