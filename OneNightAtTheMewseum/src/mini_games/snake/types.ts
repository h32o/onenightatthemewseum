// Une case de la grille
export interface Point {
  x: number;
  y: number;
}

export type Direction = "up" | "down" | "left" | "right";

export interface GameState {
  snake: Point[];       
  direction: Direction;
  apple: Point;
  score: number;
  gameOver: boolean;
}