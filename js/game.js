import { CONFIG } from './config.js';
import { CyclotronEnvironment } from './environment.js';
import { ScientistPlayer } from './player.js';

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
    this.player = new ScientistPlayer(140, CONFIG.PLAYER.GROUND_Y);

    // Solid metallic laboratory platforms for jumping & AABB collision testing
    this.platforms = [
      { x: 64, y: 492, width: 150, height: 18 },
      { x: CONFIG.WIDTH - 214, y: 492, width: 150, height: 18 },
      { x: 390, y: 452, width: 180, height: 18 },
    ];

    this._initPlaceholderGrid();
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
    this.environment.update(dt);
    this.player.update(dt, this.input, this.platforms);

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
    this._drawPlatforms(ctx);
    this._drawGroundDeck(ctx);
    this.player.render(ctx);
    this._drawFooter(ctx);
  }

  _drawPlatforms(ctx) {
    ctx.save();
    for (const plat of this.platforms) {
      // Metallic body
      this._roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 5);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#475569';
      ctx.stroke();

      // Glowing cyan top contact rail
      ctx.fillStyle = 'rgba(34, 211, 238, 0.75)';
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

    ctx.fillStyle = CONFIG.COLORS.TEXT_SECONDARY;
    ctx.font = '500 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Phase 4 — Controls, Gravity & Collision Detection', CONFIG.WIDTH / 2, 74);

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
    ctx.fillText('A / D or ← / → to move  •  W / ↑ / Space to jump', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 28);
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
