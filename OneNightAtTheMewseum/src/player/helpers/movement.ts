import { Vector3, type UniversalCamera } from "@babylonjs/core";
import type { KeyboardState } from "./keyboard";

const PLAYER_SPEED = 0.1;

export interface MovementInput {
  keys: KeyboardState;
  axes: { x: number; y: number };
}

export function computeMovement(
  camera: UniversalCamera,
  input: MovementInput,
): Vector3 {
  const forward = camera.getDirection(Vector3.Forward());
  const right = camera.getDirection(Vector3.Right());

  forward.y = 0;
  right.y = 0;
  forward.normalize();
  right.normalize();

  const displacement = new Vector3(0, 0, 0);

  for (const key of Object.keys(input.keys)) {
    if (!input.keys[key]) continue;

    switch (key) {
      // move forward
      case "z":
      case "w":
      case "arrowup":
        displacement.addInPlace(forward.scale(PLAYER_SPEED));
        break;

      // move backward
      case "s":
      case "arrowdown":
        displacement.addInPlace(forward.scale(-PLAYER_SPEED));
        break;

      // strafe left
      case "q":
      case "a":
      case "arrowleft":
        displacement.addInPlace(right.scale(-PLAYER_SPEED));
        break;

      // strafe right
      case "d":
      case "arrowright":
        displacement.addInPlace(right.scale(PLAYER_SPEED));
        break;
    }
  }

  const { x, y } = input.axes;
  displacement.addInPlace(
    forward.scale(-y * PLAYER_SPEED).addInPlace(right.scale(x * PLAYER_SPEED)),
  );

  return displacement;
}
