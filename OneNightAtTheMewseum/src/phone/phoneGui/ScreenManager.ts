import { Container } from 'pixi.js';
import type { PhoneScreen } from './types';
import { W, H } from './constants';

interface Tween { t: number; fn: (k: number) => void; done: () => void }

export class ScreenManager {
  current: PhoneScreen | null = null;
  private tween: Tween | null = null;

private layer: Container;
private overlay: HTMLElement;

constructor(layer: Container, overlay: HTMLElement) {
  this.layer = layer;
  this.overlay = overlay;
}
  show(screen: PhoneScreen, anim: 'none' | 'open' | 'close' = 'none') {
    if (this.tween) { const d = this.tween.done; this.tween = null; d(); }

    const old = this.current;
    this.current = screen;
    this.layer.addChild(screen.view);
    screen.onEnter?.(this.overlay);

    const finish = () => {
      if (!old) return;
      old.onExit?.();
      this.layer.removeChild(old.view);
      if (!old.persistent) old.view.destroy({ children: true });
    };
    if (anim === 'none') { finish(); return; }

    const v = screen.view;
    v.pivot.set(W / 2, H / 2);
    v.position.set(W / 2, H / 2);
    const from = anim === 'open' ? 0.8 : 1.15;
    this.tween = {
      t: 0,
      fn: (k) => {
        const e = 1 - (1 - k) ** 3;
        v.scale.set(from + (1 - from) * e);
        v.alpha = e;
      },
      done: () => { v.scale.set(1); v.alpha = 1; finish(); },
    };
  }

  update(dtMs: number) {
    if (this.tween) {
      this.tween.t = Math.min(1, this.tween.t + dtMs / 250);
      this.tween.fn(this.tween.t);
      if (this.tween.t >= 1) { const d = this.tween.done; this.tween = null; d(); }
    }
    this.current?.update?.(dtMs);
  }
}