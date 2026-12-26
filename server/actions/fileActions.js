'use strict';

module.exports = {
  read(ctx) {
    const f = ctx.world.files.concat(ctx.world.trash).find(x => x.id === ctx.payload.id);
    if (!f) return { ok: false };
    ctx.state.read[f.id] = true;
    return {};
  },

  edit(ctx) {
    ctx.state.edits[ctx.payload.id] = String(ctx.payload.text || '').slice(0, 20000);
    return {};
  },

  trash(ctx) {
    const f = ctx.world.files.find(x => x.id === ctx.payload.id);
    if (!f) return { ok: false };
    if (ctx.state.trash.some(t => t.id === f.id)) return {};
    ctx.state.trash.push({
      id: f.id,
      name: f.name,
      path: f.path,
      kind: f.kind,
      icon: f.icon,
      size: f.size,
      mtime: ctx.state.clock,
      trashFrom: f.path.split('/').slice(0, -1).join('/')
    });
    return {};
  },

  restore(ctx) {
    if (!ctx.world.trash.some(x => x.id === ctx.payload.id)) return { ok: false };
    const i = ctx.state.trash.findIndex(x => x.id === ctx.payload.id);
    if (i >= 0) ctx.state.trash.splice(i, 1);
    else {
      if (!Array.isArray(ctx.state.restored)) ctx.state.restored = [];
      if (!ctx.state.restored.includes(ctx.payload.id)) ctx.state.restored.push(ctx.payload.id);
    }
    ctx.state.flags.restored = true;
    return {};
  },

  measure(ctx) {
    const f = ctx.world.files.find(x => x.id === ctx.payload.id);
    if (!f || !f.content || f.content.kind !== 'notch') return { ok: false, msg: '无法测量。' };
    const target = f.content.notchB - f.content.notchA;
    const d = Math.abs(Number(ctx.payload.d));
    if (Math.abs(d - target) > 0.025) {
      return { ok: false, msg: '两条辅助线没有对准刻痕。', hint: true };
    }
    ctx.state.measured[f.id] = f.content.answer;
    return { result: { value: f.content.answer, count: Object.keys(ctx.state.measured).length } };
  },

  shot(ctx) {
    ctx.state.flags.ev_sketch = true;
    if (!ctx.state.shots.length) {
      ctx.state.shots.push({ id: '01', day: ctx.state.day, mtime: ctx.state.clock });
      return { result: { saved: true } };
    }
    return { result: { saved: false } };
  }
};
