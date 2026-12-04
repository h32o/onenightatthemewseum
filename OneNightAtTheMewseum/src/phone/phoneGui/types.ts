import type { Container } from 'pixi.js';

export type NavKey = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back';

export interface PhoneScreen {
  view: Container;
  persistent?: boolean;                
  update?(dtMs: number): void;
  onEnter?(overlay: HTMLElement): void;
  onExit?(): void;
  onNav?(key: NavKey): boolean | void;
}

export interface AppDef {
  id: string;
  title: string;
  color: number;
  icon?: string;
  image?: string;
  create: () => PhoneScreen;
}