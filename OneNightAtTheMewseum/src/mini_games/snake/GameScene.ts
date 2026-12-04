import { Container, Graphics, Text } from "pixi.js";
import {
  GAME_WIDTH, CELL_SIZE, TICK_MS, GRID_SIZE, GRID_Y,
  COLOR_GRID, COLOR_SNAKE, COLOR_HEAD, COLOR_APPLE,
} from "./config";
import { createGame, changeDirection, step } from "./logic";
import type { Direction, GameState } from "./types";

export class GameScene extends Container {
  private state: GameState = createGame();
  private drawing = new Graphics();
  private scoreText: Text;
  private interval: number;
  private onFinish: (score: number) => void;
  private startX = 0;
  private startY = 0;

  constructor(onFinish: (score: number) => void) {
    super();
    this.onFinish = onFinish;

    // Score
    this.scoreText = new Text({ text: "Score : 0", style: { fontSize: 32, fill: 0xffffff } });
    this.scoreText.anchor.set(0.5);
    this.scoreText.position.set(GAME_WIDTH / 2, 60);
    this.addChild(this.scoreText);


    this.drawing.position.set(0, GRID_Y);
    this.addChild(this.drawing);
    this.draw();


    this.eventMode = "static";
    this.hitArea = { contains: () => true }
    this.on("pointerdown", (e) => {
      this.startX = e.global.x;
      this.startY = e.global.y;
    });
    this.on("pointerup", (e) => {
      const dx = e.global.x - this.startX;
      const dy = e.global.y - this.startY;
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return; 
      if (Math.abs(dx) > Math.abs(dy)) this.turn(dx > 0 ? "right" : "left");
      else this.turn(dy > 0 ? "down" : "up");
    });

    window.addEventListener("keydown", this.onKey);

   
    this.interval = window.setInterval(() => this.tick(), TICK_MS);
  }

  private onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "z") this.turn("up");
    if (e.key === "ArrowDown" || e.key === "s") this.turn("down");
    if (e.key === "ArrowLeft" || e.key === "q") this.turn("left");
    if (e.key === "ArrowRight" || e.key === "d") this.turn("right");
  };

  private turn(dir: Direction) {
    changeDirection(this.state, dir);
  }

  private tick() {
    step(this.state);
    if (this.state.gameOver) {
      this.onFinish(this.state.score);
      return;
    }
    this.scoreText.text = `Score : ${this.state.score}`;
    this.draw();
  }

  private draw() {
    const g = this.drawing;
    g.clear();

 
    g.rect(0, 0, GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE).fill(COLOR_GRID);

  
    const a = this.state.apple;
    g.circle(a.x * CELL_SIZE + CELL_SIZE / 2, a.y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE / 2 - 2).fill(COLOR_APPLE);


    this.state.snake.forEach((p, i) => {
      g.rect(p.x * CELL_SIZE, p.y * CELL_SIZE, CELL_SIZE - 2, CELL_SIZE - 2)
        .fill(i === 0 ? COLOR_HEAD : COLOR_SNAKE);
    });
  }

  destroy(options?: Parameters<Container["destroy"]>[0]) {
    clearInterval(this.interval);
    window.removeEventListener("keydown", this.onKey);
    super.destroy(options);
  }
}