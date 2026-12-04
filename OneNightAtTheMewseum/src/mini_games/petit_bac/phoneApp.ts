import { Container, Graphics } from 'pixi.js';
import type { Application } from 'pixi.js';
import type { AppDef, PhoneScreen } from '../../phone/phoneGui/types';
import { W, H, STATUS_H, HOME_H } from '../../phone/phoneGui/constants';
import { createPetitBac } from './index';
import { GAME_WIDTH, GAME_HEIGHT } from './config';
import { petitBacHost } from './host';

class PetitBacScreen implements PhoneScreen {
  view = new Container();
  private stage = new Container();

  constructor() {
    this.view.addChild(new Graphics().rect(0, 0, W, H).fill(0x1b2a49), this.stage);
  }

  onEnter(overlay: HTMLElement) {
    // le jeu fait 480x800 : on le réduit pour tenir entre la barre d'état et la barre home
    const s = Math.min(W / GAME_WIDTH, (H - STATUS_H - HOME_H) / GAME_HEIGHT);
    this.stage.scale.set(s);
    this.stage.position.set((W - GAME_WIDTH * s) / 2, STATUS_H);

    // les champs de saisie vont dans l'overlay du téléphone, en pourcentage de sa hauteur
    petitBacHost.overlay = overlay;
    petitBacHost.position = 'absolute';
    petitBacHost.formTop = `${((STATUS_H + 220 * s) / H) * 100}%`;

    // le jeu n'utilise que app.stage
    createPetitBac({ stage: this.stage } as unknown as Application, true);
  }

  onExit() {
    // détruit la scène en cours : arrête le timer et retire les <input>
    for (const c of this.stage.removeChildren()) c.destroy({ children: true });
    petitBacHost.overlay = document.body;
    petitBacHost.position = 'fixed';
    petitBacHost.formTop = '220px';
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
