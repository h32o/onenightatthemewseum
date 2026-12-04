import { Container, Graphics } from 'pixi.js';
import type { Application } from 'pixi.js';
import type { AppDef, NavKey, PhoneScreen } from '../../phone/phoneGui/types';
import { W, H, STATUS_H, HOME_H } from '../../phone/phoneGui/constants';
import { createPetitBac } from './index';
import { GAME_WIDTH, GAME_HEIGHT } from './config';
import { petitBacHost } from './host';
import { createModeMenu } from '../modeMenu';
import { PetitBacDuel } from './duel';
import { createSearchScreen } from '../../net/searchScreen';
import type { Link } from '../../net/link';

class PetitBacScreen implements PhoneScreen {
  view = new Container();
  private stage = new Container();
  private menu = new Container();
  private duel?: PetitBacDuel;
  private link?: Link;
  private search?: ReturnType<typeof createSearchScreen>;
  private overlay?: HTMLElement;

  constructor() {
    this.view.addChild(new Graphics().rect(0, 0, W, H).fill(0x1b2a49), this.stage, this.menu);
  }

  onEnter(overlay: HTMLElement) {
    this.overlay = overlay;

    const s = Math.min(W / GAME_WIDTH, (H - STATUS_H - HOME_H) / GAME_HEIGHT);
    this.stage.scale.set(s);
    this.stage.position.set((W - GAME_WIDTH * s) / 2, STATUS_H);

    petitBacHost.overlay = overlay;
    petitBacHost.position = 'absolute';
    petitBacHost.formTop = `${((STATUS_H + 220 * s) / H) * 100}%`;

    this.showMenu();
  }

  private clearStage(): void {
    for (const child of this.stage.removeChildren()) child.destroy({ children: true });
    this.duel = undefined;
  }

  private clearMenu(): void {
    for (const child of this.menu.removeChildren()) child.destroy({ children: true });
  }

  private showMenu(): void {
    this.link = undefined;
    this.search?.dispose();
    this.search = undefined;
    this.clearStage();
    this.clearMenu();

    const menu = createModeMenu('Petit Bac', {
      solo: () => this.startSolo(),
      multi: () => this.startMatch(),
    });
    this.menu.addChild(menu.view);
  }

  private startSolo(): void {
    this.clearMenu();
    this.clearStage();
    createPetitBac({ stage: this.stage } as unknown as Application, true);
  }

  private startMatch(): void {
    const pending: unknown[] = [];

    const search = createSearchScreen('petit-bac', {
      onMessage: (message) => {
        if (this.duel) this.duel.receive(message);
        else pending.push(message);
      },
      onMatched: (role, link) => {
        search.dispose();
        this.search = undefined;
        this.clearMenu();
        this.clearStage();
        this.link = link;
        this.duel = new PetitBacDuel(role, link);
        this.stage.addChild(this.duel.view);
        if (this.overlay) this.duel.onEnter(this.overlay);
        for (const message of pending.splice(0)) this.duel.receive(message);
      },
      onCancel: () => this.showMenu(),
      onPeerLeft: () => this.endMatch(),
    });

    this.search = search;
    this.clearMenu();
    this.menu.addChild(search.view);
  }

  private endMatch(): void {
    this.link?.close();
    this.link = undefined;
    this.duel = undefined;
    this.showMenu();
  }

  onNav(key: NavKey): boolean {
    if (this.search) return this.search.onNav?.(key) !== false;
    return key !== 'back';
  }

  onExit(): void {
    this.search?.dispose();
    this.link?.close();
  }
}

export const petitBacApp: AppDef = {
  id: 'bac',
  title: 'Petit Bac',
  icon: '🔤',
  color: 0x1565c0,
  image: '/icons/petit_bac.png',
  create: () => new PetitBacScreen(),
};
