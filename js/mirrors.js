export class ParabolicMirror {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} angle - radians, normal/facing direction
   * @param {string} id
   */
  constructor(x, y, angle, id) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.targetAngle = angle;
    this.id = id;
    this.radius = 28;
    this.depth = 14;
    this.isHovered = false;
    this.isDragging = false;
    this.isSelected = false;
    this.hoverAmount = 0;
  }

  containsPoint(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    return dx * dx + dy * dy <= (this.radius + 14) * (this.radius + 14);
  }

  rotateBy(deltaRadians) {
    this.targetAngle += deltaRadians;
  }

  update(dt, px, py) {
    this.isHovered = this.containsPoint(px, py);

    if (this.isDragging) {
      this.targetAngle = Math.atan2(py - this.y, px - this.x);
    }

    // Smooth angle interpolation
    let diff = this.targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(dt * 14, 1);

    const hoverTarget = this.isHovered || this.isDragging || this.isSelected ? 1 : 0;
    this.hoverAmount += (hoverTarget - this.hoverAmount) * Math.min(dt * 12, 1);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time
   */
  render(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle mounting gimbal ring
    ctx.strokeStyle =
      this.hoverAmount > 0.05
        ? `rgba(56, 189, 248, ${(0.35 + this.hoverAmount * 0.5).toFixed(2)})`
        : 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = this.hoverAmount > 0.05 ? 2 : 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotate to mirror's facing/normal direction (+X local axis)
    ctx.save();
    ctx.rotate(this.angle);

    // Rear metallic support mount
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-this.depth - 6, -12);
    ctx.lineTo(-this.depth - 12, -8);
    ctx.lineTo(-this.depth - 12, 8);
    ctx.lineTo(-this.depth - 6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Parabolic dish body (thick backing)
    ctx.beginPath();
    ctx.moveTo(4, -this.radius);
    ctx.quadraticCurveTo(-this.depth * 1.4, 0, 4, this.radius);
    ctx.lineTo(-4, this.radius - 2);
    ctx.quadraticCurveTo(-this.depth * 1.8 - 6, 0, -4, -this.radius + 2);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Reflective concave parabolic surface gradient
    const shimmer = 0.5 + Math.sin(time * 2.4 + this.x * 0.02) * 0.25;
    const mirrorGrad = ctx.createLinearGradient(-this.depth, -this.radius, 6, this.radius);
    mirrorGrad.addColorStop(0, '#0ea5e9');
    mirrorGrad.addColorStop(Math.max(0.1, shimmer - 0.15), '#e0f2fe');
    mirrorGrad.addColorStop(Math.min(0.95, shimmer + 0.1), '#ffffff');
    mirrorGrad.addColorStop(1, '#38bdf8');

    ctx.beginPath();
    ctx.moveTo(4, -this.radius);
    ctx.quadraticCurveTo(-this.depth * 1.4, 0, 4, this.radius);
    ctx.strokeStyle = mirrorGrad;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = this.hoverAmount > 0.05 ? 14 : 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Tiny focal axis guide indicator
    ctx.strokeStyle = `rgba(254, 240, 138, ${(0.28 + this.hoverAmount * 0.5).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Focal node dot
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(14, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Selected mirror radial compass ticks
    if (this.isSelected) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (this.radius + 10), Math.sin(a) * (this.radius + 10));
        ctx.lineTo(Math.cos(a) * (this.radius + 15), Math.sin(a) * (this.radius + 15));
        ctx.stroke();
      }
    }

    // Persistent mirror angle indicator badge
    const deg = Math.round(((this.angle * 180) / Math.PI + 360) % 360);
    const active = this.isSelected || this.isHovered || this.isDragging;
    ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.94)' : 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(-30, -this.radius - 28, 60, 16);
    ctx.strokeStyle = active
      ? 'rgba(56, 189, 248, 0.85)'
      : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-30, -this.radius - 28, 60, 16);
    ctx.fillStyle = active ? '#e0f2fe' : '#94a3b8';
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.id} ${deg}°`, 0, -this.radius - 20);

    ctx.restore();
  }
}

export class MirrorSystem {
  /**
   * @param {number} cx - cyclotron center X
   * @param {number} cy - cyclotron center Y
   */
  constructor(cx, cy) {
    // 4 adjustable parabolic mirrors positioned symmetrically inside the containment rings
    this.mirrors = [
      new ParabolicMirror(cx - 210, cy - 110, Math.PI * 0.18, 'M1'),
      new ParabolicMirror(cx + 210, cy - 110, Math.PI * 0.82, 'M2'),
      new ParabolicMirror(cx - 210, cy + 95, -Math.PI * 0.22, 'M3'),
      new ParabolicMirror(cx + 210, cy + 95, -Math.PI * 0.78, 'M4'),
    ];
    this.activeMirror = null;
    this.selectedMirror = this.mirrors[0];
    this.selectedMirror.isSelected = true;
    this._wasPointerDown = false;
  }

  /**
   * Handles mouse wheel fine rotation for the hovered or selected mirror.
   * @param {number} deltaY
   * @param {boolean} fine
   */
  handleWheel(deltaY, fine = false) {
    const target =
      this.mirrors.find((m) => m.isHovered) || this.selectedMirror;
    if (!target) return;
    const stepDeg = fine ? 1 : 5;
    const dir = deltaY > 0 ? 1 : -1;
    target.rotateBy((dir * stepDeg * Math.PI) / 180);
  }

  update(dt, input) {
    const px = input.pointer.x;
    const py = input.pointer.y;
    const down = input.pointer.isDown;
    const justPressed = down && !this._wasPointerDown;
    this._wasPointerDown = down;

    // Begin dragging a single mirror on press
    if (justPressed) {
      const hit = this.mirrors.find((m) => m.containsPoint(px, py));
      if (hit) {
        this.activeMirror = hit;
        hit.isDragging = true;
        if (this.selectedMirror) this.selectedMirror.isSelected = false;
        this.selectedMirror = hit;
        hit.isSelected = true;
      }
    }

    // Release drag
    if (!down && this.activeMirror) {
      this.activeMirror.isDragging = false;
      this.activeMirror = null;
    }

    // Optional Q / E keyboard fine rotation on selected mirror
    if (this.selectedMirror) {
      const rotSpeed = 1.8; // rad/s
      if (input.isKeyDown('KeyQ')) {
        this.selectedMirror.rotateBy(-rotSpeed * dt);
      }
      if (input.isKeyDown('KeyE')) {
        this.selectedMirror.rotateBy(rotSpeed * dt);
      }
    }

    for (const mirror of this.mirrors) {
      mirror.update(dt, px, py);
    }
  }

  render(ctx, time) {
    for (const mirror of this.mirrors) {
      mirror.render(ctx, time);
    }
  }
}
