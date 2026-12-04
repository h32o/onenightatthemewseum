import type { Container } from 'pixi.js';
import { GameScene } from './GameScene';
import type { Key } from './types';

export interface BlackjackGame {
  view: Container;
  update(dtMs: number): void;
  nav(key: Key): boolean;
}

export function createBlackjack(): BlackjackGame {
  const scene = new GameScene();
  return {
    view: scene,
    update: (dtMs) => scene.update(dtMs),
    nav: (key) => scene.nav(key),
  };
}
