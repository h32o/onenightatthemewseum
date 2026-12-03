import { Scene, UniversalCamera, Vector3, MeshBuilder } from "@babylonjs/core";

export function createPlayer(scene: Scene, canvas: HTMLCanvasElement) {
  const camera = new UniversalCamera(
    "playerCamera",
    new Vector3(0, 1.7, -8),
    scene,
  );
  camera.setTarget(Vector3.Zero());

  camera.attachControl(canvas, true);

  const speed = 0.15;
  const keys: Record<string, boolean> = {};

  window.addEventListener("keydown", (e) => {
    keys[e.key.toLowerCase()] = true;
  });
  window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  scene.onBeforeRenderObservable.add(() => {
    const forward = camera.getDirection(Vector3.Forward());
    const right = camera.getDirection(Vector3.Right());

    forward.y = 0;
    right.y = 0;
    forward.normalize();
    right.normalize();

    if (keys["z"] || keys["w"] || keys["arrowup"])
      camera.position.addInPlace(forward.scale(speed));
    if (keys["s"] || keys["arrowdown"])
      camera.position.addInPlace(forward.scale(-speed));
    if (keys["q"] || keys["a"] || keys["arrowleft"])
      camera.position.addInPlace(right.scale(-speed));
    if (keys["d"] || keys["arrowright"])
      camera.position.addInPlace(right.scale(speed));
  });

  const body = MeshBuilder.CreateCapsule(
    "playerBody",
    { height: 1.7, radius: 0.25 },
    scene,
  );
  body.position = camera.position;
  body.visibility = 0;

  return camera;
}
