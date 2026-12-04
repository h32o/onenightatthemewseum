import { Container, Text } from "pixi.js";
import { GAME_WIDTH, COLOR_TEXT_DARK } from "./config";

export class ResultScene extends Container {
  constructor(score: number, onReplay: () => void) {
    super();

    const title = new Text({ text: "Game Over", style: { fontSize: 56, fill: 0xe53935 } });
    title.anchor.set(0.5);
    title.position.set(GAME_WIDTH / 2, 250);
    this.addChild(title);

    const scoreText = new Text({ text: `Score : ${score}`, style: { fontSize: 36, fill: COLOR_TEXT_DARK } });
    scoreText.anchor.set(0.5);
    scoreText.position.set(GAME_WIDTH / 2, 340);
    this.addChild(scoreText);

    const replay = new Text({ text: "[ Rejouer ]", style: { fontSize: 32, fill: 0x2e7d32 } });
    replay.anchor.set(0.5);
    replay.position.set(GAME_WIDTH / 2, 450);
    replay.eventMode = "static";
    replay.cursor = "pointer";
    replay.on("pointertap", onReplay);
    this.addChild(replay);
  }
}