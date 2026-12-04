import { POINTS_VALID } from "./config";
import type { Answers, Validations} from "./types";

const LETTERS = "ABCDEFGHIJLMNOPQRSTUV";

export function pickLetter(): string {
    const randomIndex = Math.floor(Math.random() * LETTERS.length);
    return LETTERS[randomIndex];
    }

export function computeScore(validations: Validations): number {
  let score = 0;
  for (const category in validations) {
    if (validations[category]) {
      score += POINTS_VALID;
    }
  }
  return score;
}