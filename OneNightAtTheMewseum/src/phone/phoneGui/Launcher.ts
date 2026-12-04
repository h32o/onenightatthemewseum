import { Container, Graphics, Rectangle } from 'pixi.js';
import type { AppDef, NavKey, PhoneScreen } from './types';
import { AppIcon, ICON_SIZE } from './AppIcon';
import { SpaceBackground } from './SpaceBackground';
import { InfoWidget, WIDGET_W } from './InfoWidget';
import { W, H, STATUS_H } from './constants';

const MAX_APPS = 8;
const COLS = 4;
const MARGIN = 26;        // marge gauche/droite
const ROW_H = 140;        // distance entre les deux rangées
const GRID_TOP = 290;     // centre de la 1re rangée

export class Launcher implements PhoneScreen {
  view = new Container();
  persistent = true;

  private bg = new SpaceBackground();
  private widget = new InfoWidget();
  private ring = new Graphics();
  private slots: { x: number; y: number }[] = [];
  private apps: AppDef[];
  private onOpen: (d: AppDef) => void;
  private selected = 0;
  private keyboardMode = false;
  private t = 0;

  constructor(allApps: AppDef[], onOpen: (d: AppDef) => void) {
    this.onOpen = onOpen;
    if (allApps.length > MAX_APPS) {
      console.warn(`Launcher: ${allApps.length} apps, seules les ${MAX_APPS} premières sont affichées.`);
    }
    this.apps = allApps.slice(0, MAX_APPS);

    this.widget.position.set((W - WIDGET_W) / 2, STATUS_H + 14);
    this.view.addChild(this.bg, this.widget);

    // Colonnes réparties sur toute la largeur utile
    const step = (W - 2 * MARGIN - ICON_SIZE) / (COLS - 1);
    this.apps.forEach((def, i) => {
      const x = MARGIN + ICON_SIZE / 2 + (i % COLS) * step;
      const y = GRID_TOP + Math.floor(i / COLS) * ROW_H;
      this.slots.push({ x, y });
      const icon = new AppIcon(def, (d) => this.onOpen(d));
      icon.position.set(x, y);
      this.view.addChild(icon);
    });

    const r = ICON_SIZE / 2 + 5;
    this.ring.roundRect(-r, -r, r * 2, r * 2, 20).stroke({ width: 3, color: 0xffffff });
    this.ring.visible = false;
    this.view.addChild(this.ring);

    this.view.eventMode = 'static';
    this.view.hitArea = new Rectangle(0, 0, W, H);
    this.view.on('pointerdown', () => { this.keyboardMode = false; });
  }

  onNav(key: NavKey): boolean {
    if (key === 'back') return false;
    const n = this.apps.length;
    this.keyboardMode = true;

    switch (key) {
      case 'left':  this.selected = Math.max(0, this.selected - 1); break;
      case 'right': this.selected = Math.min(n - 1, this.selected + 1); break;
      case 'up':    if (this.selected - COLS >= 0) this.selected -= COLS; break;
      case 'down':  if (this.selected + COLS <= n - 1) this.selected += COLS; break;
      case 'confirm': this.onOpen(this.apps[this.selected]); break;
    }
    return true;
  }

  update(dtMs: number) {
    this.t += dtMs;
    this.bg.update(dtMs);
    this.widget.update(dtMs);

    this.ring.visible = this.keyboardMode;
    this.ring.alpha = 0.75 + 0.25 * Math.sin(this.t / 220);
    const s = this.slots[this.selected];
    if (s) this.ring.position.set(s.x, s.y);
  }
}