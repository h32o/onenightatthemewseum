export type Direction = "up" | "down" | "left" | "right";

export interface GameState {
  grid: number[][]; 
  score: number;
  gameOver: boolean;
}