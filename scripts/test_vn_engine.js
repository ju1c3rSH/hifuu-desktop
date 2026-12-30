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

  // 1. 解析与体量校验（全十六章 v3.0 定稿版 · DSL v8.0）
  assert.strictEqual(compiled.errors.length, 0, `Script errors: ${JSON.stringify(compiled.errors)}`);
  assert.strictEqual(Object.keys(compiled.scenes).length, 29, 'Expected 29 scenes');
  assert.strictEqual(Object.keys(compiled.chars).length, 8, 'Expected 8 chars (4 main + 4 NPC)');
  assert.notStrictEqual(compiled.scenes.takao_shrine.fg, 'img/vn/fg/fg_shrine_pillar.png', 'takao_shrine must NOT bind wooden shrine foreground');
  assert.strictEqual(compiled.scenes.takao_shrine.fg, 'img/vn/fg/fg_cave_arch.png', 'takao_shrine should bind fg_cave_arch.png');
  assert.ok(!scriptSrc.includes('prop_uv_blank_page.png'), 'Legacy UV magic-circle prop must be replaced by prop_raking_blank_page.png');
  assert.ok(!scriptSrc.includes('cg_16_four_in_chamber.png'), 'Legacy miscolored CG must be replaced by cg_15_usami_sign_name.png');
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
  assert.ok(textCount >= 700, `Expected full novel script (>=700 TEXT lines), got ${textCount}`);
  assert.ok(dialogCount >= 180, `Expected >=180 dialogue lines, got ${dialogCount}`);
  assert.ok(maxTextLen <= 120, `Line too long (${maxTextLen} chars): ${longestText}`);
  console.log(`PASS: parallel_world.script v8.0 parsed cleanly (${textCount} TEXT lines, ${dialogCount} dialogue lines, max ${maxTextLen} chars)`);

  // 1b. 确认所有 CHAR pose_expr 均在 65 个合法差分内（55 已落盘 + 10 v3.0 扩展）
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
    'renko_b/turn_hollow', 'renko_b/turn_soft', 'renko_b/turn_surprised',
    'renko_a/idle_neutral', 'renko_a/takao_mud', 'renko_a/watch_check',
    'maribel_a/nohat_soft', 'maribel_a/window_lean',
    'renko_b/coat_rooftop', 'renko_b/camera_aim',
    'maribel_b/pencil_smile', 'maribel_b/coffee_hold',
    'npc_colleague/npc_colleague', 'npc_teacher/npc_teacher',
    'npc_caretaker/npc_caretaker', 'npc_monk/npc_monk',
    'renko_a/pc_focus', 'renko_a/frame_grip', 'renko_a/breakdown_cry',
    'maribel_a/cardigan_chill', 'maribel_a/nohat_worry', 'maribel_a/nohat_smile',
    'renko_b/pen_sign', 'renko_b/sketchbook_offer',
    'maribel_b/kneel_fading', 'maribel_b/street_smile'
  ]);
  let flippedCount = 0;
  let npcCharCount = 0;
  for (const ins of compiled.instructions) {
    if (ins.op === 'CHAR') {
      const key = `${ins.charId}/${ins.pose}_${ins.expr}`;
      assert.ok(ALLOWED_SPRITES.has(key), `Undocumented sprite variant ${key} at line ${ins.line}`);
      assert.strictEqual(typeof ins.flip, 'boolean', `CHAR missing explicit flip=0|1 at line ${ins.line}`);
      if (ins.flip) flippedCount++;
      if (ins.charId.startsWith('npc_')) npcCharCount++;
    }
  }
  assert.ok(flippedCount >= 6, `Expected >=6 context-flipped CHAR cues, got ${flippedCount}`);
  assert.ok(npcCharCount >= 5, `Expected >=5 ensemble NPC CHAR cues, got ${npcCharCount}`);
  console.log(`PASS: all CHAR pose_expr match 65 documented sprites (${flippedCount} flipped, ${npcCharCount} NPC cues)`);

  // 1c. 原稿 4-gram 覆盖率校验（确认全部 16 章均无损搬运）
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
  console.log(`PASS: full 16-chapter novel coverage ${totalCov.toFixed(2)}% (>= 96%)`);

  // 2. 反 AI 陈词与旧版穿帮扫描（仅扫描 TEXT 正文行，排除 @speakers / @char 工程声明）
  const textBodyOnly = compiled.instructions.filter(i => i.op === 'TEXT').map(i => i.text).join('\n');
  const cliches = [
    '命运的齿轮', '嘴角勾起一抹', '灵魂的共鸣',
    '划破夜空', '心底涌起一股暖流', '眼中闪过一丝复杂', '不由自主地',
    '梅莉（B）', '镜之侧', '紫外灯', '手垂在身体两侧', '亮堂堂', '没有嚎啕', '没有大笑', '刷学生卡进校门',
    '不存在的东西，不配拥有一个报错', '梦没有采样价值', '灯管换了一次频率'
  ];
  for (const c of cliches) {
    assert.ok(!textBodyOnly.includes(c), `Found forbidden AI cliché/bug in TEXT: ${c}`);
  }
  assert.ok(scriptSrc.includes('cg_vortex_tunnel.png'), 'Expected cg_vortex_tunnel.png to be wired in Ch.02');
  assert.ok(scriptSrc.includes('cg_15_usami_sign_name.png'), 'Expected cg_15_usami_sign_name.png to be wired in Ch.15');
  assert.ok(scriptSrc.includes('cg_16_north_gate_meet.png'), 'Expected cg_16_north_gate_meet.png to be wired in Ch.16');

  // v3.1 特写 CG：10 张必须全部接线且图片文件存在
  const V31_CGS = [
    ['cg_cu_01_cosmological_317', 'ch01'],
    ['cg_cu_03_seamless_eyes_ache', 'ch03'],
    ['cg_cu_05_isolated_diagnosis', 'ch05'],
    ['cg_cu_08_rough_fit_graph', 'ch08'],
    ['cg_cu_12_raking_eye_price', 'ch12'],
    ['cg_cu_14_dark_mirror_frost_crack', 'ch14'],
    ['cg_cu_15_wrist_caught_full', 'ch15'],
    ['cg_cu_15_draw_eye_thread', 'ch15'],
    ['cg_cu_16_zero_convergence_witness', 'ch16'],
    ['cg_cu_16_snow_hat_new_hifuu', 'ch16']
  ];
  const cgImgDir = path.join(__dirname, '..', 'public', 'img', 'vn', 'cg');
  const cgInsByChapter = new Map();
  let curStage = null;
  for (const ins of compiled.instructions) {
    if (ins.op === 'STAGE') curStage = ins.id;
    if (ins.op !== 'CG') continue;
    if (!cgInsByChapter.has(curStage)) cgInsByChapter.set(curStage, []);
    cgInsByChapter.get(curStage).push(ins.id);
  }
  for (const [cgId, chId] of V31_CGS) {
    assert.ok(scriptSrc.includes(`${cgId}.png`), `Expected v3.1 close-up CG to be wired: ${cgId}.png`);
    const cgFile = path.join(cgImgDir, `${cgId}.png`);
    assert.ok(fs.existsSync(cgFile), `Missing v3.1 close-up CG image: ${cgFile}`);
    const inChapter = (cgInsByChapter.get(chId) || []).includes(cgId);
    assert.ok(inChapter, `Expected v3.1 close-up CG ${cgId} inside ${chId}`);
  }

  // CG 排他性：任何时刻只能有一张 CG 在屏，每张 CG 必须被 CG_HIDE 收掉
  let liveCg = null;
  for (const ins of compiled.instructions) {
    if (ins.op === 'CG') {
      assert.ok(liveCg === null, `CG ${ins.id} shown while ${liveCg} is still on screen (L${ins.line})`);
      liveCg = ins.id;
    } else if (ins.op === 'CG_HIDE') {
      liveCg = null;
    }
  }
  assert.ok(liveCg === null, `CG ${liveCg} is never hidden`);
  console.log('PASS: anti-AI-cliche & v3.0/v3.1 CG wiring scan clean');

  // 2a. 全部 29 场景环境音与脚本内 AMB/SFX 音频资产完整性校验
  const ambDir = path.join(__dirname, '..', 'public', 'audio', 'amb');
  const sfxDir = path.join(__dirname, '..', 'public', 'audio', 'sfx');
  const builtinSfx = new Set([
    'click', 'open', 'close', 'minimize', 'maximize', 'error', 'notify', 'tick',
    'glitch', 'drop', 'select', 'toggle', 'startup', 'pulse', 'festival'
  ]);
  for (const [id, sc] of Object.entries(compiled.scenes)) {
    assert.ok(sc.amb && sc.amb !== 'none', `Scene ${id} is missing non-none amb binding`);
    const ambFile = path.join(ambDir, `${sc.amb}.mp3`);
    assert.ok(fs.existsSync(ambFile), `Missing ambience MP3 for scene ${id}: ${ambFile}`);
    const stat = fs.statSync(ambFile);
    assert.ok(stat.size > 10 * 1024, `Ambience MP3 too small (${stat.size} bytes): ${ambFile}`);
  }
  for (const ins of compiled.instructions) {
    if (ins.op === 'AMB' && ins.id !== 'stop' && ins.id !== 'none') {
      const ambFile = path.join(ambDir, `${ins.id}.mp3`);
      assert.ok(fs.existsSync(ambFile), `Missing AMB MP3 referenced at L${ins.line}: ${ambFile}`);
      assert.ok(fs.statSync(ambFile).size > 10 * 1024, `AMB MP3 too small at L${ins.line}: ${ambFile}`);
    } else if (ins.op === 'SFX' && !builtinSfx.has(ins.name)) {
      const sfxFile = path.join(sfxDir, `${ins.name}.mp3`);
      assert.ok(fs.existsSync(sfxFile), `Missing SFX MP3 referenced at L${ins.line}: ${sfxFile}`);
      assert.ok(fs.statSync(sfxFile).size > 1024, `SFX MP3 too small at L${ins.line}: ${sfxFile}`);
    }
  }
  console.log(`PASS: all 25 scenes bound to valid ambient MP3s & all AMB/SFX references exist`);

  // 2a2. 片尾曲 hifuu_finale.mp3、@credits 清单与 AI 声明合规校验
  const finaleMp3Path = path.join(__dirname, '..', 'public', 'audio', 'bgm', 'hifuu_finale.mp3');
  assert.ok(fs.existsSync(finaleMp3Path), `Missing finale BGM: ${finaleMp3Path}`);
  assert.ok(fs.statSync(finaleMp3Path).size > 1024 * 1024, 'hifuu_finale.mp3 must be > 1MB');
  assert.strictEqual(compiled.bgms.finale, 'hifuu_finale', 'Expected @bgm finale "hifuu_finale"');
  assert.ok(compiled.credits && compiled.credits.truth_finale, 'Expected @credits truth_finale declaration');
  assert.strictEqual(compiled.credits.truth_finale.src, 'stories/parallel_world.credits.json');
  assert.ok(
    compiled.instructions.some(i => i.op === 'BGM' && i.id === 'finale' && i.fade === 4200 && i.loop === true),
    'Expected ch16 finale BGM fade-in instruction (fade=4200, loop=1)'
  );
  const creditsJsonPath = path.join(__dirname, '..', 'public', 'stories', 'parallel_world.credits.json');
  const creditsJsonRaw = fs.readFileSync(creditsJsonPath, 'utf8');
  const creditsManifest = JSON.parse(creditsJsonRaw);
  assert.ok(creditsManifest.sublimation && Array.isArray(creditsManifest.sublimation.slides) && creditsManifest.sublimation.slides.length >= 3, 'Expected >= 3 post-black sublimation slides');
  assert.ok(creditsManifest.rolling && Array.isArray(creditsManifest.rolling.sections) && creditsManifest.rolling.sections.length === 2, 'Expected 2 rolling credits sections (STAFF & 原作)');
  assert.strictEqual(creditsManifest.rolling.hero.title, '秘封俱乐部：〇');
  assert.strictEqual(creditsManifest.rolling.hero.sub, 'Touhou Project Fan Work');
  const staffItems = creditsManifest.rolling.sections[0].items || [];
  assert.deepStrictEqual(staffItems, [
    { role: '文案', name: '太玄' },
    { role: '程序', name: '芙芷汀兰' }
  ]);
  const origItems = creditsManifest.rolling.sections[1].items || [];
  assert.deepStrictEqual(origItems, [
    { role: '原作', name: '上海爱丽丝幻乐团' }
  ]);
  assert.strictEqual(creditsManifest.returnPrompt && creditsManifest.returnPrompt.text, 'Press any button to return main page');
  assert.strictEqual(creditsManifest.rolling.notice && creditsManifest.rolling.notice.text, '本作品使用生成式人工智能辅助创作');
  const forbiddenAiNames = ['Nano Banana', 'NanoBanana', 'Gemini', 'Claude', 'OpenAI', 'ChatGPT', 'Midjourney', 'Stable Diffusion', 'Anthropic', 'DeepMind'];
  const creditsJsRaw = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'data', 'credits.js'), 'utf8');
  const creditsMdRaw = fs.readFileSync(path.join(__dirname, '..', 'CREDITS.md'), 'utf8');
  for (const name of forbiddenAiNames) {
    assert.ok(!creditsJsonRaw.includes(name), `Detailed AI name forbidden in parallel_world.credits.json: ${name}`);
    assert.ok(!creditsJsRaw.includes(name), `Detailed AI name forbidden in credits.js: ${name}`);
    assert.ok(!creditsMdRaw.includes(name), `Detailed AI name forbidden in CREDITS.md: ${name}`);
  }
  console.log('PASS: finale BGM, reusable credits manifest & strict AI disclosure rule');

  // 2b. 可插拔 FX + CG + AMB DSL 扩展指令解析与序列化测试
  const fxDemo = parseScript(`
#! id=fx_demo
@speakers "旁白"
@scene s1 title="Test" world=A amb=train_rail ambVol=0.4
@start:
SCENE s1
CG cg_test img="img/vn/cg/cg_test.png" trans=iris title="Test CG"
FX_PRESET vortex_fall level=0.8 clear=1
FX snow key=sn1 layer=front level=0.7 count=60 wind=0.3 color="#eef6ff"
FX_TRIGGER pulse-ring x=0.5 y=0.5 duration=800
TEXT 0 "hold"
AMB rain vol=0.35 fade=400
TEXT 0 "rain"
AMB stop fade=300
CG_HIDE trans=fade
FX_OFF sn1 fade=300
END
`);
  assert.strictEqual(fxDemo.errors.length, 0, `FX DSL errors: ${JSON.stringify(fxDemo.errors)}`);
  const fxRunner = new StoryRunner(fxDemo);
  fxRunner.proceed();
  const fxEvs = fxRunner.drainEvents();
  assert.ok(fxEvs.some(e => e.type === 'cg' && e.cg.id === 'cg_test'));
  assert.ok(fxEvs.some(e => e.type === 'fx_preset' && e.presetId === 'vortex_fall'));
  assert.ok(fxEvs.some(e => e.type === 'fx_trigger' && e.id === 'pulse-ring'));
  assert.strictEqual(fxRunner.activeCg.id, 'cg_test');
  assert.strictEqual(fxRunner.activePreset, 'vortex_fall');
  assert.strictEqual(fxRunner.activeFx[0].params.count, 60);
  assert.strictEqual(fxRunner.currentAmb, 'train_rail');
  assert.strictEqual(fxRunner.currentAmbVol, 0.4);
  const fxSnap = fxRunner.serialize();
  const fxClone = new StoryRunner(fxDemo);
  assert.strictEqual(fxClone.deserialize(fxSnap), true);
  assert.strictEqual(fxClone.activeCg.id, 'cg_test');
  assert.strictEqual(fxClone.activePreset, 'vortex_fall');
  assert.strictEqual(fxClone.currentAmb, 'train_rail');
  assert.strictEqual(fxClone.currentAmbVol, 0.4);
  fxRunner.advanceText();
  const ambEvs = fxRunner.drainEvents();
  assert.ok(ambEvs.some(e => e.type === 'amb' && e.track === 'rain' && e.vol === 0.35 && e.fade === 400));
  assert.strictEqual(fxRunner.currentAmb, 'rain');
  const ambSnap = fxRunner.serialize();
  const ambClone = new StoryRunner(fxDemo);
  assert.strictEqual(ambClone.deserialize(ambSnap), true);
  assert.strictEqual(ambClone.currentAmb, 'rain');
  assert.strictEqual(ambClone.currentAmbVol, 0.35);
  fxRunner.advanceText();
  const afterEvs = fxRunner.drainEvents();
  assert.ok(afterEvs.some(e => e.type === 'amb' && e.track === null));
  assert.strictEqual(fxRunner.currentAmb, null);
  assert.ok(afterEvs.some(e => e.type === 'cg_hide'));
  assert.strictEqual(fxRunner.activeCg, null);
  assert.ok(afterEvs.some(e => e.type === 'fx_off' && e.key === 'sn1'));
  console.log('PASS: pluggable FX + CG + AMB DSL');

  // 2b1. BGM fade/loop/offset 与独立 CREDITS 指令 (WAIT_CREDITS -> finishCredits()) 测试
  const creditsDemo = parseScript(`
#! id=credits_demo
@bgm fin "hifuu_finale"
@credits c1 src="stories/parallel_world.credits.json" bgm="fin" vol=0.56
@start:
BGM fin vol=0.52 fade=4200 loop=1 offset=1.5
CREDITS c1
END
`);
  assert.strictEqual(creditsDemo.errors.length, 0, `Credits DSL errors: ${JSON.stringify(creditsDemo.errors)}`);
  const crRunner = new StoryRunner(creditsDemo);
  crRunner.proceed();
  const crEvs = crRunner.drainEvents();
  const bgmEv = crEvs.find(e => e.type === 'bgm');
  assert.ok(bgmEv && bgmEv.track === 'hifuu_finale' && bgmEv.vol === 0.52 && bgmEv.fade === 4200 && bgmEv.loop === true && bgmEv.offset === 1.5, 'BGM fade/loop/offset event mismatch');
  assert.strictEqual(crRunner.state, 'WAIT_CREDITS');
  assert.strictEqual(crRunner.pendingCredits.id, 'c1');
  assert.strictEqual(crRunner.pendingCredits.bgm, 'hifuu_finale');
  assert.strictEqual(crRunner.finishCredits(), 'END');
  console.log('PASS: BGM fade/loop/offset & standalone CREDITS WAIT_CREDITS flow');

  // 2b2. CHAR flip=0|1 解析、继承、重置、存档与非法值校验测试
  const flipDemo = parseScript(`
#! id=flip_demo
@speakers "旁白"
@scene s1 title="Test" world=A
@char renko_a name="莲子" world=A defaultSlot=left dir="img/vn/chars/renko_a"
@start:
SCENE s1
CHAR renko_a slot=left pose=idle expr=neutral flip=1
TEXT 0 "a"
CHAR renko_a slot=left pose=talk expr=serious
TEXT 0 "b"
CHAR renko_a slot=left pose=idle expr=smile flip=0
TEXT 0 "c"
CHAR renko_a slot=left pose=idle expr=soft flip=true
TEXT 0 "d"
CHAR_HIDE left
CHAR renko_a slot=left pose=idle expr=neutral
TEXT 0 "e"
END
`);
  assert.strictEqual(flipDemo.errors.length, 0, `flip demo parse errors: ${JSON.stringify(flipDemo.errors)}`);
  const fr = new StoryRunner(flipDemo);
  fr.proceed();
  assert.strictEqual(fr.slots.left.flip, true, 'flip=1 must set true');
  fr.advanceText();
  assert.strictEqual(fr.slots.left.flip, true, 'omitted flip must inherit true on same char/slot');
  const flipSnap = fr.serialize();
  const frClone = new StoryRunner(flipDemo);
  assert.strictEqual(frClone.deserialize(flipSnap), true);
  assert.strictEqual(frClone.slots.left.flip, true, 'deserialize must preserve flip=true');
  fr.advanceText();
  assert.strictEqual(fr.slots.left.flip, false, 'flip=0 must reset to false');
  fr.advanceText();
  assert.strictEqual(fr.slots.left.flip, true, 'flip=true must set true');
  fr.advanceText();
  assert.strictEqual(fr.slots.left.flip, false, 'CHAR_HIDE must clear inherited flip back to false');
  const badFlip = parseScript(`
#! id=bad_flip
@char renko_a name="莲子" world=A defaultSlot=left
@start:
CHAR renko_a slot=left pose=idle expr=neutral flip=sideways
END
`);
  assert.ok(badFlip.errors.length > 0, 'invalid flip=sideways must produce a parse error');
  console.log('PASS: CHAR flip=0|1 parsing, inheritance, reset, serialize & validation');

  // 2b3. AssetLoader LRU 淘汰回归测试（模拟 Chromium 对 src='' 触发 onerror）
  const loaderUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'engine', 'assetLoader.js')).href;
  const { AssetLoader } = await import(loaderUrl);
  const origImage = global.Image;
  global.Image = class FakeImage {
    constructor() { this.onload = null; this.onerror = null; this._src = ''; }
    get src() { return this._src; }
    set src(val) {
      this._src = val;
      if (val === '') {
        if (this.onerror) this.onerror();
      } else {
        queueMicrotask(() => { if (this.onload) this.onload(); });
      }
    }
    decode() { return Promise.resolve(); }
  };
  try {
    const loader = new AssetLoader(2);
    assert.strictEqual(await loader.load('a.png'), 'a.png');
    assert.strictEqual(await loader.load('b.png'), 'b.png');
    assert.strictEqual(await loader.load('c.png'), 'c.png'); // evicts a.png
    assert.strictEqual(loader.probeCache.get('a.png'), true, 'evicting a.png must NOT poison probeCache to false');
    assert.strictEqual(await loader.resolveFirst(['a.png', 'a.webp']), 'a.png', 'reloading evicted a.png must NOT fall back to .webp');
    console.log('PASS: AssetLoader LRU eviction does not poison probeCache');
  } finally {
    global.Image = origImage;
  }

  // 2b4. Kizuna prop_delta 事件与说话人侧锚定 slot 校验
  const deltaDemo = parseScript(`
#! id=delta_demo
@speakers "旁白" "莲子"
@props bond "羁绊" 0 100 40
@char renko_a name="莲子" world=A defaultSlot=right dir="img/vn/chars/renko_a"
@start:
CHAR renko_a slot=right pose=idle expr=neutral flip=0
ADD bond 10
TEXT 1 "hi"
END
`);
  const dr = new StoryRunner(deltaDemo);
  dr.proceed();
  const dEvs = dr.drainEvents();
  const pd = dEvs.find(e => e.type === 'prop_delta');
  assert.ok(pd && pd.prop === 'bond' && pd.delta === 10 && pd.value === 50, 'ADD must emit prop_delta event');
  assert.strictEqual(dr.currentText.slot, 'right', 'currentText.slot must match active speaker slot');
  console.log('PASS: prop_delta Kizuna event & speaker slot docking');

  // 2c. 章节快速跳转测试（jumpToLabel）
  const rJump = new StoryRunner(compiled);
  assert.strictEqual(rJump.jumpToLabel('ch14', { flags: { saw_sketchbook: true }, props: { bond: 68 } }), true);
  rJump.proceed();
  assert.strictEqual(rJump.stage, 'ch14');
  assert.strictEqual(rJump.getProp('bond'), 68);
  assert.strictEqual(rJump.flags.saw_sketchbook, true);
  assert.strictEqual(rJump.jumpToLabel('no_such_chapter'), false);
  console.log('PASS: jumpToLabel quick-jump verified');

  // 3. 路线 1：E-TRUTH（遍历全部 16 章与全部 29 场景）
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
  pickBySubstring(r1, '左手');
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
  pickBySubstring(r1, '它仍会自己回来');
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '3170');
  assert.strictEqual(r1.state, 'WAIT_DESKTOP');
  r1.returnFromDesktop({ met_b: true }, { desktop_clues: 4 });
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '玛艾露贝莉·赫恩');
  advanceUntilStop(r1, seen1);
  pickBySubstring(r1, '一起跨过晨光');
  advanceUntilStop(r1, seen1);

  assert.strictEqual(r1.state, 'ENDING');
  assert.strictEqual(r1.endingInfo.id, 'E-TRUTH');
  assert.strictEqual(r1.endingInfo.creditsId, 'truth_finale');
  assert.strictEqual(r1.endingInfo.creditsSrc, 'stories/parallel_world.credits.json');
  assert.strictEqual(r1.endingInfo.creditsBgm, 'hifuu_finale');
  assert.strictEqual(r1.currentBgm, 'hifuu_finale', 'Finale BGM must remain active entering E-TRUTH credits');
  assert.ok(r1.flags.b_epilogue_bright, 'High b_trust route should trigger b_epilogue_bright');
  assert.strictEqual(seen1.stages.size, 16, `Expected all 16 chapters, got ${[...seen1.stages].join(',')}`);
  assert.strictEqual(seen1.scenes.size, 29, `Expected all 29 scenes, got ${seen1.scenes.size}: ${[...seen1.scenes].join(',')}`);
  console.log('PASS: Route E-TRUTH (微光初遇) visited all 16 chapters & all 29 scenes');

  // 4. 路线 2：E-GOOD
  const r2 = new StoryRunner(compiled);
  r2.proceed();
  advanceUntilStop(r2);
  r2.exitExplore();
  advanceUntilStop(r2);
  pickBySubstring(r2, '找回来');
  advanceUntilStop(r2);
  pickBySubstring(r2, '左手');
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
  pickBySubstring(r2, '一起跨过晨光');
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
  pickBySubstring(r3, '不要放弃');
  advanceUntilStop(r3);
  r3.clickHotspot('hs_med');
  advanceUntilStop(r3);
  r3.exitExplore();
  advanceUntilStop(r3);
  pickBySubstring(r3, '合上记录本');
  advanceUntilStop(r3);
  pickBySubstring(r3, '记录本里吧');
  advanceUntilStop(r3);
  pickBySubstring(r3, '前往莲台野');
  advanceUntilStop(r3);
  pickBySubstring(r3, '保持空白');
  advanceUntilStop(r3);
  pickBySubstring(r3, '一起跨过晨光');
  advanceUntilStop(r3);
  assert.strictEqual(r3.state, 'ENDING');
  assert.strictEqual(r3.endingInfo.id, 'E-NORMAL');
  console.log('PASS: Route E-NORMAL');

  // 6. 路线 4A/4B：E-STAY-PACT（高信赖+决意）与 E-STAY（低信赖）
  const r4p = new StoryRunner(compiled);
  r4p.jumpToLabel('ch15', { flags: { saw_sketchbook: true }, props: { bond: 60, resolve: 58, b_trust: 56 } });
  r4p.proceed();
  advanceUntilStop(r4p);
  pickBySubstring(r4p, '由我过去');
  advanceUntilStop(r4p);
  assert.strictEqual(r4p.state, 'ENDING');
  assert.strictEqual(r4p.endingInfo.id, 'E-STAY-PACT');
  console.log('PASS: Route E-STAY-PACT (双镜之约)');

  const r4 = new StoryRunner(compiled);
  r4.jumpToLabel('ch15', { flags: { saw_sketchbook: true }, props: { bond: 60, resolve: 30, b_trust: 20 } });
  r4.proceed();
  advanceUntilStop(r4);
  pickBySubstring(r4, '由我过去');
  advanceUntilStop(r4);
  assert.strictEqual(r4.state, 'ENDING');
  assert.strictEqual(r4.endingInfo.id, 'E-STAY');
  assert.strictEqual(r4.currentScene, 'kyoto_street_b');
  console.log('PASS: Route E-STAY');

  // 6c. 路线 5：E-FADE（仪式窗口选择静坐至天亮）
  const r5 = new StoryRunner(compiled);
  r5.jumpToLabel('ch15', { flags: { saw_sketchbook: true }, props: { bond: 60 } });
  r5.proceed();
  advanceUntilStop(r5);
  pickBySubstring(r5, '归返仪式');
  assert.strictEqual(r5.state, 'WAIT_DESKTOP');
  r5.returnFromDesktop({ ritual_choice_leave: true }, { desktop_clues: 1 });
  advanceUntilStop(r5);
  assert.strictEqual(r5.state, 'ENDING');
  assert.strictEqual(r5.endingInfo.id, 'E-FADE');
  console.log('PASS: Route E-FADE (天亮之后)');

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
    // owner 双视角数据结构与状态隔离校验
    const ownerDefault = await cli.state();
    assert.strictEqual(ownerDefault.world.owner.id, 'renko', 'Default owner must be renko');
    assert.strictEqual(ownerDefault.world.owner.computerName, 'USAMI-PC');
    await cli.act('log.add', { text: 'renko-only-entry', conf: 'unknown' });
    const switchedUsami = await cli.act('desktop.setOwner', { owner: 'usami' });
    assert.strictEqual(switchedUsami.ok, true);
    assert.strictEqual(switchedUsami.world.owner.id, 'usami');
    assert.strictEqual(switchedUsami.world.owner.computerName, 'KYODAI-PHYS-04');
    assert.strictEqual(switchedUsami.state.day, 0, 'usami desktop day must be isolated from renko');
    assert.strictEqual(switchedUsami.state.logs.length, 0, 'usami desktop logs must be isolated from renko');
    assert.ok(switchedUsami.world.files.some(f => f.id === 'usami_memo_00'), 'usami starter file missing');
    await cli.act('log.add', { text: 'usami-only-entry', conf: 'known' });
    const backRenko = await cli.act('desktop.setOwner', { owner: 'renko' });
    assert.strictEqual(backRenko.world.owner.id, 'renko');
    assert.strictEqual(backRenko.state.day, 5, 'renko day must be preserved after switching back');
    assert.ok(backRenko.state.logs.some(l => l.text === 'renko-only-entry'));
    assert.ok(!backRenko.state.logs.some(l => l.text === 'usami-only-entry'));
    assert.strictEqual((await cli.act('vn.reset', { resetDesktop: false })).ok, true);
    assert.strictEqual((await cli.act('vn.load', { slot: 'auto' })).result.snapshot, null);
    for (const p of ['/audio/amb/train_rail.mp3', '/audio/sfx/train_tunnel.mp3', '/audio/bgm/hifuu_finale.mp3']) {
      const fullRes = await fetch(`${BASE}${p}`);
      assert.strictEqual(fullRes.status, 200, `Expected HTTP 200 for ${p}, got ${fullRes.status}`);
      const rangeRes = await fetch(`${BASE}${p}`, { headers: { Range: 'bytes=0-99' } });
      assert.strictEqual(rangeRes.status, 206, `Expected HTTP 206 Range for ${p}, got ${rangeRes.status}`);
      assert.strictEqual((await rangeRes.arrayBuffer()).byteLength, 100);
    }
    const manifestRes = await fetch(`${BASE}/stories/parallel_world.credits.json`);
    assert.strictEqual(manifestRes.status, 200, `Expected HTTP 200 for credits manifest, got ${manifestRes.status}`);
    const manifestBody = await manifestRes.json();
    assert.strictEqual(manifestBody.id, 'truth_finale');
    console.log('PASS: server vn.save/vn.load/vn.syncDesktop/vn.reset API + audio Range 206');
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
