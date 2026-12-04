import { Container, Text } from "pixi.js";
import { CATEGORIES, GAME_WIDTH } from "./config";
import { computeScore } from "./logic";
import type { Answers, Validations } from "./types";

export class ResultScene extends Container {
  private answers: Answers;
  private isHost: boolean;
  private validations: Validations = {};
  private scoreText: Text;
  private lines: Record<string, Text> = {};

  constructor(letter: string, answers: Answers, isHost: boolean, onReplay: () => void) {
    super();
    this.answers = answers;
    this.isHost = isHost;

    for (const category of CATEGORIES) this.validations[category] = false;

    const title = new Text({ text: `Lettre ${letter}`, style: { fontSize: 40, fill: 0xffffff } });
    title.anchor.set(0.5);
    title.position.set(GAME_WIDTH / 2, 60);
    this.addChild(title);

    CATEGORIES.forEach((category, i) => {
      const line = new Text({ text: "", style: { fontSize: 22, fill: 0xffffff } });
      line.position.set(30, 130 + i * 80);
      this.lines[category] = line;
      this.refreshLine(category);

      if (this.isHost) {
        line.eventMode = "static";
        line.cursor = "pointer";
        line.on("pointertap", () => {
          this.validations[category] = !this.validations[category];
          this.refreshLine(category);
          this.refreshScore();
        });
      }
      this.addChild(line);
    });


    this.scoreText = new Text({ text: "", style: { fontSize: 32, fill: 0xffd54f } });
    this.scoreText.anchor.set(0.5);
    this.scoreText.position.set(GAME_WIDTH / 2, 580);
    this.addChild(this.scoreText);
    this.refreshScore();

    const replay = new Text({ text: "[ Rejouer ]", style: { fontSize: 30, fill: 0x81c784 } });
    replay.anchor.set(0.5);
    replay.position.set(GAME_WIDTH / 2, 700);
    replay.eventMode = "static";
    replay.cursor = "pointer";
    replay.on("pointertap", onReplay);
    this.addChild(replay);
  }

  private refreshLine(category: string) {
    const icon = this.validations[category] ? "✅" : "❌";
    this.lines[category].text = `${icon} ${category}\n     ${this.answers[category] || "(vide)"}`;
  }

  private refreshScore() {
    this.scoreText.text = `Score : ${computeScore(this.validations)}`;
  }
}