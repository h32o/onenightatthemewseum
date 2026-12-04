import { GRID_SIZE } from "./config";
import type { Direction, GameState, Point } from "./types";

function randomCell(): Point {
  return {
    x: Math.floor(Math.random() * GRID_SIZE),
    y: Math.floor(Math.random() * GRID_SIZE),
  };
}

export function createGame(): GameState {
  return {
    snake: [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }],
    direction: "right",
    apple: randomCell(),
    score: 0,
    gameOver: false,
  };
}

export function changeDirection(state: GameState, dir: Direction) {
  if (dir === "up" && state.direction === "down") return;
  if (dir === "down" && state.direction === "up") return;
  if (dir === "left" && state.direction === "right") return;
  if (dir === "right" && state.direction === "left") return;
  state.direction = dir;
}


export function step(state: GameState) {
  const head = { ...state.snake[0] };

  if (state.direction === "up") head.y--;
  if (state.direction === "down") head.y++;
  if (state.direction === "left") head.x--;
  if (state.direction === "right") head.x++;

  const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID_SIZE || head.y >= GRID_SIZE;
  const hitBody = state.snake.some((s) => s.x === head.x && s.y === head.y);
  if (hitWall || hitBody) {
    state.gameOver = true;
    return;
  }

  state.snake.unshift(head); 

  if (head.x === state.apple.x && head.y === state.apple.y) {
    state.score++;
    state.apple = randomCell(); 
  } else {
    state.snake.pop(); 
  }
}