'use strict';
const { orderedMeasurements, loadDay } = require('../domain/worldBuilder');
const { runCmd } = require('../domain/shell');
const { decideEnding, renderEnding } = require('../domain/endings');
const { createState } = require('../infra/saveStore');

module.exports = {
  'log.add'(ctx) {
    const text = String(ctx.payload.text || '').slice(0, 2000).trim();
    if (!text) return { ok: false };
    ctx.state.logs.push({
      t: ctx.state.clock,
      text,
      conf: ctx.payload.conf === 'known' ? 'known' : 'unknown'
    });
    return {};
  },

  'log.del'(ctx) {
    ctx.state.logs.splice(ctx.payload.i, 1);
    return {};
  },

  'log.extrapolate'(ctx) {
    const count = Object.keys(ctx.state.measured).filter(k => /^p\d\d$/.test(k)).length;
    if (count < 13) {
      return { ok: false, msg: '数据不足。还差 ' + (13 - count) + ' 个间距值。' };
    }
    ctx.state.flags.extrapolated = true;
    return { result: { at: '2026/12/14 03:17', values: orderedMeasurements(ctx.state) } };
  },

  'note.add'(ctx) {
    const t = String(ctx.payload.text || '').slice(0, 60).trim();
    if (t) ctx.state.notes.push(t);
    return {};
  },

  'note.set'(ctx) {
    const i = Number(ctx.payload.i) || 0;
    if (ctx.state.notes[i] != null) ctx.state.notes[i] = String(ctx.payload.text || '').slice(0, 400);
    return {};
  },

  'note.del'(ctx) {
    ctx.state.notes.splice(ctx.payload.i, 1);
    return {};
  },

  flag(ctx) {
    const allow = ['ev_rec', 'ev_page3170', 'cert_title', 'cert_roster', 'ev_sketch', 'ping317', 'read_blank', 'chose_stay', 'reanchored'];
    if (allow.includes(ctx.payload.key)) ctx.state.flags[ctx.payload.key] = true;
    return {};
  },

  cmd(ctx) {
    const { output, effects } = runCmd(ctx.state, ctx.world, ctx.payload.line);
    if (effects.ping317) ctx.state.flags.ping317 = true;
    if (effects.readId) ctx.state.read[effects.readId] = true;
    return { result: { output } };
  },

  ping(ctx) {
    const { output, effects } = runCmd(ctx.state, ctx.world, 'ping ' + ctx.payload.host);
    if (effects.ping317) ctx.state.flags.ping317 = true;
    return { result: { output } };
  },

  visit(ctx) {
    const url = String(ctx.payload.url || '');
    const site = ctx.findSite(url);
    ctx.state.seen[url] = true;
    if (site && site.flag) ctx.state.flags[site.flag] = true;
    if (url.indexOf('localhost:3170') >= 0) ctx.state.flags.met_b = true;
    return { result: { found: !!site, site } };
  },

  'day.advance'(ctx) {
    if (ctx.state.day >= 13) return { ok: false, msg: '没有下一天了。' };
    const next = loadDay(ctx.state.day + 1, ctx.state.owner);
    ctx.state.day += 1;
    ctx.state.clock = (next ? next.date : '2026/12/14') + ' 08:10';
    return { result: { day: ctx.state.day } };
  },

  'ritual.hat'(ctx) {
    ctx.state.ritual.hat = true;
    return {};
  },

  'ritual.name'(ctx) {
    ctx.state.ritual.name = String(ctx.payload.name || '').slice(0, 40);
    return {};
  },

  'ritual.hold'(ctx) {
    ctx.state.ritual.holdMax = Math.max(ctx.state.ritual.holdMax, Number(ctx.payload.ms) || 0);
    return {};
  },

  'ritual.choice'(ctx) {
    const c = ctx.payload.choice;
    ctx.state.ritual.choice = ['stay', 'leave', 'return'].includes(c) ? c : 'return';
    if (ctx.state.ritual.choice === 'stay') ctx.state.flags.chose_stay = true;
    return {};
  },

  'ritual.finish'(ctx) {
    const id = decideEnding(ctx.state);
    ctx.state.ritual.done = true;
    ctx.state.ending = id;
    ctx.state.epilogueActive = true;
    if (!ctx.state.endings.includes(id)) ctx.state.endings.push(id);
    if (id === 'E-BAD' && ctx.state.ritual.choice === 'stay') {
      ctx.state.clock = '2026/12/14 03:17';
    } else {
      ctx.state.clock = '2026/12/14 06:40';
    }
    return { result: { ending: renderEnding(id, ctx.state) } };
  },

  reset(ctx) {
    const history = Array.isArray(ctx.state.endings) ? ctx.state.endings.slice() : [];
    const fresh = createState(ctx.state.sid);
    fresh.endings = history;
    Object.assign(ctx.state, fresh);
    return {};
  }
};
