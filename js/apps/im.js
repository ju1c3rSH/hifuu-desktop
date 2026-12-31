/* 秘封通信（IM）—— 倒序逐日恢复的聊天记录 + 莲子视角状态提示与快捷留言草稿 */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { audio } from '../ui/audio.js';

const MERRY_AVATAR_SVG = `
<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  <rect width="48" height="48" rx="6" fill="#e7ddf2"/>
  <ellipse cx="24" cy="27" rx="16" ry="7.5" fill="#fffdf6" stroke="#c3b9d0" stroke-width="1.4"/>
  <path d="M14 25c0-7.5 3.6-12.5 10-12.5s10 5 10 12.5" fill="#fffef9" stroke="#c3b9d0" stroke-width="1.3"/>
  <path d="M14.4 23.2c2.5-1.2 5.7-1.8 9.6-1.8s7.1.6 9.6 1.8" stroke="#cbb0a6" stroke-width="2.4" fill="none"/>
  <path d="M31.5 22c2 .5 3 1.4 2.7 2.8-.2 1.1-1.5 1.5-2.8 1.3" fill="#c7a99f"/>
  <path d="M13 42c1.8-6.5 6-9.5 11-9.5s9.2 3 11 9.5" fill="#9c86b5" opacity=".7"/>
</svg>`;

const DAY_DRAFTS = {
  1: ['你在哪？看见回我一句。', '昨天的信退回来了，是不是邮箱出问题了？'],
  2: ['我把石室照片导进电脑了，正在量刻痕。', '秋祭那段录音我又听了一遍。'],
  3: ['我好像梦见了一间没见过的白屋子。', '高雄那边今天去看了，石壁平得像从来没裂过。'],
  4: ['部室那把椅子今天没人挪了。', '抽屉里只剩一圈帽子的灰印。'],
  5: ['妈来信问你的名字，我还没想好怎么回。', '《燕石博物志》卷一突然出现在电脑里了。'],
  6: ['刚才看照片的时候，闪出来一页素描。', '你当时贴的那张海报，我拍下来了。'],
  7: ['我本机 3170 端口多出了一个页面，语气像极了我自己。', 'ping 本机延迟恒定 3.17ms，这不合理。'],
  8: ['十三个间距值全量完了，外推结果是 12/14 03:17。', '我真希望这次是我算错了。'],
  9: ['联系人里怎么找不到你了？', '回收站里多了三个我没删过的文件。'],
  10: ['我查了蓮台野和六道珍皇寺。', '哲学之道那张照片里，你的手变淡了。'],
  11: ['卷四有三百页空白，但紫外灯底下有字。', '登记要写全名。我记得你的全名。'],
  12: ['妈又问你的名字，我在回复框里打不出来……', '明天我带帽子去六道珍皇寺。'],
  13: ['十八点零二分。梅莉，你还在吗？', '03:17，在石碑那边等我。']
};

const EP_DRAFTS = [
  '到家就好。……我没报错，只是没看表。',
  '下次阴天，我看着你报时。'
];

export const imApp = {
  id: 'im',
  title: '秘封通信',
  icon: 'im',
  w: 820,
  h: 560,

  mount(body, arg, win) {
    let revealTimer = null;
    let revealingDay = null;
    let revealedCount = 0;
    let editingAlias = false;

    body.innerHTML = `
      <div class="im-body">
        <div class="im-side">
          <div class="im-side-head">联系人</div>
          <div class="im-contacts"></div>
        </div>
        <div class="im-main">
          <div class="im-top"></div>
          <div class="im-mode-bar"></div>
          <div class="im-recover hidden">正在从本地缓存恢复记录…</div>
          <div class="im-stream"></div>
          <div class="im-drafts"></div>
          <div class="im-composer">
            <input class="im-input" type="text" maxlength="200" placeholder="输入消息，按 Enter 发送">
            <button class="xpbtn" data-a="send">发送消息</button>
          </div>
        </div>
      </div>
      <div class="statusbar"><div class="st">秘封通信 v1.0</div><div style="margin-left:auto" class="im-net">离线</div></div>`;

    const contactsEl = body.querySelector('.im-contacts');
    const topEl = body.querySelector('.im-top');
    const modeBarEl = body.querySelector('.im-mode-bar');
    const recoverEl = body.querySelector('.im-recover');
    const streamEl = body.querySelector('.im-stream');
    const draftsEl = body.querySelector('.im-drafts');
    const inputEl = body.querySelector('.im-input');
    const sendBtn = body.querySelector('[data-a="send"]');
    const stEl = body.querySelector('.st');
    const netEl = body.querySelector('.im-net');

    const fogActive = () => {
      const fogEl = document.getElementById('fog');
      return !!(fogEl && fogEl.classList.contains('on'));
    };

    function merryLabel(im) {
      if (fogActive()) return '＿＿＿';
      if (im.drift.nameBlank) return '＿＿＿';
      return im.alias || im.contacts.m.name;
    }

    function openRenamePrompt(im) {
      if (!im.drift.nameBlank && !im.alias) return;
      if (editingAlias) return;
      editingAlias = true;
      const box = document.createElement('div');
      box.className = 'im-top-rename-row';
      box.innerHTML = `
        <input class="im-rename-inp" maxlength="20" placeholder="输入联系人名称" value="${escapeHtml(im.alias || '')}">
        <button type="button" class="xpbtn" data-r="ok">保存</button>
        <button type="button" class="xpbtn" data-r="cancel">取消</button>`;
      const target = topEl.querySelector('#im-top-info');
      if (target) {
        target.innerHTML = '';
        target.appendChild(box);
      } else {
        editingAlias = false;
        return;
      }
      const inp = box.querySelector('input');
      setTimeout(() => inp.focus(), 20);

      const close = () => { editingAlias = false; render(); };
      const submit = async () => {
        const val = inp.value.trim();
        editingAlias = false;
        await store.act('im.rename', { alias: val });
        render();
      };
      box.querySelector('[data-r="ok"]').addEventListener('click', e => { e.stopPropagation(); submit(); });
      box.querySelector('[data-r="cancel"]').addEventListener('click', e => { e.stopPropagation(); close(); });
      inp.addEventListener('click', e => e.stopPropagation());
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') submit();
        if (e.key === 'Escape') close();
      });
    }

    function startReveal(seg) {
      if (revealingDay === seg.day) return;
      clearTimeout(revealTimer);
      revealingDay = seg.day;
      revealedCount = 0;
      recoverEl.classList.remove('hidden');

      const step = () => {
        if (win.closed) return;
        revealedCount++;
        renderStream(false);
        audio.play('select');
        if (revealedCount < seg.lines.length) {
          revealTimer = setTimeout(step, 420);
        } else {
          revealTimer = null;
          revealingDay = null;
          recoverEl.classList.add('hidden');
          store.act('im.seen', { day: seg.day });
        }
      };
      revealTimer = setTimeout(step, 340);
    }

    function renderDrafts(im) {
      if (im.empty) {
        draftsEl.innerHTML = '';
        draftsEl.classList.add('hidden');
        return;
      }
      const isEp = !!(store.state && store.state.epilogueActive);
      const list = isEp ? EP_DRAFTS : (DAY_DRAFTS[store.day()] || []);
      if (!list.length) {
        draftsEl.innerHTML = '';
        draftsEl.classList.add('hidden');
        return;
      }
      draftsEl.classList.remove('hidden');
      const sentSet = new Set((im.sent || []).map(m => m.text));
      draftsEl.innerHTML = '<span class="im-draft-lb">想说的话：</span>' + list.map((txt, idx) => {
        const used = sentSet.has(txt);
        return `<button class="im-draft${used ? ' used' : ''}" data-d="${idx}" title="${used ? '已发送过' : '点击填入输入框'}">${escapeHtml(txt)}${used ? ' · 已留' : ''}</button>`;
      }).join('');
      draftsEl.querySelectorAll('.im-draft').forEach(btn => {
        btn.addEventListener('click', () => {
          inputEl.value = list[+btn.dataset.d];
          inputEl.focus();
        });
      });
    }

    function renderStream(autoScroll = true) {
      const im = store.world && store.world.im;
      if (!im) return;

      const labelM = merryLabel(im);
      const segs = im.segments || [];
      const sent = im.sent || [];

      if (im.empty) {
        streamEl.innerHTML = '<div class="im-empty">联系人：0<br><span class="small">没有可显示的会话记录。</span></div>';
        return;
      }

      const htmlParts = [];
      for (const seg of segs) {
        htmlParts.push(`<div class="im-sep"><span>${escapeHtml(seg.date)}${seg.epilogue ? ' · 新消息' : ' · 本地历史'}</span></div>`);
        const limit = (revealingDay === seg.day) ? revealedCount : seg.lines.length;
        for (let i = 0; i < Math.min(limit, seg.lines.length); i++) {
          const [t, who, text] = seg.lines[i];
          const isMe = who === 'r';
          const sender = isMe ? (store.owner().imSelfName || '莲子') : labelM;
          const fadedCls = (!isMe && im.drift.faded && !seg.epilogue) ? ' faded' : '';
          const canRename = !isMe && (im.drift.nameBlank || !!im.alias);
          htmlParts.push(`
            <div class="im-msg ${isMe ? 'me' : 'her'}${fadedCls}${seg.epilogue ? ' ep' : ''}">
              <div class="im-meta">
                <span class="im-sender${canRename ? ' renameable' : ''}" data-rename="${canRename ? '1' : ''}" title="${canRename ? '单击重命名联系人' : ''}">${escapeHtml(sender)}</span>
                <span class="im-time">${escapeHtml(t)}</span>
              </div>
              <div class="im-bubble">${escapeHtml(text)}</div>
            </div>`);
        }
      }

      if (sent.length) {
        htmlParts.push('<div class="im-sep"><span>你留下的话</span></div>');
        for (const m of sent) {
          const statusText = m.status === 'read' ? '已读' : (m.status === 'delivered' ? '已送达' : '未送达');
          const sysText = m.status === 'rejected'
            ? '消息未能送达：对方不在您的联系人列表中。'
            : (m.status === 'pending' ? '对方离线。消息将在其上线后送达。' : '');
          htmlParts.push(`
            <div class="im-msg me sent-${escapeHtml(m.status)}">
              <div class="im-meta">
                <span class="im-sender">${escapeHtml(store.owner().imSelfName || '莲子')}</span>
                <span class="im-time">${escapeHtml(m.date)} ${escapeHtml(m.t)}</span>
              </div>
              <div class="im-bubble">${escapeHtml(m.text)}</div>
              <div class="im-state">${m.status === 'pending' ? '◷ ' : (m.status === 'rejected' ? '✕ ' : '✓ ')}${statusText}</div>
            </div>
            ${sysText ? `<div class="im-sys">${escapeHtml(sysText)}</div>` : ''}`);
        }
      }

      if (revealingDay != null) {
        htmlParts.push(`
          <div class="im-skel-msg" aria-hidden="true">
            <span class="app-skeleton app-skeleton--xp im-skel-meta"></span>
            <span class="app-skeleton app-skeleton--xp im-skel-bubble"></span>
          </div>`);
      }

      streamEl.innerHTML = htmlParts.join('');
      streamEl.querySelectorAll('[data-rename="1"]').forEach(el => {
        el.addEventListener('click', () => openRenamePrompt(im));
        el.addEventListener('contextmenu', e => { e.preventDefault(); openRenamePrompt(im); });
      });

      if (autoScroll) streamEl.scrollTop = streamEl.scrollHeight;
    }

    function render() {
      const im = store.world && store.world.im;
      if (!im) return;

      const labelM = merryLabel(im);
      const isEp = !!(store.state && store.state.epilogueActive);
      const greyCls = im.drift.avatarGrey ? ' grey' : '';

      if (im.empty) {
        contactsEl.innerHTML = '<div class="im-no-contact">联系人：0</div>';
        topEl.innerHTML = '<div class="im-top-title">没有选中的联系人</div>';
        modeBarEl.textContent = '本地记录已清空。';
        modeBarEl.className = 'im-mode-bar warn';
        inputEl.disabled = true;
        sendBtn.disabled = true;
        recoverEl.classList.add('hidden');
        netEl.textContent = '无联系人';
        renderDrafts(im);
        renderStream();
        stEl.textContent = '联系人：0';
        return;
      }

      inputEl.disabled = false;
      sendBtn.disabled = false;

      if (isEp) {
        modeBarEl.textContent = '已重新连线 · 2026/12/14';
        modeBarEl.className = 'im-mode-bar ok';
        netEl.textContent = '在线';
      } else if (!im.drift.listed) {
        modeBarEl.textContent = '对方已不在联系人名录中，发送的消息会被拒收并留存在本机。';
        modeBarEl.className = 'im-mode-bar warn';
        netEl.textContent = '未登记联系人';
      } else {
        modeBarEl.textContent = '对方当前离线，发送的消息将在上线后送达。';
        modeBarEl.className = 'im-mode-bar';
        netEl.textContent = '离线';
      }

      if (!im.drift.listed) {
        contactsEl.innerHTML = '<div class="im-no-contact">联系人：0</div>';
        topEl.innerHTML = '<div class="im-top-title">历史记录（联系人已不存在）</div>';
      } else {
        const statusLine = isEp
          ? '刚刚在线 · 2026/12/14'
          : '离线 · 最后上线 2026/11/29 22:41';
        contactsEl.innerHTML = `
          <div class="im-contact active">
            <div class="im-avatar${greyCls}">${MERRY_AVATAR_SVG}</div>
            <div class="im-cinfo">
              <div class="im-cname">${escapeHtml(labelM)}</div>
              <div class="im-csub">${isEp ? '在线' : '离线'}</div>
            </div>
          </div>`;
        contactsEl.querySelector('.im-contact')?.addEventListener('click', () => inputEl.focus());
        const canRename = !!(im.drift.nameBlank || im.alias);
        topEl.innerHTML = `
          <div class="im-avatar sm${greyCls}">${MERRY_AVATAR_SVG}</div>
          <div class="im-top-info${canRename ? ' is-renameable' : ''}" id="im-top-info">
            <div class="im-top-title${canRename ? ' renameable' : ''}" id="im-top-name">${escapeHtml(labelM)}</div>
            <div class="im-top-sub">${escapeHtml(statusLine)}${im.drift.nameBlank ? ' · 点击填写名称' : ''}</div>
          </div>`;
        const topInfo = topEl.querySelector('#im-top-info');
        if (topInfo && canRename) {
          topInfo.addEventListener('click', () => openRenamePrompt(im));
          topInfo.addEventListener('contextmenu', e => { e.preventDefault(); openRenamePrompt(im); });
        }
      }

      const unreadNew = (im.segments || []).find(s => s.isNew && !s.seen);
      if (unreadNew && revealingDay !== unreadNew.day) {
        startReveal(unreadNew);
      } else if (!revealingDay) {
        recoverEl.classList.add('hidden');
      }

      const epSeg = (im.segments || []).find(s => s.epilogue && !s.seen);
      if (epSeg) {
        store.act('im.seen', { day: epSeg.day });
      }

      stEl.textContent = `已恢复 ${(im.segments || []).filter(s => !s.epilogue).length} 段本地记录`;
      renderDrafts(im);
      renderStream(true);
    }

    async function sendMsg() {
      const text = inputEl.value.trim();
      if (!text) return;
      inputEl.value = '';
      const t = (store.state.clock || '').slice(11, 16) || '00:00';
      await store.act('im.send', { text, t });
      audio.play('toggle');
      render();
    }

    sendBtn.addEventListener('click', sendMsg);
    inputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMsg();
      }
    });

    win.onDestroy(store.on('update', () => { if (!win.closed) render(); }));
    win.onDestroy(store.on('fog', () => { if (!win.closed) render(); }));
    win.onDestroy(() => clearTimeout(revealTimer));

    render();
  }
};
