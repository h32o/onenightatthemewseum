import { Container, Graphics, Text } from 'pixi.js';
import { phoneInfo } from './phoneInfo';
import { LANG } from '../../i18n';

/** Dates et heures au format du pays où l'on se trouve. */
const LOCALE = LANG === 'en' ? 'en-GB' : 'fr-FR';

export const WIDGET_W = 328;
export const WIDGET_H = 150;
const SPLIT = 200;   // x de la séparation jour/météo

export class InfoWidget extends Container {
  private day = new Text({ text: '', style: { fill: '#8fb4ff', fontSize: 13, fontWeight: '700', letterSpacing: 2 } });
  private time = new Text({ text: '', style: { fill: '#ffffff', fontSize: 52, fontWeight: '300' } });
  private date = new Text({ text: '', style: { fill: '#dfe6ff', fontSize: 15 } });
  private icon = new Text({ text: '', style: { fontSize: 40 } });
  private temp = new Text({ text: '', style: { fill: '#ffffff', fontSize: 30, fontWeight: '300' } });
  private condition = new Text({ text: '', style: { fill: '#b8c4ee', fontSize: 12, align: 'center', wordWrap: true, wordWrapWidth: 104 } });
  private acc = 1000;

  constructor() {
    super();
    const bg = new Graphics()
      .roundRect(0, 0, WIDGET_W, WIDGET_H, 28).fill({ color: 0x0b1030, alpha: 0.55 })
      .roundRect(0, 0, WIDGET_W, WIDGET_H, 28).stroke({ width: 1, color: 0xffffff, alpha: 0.15 });
    const sep = new Graphics().moveTo(SPLIT, 24).lineTo(SPLIT, WIDGET_H - 24).stroke({ width: 1, color: 0xffffff, alpha: 0.15 });

    this.day.position.set(22, 18);
    this.time.position.set(20, 34);
    this.date.position.set(22, 106);

    const cx = SPLIT + (WIDGET_W - SPLIT) / 2;
    this.icon.anchor.set(0.5);       this.icon.position.set(cx, 46);
    this.temp.anchor.set(0.5);       this.temp.position.set(cx, 90);
    this.condition.anchor.set(0.5);  this.condition.position.set(cx, 124);

    this.addChild(bg, sep, this.day, this.time, this.date, this.icon, this.temp, this.condition);
  }

  private refresh() {
    const d = phoneInfo.now();
    this.day.text = d.toLocaleDateString(LOCALE, { weekday: 'long' }).toUpperCase();
    this.time.text = d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
    this.date.text = d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
    const w = phoneInfo.weather;
    this.icon.text = w.icon;
    this.temp.text = `${Math.round(w.temp)}°`;
    this.condition.text = w.label;
  }

  update(dtMs: number) {
    this.acc += dtMs;
    if (this.acc >= 1000) { this.acc = 0; this.refresh(); }
  }
}