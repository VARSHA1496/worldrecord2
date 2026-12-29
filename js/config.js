export const CONFIG = {
  // Fixed logical screen dimensions
  WIDTH: 960,
  HEIGHT: 640,

  // Game loop timing
  MAX_DELTA_SECONDS: 0.05, // Clamp dt to prevent huge jumps after tab switching
  SHOW_DEBUG_HUD: true,

  // Puzzle grid defaults (ready for Phase 2 mechanics)
  GRID: {
    COLS: 4,
    ROWS: 4,
    TILE_SIZE: 96,
    GAP: 10,
  },

  // Player scientist physics & movement
  PLAYER: {
    WIDTH: 36,
    HEIGHT: 56,
    MAX_SPEED: 290,
    ACCEL: 1900,
    DECEL: 2100,
    AIR_ACCEL: 1400,
    JUMP_FORCE: 540,
    GRAVITY: 1450,
    GROUND_Y: 576,
  },

  // Visual palette
  COLORS: {
    BACKGROUND_TOP: '#0a1222',
    BACKGROUND_BOTTOM: '#050a14',
    GRID_LINE: 'rgba(56, 189, 248, 0.06)',
    BOARD_BG: 'rgba(10, 20, 38, 0.78)',
    BOARD_BORDER: 'rgba(56, 189, 248, 0.4)',
    TEXT_PRIMARY: '#f8fafc',
    TEXT_SECONDARY: '#94a3b8',
    ACCENT: '#38bdf8',
    ACCENT_CYAN: '#22d3ee',
    ACCENT_AMBER: '#f59e0b',
    ACCENT_EMERALD: '#10b981',
    METAL_DARK: '#0f172a',
    METAL_MID: '#1e293b',
    METAL_LIGHT: '#334155',
    METAL_EDGE: '#475569',
    TILE_BASE: 'rgba(15, 29, 52, 0.88)',
    TILE_HOVER: 'rgba(30, 58, 95, 0.94)',
    TILE_BORDER: 'rgba(56, 189, 248, 0.35)',
  },
};
