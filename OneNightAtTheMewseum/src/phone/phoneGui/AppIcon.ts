import { Container, Graphics, Sprite, Text } from 'pixi.js';
import type { AppDef } from './types';
import { getIcon } from './iconTextures';

export const ICON_SIZE = 58;
const ROUND_CORNERS = true;   // false si tes PNG sont déjà arrondis
const RADIUS = 14;

export class AppIcon extends Container {
  constructor(def: AppDef, onOpen: (d: AppDef) => void) {
    super();
    const h = ICON_SIZE / 2;
    const tex = getIcon(def.image);

    if (tex) {
      const sprite = new Sprite(tex);
      sprite.anchor.set(0.5);
      sprite.width = ICON_SIZE;
      sprite.height = ICON_SIZE;
      this.addChild(sprite);

      if (ROUND_CORNERS) {
        const mask = new Graphics().roundRect(-h, -h, ICON_SIZE, ICON_SIZE, RADIUS).fill(0xffffff);
        this.addChild(mask);
        sprite.mask = mask;
      }
    } else {
      const bg = new Graphics().roundRect(-h, -h, ICON_SIZE, ICON_SIZE, RADIUS).fill(def.color);
      const glyph = new Text({ text: def.icon ?? def.title[0], style: { fill: '#ffffff', fontSize: 26, fontWeight: '700' } });
      glyph.anchor.set(0.5);
      this.addChild(bg, glyph);
    }

    const caption = new Text({ text: def.title, style: { fill: '#ffffff', fontSize: 11 } });
    caption.anchor.set(0.5, 0);
    caption.position.set(0, h + 6);
    this.addChild(caption);

    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointerdown', () => this.scale.set(0.92));
    this.on('pointerup', () => this.scale.set(1));
    this.on('pointerupoutside', () => this.scale.set(1));
    this.on('pointertap', () => onOpen(def));
  }
}