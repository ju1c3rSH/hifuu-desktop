/* fxCanvas.js - 兼容适配器（底层已升级为 public/js/fx 可插拔多层画布架构） */
import { FxOverlay, fxRegistry } from '../fx/index.js';

export class FxCanvas {
  constructor(canvas) {
    this.overlay = new FxOverlay({
      canvases: { front: canvas },
      layers: ['front'],
      registry: fxRegistry
    });
  }

  resize() { this.overlay.resize(); }
  setModes(modes = []) { this.overlay.setState(modes); }
  start() { this.overlay.start(); }
  stop() { this.overlay.stop(); }
  destroy() { this.overlay.destroy(); }
}

export { FxOverlay, fxRegistry };
