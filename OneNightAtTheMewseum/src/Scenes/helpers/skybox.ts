import {
  Color3,
  Constants,
  DynamicTexture,
  MeshBuilder,
  Quaternion,
  StandardMaterial,
  Vector3,
  type Mesh,
  type Scene,
} from "@babylonjs/core";

const SKY_SIZE = 500;
const SKY_RADIUS = SKY_SIZE * 0.45;
const SHOOTING_STAR_COUNT = 8;

type ShootingStar = {
  mesh: Mesh;
  direction: Vector3;
  speed: number;
  life: number;
  duration: number;
};

export function createSkybox(scene: Scene): Mesh {
  const skybox = MeshBuilder.CreateSphere(
    "skybox",
    { diameter: SKY_SIZE, segments: 32 },
    scene,
  );
  const material = new StandardMaterial("skyboxMat", scene);
  material.backFaceCulling = false;
  material.disableLighting = true;
  material.disableDepthWrite = true;
  material.emissiveTexture = createSkyTexture(scene);
  material.specularColor = new Color3(0, 0, 0);
  skybox.material = material;
  skybox.infiniteDistance = true;
  skybox.ignoreCameraMaxZ = true;
  skybox.isPickable = false;

  const shootingStars = createShootingStars(scene, skybox);

  scene.onBeforeRenderObservable.add(() => {
    const delta = scene.getEngine().getDeltaTime() / 1000;
    for (const star of shootingStars) {
      updateShootingStar(star, delta);
    }
  });

  return skybox;
}

function createSkyTexture(scene: Scene): DynamicTexture {
  const texture = new DynamicTexture(
    "skyTexture",
    { width: 512, height: 512 },
    scene,
    false,
  );
  const ctx = texture.getContext();
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, "#02020c");
  gradient.addColorStop(0.5, "#070b22");
  gradient.addColorStop(1, "#1b2440");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);

  texture.update();
  return texture;
}

function createStreakTexture(scene: Scene): DynamicTexture {
  const texture = new DynamicTexture(
    "streakTexture",
    { width: 256, height: 16 },
    scene,
    false,
  );
  const ctx = texture.getContext();
  const trail = ctx.createLinearGradient(0, 0, 256, 0);
  trail.addColorStop(0, "rgba(180, 210, 255, 0)");
  trail.addColorStop(0.75, "rgba(220, 235, 255, 0.5)");
  trail.addColorStop(1, "rgba(255, 255, 255, 1)");
  ctx.fillStyle = trail;
  ctx.fillRect(0, 0, 256, 16);

  texture.update();
  texture.hasAlpha = true;
  return texture;
}

function createAdditiveMaterial(
  name: string,
  texture: DynamicTexture,
  scene: Scene,
): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.backFaceCulling = false;
  material.disableLighting = true;
  material.emissiveTexture = texture;
  material.opacityTexture = texture;
  material.alphaMode = Constants.ALPHA_ADD;
  material.specularColor = new Color3(0, 0, 0);
  return material;
}

function createShootingStars(scene: Scene, parent: Mesh): ShootingStar[] {
  const material = createAdditiveMaterial(
    "shootingStarMat",
    createStreakTexture(scene),
    scene,
  );
  const stars = Array.from({ length: SHOOTING_STAR_COUNT }, () => {
    const mesh = MeshBuilder.CreatePlane(
      "shootingStar",
      { width: 46, height: 1.2 },
      scene,
    );
    mesh.material = material;
    mesh.parent = parent;
    mesh.isPickable = false;
    return {
      mesh,
      direction: Vector3.Zero(),
      speed: 0,
      life: 0,
      duration: 0,
    };
  });

  stars.forEach(spawnShootingStar);

  return stars;
}

function spawnShootingStar(star: ShootingStar): void {
  const angle = Math.random() * Math.PI * 2;
  const elevation = 0.2 + Math.random() * 0.65;
  const horizontal = Math.sqrt(1 - elevation * elevation);
  const position = star.mesh.position;
  position.set(
    Math.cos(angle) * horizontal * SKY_RADIUS,
    elevation * SKY_RADIUS,
    Math.sin(angle) * horizontal * SKY_RADIUS,
  );

  const normal = position.clone().normalize().negate();
  const travel = new Vector3(
    -Math.sin(angle),
    -0.3 - Math.random() * 0.4,
    Math.cos(angle),
  ).normalize();

  star.direction = travel;
  star.speed = 150 + Math.random() * 120;
  star.duration = 0.7 + Math.random() * 0.8;
  star.life = 0;
  star.mesh.visibility = 0;

  const forward = travel
    .subtract(normal.scale(Vector3.Dot(travel, normal)))
    .normalize();
  const up = Vector3.Cross(normal, forward).normalize();
  star.mesh.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(
    forward,
    up,
    normal,
  );
}

function updateShootingStar(star: ShootingStar, delta: number): void {
  star.life += delta;
  if (star.life >= star.duration) {
    spawnShootingStar(star);
    return;
  }

  star.mesh.position.addInPlace(star.direction.scale(star.speed * delta));
  star.mesh.visibility = Math.sin((star.life / star.duration) * Math.PI);
}
