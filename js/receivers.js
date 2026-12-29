export class SolarReceiver {
  /**
   * @param {number} x
   * @param {number} y
   * @param {string} id
   */
  constructor(x, y, id) {
    this.x = x;
    this.y = y;
    this.id = id;
    this.radius = 22;
    this.charge = 0; // 0..1
    this.isHit = false;
    this.isActivated = false;
    this.pulseWave = 0;
  }

  /**
   * Checks if a ray segment (x1,y1)-(x2,y2) intersects this receiver circle.
   */
  intersectsSegment(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.0001) return false;

    const t = Math.max(
      0,
      Math.min(1, ((this.x - x1) * dx + (this.y - y1) * dy) / lenSq)
    );
    const closestX = x1 + t * dx;
    const closestY = y1 + t * dy;
    const distSq = (this.x - closestX) ** 2 + (this.y - closestY) ** 2;
    return distSq <= (this.radius + 4) ** 2;
  }

  update(dt, segments) {
    this.isHit = false;
    for (const seg of segments) {
      if (this.intersectsSegment(seg.x1, seg.y1, seg.x2, seg.y2)) {
        this.isHit = true;
        break;
      }
    }

    const wasActivated = this.isActivated;
    if (this.isHit) {
      this.charge = Math.min(1, this.charge + dt * 0.9);
    } else {
      this.charge = Math.max(0, this.charge - dt * 0.45);
    }

    this.isActivated = this.charge >= 0.99;

    // Trigger expanding pulse wave on fresh activation
    if (this.isActivated && !wasActivated) {
      this.pulseWave = 1;
    }
    if (this.pulseWave > 0) {
      this.pulseWave = Math.max(0, this.pulseWave - dt * 1.4);
    }
  }

  render(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Expanding activation shockwave ring
    if (this.pulseWave > 0) {
      const waveRadius = this.radius + (1 - this.pulseWave) * 44;
      ctx.strokeStyle = `rgba(16, 185, 129, ${(this.pulseWave * 0.85).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, waveRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer ambient glow
    const glowColor = this.isActivated
      ? '16, 185, 129'
      : this.isHit
      ? '253, 224, 71'
      : '56, 189, 248';
    const glowAlpha = this.isActivated ? 0.42 : this.isHit ? 0.32 : 0.14;
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, this.radius * 2.1);
    glow.addColorStop(0, `rgba(${glowColor}, ${glowAlpha})`);
    glow.addColorStop(1, `rgba(${glowColor}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Metallic housing
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = this.isActivated ? '#10b981' : '#475569';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Charge progress arc
    if (this.charge > 0.01) {
      ctx.strokeStyle = this.isActivated ? '#34d399' : '#fde047';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        this.radius + 6,
        -Math.PI / 2,
        -Math.PI / 2 + this.charge * Math.PI * 2
      );
      ctx.stroke();
    }

    // Rotating internal collector vanes
    ctx.save();
    ctx.rotate(time * (this.isActivated ? 3.5 : this.isHit ? 2.0 : 0.5));
    ctx.strokeStyle = this.isActivated
      ? 'rgba(52, 211, 153, 0.85)'
      : 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * (this.radius - 5), Math.sin(a) * (this.radius - 5));
      ctx.stroke();
    }
    ctx.restore();

    // Glowing photovoltaic core
    const pulse = 1 + Math.sin(time * (this.isActivated ? 7 : 3)) * 0.14;
    ctx.fillStyle = this.isActivated
      ? '#34d399'
      : this.isHit
      ? '#fef08a'
      : '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, 7 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Label / charge readout
    ctx.fillStyle = this.isActivated ? '#6ee7b7' : '#cbd5e1';
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pct = Math.round(this.charge * 100);
    ctx.fillText(
      this.isActivated ? `${this.id} ACTIVE` : `${this.id} ${pct}%`,
      0,
      this.radius + 16
    );

    ctx.restore();
  }
}

export class ReceiverSystem {
  /**
   * @param {number} cx - cyclotron center X
   * @param {number} cy - cyclotron center Y
   */
  constructor(cx, cy) {
    this.receivers = [
      new SolarReceiver(cx + 125, cy - 175, 'R1'),
      new SolarReceiver(cx, cy + 165, 'R2'),
    ];
  }

  get activatedCount() {
    return this.receivers.filter((r) => r.isActivated).length;
  }

  get totalCount() {
    return this.receivers.length;
  }

  update(dt, segments) {
    for (const receiver of this.receivers) {
      receiver.update(dt, segments);
    }
  }

  render(ctx, time) {
    for (const receiver of this.receivers) {
      receiver.render(ctx, time);
    }
  }
}
