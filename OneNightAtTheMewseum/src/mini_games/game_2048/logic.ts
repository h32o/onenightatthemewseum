import { GRID_SIZE } from "./config";
import type { Direction, GameState } from "./types";

function addTile(grid: number[][]) {
  const empty: number[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  grid[r][c] = Math.random() < 0.9 ? 2 : 4;
}

export function createGame(): GameState {
  const grid: number[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) grid.push([0, 0, 0, 0]);
  addTile(grid);
  addTile(grid);
  return { grid, score: 0, gameOver: false };
}

function slideLine(line: number[]): { line: number[]; points: number } {
  const values = line.filter((v) => v !== 0); 
  const result: number[] = [];
  let points = 0;

  for (let i = 0; i < values.length; i++) {
    if (values[i] === values[i + 1]) {
      result.push(values[i] * 2); 
      points += values[i] * 2;
      i++; 
    } else {
      result.push(values[i]);
    }
  }

  while (result.length < GRID_SIZE) result.push(0); 
  return { line: result, points };
}

function flip(grid: number[][]): number[][] {
  return grid.map((row) => [...row].reverse());
}


function transpose(grid: number[][]): number[][] {
  return grid[0].map((_, c) => grid.map((row) => row[c]));
}


function slideLeft(grid: number[][]): { grid: number[][]; points: number } {
  let points = 0;
  const newGrid = grid.map((row) => {
    const res = slideLine(row);
    points += res.points;
    return res.line;
  });
  return { grid: newGrid, points };
}

function isStuck(grid: number[][]): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) return false;
      if (c + 1 < GRID_SIZE && grid[r][c] === grid[r][c + 1]) return false;
      if (r + 1 < GRID_SIZE && grid[r][c] === grid[r + 1][c]) return false;
    }
  }
  return true;
}

export function move(state: GameState, dir: Direction) {
  if (state.gameOver) return;

  let grid = state.grid;
  if (dir === "right") grid = flip(grid);
  if (dir === "up") grid = transpose(grid);
  if (dir === "down") grid = flip(transpose(grid));

  const res = slideLeft(grid);
  let newGrid = res.grid;

  if (dir === "right") newGrid = flip(newGrid);
  if (dir === "up") newGrid = transpose(newGrid);
  if (dir === "down") newGrid = transpose(flip(newGrid));

  if (JSON.stringify(newGrid) === JSON.stringify(state.grid)) return;

  state.grid = newGrid;
  state.score += res.points;
  addTile(state.grid);

  if (isStuck(state.grid)) state.gameOver = true;
}