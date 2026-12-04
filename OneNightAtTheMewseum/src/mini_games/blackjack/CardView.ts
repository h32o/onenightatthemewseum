import { Container, Graphics, Text } from 'pixi.js';
import type { Card } from './types';
import { CARD_H, CARD_W, GAME_WIDTH } from './config';

/** Une carte : son origine est son centre, elle glisse vers sa cible et peut se retourner. */
export class CardView extends Container {
  faceUp: boolean;
  private face = new Container();
  private back = new Graphics();
  private tx: number;
  private ty: number;
  private flipT = -1;

  constructor(card: Card, faceUp: boolean) {
    super();
    this.faceUp = faceUp;
    this.pivot.set(CARD_W / 2, CARD_H / 2);
    this.position.set(GAME_WIDTH + 60, 80);   // départ : le sabot, hors écran
    this.tx = this.x;
    this.ty = this.y;

    const color = card.suit === '♥' || card.suit === '♦' ? 0xc62828 : 0x151515;
    const bg = new Graphics()
      .roundRect(0, 0, CARD_W, CARD_H, 7).fill(0xffffff)
      .roundRect(0, 0, CARD_W, CARD_H, 7).stroke({ width: 1, color: 0xbbbbbb });
    const rank = new Text({ text: card.rank, style: { fill: color, fontSize: 17, fontWeight: '700' } });
    rank.position.set(5, 3);
    const small = new Text({ text: card.suit, style: { fill: color, fontSize: 13 } });
    small.position.set(5, 21);
    const big = new Text({ text: card.suit, style: { fill: color, fontSize: 32 } });
    big.anchor.set(0.5);
    big.position.set(CARD_W / 2 + 3, CARD_H / 2 + 8);
    this.face.addChild(bg, rank, small, big);

    this.back
      .roundRect(0, 0, CARD_W, CARD_H, 7).fill(0x1b3a8a)
      .roundRect(5, 5, CARD_W - 10, CARD_H - 10, 4).stroke({ width: 2, color: 0xffffff, alpha: 0.6 });

    this.addChild(this.face, this.back);
    this.refreshSide();
  }

  moveTo(x: number, y: number) { this.tx = x; this.ty = y; }
  flip() { this.flipT = 0; }

  private refreshSide() {
    this.face.visible = this.faceUp;
    this.back.visible = !this.faceUp;
  }

  update(dtMs: number) {
    const k = 1 - Math.exp(-dtMs / 80);
    this.x += (this.tx - this.x) * k;
    this.y += (this.ty - this.y) * k;

    if (this.flipT >= 0) {
      this.flipT += dtMs / 260;
      if (this.flipT >= 0.5 && !this.faceUp) { this.faceUp = true; this.refreshSide(); }
      if (this.flipT >= 1) { this.flipT = -1; this.scale.x = 1; }
      else this.scale.x = Math.max(0.02, Math.abs(1 - 2 * this.flipT));
    }
  }
}
