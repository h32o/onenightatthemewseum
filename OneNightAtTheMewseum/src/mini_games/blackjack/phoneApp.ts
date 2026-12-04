import { Container } from 'pixi.js';
import type { AppDef, NavKey, PhoneScreen } from '../../phone/phoneGui/types';
import { createBlackjack } from './index';
import type { BlackjackGame } from './index';
import { createModeMenu } from '../modeMenu';
import { DuelScene, type DuelRole } from './duel';
import { createLobbyScreen, type LobbyRole } from '../../net/lobbyScreen';
import type { Link } from '../../net/peer';

class BlackjackScreen implements PhoneScreen {
  view = new Container();
  private game?: BlackjackGame;
  private duel?: DuelScene;
  private link?: Link;
  private lobby?: ReturnType<typeof createLobbyScreen>;
  private overlay?: HTMLElement;

  constructor() {
    this.showMenu();
  }

  onEnter(overlay: HTMLElement): void {
    this.overlay = overlay;
  }

  private clear(): void {
    for (const child of this.view.removeChildren()) child.destroy({ children: true });
    this.game = undefined;
    this.duel = undefined;
  }

  private showMenu(): void {
    this.link = undefined;
    this.lobby?.dispose();
    this.lobby = undefined;
    this.clear();
    const menu = createModeMenu('Blackjack', {
      solo: () => this.startSolo(),
      host: () => this.startDuel('host'),
      join: () => this.startDuel('guest'),
    });
    this.view.addChild(menu.view);
  }

  private startSolo(): void {
    this.clear();
    this.game = createBlackjack();
    this.view.addChild(this.game.view);
  }

  private startDuel(role: DuelRole): void {
    const pending: unknown[] = [];

    const lobby = createLobbyScreen(role === 'host' ? 'host' : 'join', {
      onMessage: (message) => {
        if (this.duel) this.duel.receive(message);
        else pending.push(message);
      },
      onConnected: (link) => {
        lobby.dispose();
        this.clear();
        this.link = link;
        this.duel = new DuelScene(role, link);
        this.view.addChild(this.duel);
        for (const message of pending.splice(0)) this.duel.receive(message);
      },
      onCancel: () => this.showMenu(),
    });

    this.lobby = lobby;
    this.clear();
    this.view.addChild(lobby.view);
    if (this.overlay) lobby.onEnter?.(this.overlay);
  }

  update(dtMs: number): void {
    this.game?.update(dtMs);
    this.duel?.update(dtMs);
  }

  onNav(key: NavKey): boolean {
    if (this.lobby) return this.lobby.onNav?.(key) !== false;
    return this.game?.nav(key) ?? this.duel?.nav(key) ?? false;
  }

  onExit(): void {
    this.lobby?.cancel();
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
