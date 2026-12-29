'use strict';
/* char_facing.js - 全量 55 张角色立绘原生朝向真值表（观众视角）
 *
 * 字段说明：
 *   facing: 有效视觉朝向 ('left' | 'right' | 'front')，头部与躯干不一致时以目光/头部朝向为准
 *   body:   躯干朝向
 *   gaze:   目光/眼神朝向
 *   note:   简短视觉依据
 *
 * 来源：4 组并行多模态子 Agent 逐张目检 public/img/vn/chars/ + 关键姿势人工复核。
 */

const SPRITE_FACING = Object.freeze({
  // ── maribel_a (19) — 原生全部面向左侧（适配 slot=right） ──
  'maribel_a/hold_cry':        { facing: 'left', body: 'left', gaze: 'left',  note: 'hatless, clutching hat; head, torso, tearful gaze 3/4 left' },
  'maribel_a/hold_sad':        { facing: 'left', body: 'left', gaze: 'left',  note: 'hatless, clutching hat; head, torso, downcast gaze 3/4 left' },
  'maribel_a/idle_flustered':  { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped; head, torso, flustered gaze 3/4 left' },
  'maribel_a/idle_hollow':     { facing: 'left', body: 'left', gaze: 'left',  note: 'arms at sides, hollow eyes; head, torso, gaze 3/4 left' },
  'maribel_a/idle_neutral':    { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped; head, torso, gaze 3/4 left' },
  'maribel_a/idle_sad':        { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped low; head, torso, downcast gaze 3/4 left' },
  'maribel_a/idle_serious':    { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped; head, torso, serious gaze 3/4 left' },
  'maribel_a/idle_smile':      { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped; head, torso, smiling gaze 3/4 left' },
  'maribel_a/idle_soft':       { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped low; head, torso, soft gaze 3/4 left' },
  'maribel_a/idle_surprised':  { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped; head, torso, wide-eyed gaze 3/4 left' },
  'maribel_a/idle_think':      { facing: 'left', body: 'left', gaze: 'right', note: 'hand near chin; head/torso 3/4 left, eyes glance upward-right' },
  'maribel_a/idle_worry':      { facing: 'left', body: 'left', gaze: 'left',  note: 'hands clasped; head, torso, worried gaze 3/4 left' },
  'maribel_a/nohat_soft':      { facing: 'left', body: 'left', gaze: 'left',  note: 'hatless, hands clasped; head, torso, gaze 3/4 left' },
  'maribel_a/reach_flustered': { facing: 'left', body: 'left', gaze: 'left',  note: 'leaning and reaching both hands left; head/gaze left (calibration)' },
  'maribel_a/reach_surprised': { facing: 'left', body: 'left', gaze: 'left',  note: 'reaching one hand left; head, torso, gaze 3/4 left' },
  'maribel_a/talk_worry':      { facing: 'left', body: 'left', gaze: 'left',  note: 'hand touching hat brim; head, torso, worried gaze 3/4 left' },
  'maribel_a/turn_neutral':    { facing: 'left', body: 'left', gaze: 'left',  note: 'spot-checked: hands clasped; torso, head 3/4 left, gaze left-center' },
  'maribel_a/turn_soft':       { facing: 'left', body: 'left', gaze: 'right', note: 'hands clasped, soft smile; torso/head 3/4 left, eyes glance slightly right' },
  'maribel_a/cardigan_chill':  { facing: 'left', body: 'left', gaze: 'left',  note: 'v3.0 planned: holding cardigan collar against winter chill, 3/4 left' },
  'maribel_a/nohat_smile':     { facing: 'left', body: 'left', gaze: 'left',  note: 'v3.0 planned: hatless blonde bob, warm playful smile, 3/4 left' },
  'maribel_a/nohat_worry':     { facing: 'left', body: 'left', gaze: 'left',  note: 'v3.0 planned: hatless blonde bob, worried gaze at glowing fingertip, 3/4 left' },
  'maribel_a/window_lean':     { facing: 'left', body: 'left', gaze: 'left',  note: 'spot-checked: no baked window/wall edge; leans and points left, 3/4 left' },

  // ── renko_a (18) — 原生全部面向右侧（适配 slot=left） ──
  'renko_a/breakdown_cry':     { facing: 'right', body: 'right', gaze: 'right', note: 'v3.0 planned: mud-stained coat, clutching black logbook, tearful breakdown 3/4 right' },
  'renko_a/frame_grip':        { facing: 'right', body: 'right', gaze: 'right', note: 'v3.0 planned: pressing overturned wooden photo frame with white knuckles, 3/4 right' },
  'renko_a/idle_hollow':       { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso, head, vacant gaze angled right' },
  'renko_a/idle_neutral':      { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso, head, relaxed gaze angled right' },
  'renko_a/idle_sad':          { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso/head right; downcast gaze lower-right' },
  'renko_a/idle_smile':        { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso, head, smiling gaze angled right' },
  'renko_a/idle_soft':         { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso, head, soft gaze angled right' },
  'renko_a/idle_worry':        { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso, head, worried gaze angled right' },
  'renko_a/notebook_neutral':  { facing: 'right', body: 'right', gaze: 'right', note: 'spot-checked: 3/4 torso, head, notebook all angled right' },
  'renko_a/notebook_resolve':  { facing: 'right', body: 'right', gaze: 'left',  note: '3/4 torso/head right holding notebook; eyes glance slightly viewer-left' },
  'renko_a/notebook_worry':    { facing: 'right', body: 'right', gaze: 'left',  note: '3/4 torso/head right holding notebook; worried eyes glance slightly viewer-left' },
  'renko_a/pc_focus':          { facing: 'right', body: 'right', gaze: 'right', note: 'v3.0 planned: lit by CRT blue-green glow, holding USB/mouse, focused 3/4 right' },
  'renko_a/reach_cry':         { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso/head right; reaching right, tearful gaze right' },
  'renko_a/reach_resolve':     { facing: 'right', body: 'right', gaze: 'left',  note: '3/4 torso/head right reaching right; eyes glance slightly viewer-left' },
  'renko_a/reach_soft':        { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso/head right; right hand extended forward-right' },
  'renko_a/takao_mud':         { facing: 'right', body: 'right', gaze: 'left',  note: '3/4 mud-stained torso/head right; eyes glance slightly viewer-left' },
  'renko_a/talk_neutral':      { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso/head right gesturing right' },
  'renko_a/talk_resolve':      { facing: 'right', body: 'right', gaze: 'left',  note: '3/4 torso/head right gesturing right; eyes glance slightly viewer-left' },
  'renko_a/talk_serious':      { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso/head right gesturing right; serious gaze right (calibration)' },
  'renko_a/talk_surprised':    { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso/head right startled; wide eyes looking right' },
  'renko_a/watch_check':       { facing: 'right', body: 'right', gaze: 'right', note: '3/4 torso/head right looking down-right at wristwatch' },

  // ── renko_b (9) — 8 张面向左侧（适配 slot=right），turn_hollow 头部向右回望 ──
  'renko_b/camera_aim':        { facing: 'left',  body: 'left', gaze: 'left',  note: 'spot-checked: torso, head, camera lens all pointing left' },
  'renko_b/coat_rooftop':      { facing: 'left',  body: 'left', gaze: 'left',  note: 'torso slightly left, head and gaze 3/4 left' },
  'renko_b/hold_cold':         { facing: 'left',  body: 'left', gaze: 'left',  note: 'torso 3/4 left holding papers/folder, gaze left' },
  'renko_b/hold_serious':      { facing: 'left',  body: 'left', gaze: 'left',  note: 'torso/head 3/4 left clasping folder, glaring left' },
  'renko_b/idle_cold':         { facing: 'left',  body: 'left', gaze: 'left',  note: 'torso, head, gaze all angled 3/4 left' },
  'renko_b/notebook_cold':     { facing: 'left',  body: 'left', gaze: 'left',  note: 'torso 3/4 left, head/gaze down-left at notebook' },
  'renko_b/pen_sign':          { facing: 'left',  body: 'left', gaze: 'left',  note: 'v3.0 planned: signing full name with black fountain pen on gray manuscript, 3/4 left' },
  'renko_b/sketchbook_offer':  { facing: 'left',  body: 'left', gaze: 'left',  note: 'v3.0 planned: dark winter overcoat offering worn kraft sketchbook forward, 3/4 left' },
  'renko_b/turn_hollow':       { facing: 'right', body: 'left', gaze: 'right', note: 'spot-checked: torso 3/4 left, head and hollow gaze clearly turned right' },
  'renko_b/turn_soft':         { facing: 'left',  body: 'left', gaze: 'left',  note: 'spot-checked: torso 3/4 left, head and soft smile toward left/center' },
  'renko_b/turn_surprised':    { facing: 'left',  body: 'left', gaze: 'left',  note: 'torso 3/4 left, wide-eyed gaze angled left' },

  // ── maribel_b (5) — 原生全部面向右侧（适配 slot=left） ──
  'maribel_b/coat_sad':        { facing: 'right', body: 'right', gaze: 'right', note: 'head, nose, torso 3/4 right; eyes down-right' },
  'maribel_b/coffee_hold':     { facing: 'right', body: 'right', gaze: 'front', note: 'head/torso 3/4 right; eyes glance toward camera' },
  'maribel_b/kneel_fading':    { facing: 'right', body: 'right', gaze: 'right', note: 'v3.0 planned: navy store jacket, shoulder/sleeve half-translucent fading, resolute gaze 3/4 right' },
  'maribel_b/pencil_smile':    { facing: 'right', body: 'right', gaze: 'front', note: 'head/torso 3/4 right; eyes toward camera' },
  'maribel_b/sketch_hollow':   { facing: 'right', body: 'right', gaze: 'right', note: 'head, nose, torso 3/4 right; eyes look right' },
  'maribel_b/sketch_soft':     { facing: 'right', body: 'right', gaze: 'front', note: 'head/torso 3/4 right; eyes toward camera' },
  'maribel_b/street_smile':    { facing: 'right', body: 'right', gaze: 'right', note: 'v3.0 planned: dark winter coat outdoors without sketchbook, gentle first smile 3/4 right' },

  // ── npc (4) + DSL charId/pose_expr aliases ──
  'npc/npc_caretaker':           { facing: 'front', body: 'front', gaze: 'front', note: 'silhouette head, shoulders, stance face straight at camera' },
  'npc/npc_colleague':           { facing: 'right', body: 'right', gaze: 'right', note: 'glasses silhouette head and suit torso 3/4 right' },
  'npc/npc_monk':                { facing: 'front', body: 'front', gaze: 'front', note: 'symmetrical bald head and robes face straight at camera' },
  'npc/npc_teacher':             { facing: 'left',  body: 'left',  gaze: 'left',  note: 'glasses bridge shifted left; shoulders angled slightly left' },
  'npc_caretaker/npc_caretaker': { facing: 'front', body: 'front', gaze: 'front', note: 'alias for npc/npc_caretaker' },
  'npc_colleague/npc_colleague': { facing: 'right', body: 'right', gaze: 'right', note: 'alias for npc/npc_colleague' },
  'npc_monk/npc_monk':           { facing: 'front', body: 'front', gaze: 'front', note: 'alias for npc/npc_monk' },
  'npc_teacher/npc_teacher':     { facing: 'left',  body: 'left',  gaze: 'left',  note: 'alias for npc/npc_teacher' }
});

/**
 * 根据立绘原生朝向与剧情期望朝向计算是否水平镜像（0/1）。
 * @param {string} spriteKey 如 'maribel_a/idle_neutral'
 * @param {'left'|'right'|'front'} desiredFacing 画面上的目标朝向
 * @returns {0|1}
 */
function computeFlip(spriteKey, desiredFacing) {
  const entry = SPRITE_FACING[spriteKey];
  if (!entry) throw new Error(`Missing SPRITE_FACING entry for ${spriteKey}`);
  const native = entry.facing;
  if (desiredFacing === 'left' && native === 'right') return 1;
  if (desiredFacing === 'right' && native === 'left') return 1;
  return 0;
}

module.exports = { SPRITE_FACING, computeFlip };
