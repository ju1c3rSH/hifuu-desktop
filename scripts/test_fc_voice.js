'use strict';
const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');

function createFakeTimers() {
  let now = 0;
  let nextId = 1;
  const tasks = new Map();
  return {
    get now() { return now; },
    get pendingCount() { return tasks.size; },
    setTimeoutFn(fn, ms) {
      const id = nextId++;
      tasks.set(id, { id, at: now + Math.max(0, ms), fn });
      return id;
    },
    clearTimeoutFn(id) {
      tasks.delete(id);
    },
    advance(ms) {
      const target = now + ms;
      while (true) {
        let earliest = null;
        for (const t of tasks.values()) {
          if (t.at <= target && (!earliest || t.at < earliest.at || (t.at === earliest.at && t.id < earliest.id))) {
            earliest = t;
          }
        }
        if (!earliest) break;
        tasks.delete(earliest.id);
        now = earliest.at;
        earliest.fn();
      }
      now = target;
    }
  };
}

function createMockAudioContext() {
  const oscs = [];
  let waveBuilds = 0;
  const ctx = {
    currentTime: 0,
    state: 'running',
    destination: {},
    waveBuilds: () => waveBuilds,
    oscs,
    resume() {
      ctx.state = 'running';
      return Promise.resolve();
    },
    createPeriodicWave(real, imag, opts) {
      waveBuilds++;
      return { real, imag, opts };
    },
    createOscillator() {
      const osc = {
        type: 'sine',
        wave: null,
        startedAt: null,
        stoppedAt: null,
        freq: null,
        frequency: { setValueAtTime(v) { osc.freq = v; } },
        setPeriodicWave(w) { osc.wave = w; },
        connect() { return this; },
        start(t) { osc.startedAt = t; },
        stop(t) { osc.stoppedAt = t; }
      };
      oscs.push(osc);
      return osc;
    },
    createGain() {
      const g = {
        gain: {
          value: 0,
          events: [],
          setValueAtTime(v, t) { g.gain.value = v; g.gain.events.push(['set', v, t]); },
          linearRampToValueAtTime(v, t) { g.gain.value = v; g.gain.events.push(['lin', v, t]); },
          exponentialRampToValueAtTime(v, t) { g.gain.value = v; g.gain.events.push(['exp', v, t]); },
          cancelScheduledValues(t) { g.gain.events.push(['cancel', t]); }
        },
        connect() { return this; }
      };
      return g;
    }
  };
  return ctx;
}

async function runTests() {
  const emotionUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'emotion.js')).href;
  const synthUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'ui', 'fcVoiceSynth.js')).href;
  const parserUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'scriptParser.js')).href;
  const runnerUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'storyRunner.js')).href;

  const { EMOTION, DEFAULT_EMOTION, EMOTION_ORDER, EMOTION_PROFILES, isValidEmotion, getEmotionProfile } = await import(emotionUrl);
  const { FcVoiceSynth } = await import(synthUrl);
  const { parseScript } = await import(parserUrl);
  const { StoryRunner } = await import(runnerUrl);

  // 1. 情绪枚举单调性校验（低落 -> 平静 -> 激动：baseHz 严格递增，intervalMs 严格递减）
  assert.strictEqual(EMOTION_ORDER.length, 7);
  assert.strictEqual(DEFAULT_EMOTION, EMOTION.CALM);
  assert.strictEqual(isValidEmotion('calm'), true);
  assert.strictEqual(isValidEmotion('angry'), false);
  for (let i = 1; i < EMOTION_ORDER.length; i++) {
    const prev = EMOTION_PROFILES[EMOTION_ORDER[i - 1]];
    const curr = EMOTION_PROFILES[EMOTION_ORDER[i]];
    assert.ok(curr.baseHz > prev.baseHz, `Expected baseHz strictly ascending: ${prev.id}(${prev.baseHz}) -> ${curr.id}(${curr.baseHz})`);
    assert.ok(curr.intervalMs < prev.intervalMs, `Expected intervalMs strictly descending: ${prev.id}(${prev.intervalMs}) -> ${curr.id}(${curr.intervalMs})`);
  }
  assert.strictEqual(getEmotionProfile('unknown').id, 'calm');
  console.log('PASS: emotion enum order & monotonic pitch/rate progression');

  // 2. DSL 解析校验（全部 7 情绪 + none 合法；非法值报错）
  const validScript = `
#! id=mood_ok
@speakers "旁白" "莲子" "梅莉"
@char renko_a name="莲子" world=A defaultSlot=left
@char maribel_a name="梅莉" world=A defaultSlot=right
@start:
CHAR renko_a slot=left pose=idle expr=neutral
TEXT 1 "无情绪关键字，保持缺省平静且不发声。"
CHAR renko_a slot=left mood=agitated
TEXT 1 "激动！"
TEXT 0 "旁白绝不发声。"
CHAR maribel_a slot=right mood=depressed
TEXT 2 "低落的话。"
CHAR renko_a slot=left mood=none
TEXT 1 "显式静音。"
CHAR_HIDE all
CHAR renko_a slot=left pose=idle expr=neutral
TEXT 1 "离场再入场后重置回缺省静音。"
END
`;
  const okCompiled = parseScript(validScript);
  assert.strictEqual(okCompiled.errors.length, 0, `Unexpected parse errors: ${JSON.stringify(okCompiled.errors)}`);
  const badCompiled = parseScript(`
#! id=mood_bad
@speakers "旁白"
@char renko_a name="莲子" world=A defaultSlot=left
@start:
CHAR renko_a slot=left mood=angry
END
`);
  assert.strictEqual(badCompiled.errors.length, 1, 'Expected parse error for invalid mood=angry');
  assert.ok(badCompiled.errors[0].message.includes('angry'));
  console.log('PASS: scriptParser mood validation (valid enum/none accepted, invalid rejected)');

  // 3. StoryRunner 情绪继承、静音重置与序列化
  const runner = new StoryRunner(okCompiled);
  runner.proceed();
  assert.strictEqual(runner.currentText.emotion, 'calm');
  assert.strictEqual(runner.currentText.voiceBlip, false);

  runner.advanceText(); // agitated
  assert.strictEqual(runner.currentText.emotion, 'agitated');
  assert.strictEqual(runner.currentText.voiceBlip, true);

  const snap = runner.serialize();
  const clone = new StoryRunner(okCompiled);
  assert.strictEqual(clone.deserialize(snap), true);
  assert.strictEqual(clone.currentText.emotion, 'agitated');
  assert.strictEqual(clone.currentText.voiceBlip, true);

  runner.advanceText(); // narrator
  assert.strictEqual(runner.currentText.emotion, 'calm');
  assert.strictEqual(runner.currentText.voiceBlip, false);

  runner.advanceText(); // maribel depressed
  assert.strictEqual(runner.currentText.emotion, 'depressed');
  assert.strictEqual(runner.currentText.voiceBlip, true);

  runner.advanceText(); // renko mood=none
  assert.strictEqual(runner.currentText.emotion, 'agitated');
  assert.strictEqual(runner.currentText.voiceBlip, false);

  runner.advanceText(); // after CHAR_HIDE all + re-enter without mood
  assert.strictEqual(runner.currentText.emotion, 'calm');
  assert.strictEqual(runner.currentText.voiceBlip, false);
  console.log('PASS: StoryRunner mood default, inheritance, narrator silence, reset & serialize');

  // 4. FcVoiceSynth 边界防护与状态机测试
  const timers = createFakeTimers();
  const ctx = createMockAudioContext();
  let muted = false;
  const synth = new FcVoiceSynth({
    getContext: () => ctx,
    getGainScale: () => 0.8,
    isMuted: () => muted,
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn
  });

  // 4a. 自然短爆音 + PeriodicWave 缓存 + 无残留定时器
  assert.strictEqual(synth.start('calm', { charId: 'renko_a' }), true);
  assert.strictEqual(synth.isPlaying(), true);
  timers.advance(1000);
  assert.strictEqual(synth.isPlaying(), false);
  assert.strictEqual(timers.pendingCount, 0, 'All timers must be cleared after natural finish');
  assert.strictEqual(synth.stats.naturalStops, 1);
  assert.ok(ctx.oscs.length >= 4 && ctx.oscs.length <= 6, `Unexpected calm beep count: ${ctx.oscs.length}`);
  assert.strictEqual(ctx.waveBuilds(), 1, 'PeriodicWave should be cached per duty');

  // 4b. 字幕提前完成 -> ensureStopped() 强制截断
  synth.start('agitated', { charId: 'maribel_a' });
  timers.advance(90);
  assert.strictEqual(synth.isPlaying(), true);
  const stoppedEarly = synth.ensureStopped();
  assert.strictEqual(stoppedEarly, true);
  assert.strictEqual(synth.isPlaying(), false);
  assert.strictEqual(synth.stats.forcedStops, 1);
  assert.strictEqual(timers.pendingCount, 0, 'All timers must be cleared on forced stop');
  const lastOsc = ctx.oscs[ctx.oscs.length - 1];
  assert.ok(lastOsc.stoppedAt != null, 'Active oscillator must have stop scheduled on teardown');
  // 幂等性
  assert.strictEqual(synth.ensureStopped(), false);

  // 4c. 单会话互斥：连续触发不会叠音，旧会话立即销毁
  synth.start('hollow', { charId: 'renko_b' });
  const oscBefore = ctx.oscs.length;
  synth.start('focused', { charId: 'maribel_b' });
  assert.strictEqual(synth.isPlaying(), true);
  assert.ok(ctx.oscs.length === oscBefore + 1);
  timers.advance(900);
  assert.strictEqual(synth.isPlaying(), false);
  assert.strictEqual(timers.pendingCount, 0);

  // 4d. 静音与禁用立即停机
  synth.start('gentle', { charId: 'maribel_a' });
  muted = true;
  timers.advance(100);
  assert.strictEqual(synth.isPlaying(), false);
  assert.strictEqual(timers.pendingCount, 0);
  muted = false;

  synth.start('uneasy', { charId: 'renko_a' });
  synth.setEnabled(false);
  assert.strictEqual(synth.isPlaying(), false);
  assert.strictEqual(timers.pendingCount, 0);
  assert.strictEqual(synth.start('agitated'), false);

  // 4e. 音高对比：agitated 平均频率显著高于 hollow
  synth.setEnabled(true);
  const idxH = ctx.oscs.length;
  synth.start('hollow', { charId: 'renko_a' });
  timers.advance(700);
  const hollowHz = ctx.oscs[idxH].freq;
  const idxA = ctx.oscs.length;
  synth.start('agitated', { charId: 'renko_a' });
  timers.advance(700);
  const agitatedHz = ctx.oscs[idxA].freq;
  assert.ok(agitatedHz > hollowHz * 2, `Expected agitated (${agitatedHz}Hz) >> hollow (${hollowHz}Hz)`);
  console.log(`PASS: FcVoiceSynth lifecycle, wave cache, cutoff, single-session & pitch (${hollowHz}Hz -> ${agitatedHz}Hz)`);

  console.log('ALL FC VOICE CHECKS PASSED');
}

runTests().catch(err => {
  console.error('FC VOICE TEST FAILED:', err);
  process.exit(1);
});
