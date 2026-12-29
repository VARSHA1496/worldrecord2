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

  // Visual palette
  COLORS: {
    BACKGROUND_TOP: '#111827',
    BACKGROUND_BOTTOM: '#0b1120',
    GRID_LINE: 'rgba(148, 163, 184, 0.08)',
    BOARD_BG: 'rgba(30, 41, 59, 0.72)',
    BOARD_BORDER: 'rgba(148, 163, 184, 0.22)',
    TEXT_PRIMARY: '#f8fafc',
    TEXT_SECONDARY: '#94a3b8',
    ACCENT: '#38bdf8',
    TILE_BASE: '#1e293b',
    TILE_HOVER: '#334155',
    TILE_BORDER: 'rgba(56, 189, 248, 0.35)',
  },
};
