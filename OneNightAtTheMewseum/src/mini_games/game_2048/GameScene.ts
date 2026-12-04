import { Container, Graphics, Text } from "pixi.js";
import {
  GAME_WIDTH, GRID_SIZE, CELL_SIZE, GAP, GRID_X, GRID_Y, GRID_PIXELS,
  COLOR_GRID, COLOR_EMPTY, COLOR_TEXT_DARK, COLOR_TEXT_LIGHT, TILE_COLORS,
} from "./config";
import { createGame, move } from "./logic";
import type { Direction, GameState } from "./types";

export class GameScene extends Container {
  private state: GameState = createGame();
  private drawing = new Graphics();
  private tiles = new Container(); 
  private scoreText: Text;
  private onFinish: (score: number) => void;
  private startX = 0;
  private startY = 0;

  constructor(onFinish: (score: number) => void) {
    super();
    this.onFinish = onFinish;

    this.scoreText = new Text({ text: "Score : 0", style: { fontSize: 32, fill: COLOR_TEXT_DARK } });
    this.scoreText.anchor.set(0.5);
    this.scoreText.position.set(GAME_WIDTH / 2, 80);
    this.addChild(this.scoreText);

    this.drawing.position.set(GRID_X, GRID_Y);
    this.tiles.position.set(GRID_X, GRID_Y);
    this.addChild(this.drawing, this.tiles);
    this.draw();

    this.eventMode = "static";
    this.hitArea = { contains: () => true };
    this.on("pointerdown", (e) => {
      this.startX = e.global.x;
      this.startY = e.global.y;
    });
    this.on("pointerup", (e) => {
      const dx = e.global.x - this.startX;
      const dy = e.global.y - this.startY;
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
      if (Math.abs(dx) > Math.abs(dy)) this.play(dx > 0 ? "right" : "left");
      else this.play(dy > 0 ? "down" : "up");
    });

    window.addEventListener("keydown", this.onKey);
  }

  private onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "z") this.play("up");
    if (e.key === "ArrowDown" || e.key === "s") this.play("down");
    if (e.key === "ArrowLeft" || e.key === "q") this.play("left");
    if (e.key === "ArrowRight" || e.key === "d") this.play("right");
  };

  private play(dir: Direction) {
    move(this.state, dir);
    this.scoreText.text = `Score : ${this.state.score}`;
    this.draw();
    if (this.state.gameOver) {
      setTimeout(() => this.onFinish(this.state.score), 800);
    }
  }


  private draw() {
    const g = this.drawing;
    g.clear();
    this.tiles.removeChildren().forEach((t) => t.destroy());

    g.roundRect(0, 0, GRID_PIXELS, GRID_PIXELS, 8).fill(COLOR_GRID);

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const x = GAP + c * (CELL_SIZE + GAP);
        const y = GAP + r * (CELL_SIZE + GAP);
        const value = this.state.grid[r][c];

        const color = value === 0 ? COLOR_EMPTY : (TILE_COLORS[value] ?? TILE_COLORS[2048]);
        g.roundRect(x, y, CELL_SIZE, CELL_SIZE, 6).fill(color);

        if (value !== 0) {
          const text = new Text({
            text: String(value),
            style: {
              fontSize: value >= 1024 ? 32 : value >= 128 ? 38 : 46,
              fontWeight: "bold",
              fill: value <= 4 ? COLOR_TEXT_DARK : COLOR_TEXT_LIGHT,
            },
          });
          text.anchor.set(0.5);
          text.position.set(x + CELL_SIZE / 2, y + CELL_SIZE / 2);
          this.tiles.addChild(text);
        }
      }
    }
  }

  destroy(options?: Parameters<Container["destroy"]>[0]) {
    window.removeEventListener("keydown", this.onKey);
    super.destroy(options);
  }
}