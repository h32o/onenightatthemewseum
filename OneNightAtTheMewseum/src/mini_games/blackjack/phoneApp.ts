import { Container } from 'pixi.js';
import type { AppDef, NavKey, PhoneScreen } from '../../phone/phoneGui/types';
import { createBlackjack } from './index';
import type { BlackjackGame } from './index';
import { createModeMenu } from '../modeMenu';
import { DuelScene } from './duel';
import { createSearchScreen } from '../../net/searchScreen';
import type { Link } from '../../net/link';

class BlackjackScreen implements PhoneScreen {
  view = new Container();
  private game?: BlackjackGame;
  private duel?: DuelScene;
  private link?: Link;
  private search?: ReturnType<typeof createSearchScreen>;

  constructor() {
    this.showMenu();
  }

  private clear(): void {
    for (const child of this.view.removeChildren()) child.destroy({ children: true });
    this.game = undefined;
    this.duel = undefined;
  }

  private showMenu(): void {
    this.link = undefined;
    this.search?.dispose();
    this.search = undefined;
    this.clear();

    const menu = createModeMenu('Blackjack', {
      solo: () => this.startSolo(),
      multi: () => this.startMatch(),
    });
    this.view.addChild(menu.view);
  }

  private startSolo(): void {
    this.clear();
    this.game = createBlackjack();
    this.view.addChild(this.game.view);
  }

  private startMatch(): void {
    const pending: unknown[] = [];

    const search = createSearchScreen('blackjack', {
      onMessage: (message) => {
        if (this.duel) this.duel.receive(message);
        else pending.push(message);
      },
      onMatched: (role, link) => {
        search.dispose();
        this.search = undefined;
        this.clear();
        this.link = link;
        this.duel = new DuelScene(role, link);
        this.view.addChild(this.duel);
        for (const message of pending.splice(0)) this.duel.receive(message);
      },
      onCancel: () => this.showMenu(),
      onPeerLeft: () => this.endMatch(),
    });

    this.search = search;
    this.clear();
    this.view.addChild(search.view);
  }

  private endMatch(): void {
    this.link?.close();
    this.link = undefined;
    this.duel = undefined;
    this.game = undefined;
    this.showMenu();
  }

  update(dtMs: number): void {
    this.game?.update(dtMs);
    this.duel?.update(dtMs);
  }

  onNav(key: NavKey): boolean {
    if (this.search) return this.search.onNav?.(key) !== false;
    return this.game?.nav(key) ?? this.duel?.nav(key) ?? false;
  }

  onExit(): void {
    this.search?.dispose();
    this.link?.close();
  }
}

export const blackjackApp: AppDef = {
  id: 'bj',
  title: 'Blackjack',
  icon: '🃏',
  color: 0xc62828,
  image: '/icons/blackjack.png',
  create: () => new BlackjackScreen(),
};
