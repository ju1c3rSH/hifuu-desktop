/* 邮件（Outlook Express 风格，修复真实发件路由、回复地址提取与莲子草稿引导） */
import { store } from '../core/store.js';
import { escapeHtml } from '../core/vfs.js';
import { icon } from '../ui/icons.js';
import { overlays } from '../ui/overlays.js';

function extractEmail(str) {
  const m = /<([^>]+)>/.exec(String(str || ''));
  if (m) return m[1].trim();
  const s = String(str || '').trim();
  return s.includes('@') ? s : '';
}

function quickDraftsForMail(replyTo, toAddr) {
  if (replyTo && replyTo.id === 'm03') {
    return ['寒假大概不回去了，京都最近降温，我按时吃饭的。'];
  }
  if (replyTo && replyTo.id === 'm08') {
    return ['系统大概出错了。另一个成员的名字我晚点补交。'];
  }
  if (replyTo && replyTo.draftDeleted) {
    return [];
  }
  if (/merry|hifuu\.example/i.test(toAddr)) {
    return ['你回去了吗？看见回一句就好。', '高雄末班车 20:40，我坐上了。你不在车上。'];
  }
  return [];
}

export const mailApp = {
  id: 'mail',
  title: '收件箱 - Outlook Express',
  icon: 'mail',
  w: 820,
  h: 530,

  mount(body, arg, win) {
    let folder = 'in';
    let cur = null;
    let composing = false;

    body.innerHTML = `
      <div class="toolbar">
        <button class="tbtn2" data-a="new"><img src="${icon('mail')}" width="16" height="16" alt="">写邮件</button>
        <button class="tbtn2" data-a="reply" disabled>回复发件人</button>
        <button class="tbtn2" data-a="forward" disabled>转发邮件</button>
        <div class="tsep"></div>
        <button class="tbtn2" data-a="refresh">查收新邮件</button>
      </div>
      <div class="ml-body">
        <div class="ml-folders"></div>
        <div class="ml-list"></div>
        <div class="ml-view"><div style="padding:20px" class="small">未选择邮件</div></div>
      </div>
      <div class="statusbar"><div class="st">账户：${escapeHtml(store.owner().email)}</div><div style="margin-left:auto" data-s="count"></div></div>`;

    const foldersEl = body.querySelector('.ml-folders');
    const listEl = body.querySelector('.ml-list');
    const viewEl = body.querySelector('.ml-view');
    const countEl = body.querySelector('[data-s="count"]');
    const replyBtn = body.querySelector('[data-a="reply"]');
    const fwdBtn = body.querySelector('[data-a="forward"]');

    function allMails() {
      return (store.world && store.world.mails) || [];
    }

    function mails() {
      const all = allMails();
      if (folder === 'in') return all.filter(m => m.kind !== 'sent');
      if (folder === 'sent') return all.filter(m => m.kind === 'sent');
      return [];
    }

    function syncActionBtns() {
      replyBtn.disabled = !cur;
      fwdBtn.disabled = !cur;
    }

    function renderFolders() {
      const all = allMails();
      const nIn = all.filter(m => m.kind !== 'sent' && !m.read).length;
      const nSent = all.filter(m => m.kind === 'sent').length;
      const data = [
        { id: 'in', name: '收件箱', icon: 'mail', n: nIn, warn: true },
        { id: 'sent', name: '已发送邮件', icon: 'mail', n: nSent, warn: false },
        { id: 'trash', name: '已删除邮件', icon: 'recycle', n: 0, warn: false }
      ];
      foldersEl.innerHTML = data.map(d =>
        `<div class="ml-folder ${folder === d.id ? 'on' : ''}" data-f="${d.id}">
           <img src="${icon(d.icon)}" width="16" height="16" alt=""><span>${escapeHtml(d.name)}</span>${d.n ? `<span class="n${d.warn ? '' : ' muted'}">(${d.n})</span>` : ''}
         </div>`).join('');
      foldersEl.querySelectorAll('[data-f]').forEach(el => {
        el.addEventListener('click', () => {
          folder = el.dataset.f;
          cur = null;
          composing = false;
          syncActionBtns();
          viewEl.innerHTML = '<div style="padding:20px" class="small">未选择邮件</div>';
          render();
        });
      });
    }

    function renderList() {
      const ms = mails();
      listEl.innerHTML = ms.length ? '' : '<div class="empty-hint">该文件夹中没有邮件。</div>';
      ms.forEach(m => {
        const el = document.createElement('div');
        el.className = 'ml-row' + (m.read ? '' : ' unread') + (cur && cur.id === m.id ? ' on' : '');
        const label = folder === 'sent'
          ? ('收件人：' + (m.to || '').replace(/<.*>/, '').trim())
          : (m.from || '').replace(/<.*>/, '').trim();
        el.innerHTML = `<div class="s"></div><div class="f"><span></span><span></span></div>`;
        el.querySelector('.s').textContent = m.subject || '(无主题)';
        const spans = el.querySelectorAll('.f span');
        spans[0].textContent = label;
        spans[1].textContent = (m.date || '').slice(5);
        el.setAttribute('tabindex', '0');
        el.addEventListener('click', () => open(m));
        el.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open(m);
          }
        });
        listEl.appendChild(el);
      });
    }

    async function open(m) {
      composing = false;
      cur = m;
      syncActionBtns();
      viewEl.innerHTML = `<div class="ml-head">
          <div class="subj">${escapeHtml(m.subject || '(无主题)')}</div>
          <div class="row"><b>发件人</b><span>${escapeHtml(m.from || '')}</span></div>
          <div class="row"><b>收件人</b><span>${escapeHtml(m.to || '')}</span></div>
          <div class="row"><b>日期</b><span>${escapeHtml(m.date || '')}</span></div>
        </div>
        <div class="ml-text">${escapeHtml(m.body || '')}</div>`;
      if (!m.read) await store.act('mail.read', { id: m.id });
      renderFolders();
      renderList();
    }

    function render() {
      renderFolders();
      renderList();
      syncActionBtns();
      const ms = mails();
      const unread = allMails().filter(m => m.kind !== 'sent' && !m.read).length;
      countEl.textContent = `${ms.length} 封邮件` + (folder === 'in' ? `，${ms.filter(m => !m.read).length} 封未读` : '');
      win.title.textContent = (unread ? `收件箱 (${unread})` : '收件箱') + ' - Outlook Express';
    }

    function compose(replyTo, isForward = false) {
      composing = true;
      const isNamingBlock = !!(replyTo && !isForward && replyTo.draftDeleted);
      let defaultTo = '';
      if (isForward) {
        defaultTo = '';
      } else if (replyTo) {
        if (replyTo.kind === 'bounce') defaultTo = 'merry@hifuu.example';
        else defaultTo = extractEmail(replyTo.from) || '';
      } else {
        defaultTo = store.world.autocompleteMerry ? 'merry@hifuu.example' : '';
      }

      const defaultSubj = replyTo
        ? ((isForward ? 'Fwd: ' : 'Re: ') + (replyTo.subject || ''))
        : '';

      const drafts = isForward ? [] : quickDraftsForMail(replyTo, defaultTo);
      const pane = document.createElement('div');
      pane.className = 'ml-compose-inline';
      pane.innerHTML = `
        <div class="cmp-title">
          <span>${isForward ? '转发邮件' : (replyTo ? '回复发件人' : '写新邮件')}</span>
          <button type="button" class="xpbtn" data-a="close">放弃并返回</button>
        </div>
        <div class="cmp-row"><label>收件人</label><input class="to" value="${escapeHtml(defaultTo)}" placeholder="例如 merry@hifuu.example"></div>
        <div class="cmp-row"><label>主题</label><input class="subj" value="${escapeHtml(defaultSubj)}"></div>
        ${drafts.length ? `<div class="cmp-drafts"><span>快捷填入：</span>${drafts.map((d, i) => `<button type="button" class="cmp-chip" data-d="${i}">${escapeHtml(d)}</button>`).join('')}</div>` : ''}
        <textarea class="body" placeholder="${isNamingBlock ? '输入那个名字…' : '输入邮件正文'}"></textarea>
        <div class="cmp-foot">
          <button type="button" class="xpbtn" data-a="send">发送邮件</button>
          <span class="small block-hint" data-s="auto"></span>
        </div>`;
      viewEl.innerHTML = '';
      viewEl.appendChild(pane);

      const to = pane.querySelector('.to');
      const subj = pane.querySelector('.subj');
      const ta = pane.querySelector('.body');
      const autoEl = pane.querySelector('[data-s="auto"]');

      pane.querySelectorAll('.cmp-chip').forEach(ch => {
        ch.addEventListener('click', () => {
          ta.value = drafts[+ch.dataset.d];
          ta.focus();
        });
      });

      if (isForward && replyTo) {
        ta.value = `\n\n--- 转发邮件 ---\n${replyTo.body || ''}`;
      }

      if (isNamingBlock) {
        ta.value = replyTo.draft || '玛艾露';
        let blockTimer = null;
        ta.addEventListener('input', () => {
          if (ta.value.length > 3) {
            clearTimeout(blockTimer);
            blockTimer = setTimeout(() => {
              ta.value = replyTo.draft || '玛艾露';
              autoEl.textContent = '输入中断：第 4 字未能落键';
            }, 260);
          }
        });
      }

      to.addEventListener('input', () => {
        if (!store.world.autocompleteMerry) {
          if (!isNamingBlock) autoEl.textContent = '';
          return;
        }
        const v = to.value;
        if (v.length >= 1 && v.length <= 11 && 'merry@hifuu.example'.startsWith(v.toLowerCase())) {
          autoEl.textContent = '自动完成：merry@hifuu.example';
        } else if (!isNamingBlock) {
          autoEl.textContent = '';
        }
      });

      to.addEventListener('blur', () => {
        if (store.world.autocompleteMerry && to.value && to.value.indexOf('@') < 0) {
          to.value = 'merry@hifuu.example';
        }
        if (!isNamingBlock) autoEl.textContent = '';
      });

      pane.querySelector('[data-a="close"]').addEventListener('click', () => {
        composing = false;
        if (cur) open(cur);
        else viewEl.innerHTML = '<div style="padding:20px" class="small">未选择邮件</div>';
      });
      pane.querySelector('[data-a="send"]').addEventListener('click', async () => {
        const toVal = to.value.trim();
        if (!toVal) {
          autoEl.textContent = '请先填写收件人地址。';
          to.focus();
          return;
        }
        const j = await store.act('mail.send', {
          to: toVal,
          subject: subj.value,
          body: ta.value,
          replyToId: replyTo ? replyTo.id : null
        });
        composing = false;
        const bounced = j.result && j.result.bounced;
        if (bounced) {
          folder = 'in';
          cur = null;
          viewEl.innerHTML = '<div style="padding:20px" class="small">邮件已发出，等待服务器回执…</div>';
          render();
          overlays.toast('邮件', '邮件已发出，等待服务器回执。');
          setTimeout(() => overlays.notify('新邮件', '1 封未送达报告', 'notify', { open: 'mail' }), 1400);
        } else {
          folder = 'sent';
          cur = null;
          viewEl.innerHTML = '<div style="padding:20px" class="small">邮件已发送并保存至「已发送邮件」。</div>';
          render();
          overlays.toast('邮件', '邮件已发送，保存在「已发送邮件」中。');
        }
      });

      setTimeout(() => (defaultTo ? ta : to).focus(), 20);
    }

    body.querySelector('[data-a="new"]').addEventListener('click', () => compose(null, false));
    replyBtn.addEventListener('click', () => cur && compose(cur, false));
    fwdBtn.addEventListener('click', () => cur && compose(cur, true));
    body.querySelector('[data-a="refresh"]').addEventListener('click', () => {
      render();
      overlays.toast('Outlook Express', '没有新邮件。');
    });

    win.onDestroy(store.on('update', () => { if (!win.closed) render(); }));
    render();
  }
};
