import { CONFIG } from './config.js';
import { SolarReceiver } from './receivers.js';
import { TrailObstacle } from './obstacles.js';

export class Level3SplitLane {
  constructor() {
    this.completed = false;
    this.elapsed = 0;
    this.finishTime = 0;
  }

  /**
   * Configures dual split-lane sunlight emitters, separate lane targets,
   * and staggered obstacles for Level 3.
   */
  setup(cx, cy, reflection, receivers, obstacles) {
    this.completed = false;
    this.elapsed = 0;
    this.finishTime = 0;

    // Split-lane: two separate sunlight pathways entering from opposite lanes
    reflection.emitters = [
      { x: 165, y: 0, baseAngle: 1.24, swayAmp: 0.035, swaySpeed: 0.45, color: 'golden' },
      { x: CONFIG.WIDTH - 165, y: 0, baseAngle: Math.PI - 1.24, swayAmp: 0.035, swaySpeed: 0.42, color: 'cyan' },
    ];

    // 4 solar receivers split across the left, right, upper, and lower laboratory lanes
    receivers.receivers = [
      new SolarReceiver(cx - 210, cy - 190, 'L1'),
      new SolarReceiver(cx + 210, cy - 190, 'R1'),
      new SolarReceiver(cx - 120, cy + 160, 'L2'),
      new SolarReceiver(cx + 120, cy + 160, 'R2'),
    ];

    const gy = CONFIG.PLAYER.GROUND_Y;
    obstacles.obstacles = [
      new TrailObstacle(194, gy - 102, 12, 102, 0.0, 'OB-1'),
      new TrailObstacle(CONFIG.WIDTH - 206, gy - 102, 12, 102, 2.5, 'OB-2'),
      new TrailObstacle(cx - 6, gy - 122, 12, 122, 1.2, 'OB-3'),
    ];
    for (const ob of obstacles.obstacles) {
      ob.cycleDuration = 4.6;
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
      const bx = CONFIG.WIDTH / 2 - 260;
      const by = CONFIG.HEIGHT - 74;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(bx, by, 520, 26);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(bx, by, 520, 26);

      ctx.fillStyle = '#cffafe';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `LEVEL 3 SPLIT-LANE: Dual beams active — charge all ${receivers.totalCount} targets (${receivers.activatedCount}/${receivers.totalCount})  •  [1] [2]`,
        CONFIG.WIDTH / 2,
        by + 13
      );
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    const cw = 400;
    const ch = 176;
    const cx = CONFIG.WIDTH / 2 - cw / 2;
    const cy = CONFIG.HEIGHT / 2 - ch / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = '#67e8f9';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LEVEL 3 COMPLETE!', CONFIG.WIDTH / 2, cy + 44);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `TIME: ${this.finishTime.toFixed(1)}s   •   HITS: ${hazardHits}`,
      CONFIG.WIDTH / 2,
      cy + 88
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R to replay  •  Press 1 or 2 to switch levels', CONFIG.WIDTH / 2, cy + 132);
    ctx.restore();
  }
}
