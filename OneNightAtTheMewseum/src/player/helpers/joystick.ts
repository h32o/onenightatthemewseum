const SIZE = 132;
const KNOB = 58;
const MAX_OFFSET = (SIZE - KNOB) / 2;

export interface Joystick {
  readonly axes: { x: number; y: number };
  reset(): void;
  dispose(): void;
}

let current: Joystick | null = null;
let enabled = true;

export function setJoystickEnabled(value: boolean): void {
  enabled = value;
  if (value) return;
  current?.reset();
}

export function createJoystick(): Joystick | null {
  if (current) return current;
  if (!window.matchMedia("(pointer: coarse)").matches) return null;

  const base = document.createElement("div");
  base.className = "joystick";

  const knob = document.createElement("div");
  knob.className = "joystick-knob";
  base.appendChild(knob);

  document.body.appendChild(base);

  const axes = { x: 0, y: 0 };
  let pointerId: number | null = null;
  let center = { x: 0, y: 0 };

  const track = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    if (!enabled) return;

    const dx = event.clientX - center.x;
    const dy = event.clientY - center.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return;

    const scale = Math.min(distance, MAX_OFFSET) / distance;
    const offsetX = dx * scale;
    const offsetY = dy * scale;

    knob.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
    axes.x = offsetX / MAX_OFFSET;
    axes.y = offsetY / MAX_OFFSET;
  };

  const release = () => {
    pointerId = null;
    axes.x = 0;
    axes.y = 0;
    knob.style.transform = "translate(0px, 0px)";
  };

  const grab = (event: PointerEvent) => {
    if (!enabled) return;
    const rect = base.getBoundingClientRect();
    center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    pointerId = event.pointerId;
    base.setPointerCapture(event.pointerId);
    event.preventDefault();
    track(event);
  };

  base.addEventListener("pointerdown", grab);
  base.addEventListener("pointermove", track);
  base.addEventListener("pointerup", release);
  base.addEventListener("pointercancel", release);
  base.addEventListener("lostpointercapture", release);

  const joystick: Joystick = {
    axes,
    reset: release,
    dispose() {
      release();
      base.remove();
      current = null;
    },
  };

  current = joystick;
  return joystick;
}
