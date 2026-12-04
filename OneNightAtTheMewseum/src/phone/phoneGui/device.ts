export type DeviceKind = 'phone' | 'tablet' | 'desktop';
export type InputMode = 'touch' | 'keyboard';

export function detectDevice(): DeviceKind {
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (!coarse) return 'desktop';
  const shortSide = Math.min(screen.width, screen.height);   // indépendant de la rotation
  return shortSide < 600 ? 'phone' : 'tablet';
}

export function watchInput(onChange: (m: InputMode) => void): () => void {
  let current: InputMode | null = null;
  const set = (m: InputMode) => { if (m !== current) { current = m; onChange(m); } };

  const onPointer = (e: PointerEvent) => set(e.pointerType === 'touch' ? 'touch' : 'keyboard');
  const onKey = () => set('keyboard');

  window.addEventListener('pointerdown', onPointer, true);
  window.addEventListener('keydown', onKey, true);
  return () => {
    window.removeEventListener('pointerdown', onPointer, true);
    window.removeEventListener('keydown', onKey, true);
  };
}