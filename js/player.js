import { CONFIG } from './config.js';

export class ScientistPlayer {
  /**
   * @param {number} x
   * @param {number} y - feet Y position on the ground
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.groundY = y;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.isGrounded = true;

    this.state = 'idle'; // 'idle' | 'walk' | 'jump' | 'fall'
    this.animTime = 0;
    this.landSquash = 0;
    this.jumpWasPressed = false;
    this.leftWasPressed = false;
    this.rightWasPressed = false;
    this.stepRemaining = 0;
    this.stepDir = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.inHighFriction = false;
    this.inZeroFriction = false;
    this.frictionFactor = 1;
    this.effectiveFriction = 1;
    this.frictionMode = 'normal'; // 'normal' | 'high' | 'zero'
    this.transitionTimer = 0;
    this.transitionLabel = '';
    this.transitionColor = '#38bdf8';
    this.transitionParticles = [];
  }

  /**
   * Returns the player's axis-aligned bounding box (AABB) in canvas coordinates.
   */
  getBounds() {
    const halfW = CONFIG.PLAYER.WIDTH / 2;
    return {
      x: this.x - halfW,
      y: this.y - CONFIG.PLAYER.HEIGHT,
      width: CONFIG.PLAYER.WIDTH,
      height: CONFIG.PLAYER.HEIGHT,
    };
  }

  /**
   * @param {number} dt
   * @param {import('./input.js').InputManager} input
   * @param {Array<{x: number, y: number, width: number, height: number}>} [colliders]
   * @param {Array<{x: number, y: number, width: number, height: number, multiplier: number, label: string}>} [frictionZones]
   */
  update(dt, input, colliders = [], frictionZones = []) {
    const p = CONFIG.PLAYER;

    // Detect if the scientist is currently inside a high-friction or zero-friction lab zone
    const prevMode = this.frictionMode;
    this.inHighFriction = false;
    this.inZeroFriction = false;
    this.frictionFactor = 1;
    this.frictionMode = 'normal';
    for (const zone of frictionZones) {
      if (
        this.x >= zone.x &&
        this.x <= zone.x + zone.width &&
        this.y >= zone.y &&
        this.y <= zone.y + zone.height
      ) {
        this.frictionMode = zone.type || 'high';
        this.frictionFactor = zone.multiplier;
        if (this.frictionMode === 'zero') {
          this.inZeroFriction = true;
        } else {
          this.inHighFriction = true;
        }
      }
    }

    // Trigger transition effect on automatic friction state switch
    if (this.frictionMode !== prevMode) {
      this._triggerFrictionTransition(this.frictionMode);
    }

    // Smoothly blend effective friction factor for silky room-to-room transitions
    this.effectiveFriction +=
      (this.frictionFactor - this.effectiveFriction) * Math.min(dt * 10, 1);

    // Update transition banner & boot particles
    if (this.transitionTimer > 0) {
      this.transitionTimer = Math.max(0, this.transitionTimer - dt);
    }
    for (let i = this.transitionParticles.length - 1; i >= 0; i--) {
      const pt = this.transitionParticles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.transitionParticles.splice(i, 1);
      }
    }

    const moveLeft = input.isKeyDown('ArrowLeft') || input.isKeyDown('KeyA');
    const moveRight = input.isKeyDown('ArrowRight') || input.isKeyDown('KeyD');
    const jumpDown =
      input.isKeyDown('Space') ||
      input.isKeyDown('ArrowUp') ||
      input.isKeyDown('KeyW');

    const leftJustPressed = moveLeft && !this.leftWasPressed;
    const rightJustPressed = moveRight && !this.rightWasPressed;
    this.leftWasPressed = moveLeft;
    this.rightWasPressed = moveRight;

    const jumpJustPressed = jumpDown && !this.jumpWasPressed;
    this.jumpWasPressed = jumpDown;

    // Coyote time & jump buffering for responsive controls
    if (this.isGrounded) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (jumpJustPressed) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // One small controlled step per key press (no continuous/overspeed walking)
    if (leftJustPressed && !rightJustPressed) {
      this.stepDir = -1;
      this.stepRemaining = p.STEP_DISTANCE;
      this.facing = -1;
    } else if (rightJustPressed && !leftJustPressed) {
      this.stepDir = 1;
      this.stepRemaining = p.STEP_DISTANCE;
      this.facing = 1;
    }

    if (this.stepRemaining > 0) {
      const stepSpeed = p.MAX_SPEED;
      const moveAmount = Math.min(this.stepRemaining, stepSpeed * dt);
      this.vx = this.stepDir * (dt > 0 ? moveAmount / dt : 0);
      this.stepRemaining -= moveAmount;
      if (this.stepRemaining <= 0.1) {
        this.stepRemaining = 0;
        this.stepDir = 0;
      }
    } else {
      // Stop immediately after each movement step
      this.vx = 0;
    }

    // Jump using coyote time + buffer
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -p.JUMP_FORCE;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landSquash = -0.16; // Slight vertical stretch on takeoff
    }

    // Variable jump height when releasing jump early while rising
    if (!jumpDown && this.vy < -180) {
      this.vy *= 0.94;
    }

    // Gravity with slightly reduced falling speed
    this.vy += p.GRAVITY * dt;
    this.vy = Math.min(this.vy, p.MAX_FALL_SPEED || 560); // Gentle terminal velocity

    // --- Horizontal movement + AABB collision resolution ---
    this.x += this.vx * dt;
    const halfW = p.WIDTH / 2;

    // Screen horizontal boundaries
    if (this.x - halfW < 0) {
      this.x = halfW;
      this.vx = 0;
    } else if (this.x + halfW > CONFIG.WIDTH) {
      this.x = CONFIG.WIDTH - halfW;
      this.vx = 0;
    }

    for (const box of colliders) {
      const bounds = this.getBounds();
      if (this._intersects(bounds, box)) {
        if (this.vx > 0) {
          this.x = box.x - halfW;
          this.vx = 0;
        } else if (this.vx < 0) {
          this.x = box.x + box.width + halfW;
          this.vx = 0;
        }
      }
    }

    // --- Vertical movement + AABB collision resolution ---
    const wasGrounded = this.isGrounded;
    this.isGrounded = false;
    this.y += this.vy * dt;

    for (const box of colliders) {
      const bounds = this.getBounds();
      if (this._intersects(bounds, box)) {
        if (this.vy >= 0) {
          // Landing on top of platform
          this.y = box.y;
          if (!wasGrounded && this.vy > 120) {
            this.landSquash = 0.22;
          }
          this.vy = 0;
          this.isGrounded = true;
        } else if (this.vy < 0) {
          // Hitting underside of platform
          this.y = box.y + box.height + p.HEIGHT;
          this.vy = 0;
        }
      }
    }

    // Main laboratory ground floor collision
    if (this.y >= this.groundY) {
      if (!wasGrounded && this.vy > 120) {
        this.landSquash = 0.22;
      }
      this.y = this.groundY;
      this.vy = 0;
      this.isGrounded = true;
    }

    // Relax squash & stretch smoothly
    this.landSquash += (0 - this.landSquash) * Math.min(dt * 12, 1);

    // Update animation state
    if (!this.isGrounded) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
      this.animTime += dt * 4;
    } else if (Math.abs(this.vx) > 12) {
      this.state = 'walk';
      const speedFactor = Math.abs(this.vx) / p.MAX_SPEED;
      this.animTime += dt * (7 + speedFactor * 6);
    } else {
      this.state = 'idle';
      this.animTime += dt * 2.5;
    }
  }

  _triggerFrictionTransition(newMode) {
    this.transitionTimer = 1.1;
    if (newMode === 'high') {
      this.transitionLabel = 'GRIP ENGAGED';
      this.transitionColor = '#f59e0b';
    } else if (newMode === 'zero') {
      this.transitionLabel = 'ZERO-FRICTION SLIDE';
      this.transitionColor = '#22d3ee';
    } else {
      this.transitionLabel = 'NORMAL FRICTION';
      this.transitionColor = '#38bdf8';
    }

    // Spawn burst of boot transition sparks / cryo puffs
    for (let i = 0; i < 12; i++) {
      const spread = (Math.random() - 0.5) * 180;
      this.transitionParticles.push({
        x: this.x + (Math.random() - 0.5) * 18,
        y: this.y - 2,
        vx: spread,
        vy: -40 - Math.random() * 90,
        size: 2 + Math.random() * 2.5,
        color: this.transitionColor,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  _intersects(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const heightAboveGround = Math.max(0, this.groundY - this.y);
    const shadowScale = Math.max(0.4, 1 - heightAboveGround / 220);

    // Ground shadow
    ctx.save();
    ctx.fillStyle = `rgba(2, 6, 23, ${(0.45 * shadowScale).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(this.x, this.groundY + 2, 18 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Friction transition particles & expanding foot ring
    if (this.transitionParticles.length > 0 || this.transitionTimer > 0.7) {
      ctx.save();
      for (const pt of this.transitionParticles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.transitionTimer > 0.7) {
        const progress = (1.1 - this.transitionTimer) / 0.4;
        ctx.globalAlpha = Math.max(0, (1 - progress) * 0.75);
        ctx.strokeStyle = this.transitionColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 12 + progress * 32, 4 + progress * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Character transform (origin at feet center)
    ctx.save();
    ctx.translate(this.x, this.y);

    // Squash & stretch
    const scaleX = 1 + this.landSquash * 0.6;
    const scaleY = 1 - this.landSquash * 0.6;
    ctx.scale(this.facing * scaleX, scaleY);

    // Animation offsets
    let bob = 0;
    let legAngle = 0;
    let armAngle = 0;
    let coatFlare = 0;

    if (this.state === 'idle') {
      bob = Math.sin(this.animTime) * 1.4;
      armAngle = Math.sin(this.animTime) * 0.06;
    } else if (this.state === 'walk') {
      bob = Math.abs(Math.sin(this.animTime)) * -3.5;
      legAngle = Math.sin(this.animTime) * 0.6;
      armAngle = -Math.sin(this.animTime) * 0.55;
      coatFlare = Math.abs(Math.sin(this.animTime)) * 2.5;
    } else if (this.state === 'jump' || this.state === 'fall') {
      bob = -2;
      legAngle = this.vy < 0 ? 0.35 : -0.25;
      armAngle = this.vy < 0 ? -0.95 : -0.45;
      coatFlare = 5;
    }

    // Back arm
    this._drawArm(ctx, 4, -36 + bob, -armAngle, '#cbd5e1');

    // Back leg
    this._drawLeg(ctx, 3, -18 + bob * 0.3, -legAngle, '#1e293b');

    // Front leg
    this._drawLeg(ctx, -3, -18 + bob * 0.3, legAngle, '#334155');

    // Lab coat torso
    ctx.save();
    ctx.translate(0, -28 + bob);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(10, -14);
    ctx.lineTo(13 + coatFlare, 14);
    ctx.lineTo(-13 - coatFlare, 14);
    ctx.closePath();
    ctx.fill();

    // Coat lapel shadow
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-10, -14, 5, 28);

    // Dark inner shirt
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-2, -14, 7, 16);

    // Utility belt
    ctx.fillStyle = '#334155';
    ctx.fillRect(-11, 2, 22, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(1, 2, 5, 4);

    // Glowing ID badge / cyan chest sensor
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 8;
    ctx.fillRect(4, -7, 4, 5);
    ctx.shadowBlur = 0;
    ctx.restore();

    // Head
    ctx.save();
    ctx.translate(0, -49 + bob * 1.15);

    // Skin
    ctx.fillStyle = '#f5cfa0';
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-1, -3, 10.8, Math.PI * 0.9, Math.PI * 2.08);
    ctx.lineTo(8, -5);
    ctx.lineTo(-10, -3);
    ctx.closePath();
    ctx.fill();

    // Protective lab goggles
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-2, -4, 13, 6.5);
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 6;
    ctx.fillRect(1, -2.5, 8.5, 3.5);
    ctx.shadowBlur = 0;

    // Goggle strap
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-10.5, -2.5, 9, 3);
    ctx.restore();

    // Front arm
    this._drawArm(ctx, -4, -36 + bob, armAngle, '#f1f5f9');

    ctx.restore();

    // Floating friction transition badge above the scientist
    if (this.transitionTimer > 0) {
      const alpha = Math.min(1, this.transitionTimer * 1.4);
      const floatY = this.y - 78 - (1.1 - this.transitionTimer) * 18;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(this.x - 62, floatY - 10, 124, 18);
      ctx.strokeStyle = this.transitionColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(this.x - 62, floatY - 10, 124, 18);
      ctx.fillStyle = this.transitionColor;
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.transitionLabel, this.x, floatY - 1);
      ctx.restore();
    }
  }

  _drawLeg(ctx, x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.fillRect(-3.5, 0, 7, 14);
    // Boot
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-3.5, 13, 10, 5);
    ctx.restore();
  }

  _drawArm(ctx, x, y, angle, sleeveColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(-3, 0, 6, 13);
    // Glove
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(-2.5, 12, 5, 4);
    ctx.restore();
  }
}
