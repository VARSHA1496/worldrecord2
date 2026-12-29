import { CONFIG } from './config.js';
import { SolarReceiver } from './receivers.js';
import { TrailObstacle } from './obstacles.js';

export class Level2Puzzle {
  constructor() {
    this.completed = false;
    this.elapsed = 0;
    this.finishTime = 0;
  }

  /**
   * Configures receivers and challenging particle obstacles for Level 2.
   */
  setup(cx, cy, receivers, obstacles) {
    this.completed = false;
    this.elapsed = 0;
    this.finishTime = 0;

    // 3 solar receivers positioned for multi-bounce dual-target alignment
    receivers.receivers = [
      new SolarReceiver(cx + 150, cy - 170, 'R1'),
      new SolarReceiver(cx - 145, cy + 155, 'R2'),
      new SolarReceiver(cx + 155, cy + 145, 'R3'),
    ];

    const gy = CONFIG.PLAYER.GROUND_Y;
    // Challenging faster-cycling radioactive barriers including a central core gate
    obstacles.obstacles = [
      new TrailObstacle(194, gy - 102, 12, 102, 0.0, 'OB-1'),
      new TrailObstacle(CONFIG.WIDTH - 206, gy - 102, 12, 102, 2.2, 'OB-2'),
      new TrailObstacle(cx - 6, gy - 122, 12, 122, 4.1, 'OB-3'),
    ];
    for (const ob of obstacles.obstacles) {
      ob.cycleDuration = 5.0; // Faster hazard cycle in Level 2
    }
    obstacles.hitCount = 0;
  }

  update(dt, receivers) {
    if (!this.completed) {
      this.elapsed += dt;
      if (receivers.activatedCount >= receivers.totalCount) {
        this.completed = true;
        this.finishTime = this.elapsed;
      }
    }
  }

  render(ctx, hazardHits, receivers) {
    if (!this.completed) {
      ctx.save();
      const bx = CONFIG.WIDTH / 2 - 245;
      const by = CONFIG.HEIGHT - 74;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(bx, by, 490, 26);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.75)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(bx, by, 490, 26);

      ctx.fillStyle = '#ede9fe';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `LEVEL 2: Bounce beam to activate all ${receivers.totalCount} receivers (${receivers.activatedCount}/${receivers.totalCount})  •  [1] Level 1`,
        CONFIG.WIDTH / 2,
        by + 13
      );
      ctx.restore();
      return;
    }

    // Level 2 Complete overlay
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.6)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    const cw = 380;
    const ch = 176;
    const cx = CONFIG.WIDTH / 2 - cw / 2;
    const cy = CONFIG.HEIGHT / 2 - ch / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LEVEL 2 COMPLETE!', CONFIG.WIDTH / 2, cy + 44);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `TIME: ${this.finishTime.toFixed(1)}s   •   HITS: ${hazardHits}`,
      CONFIG.WIDTH / 2,
      cy + 88
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R to replay  •  Press 1 for Level 1', CONFIG.WIDTH / 2, cy + 132);
    ctx.restore();
  }
}
