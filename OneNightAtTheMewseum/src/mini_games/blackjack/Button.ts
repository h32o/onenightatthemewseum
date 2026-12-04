import { Container, Graphics, Text } from 'pixi.js';

export class Button extends Container {
  enabled: boolean;
  private bg = new Graphics();
  private caption: Text;
  private bw: number;
  private bh: number;
  private lit = false;
  private onTap: () => void;

  constructor(label: string, w: number, h: number, enabled: boolean, onTap: () => void) {
    super();
    this.bw = w;
    this.bh = h;
    this.enabled = enabled;
    this.onTap = onTap;
    this.caption = new Text({ text: label, style: { fill: '#ffffff', fontSize: 15, fontWeight: '700' } });
    this.caption.anchor.set(0.5);
    this.caption.position.set(w / 2, h / 2);
    this.addChild(this.bg, this.caption);
    this.alpha = enabled ? 1 : 0.4;
    this.draw();

    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', () => this.tap());
  }

  tap() { if (this.enabled) this.onTap(); }

  setHighlight(on: boolean) {
    if (on === this.lit) return;
    this.lit = on;
    this.draw();
  }

  private draw() {
    this.bg.clear()
      .roundRect(0, 0, this.bw, this.bh, 12).fill({ color: 0x07281c, alpha: 0.9 })
      .roundRect(0, 0, this.bw, this.bh, 12)
      .stroke(this.lit ? { width: 3, color: 0xffd54f } : { width: 1.5, color: 0xffffff, alpha: 0.35 });
  }
}
