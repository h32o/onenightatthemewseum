import { Container } from 'pixi.js';
import type { AppDef, NavKey, PhoneScreen } from '../../phone/phoneGui/types';
import { createBlackjack } from './index';
import type { BlackjackGame } from './index';

class BlackjackScreen implements PhoneScreen {
  view = new Container();
  private game: BlackjackGame;

  constructor() {
    this.game = createBlackjack();
    this.view.addChild(this.game.view);   // le téléphone détruit la vue en quittant
  }

  update(dtMs: number) { this.game.update(dtMs); }
  onNav(key: NavKey) { return this.game.nav(key); }
}

export const blackjackApp: AppDef = {
  id: 'bj',
  title: 'Blackjack',
  icon: '🃏',
  color: 0xc62828,
  image: '/icons/blackjack.png',
  create: () => new BlackjackScreen(),
};
