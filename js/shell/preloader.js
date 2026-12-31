/* preloader.js — 服务端分级预缓存调度器（Tier-0 阻塞序幕 / Tier-1 空闲预热） */
import { assetLoader } from '../engine/assetLoader.js';

const CONCURRENCY = 4;
const FONT_TIMEOUT_MS = 900;

const scheduleIdle = (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function')
  ? fn => window.requestIdleCallback(fn, { timeout: 1200 })
  : fn => setTimeout(fn, 240);

export class Preloader {
  constructor() {
    this.scriptSrc = null;
    this.slots = { introBg: null, titleBg: null, titleChar: null, titleLogo: null };
    this.tier1 = [];
    this.lastManifest = null;
    this._tier1Warmed = false;
  }

  async _fetchManifest() {
    try {
      const manifestUrl = (typeof window !== 'undefined' && window.__HIFUU_STATIC_BACKEND__) ? 'preload-manifest.json' : '/api/preload-manifest';
      const res = await fetch(manifestUrl, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok && Array.isArray(json.tier0)) {
          this.lastManifest = json;
          return json;
        }
      }
    } catch (_) {}
    const fallback = {
      ok: true,
      version: '1.20a',
      slots: { introBg: null, titleBg: null, titleChar: null, titleLogo: null },
      tier0: [
        { url: 'stories/parallel_world.script', kind: 'script', bytes: 200000, label: '剧情脚本' }
      ],
      tier1: [],
      totalBytes: 200000
    };
    this.lastManifest = fallback;
    return fallback;
  }

  async _loadItem(item) {
    if (!item || !item.url) return;
    if (item.kind === 'script') {
      try {
        const res = await fetch(item.url, { cache: 'no-store' });
        if (res.ok) this.scriptSrc = await res.text();
      } catch (_) {}
      return;
    }
    if (item.kind === 'image') {
      try {
        await assetLoader.load(item.url);
      } catch (_) {}
      return;
    }
    if (item.kind === 'audio') {
      try {
        const res = await fetch(item.url);
        if (res.ok) await res.arrayBuffer();
      } catch (_) {}
    }
  }

  async _waitFontsBounded() {
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.ready) return;
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise(resolve => setTimeout(resolve, FONT_TIMEOUT_MS))
    ]);
  }

  async run(onProgress = () => {}) {
    const manifest = await this._fetchManifest();
    this.slots = Object.assign(
      { introBg: null, titleBg: null, titleChar: null, titleLogo: null },
      manifest.slots || {}
    );
    this.tier1 = Array.isArray(manifest.tier1) ? manifest.tier1 : [];

    const items = Array.isArray(manifest.tier0) ? manifest.tier0 : [];
    const total = Math.max(1, items.length);
    const totalBytes = manifest.totalBytes || items.reduce((s, it) => s + (it.bytes || 0), 0);
    let loaded = 0;
    let bytesLoaded = 0;
    let cursor = 0;

    onProgress({
      loaded: 0,
      total: items.length,
      percent: 0,
      label: items.length ? items[0].label : '正在准备',
      bytesLoaded: 0,
      totalBytes,
      done: false
    });

    const worker = async () => {
      while (cursor < items.length) {
        const idx = cursor++;
        const item = items[idx];
        await this._loadItem(item);
        loaded++;
        bytesLoaded += item.bytes || 0;
        const pct = Math.min(96, Math.round((loaded / total) * 96));
        onProgress({
          loaded,
          total: items.length,
          percent: pct,
          label: item.label || item.url,
          bytesLoaded,
          totalBytes,
          done: false
        });
      }
    };

    const workers = [];
    for (let i = 0; i < Math.min(CONCURRENCY, Math.max(1, items.length)); i++) {
      workers.push(worker());
    }
    await Promise.all(workers);
    await this._waitFontsBounded();

    onProgress({
      loaded: items.length,
      total: items.length,
      percent: 100,
      label: '预缓存完成',
      bytesLoaded: totalBytes,
      totalBytes,
      done: true
    });

    return {
      scriptSrc: this.scriptSrc,
      slots: this.slots,
      tier1: this.tier1,
      loaded: items.length,
      total: items.length
    };
  }

  warmTier1(tier1List = null) {
    if (this._tier1Warmed) return;
    const list = Array.isArray(tier1List) ? tier1List : this.tier1;
    if (!list.length) return;
    this._tier1Warmed = true;

    scheduleIdle(() => {
      let idx = 0;
      const pump = () => {
        if (idx >= list.length) return;
        const item = list[idx++];
        this._loadItem(item).finally(() => setTimeout(pump, 140));
      };
      pump();
    });
  }
}
