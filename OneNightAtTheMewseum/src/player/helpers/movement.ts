import { Vector3, type UniversalCamera } from "@babylonjs/core";
import type { KeyboardState } from "./keyboard";

const PLAYER_SPEED = 0.1;
const MAX_DELTA = 0.1;

export interface MovementInput {
  keys: KeyboardState;
  axes: { x: number; y: number };
  speed?: number;
}

export function computeMovement(
  camera: UniversalCamera,
  input: MovementInput,
  delta = 1 / 60,
): Vector3 {
  const forward = camera.getDirection(Vector3.Forward());
  const right = camera.getDirection(Vector3.Right());

  forward.y = 0;
  right.y = 0;
  forward.normalize();
  right.normalize();

  const step = PLAYER_SPEED * Math.min(delta, MAX_DELTA) * 60 * (input.speed ?? 1);
  const displacement = new Vector3(0, 0, 0);

  for (const key of Object.keys(input.keys)) {
    if (!input.keys[key]) continue;

    switch (key) {
      // move forward
      case "z":
      case "w":
      case "arrowup":
        displacement.addInPlace(forward.scale(step));
        break;

      // move backward
      case "s":
      case "arrowdown":
        displacement.addInPlace(forward.scale(-step));
        break;

      // strafe left
      case "q":
      case "a":
      case "arrowleft":
        displacement.addInPlace(right.scale(-step));
        break;

      // strafe right
      case "d":
      case "arrowright":
        displacement.addInPlace(right.scale(step));
        break;
    }
  }

  const { x, y } = input.axes;
  displacement.addInPlace(
    forward.scale(-y * step).addInPlace(right.scale(x * step)),
  );

  return displacement;
}
