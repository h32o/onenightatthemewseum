import { Vector3, type AbstractMesh } from "@babylonjs/core";

const GRAVITY = -9.81; // m/s²
const GROUND_PROBE = 0.05; //  used to detect "resting on ground"
const MAX_DELTA_TIME = 0.1; // s; avoids tunneling after long pauses

const DOWN_PROBE = new Vector3(0, -GROUND_PROBE, 0);

export interface PlayerPhysics {
  update(horizontal: Vector3): void;
  resetVelocity(): void;
}

export function createPlayerPhysics(body: AbstractMesh): PlayerPhysics {
  const engine = body.getScene().getEngine();
  let verticalVelocity = 0;
  const displacement = new Vector3();

  return {
    update(horizontal: Vector3): void {
      // when the move is blocked we are resting on something.
      const startY = body.position.y;
      body.moveWithCollisions(DOWN_PROBE);
      const grounded = body.position.y > startY - GROUND_PROBE * 0.5;

      const dt = Math.min(engine.getDeltaTime() / 1000, MAX_DELTA_TIME);
      verticalVelocity = grounded ? 0 : verticalVelocity + GRAVITY * dt;

      displacement.copyFrom(horizontal);
      displacement.y = verticalVelocity * dt;
      body.moveWithCollisions(displacement);
    },
    resetVelocity(): void {
      verticalVelocity = 0;
    },
  };
}
