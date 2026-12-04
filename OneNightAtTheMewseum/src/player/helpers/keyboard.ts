import { setJoystickEnabled } from "./joystick";

export type KeyboardState = Record<string, boolean>;

const states: KeyboardState[] = [];
let enabled = true;

export function setKeyboardEnabled(value: boolean): void {
  enabled = value;
  setJoystickEnabled(value);
  if (value) return;

  for (const keys of states) {
    for (const key of Object.keys(keys)) {
      keys[key] = false;
    }
  }
}

export function createKeyboardState(target: Window = window): KeyboardState {
  const keys: KeyboardState = {};
  states.push(keys);

  target.addEventListener("keydown", (e) => {
    keys[e.key.toLowerCase()] = enabled;
  });
  target.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  return keys;
}
