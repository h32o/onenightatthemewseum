import { Container, Graphics, Text } from 'pixi.js';
import { W, STATUS_H } from './constants';
import { LANG } from '../../i18n';

/** Dates et heures au format du pays où l'on se trouve. */
const LOCALE = LANG === 'en' ? 'en-GB' : 'fr-FR';

export class StatusBar extends Container {
  private clock = new Text({ text: '', style: { fill: '#ffffff', fontSize: 13, fontWeight: '600' } });
  private acc = 1000;

  constructor() {
    super();
    this.addChild(new Graphics().rect(0, 0, W, STATUS_H).fill({ color: 0x000000, alpha: 0.12 }));
    this.clock.position.set(14, 6);

    const battery = new Graphics()
      .roundRect(0, 0, 24, 12, 3.5).stroke({ width: 1, color: 0xffffff, alpha: 0.7 })
      .roundRect(2, 2, 20, 8, 2).fill(0xffffff)
      .roundRect(25, 4, 2, 4, 1).fill({ color: 0xffffff, alpha: 0.7 });
    battery.position.set(W - 14 - 27, (STATUS_H - 12) / 2);

    this.addChild(this.clock, battery);
  }

  update(dtMs: number) {
    this.acc += dtMs;
    if (this.acc >= 1000) {
      this.acc = 0;
      this.clock.text = new Date().toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
    }
  }
}