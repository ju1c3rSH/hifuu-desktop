/* 命令提示符 */
(function () {
  HU.apps = HU.apps || {};

  HU.apps.cmd = {
    id: 'cmd',
    title: 'C:\\WINDOWS\\system32\\cmd.exe',
    icon: 'cmd',
    w: 660,
    h: 400,

    mount(body, arg, win) {
      body.innerHTML = `<div class="cm-body"><div class="out"></div><div class="cm-input"><span class="ps">C:\\Documents and Settings\\usami&gt;</span><input spellcheck="false"></div></div>`;
      const out = body.querySelector('.out');
      const input = body.querySelector('input');
      const cm = body.querySelector('.cm-body');
      const hist = [];
      let hi = -1;

      const P = 'C:\\Documents and Settings\\usami>';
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
        if (text.length > 140) { d.textContent = text; cm.scrollTop = cm.scrollHeight; return; }
        let i = 0;
        const step = () => {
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
        hist.push(cmd); hi = hist.length;
        if (!cmd.trim()) return;
        if (/^cls$/i.test(cmd.trim())) { out.innerHTML = ''; return; }
        const j = await HU.act('cmd', { line: cmd });
        if (j.result && j.result.output) {
          if (j.result.output === '\f') { out.innerHTML = ''; return; }
          j.result.output.split('\n').forEach(l => lineTyped(l));
        }
        line('');
        if (/^ping\s+127/i.test(cmd)) {
          setTimeout(() => HU.notify('命令提示符', '延迟异常。', 'error'), 900);
        }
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
      cm.addEventListener('click', () => input.focus());
      setTimeout(() => input.focus(), 80);
    }
  };
})();
