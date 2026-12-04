import { pixiGameApp } from '../pixiGameApp';
import { createGame2048 } from './index';
import { GAME_WIDTH, GAME_HEIGHT, COLOR_BG } from './config';

export const game2048App = pixiGameApp({
  id: '2048',
  title: '2048',
  icon: '🔢',
  color: 0x6a1b9a,
  image: '/icons/2048.png',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  background: COLOR_BG,
  chrome: 0x14182b,   // bandes sombres : la barre d'état et la barre home du téléphone restent lisibles
  start: createGame2048,
});
