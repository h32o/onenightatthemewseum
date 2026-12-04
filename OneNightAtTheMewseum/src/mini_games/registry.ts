import type { AppDef } from '../phone/phoneGui/types';
import { petitBacApp } from './petit_bac/phoneApp';
import { blackjackApp } from './blackjack/phoneApp';
import { snakeApp } from './snake/phoneApp';
import { game2048App } from './game_2048/phoneApp';
import { decathlonApp } from '../phone/apps/decathlonApp';
import { visitorsApp } from '../phone/apps/visitorsApp';

export const apps: AppDef[] = [
  petitBacApp,
  blackjackApp,
  snakeApp,
  game2048App,
  decathlonApp,
  visitorsApp,
];
