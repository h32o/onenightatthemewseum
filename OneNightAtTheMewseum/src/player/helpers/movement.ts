import { Vector3, type UniversalCamera } from "@babylonjs/core";
import type { KeyboardState } from "./keyboard";

const PLAYER_SPEED = 0.1;

export interface MovementInput {
  keys: KeyboardState;
  axes: { x: number; y: number };
}

export function applyMovement(
  camera: UniversalCamera,
  input: MovementInput,
): void {
  const forward = camera.getDirection(Vector3.Forward());
  const right = camera.getDirection(Vector3.Right());

  forward.y = 0;
  right.y = 0;
  forward.normalize();
  right.normalize();

  for (const key of Object.keys(input.keys)) {
    if (!input.keys[key]) continue;

    switch (key) {
      // move forward
      case "z":
      case "w":
      case "arrowup":
        camera.position.addInPlace(forward.scale(PLAYER_SPEED));
        break;

      // move backward
      case "s":
      case "arrowdown":
        camera.position.addInPlace(forward.scale(-PLAYER_SPEED));
        break;

      // strafe left
      case "q":
      case "a":
      case "arrowleft":
        camera.position.addInPlace(right.scale(-PLAYER_SPEED));
        break;

      // strafe right
      case "d":
      case "arrowright":
        camera.position.addInPlace(right.scale(PLAYER_SPEED));
        break;
    }
  }

  const { x, y } = input.axes;
  if (x !== 0 || y !== 0) {
    camera.position.addInPlace(
      forward
        .scale(-y * PLAYER_SPEED)
        .addInPlace(right.scale(x * PLAYER_SPEED)),
    );
  }
}
