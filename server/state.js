'use strict';
const { createState, load, save } = require('./infra/saveStore');
const { buildWorld, recomputeFlags } = require('./domain/worldBuilder');
const { decideEnding } = require('./domain/endings');
const { dispatch } = require('./actions');

module.exports = {
  newState: createState,
  load,
  save,
  act: dispatch,
  buildWorld,
  recompute: (state) => recomputeFlags(state, buildWorld(state)),
  decideEnding
};
