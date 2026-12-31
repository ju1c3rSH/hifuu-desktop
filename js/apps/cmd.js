/* 命令提示符 */
import { store } from '../core/store.js';

export const cmdApp = {
  id: 'cmd',
  title: 'C:\\WINDOWS\\system32\\cmd.exe',
  icon: 'cmd',
  w: 660,
  h: 400,

  mount(body, arg, win) {
    const owner = store.owner();
    const promptPath = owner.homePath || 'C:\\Documents and Settings\\usami';
    const quickCmds = ['help', 'netstat -an', 'ping localhost', 'dir', 'cls'];
    body.innerHTML = `<div class="toolbar cm-quick">${quickCmds.map(c =>
      `<button type="button" class="tbtn2" data-qcmd="${c}">${c}</button>`
    ).join('')}</div><div class="cm-body"><div class="out"></div><div class="cm-input"><span class="ps">${promptPath}&gt;</span><input spellcheck="false"></div></div>`;
    const out = body.querySelector('.out');
    const input = body.querySelector('input');
    const cm = body.querySelector('.cm-body');
    const hist = [];
    let hi = -1;
    let alive = true;

    const P = promptPath + '>';
    function line(text, cls) {
      const d = document.createElement('div');
      d.className = 'ln ' + (cls || '');
      d.textContent = text;
      out.appendChild(d);
      cm.scrollTop = cm.scrollHeight;
    }

    function lineTyped(text) {
      const d = document.createElement('div');
      d.className = 'ln';
      out.appendChild(d);
      if (text.length > 140) {
        d.textContent = text;
        cm.scrollTop = cm.scrollHeight;
        return;
      }
      let i = 0;
      const step = () => {
        if (!alive) return;
        d.textContent = text.slice(0, ++i);
        cm.scrollTop = cm.scrollHeight;
        if (i < text.length) setTimeout(step, 5);
      };
      step();
    }

    line('Microsoft Windows XP [版本 5.1.2600]');
    line('(C) 版权所有 1985-2001 Microsoft Corp.');
    line('');

    async function run(cmd) {
      line(P + cmd, 'echo');
      hist.push(cmd);
      hi = hist.length;
      if (!cmd.trim()) return;
      if (/^cls$/i.test(cmd.trim())) { out.innerHTML = ''; return; }
      const j = await store.act('cmd', { line: cmd });
      if (j.result && j.result.output) {
        if (j.result.output === '\f') { out.innerHTML = ''; return; }
        j.result.output.split('\n').forEach(l => lineTyped(l));
      }
      line('');
    }

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const v = input.value;
        input.value = '';
        run(v);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (hi > 0) { hi--; input.value = hist[hi]; }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (hi < hist.length - 1) { hi++; input.value = hist[hi]; }
        else { hi = hist.length; input.value = ''; }
      }
    });

    body.querySelectorAll('[data-qcmd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.qcmd;
        if (c) run(c);
        input.focus();
      });
    });
    cm.addEventListener('click', () => input.focus());
    const t = setTimeout(() => input.focus(), 80);
    win.onDestroy(() => { alive = false; clearTimeout(t); });
  }
};
