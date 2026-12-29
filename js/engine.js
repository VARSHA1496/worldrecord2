import { CONFIG } from './config.js';

export class GameEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ update?: (dt: number, engine: GameEngine) => void, render?: (ctx: CanvasRenderingContext2D, engine: GameEngine) => void }} scene
   */
  constructor(canvas, scene) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = scene;

    this.width = CONFIG.WIDTH;
    this.height = CONFIG.HEIGHT;

    this.isRunning = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsedTime = 0;

    // FPS tracking
    this.fps = 60;
    this._frameCount = 0;
    this._fpsTimer = 0;

    this.handleResize = this.handleResize.bind(this);
    this.loop = this.loop.bind(this);

    this.setupCanvas();
    window.addEventListener('resize', this.handleResize);
  }

  setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  handleResize() {
    this.setupCanvas();
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.handleResize);
  }

  loop(now) {
    if (!this.isRunning) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // Clamp delta time for smooth, stable simulation
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_SECONDS);
    this.elapsedTime += dt;

    // Update FPS once per half-second
    this._frameCount += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    if (this.scene && typeof this.scene.update === 'function') {
      this.scene.update(dt, this);
    }

    this.ctx.clearRect(0, 0, this.width, this.height);
    if (this.scene && typeof this.scene.render === 'function') {
      this.scene.render(this.ctx, this);
    }

    this.rafId = requestAnimationFrame(this.loop);
  }
}
