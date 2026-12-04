import { Container, Graphics } from 'pixi.js';
import { W, H, HOME_H } from './constants';

export class HomeBar extends Container {
  constructor(onHome: () => void) {
    super();
    const hit = new Graphics().rect(0, 0, W, HOME_H).fill({ color: 0x000000, alpha: 0.01 });
    const pill = new Graphics().roundRect(W / 2 - 50, 10, 100, 5, 3).fill({ color: 0xffffff, alpha: 0.85 });
    this.addChild(hit, pill);
    this.position.set(0, H - HOME_H);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', onHome);
  }
}