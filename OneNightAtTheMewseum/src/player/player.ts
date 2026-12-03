import { Scene, UniversalCamera, Vector3 } from "@babylonjs/core";
import { createKeyboardState } from "./helpers/keyboard";
import { readGamepadAxes, watchGamepadConnection } from "./helpers/gamepad";
import { applyMovement } from "./helpers/movement";
import { createPlayerBody } from "./helpers/body";

export function createPlayer(scene: Scene, canvas: HTMLCanvasElement) {
  const camera = new UniversalCamera(
    "playerCamera",
    new Vector3(0, 1.7, -8),
    scene,
  );
  camera.setTarget(Vector3.Zero());

  camera.attachControl(canvas, true);

  const keys = createKeyboardState();
  const gamepad = watchGamepadConnection();

  scene.onBeforeRenderObservable.add(() => {
    applyMovement(camera, {
      keys,
      axes: readGamepadAxes(gamepad),
    });
  });

  createPlayerBody(scene, camera);

  return camera;
}
