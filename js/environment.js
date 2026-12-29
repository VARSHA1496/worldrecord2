import { CONFIG } from './config.js';

export class CyclotronEnvironment {
  /**
   * @param {number} centerX
   * @param {number} centerY
   */
  constructor(centerX, centerY) {
    this.cx = centerX;
    this.cy = centerY;

    // Pre-generate orbiting plasma particles for the containment ring
    this.particles = [];
    const count = 18;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        angle: (i / count) * Math.PI * 2,
        radius: 268 + (i % 3) * 14,
        speed: (0.45 + (i % 4) * 0.12) * (i % 2 === 0 ? 1 : -1),
        size: 1.8 + (i % 3) * 0.7,
        color: i % 3 === 0 ? '#22d3ee' : i % 3 === 1 ? '#38bdf8' : '#a78bfa',
      });
    }

    // Corner laboratory room definitions
    this.rooms = [
      { id: 'control', x: 18, y: 84, w: 176, h: 162, label: 'CTRL-01', accent: '#38bdf8' },
      { id: 'cryo', x: CONFIG.WIDTH - 194, y: 84, w: 176, h: 162, label: 'CRYO-02', accent: '#22d3ee' },
      { id: 'power', x: 18, y: CONFIG.HEIGHT - 216, w: 176, h: 162, label: 'PWR-03', accent: '#f59e0b' },
      { id: 'lab', x: CONFIG.WIDTH - 194, y: CONFIG.HEIGHT - 216, w: 176, h: 162, label: 'DIAG-04', accent: '#10b981' },
    ];
  }

  update(dt) {
    for (const p of this.particles) {
      p.angle += p.speed * dt;
    }
  }

  render(ctx, time) {
    this._drawBaseFloor(ctx, time);
    this._drawMetallicPathways(ctx, time);
    this._drawLabRooms(ctx, time);
    this._drawContainmentRings(ctx, time);
    this._drawEnergyPulseRings(ctx, time);
    this._drawAmbientLights(ctx, time);
    this._drawScientificTicks(ctx);
  }

  _drawEnergyPulseRings(ctx, time) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const progress = ((time * 0.42 + i / 3) % 1);
      const radius = 90 + progress * 215;
      const alpha = (1 - progress) * 0.24;
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
          : `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2.5 - progress * 1.5;
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle vertical radar/diagnostic scan line sweeping gently across the lab
    const scanY = ((time * 65) % (CONFIG.HEIGHT - 64));
    const scanGrad = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 2);
    scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    scanGrad.addColorStop(1, 'rgba(34, 211, 238, 0.08)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 18, CONFIG.WIDTH, 20);
    ctx.restore();
  }

  _drawBaseFloor(ctx, time) {
    const grad = ctx.createRadialGradient(
      this.cx,
      this.cy,
      60,
      this.cx,
      this.cy,
      580
    );
    grad.addColorStop(0, '#0f2340');
    grad.addColorStop(0.55, '#091324');
    grad.addColorStop(1, '#050a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Subtle steel deck plating grid
    ctx.save();
    ctx.strokeStyle = CONFIG.COLORS.GRID_LINE;
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let x = 0; x <= CONFIG.WIDTH; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, CONFIG.HEIGHT);
    }
    for (let y = 0; y <= CONFIG.HEIGHT; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(CONFIG.WIDTH, y + 0.5);
    }
    ctx.stroke();

    // Soft pulsing core under-glow
    const pulse = 0.08 + Math.sin(time * 1.8) * 0.03;
    const coreGlow = ctx.createRadialGradient(this.cx, this.cy, 120, this.cx, this.cy, 330);
    coreGlow.addColorStop(0, `rgba(34, 211, 238, ${(pulse + 0.06).toFixed(3)})`);
    coreGlow.addColorStop(0.6, `rgba(56, 189, 248, ${pulse.toFixed(3)})`);
    coreGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, 330, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawMetallicPathways(ctx, time) {
    ctx.save();

    // Horizontal main catwalk
    this._drawWalkway(ctx, 0, this.cy - 26, CONFIG.WIDTH, 52, true, time);

    // Diagonal conduits linking the 4 lab rooms to the central cyclotron ring
    const links = [
      { x1: 194, y1: 170, x2: this.cx - 190, y2: this.cy - 125, color: '#38bdf8' },
      { x1: CONFIG.WIDTH - 194, y1: 170, x2: this.cx + 190, y2: this.cy - 125, color: '#22d3ee' },
      { x1: 194, y1: CONFIG.HEIGHT - 140, x2: this.cx - 190, y2: this.cy + 125, color: '#f59e0b' },
      { x1: CONFIG.WIDTH - 194, y1: CONFIG.HEIGHT - 140, x2: this.cx + 190, y2: this.cy + 125, color: '#10b981' },
    ];

    for (const link of links) {
      // Metallic casing
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(link.x1, link.y1);
      ctx.lineTo(link.x2, link.y2);
      ctx.stroke();

      // Inner bevel
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(link.x1, link.y1);
      ctx.lineTo(link.x2, link.y2);
      ctx.stroke();

      // Glowing fiber-optic core
      ctx.strokeStyle = link.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 14]);
      ctx.lineDashOffset = -time * 36;
      ctx.beginPath();
      ctx.moveTo(link.x1, link.y1);
      ctx.lineTo(link.x2, link.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _drawWalkway(ctx, x, y, w, h, horizontal, time) {
    ctx.save();
    // Base steel deck
    ctx.fillStyle = '#132036';
    ctx.fillRect(x, y, w, h);

    // Side rails
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y, w, 4);
    ctx.fillRect(x, y + h - 4, w, 4);

    // Grating lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (horizontal) {
      for (let gx = x + 12; gx < x + w; gx += 18) {
        ctx.moveTo(gx, y + 6);
        ctx.lineTo(gx, y + h - 6);
      }
    }
    ctx.stroke();

    // Flowing guide strips
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 20]);
    ctx.lineDashOffset = -time * 28;
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x + w, y + 10);
    ctx.moveTo(x, y + h - 10);
    ctx.lineTo(x + w, y + h - 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawLabRooms(ctx, time) {
    for (const room of this.rooms) {
      ctx.save();
      // Room floor shadow / casing
      this._roundRect(ctx, room.x, room.y, room.w, room.h, 12);
      ctx.fillStyle = 'rgba(10, 18, 34, 0.92)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#334155';
      ctx.stroke();

      // Inner accent trim
      this._roundRect(ctx, room.x + 5, room.y + 5, room.w - 10, room.h - 10, 9);
      ctx.lineWidth = 1;
      ctx.strokeStyle = room.accent;
      ctx.globalAlpha = 0.28;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Room header bar
      ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
      ctx.fillRect(room.x + 12, room.y + 12, 72, 18);
      ctx.fillStyle = room.accent;
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(room.label, room.x + 18, room.y + 21);

      // Blinking status LED
      const ledOn = Math.sin(time * 4 + room.x) > -0.2;
      ctx.fillStyle = ledOn ? room.accent : '#1e293b';
      ctx.beginPath();
      ctx.arc(room.x + room.w - 20, room.y + 21, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Room-specific scientific equipment
      if (room.id === 'control') {
        this._drawControlEquipment(ctx, room, time);
      } else if (room.id === 'cryo') {
        this._drawCryoEquipment(ctx, room, time);
      } else if (room.id === 'power') {
        this._drawPowerEquipment(ctx, room, time);
      } else if (room.id === 'lab') {
        this._drawDiagnosticEquipment(ctx, room, time);
      }

      ctx.restore();
    }
  }

  _drawControlEquipment(ctx, room, time) {
    // Oscilloscope monitor
    const mx = room.x + 18;
    const my = room.y + 44;
    const mw = room.w - 36;
    const mh = 54;
    ctx.fillStyle = '#061325';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, mw, mh);

    // Animated waveform
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= mw - 12; i += 4) {
      const px = mx + 6 + i;
      const py = my + mh / 2 + Math.sin(i * 0.12 + time * 4) * 10 * Math.cos(i * 0.04 - time);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Console keypad buttons
    for (let i = 0; i < 6; i++) {
      const bx = room.x + 20 + i * 23;
      const by = room.y + 114;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : '#1e293b';
      ctx.fillRect(bx, by, 16, 10);
      ctx.fillStyle = (i + Math.floor(time * 2)) % 3 === 0 ? '#22d3ee' : '#334155';
      ctx.fillRect(bx, by + 16, 16, 10);
    }
  }

  _drawCryoEquipment(ctx, room, time) {
    // Three frosted coolant cylinders
    for (let i = 0; i < 3; i++) {
      const cx = room.x + 42 + i * 46;
      const cy = room.y + 92;
      const r = 16;

      ctx.fillStyle = '#0c233a';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55 + Math.sin(time * 2.5 + i) * 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Center frost core
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom manifold pipe
    ctx.fillStyle = '#334155';
    ctx.fillRect(room.x + 24, room.y + 126, room.w - 48, 10);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.6)';
    ctx.fillRect(room.x + 28, room.y + 129, room.w - 56, 4);
  }

  _drawPowerEquipment(ctx, room, time) {
    // Two high-voltage transformer coils
    for (let i = 0; i < 2; i++) {
      const bx = room.x + 28 + i * 68;
      const by = room.y + 48;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, by, 52, 74);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 52, 74);

      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = j % 2 === 0 ? 'rgba(245, 158, 11, 0.7)' : '#0f172a';
        ctx.fillRect(bx + 8, by + 10 + j * 15, 36, 7);
      }
    }

    // Amber power bar
    const level = 0.55 + Math.sin(time * 3) * 0.25;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(room.x + 28, room.y + 132, room.w - 56, 8);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(room.x + 28, room.y + 132, (room.w - 56) * level, 8);
  }

  _drawDiagnosticEquipment(ctx, room, time) {
    // Mini scanner ring
    const sx = room.x + 62;
    const sy = room.y + 94;
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 32, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 22, time * 2.2, time * 2.2 + Math.PI * 1.1);
    ctx.stroke();

    // Sample containment vials
    for (let i = 0; i < 3; i++) {
      const vx = room.x + 114 + i * 16;
      const vy = room.y + 62;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(vx, vy, 10, 60);
      ctx.fillStyle = i === 1 ? '#38bdf8' : '#10b981';
      ctx.globalAlpha = 0.75;
      ctx.fillRect(vx + 2, vy + 18 + (i * 4), 6, 40 - (i * 4));
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.strokeRect(vx, vy, 10, 60);
    }
  }

  _drawContainmentRings(ctx, time) {
    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Outer structural steel ring
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(0, 0, 290, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 304, 0, Math.PI * 2);
    ctx.arc(0, 0, 276, 0, Math.PI * 2);
    ctx.stroke();

    // Counter-rotating magnetic containment arcs
    ctx.save();
    ctx.rotate(time * 0.18);
    for (let i = 0; i < 4; i++) {
      const start = i * (Math.PI / 2) + 0.18;
      const end = start + Math.PI / 2 - 0.45;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 290, start, end);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.rotate(-time * 0.28);
    for (let i = 0; i < 6; i++) {
      const start = i * (Math.PI / 3) + 0.12;
      const end = start + 0.55;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 266, start, end);
      ctx.stroke();
    }
    ctx.restore();

    // 8 radial superconducting magnet coils
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.fillRect(272, -10, 34, 20);
      ctx.strokeRect(272, -10, 34, 20);

      // Glowing coil tip
      const glow = 0.65 + Math.sin(time * 3 + i) * 0.35;
      ctx.fillStyle = `rgba(34, 211, 238, ${glow.toFixed(2)})`;
      ctx.fillRect(267, -5, 6, 10);
      ctx.restore();
    }

    // Inner circular containment ring track with active node indicators
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 238, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 12]);
    ctx.lineDashOffset = time * 24;
    ctx.beginPath();
    ctx.arc(0, 0, 238, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 12 circular containment node LEDs
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const nx = Math.cos(angle) * 238;
      const ny = Math.sin(angle) * 238;
      const active = Math.sin(time * 3.2 - i * 0.6) > 0.2;
      ctx.fillStyle = active ? '#22d3ee' : '#1e293b';
      ctx.beginPath();
      ctx.arc(nx, ny, active ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Orbiting charged particle sparks
    ctx.save();
    for (const p of this.particles) {
      const px = this.cx + Math.cos(p.angle) * p.radius;
      const py = this.cy + Math.sin(p.angle) * p.radius;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawAmbientLights(ctx, time) {
    const lights = [
      { x: this.cx - 320, y: 120, color: '56, 189, 248' },
      { x: this.cx + 320, y: 120, color: '34, 211, 238' },
      { x: this.cx - 320, y: CONFIG.HEIGHT - 95, color: '245, 158, 11' },
      { x: this.cx + 320, y: CONFIG.HEIGHT - 95, color: '16, 185, 129' },
    ];

    ctx.save();
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const alpha = 0.08 + Math.sin(time * 2 + i * 1.4) * 0.025;
      const grad = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, 120);
      grad.addColorStop(0, `rgba(${l.color}, ${(alpha + 0.06).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${l.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 120, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawScientificTicks(ctx) {
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? 250 : 256;
      const outer = 262;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }

  _roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }
}
