export class ParticleTrailSystem {
  /**
   * @param {number} cx - cyclotron center X
   * @param {number} cy - cyclotron center Y
   */
  constructor(cx, cy) {
    this.cx = cx;
    this.cy = cy;
    this.particles = [];
    this.spawnTimer = 0;
    this.helixAngle = 0;
    this.vortexAngle = 0;
  }

  /**
   * @param {number} dt
   * @param {{x: number, y: number, vx: number, isGrounded: boolean, inZeroFriction: boolean}} player
   */
  update(dt, player) {
    this.helixAngle += dt * 1.65;
    this.vortexAngle += dt * 2.4;
    this.spawnTimer += dt;

    // Pattern 1: Double-helix radioactive orbital trail around the containment ring
    if (this.spawnTimer >= 0.03) {
      this.spawnTimer = 0;
      const r = 212;
      const wave = Math.sin(this.helixAngle * 3) * 14;

      // Strand A (lime radioactive green)
      this.particles.push({
        x: this.cx + Math.cos(this.helixAngle) * (r + wave),
        y: this.cy + Math.sin(this.helixAngle) * (r + wave),
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        size: 3.4,
        color: '#a3e635',
        glow: '#84cc16',
        life: 0.75,
        maxLife: 0.75,
      });

      // Strand B (cyan opposite phase)
      const opp = this.helixAngle + Math.PI;
      this.particles.push({
        x: this.cx + Math.cos(opp) * (r - wave),
        y: this.cy + Math.sin(opp) * (r - wave),
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        size: 3.0,
        color: '#22d3ee',
        glow: '#06b6d4',
        life: 0.75,
        maxLife: 0.75,
      });

      // Pattern 2: Rising radioactive vortex embers near the cyclotron core
      const vr = 36 + Math.random() * 58;
      this.particles.push({
        x: this.cx + Math.cos(this.vortexAngle) * vr,
        y: this.cy + Math.sin(this.vortexAngle) * vr,
        vx: -Math.sin(this.vortexAngle) * 26,
        vy: -22 - Math.random() * 18,
        size: 2.2 + Math.random() * 1.4,
        color: Math.random() > 0.45 ? '#4ade80' : '#c084fc',
        glow: '#4ade80',
        life: 0.9,
        maxLife: 0.9,
      });
    }

    // Pattern 3: Dynamic radioactive trail behind the moving scientist
    const speed = Math.abs(player.vx);
    if (speed > 25 && Math.random() < (player.inZeroFriction ? 0.85 : 0.45)) {
      this.particles.push({
        x: player.x + (Math.random() - 0.5) * 12,
        y: player.y - 4 - Math.random() * 12,
        vx: -player.vx * 0.14 + (Math.random() - 0.5) * 20,
        vy: -14 - Math.random() * 24,
        size: player.inZeroFriction ? 3.5 : 2.6,
        color: player.inZeroFriction ? '#22d3ee' : '#a3e635',
        glow: player.inZeroFriction ? '#22d3ee' : '#4ade80',
        life: 0.5,
        maxLife: 0.5,
      });
    }

    // Integrate & expire particles (cap count for smooth 60 FPS)
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      const radius = p.size * (0.4 + ratio * 0.6);

      ctx.globalAlpha = ratio * 0.78;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }
}
