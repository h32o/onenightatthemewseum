import type { AppDef } from '../phoneGui/types';
import { placeholder } from './placeholder';

const make = (id: string, title: string, icon: string, color: number, image?: string): AppDef =>
  ({ id, title, icon, color, image, create: placeholder(title, color) });

export const apps: AppDef[] = [
  make('snake',    'Snake',      '🐍', 0x2e7d32, '/icons/snake.png'),
  make('flappy',   'Flappy',     '🐤', 0xf9a825, '/icons/flappy_bird.png'),
  make('bj',       'Blackjack',  '🃏', 0xc62828, '/icons/blackjack.png'),
  make('bac',      'Petit Bac',  '🔤', 0x1565c0, '/icons/petit_bac.png'),
  make('2048',     '2048',       '🔢', 0x6a1b9a, '/icons/2048.png'),
  make('roulette', 'Roulette',   '🎰', 0x00838f, '/icons/roulette.png'),
  make('7famille', '7 Familles', '🃏', 0xef6c00, '/icons/7famille.png'),
  make('jklm',     'JKLM',       '🎮', 0xad1457, '/icons/jklm.png'),
];