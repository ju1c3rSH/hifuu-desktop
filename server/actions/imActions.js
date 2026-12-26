'use strict';

module.exports = {
  'im.send'(ctx) {
    const text = String(ctx.payload.text || '').trim().slice(0, 200);
    if (!text) return { ok: false, msg: '消息不能为空。' };
    const rawT = String(ctx.payload.t || '');
    const t = /^\d\d:\d\d$/.test(rawT) ? rawT : ctx.state.clock.slice(11, 16);
    const date = ctx.state.clock.slice(0, 10);
    if (!Array.isArray(ctx.state.imSent)) ctx.state.imSent = [];
    ctx.state.imSent.push({
      date,
      t,
      day: ctx.state.day,
      text
    });
    const status = ctx.state.day >= 9 ? 'rejected' : 'pending';
    return { result: { status } };
  },

  'im.seen'(ctx) {
    const day = Number(ctx.payload.day);
    if (!Number.isNaN(day) && day >= 1 && day <= 13) {
      ctx.state.read['im_seg_' + day] = true;
    }
    return {};
  },

  'im.rename'(ctx) {
    const alias = String(ctx.payload.alias || '').trim().slice(0, 20);
    ctx.state.imAlias = alias ? { day: ctx.state.day, text: alias } : null;
    return {};
  }
};
