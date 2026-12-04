import { Scene, UniversalCamera, Vector3, type Mesh } from "@babylonjs/core";
import { createKeyboardState } from "./helpers/keyboard";
import { readGamepadAxes, readGamepadLook, watchGamepadConnection } from "./helpers/gamepad";
import { computeMovement } from "./helpers/movement";
import { createPlayerBody, BODY_HEIGHT } from "./helpers/body";
import { createPlayerPhysics } from "./helpers/physics";
import { createJoystick } from "./helpers/joystick";

const TOUCH_SPEED = 1.6;
const LOOK_SPEED = 2.2;
const LOOK_LIMIT = 1.2;

export interface Player {
  camera: UniversalCamera;
  body: Mesh;
  /** Téléporte le corps + la vue ; `yaw` (optionnel) réoriente le regard. */
  teleport(position: Vector3, yaw?: number): void;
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
  const joystick = createJoystick();

  scene.collisionsEnabled = true;

  const body = createPlayerBody(scene, startPos);
  const physics = createPlayerPhysics(body);

  scene.onBeforeRenderObservable.add(() => {
    const pad = readGamepadAxes(gamepad);
    const look = readGamepadLook(gamepad);
    const stick = joystick?.axes ?? { x: 0, y: 0 };
    const frame = Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05);

    const mergedX = pad.x + stick.x;
    const mergedY = pad.y + stick.y;
    const length = Math.hypot(mergedX, mergedY);
    const axes =
      length > 1 ? { x: mergedX / length, y: mergedY / length } : { x: mergedX, y: mergedY };
    const touching = Math.abs(stick.x) > 0.02 || Math.abs(stick.y) > 0.02;

    physics.update(
      computeMovement(
        camera,
        { keys, axes, speed: touching ? TOUCH_SPEED : 1 },
        scene.getEngine().getDeltaTime() / 1000,
      ),
    );

    if (look.x !== 0 || look.y !== 0) {
      camera.rotation.y -= look.x * LOOK_SPEED * frame;
      camera.rotation.x = Math.max(
        -LOOK_LIMIT,
        Math.min(LOOK_LIMIT, camera.rotation.x - look.y * LOOK_SPEED * frame),
      );
    }

    // View stays at eye level on top of the physics body.
    camera.position.copyFrom(body.position);
    camera.position.y += eyeHeight;
  });

  return {
    camera,
    body,
    teleport(position: Vector3, yaw?: number): void {
      body.position.copyFrom(position);
      physics.resetVelocity();
      camera.position.copyFrom(body.position);
      camera.position.y += eyeHeight;
      if (yaw !== undefined) {
        camera.rotation.y = yaw;
      }
    },
  };
}
