import { Assets } from 'pixi.js';
import type { Texture } from 'pixi.js';

const map = new Map<string, Texture>();

export async function loadIcons(urls: string[]) {
  console.log('loadIcons appelé avec', urls);
  await Promise.all(
    urls.map(async (u) => {
      try {
        const tex = await Assets.load<Texture>(u);
        map.set(u, tex);
        console.log('icône OK', u, tex.width, tex.height);
      } catch (e) {
        console.error('icône ÉCHEC', u, e);
      }
    }),
  );
}

export const getIcon = (u?: string): Texture | undefined => (u ? map.get(u) : undefined);