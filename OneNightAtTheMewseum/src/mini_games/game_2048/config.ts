export const GRID_SIZE = 4;


export const CELL_SIZE = 100;
export const GAP = 10;


export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 800;

export const GRID_PIXELS = GRID_SIZE * CELL_SIZE + (GRID_SIZE + 1) * GAP;
export const GRID_X = (GAME_WIDTH - GRID_PIXELS) / 2;
export const GRID_Y = 160;

export const COLOR_BG = 0xfaf8ef;
export const COLOR_GRID = 0xbbada0;
export const COLOR_EMPTY = 0xcdc1b4;
export const COLOR_TEXT_DARK = 0x776e65;
export const COLOR_TEXT_LIGHT = 0xf9f6f2;

export const TILE_COLORS: Record<number, number> = {
  2: 0xe1d5f5,
  4: 0xd1b8f0,
  8: 0xbf9bea,
  16: 0xad7de3,
  32: 0x9b5fdc,
  64: 0x8844d4,
  128: 0x7a2fc9,
  256: 0x6a1fb8,
  512: 0x5a14a3,
  1024: 0xc2185b,
  2048: 0xffc107,
};