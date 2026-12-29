import { CONFIG } from './config.js';

export class Level1Tutorial {
  constructor() {
    this.step = 1; // 1 -> 2 -> 3 -> 4 (complete)
    this.completed = false;
    this.elapsed = 0;
    this.finishTime = 0;
  }

  reset() {
    this.step = 1;
    this.completed = false;
    this.elapsed = 0;
    this.finishTime = 0;
  }

  /**
   * @param {number} dt
   * @param {import('./reflection.js').ReflectionSystem} reflection
   * @param {import('./receivers.js').ReceiverSystem} receivers
   */
  update(dt, reflection, receivers) {
    if (!this.completed) {
      this.elapsed += dt;
    }

    const hitM1 = reflection.hitPoints.some((h) => h.mirrorId === 'M1');
    const activated = receivers.activatedCount;
    const total = receivers.totalCount;

    if (this.step === 1 && hitM1) {
      this.step = 2;
    }
    if (this.step === 2 && activated >= 1) {
      this.step = 3;
    }
    if (!this.completed && activated >= total) {
      this.step = 4;
      this.completed = true;
      this.finishTime = this.elapsed;
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time
   * @param {Array} mirrors
   * @param {number} hazardHits
   */
  render(ctx, time, mirrors, hazardHits) {
    // Highlight target mirror M1 during step 1
    if (this.step === 1 && mirrors[0]) {
      const m = mirrors[0];
      const pulse = 0.5 + Math.sin(time * 6) * 0.35;
      ctx.save();
      ctx.strokeStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius + 18 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (!this.completed) {
      const messages = {
        1: 'STEP 1/3: Drag or scroll M1 to catch the incoming sunlight beam',
        2: 'STEP 2/3: Rotate mirrors to charge Solar Receiver R1 to 100%',
        3: 'STEP 3/3: Align the reflected beam to activate Solar Receiver R2',
      };
      const text = messages[this.step] || '';

      ctx.save();
      const bx = CONFIG.WIDTH / 2 - 240;
      const by = CONFIG.HEIGHT - 74;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(bx, by, 480, 26);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(bx, by, 480, 26);

      ctx.fillStyle = '#e0f2fe';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, CONFIG.WIDTH / 2, by + 13);
      ctx.restore();
      return;
    }

    // Level 1 Complete overlay
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    const cw = 360;
    const ch = 170;
    const cx = CONFIG.WIDTH / 2 - cw / 2;
    const cy = CONFIG.HEIGHT / 2 - ch / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = '#34d399';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LEVEL 1 COMPLETE!', CONFIG.WIDTH / 2, cy + 44);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `TIME: ${this.finishTime.toFixed(1)}s   •   HITS: ${hazardHits}`,
      CONFIG.WIDTH / 2,
      cy + 86
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R to replay the mirror tutorial', CONFIG.WIDTH / 2, cy + 128);
    ctx.restore();
  }
}
