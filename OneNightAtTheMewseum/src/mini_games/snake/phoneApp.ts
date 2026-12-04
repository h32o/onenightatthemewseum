import { pixiGameApp } from '../pixiGameApp';
import { createSnake } from './index';
import { GAME_WIDTH, GAME_HEIGHT, COLOR_BG } from './config';

export const snakeApp = pixiGameApp({
  id: 'snake',
  title: 'Snake',
  icon: '🐍',
  color: 0x2e7d32,
  image: '/icons/snake.png',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  background: COLOR_BG,
  start: createSnake,
});
