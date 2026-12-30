'use strict';
const { buildWorld, recomputeFlags, findSite } = require('../domain/worldBuilder');
const { save } = require('../infra/saveStore');
const fileActions = require('./fileActions');
const mailActions = require('./mailActions');
const imActions = require('./imActions');
const ritualAndWorldActions = require('./ritualAndWorldActions');
const vnActions = require('./vnActions');

const HANDLERS = Object.assign({}, fileActions, mailActions, imActions, ritualAndWorldActions, vnActions);

function dispatch(state, type, payload) {
  const handler = HANDLERS[type];
  if (!handler) return { ok: false, msg: '未知操作: ' + type };

  const worldBefore = buildWorld(state);
  const out = handler({
    state,
    world: worldBefore,
    payload: payload || {},
    findSite: url => findSite(url, state.owner)
  }) || {};
  if (out.ok === false) return out;

  const worldAfter = buildWorld(state);
  recomputeFlags(state, worldAfter);
  save(state);
  return { ok: true, state, world: worldAfter, result: out.result || null };
}

module.exports = { dispatch };
