import type { AppDef } from '../phone/phoneGui/types';
import { petitBacApp } from './petit_bac/phoneApp';
import { blackjackApp } from './blackjack/phoneApp';
import { snakeApp } from './snake/phoneApp';
import { game2048App } from './game_2048/phoneApp';

export const apps: AppDef[] = [
  petitBacApp,
  blackjackApp,
  snakeApp,
  game2048App,
];
