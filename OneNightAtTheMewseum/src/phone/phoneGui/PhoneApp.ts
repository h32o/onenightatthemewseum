import { Application, Assets, Container } from 'pixi.js';
import { loadIcons } from './iconTextures';
import { W, H } from './constants';
import { ScreenManager } from './ScreenManager';
import { StatusBar } from './StatusBar';
import { HomeBar } from './HomeBar';
import { Launcher } from './Launcher';
import type { AppDef, NavKey } from './types';


const KEYMAP: Record<string, NavKey> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  Enter: 'confirm', ' ': 'confirm',
  Escape: 'back', Backspace: 'back',
};

export class PhoneApp {
  app = new Application();
  private screens!: ScreenManager;
  private launcher!: Launcher;
  private status = new StatusBar();
  private atHome = true;
  private inputEnabled = true;

private apps: AppDef[];
private overlay: HTMLElement;

constructor(apps: AppDef[], overlay: HTMLElement) {
  this.apps = apps;
  this.overlay = overlay;
}
  async init(resolution = window.devicePixelRatio || 1) {
    await this.app.init({
      width: W, height: H, background: '#000',
      autoStart: false, resolution, autoDensity: true,
    });
    this.app.canvas.style.touchAction = 'none';   // empêche le scroll de la page pendant un swipe

    const screenLayer = new Container();
    const chrome = new Container();
    chrome.addChild(this.status, new HomeBar(() => this.goHome()));
    this.app.stage.addChild(screenLayer, chrome);   // le châssis reste au-dessus

    this.screens = new ScreenManager(screenLayer, this.overlay);
    const urls = this.apps.map((a) => a.image).filter((u): u is string => !!u);
    await loadIcons(urls);
    await Promise.all(urls.map((u) => Assets.load(u).catch(() => console.warn('Icône introuvable :', u)))); 
    this.launcher = new Launcher(this.apps, (d) => this.openApp(d));
    this.screens.show(this.launcher, 'none');

    window.addEventListener('keydown', this.onKey);
  }

  // --- Entrées ------------------------------------------------------------

  private onKey = (e: KeyboardEvent) => {
    if (!this.inputEnabled) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;  // saisie du Petit Bac
    const key = KEYMAP[e.key];
    if (!key) return;
    e.preventDefault();
    this.nav(key);
  };

  /** Utilisable aussi depuis l'extérieur (manette, boutons 3D...). */
  nav(key: NavKey) {
    const handled = this.screens.current?.onNav?.(key) ?? false;
    if (key === 'back' && !handled && !this.atHome) this.goHome();
  }

  /** À couper quand le joueur n'utilise pas le téléphone (ex: il se déplace en 3D). */
  setInputEnabled(v: boolean) { this.inputEnabled = v; }

  // --- Navigation entre écrans -------------------------------------------

  openApp(def: AppDef) {
    if (!this.atHome) return;
    this.atHome = false;
    this.screens.show(def.create(), 'open');
  }

  goHome() {
    if (this.atHome) return;
    this.atHome = true;
    this.screens.show(this.launcher, 'close');
  }

  // --- Boucle -------------------------------------------------------------

  get canvas() { return this.app.canvas; }

  tick(dtMs: number) {
    this.status.update(dtMs);
    this.screens.update(dtMs);
    this.app.renderer.render(this.app.stage);
  }

  destroy() {
    window.removeEventListener('keydown', this.onKey);
    this.app.destroy(true, { children: true});
  }
fit(cssWidth: number, dpr: number = window.devicePixelRatio || 1) {
  const res = Math.min(3, Math.max(1, (cssWidth * dpr) / W));
  this.app.renderer.resize(W, H, res);
  const s = this.app.canvas.style;  
  s.width = '100%';
  s.height = '100%';
  s.display = 'block';
}
}
