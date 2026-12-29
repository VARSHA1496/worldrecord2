import { CONFIG } from './config.js';

const MAX_BOUNCES = 6;
const MAX_RAY_LENGTH = 1200;

export class ReflectionSystem {
  constructor() {
    this.segments = [];
    this.hitPoints = [];
    // Default single sunlight emitter (overridden for split-lane Level 3)
    this.emitters = [
      { x: 165, y: 0, baseAngle: 1.24, swayAmp: 0.04, swaySpeed: 0.45, color: 'golden' },
    ];
  }

  /**
   * Traces rays from all active overhead sunlight apertures through the mirror system.
   * Uses the law of reflection: r = d - 2(d · n)n
   *
   * @param {Array<{x: number, y: number, angle: number, radius: number, id: string}>} mirrors
   * @param {number} time
   */
  update(mirrors, time) {
    this.segments = [];
    this.hitPoints = [];

    for (const emitter of this.emitters) {
      let ox = emitter.x;
      let oy = emitter.y;
      const baseAngle =
        emitter.baseAngle + Math.sin(time * (emitter.swaySpeed || 0.45)) * (emitter.swayAmp || 0.04);
      let dx = Math.cos(baseAngle);
      let dy = Math.sin(baseAngle);
      let lastMirror = null;

      for (let bounce = 0; bounce < MAX_BOUNCES; bounce++) {
        let closestT = MAX_RAY_LENGTH;
        let hitMirror = null;
        let hitX = ox + dx * MAX_RAY_LENGTH;
        let hitY = oy + dy * MAX_RAY_LENGTH;
        let hitNx = 0;
        let hitNy = 0;

        // Test ray against screen boundaries
        const boundT = this._intersectBounds(ox, oy, dx, dy);
        if (boundT < closestT) {
          closestT = boundT;
          hitX = ox + dx * closestT;
          hitY = oy + dy * closestT;
        }

        // Test ray against every mirror's front reflective plane
        for (const m of mirrors) {
          if (m === lastMirror) continue;

          const nx = Math.cos(m.angle);
          const ny = Math.sin(m.angle);

          // Only reflect if hitting the reflective front face (d · n < 0)
          const denom = dx * nx + dy * ny;
          if (denom >= -0.001) continue;

          // Distance along ray to mirror center plane
          const t = ((m.x - ox) * nx + (m.y - oy) * ny) / denom;
          if (t <= 2 || t >= closestT) continue;

          const ix = ox + dx * t;
          const iy = oy + dy * t;

          // Check if hit lies within the mirror dish radius along its tangent
          const tx = -ny;
          const ty = nx;
          const along = (ix - m.x) * tx + (iy - m.y) * ty;
          if (Math.abs(along) <= m.radius + 4) {
            closestT = t;
            hitMirror = m;
            hitX = ix;
            hitY = iy;
            hitNx = nx;
            hitNy = ny;
          }
        }

        this.segments.push({
          x1: ox,
          y1: oy,
          x2: hitX,
          y2: hitY,
          bounce,
          color: emitter.color || 'golden',
        });

        if (!hitMirror) break;

        this.hitPoints.push({
          x: hitX,
          y: hitY,
          mirrorId: hitMirror.id,
        });

        // Compute reflected ray direction: r = d - 2(d · n)n
        const dot = dx * hitNx + dy * hitNy;
        const rx = dx - 2 * dot * hitNx;
        const ry = dy - 2 * dot * hitNy;
        const len = Math.hypot(rx, ry) || 1;

        dx = rx / len;
        dy = ry / len;
        // Nudge slightly off mirror surface to avoid self-intersection
        ox = hitX + dx * 2;
        oy = hitY + dy * 2;
        lastMirror = hitMirror;
      }
    }
  }

  _intersectBounds(ox, oy, dx, dy) {
    let minT = MAX_RAY_LENGTH;
    const maxY = CONFIG.PLAYER.GROUND_Y;

    if (dx > 0.0001) minT = Math.min(minT, (CONFIG.WIDTH - ox) / dx);
    if (dx < -0.0001) minT = Math.min(minT, (0 - ox) / dx);
    if (dy > 0.0001) minT = Math.min(minT, (maxY - oy) / dy);
    if (dy < -0.0001) minT = Math.min(minT, (0 - oy) / dy);

    return Math.max(0, minT);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time
   */
  render(ctx, time) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (const seg of this.segments) {
      const fade = Math.max(0.45, 1 - seg.bounce * 0.1);
      const isCyan = seg.color === 'cyan';

      // Outer halo
      ctx.strokeStyle = isCyan
        ? `rgba(34, 211, 238, ${(0.22 * fade).toFixed(3)})`
        : `rgba(253, 224, 71, ${(0.22 * fade).toFixed(3)})`;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Crisp bright core beam
      ctx.strokeStyle = isCyan
        ? `rgba(103, 232, 249, ${(0.64 * fade).toFixed(3)})`
        : `rgba(254, 240, 138, ${(0.62 * fade).toFixed(3)})`;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Inner white core filament
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.88 * fade).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Animated traveling light pulses along the reflection path
      ctx.strokeStyle = `rgba(255, 251, 235, ${(0.75 * fade).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 38]);
      ctx.lineDashOffset = -time * 140;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Specular flare at every mirror reflection point
    for (const hit of this.hitPoints) {
      const pulse = 1 + Math.sin(time * 8) * 0.15;
      const grad = ctx.createRadialGradient(hit.x, hit.y, 1, hit.x, hit.y, 20 * pulse);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.35, 'rgba(254, 240, 138, 0.7)');
      grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, 20 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
