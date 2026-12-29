import { CONFIG } from './config.js';
import { CyclotronEnvironment } from './environment.js';
import { ScientistPlayer } from './player.js';
import { SunlightSystem } from './sunlight.js';
import { MirrorSystem } from './mirrors.js';
import { ReflectionSystem } from './reflection.js';
import { ReceiverSystem } from './receivers.js';
import { ParticleTrailSystem } from './particles.js';
import { ObstacleSystem } from './obstacles.js';
import { Level1Tutorial } from './level1.js';
import { Level2Puzzle } from './level2.js';
import { Level3SplitLane } from './level3.js';
import { ChallengeTimer } from './timer.js';
import { AudioSystem } from './audio.js';
import { SolarReceiver } from './receivers.js';
import { TrailObstacle } from './obstacles.js';

export class PuzzleGame {
  /**
   * @param {import('./input.js').InputManager} input
   */
  constructor(input) {
    this.input = input;
    this.state = 'ready'; // 'ready' | 'playing' | 'paused'

    const { COLS, ROWS, TILE_SIZE, GAP } = CONFIG.GRID;
    this.cols = COLS;
    this.rows = ROWS;
    this.tileSize = TILE_SIZE;
    this.gap = GAP;

    this.boardWidth = COLS * TILE_SIZE + (COLS - 1) * GAP;
    this.boardHeight = ROWS * TILE_SIZE + (ROWS - 1) * GAP;
    this.boardX = (CONFIG.WIDTH - this.boardWidth) / 2;
    this.boardY = (CONFIG.HEIGHT - this.boardHeight) / 2 + 24;

    this.tiles = [];
    this.hoveredIndex = -1;
    this.environment = new CyclotronEnvironment(
      CONFIG.WIDTH / 2,
      this.boardY + this.boardHeight / 2
    );
    this.sunlight = new SunlightSystem();
    this.mirrors = new MirrorSystem(
      CONFIG.WIDTH / 2,
      this.boardY + this.boardHeight / 2
    );
    this.reflection = new ReflectionSystem();
    this.receivers = new ReceiverSystem(
      CONFIG.WIDTH / 2,
      this.boardY + this.boardHeight / 2
    );
    this.particleTrails = new ParticleTrailSystem(
      CONFIG.WIDTH / 2,
      this.boardY + this.boardHeight / 2
    );
    this.obstacles = new ObstacleSystem();
    this.level1 = new Level1Tutorial();
    this.level2 = new Level2Puzzle();
    this.level3 = new Level3SplitLane();
    this.timer = new ChallengeTimer();
    this.timer.start(1);
    this.audio = new AudioSystem();
    this._prevActivatedCount = 0;
    this._prevHitCount = 0;
    this._mutePressed = false;
    this.currentLevel = 1;
    this.unlockedLevel = 1;
    this.completedLevels = new Set();
    this.lockNoticeTimer = 0;
    this.lockNoticeText = '';

    // Unlock Web Audio on first user interaction
    const unlockAudio = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    this.player = new ScientistPlayer(140, CONFIG.PLAYER.GROUND_Y);
    this._resetPressed = false;
    this._levelKeyPressed = false;

    // Mouse wheel support for fine mirror angle adjustment
    this.input.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.mirrors.handleWheel(e.deltaY, e.shiftKey);
      },
      { passive: false }
    );

    // Solid metallic laboratory platforms & connected pathway decks
    this.platforms = [
      // Left room wing pathway
      { x: 18, y: 492, width: 176, height: 18, type: 'pathway' },
      // Central cyclotron ring bridge
      { x: 380, y: 452, width: 200, height: 18, type: 'bridge' },
      // Right room wing pathway
      { x: CONFIG.WIDTH - 194, y: 492, width: 176, height: 18, type: 'pathway' },
      // Upper containment side steps linking wing rooms to center
      { x: 242, y: 492, width: 92, height: 16, type: 'pathway' },
      { x: CONFIG.WIDTH - 334, y: 492, width: 92, height: 16, type: 'pathway' },
    ];

    // Physical room boundary walls (with open doorway gaps at ground level)
    this.roomBoundaries = [
      // Left chamber divider wall above doorway
      { x: 194, y: 84, width: 12, height: 390, label: 'LEFT-WALL' },
      // Right chamber divider wall above doorway
      { x: CONFIG.WIDTH - 206, y: 84, width: 12, height: 390, label: 'RIGHT-WALL' },
      // Outer left & right room bulkheads
      { x: 0, y: 84, width: 14, height: CONFIG.PLAYER.GROUND_Y - 84 },
      { x: CONFIG.WIDTH - 14, y: 84, width: 14, height: CONFIG.PLAYER.GROUND_Y - 84 },
    ];

    // Combined solid colliders for player AABB collision resolution
    this.colliders = [...this.platforms, ...this.roomBoundaries];

    // Friction laboratory room zones: high-friction wings + zero-friction central chamber
    this.frictionZones = [
      {
        x: 14,
        y: 84,
        width: 180,
        height: CONFIG.PLAYER.GROUND_Y - 84,
        type: 'high',
        multiplier: 4.5,
        label: 'HIGH FRICTION • LEFT WING',
      },
      {
        x: 206,
        y: CONFIG.PLAYER.GROUND_Y - 120,
        width: CONFIG.WIDTH - 412,
        height: 120,
        type: 'zero',
        multiplier: 0.04,
        label: 'ZERO FRICTION • CORE FLOOR',
      },
      {
        x: CONFIG.WIDTH - 194,
        y: 84,
        width: 180,
        height: CONFIG.PLAYER.GROUND_Y - 84,
        type: 'high',
        multiplier: 4.5,
        label: 'HIGH FRICTION • RIGHT WING',
      },
    ];

    this._initPlaceholderGrid();
    this._bindUIControls();
  }

  _bindUIControls() {
    this.btnStart = document.getElementById('btnStart');
    this.btnPause = document.getElementById('btnPause');
    this.btnRestart = document.getElementById('btnRestart');

    if (this.btnStart) {
      this.btnStart.addEventListener('click', () => {
        this.audio.unlock();
        this.state = 'playing';
        this.timer.paused = false;
        if (this.btnPause) this.btnPause.textContent = 'Pause';
      });
    }
    if (this.btnPause) {
      this.btnPause.addEventListener('click', () => {
        this.audio.unlock();
        if (this.state === 'paused') {
          this.state = 'playing';
          this.timer.paused = false;
          this.btnPause.textContent = 'Pause';
        } else {
          this.state = 'paused';
          this.timer.paused = true;
          this.btnPause.textContent = 'Resume';
        }
      });
    }
    if (this.btnRestart) {
      this.btnRestart.addEventListener('click', () => {
        this.audio.unlock();
        this._startLevel(this.currentLevel);
        this.state = 'playing';
        if (this.btnPause) this.btnPause.textContent = 'Pause';
      });
    }
  }

  _initPlaceholderGrid() {
    this.tiles = [];
    const total = this.cols * this.rows;
    for (let i = 0; i < total; i++) {
      const col = i % this.cols;
      const row = Math.floor(i / this.cols);
      this.tiles.push({
        id: i + 1,
        row,
        col,
        x: this.boardX + col * (this.tileSize + this.gap),
        y: this.boardY + row * (this.tileSize + this.gap),
        hoverAmount: 0,
      });
    }
  }

  update(dt, engine) {
    // Allow Pause button / state to freeze gameplay cleanly
    if (this.state === 'paused') {
      return;
    }

    this.environment.update(dt);
    this.sunlight.update(dt);
    this.mirrors.update(dt, this.input);
    if (this.mirrors.activeMirror || this.input.isKeyDown('KeyQ') || this.input.isKeyDown('KeyE')) {
      this.audio.playMirrorTick();
    }
    this.reflection.update(this.mirrors.mirrors, engine.elapsedTime);
    this.receivers.update(dt, this.reflection.segments);
    if (this.receivers.activatedCount > this._prevActivatedCount) {
      this.audio.playReceiverActivated();
    }
    this._prevActivatedCount = this.receivers.activatedCount;
    let isComplete = false;
    if (this.currentLevel === 1) {
      this.level1.update(dt, this.reflection, this.receivers);
      isComplete = this.level1.completed;
    } else if (this.currentLevel === 2) {
      this.level2.update(dt, this.receivers);
      isComplete = this.level2.completed;
    } else {
      this.level3.update(dt, this.receivers);
      isComplete = this.level3.completed;
    }
    if (isComplete && !this.completedLevels.has(this.currentLevel)) {
      this.completedLevels.add(this.currentLevel);
      this.unlockedLevel = Math.max(this.unlockedLevel, Math.min(3, this.currentLevel + 1));
    }
    if (this.lockNoticeTimer > 0) {
      this.lockNoticeTimer = Math.max(0, this.lockNoticeTimer - dt);
    }
    this.timer.update(dt, isComplete);
    this.player.update(dt, this.input, this.colliders, this.frictionZones);
    this.obstacles.update(dt, engine.elapsedTime, this.player);
    if (this.obstacles.hitCount > this._prevHitCount || this.particleTrails.isDangerActive) {
      if (this.obstacles.hitCount > this._prevHitCount) {
        this.audio.playWarningBeep();
      }
    }
    this._prevHitCount = this.obstacles.hitCount;
    this.particleTrails.update(dt, this.player);

    // Toggle audio mute with M key
    const mDown = this.input.isKeyDown('KeyM');
    if (mDown && !this._mutePressed) {
      this.audio.toggleMute();
    }
    this._mutePressed = mDown;

    // Switch levels with keys 1 / 2 / 3 or Enter after completing Level 1 / 2
    const key1 = this.input.isKeyDown('Digit1');
    const key2 = this.input.isKeyDown('Digit2');
    const key3 = this.input.isKeyDown('Digit3');
    const enter =
      this.input.isKeyDown('Enter') &&
      ((this.currentLevel === 1 && this.level1.completed) ||
        (this.currentLevel === 2 && this.level2.completed));
    if ((key1 || key2 || key3 || enter) && !this._levelKeyPressed) {
      if (key1) {
        this._startLevel(1);
      } else if (key2 || (enter && this.currentLevel === 1)) {
        if (this.unlockedLevel >= 2) this._startLevel(2);
        else this._showLockNotice('Complete Level 1 to unlock Level 2');
      } else if (key3 || (enter && this.currentLevel === 2)) {
        if (this.unlockedLevel >= 3) this._startLevel(3);
        else this._showLockNotice('Complete Level 2 to unlock Level 3');
      }
    }
    this._levelKeyPressed = key1 || key2 || key3 || enter;

    // Press R to restart the current level
    const rDown = this.input.isKeyDown('KeyR');
    if (rDown && !this._resetPressed) {
      this._startLevel(this.currentLevel);
    }
    this._resetPressed = rDown;

    const px = this.input.pointer.x;
    const py = this.input.pointer.y;
    this.hoveredIndex = -1;

    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      const isHovered =
        px >= tile.x &&
        px <= tile.x + this.tileSize &&
        py >= tile.y &&
        py <= tile.y + this.tileSize;

      if (isHovered) {
        this.hoveredIndex = i;
      }

      const target = isHovered ? 1 : 0;
      tile.hoverAmount += (target - tile.hoverAmount) * Math.min(dt * 12, 1);
    }

    // Subtle floating pulse clock lives on engine.elapsedTime
    this.pulse = Math.sin(engine.elapsedTime * 2.2) * 0.5 + 0.5;
  }

  render(ctx, engine) {
    this.environment.render(ctx, engine.elapsedTime);
    this._drawHeader(ctx, engine);
    this._drawBoard(ctx);
    this._drawRoomBoundaries(ctx);
    this._drawFrictionZones(ctx, engine.elapsedTime);
    this._drawPlatforms(ctx);
    this.reflection.render(ctx, engine.elapsedTime);
    this.receivers.render(ctx, engine.elapsedTime);
    this.mirrors.render(ctx, engine.elapsedTime);
    this._drawGroundDeck(ctx);
    this.obstacles.render(ctx, engine.elapsedTime);
    this.particleTrails.render(ctx, engine.elapsedTime);
    this.player.render(ctx);
    this.sunlight.render(ctx, engine.elapsedTime);
    this.timer.renderHUD(ctx, engine.elapsedTime);
    if (this.currentLevel === 1) {
      this.level1.render(ctx, engine.elapsedTime, this.mirrors.mirrors, this.obstacles.hitCount);
    } else if (this.currentLevel === 2) {
      this.level2.render(ctx, this.obstacles.hitCount, this.receivers);
    } else {
      this.level3.render(ctx, this.obstacles.hitCount, this.receivers);
    }
    if (this.timer.expired) {
      this.timer.renderExpiredOverlay(ctx);
    }
    if (this.state === 'paused') {
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
      ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2);
      ctx.restore();
    }
    this._drawFooter(ctx);
  }

  _showLockNotice(text) {
    this.lockNoticeText = text;
    this.lockNoticeTimer = 2.0;
  }

  _startLevel(levelNum) {
    this.currentLevel = levelNum;
    this.timer.start(levelNum);
    const cx = CONFIG.WIDTH / 2;
    const cy = this.boardY + this.boardHeight / 2;

    if (levelNum === 1) {
      this.level1.reset();
      this.reflection.emitters = [
        { x: 165, y: 0, baseAngle: 1.24, swayAmp: 0.04, swaySpeed: 0.45, color: 'golden' },
      ];
      this.receivers.receivers = [
        new SolarReceiver(cx + 125, cy - 175, 'R1'),
        new SolarReceiver(cx, cy + 165, 'R2'),
      ];
      const gy = CONFIG.PLAYER.GROUND_Y;
      this.obstacles.obstacles = [
        new TrailObstacle(194, gy - 102, 12, 102, 0.0, 'OB-1'),
        new TrailObstacle(CONFIG.WIDTH - 206, gy - 102, 12, 102, 3.2, 'OB-2'),
      ];
      this.obstacles.hitCount = 0;
    } else if (levelNum === 2) {
      this.reflection.emitters = [
        { x: 165, y: 0, baseAngle: 1.24, swayAmp: 0.04, swaySpeed: 0.45, color: 'golden' },
      ];
      this.level2.setup(cx, cy, this.receivers, this.obstacles);
    } else {
      this.level3.setup(cx, cy, this.reflection, this.receivers, this.obstacles);
    }

    this.player.x = 140;
    this.player.y = CONFIG.PLAYER.GROUND_Y;
    this.player.vx = 0;
    this.player.vy = 0;
  }

  _drawFrictionZones(ctx, time) {
    ctx.save();
    for (const zone of this.frictionZones) {
      const playerInside =
        this.player.x >= zone.x &&
        this.player.x <= zone.x + zone.width &&
        this.player.y >= zone.y &&
        this.player.y <= zone.y + zone.height;

      const isZero = zone.type === 'zero';
      const pulse = 0.07 + Math.sin(time * (isZero ? 2.4 : 3.2)) * 0.025;
      const alpha = playerInside ? pulse + 0.09 : pulse;
      const stripY = CONFIG.PLAYER.GROUND_Y - 8;

      if (isZero) {
        // Cool glowing cyan zero-friction glide field
        const grad = ctx.createLinearGradient(0, stripY, 0, zone.y);
        grad.addColorStop(0, `rgba(34, 211, 238, ${(alpha + 0.14).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(zone.x, zone.y, zone.width, zone.height);

        // Smooth glossy ice-blue surface rail
        ctx.fillStyle = playerInside
          ? 'rgba(103, 232, 249, 0.92)'
          : 'rgba(34, 211, 238, 0.55)';
        ctx.fillRect(zone.x, stripY, zone.width, 8);

        // Animated gliding sheen streaks
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([18, 28]);
        ctx.lineDashOffset = -time * 60;
        ctx.beginPath();
        ctx.moveTo(zone.x, stripY + 4);
        ctx.lineTo(zone.x + zone.width, stripY + 4);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = playerInside ? '#cffafe' : '#22d3ee';
        ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          playerInside ? 'ZERO FRICTION ACTIVE — SLIDE' : 'ZERO FRICTION ZONE',
          zone.x + zone.width / 2,
          CONFIG.PLAYER.GROUND_Y - 22
        );
      } else {
        // Subtle amber grip-field overlay inside high-friction room
        ctx.fillStyle = `rgba(245, 158, 11, ${alpha.toFixed(3)})`;
        ctx.fillRect(zone.x, zone.y, zone.width, zone.height);

        // Textured high-grip floor strip along the bottom
        ctx.fillStyle = playerInside
          ? 'rgba(245, 158, 11, 0.85)'
          : 'rgba(245, 158, 11, 0.45)';
        ctx.fillRect(zone.x, stripY, zone.width, 8);

        // Diagonal hazard/grip ticks
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let gx = zone.x + 6; gx < zone.x + zone.width; gx += 14) {
          ctx.moveTo(gx, stripY + 8);
          ctx.lineTo(gx + 6, stripY);
        }
        ctx.stroke();

        // Room friction badge
        ctx.fillStyle = playerInside ? '#fde68a' : '#f59e0b';
        ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          playerInside ? 'HIGH FRICTION ACTIVE' : 'HIGH FRICTION ZONE',
          zone.x + zone.width / 2,
          CONFIG.PLAYER.GROUND_Y - 22
        );
      }
    }
    ctx.restore();
  }

  _drawRoomBoundaries(ctx) {
    ctx.save();
    for (const wall of this.roomBoundaries) {
      // Subtle metallic bulkhead column
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(wall.x, wall.y, wall.width, wall.height);

      // Doorway arch marker at bottom of interior divider walls
      if (wall.label) {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
        ctx.fillRect(wall.x + 2, wall.y + wall.height - 6, wall.width - 4, 4);
      }
    }
    ctx.restore();
  }

  _drawPlatforms(ctx) {
    ctx.save();
    for (const plat of this.platforms) {
      // Metallic body
      this._roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 5);
      ctx.fillStyle = plat.type === 'bridge' ? '#162844' : '#1e293b';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#475569';
      ctx.stroke();

      // Glowing cyan top contact rail
      ctx.fillStyle =
        plat.type === 'bridge'
          ? 'rgba(56, 189, 248, 0.85)'
          : 'rgba(34, 211, 238, 0.72)';
      ctx.fillRect(plat.x + 6, plat.y + 1, plat.width - 12, 3);
    }
    ctx.restore();
  }

  _drawGroundDeck(ctx) {
    const gy = CONFIG.PLAYER.GROUND_Y;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, gy, CONFIG.WIDTH, CONFIG.HEIGHT - gy);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, gy + 0.5);
    ctx.lineTo(CONFIG.WIDTH, gy + 0.5);
    ctx.stroke();
    ctx.restore();
  }

  _drawBackground(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
    grad.addColorStop(0, CONFIG.COLORS.BACKGROUND_TOP);
    grad.addColorStop(1, CONFIG.COLORS.BACKGROUND_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Subtle blueprint grid for visual structure
    ctx.strokeStyle = CONFIG.COLORS.GRID_LINE;
    ctx.lineWidth = 1;
    const step = 40;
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
  }

  _drawHeader(ctx, engine) {
    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2D PUZZLE GAME', CONFIG.WIDTH / 2, 46);

    const levelNames = {
      1: 'Level 1: Tutorial',
      2: 'Level 2: Dual-Target',
      3: 'Level 3: Split-Lane',
    };
    ctx.fillStyle = CONFIG.COLORS.TEXT_SECONDARY;
    ctx.font = '500 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `Phase 24 — ${levelNames[this.currentLevel]}  •  Keys [1] [2] [3]`,
      CONFIG.WIDTH / 2,
      74
    );

    // Level completion & unlock progress badges
    const pills = [1, 2, 3].map((n) => {
      if (this.completedLevels.has(n)) return `✓ L${n}`;
      if (n <= this.unlockedLevel) return `L${n}`;
      return `🔒 L${n}`;
    });
    ctx.textAlign = 'left';
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(`PROGRESS: ${pills.join('  ')}`, 20, 94);

    if (this.lockNoticeTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.lockNoticeTimer);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`🔒 ${this.lockNoticeText}`, CONFIG.WIDTH / 2, 98);
      ctx.restore();
    }

    // Hazard hits HUD (top-left below resolution)
    if (CONFIG.SHOW_DEBUG_HUD) {
      ctx.textAlign = 'left';
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = this.obstacles.hitCount > 0 ? '#f87171' : '#94a3b8';
      ctx.fillText(`HAZARD HITS: ${this.obstacles.hitCount}`, 20, 62);
      ctx.fillStyle = this.audio.enabled ? '#34d399' : '#64748b';
      ctx.fillText(`AUDIO: ${this.audio.enabled ? 'ON [M]' : 'MUTED [M]'}`, 20, 78);
    }

    // Friction status indicator HUD (top-right, below receivers counter)
    ctx.textAlign = 'right';
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    if (this.player.inZeroFriction) {
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('FRICTION: ZERO (0.04×)', CONFIG.WIDTH - 20, 44);
    } else if (this.player.inHighFriction) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('FRICTION: HIGH (4.5×)', CONFIG.WIDTH - 20, 44);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('FRICTION: NORMAL', CONFIG.WIDTH - 20, 44);
    }

    // Solar receiver activation HUD (top-right)
    ctx.textAlign = 'right';
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    const done = this.receivers.activatedCount === this.receivers.totalCount;
    ctx.fillStyle = done ? '#34d399' : '#fde047';
    ctx.fillText(
      `RECEIVERS: ${this.receivers.activatedCount} / ${this.receivers.totalCount}`,
      CONFIG.WIDTH - 20,
      26
    );

    if (CONFIG.SHOW_DEBUG_HUD) {
      ctx.textAlign = 'left';
      ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = CONFIG.COLORS.ACCENT;
      ctx.fillText(`FPS: ${engine.fps}`, 20, 26);

      ctx.fillStyle = CONFIG.COLORS.TEXT_SECONDARY;
      ctx.fillText(`${CONFIG.WIDTH}×${CONFIG.HEIGHT}`, 20, 44);
    }
    ctx.restore();
  }

  _drawBoard(ctx) {
    const pad = 16;
    const bx = this.boardX - pad;
    const by = this.boardY - pad;
    const bw = this.boardWidth + pad * 2;
    const bh = this.boardHeight + pad * 2;

    ctx.save();
    // Board container
    this._roundRect(ctx, bx, by, bw, bh, 18);
    ctx.fillStyle = CONFIG.COLORS.BOARD_BG;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = CONFIG.COLORS.BOARD_BORDER;
    ctx.stroke();

    // Grid tiles (ready for Phase 2 puzzle logic)
    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      const lift = tile.hoverAmount * 3;
      const tx = tile.x;
      const ty = tile.y - lift;

      this._roundRect(ctx, tx, ty, this.tileSize, this.tileSize, 12);
      ctx.fillStyle =
        tile.hoverAmount > 0.05 ? CONFIG.COLORS.TILE_HOVER : CONFIG.COLORS.TILE_BASE;
      ctx.fill();

      ctx.lineWidth = 1.5;
      ctx.strokeStyle =
        tile.hoverAmount > 0.05
          ? CONFIG.COLORS.ACCENT
          : CONFIG.COLORS.TILE_BORDER;
      ctx.stroke();

      ctx.fillStyle =
        tile.hoverAmount > 0.05
          ? CONFIG.COLORS.TEXT_PRIMARY
          : CONFIG.COLORS.TEXT_SECONDARY;
      ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(tile.id), tx + this.tileSize / 2, ty + this.tileSize / 2);
    }
    ctx.restore();
  }

  _drawFooter(ctx) {
    ctx.save();
    const alpha = 0.65 + (this.pulse || 0) * 0.35;
    ctx.fillStyle = `rgba(148, 163, 184, ${alpha.toFixed(2)})`;
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Drag/Scroll mirrors (or Q/E) to rotate  •  A/D move  •  Space jump', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 28);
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
