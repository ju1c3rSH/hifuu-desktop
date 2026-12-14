/* 图标：全部内联 SVG，无外部资源 */
(function () {
  const MAP = {};
  const wrap = (inner) =>
    'data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="geometricPrecision">' + inner + '</svg>');

  MAP.folder = wrap(`
<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#f2b83c"/><stop offset="1" stop-color="#d9930f"/></linearGradient></defs>
<path d="M2.5 8.5h10l2.6 2.6h14.4v14.4a2 2 0 0 1-2 2H4.5a2 2 0 0 1-2-2z" fill="#e6a92a" stroke="#9c6a00" stroke-width="1"/>
<path d="M3 12.5h26v12.6a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 25.1z" fill="url(#f)" stroke="#b57c05" stroke-width=".8"/>
<path d="M3 13h26" stroke="#fff8d8" stroke-width="1" opacity=".8"/>`);

  MAP.computer = wrap(`
<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eeeae0"/><stop offset="1" stop-color="#b9b3a4"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5aa9f0"/><stop offset=".6" stop-color="#1459b8"/><stop offset="1" stop-color="#0b3578"/></linearGradient></defs>
<rect x="3" y="4" width="26" height="19" rx="2" fill="url(#b)" stroke="#8b8676"/>
<rect x="5" y="6" width="22" height="14" rx="1" fill="url(#s)"/>
<rect x="6" y="7" width="8" height="5" fill="#fff" opacity=".18"/>
<rect x="11" y="23" width="10" height="3" fill="#c8c3b4" stroke="#8b8676"/>
<rect x="7" y="26" width="18" height="3" rx="1.4" fill="#d6d1c2" stroke="#8b8676"/>`);

  MAP.text = wrap(`
<path d="M6 3h14l6 6v20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="#fdfdfb" stroke="#8a8676"/>
<path d="M20 3v6h6" fill="#e9e6da" stroke="#8a8676"/>
<g stroke="#5b6ea8" stroke-width="1.2" opacity=".75">
<path d="M9 13h14M9 16h14M9 19h14M9 22h9"/></g>`);

  MAP.note = wrap(`
<path d="M6 4h17l4 4v20H6z" fill="#fff9c9" stroke="#b9a93f"/>
<path d="M23 4v4h4" fill="#f0e59a" stroke="#b9a93f"/>
<g stroke="#c9b83f" stroke-width="1"><path d="M9 11h14M9 15h14M9 19h10"/></g>
<path d="M15 24h8" stroke="#b0453a" stroke-width="2"/>`);

  MAP.photo = wrap(`
<rect x="2.5" y="5" width="27" height="22" rx="1.5" fill="#fffef8" stroke="#8f8a78"/>
<rect x="4.5" y="7" width="23" height="15" fill="#7fb2d8"/>
<path d="M4.5 22v-4l6-6 5 5 4-4 8 9z" fill="#4c7a3a"/>
<circle cx="9" cy="11" r="1.8" fill="#fff3b0"/>
<rect x="4.5" y="24" width="23" height="1.4" fill="#d9d4c4"/>`);

  MAP.audio = wrap(`
<defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f0e8"/><stop offset="1" stop-color="#b6b0a0"/></linearGradient></defs>
<rect x="4" y="9" width="14" height="14" rx="2" fill="url(#m)" stroke="#7d7868"/>
<circle cx="11" cy="16" r="4.5" fill="#3b3b38" stroke="#6b675c"/>
<circle cx="11" cy="16" r="1.4" fill="#c9c4b4"/>
<path d="M19 13l8-3v12l-8-3z" fill="#e3dfd2" stroke="#7d7868"/>
<path d="M20 16l6-2.4v8L20 19z" fill="#6b675c"/>`);

  MAP.pdf = wrap(`
<path d="M5 3h18l4 4v22H5z" fill="#1f2a48" stroke="#0d1426"/>
<path d="M9 3v26" stroke="#7f6a3a" stroke-width="1.6"/>
<rect x="12" y="8" width="11" height="2" fill="#c8b071"/>
<rect x="12" y="13" width="11" height="2" fill="#c8b071"/>
<rect x="12" y="18" width="7" height="2" fill="#c8b071"/>
<text x="21" y="27" font-size="6" fill="#c8b071" font-family="serif">燕</text>`);

  MAP.unknown = wrap(`
<path d="M7 3h17l4 4v22H7z" fill="#f2f2ee" stroke="#8a8676"/>
<path d="M24 3v4h4" fill="#dedbd0" stroke="#8a8676"/>
<text x="16" y="23" font-size="14" text-anchor="middle" fill="#7a766c" font-family="serif">?</text>`);

  MAP.hat = wrap(`
<ellipse cx="16" cy="21" rx="14" ry="6.5" fill="#f7f4ea" stroke="#c3bca8"/>
<ellipse cx="16" cy="20" rx="14" ry="6.5" fill="#fffdf6"/>
<path d="M8 19c0-6 2.4-10 8-10s8 4 8 10" fill="#fdfbf2" stroke="#cfc7b2"/>
<path d="M7.5 19.5c1.5-1.6 5-2.4 8.5-2.4s7 .8 8.5 2.4" fill="none" stroke="#e0d9c4" stroke-width="1.2"/>
<path d="M8.4 17.6c2-1 4.6-1.5 7.6-1.5s5.6.5 7.6 1.5" stroke="#cdb6a6" stroke-width="2.2" fill="none"/>
<path d="M23 16.4c1.6.4 2.4 1 2.2 2-.2 1-1.3 1.3-2.4 1.1" fill="#c9b2a2"/>`);

  MAP.log = wrap(`
<rect x="5" y="3" width="22" height="26" rx="1.5" fill="#2a2622" stroke="#111"/>
<rect x="5" y="3" width="4" height="26" fill="#3b342c"/>
<rect x="11" y="7" width="11" height="1.6" fill="#b8965c"/>
<rect x="11" y="11" width="13" height="1.2" fill="#8f7444"/>
<rect x="11" y="14" width="9" height="1.2" fill="#8f7444"/>
<path d="M17 20v9" stroke="#9c2b24" stroke-width="2"/>`);

  MAP.cmd = wrap(`
<rect x="2.5" y="4" width="27" height="24" rx="2" fill="#0c0c0c" stroke="#7a7a7a"/>
<rect x="2.5" y="4" width="27" height="4" rx="2" fill="#2b4a8f"/>
<text x="6" y="17" font-size="7" fill="#d8d8d8" font-family="monospace">C:\\&gt;</text>
<rect x="6" y="19" width="8" height="1.4" fill="#d8d8d8"/>`);

  MAP.ie = wrap(`
<defs><linearGradient id="e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#1552c8"/></linearGradient></defs>
<circle cx="16" cy="17" r="11" fill="url(#e)" opacity=".9"/>
<path d="M5 19c0-5 5-8 11-8s11 3 11 8-5 7-11 7-11-2-11-7z" fill="none" stroke="#f6f2d8" stroke-width="2.4"/>
<text x="15" y="22" font-size="15" text-anchor="middle" font-style="italic" font-family="serif" fill="#fff">e</text>`);

  MAP.mail = wrap(`
<rect x="2.5" y="8" width="27" height="17" rx="1.5" fill="#fdfbf0" stroke="#8a8676"/>
<path d="M3 9l13 9 13-9" fill="#e8e2cd" stroke="#8a8676"/>
<path d="M3 24l9-8M29 24l-9-8" stroke="#b8b2a0"/>`);

  MAP.im = wrap(`
<path d="M3 6h17a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1-2z" fill="#dff0ff" stroke="#4a7fb5"/>
<path d="M13 14h15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-2v4l-5-4h-8a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z" fill="#fff2c9" stroke="#b58a3a" opacity=".97"/>`);

  MAP.recycle = wrap(`
<defs><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8e4d6"/><stop offset="1" stop-color="#b0aa99"/></linearGradient></defs>
<path d="M7 9h18l-2 20H9z" fill="url(#r)" stroke="#6f6a5c"/>
<ellipse cx="16" cy="9" rx="9" ry="2.6" fill="#f6f3e7" stroke="#6f6a5c"/>
<path d="M13 14l3 4 3-4" fill="none" stroke="#3f7a3f" stroke-width="1.6"/>
<path d="M16 17v6" stroke="#3f7a3f" stroke-width="1.6"/>
<path d="M12 20l4 3 4-3" fill="none" stroke="#3f7a3f" stroke-width="1.6"/>`);

  MAP.floppy = wrap(`
<rect x="4" y="4" width="24" height="24" rx="1.5" fill="#3a3f4a" stroke="#20242c"/>
<rect x="9" y="4" width="14" height="9" fill="#d8d4c6"/>
<rect x="11" y="6" width="6" height="6" fill="#8f8a7a"/>
<rect x="19" y="6" width="2" height="5" fill="#6f6a5c"/>
<rect x="8" y="17" width="16" height="8" fill="#e6e2d2"/>`);

  MAP.app = wrap(`
<rect x="3" y="5" width="26" height="22" rx="2" fill="#ece9d8" stroke="#7a7668"/>
<rect x="3" y="5" width="26" height="4" rx="2" fill="#2a5fc0"/>
<rect x="6" y="12" width="8" height="8" fill="#c9c4b0"/>
<rect x="16" y="12" width="10" height="2.4" fill="#a9a494"/>
<rect x="16" y="16" width="10" height="2.4" fill="#a9a494"/>`);

  MAP.sketch = wrap(`
<rect x="4" y="4" width="24" height="24" fill="#fbf8ef" stroke="#b3ae9c"/>
<g stroke="#6b6659" stroke-width="1.1" fill="none" opacity=".9">
<path d="M9 24c1-6 2-10 7-10s6 4 7 10"/>
<path d="M12 14c1-3 2-5 4-5s3 2 4 5"/>
<path d="M11 15h10"/>
<path d="M12 24l-1 4M20 24l1 4"/>
</g>`);

  window.HU_ICONS = MAP;
})();
