'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const PORT = 3999;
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
    },
    async page(url) {
      const res = await fetch(`${BASE}/api/page?url=${encodeURIComponent(url)}`, {
        headers: cookie ? { cookie } : {}
      });
      grab(res);
      return res.json();
    }
  };
}

async function run() {
  await new Promise(resolve => server.listen(PORT, '127.0.0.1', resolve));
  try {
    // 1. 静态资源 & Range 检查
    const bgmRes = await fetch(`${BASE}/audio/bgm/gymnopedie1.mp3`, {
      headers: { Range: 'bytes=0-99' }
    });
    assert.strictEqual(bgmRes.status, 206, `Expected 206 for Range request, got ${bgmRes.status}`);
    const bgmBuf = Buffer.from(await bgmRes.arrayBuffer());
    assert.strictEqual(bgmBuf.length, 100, `Expected 100 bytes, got ${bgmBuf.length}`);
    console.log('PASS: static Range 206 (100 bytes)');

    const imgChecks = [
      '/img/gen/room_chairs.jpg',
      '/img/gen/room_chairs_single.jpg',
      '/img/gen/sketch.jpg',
      '/img/gen/bike_hand_d10.jpg',
      '/img/gen/bike_hand_d12.jpg'
    ];
    for (const p of imgChecks) {
      const r = await fetch(`${BASE}${p}`);
      assert.strictEqual(r.status, 200, `Missing image ${p}: ${r.status}`);
    }
    console.log('PASS: all 5 upgraded images HTTP 200');

    const fontRes = await fetch(`${BASE}/fonts/lxgw/style.css`);
    if (fontRes.status === 200) {
      console.log('PASS: font style.css HTTP 200');
    } else {
      const alt = await fetch(`${BASE}/fonts/lxgw/lxgwwenkaiscreen.css`);
      assert.strictEqual(alt.status, 200, `Font CSS missing (style.css=${fontRes.status}, alt=${alt.status})`);
      console.log('PASS: font lxgwwenkaiscreen.css HTTP 200');
    }

    // 2. 路线 A：E-TRUTH 全流程
    const a = makeClient();
    await a.state();
    for (let d = 1; d <= 13; d++) {
      const j = await a.act('day.advance');
      assert.strictEqual(j.ok, true);
      assert.strictEqual(j.world.day, d);
      assert.strictEqual(j.world.im.segments.length, d, `day ${d} IM segments mismatch`);
      if (d === 2) {
        const s = await a.act('im.send', { text: '测试留言', t: '21:10' });
        assert.strictEqual(s.result.status, 'pending', 'day 2 im.send should be pending');
      }
      if (d === 6) {
        assert.strictEqual(j.world.im.drift.avatarGrey, true, 'day 6 avatarGrey');
        assert.strictEqual(j.world.im.drift.listed, true, 'day 6 listed');
      }
      if (d === 9) {
        assert.strictEqual(j.world.im.drift.listed, false, 'day 9 unlisted');
        assert.strictEqual(j.world.im.drift.faded, true, 'day 9 faded');
      }
      if (d === 10) {
        const s = await a.act('im.send', { text: '你还在吗', t: '02:00' });
        assert.strictEqual(s.result.status, 'rejected', 'day 10 im.send should be rejected');
      }
      if (d === 12) {
        assert.strictEqual(j.world.im.drift.nameBlank, true, 'day 12 nameBlank');
        const rn = await a.act('im.rename', { alias: '梅莉' });
        assert.strictEqual(rn.world.im.drift.nameBlank, false, 'renamed today clears nameBlank');
        assert.strictEqual(rn.world.im.alias, '梅莉');
      }
      if (d === 13) {
        assert.strictEqual(j.world.im.drift.nameBlank, true, 'day 13 nameBlank resets');
      }
    }

    // 2b. 邮件发件路由校验：发给妈妈不误退信，发给梅莉正常退信，且两者均有已发送备份
    const mailMom = await a.act('mail.send', { to: 'usami.m@nifty.example', subject: 'Re: 寒假', body: '按时吃饭的。' });
    assert.strictEqual(mailMom.result.bounced, false, 'mail to mom must NOT bounce');
    assert.strictEqual(mailMom.result.delivered, true, 'mail to mom should report delivered');
    assert.ok(mailMom.world.mails.some(m => m.kind === 'sent' && m.to === 'usami.m@nifty.example'), 'sent copy to mom missing');
    const mailMerry = await a.act('mail.send', { to: 'merry@hifuu.example', subject: '测试退信', body: '你在哪。' });
    assert.strictEqual(mailMerry.result.bounced, true, 'mail to merry should bounce');
    assert.ok(mailMerry.world.mails.some(m => m.kind === 'sent' && m.to === 'merry@hifuu.example'), 'sent copy to merry missing');
    console.log('PASS: mail.send routing (mom delivered, merry bounced, sent folder populated)');

    const st13 = await a.state();
    // 测量 13 张刻痕
    const notchFiles = st13.world.files.filter(f => f.content && f.content.kind === 'notch');
    assert.strictEqual(notchFiles.length, 13, `Expected 13 notch files, got ${notchFiles.length}`);
    for (const nf of notchFiles) {
      const m = await a.act('measure', { id: nf.id, d: nf.content.notchB - nf.content.notchA });
      assert.strictEqual(m.ok, true, `measure ${nf.id} failed`);
    }
    // 读 3 封退信
    const bounces = st13.world.mails.filter(m => m.kind === 'bounce');
    for (const b of bounces) await a.act('mail.read', { id: b.id });
    // 其余标志位
    await a.act('flag', { key: 'ev_rec' });
    await a.act('flag', { key: 'ev_sketch' });
    await a.act('flag', { key: 'read_blank' });
    await a.page('http://localhost:3170/');
    await a.page('http://localhost:3170/p2.html');
    await a.page('http://www.kyoto-u.ac.jp/~rendaino/meibo');

    await a.act('ritual.hat');
    await a.act('ritual.name', { name: '玛艾露贝莉·赫恩' });
    await a.act('ritual.hold', { ms: 3300 });
    const finA = await a.act('ritual.finish');
    assert.strictEqual(finA.ok, true);
    assert.strictEqual(finA.result.ending.id, 'E-TRUTH', `Expected E-TRUTH, got ${finA.result.ending.id}`);
    const lastIm = finA.world.im.segments[finA.world.im.segments.length - 1];
    assert.strictEqual(lastIm.lines[0][0], '09:03', 'Expected 09:03 epilogue IM');
    assert.strictEqual(lastIm.lines[1][0], '09:04', 'Expected 09:04 epilogue IM');
    assert.strictEqual(finA.world.im.sent[0].status, 'read', 'Expected sent IM status=read in E-TRUTH');
    console.log('PASS: Route A (E-TRUTH + IM drift + 09:03/09:04 + status=read)');

    // 3. 路线 B：E-BAD
    await a.act('reset');
    for (let d = 1; d <= 13; d++) await a.act('day.advance');
    const finB = await a.act('ritual.finish');
    assert.strictEqual(finB.result.ending.id, 'E-BAD', `Expected E-BAD, got ${finB.result.ending.id}`);
    assert.strictEqual(finB.world.im.empty, true, 'E-BAD IM should be empty');
    console.log('PASS: Route B (E-BAD + empty IM)');

    // 4. 路线 C：E-NORMAL
    await a.act('reset');
    for (let d = 1; d <= 13; d++) await a.act('day.advance');
    await a.act('ritual.hat');
    await a.act('ritual.name', { name: '梅莉' });
    await a.act('ritual.hold', { ms: 3300 });
    const finC = await a.act('ritual.finish');
    assert.strictEqual(finC.result.ending.id, 'E-NORMAL', `Expected E-NORMAL, got ${finC.result.ending.id}`);
    assert.strictEqual(finC.world.im.segments[finC.world.im.segments.length - 1].lines[0][0], '07:30');
    console.log('PASS: Route C (E-NORMAL + 07:30 epilogue IM)');

    console.log('ALL SMOKE CHECKS PASSED');
  } finally {
    server.close();
    const saveDir = path.join(__dirname, '..', 'data', 'saves');
    for (const sid of createdSids) {
      const f = path.join(saveDir, `${sid}.json`);
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }
}

run().catch(err => {
  console.error('SMOKE FAILED:', err);
  process.exit(1);
});
