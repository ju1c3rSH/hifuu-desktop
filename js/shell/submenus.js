/* submenus.js — 音乐鉴赏 / 操作说明与致谢（无重复说明、整行可点、无左侧装饰色条） */
import { audio } from '../ui/audio.js';
import { CREDITS } from '../data/credits.js';
import { SHELL_CONFIG } from './shellConfig.js';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let activeTrackId = 'gymnopedie1';

export function openMusicRoomModal({ modalBackdrop, modalTitle, modalBody }) {
  modalBackdrop.classList.remove('is-live-preview');
  modalTitle.textContent = '音乐鉴赏';

  const render = () => {
    const rowsHtml = SHELL_CONFIG.BGM_CATALOG.map(t => {
      const playing = activeTrackId === t.id;
      return `
        <button type="button" class="th-music-row${playing ? ' is-playing' : ''}" data-bgm-id="${escapeHtml(t.id)}">
          <span class="th-music-num">${escapeHtml(t.num)}</span>
          <span class="th-music-info">
            <span class="th-music-title">${escapeHtml(t.title)}</span>
            <span class="th-music-sub">${escapeHtml(t.zh)} · ${escapeHtml(t.mood)}</span>
          </span>
          <span class="th-music-state">${playing ? '<i></i><i></i><i></i> 播放中' : ''}</span>
        </button>`;
    }).join('');

    modalBody.innerHTML = `
      <div class="th-music-header">
        <span class="th-music-note">原声：Kevin MacLeod (CC-BY 4.0)</span>
        <div class="th-music-actions">
          <button type="button" class="th-btn" data-bgm-act="restore">恢复标题曲</button>
          <button type="button" class="th-btn" data-bgm-act="stop">停止播放</button>
        </div>
      </div>
      <div class="th-music-list">${rowsHtml}</div>`;

    modalBody.querySelectorAll('[data-bgm-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.bgmId;
        activeTrackId = id;
        audio.play('click');
        audio.music(id, { volume: 0.45, fade: 600, loop: true });
        render();
      });
    });

    modalBody.querySelector('[data-bgm-act="restore"]')?.addEventListener('click', () => {
      activeTrackId = 'gymnopedie1';
      audio.play('click');
      audio.music('gymnopedie1', { volume: 0.34, fade: 700, loop: true });
      render();
    });

    modalBody.querySelector('[data-bgm-act="stop"]')?.addEventListener('click', () => {
      activeTrackId = null;
      audio.play('close');
      audio.music(null, { fade: 500 });
      render();
    });
  };

  render();
  modalBackdrop.classList.remove('hidden');
}

export function openManualModal({ modalBackdrop, modalTitle, modalBody }) {
  modalBackdrop.classList.remove('is-live-preview');
  modalTitle.textContent = '操作说明';

  const sectionsHtml = SHELL_CONFIG.MANUAL_SECTIONS.map(sec => `
    <div class="th-manual-sec">
      <div class="th-manual-sec-title">${escapeHtml(sec.title)}</div>
      <div class="th-manual-rows">
        ${sec.items.map(it => `
          <div class="th-manual-row">
            <span class="th-manual-keys">${it.keys.map(k => `<kbd class="th-keycap">${escapeHtml(k)}</kbd>`).join('')}</span>
            <span class="th-manual-desc">${escapeHtml(it.desc)}</span>
          </div>`).join('')}
      </div>
    </div>`).join('');

  const creditsHtml = CREDITS.map(c => `
    <div class="th-credit-row">
      <span class="th-credit-cat">${escapeHtml(c.category)}</span>
      <span class="th-credit-main">${escapeHtml(c.title)}${c.author ? ` · ${escapeHtml(c.author)}` : ''}</span>
    </div>`).join('');

  modalBody.innerHTML = `
    <div class="th-manual-wrap">
      ${sectionsHtml}
      <div class="th-manual-sec">
        <div class="th-manual-sec-title">STAFF</div>
        <div class="th-credits-list">${creditsHtml}</div>
        <div class="th-ai-note">本作品使用生成式人工智能辅助创作</div>
      </div>
    </div>`;

  modalBackdrop.classList.remove('hidden');
}
