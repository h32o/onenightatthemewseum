import { Scene, UniversalCamera, Vector3 } from "@babylonjs/core";
import { createKeyboardState } from "./helpers/keyboard";
import { readGamepadAxes, watchGamepadConnection } from "./helpers/gamepad";
import { computeMovement } from "./helpers/movement";
import { createPlayerBody, BODY_HEIGHT } from "./helpers/body";
import { createPlayerPhysics } from "./helpers/physics";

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

  scene.collisionsEnabled = true;

  const eyeHeight = BODY_HEIGHT / 2;
  const body = createPlayerBody(scene, new Vector3(0, eyeHeight, -8));
  const physics = createPlayerPhysics(body);

  scene.onBeforeRenderObservable.add(() => {
    physics.update(
      computeMovement(camera, { keys, axes: readGamepadAxes(gamepad) }),
    );

    // View stays at eye level on top of the physics body.
    camera.position.copyFrom(body.position);
    camera.position.y += eyeHeight;
  });

  return camera;
}
