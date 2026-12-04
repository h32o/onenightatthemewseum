// Doit rester le premier import : la langue s'installe avant tout dessin.
import './i18n/install'
import { createPhone } from './phone';
import { detectDevice, watchInput } from './phone/phoneGui/device';

async function main() {
  const root = document.documentElement;
  const box = document.getElementById('phone')!;

  const applyDevice = () => { root.dataset.device = detectDevice(); };
  applyDevice();
  root.dataset.input = root.dataset.device === 'desktop' ? 'keyboard' : 'touch';
  window.addEventListener('resize', applyDevice);
  window.addEventListener('orientationchange', applyDevice);
  watchInput((m) => { root.dataset.input = m; });

  const phone = createPhone(document.getElementById('overlay')!);
  await phone.init();
  box.prepend(phone.canvas);

  const refit = () => phone.fit(box.getBoundingClientRect().width);
  new ResizeObserver(refit).observe(box);
  refit();

  let last = performance.now();
  const loop = (t: number) => { phone.tick(t - last); last = t; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
main();