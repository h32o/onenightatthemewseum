import { Container, Graphics } from 'pixi.js';
import { W, H } from './constants';

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mix = (a: number, b: number, k: number) => {
  const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * k);
  const g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * k);
  const bl = (a & 255) + (((b & 255) - (a & 255)) * k);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
};

interface Twinkle { g: Graphics; speed: number; phase: number }

export class SpaceBackground extends Container {
  private twinkles: Twinkle[] = [];
  private shooting = new Graphics();
  private t = 0;
  private nextShoot = 3000;
  private shootStart = -1;
  private sx = 0;
  private sy = 0;

  constructor() {
    super();
    const rand = rng(1337);

    // Dégradé vertical par bandes
    const bands = new Graphics();
    const N = 48;
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1);
      const color = k < 0.55 ? mix(0x04050d, 0x120a33, k / 0.55) : mix(0x120a33, 0x2b1257, (k - 0.55) / 0.45);
      bands.rect(0, (i * H) / N, W, H / N + 1).fill(color);
    }
    this.addChild(bands);

    // Nébuleuses (cercles concentriques très transparents)
    const neb = new Graphics();
    const clouds: [number, number, number, number][] = [
      [280, 140, 110, 0x6a2fb0],
      [60, 470, 130, 0x1f4fa8],
      [250, 590, 100, 0xa02f7a],
    ];
    for (const [x, y, r, c] of clouds) {
      for (let i = 8; i >= 1; i--) neb.circle(x, y, (r * i) / 8).fill({ color: c, alpha: 0.03 });
    }
    this.addChild(neb);

    // Étoiles fixes
    const stars = new Graphics();
    for (let i = 0; i < 90; i++) {
      stars.circle(rand() * W, rand() * H, 0.4 + rand() * 0.7).fill({ color: 0xffffff, alpha: 0.3 + rand() * 0.5 });
    }
    this.addChild(stars);

    // Étoiles qui scintillent
    for (let i = 0; i < 18; i++) {
      const g = new Graphics().circle(0, 0, 1.2 + rand() * 0.7).fill(0xffffff);
      g.position.set(rand() * W, rand() * H);
      this.addChild(g);
      this.twinkles.push({ g, speed: 0.0015 + rand() * 0.003, phase: rand() * 6.28 });
    }

    this.addChild(this.shooting);
  }

  update(dtMs: number) {
    this.t += dtMs;
    for (const s of this.twinkles) s.g.alpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.t * s.speed + s.phase));

        if (this.shootStart < 0 && this.t >= this.nextShoot) {
      this.shootStart = this.t;
      this.sx = 120 + Math.random() * 240;
      this.sy = 30 + Math.random() * 200;
    }
    this.shooting.clear();
    if (this.shootStart >= 0) {
      const p = (this.t - this.shootStart) / 700;
      if (p >= 1) {
        this.shootStart = -1;
        this.nextShoot = this.t + 5000 + Math.random() * 6000;
      } else {
        const hx = this.sx - p * 160;
        const hy = this.sy + p * 90;
        this.shooting.moveTo(hx + 34, hy - 19).lineTo(hx, hy).stroke({ width: 1.5, color: 0xffffff, alpha: 1 - p });
      }
    }
  }
}