export class ParticleTrailSystem {
  /**
   * @param {number} cx - cyclotron center X
   * @param {number} cy - cyclotron center Y
   */
  constructor(cx, cy) {
    this.cx = cx;
    this.cy = cy;
    this.particles = [];
    this.decayRings = [];
    this.spawnTimer = 0;
    this.helixAngle = 0;
    this.vortexAngle = 0;
    this.dangerLevel = 0; // 0..1 based on nearby radioactive particle density
    this.isDangerActive = false;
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

    let nearbyCount = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // Exponential drag / damping as particles lose energy
      p.vx *= 1 - Math.min(dt * 1.4, 0.9);
      p.vy *= 1 - Math.min(dt * 0.8, 0.9);
      p.life -= dt;

      // Measure radioactive density near the player
      const dx = p.x - player.x;
      const dy = p.y - (player.y - 28);
      if (dx * dx + dy * dy <= 110 * 110) {
        nearbyCount++;
      }

      if (p.life <= 0) {
        // Spawn a tiny fading disappearance ring when radioactive embers expire
        if (this.decayRings.length < 24) {
          this.decayRings.push({
            x: p.x,
            y: p.y,
            radius: Math.max(2, p.size * 0.6),
            color: p.color,
            life: 0.25,
            maxLife: 0.25,
          });
        }
        this.particles.splice(i, 1);
      }
    }

    // Update disappearance rings
    for (let i = this.decayRings.length - 1; i >= 0; i--) {
      const ring = this.decayRings[i];
      ring.radius += dt * 32;
      ring.life -= dt;
      if (ring.life <= 0) {
        this.decayRings.splice(i, 1);
      }
    }

    // Smooth danger warning meter
    const targetDanger = Math.min(1, nearbyCount / 14);
    this.dangerLevel += (targetDanger - this.dangerLevel) * Math.min(dt * 6, 1);
    this.isDangerActive = this.dangerLevel >= 0.45;
  }

  render(ctx, time = 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      // Cubic fade-out + flicker right before disappearance
      const flicker = ratio < 0.25 ? 0.6 + Math.sin(time * 40 + p.x) * 0.4 : 1;
      const alpha = Math.pow(ratio, 1.4) * 0.8 * flicker;
      const radius = p.size * (0.25 + ratio * 0.75);

      ctx.globalAlpha = Math.max(0, alpha);
      // Color shifts warm amber/red as particle decays into low-life stage
      ctx.fillStyle = ratio < 0.28 ? '#f59e0b' : p.color;
      ctx.shadowColor = ratio < 0.28 ? '#ef4444' : p.glow;
      ctx.shadowBlur = 10 * ratio;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fading disappearance rings
    ctx.shadowBlur = 0;
    for (const ring of this.decayRings) {
      const r = Math.max(0, ring.life / ring.maxLife);
      ctx.globalAlpha = r * 0.45;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Display particle danger warning banner when local radiation is elevated
    if (this.isDangerActive) {
      const critical = this.dangerLevel >= 0.75;
      const pulse = 0.65 + Math.sin(time * 10) * 0.35;
      const color = critical ? '#ef4444' : '#f59e0b';
      const label = critical
        ? '⚠ CRITICAL PARTICLE DECAY ZONE'
        : '⚠ PARTICLE RADIATION WARNING';

      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(350, 96, 260, 24);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(350, 96, 260, 24);
      ctx.fillStyle = color;
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 480, 108);
      ctx.restore();
    }
  }
}
