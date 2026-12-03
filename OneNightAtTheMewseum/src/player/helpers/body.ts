import { MeshBuilder, type Mesh, type Scene, type UniversalCamera } from "@babylonjs/core";

const BODY_HEIGHT = 1.7;
const BODY_RADIUS = 0.25;

export function createPlayerBody(scene: Scene, camera: UniversalCamera): Mesh {
  const body = MeshBuilder.CreateCapsule(
    "playerBody",
    { height: BODY_HEIGHT, radius: BODY_RADIUS },
    scene,
  );
  body.position = camera.position;
  body.visibility = 0;

  return body;
}
