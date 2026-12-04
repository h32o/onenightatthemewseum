import { Container, Graphics, Text } from 'pixi.js';
import type { AppDef } from '../phoneGui/types';
import { W, H } from '../phoneGui/constants';

export const placeholder = (title: string, color: number): AppDef['create'] => () => {
  const view = new Container();
  view.addChild(new Graphics().rect(0, 0, W, H).fill(0x202020));
  view.addChild(new Graphics().roundRect(W / 2 - 60, 200, 120, 120, 24).fill(color));

  const t = new Text({ text: title, style: { fill: '#ffffff', fontSize: 26, fontWeight: '700' } });
  t.anchor.set(0.5);
  t.position.set(W / 2, 360);

  const hint = new Text({
    text: 'Placeholder\nÉchap / barre du bas pour revenir',
    style: { fill: '#aaaaaa', fontSize: 12, align: 'center' },
  });
  hint.anchor.set(0.5);
  hint.position.set(W / 2, 410);

  view.addChild(t, hint);
  return { view };
};