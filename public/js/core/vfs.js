/* 虚拟文件系统路径与安全转义 */
export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

export function dirname(p) {
  const i = String(p || '').lastIndexOf('/');
  return i < 0 ? '' : p.slice(0, i);
}

export function basename(p) {
  const s = String(p || '');
  return s.slice(s.lastIndexOf('/') + 1);
}

export function children(world, dir) {
  const clean = String(dir || '').replace(/\/+$/, '');
  const prefix = clean + '/';
  const dirs = new Map();
  const files = [];
  for (const f of ((world && world.files) || [])) {
    if (!f.path.startsWith(prefix)) continue;
    const rest = f.path.slice(prefix.length);
    const i = rest.indexOf('/');
    if (i === -1) files.push(f);
    else {
      const name = rest.slice(0, i);
      if (!dirs.has(name)) dirs.set(name, { name, path: prefix + name });
    }
  }
  return { dirs: [...dirs.values()], files };
}
