/* choiceFlip.js - 3D「翻转 -> 显示」选项卡片与通用翻转按钮动效模块 */
import { audio } from '../ui/audio.js';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * 通用：为单个按钮应用「翻转 -> 显示」入场动效（标题菜单、结束调查按钮等可复用）
 */
export function revealFlipButton(el, delayMs = 0) {
  if (!el) return;
  el.classList.add('vn-flip-btn');
  el.classList.remove('is-flipped');
  el.style.setProperty('--flip-delay', `${Math.max(0, delayMs)}ms`);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.classList.add('is-flipped');
    });
  });
}

/**
 * 在容器内渲染一组带 3D 翻牌入场、鼠标微倾与选定收束动画的选项卡片
 * @param {HTMLElement} container
 * @param {{ prompt?: string, options: Array<{text: string, tag?: string}> }} choiceData
 * @param {{ world?: string, onSelect: (index: number) => void }} opts
 */
export function renderFlipChoices(container, choiceData, opts = {}) {
  const world = (opts.world || 'A').toUpperCase();
  const onSelect = opts.onSelect || (() => {});
  const options = (choiceData && choiceData.options) || [];

  container.innerHTML = '';
  container.dataset.world = world;
  container.classList.remove('hidden', 'is-exiting');

  if (choiceData && choiceData.prompt) {
    const promptEl = document.createElement('div');
    promptEl.className = 'vn-choice-prompt';
    promptEl.textContent = choiceData.prompt;
    container.appendChild(promptEl);
  }

  let locked = true; // 前 320ms 防误触保护
  let decided = false;

  const cards = [];

  options.forEach((opt, i) => {
    const idxStr = String(i + 1).padStart(2, '0');
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'vn-choice-card';
    card.dataset.index = String(i);
    card.style.setProperty('--card-delay', `${i * 90}ms`);
    card.setAttribute('aria-label', opt.text);

    const tagHtml = opt.tag ? `<span class="vn-choice-tag">${escapeHtml(opt.tag)}</span>` : '';

    card.innerHTML = `
      <div class="vn-choice-inner">
        <div class="vn-choice-face vn-choice-back" aria-hidden="true">
          <span class="vn-card-num">${idxStr}</span>
          <span class="vn-card-rule"></span>
          <span class="vn-card-mark">${world === 'B' ? 'MIRROR' : (world === 'SEAM' ? '03:17' : 'LOG')}</span>
        </div>
        <div class="vn-choice-face vn-choice-front">
          <span class="vn-choice-idx">${idxStr}</span>
          <span class="vn-choice-text">${escapeHtml(opt.text)}</span>
          ${tagHtml}
          <span class="vn-choice-sheen" aria-hidden="true"></span>
        </div>
      </div>`;

    // 悬停轻倾 + 高光掠过
    card.addEventListener('pointermove', e => {
      if (decided) return;
      const r = card.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
      const ny = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
      card.style.setProperty('--tilt-x', `${(-ny * 3.2).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${(nx * 3.6).toFixed(2)}deg`);
      card.style.setProperty('--sheen-x', `${((nx + 1) * 50).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
    card.addEventListener('pointerenter', () => {
      if (!decided && !locked) audio.play('select');
    });

    card.addEventListener('click', e => {
      e.stopPropagation();
      if (locked || decided) return;
      decided = true;
      audio.play('click');
      container.classList.add('is-exiting');
      cards.forEach((c, ci) => {
        if (ci === i) c.classList.add('is-picked');
        else c.classList.add('is-dismissed');
      });
      setTimeout(() => {
        clearFlipChoices(container);
        onSelect(i);
      }, 280);
    });

    container.appendChild(card);
    cards.push(card);
  });

  // 逐张翻转入场
  cards.forEach((card, i) => {
    setTimeout(() => {
      if (decided || !container.contains(card)) return;
      card.classList.add('is-flipped');
      if (i < 3) audio.play('tick');
    }, 35 + i * 90);
  });

  // 解锁点击
  setTimeout(() => {
    locked = false;
  }, 340);
}

export function clearFlipChoices(container) {
  if (!container) return;
  container.classList.add('hidden');
  container.classList.remove('is-exiting');
  container.innerHTML = '';
}
