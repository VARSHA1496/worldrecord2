import { CONFIG } from './config.js';

export class ChallengeTimer {
  constructor() {
    this.timeLimits = {
      1: 60,
      2: 75,
      3: 90,
    };
    this.remaining = 60;
    this.limit = 60;
    this.expired = false;
    this.paused = false;
  }

  start(levelNum) {
    this.limit = this.timeLimits[levelNum] || 60;
    this.remaining = this.limit;
    this.expired = false;
    this.paused = false;
  }

  update(dt, isLevelComplete) {
    if (isLevelComplete) {
      this.paused = true;
      return;
    }
    if (this.expired || this.paused) return;

    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining <= 0) {
      this.expired = true;
    }
  }

  renderHUD(ctx, time) {
    const low = this.remaining <= 20;
    const critical = this.remaining <= 10;
    const pulse = critical ? 0.65 + Math.sin(time * 10) * 0.35 : 1;

    ctx.save();
    ctx.globalAlpha = pulse;
    const x = CONFIG.WIDTH / 2 - 58;
    const y = 8;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(x, y, 116, 20);
    ctx.strokeStyle = critical ? '#ef4444' : low ? '#f59e0b' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(x, y, 116, 20);

    ctx.fillStyle = critical ? '#f87171' : low ? '#fde68a' : '#e0f2fe';
    ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`TIME: ${this.remaining.toFixed(1)}s`, CONFIG.WIDTH / 2, y + 10);
    ctx.restore();
  }

  renderExpiredOverlay(ctx) {
    if (!this.expired) return;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    const cw = 360;
    const ch = 154;
    const cx = CONFIG.WIDTH / 2 - cw / 2;
    const cy = CONFIG.HEIGHT / 2 - ch / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = '#f87171';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TIME EXPIRED!', CONFIG.WIDTH / 2, cy + 48);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R to retry the timed challenge', CONFIG.WIDTH / 2, cy + 104);
    ctx.restore();
  }
}
