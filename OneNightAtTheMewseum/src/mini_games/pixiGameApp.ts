import { Container, Graphics } from 'pixi.js';
import type { Application } from 'pixi.js';
import type { AppDef, PhoneScreen } from '../phone/phoneGui/types';
import { W, H, STATUS_H, HOME_H } from '../phone/phoneGui/constants';

interface Options {
  id: string;
  title: string;
  icon: string;
  color: number;
  image?: string;
  width: number;                         // taille d'origine du jeu
  height: number;
  background: number;                    // couleur de fond du jeu
  chrome?: number;                       // couleur des bandes sous la barre d'état et la barre home (défaut : background)
  start: (app: Application) => void;     // ex: createSnake
}

class ScaledGameScreen implements PhoneScreen {
  view = new Container();
  private stage = new Container();
  private opts: Options;

  constructor(opts: Options) {
    this.opts = opts;
    this.view.addChild(
      new Graphics().rect(0, 0, W, H).fill(opts.chrome ?? opts.background),
      new Graphics().rect(0, STATUS_H, W, H - STATUS_H - HOME_H).fill(opts.background),
      this.stage,
    );
  }

  onEnter() {
    const { width, height } = this.opts;
    // réduit le jeu pour tenir entre la barre d'état et la barre home
    const s = Math.min(W / width, (H - STATUS_H - HOME_H) / height);
    this.stage.scale.set(s);
    this.stage.position.set((W - width * s) / 2, STATUS_H);

    // ces jeux n'utilisent que app.stage
    this.opts.start({ stage: this.stage } as unknown as Application);
  }

  onExit() {
    // détruit la scène en cours : arrête timers et écouteurs clavier
    for (const c of this.stage.removeChildren()) c.destroy({ children: true });
  }
}

export function pixiGameApp(o: Options): AppDef {
  return {
    id: o.id,
    title: o.title,
    icon: o.icon,
    color: o.color,
    image: o.image,
    create: () => new ScaledGameScreen(o),
  };
}
