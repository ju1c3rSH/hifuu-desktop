'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const PORT = 3998;
const BASE = `http://127.0.0.1:${PORT}`;
const server = require('../server/index.js');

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

function advanceUntilStop(runner, seenScenes = null, maxSteps = 200) {
  let n = 0;
  const record = () => {
    if (!seenScenes) return;
    for (const ev of runner.drainEvents()) {
      if (ev.type === 'scene' && ev.scene) seenScenes.push(ev.scene.id);
    }
  };
  record();
  while (runner.state === 'WAIT_TEXT' && n++ < maxSteps) {
    runner.advanceText();
    record();
  }
  return runner.state;
}

function pickBySubstring(runner, substr) {
  assert.strictEqual(runner.state, 'WAIT_CHOICE', `Expected WAIT_CHOICE for "${substr}", got ${runner.state}`);
  const idx = runner.pendingChoice.options.findIndex(o => o.text.includes(substr));
  assert.ok(idx >= 0, `Option "${substr}" not found in: ${runner.pendingChoice.options.map(o => o.text).join(' | ')}`);
  runner.choose(idx);
}

async function runTests() {
  const parserUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'scriptParser.js')).href;
  const runnerUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'storyRunner.js')).href;
  const { parseScript } = await import(parserUrl);
  const { StoryRunner } = await import(runnerUrl);

  const scriptPath = path.join(__dirname, '..', 'public', 'stories', 'parallel_world.script');
  const scriptSrc = fs.readFileSync(scriptPath, 'utf8');
  const compiled = parseScript(scriptSrc);

  // 1. 解析与引用完整性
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
  const dialogRatio = dialogCount / Math.max(1, textCount);
  assert.ok(textCount >= 220, `Expected rich script (>=220 TEXT lines), got ${textCount}`);
  assert.ok(dialogRatio >= 0.50, `Expected dialogue-forward script (>=50% non-narrator), got ${(dialogRatio * 100).toFixed(1)}%`);
  assert.ok(maxTextLen <= 80, `Line too long (${maxTextLen} chars): ${longestText}`);
  console.log(`PASS: parallel_world.script v3 parsed cleanly (${textCount} TEXT lines, ${(dialogRatio * 100).toFixed(1)}% dialogue, max ${maxTextLen} chars)`);

  // 1b. 确认所有 CHAR pose_expr 均在 docs/场景与立绘提示词集-v1.0.md 的 42 个已记录差分内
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
  assert.strictEqual(fxRunner.activeFx[0].params.color, '#eef6ff');
  const fxSnap = fxRunner.serialize();
  const fxClone = new StoryRunner(fxDemo);
  assert.strictEqual(fxClone.deserialize(fxSnap), true);
  assert.strictEqual(fxClone.activePreset, 'train_night');
  assert.strictEqual(fxClone.activeFx[0].key, 'sn1');
  fxRunner.advanceText();
  assert.ok(fxRunner.drainEvents().some(e => e.type === 'fx_off' && e.key === 'sn1'));
  console.log('PASS: pluggable FX DSL (FX_PRESET / FX custom params / FX_TRIGGER / FX_OFF / serialize)');

  // 3. 路线 1：E-TRUTH（全探索 + 镜侧高信赖 rooftop_b + 桌面线索同步 + 莲台野登记 + 序列化往返）
  const r1 = new StoryRunner(compiled);
  r1.proceed();
  advanceUntilStop(r1);
  assert.strictEqual(r1.state, 'WAIT_EXPLORE');
  assert.strictEqual(r1.currentScene, 'train_night');
  // 探索 3 个热点（验证 SHOW_PROP）
  for (const hs of ['hs_window', 'hs_note', 'hs_hat']) {
    r1.clickHotspot(hs);
    advanceUntilStop(r1);
    assert.strictEqual(r1.state, 'WAIT_EXPLORE');
  }
  r1.exitExplore();
  advanceUntilStop(r1);
  pickBySubstring(r1, '找回来');
  advanceUntilStop(r1);
  pickBySubstring(r1, '手腕');
  advanceUntilStop(r1);
  assert.strictEqual(r1.currentScene, 'kyoto_street_b');

  // 序列化往返校验
  const snap = r1.serialize();
  const rClone = new StoryRunner(compiled);
  assert.strictEqual(rClone.deserialize(snap), true);
  assert.strictEqual(rClone.currentScene, r1.currentScene);
  assert.strictEqual(rClone.getProp('bond'), r1.getProp('bond'));
  console.log('PASS: serialize/deserialize roundtrip');

  // 第二幕多场景 Hub + 世界 B 镜像站位校验
  pickBySubstring(r1, '理学部馆长廊');
  assert.strictEqual(r1.currentScene, 'kyodai_corridor_b');
  assert.strictEqual(r1.slots.left.id, 'maribel_a', 'World B mirror: maribel_a should stand left');
  assert.strictEqual(r1.slots.right.id, 'renko_b', 'World B mirror: renko_b should stand right');
  advanceUntilStop(r1);
  pickBySubstring(r1, '3.17');
  advanceUntilStop(r1);

  pickBySubstring(r1, '文化系馆三楼');
  assert.strictEqual(r1.currentScene, 'clubroom_b');
  advanceUntilStop(r1);

  pickBySubstring(r1, '公寓');
  assert.strictEqual(r1.currentScene, 'merry_room_b');
  advanceUntilStop(r1);
  assert.strictEqual(r1.state, 'WAIT_EXPLORE');
  r1.clickHotspot('hs_med');
  advanceUntilStop(r1);
  r1.clickHotspot('hs_sketch');
  advanceUntilStop(r1);
  r1.exitExplore();
  advanceUntilStop(r1);

  // 第三幕切入 XP 桌面 & 回传线索
  pickBySubstring(r1, '旧电脑');
  advanceUntilStop(r1);
  assert.strictEqual(r1.state, 'WAIT_DESKTOP');
  assert.strictEqual(r1.desktopTask.day, 5);
  r1.returnFromDesktop({ ev_bounce: true, ev_curve: true, ev_rec: true }, { desktop_clues: 3 });
  advanceUntilStop(r1);

  // 第四幕高信赖 → rooftop_b
  assert.strictEqual(r1.currentScene, 'lab_b');
  const r1Scenes = [];
  pickBySubstring(r1, '它又自己回来');
  advanceUntilStop(r1, r1Scenes);
  assert.ok(r1Scenes.includes('rooftop_b'), `Expected rooftop_b branch for high b_trust, saw: ${r1Scenes.join(' -> ')}`);

  // 第五幕深度桌面 + 莲台野登记
  pickBySubstring(r1, '3170');
  assert.strictEqual(r1.state, 'WAIT_DESKTOP');
  r1.returnFromDesktop({ met_b: true, cert_roster: true }, { desktop_clues: 4 });
  advanceUntilStop(r1);
  assert.strictEqual(r1.currentScene, 'rendaino_a');
  pickBySubstring(r1, '玛艾露贝莉·赫恩');
  advanceUntilStop(r1);

  // 终幕 → E-TRUTH
  assert.strictEqual(r1.currentScene, 'chamber_seam');
  pickBySubstring(r1, '拉回来');
  advanceUntilStop(r1);
  assert.strictEqual(r1.state, 'ENDING');
  assert.strictEqual(r1.endingInfo.id, 'E-TRUTH');
  assert.strictEqual(r1.currentScene, 'train_morning');
  console.log('PASS: Route E-TRUTH (explore + World B mirror + desktop sync + rooftop_b + train_morning)');

  // 4. 路线 2：E-STAY + konbini_b 分支
  const r2 = new StoryRunner(compiled);
  r2.proceed();
  advanceUntilStop(r2);
  r2.exitExplore();
  advanceUntilStop(r2);
  pickBySubstring(r2, '合上');
  advanceUntilStop(r2);
  pickBySubstring(r2, '荷叶帽');
  advanceUntilStop(r2);
  pickBySubstring(r2, '公寓');
  advanceUntilStop(r2);
  r2.clickHotspot('hs_med');
  advanceUntilStop(r2);
  r2.exitExplore();
  advanceUntilStop(r2);
  pickBySubstring(r2, '部室');
  advanceUntilStop(r2);
  assert.strictEqual(r2.state, 'WAIT_DESKTOP');
  r2.returnFromDesktop({}, { desktop_clues: 0 });
  advanceUntilStop(r2);
  const r2Scenes = [];
  pickBySubstring(r2, '既然照片里没有我');
  advanceUntilStop(r2, r2Scenes);
  assert.ok(r2Scenes.includes('konbini_b'), `Expected konbini_b branch for low b_trust, saw: ${r2Scenes.join(' -> ')}`);
  pickBySubstring(r2, '莲台野');
  advanceUntilStop(r2);
  pickBySubstring(r2, '合上名录');
  advanceUntilStop(r2);
  pickBySubstring(r2, '由我过去');
  advanceUntilStop(r2);
  assert.strictEqual(r2.state, 'ENDING');
  assert.strictEqual(r2.endingInfo.id, 'E-STAY');
  assert.strictEqual(r2.currentScene, 'kyoto_street_b');
  console.log('PASS: Route E-STAY (konbini_b erasure branch + mirror street ending)');

  // 5. 路线 3：E-GOOD（登记了但无桌面证据/素描本）
  const r3 = new StoryRunner(compiled);
  r3.proceed();
  advanceUntilStop(r3);
  r3.exitExplore();
  advanceUntilStop(r3);
  pickBySubstring(r3, '找回来');
  advanceUntilStop(r3);
  pickBySubstring(r3, '手腕');
  advanceUntilStop(r3);
  pickBySubstring(r3, '公寓');
  advanceUntilStop(r3);
  r3.clickHotspot('hs_med');
  advanceUntilStop(r3);
  r3.exitExplore();
  advanceUntilStop(r3);
  pickBySubstring(r3, '旧电脑');
  advanceUntilStop(r3);
  r3.returnFromDesktop({}, { desktop_clues: 0 });
  advanceUntilStop(r3);
  pickBySubstring(r3, '空');
  advanceUntilStop(r3);
  pickBySubstring(r3, '莲台野');
  advanceUntilStop(r3);
  pickBySubstring(r3, '玛艾露贝莉·赫恩');
  advanceUntilStop(r3);
  pickBySubstring(r3, '拉回来');
  advanceUntilStop(r3);
  assert.strictEqual(r3.state, 'ENDING');
  assert.strictEqual(r3.endingInfo.id, 'E-GOOD');
  console.log('PASS: Route E-GOOD');

  // 6. 路线 4：E-NORMAL（低羁绊、未登记）
  const r4 = new StoryRunner(compiled);
  r4.proceed();
  advanceUntilStop(r4);
  r4.exitExplore();
  advanceUntilStop(r4);
  pickBySubstring(r4, '合上');
  advanceUntilStop(r4);
  pickBySubstring(r4, '荷叶帽');
  advanceUntilStop(r4);
  pickBySubstring(r4, '公寓');
  advanceUntilStop(r4);
  r4.clickHotspot('hs_med');
  advanceUntilStop(r4);
  r4.exitExplore();
  advanceUntilStop(r4);
  pickBySubstring(r4, '旧电脑');
  advanceUntilStop(r4);
  r4.returnFromDesktop({}, { desktop_clues: 0 });
  advanceUntilStop(r4);
  pickBySubstring(r4, '既然照片里没有我');
  advanceUntilStop(r4);
  pickBySubstring(r4, '莲台野');
  advanceUntilStop(r4);
  pickBySubstring(r4, '合上名录');
  advanceUntilStop(r4);
  pickBySubstring(r4, '拉回来');
  advanceUntilStop(r4);
  assert.strictEqual(r4.state, 'ENDING');
  assert.strictEqual(r4.endingInfo.id, 'E-NORMAL');
  assert.strictEqual(r4.currentScene, 'clubroom_a');
  console.log('PASS: Route E-NORMAL');

  // 7. 服务端 VN API 测试
  await new Promise(resolve => server.listen(PORT, '127.0.0.1', resolve));
  try {
    const cli = makeClient();
    await cli.state();
    const saveRes = await cli.act('vn.save', { slot: 'auto', snapshot: snap });
    assert.strictEqual(saveRes.ok, true);
    const saveSlot1 = await cli.act('vn.save', { slot: '1', snapshot: snap });
    assert.strictEqual(saveSlot1.ok, true);
    const loadSlot1 = await cli.act('vn.load', { slot: '1' });
    assert.strictEqual(loadSlot1.result.snapshot.currentScene, snap.currentScene);
    const sync5 = await cli.act('vn.syncDesktop', { day: 5 });
    assert.strictEqual(sync5.result.day, 5);
    // 不可回退进度
    const sync2 = await cli.act('vn.syncDesktop', { day: 2 });
    assert.strictEqual(sync2.result.day, 5, 'vn.syncDesktop must never regress desktop day');
    const rst = await cli.act('vn.reset', { resetDesktop: false });
    assert.strictEqual(rst.ok, true);
    const loadAutoAfter = await cli.act('vn.load', { slot: 'auto' });
    assert.strictEqual(loadAutoAfter.result.snapshot, null);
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
