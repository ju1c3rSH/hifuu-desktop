/* XP 托盘气泡、对话框、可跳过过场与逐段结局 + 片尾字幕 */
import { escapeHtml } from '../core/vfs.js';
import { audio } from './audio.js';
import { CREDITS } from '../data/credits.js';

let wmRef = null;
export function setOverlayWm(ref) { wmRef = ref; }

const ENDING_BGM = {
  'E-TRUTH': 'gymnopedie1',
  'E-GOOD': 'dreamer',
  'E-NORMAL': 'heartbreaking',
  'E-BAD': 'desolation'
};

function removeToast(el) {
  if (!el || el.dataset.removing) return;
  el.dataset.removing = '1';
  el.style.opacity = '0';
  el.style.transform = 'translateY(6px)';
  el.style.transition = 'opacity .35s, transform .35s';
  setTimeout(() => el.remove(), 380);
}

export const overlays = {
  toast(title, text, opts = {}) {
    const box = document.getElementById('toasts');
    if (!box) return null;

    // 最多同时 3 个气泡
    const live = Array.from(box.children).filter(x => !x.dataset.removing);
    while (live.length >= 3) {
      const oldest = live.shift();
      removeToast(oldest);
    }

    const el = document.createElement('div');
    el.className = 'toast' + (opts && opts.open ? ' clickable' : '');
    el.innerHTML = `<button class="toast-x" aria-label="关闭">×</button><b>${escapeHtml(title || '')}</b><div class="toast-txt">${escapeHtml(text || '')}</div>`;

    const closeBtn = el.querySelector('.toast-x');
    closeBtn.addEventListener('click', e => {
      e.stopPropagation();
      removeToast(el);
    });

    if (opts && opts.open) {
      el.addEventListener('click', () => {
        if (wmRef) wmRef.open(opts.open, opts.arg || {});
        removeToast(el);
      });
    }

    box.appendChild(el);
    const timer = setTimeout(() => removeToast(el), opts.duration || 6000);
    el._timer = timer;
    return el;
  },

  notify(title, text, sound, opts = {}) {
    this.toast(title, text, opts);
    if (sound) audio.play(sound);
  },

  dialog({ title, text, buttons, width, icon: dlgIcon }) {
    // 禁止弹窗内再叠弹窗：若已有确认框，先关闭旧的再呈现新的
    document.querySelectorAll('.dlg-wrap').forEach(old => {
      if (typeof old._cancel === 'function') old._cancel();
      else old.remove();
    });
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'dlg-wrap';
      const btns = buttons || [{ label: '确定', value: true }];
      const iconMap = { info: 'i', warn: '!', question: '?' };
      const glyph = dlgIcon && iconMap[dlgIcon] ? iconMap[dlgIcon] : '';
      const iconHtml = glyph ? `<div class="dlg-ico dlg-ico-${dlgIcon}">${glyph}</div>` : '';
      wrap.innerHTML = `<div class="dlg window" style="width:${width || 376}px">
        <div class="title-bar">
          <div class="title-bar-text">${escapeHtml(title || '系统')}</div>
          <div class="title-bar-controls">
            <button type="button" class="dlg-x" aria-label="Close" title="关闭"></button>
          </div>
        </div>
        <div class="window-body">
          <div class="dlg-body${glyph ? ' with-ico' : ''}">${iconHtml}<div class="dlg-txt">${escapeHtml(text).replace(/\n/g, '<br>')}</div></div>
          <div class="dlg-btns">${btns.map((b, i) => `<button type="button" class="${i === 0 ? 'default dlg-primary' : ''}" data-i="${i}">${escapeHtml(b.label)}</button>`).join('')}</div>
        </div>
      </div>`;

      let closed = false;
      const onKey = e => {
        if (closed) return;
        const all = document.querySelectorAll('.dlg-wrap');
        if (all[all.length - 1] !== wrap) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          done(btns[0].value);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          done(false);
        }
      };
      const done = val => {
        if (closed) return;
        closed = true;
        window.removeEventListener('keydown', onKey);
        wrap.remove();
        resolve(val);
      };
      wrap._cancel = () => done(false);
      document.getElementById('desktop').appendChild(wrap);
      window.addEventListener('keydown', onKey);

      const primaryBtn = wrap.querySelector('.dlg-primary');
      if (primaryBtn) setTimeout(() => primaryBtn.focus(), 10);

      wrap.querySelector('.dlg-x')?.addEventListener('click', () => done(false));
      wrap.querySelectorAll('.dlg-btns button').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = btns[+btn.dataset.i].value;
          done(v);
        });
      });
    });
  },

  async interlude(lines, opt = {}) {
    const { lineDelay = 1100, endHold = 1500, music = null, skippable = true } =
      typeof opt === 'number' ? { endHold: opt } : opt;

    const ov = document.getElementById('overlay');
    const inner = document.getElementById('overlay-inner');
    ov.classList.remove('hidden');
    ov.classList.add('fade', 'crt');
    inner.innerHTML = '<div class="il-wrap"></div>' + (skippable ? '<div class="il-skip">点击跳过</div>' : '');
    const wrap = inner.querySelector('.il-wrap');

    if (music) {
      audio.music('gymnopedie2', { volume: 0.22, offset: Math.floor(Math.random() * 60), fade: 800, loop: false });
    }

    let skipFlag = false;
    let wake = null;
    const wait = ms => new Promise(resolve => {
      if (skipFlag) return resolve();
      const t = setTimeout(() => { wake = null; resolve(); }, ms);
      wake = () => { clearTimeout(t); wake = null; resolve(); };
    });

    const onSkip = () => {
      if (!skippable) return;
      skipFlag = true;
      if (wake) wake();
    };
    const onKey = e => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      }
    };
    ov.addEventListener('click', onSkip);
    window.addEventListener('keydown', onKey);

    try {
      for (let i = 0; i < lines.length; i++) {
        if (skipFlag) break;
        const line = lines[i];
        const p = document.createElement('div');
        p.className = 'il-line ' + (line.cls || '');
        p.innerHTML = line.text;
        wrap.appendChild(p);
        requestAnimationFrame(() => p.classList.add('show'));
        if (i < lines.length - 1) await wait(line.delay != null ? line.delay : lineDelay);
      }
      if (!skipFlag) await wait(endHold);
    } finally {
      ov.removeEventListener('click', onSkip);
      window.removeEventListener('keydown', onKey);
      if (music) audio.music(null, { fade: 900 });
      ov.classList.add('hidden');
      ov.classList.remove('fade', 'crt');
      inner.innerHTML = '';
    }
  },

  showEnding(e, { onEnterEpilogue, onNewLoop }) {
    const ov = document.getElementById('overlay');
    const inner = document.getElementById('overlay-inner');
    ov.classList.remove('hidden');
    ov.classList.add('fade');

    audio.ambience(null, { fade: 600 });
    audio.bed(null);
    audio.duck(false);
    const bgm = ENDING_BGM[e.id] || 'desolation';
    audio.music(bgm, { volume: 0.35, fade: 1500, loop: true });

    const paras = String(e.text || '')
      .split(/\n{2,}/)
      .map(s => s.trim())
      .filter(Boolean);

    let phase = 'story'; // story | credits | final
    let idx = 0;
    let timer = null;
    let destroyed = false;

    const cleanupListeners = () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      ov.removeEventListener('click', onClick);
    };

    function showFinal() {
      if (destroyed) return;
      phase = 'final';
      clearTimeout(timer);
      inner.innerHTML = `
        <div class="ending-final">
          <div class="ending-tier">${escapeHtml(e.tier || 'ENDING')}</div>
          <h1>${escapeHtml(e.title)}</h1>
          <div class="ending-epilogue">${escapeHtml(e.epilogue || '')}</div>
          <div class="ending-actions">
            <button data-a="epilogue">回到清晨的桌面</button>
            <button data-a="again">重新从 11/30 开始</button>
          </div>
        </div>`;
      inner.querySelector('[data-a="epilogue"]').addEventListener('click', ev => {
        ev.stopPropagation();
        destroyed = true;
        cleanupListeners();
        audio.music(null, { fade: 1400 });
        ov.classList.add('hidden');
        ov.classList.remove('fade');
        inner.innerHTML = '';
        onEnterEpilogue && onEnterEpilogue(e);
      });
      inner.querySelector('[data-a="again"]').addEventListener('click', ev => {
        ev.stopPropagation();
        destroyed = true;
        cleanupListeners();
        audio.music(null, { fade: 500 });
        onNewLoop && onNewLoop();
      });
    }

    function showCredits() {
      if (destroyed) return;
      phase = 'credits';
      clearTimeout(timer);
      const rows = CREDITS.map(c =>
        `<div class="cr-item">
          <div class="cr-cat">${escapeHtml(c.category)}</div>
          <div class="cr-title">${escapeHtml(c.title)}</div>
          ${c.author ? `<div class="cr-auth">${escapeHtml(c.author)}</div>` : ''}
        </div>`
      ).join('');
      inner.innerHTML = `
        <div class="cr-stage">
          <div class="cr-roll">
            <div class="cr-head">Touhou Project Fan Work</div>
            <div class="cr-main-title">秘封俱乐部：〇</div>
            ${rows}
            <div class="cr-notice" style="margin:48px 0 0;font-size:12px;color:rgba(207,198,178,0.56)">本作品使用生成式人工智能辅助创作</div>
            <div class="cr-end">Fin.</div>
          </div>
        </div>
        <button class="end-skip" data-a="skip-cr">跳过片尾 ▸▸</button>`;
      inner.querySelector('[data-a="skip-cr"]').addEventListener('click', ev => {
        ev.stopPropagation();
        showFinal();
      });
      timer = setTimeout(showFinal, 25000);
    }

    function renderParagraph() {
      if (destroyed) return;
      if (idx >= paras.length) {
        showSummaryThenCredits();
        return;
      }
      const p = paras[idx];
      inner.innerHTML = `
        <div class="ending-stage">
          <div class="ending-text ending-para">${escapeHtml(p).replace(/\n/g, '<br>')}</div>
          <div class="ending-progress">${idx + 1} / ${paras.length}</div>
        </div>
        <button class="end-skip" data-a="skip">跳过 ▸▸</button>`;
      inner.querySelector('[data-a="skip"]').addEventListener('click', ev => {
        ev.stopPropagation();
        showSummaryThenCredits();
      });
      requestAnimationFrame(() => {
        const el = inner.querySelector('.ending-para');
        if (el) el.classList.add('show');
      });
      const hold = Math.max(2200, p.length * 55);
      clearTimeout(timer);
      timer = setTimeout(() => {
        idx++;
        renderParagraph();
      }, hold);
    }

    function showSummaryThenCredits() {
      if (destroyed) return;
      phase = 'summary';
      clearTimeout(timer);
      inner.innerHTML = `
        <div class="ending-final">
          <div class="ending-tier">${escapeHtml(e.tier || 'ENDING')}</div>
          <h1>${escapeHtml(e.title)}</h1>
          <div class="ending-epilogue">${escapeHtml(e.epilogue || '')}</div>
        </div>
        <button class="end-skip" data-a="skip-sum">片尾 ▸▸</button>`;
      inner.querySelector('[data-a="skip-sum"]').addEventListener('click', ev => {
        ev.stopPropagation();
        showCredits();
      });
      timer = setTimeout(showCredits, 3200);
    }

    const advance = () => {
      if (phase === 'story') {
        idx++;
        renderParagraph();
      } else if (phase === 'summary') {
        showCredits();
      } else if (phase === 'credits') {
        showFinal();
      }
    };

    const onClick = ev => {
      if (ev.target.closest('button')) return;
      advance();
    };
    const onKey = ev => {
      if (ev.key === ' ' || ev.key === 'Enter') {
        if (phase === 'final') return;
        ev.preventDefault();
        advance();
      }
    };

    ov.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
    renderParagraph();
  }
};
