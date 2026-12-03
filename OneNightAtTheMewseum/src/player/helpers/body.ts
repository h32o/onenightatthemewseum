import { MeshBuilder, Vector3, type Mesh, type Scene } from "@babylonjs/core";

export const BODY_HEIGHT = 1.7;
const BODY_RADIUS = 0.25;

export function createPlayerBody(scene: Scene, position: Vector3): Mesh {
  const body = MeshBuilder.CreateCapsule(
    "playerBody",
    { height: BODY_HEIGHT, radius: BODY_RADIUS },
    scene,
  );
  body.position = position.clone();
  body.visibility = 0;

  // Collider approximating the capsule
  body.ellipsoid = new Vector3(BODY_RADIUS, BODY_HEIGHT / 2, BODY_RADIUS);

  return body;
}
