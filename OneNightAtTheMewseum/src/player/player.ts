import { Scene, UniversalCamera, Vector3, type Mesh } from "@babylonjs/core";
import { createKeyboardState } from "./helpers/keyboard";
import { readGamepadAxes, watchGamepadConnection } from "./helpers/gamepad";
import { computeMovement } from "./helpers/movement";
import { createPlayerBody, BODY_HEIGHT } from "./helpers/body";
import { createPlayerPhysics } from "./helpers/physics";

export interface Player {
  camera: UniversalCamera;
  body: Mesh;
  teleport(position: Vector3): void;
}

export function createPlayer(
  scene: Scene,
  canvas: HTMLCanvasElement,
  spawnPosition?: Vector3,
): Player {
  const eyeHeight = BODY_HEIGHT / 2;
  const startPos = spawnPosition
    ? spawnPosition.clone()
    : new Vector3(0, eyeHeight + 0.15, -8);

  const camera = new UniversalCamera(
    "playerCamera",
    new Vector3(startPos.x, startPos.y + eyeHeight, startPos.z),
    scene,
  );
  camera.setTarget(new Vector3(startPos.x, startPos.y + eyeHeight, startPos.z + 1));

  camera.attachControl(canvas, true);

  const keys = createKeyboardState();
  const gamepad = watchGamepadConnection();

  scene.collisionsEnabled = true;

  const body = createPlayerBody(scene, startPos);
  const physics = createPlayerPhysics(body);

  scene.onBeforeRenderObservable.add(() => {
    physics.update(
      computeMovement(camera, { keys, axes: readGamepadAxes(gamepad) }),
    );

    // View stays at eye level on top of the physics body.
    camera.position.copyFrom(body.position);
    camera.position.y += eyeHeight;
  });

  return {
    camera,
    body,
    teleport(position: Vector3): void {
      body.position.copyFrom(position);
      physics.resetVelocity();
      camera.position.copyFrom(body.position);
      camera.position.y += eyeHeight;
    },
  };
}
