import type { Application, Container } from "pixi.js";
import { GameScene } from "./GameScene";
import { ResultScene } from "./ResultScene";


export function createPetitBac(app: Application, isHost = true) {
  let current: Container | null = null;

  function show(scene: Container) {
    if (current) current.destroy({ children: true }); 
    current = scene;
    app.stage.addChild(scene);
  }

  function startRound() {
    show(
      new GameScene((letter, answers) => {
        show(new ResultScene(letter, answers, isHost, startRound));
      })
    );
  }

  startRound();
}