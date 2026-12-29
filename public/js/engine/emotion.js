/* emotion.js - 角色说话情绪枚举与 8-bit FC 语音参数单一真源（由低落至激动严格递进） */

export const EMOTION = Object.freeze({
  HOLLOW:    'hollow',    // 空洞 / 麻木
  DEPRESSED: 'depressed', // 低落 / 悲伤
  UNEASY:    'uneasy',    // 不安 / 压抑
  CALM:      'calm',      // 平静（缺省值）
  GENTLE:    'gentle',    // 柔和 / 微笑
  FOCUSED:   'focused',   // 认真 / 坚定
  AGITATED:  'agitated'   // 激动 / 失控
});

export const DEFAULT_EMOTION = EMOTION.CALM;

export const EMOTION_ORDER = Object.freeze([
  EMOTION.HOLLOW,
  EMOTION.DEPRESSED,
  EMOTION.UNEASY,
  EMOTION.CALM,
  EMOTION.GENTLE,
  EMOTION.FOCUSED,
  EMOTION.AGITATED
]);

export const EMOTION_LABELS = Object.freeze({
  [EMOTION.HOLLOW]:    '空洞',
  [EMOTION.DEPRESSED]: '低落',
  [EMOTION.UNEASY]:    '不安',
  [EMOTION.CALM]:      '平静',
  [EMOTION.GENTLE]:    '柔和',
  [EMOTION.FOCUSED]:   '坚定',
  [EMOTION.AGITATED]:  '激动'
});

const EMOTION_SET = new Set(EMOTION_ORDER);

export function isValidEmotion(value) {
  return EMOTION_SET.has(value);
}

/**
 * 情绪递进音色配置（baseHz 严格递增，intervalMs 严格递减）。
 * duty 对齐 NES 2A03 脉冲波占空比（12.5% / 25% / 50%）。
 */
export const EMOTION_PROFILES = Object.freeze({
  [EMOTION.HOLLOW]: Object.freeze({
    id: EMOTION.HOLLOW,
    baseHz: 247,
    intervalMs: 145,
    noteMs: 42,
    duty: 0.125,
    maxDurationMs: 440,
    maxBeeps: 3,
    gain: 0.042,
    contour: Object.freeze([1.00, 0.96, 0.92])
  }),
  [EMOTION.DEPRESSED]: Object.freeze({
    id: EMOTION.DEPRESSED,
    baseHz: 294,
    intervalMs: 122,
    noteMs: 44,
    duty: 0.25,
    maxDurationMs: 500,
    maxBeeps: 4,
    gain: 0.048,
    contour: Object.freeze([1.00, 0.97, 0.94, 0.91])
  }),
  [EMOTION.UNEASY]: Object.freeze({
    id: EMOTION.UNEASY,
    baseHz: 349,
    intervalMs: 100,
    noteMs: 36,
    duty: 0.25,
    maxDurationMs: 520,
    maxBeeps: 5,
    gain: 0.050,
    contour: Object.freeze([1.00, 1.03, 0.98, 1.04, 0.99])
  }),
  [EMOTION.CALM]: Object.freeze({
    id: EMOTION.CALM,
    baseHz: 440,
    intervalMs: 84,
    noteMs: 34,
    duty: 0.50,
    maxDurationMs: 520,
    maxBeeps: 6,
    gain: 0.052,
    contour: Object.freeze([1.00, 1.02, 1.00, 1.01, 0.99, 1.00])
  }),
  [EMOTION.GENTLE]: Object.freeze({
    id: EMOTION.GENTLE,
    baseHz: 523,
    intervalMs: 78,
    noteMs: 36,
    duty: 0.50,
    maxDurationMs: 560,
    maxBeeps: 7,
    gain: 0.052,
    contour: Object.freeze([1.00, 1.06, 1.03, 1.08, 1.05, 1.06, 1.02])
  }),
  [EMOTION.FOCUSED]: Object.freeze({
    id: EMOTION.FOCUSED,
    baseHz: 587,
    intervalMs: 64,
    noteMs: 30,
    duty: 0.25,
    maxDurationMs: 580,
    maxBeeps: 9,
    gain: 0.056,
    contour: Object.freeze([1.00, 1.04, 1.08, 1.04, 1.08, 1.06, 1.10, 1.06, 1.08])
  }),
  [EMOTION.AGITATED]: Object.freeze({
    id: EMOTION.AGITATED,
    baseHz: 698,
    intervalMs: 48,
    noteMs: 26,
    duty: 0.125,
    maxDurationMs: 620,
    maxBeeps: 12,
    gain: 0.060,
    contour: Object.freeze([1.00, 1.12, 1.05, 1.16, 1.08, 1.19, 1.10, 1.18, 1.06, 1.15, 1.12, 1.20])
  })
});

export const CHAR_VOICE_REGISTER = Object.freeze({
  renko_a: 0.98,
  maribel_a: 1.14,
  renko_b: 0.91,
  maribel_b: 1.07,
  npc_colleague: 0.86,
  npc_teacher: 0.82,
  npc_caretaker: 0.76,
  npc_monk: 0.74
});

export function getEmotionProfile(mood) {
  return EMOTION_PROFILES[mood] || EMOTION_PROFILES[DEFAULT_EMOTION];
}
