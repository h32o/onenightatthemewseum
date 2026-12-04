import type { Application, Container } from "pixi.js";
import { GameScene } from "./GameScene";
import { ResultScene } from "./ResultScene";

export function createGame2048(app: Application) {
  let current: Container | null = null;

  function show(scene: Container) {
    if (current) current.destroy({ children: true });
    current = scene;
    app.stage.addChild(scene);
  }

  function start() {
    show(new GameScene((score) => show(new ResultScene(score, start))));
  }

  start();
}