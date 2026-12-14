/* 邮件（Outlook Express 风格） */
(function () {
  HU.apps = HU.apps || {};

  HU.apps.mail = {
    id: 'mail',
    title: '收件箱 - Outlook Express',
    icon: 'mail',
    w: 800,
    h: 520,

    mount(body, arg, win) {
      let folder = 'in';
      let cur = null;

      body.innerHTML = `
        <div class="toolbar">
          <button class="tbtn2" data-a="new"><img src="${HU.icon('mail')}">新邮件</button>
          <button class="tbtn2" data-a="reply">回复</button>
          <button class="tbtn2" data-a="forward">转发</button>
          <div class="tsep"></div>
          <button class="tbtn2" data-a="refresh">发送/接收</button>
          <div class="tsep"></div>
          <span class="small" data-s="who"></span>
        </div>
        <div class="ml-body">
          <div class="ml-folders"></div>
          <div class="ml-list"></div>
          <div class="ml-view"><div style="padding:20px" class="small">选择一封邮件。</div></div>
        </div>
        <div class="statusbar"><div class="st">就绪</div><div style="margin-left:auto" data-s="count"></div></div>`;

      const foldersEl = body.querySelector('.ml-folders');
      const listEl = body.querySelector('.ml-list');
      const viewEl = body.querySelector('.ml-view');
      const countEl = body.querySelector('[data-s="count"]');

      function mails() {
        const all = HU.world.mails || [];
        if (folder === 'in') return all.filter(m => m.kind !== 'sent');
        if (folder === 'sent') return all.filter(m => m.kind === 'sent');
        return [];
      }

      function renderFolders() {
        const nIn = (HU.world.mails || []).filter(m => m.kind !== 'sent' && !m.read).length;
        const data = [
          { id: 'in', name: '收件箱', icon: 'mail', n: nIn },
          { id: 'sent', name: '已发送邮件', icon: 'mail', n: 0 },
          { id: 'trash', name: '已删除邮件', icon: 'recycle', n: 0 }
        ];
        foldersEl.innerHTML = data.map(d =>
          `<div class="ml-folder ${folder === d.id ? 'on' : ''}" data-f="${d.id}">
             <img src="${HU.icon(d.icon)}"><span>${d.name}</span>${d.n ? `<span class="n">(${d.n})</span>` : ''}
           </div>`).join('');
        foldersEl.querySelectorAll('[data-f]').forEach(el => {
          el.addEventListener('click', () => { folder = el.dataset.f; cur = null; render(); });
        });
      }

      function renderList() {
        const ms = mails();
        listEl.innerHTML = ms.length ? '' : '<div class="empty-hint">该文件夹中没有邮件。</div>';
        ms.forEach(m => {
          const el = document.createElement('div');
          el.className = 'ml-row' + (m.read ? '' : ' unread') + (cur && cur.id === m.id ? ' on' : '');
          const from = (m.from || '').replace(/<.*>/, '').trim();
          el.innerHTML = `<div class="s">${escapeHtml(m.subject || '(无主题)')}</div>
            <div class="f"><span>${escapeHtml(from)}</span><span>${(m.date || '').slice(5)}</span></div>`;
          el.addEventListener('click', () => open(m));
          listEl.appendChild(el);
        });
      }

      async function open(m) {
        cur = m;
        viewEl.innerHTML = `<div class="ml-head">
            <div class="subj">${escapeHtml(m.subject || '(无主题)')}</div>
            <div class="row"><b>发件人</b><span>${escapeHtml(m.from || '')}</span></div>
            <div class="row"><b>收件人</b><span>${escapeHtml(m.to || '')}</span></div>
            <div class="row"><b>日期</b><span>${escapeHtml(m.date || '')}</span></div>
          </div>
          <div class="ml-text">${escapeHtml(m.body || '')}</div>`;
        if (!m.read) await HU.act('mail.read', { id: m.id });
        renderFolders(); renderList();
      }

      function escapeHtml(s) {
        return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      }

      function render() {
        renderFolders(); renderList();
        const ms = mails();
        const unread = (HU.world.mails || []).filter(m => m.kind !== 'sent' && !m.read).length;
        countEl.textContent = `${ms.length} 封邮件，${ms.filter(m => !m.read).length} 封未读`;
        win.title.textContent = (unread ? `收件箱 (${unread})` : '收件箱') + ' - Outlook Express';
        if (cur) {
          const again = ms.find(m => m.id === cur.id);
          if (again) open(again);
        }
      }

      /* 写信 */
      function compose(replyTo) {
        const pane = document.createElement('div');
        pane.className = 'ml-compose';
        pane.innerHTML = `
          <div class="cmp-title">新邮件</div>
          <div class="cmp-row"><label>收件人</label><input class="to" value="merry@hifuu.example"></div>
          <div class="cmp-row"><label>主题</label><input class="subj" value="${replyTo ? 'Re: ' + escapeHtml(replyTo.subject || '') : ''}"></div>
          <textarea class="body" placeholder=""></textarea>
          <div class="cmp-foot">
            <button class="xpbtn" data-a="send">发送</button>
            <button class="xpbtn" data-a="close">取消</button>
            <span class="small" data-s="auto" style="margin-left:auto"></span>
          </div>`;
        body.appendChild(pane);
        const to = pane.querySelector('.to');
        const autoEl = pane.querySelector('[data-s="auto"]');

        to.addEventListener('input', () => {
          const v = to.value;
          if (v.length >= 3 && v.length <= 11) autoEl.textContent = '自动完成：merry@hifuu.example';
          else autoEl.textContent = '';
        });
        to.addEventListener('blur', () => {
          if (to.value && to.value.indexOf('@') < 0) to.value = 'merry@hifuu.example';
          autoEl.textContent = '';
        });

        pane.querySelector('[data-a="close"]').addEventListener('click', () => pane.remove());
        pane.querySelector('[data-a="send"]').addEventListener('click', async () => {
          const j = await HU.act('mail.send', {
            subject: pane.querySelector('.subj').value,
            body: pane.querySelector('.body').value
          });
          pane.remove();
          folder = 'in'; cur = null;
          render();
          HU.toast('邮件', '邮件已发送到发件箱。');
          setTimeout(() => HU.notify('新邮件', '1 封未送达报告', 'notify'), 1800);
        });
      }

      body.querySelector('[data-a="new"]').addEventListener('click', () => compose(null));
      body.querySelector('[data-a="reply"]').addEventListener('click', () => compose(cur));
      body.querySelector('[data-a="forward"]').addEventListener('click', () => compose(cur));
      body.querySelector('[data-a="refresh"]').addEventListener('click', () => {
        render();
        HU.toast('Outlook Express', '没有新邮件。');
      });

      win.onClose = HU.on('update', () => { if (!win.closed) render(); });
      render();
    }
  };
})();
