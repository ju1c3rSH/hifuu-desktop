/* assetLoader.js - 异步离主线程解码 + 有限 LRU 贴图缓存 + 空闲前瞻预加载 */

const MAX_DECODED_CACHE = 36;
const MAX_CONCURRENT_PREFETCH = 4;

const scheduleIdle = (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function')
  ? fn => window.requestIdleCallback(fn, { timeout: 400 })
  : fn => setTimeout(fn, 80);

export class AssetLoader {
  constructor(maxCache = MAX_DECODED_CACHE) {
    this.maxCache = maxCache;
    this.probeCache = new Map(); // url -> boolean
    this.decodedLru = new Map(); // url -> HTMLImageElement (oldest first)
    this.inflight = new Map();   // url -> Promise<string|null>
    this._prefetchQueue = [];
    this._activePrefetches = 0;
    this._prefetchScheduled = false;
  }

  _touchLru(url, img) {
    if (this.decodedLru.has(url)) this.decodedLru.delete(url);
    this.decodedLru.set(url, img);
    while (this.decodedLru.size > this.maxCache) {
      const oldestKey = this.decodedLru.keys().next().value;
      const oldImg = this.decodedLru.get(oldestKey);
      this.decodedLru.delete(oldestKey);
      if (oldImg) {
        oldImg.onload = null;
        oldImg.onerror = null;
      }
    }
  }

  load(url) {
    if (!url) return Promise.resolve(null);
    if (this.probeCache.has(url)) {
      if (!this.probeCache.get(url)) return Promise.resolve(null);
      const cached = this.decodedLru.get(url);
      if (cached) {
        this._touchLru(url, cached);
        return Promise.resolve(url);
      }
    }
    if (this.inflight.has(url)) return this.inflight.get(url);

    const promise = new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        img.onload = null;
        img.onerror = null;
        const done = () => {
          this.probeCache.set(url, true);
          this._touchLru(url, img);
          this.inflight.delete(url);
          resolve(url);
        };
        if (typeof img.decode === 'function') {
          img.decode().then(done, done);
        } else {
          done();
        }
      };
      img.onerror = () => {
        img.onload = null;
        img.onerror = null;
        this.probeCache.set(url, false);
        this.inflight.delete(url);
        resolve(null);
      };
      img.src = url;
    });

    this.inflight.set(url, promise);
    return promise;
  }

  async resolveFirst(candidates) {
    for (const url of candidates) {
      if (!url) continue;
      if (this.probeCache.get(url) === false) continue;
      const ok = await this.load(url);
      if (ok) return ok;
    }
    return null;
  }

  _pumpPrefetch() {
    while (this._activePrefetches < MAX_CONCURRENT_PREFETCH && this._prefetchQueue.length > 0) {
      const url = this._prefetchQueue.shift();
      if (!url || this.probeCache.has(url) || this.inflight.has(url)) continue;
      this._activePrefetches++;
      this.load(url).finally(() => {
        this._activePrefetches--;
        if (this._prefetchQueue.length > 0) this._pumpPrefetch();
      });
    }
  }

  preloadAhead(runner, lookahead = 14) {
    if (!runner || !runner.compiled || !runner.compiled.instructions) return;
    if (this._prefetchScheduled) return;
    this._prefetchScheduled = true;

    scheduleIdle(() => {
      this._prefetchScheduled = false;
      const insList = runner.compiled.instructions;
      const start = Math.max(0, runner.pc || 0);
      const end = Math.min(insList.length, start + lookahead);
      const urls = new Set();

      for (let i = start; i < end; i++) {
        const ins = insList[i];
        if (!ins) continue;
        if (ins.op === 'SCENE') {
          const sc = runner.compiled.scenes[ins.sceneId];
          if (sc) {
            if (sc.bg) urls.add(sc.bg);
            if (sc.fg) urls.add(sc.fg);
          }
        } else if (ins.op === 'CG') {
          if (ins.img) urls.add(ins.img);
        } else if (ins.op === 'CHAR') {
          const ch = runner.compiled.chars[ins.charId];
          if (ch) urls.add(`${ch.dir}/${ins.pose}_${ins.expr}.png`);
        } else if (ins.op === 'SHOW_PROP') {
          if (ins.img) urls.add(ins.img);
        }
      }

      for (const u of urls) {
        if (!this.probeCache.has(u) && !this._prefetchQueue.includes(u)) {
          this._prefetchQueue.push(u);
        }
      }
      this._pumpPrefetch();
    });
  }
}

export const assetLoader = new AssetLoader();
