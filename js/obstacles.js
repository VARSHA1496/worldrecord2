import { CONFIG } from './config.js';

export class TrailObstacle {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} height
   * @param {number} cycleOffset
   * @param {string} id
   */
  constructor(x, y, width, height, cycleOffset, id) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.cycleOffset = cycleOffset;
    this.id = id;

    this.cycleDuration = 6.5; // seconds
    this.state = 'offline'; // 'offline' | 'warning' | 'active'
    this.timeToActive = 0;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  update(elapsedTime) {
    const t = (elapsedTime + this.cycleOffset) % this.cycleDuration;
    if (t < 2.4) {
      this.state = 'offline';
      this.timeToActive = 2.4 + 1.5 - t;
    } else if (t < 3.9) {
      this.state = 'warning';
      this.timeToActive = 3.9 - t;
    } else {
      this.state = 'active';
      this.timeToActive = 0;
    }
  }

  render(ctx, time) {
    ctx.save();
    const cx = this.x + this.width / 2;

    if (this.state === 'warning') {
      const pulse = 0.4 + Math.sin(time * 16) * 0.35;
      // Dashed warning laser guide
      ctx.strokeStyle = `rgba(245, 158, 11, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, this.y);
      ctx.lineTo(cx, this.y + this.height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Warning countdown tag
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(cx - 42, this.y - 24, 84, 18);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 42, this.y - 24, 84, 18);
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⚠ ${this.timeToActive.toFixed(1)}s`, cx, this.y - 15);
    } else if (this.state === 'active') {
      // Active radioactive trail barrier blocking the pathway
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fillRect(this.x - 4, this.y, this.width + 8, this.height);

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      for (let y = this.y; y <= this.y + this.height; y += 8) {
        const jitter = Math.sin(y * 0.25 + time * 26) * 4;
        if (y === this.y) ctx.moveTo(cx + jitter, y);
        else ctx.lineTo(cx + jitter, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Active hazard label
      ctx.fillStyle = '#fca5a5';
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BLOCKED', cx, this.y - 15);
    }

    // Emitter anchor plates at top and bottom of doorway
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle =
      this.state === 'active'
        ? '#ef4444'
        : this.state === 'warning'
        ? '#f59e0b'
        : '#475569';
    ctx.lineWidth = 1.5;
    ctx.fillRect(this.x - 2, this.y - 4, this.width + 4, 6);
    ctx.strokeRect(this.x - 2, this.y - 4, this.width + 4, 6);
    ctx.fillRect(this.x - 2, this.y + this.height - 2, this.width + 4, 6);
    ctx.strokeRect(this.x - 2, this.y + this.height - 2, this.width + 4, 6);

    ctx.restore();
  }
}

export class ObstacleSystem {
  constructor() {
    const gy = CONFIG.PLAYER.GROUND_Y;
    this.obstacles = [
      // Left doorway radioactive barrier
      new TrailObstacle(194, gy - 102, 12, 102, 0.0, 'OB-1'),
      // Right doorway radioactive barrier
      new TrailObstacle(CONFIG.WIDTH - 206, gy - 102, 12, 102, 3.2, 'OB-2'),
    ];
    this.hitCount = 0;
    this.hitCooldown = 0;
    this.flashTimer = 0;
  }

  /**
   * @param {number} dt
   * @param {number} elapsedTime
   * @param {import('./player.js').ScientistPlayer} player
   */
  update(dt, elapsedTime, player) {
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    const pb = player.getBounds();

    for (const ob of this.obstacles) {
      ob.update(elapsedTime);

      if (ob.state === 'active' && this.hitCooldown <= 0) {
        const b = ob.getBounds();
        const hit =
          pb.x < b.x + b.width &&
          pb.x + pb.width > b.x &&
          pb.y < b.y + b.height &&
          pb.y + pb.height > b.y;

        if (hit) {
          this.hitCount++;
          this.hitCooldown = 0.75;
          this.flashTimer = 0.35;
          // Push player safely back out of the active trail barrier
          const obCenter = b.x + b.width / 2;
          player.vx = player.x < obCenter ? -240 : 240;
          player.vy = -220;
          player.isGrounded = false;
        }
      }
    }
  }

  render(ctx, time) {
    for (const ob of this.obstacles) {
      ob.render(ctx, time);
    }

    // Subtle red edge flash on hazard collision
    if (this.flashTimer > 0) {
      const alpha = (this.flashTimer / 0.35) * 0.32;
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
      ctx.restore();
    }
  }
}
