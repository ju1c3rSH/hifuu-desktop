'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const PORT = 3998;
const BASE = `http://127.0.0.1:${PORT}`;
const server = require('../server/index.js');
const { CHAPTERS } = require('./story_directing');

const createdSids = new Set();

function makeClient() {
  let cookie = '';
  const grab = res => {
    const sc = res.headers.get('set-cookie');
    if (sc) {
      const m = /hifuu_sid=([a-f0-9-]{36})/.exec(sc);
      if (m) {
        cookie = `hifuu_sid=${m[1]}`;
        createdSids.add(m[1]);
      }
    }
  };
  return {
    async state() {
      const res = await fetch(`${BASE}/api/state`, { headers: cookie ? { cookie } : {} });
      grab(res);
      return res.json();
    },
    async act(type, payload = {}) {
      const res = await fetch(`${BASE}/api/act`, {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, cookie ? { cookie } : {}),
        body: JSON.stringify({ type, payload })
      });
      grab(res);
      return res.json();
    }
  };
}

function advanceUntilStop(runner, seen = null, maxSteps = 5000) {
  let n = 0;
  const record = () => {
    if (!seen) return;
    for (const ev of runner.drainEvents()) {
      if (ev.type === 'scene' && ev.scene) seen.scenes.add(ev.scene.id);
      if (ev.type === 'stage' && ev.id) seen.stages.add(ev.id);
    }
  };
  record();
  while (runner.state === 'WAIT_TEXT' && n++ < maxSteps) {
    runner.advanceText();
    record();
  }
  assert.ok(n < maxSteps, `advanceUntilStop exceeded maxSteps (${maxSteps}) at pc=${runner.pc}`);
  return runner.state;
}

function pickBySubstring(runner, substr) {
  assert.strictEqual(runner.state, 'WAIT_CHOICE', `Expected WAIT_CHOICE for "${substr}", got ${runner.state}`);
  const idx = runner.pendingChoice.options.findIndex(o => o.text.includes(substr));
  assert.ok(idx >= 0, `Option "${substr}" not found in: ${runner.pendingChoice.options.map(o => o.text).join(' | ')}`);
  runner.choose(idx);
}

function normalizeForCoverage(s) {
  return String(s || '')
    .replace(/^#.*$/gm, '')
    .replace(/[“”"'「」『』《》〔〕（）()\s—…·,，。！？；：、\-|>*`]/g, '')
    .replace(/第\d{2}章完/g, '')
    .replace(/全文完/g, '')
    .toLowerCase();
}

async function runTests() {
  const parserUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'scriptParser.js')).href;
  const runnerUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'storyRunner.js')).href;
  const { parseScript } = await import(parserUrl);
  const { StoryRunner } = await import(runnerUrl);

  const scriptPath = path.join(__dirname, '..', 'public', 'stories', 'parallel_world.script');
  const scriptSrc = fs.readFileSync(scriptPath, 'utf8');
  const compiled = parseScript(scriptSrc);

  // 1. 解析与体量校验（全十八章完整版 v5.0）
  assert.strictEqual(compiled.errors.length, 0, `Script errors: ${JSON.stringify(compiled.errors)}`);
  assert.strictEqual(Object.keys(compiled.scenes).length, 15, 'Expected 15 scenes');
  assert.strictEqual(Object.keys(compiled.chars).length, 4, 'Expected 4 chars');
  let textCount = 0;
  let dialogCount = 0;
  let maxTextLen = 0;
  let longestText = '';
  for (const ins of compiled.instructions) {
    if (ins.op === 'TEXT') {
      assert.ok(ins.spk >= 0 && ins.spk < compiled.speakers.length,
        `Invalid speaker index ${ins.spk} at line ${ins.line}`);
      textCount++;
      if (ins.spk !== 0) dialogCount++;
      if (ins.text.length > maxTextLen) {
        maxTextLen = ins.text.length;
        longestText = `[L${ins.line}] ${ins.text}`;
      }
    }
  }
  assert.ok(textCount >= 1400, `Expected full novel script (>=1400 TEXT lines), got ${textCount}`);
  assert.ok(dialogCount >= 320, `Expected >=320 dialogue lines, got ${dialogCount}`);
  assert.ok(maxTextLen <= 120, `Line too long (${maxTextLen} chars): ${longestText}`);
  console.log(`PASS: parallel_world.script v5.0 parsed cleanly (${textCount} TEXT lines, ${dialogCount} dialogue lines, max ${maxTextLen} chars)`);

  // 1b. 确认所有 CHAR pose_expr 均在 42 个已记录差分内
  const ALLOWED_SPRITES = new Set([
    'maribel_a/hold_cry', 'maribel_a/hold_sad', 'maribel_a/idle_flustered', 'maribel_a/idle_hollow',
    'maribel_a/idle_neutral', 'maribel_a/idle_sad', 'maribel_a/idle_serious', 'maribel_a/idle_smile',
    'maribel_a/idle_soft', 'maribel_a/idle_surprised', 'maribel_a/idle_think', 'maribel_a/idle_worry',
    'maribel_a/reach_flustered', 'maribel_a/reach_surprised', 'maribel_a/talk_worry',
    'maribel_a/turn_neutral', 'maribel_a/turn_soft',
    'maribel_b/coat_sad', 'maribel_b/sketch_hollow', 'maribel_b/sketch_soft',
    'renko_a/idle_hollow', 'renko_a/idle_sad', 'renko_a/idle_smile', 'renko_a/idle_soft',
    'renko_a/idle_worry', 'renko_a/notebook_neutral', 'renko_a/notebook_resolve', 'renko_a/notebook_worry',
    'renko_a/reach_cry', 'renko_a/reach_resolve', 'renko_a/reach_soft',
    'renko_a/talk_neutral', 'renko_a/talk_resolve', 'renko_a/talk_serious', 'renko_a/talk_surprised',
    'renko_b/hold_cold', 'renko_b/hold_serious', 'renko_b/idle_cold', 'renko_b/notebook_cold',
    'renko_b/turn_hollow', 'renko_b/turn_soft', 'renko_b/turn_surprised'
  ]);
  for (const ins of compiled.instructions) {
    if (ins.op === 'CHAR') {
      const key = `${ins.charId}/${ins.pose}_${ins.expr}`;
      assert.ok(ALLOWED_SPRITES.has(key), `Undocumented sprite variant ${key} at line ${ins.line}`);
    }
  }
  console.log('PASS: all CHAR pose_expr variants strictly match the 42 documented sprites');

  // 1c. 原稿 4-gram 覆盖率校验（确认全部 18 章均无损搬运）
  const normScript = normalizeForCoverage(
    compiled.instructions.filter(i => i.op === 'TEXT').map(i => i.text).join('')
  );
  let covHit = 0, covTot = 0;
  for (const ch of CHAPTERS) {
    const mdRaw = fs.readFileSync(path.join('f:/秘封平行世界/草稿', ch.file), 'utf8');
    const normMd = normalizeForCoverage(mdRaw);
    for (let k = 0; k <= normMd.length - 4; k++) {
      covTot++;
      if (normScript.includes(normMd.slice(k, k + 4))) covHit++;
    }
  }
  const totalCov = (covHit / Math.max(1, covTot)) * 100;
  assert.ok(totalCov >= 96, `Expected novel coverage >= 96%, got ${totalCov.toFixed(2)}%`);
  console.log(`PASS: full 18-chapter novel coverage ${totalCov.toFixed(2)}% (>= 96%)`);

  // 2. 反 AI 陈词扫描
  const cliches = [
    '命运的齿轮', '嘴角勾起一抹', '仿佛时间静止', '灵魂的共鸣',
    '空气仿佛凝固', '划破夜空', '心底涌起一股暖流', '眼中闪过一丝复杂', '不由自主地'
  ];
  for (const c of cliches) {
    assert.ok(!scriptSrc.includes(c), `Found forbidden AI cliché: ${c}`);
  }
  console.log('PASS: anti-AI-cliche prose scan clean');

  // 2b. 可插拔 FX DSL 扩展指令解析与序列化测试
  const fxDemo = parseScript(`
#! id=fx_demo
@speakers "旁白"
@scene s1 title="Test" world=A
@start:
SCENE s1
FX_PRESET train_night level=0.8 clear=1
FX snow key=sn1 layer=front level=0.7 count=60 wind=0.3 color="#eef6ff"
FX_TRIGGER pulse-ring x=0.5 y=0.5 duration=800
TEXT 0 "hold"
FX_OFF sn1 fade=300
END
`);
  assert.strictEqual(fxDemo.errors.length, 0, `FX DSL errors: ${JSON.stringify(fxDemo.errors)}`);
  const fxRunner = new StoryRunner(fxDemo);
  fxRunner.proceed();
  const fxEvs = fxRunner.drainEvents();
  assert.ok(fxEvs.some(e => e.type === 'fx_preset' && e.presetId === 'train_night'));
  assert.ok(fxEvs.some(e => e.type === 'fx_trigger' && e.id === 'pulse-ring'));
  assert.strictEqual(fxRunner.activePreset, 'train_night');
  assert.strictEqual(fxRunner.activeFx[0].params.count, 60);
  const fxSnap = fxRunner.serialize();
  const fxClone = new StoryRunner(fxDemo);
  assert.strictEqual(fxClone.deserialize(fxSnap), true);
  assert.strictEqual(fxClone.activePreset, 'train_night');
  fxRunner.advanceText();
  assert.ok(fxRunner.drainEvents().some(e => e.type === 'fx_off' && e.key === 'sn1'));
  console.log('PASS: pluggable FX DSL');

  // 2c. 章节快速跳转测试（jumpToLabel）
  const rJump = new StoryRunner(compiled);
  assert.strictEqual(rJump.jumpToLabel('ch14', { flags: { saw_sketchbook: true }, props: { bond: 68 } }), true);
  rJump.proceed();
  assert.strictEqual(rJump.stage, 'ch14');
  assert.strictEqual(rJump.getProp('bond'), 68);
  assert.strictEqual(rJump.flags.saw_sketchbook, true);
  assert.strictEqual(rJump.jumpToLabel('no_such_chapter'), false);
  console.log('PASS: jumpToLabel quick-jump verified');

  // 3. 路线 1：E-TRUTH（遍历全部 18 章与全部 15 场景）
  const r1 = new StoryRunner(compiled);
  const seen1 = { scenes: new Set(), stages: new Set() };
  r1.proceed();
  advanceUntilStop(r1, seen1);
  assert.strictEqual(r1.state, 'WAIT_EXPLORE');
  for (const hs of ['hs_window', 'hs_note', 'hs_hat']) {
    r1.clickHotspot(hs);
    advanceUntilStop(r1, seen1);
  }
  r1.exitExplore();
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '找回来');
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '手腕');
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '3.17');
  advanceUntilStop(r1, seen1);
  assert.strictEqual(r1.state, 'WAIT_EXPLORE');
  r1.clickHotspot('hs_med');
  advanceUntilStop(r1, seen1);
  r1.clickHotspot('hs_sketch');
  advanceUntilStop(r1, seen1);
  r1.exitExplore();
  advanceUntilStop(r1, seen1);

  // 序列化往返
  const snap = r1.serialize();
  const rClone = new StoryRunner(compiled);
  assert.strictEqual(rClone.deserialize(snap), true);
  assert.strictEqual(rClone.currentScene, r1.currentScene);
  assert.strictEqual(rClone.getProp('bond'), r1.getProp('bond'));
  console.log('PASS: serialize/deserialize roundtrip');

  pickBySubstring(r1, '旧电脑');
  assert.strictEqual(r1.state, 'WAIT_DESKTOP');
  r1.returnFromDesktop({ ev_bounce: true, ev_curve: true }, { desktop_clues: 3 });
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '它又自己回来');
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '3170');
  assert.strictEqual(r1.state, 'WAIT_DESKTOP');
  r1.returnFromDesktop({ met_b: true }, { desktop_clues: 4 });
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '玛艾露贝莉·赫恩');
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '一起跨越晨光归返');
  advanceUntilStop(r1, seen1);

  assert.strictEqual(r1.state, 'ENDING');
  assert.strictEqual(r1.endingInfo.id, 'E-TRUTH');
  assert.strictEqual(seen1.stages.size, 18, `Expected all 18 chapters, got ${[...seen1.stages].join(',')}`);
  assert.strictEqual(seen1.scenes.size, 15, `Expected all 15 scenes, got ${seen1.scenes.size}: ${[...seen1.scenes].join(',')}`);
  console.log('PASS: Route E-TRUTH visited all 18 chapters & all 15 scenes');

  // 4. 路线 2：E-GOOD
  const r2 = new StoryRunner(compiled);
  r2.proceed();
  advanceUntilStop(r2);
  r2.exitExplore();
  advanceUntilStop(r2);
  pickBySubstring(r2, '找回来');
  advanceUntilStop(r2);
  pickBySubstring(r2, '手腕');
  advanceUntilStop(r2);
  pickBySubstring(r2, '停顿');
  advanceUntilStop(r2);
  r2.clickHotspot('hs_med');
  advanceUntilStop(r2);
  r2.exitExplore();
  advanceUntilStop(r2);
  pickBySubstring(r2, '合上记录本');
  advanceUntilStop(r2);
  pickBySubstring(r2, '空椅子');
  advanceUntilStop(r2);
  pickBySubstring(r2, '前往莲台野');
  advanceUntilStop(r2);
  pickBySubstring(r2, '保持空白');
  advanceUntilStop(r2);
  pickBySubstring(r2, '一起跨越晨光归返');
  advanceUntilStop(r2);
  assert.strictEqual(r2.state, 'ENDING');
  assert.strictEqual(r2.endingInfo.id, 'E-GOOD');
  console.log('PASS: Route E-GOOD');

  // 5. 路线 3：E-NORMAL
  const r3 = new StoryRunner(compiled);
  r3.proceed();
  advanceUntilStop(r3);
  r3.exitExplore();
  advanceUntilStop(r3);
  pickBySubstring(r3, '合上');
  advanceUntilStop(r3);
  pickBySubstring(r3, '荷叶帽');
  advanceUntilStop(r3);
  pickBySubstring(r3, '再说一遍');
  advanceUntilStop(r3);
  r3.clickHotspot('hs_med');
  advanceUntilStop(r3);
  r3.exitExplore();
  advanceUntilStop(r3);
  pickBySubstring(r3, '合上记录本');
  advanceUntilStop(r3);
  pickBySubstring(r3, '观察日记');
  advanceUntilStop(r3);
  pickBySubstring(r3, '前往莲台野');
  advanceUntilStop(r3);
  pickBySubstring(r3, '保持空白');
  advanceUntilStop(r3);
  pickBySubstring(r3, '一起跨越晨光归返');
  advanceUntilStop(r3);
  assert.strictEqual(r3.state, 'ENDING');
  assert.strictEqual(r3.endingInfo.id, 'E-NORMAL');
  console.log('PASS: Route E-NORMAL');

  // 6. 路线 4：E-STAY
  const r4 = new StoryRunner(compiled);
  r4.jumpToLabel('ch17', { flags: { saw_sketchbook: true }, props: { bond: 60 } });
  r4.proceed();
  advanceUntilStop(r4);
  pickBySubstring(r4, '由我过去');
  advanceUntilStop(r4);
  assert.strictEqual(r4.state, 'ENDING');
  assert.strictEqual(r4.endingInfo.id, 'E-STAY');
  assert.strictEqual(r4.currentScene, 'kyoto_street_b');
  console.log('PASS: Route E-STAY');

  // 7. 服务端 VN API 测试
  await new Promise(resolve => server.listen(PORT, '127.0.0.1', resolve));
  try {
    const cli = makeClient();
    await cli.state();
    assert.strictEqual((await cli.act('vn.save', { slot: 'auto', snapshot: snap })).ok, true);
    assert.strictEqual((await cli.act('vn.save', { slot: '1', snapshot: snap })).ok, true);
    assert.strictEqual((await cli.act('vn.load', { slot: '1' })).result.snapshot.currentScene, snap.currentScene);
    assert.strictEqual((await cli.act('vn.syncDesktop', { day: 5 })).result.day, 5);
    assert.strictEqual((await cli.act('vn.syncDesktop', { day: 2 })).result.day, 5);
    assert.strictEqual((await cli.act('vn.reset', { resetDesktop: false })).ok, true);
    assert.strictEqual((await cli.act('vn.load', { slot: 'auto' })).result.snapshot, null);
    console.log('PASS: server vn.save/vn.load/vn.syncDesktop/vn.reset API');
  } finally {
    server.close();
    const saveDir = path.join(__dirname, '..', 'data', 'saves');
    for (const sid of createdSids) {
      const f = path.join(saveDir, `${sid}.json`);
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }

  console.log('ALL VN ENGINE CHECKS PASSED');
}

runTests().catch(err => {
  console.error('VN TEST FAILED:', err);
  process.exit(1);
});
