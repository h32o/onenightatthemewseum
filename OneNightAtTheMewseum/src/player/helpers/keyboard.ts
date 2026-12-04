export type KeyboardState = Record<string, boolean>;

export function createKeyboardState(target: Window = window): KeyboardState {
  const keys: KeyboardState = {};

  target.addEventListener("keydown", (e) => {
    keys[e.key.toLowerCase()] = true;
  });
  target.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  return keys;
}
