import { CONFIG } from './config.js';

export class SunlightSystem {
  constructor() {
    // Overhead directional skylight apertures & sweeping beam definitions
    this.beams = [
      {
        originX: 165,
        baseAngle: 0.24,
        swayAmp: 0.09,
        swaySpeed: 0.45,
        topWidth: 46,
        bottomWidth: 165,
        length: 690,
        phase: 0.0,
        color: '253, 224, 71', // warm golden sunlight
        alpha: 0.11,
      },
      {
        originX: 480,
        baseAngle: 0.16,
        swayAmp: 0.07,
        swaySpeed: 0.34,
        topWidth: 68,
        bottomWidth: 230,
        length: 710,
        phase: 1.7,
        color: '254, 240, 138', // bright pale solar shaft
        alpha: 0.13,
      },
      {
        originX: 790,
        baseAngle: 0.2,
        swayAmp: 0.08,
        swaySpeed: 0.4,
        topWidth: 50,
        bottomWidth: 175,
        length: 690,
        phase: 3.1,
        color: '186, 230, 253', // filtered cool skylight
        alpha: 0.1,
      },
    ];

    // Floating dust motes illuminated inside the sunlight shafts
    this.motes = [];
    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: Math.random() * CONFIG.WIDTH,
        y: Math.random() * (CONFIG.HEIGHT - 60),
        vx: (Math.random() - 0.35) * 14,
        vy: 6 + Math.random() * 10,
        size: 1 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt) {
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      if (m.y > CONFIG.PLAYER.GROUND_Y - 6) {
        m.y = -6;
        m.x = Math.random() * CONFIG.WIDTH;
      }
      if (m.x < -10) m.x = CONFIG.WIDTH + 10;
      if (m.x > CONFIG.WIDTH + 10) m.x = -10;
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time
   */
  render(ctx, time) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const beam of this.beams) {
      const angle = beam.baseAngle + Math.sin(time * beam.swaySpeed + beam.phase) * beam.swayAmp;
      const shimmer = 0.85 + Math.sin(time * 2.1 + beam.phase) * 0.15;
      const dx = Math.sin(angle) * beam.length;
      const dy = Math.cos(angle) * beam.length;

      const x1 = beam.originX - beam.topWidth / 2;
      const x2 = beam.originX + beam.topWidth / 2;
      const x3 = beam.originX + dx + beam.bottomWidth / 2;
      const x4 = beam.originX + dx - beam.bottomWidth / 2;

      // Overhead emitter glow at skylight aperture
      const capGrad = ctx.createRadialGradient(
        beam.originX,
        0,
        4,
        beam.originX,
        0,
        beam.topWidth * 1.35
      );
      capGrad.addColorStop(0, `rgba(${beam.color}, ${(beam.alpha * 1.8 * shimmer).toFixed(3)})`);
      capGrad.addColorStop(1, `rgba(${beam.color}, 0)`);
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.arc(beam.originX, 0, beam.topWidth * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Volumetric directional light ray polygon
      const rayGrad = ctx.createLinearGradient(
        beam.originX,
        0,
        beam.originX + dx,
        dy
      );
      rayGrad.addColorStop(0, `rgba(${beam.color}, ${(beam.alpha * 1.35 * shimmer).toFixed(3)})`);
      rayGrad.addColorStop(0.55, `rgba(${beam.color}, ${(beam.alpha * 0.75 * shimmer).toFixed(3)})`);
      rayGrad.addColorStop(1, `rgba(${beam.color}, 0)`);

      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x2, 0);
      ctx.lineTo(x3, dy);
      ctx.lineTo(x4, dy);
      ctx.closePath();
      ctx.fill();

      // Animated bright inner core ray streak
      const coreOffset = Math.sin(time * 0.8 + beam.phase) * 0.2;
      const cxTop = beam.originX + beam.topWidth * coreOffset;
      const cxBot = beam.originX + dx + beam.bottomWidth * coreOffset;
      ctx.strokeStyle = `rgba(${beam.color}, ${(beam.alpha * 0.9 * shimmer).toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cxTop, 0);
      ctx.lineTo(cxBot, dy);
      ctx.stroke();
    }

    // Sparkle dust motes drifting through the sunlight
    for (const m of this.motes) {
      const twinkle = 0.25 + (Math.sin(time * 3 + m.phase) * 0.5 + 0.5) * 0.55;
      ctx.fillStyle = `rgba(254, 243, 199, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
