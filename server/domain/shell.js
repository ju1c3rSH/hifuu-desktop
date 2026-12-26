'use strict';

function runCmd(state, world, line) {
  const t = String(line || '').trim();
  const [cmd, ...rest] = t.split(/\s+/);
  const arg = rest.join(' ');
  const lower = (cmd || '').toLowerCase();
  const effects = {};

  if (!t) return { output: '', effects };

  if (lower === 'help' || lower === '?') {
    return {
      output: [
        '可用命令：',
        '  dir [路径]        列出目录',
        '  type <文件>       显示文件内容',
        '  ping <主机>       测试连通性',
        '  netstat [-an]     显示活动网络连接与端口',
        '  ipconfig          显示本机网络配置',
        '  date / time       显示日期与时间',
        '  tree              目录树',
        '  cls               清屏',
        '  ver               版本'
      ].join('\n'),
      effects
    };
  }

  if (lower === 'cls') return { output: '\f', effects };
  if (lower === 'ver') return { output: 'Microsoft Windows XP [版本 5.1.2600]', effects };
  if (lower === 'date') return { output: '当前日期: ' + state.clock.slice(0, 10).replace(/\//g, '-'), effects };
  if (lower === 'time') return { output: '当前时间: ' + state.clock.slice(11), effects };

  if (lower === 'ipconfig') {
    return {
      output: [
        'Windows IP Configuration',
        '',
        'Ethernet adapter 本地连接:',
        '',
        '        Connection-specific DNS Suffix  . : kyoto-u.example',
        '        IP Address. . . . . . . . . . . . : 10.0.3.17',
        '        Subnet Mask . . . . . . . . . . . : 255.255.255.0',
        '        Default Gateway . . . . . . . . . : 10.0.3.1'
      ].join('\n'),
      effects
    };
  }

  if (lower === 'netstat') {
    const lines = [
      '',
      'Active Connections',
      '',
      '  Proto  Local Address          Foreign Address        State           PID',
      '  TCP    10.0.3.17:1042         10.0.3.1:25            TIME_WAIT       0'
    ];
    if (state.day >= 7) {
      lines.push('  TCP    127.0.0.1:3170         0.0.0.0:0              LISTENING       317');
    }
    return { output: lines.join('\n'), effects };
  }

  if (lower === 'tree') {
    const dirs = new Set();
    world.files.forEach(f => {
      const parts = f.path.split('/');
      for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('\\'));
    });
    return { output: Array.from(dirs).sort().join('\n'), effects };
  }

  if (lower === 'ping') {
    if (!arg) return { output: '用法: ping <主机>', effects };
    const host = arg.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const lines = ['Pinging ' + host + ' with 32 bytes of data:', ''];
    if (/^(127\.0\.0\.1|localhost)$/.test(host)) {
      if (state.day >= 7) {
        for (let i = 0; i < 4; i++) lines.push('Reply from 127.0.0.1: bytes=32 time=3.17ms TTL=128');
        lines.push('', 'Ping statistics for 127.0.0.1:', '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),',
          'Approximate round trip times in milli-seconds:', '    Minimum = 3.17ms, Maximum = 3.17ms, Average = 3.17ms');
        effects.ping317 = true;
      } else {
        for (let i = 0; i < 4; i++) lines.push('Reply from 127.0.0.1: bytes=32 time<1ms TTL=128');
        lines.push('', 'Ping statistics for 127.0.0.1:  Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)');
      }
      return { output: lines.join('\n'), effects };
    }
    lines.push('Request timed out.', 'Request timed out.', 'Request timed out.', 'Request timed out.');
    lines.push('', 'Ping statistics for ' + host + ':', '    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),');
    return { output: lines.join('\n'), effects };
  }

  if (lower === 'dir') {
    const base = (arg || 'C:/我的文档').replace(/\\/g, '/').replace(/\/$/, '');
    const kids = world.files.filter(f => {
      const p = f.path;
      if (!p.startsWith(base + '/')) return false;
      return p.slice(base.length + 1).indexOf('/') === -1;
    });
    const subdirs = new Set();
    world.files.forEach(f => {
      if (!f.path.startsWith(base + '/')) return;
      const rest = f.path.slice(base.length + 1);
      const i = rest.indexOf('/');
      if (i > 0) subdirs.add(rest.slice(0, i));
    });
    if (!kids.length && !subdirs.size) {
      return { output: '驱动器 ' + base + ' 中的卷没有标签。\n\n文件不存在。', effects };
    }
    const out = [' 驱动器 ' + base + ' 中的卷没有标签。', ' 卷的序列号是 3C17-0317', '', ' ' + base + ' 的目录', ''];
    [...subdirs].sort().forEach(d => out.push('2026/12/01 00:00    <DIR>          ' + d));
    kids.forEach(k => out.push(k.mtime.padEnd(20) + String(k.size || 0).padStart(12) + '  ' + k.name));
    out.push('', `               ${kids.length} 个文件  ${subdirs.size} 个目录`);
    return { output: out.join('\n'), effects };
  }

  if (lower === 'type' || lower === 'cat') {
    if (!arg) return { output: '文件名错误。', effects };
    const key = arg.replace(/\\/g, '/');
    const hit = world.files.concat(world.trash).find(f => f.path === key || f.name === arg || f.path.endsWith('/' + arg));
    if (!hit) return { output: '系统找不到指定的文件。', effects };
    effects.readId = hit.id;
    if (hit.kind === 'text') return { output: (hit.content && hit.content.text) || '', effects };
    if (hit.kind === 'unknown') {
      const hex = (hit.content && hit.content.hex) || '';
      const bytes = hex.replace(/\s+/g, ' ').trim().split(' ')
        .map(h => parseInt(h, 16)).filter(n => !Number.isNaN(n));
      const ascii = bytes.map(b => (b >= 32 && b < 127) ? String.fromCharCode(b) : '\n')
        .join('').split('\n').filter(s => s.trim().length >= 4);
      return { output: 'C:\\WINDOWS\\Temp\\' + hit.name + '\n\n' + hex + '\n\n（可读片段）\n' + ascii.join('\n'), effects };
    }
    return { output: '（无法以文本方式显示该文件。）', effects };
  }

  return {
    output: `'${cmd}' 不是内部或外部命令，也不是可运行的程序\n或批处理文件。`,
    effects
  };
}

module.exports = { runCmd };
