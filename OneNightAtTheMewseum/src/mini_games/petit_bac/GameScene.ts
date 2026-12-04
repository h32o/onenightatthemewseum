import { Container, Text } from "pixi.js";
import { CATEGORIES, ROUND_DURATION, GAME_WIDTH } from "./config";
import { pickLetter } from "./logic";
import type { Answers } from "./types";
import { petitBacHost } from "./host";

export class GameScene extends Container {
  private letter: string;
  private remaining = ROUND_DURATION;
  private timerText: Text;
  private form = document.createElement("div");
  private inputs: Record<string, HTMLInputElement> = {};
  private interval: number;
  private done = false;
  private onFinish: (letter: string, answers: Answers) => void;

   constructor(onFinish: (letter: string, answers: Answers) => void, letter = pickLetter()) {
    super();
    this.onFinish = onFinish;
    this.letter = letter;

    const letterText = new Text({ text: this.letter, style: { fontSize: 110, fill: 0xffffff } });
    letterText.anchor.set(0.5);
    letterText.position.set(GAME_WIDTH / 2, 90);
    this.addChild(letterText);

    this.timerText = new Text({ text: `${this.remaining}s`, style: { fontSize: 40, fill: 0xffd54f } });
    this.timerText.anchor.set(0.5);
    this.timerText.position.set(GAME_WIDTH / 2, 185);
    this.addChild(this.timerText);

    this.form.style.cssText =
  ` position:${petitBacHost.position}; top:${petitBacHost.formTop}; left:50%; transform:translateX(-50%); width:90%; max-width:400px; pointer-events:auto;`;
    for (const category of CATEGORIES) {
      const input = document.createElement("input");
      input.placeholder = category;
      input.style.cssText = "display:block; width:100%; height:46px; margin-bottom:14px; font-size:20px; padding:0 10px; box-sizing:border-box;";
      this.form.appendChild(input);
      this.inputs[category] = input;
    }


    const button = document.createElement("button");
    button.textContent = "Valider";
    button.style.cssText = "width:100%; height:50px; font-size:22px;";
    button.onclick = () => this.finish();
    this.form.appendChild(button);

    petitBacHost.overlay.appendChild(this.form);
    this.interval = window.setInterval(() => {
      this.remaining--;
      this.timerText.text = `${this.remaining}s`;
      if (this.remaining <= 0) this.finish();
    }, 1000);
  }

  private finish() {
    if (this.done) return;
    this.done = true;

    const answers: Answers = {};
    for (const category of CATEGORIES) answers[category] = this.inputs[category].value.trim();
    this.onFinish(this.letter, answers);
  }

  destroy(options?: Parameters<Container["destroy"]>[0]) {
    clearInterval(this.interval);
    this.form.remove();
    super.destroy(options);
  }
}