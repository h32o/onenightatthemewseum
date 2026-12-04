export type Answers = Record<string, string>;
export type Validations = Record<string, boolean>;
export interface RoundResult {
  letter: string;
  answers: Answers;
  validations: Validations;
  score: number;
}

