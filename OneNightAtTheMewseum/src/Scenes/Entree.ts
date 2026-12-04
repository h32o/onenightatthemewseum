import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  ShadowGenerator,
  Color4,
  ImportMeshAsync,
} from "@babylonjs/core";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { createPlayer } from "../player";
import { createWelcome } from "../ui/welcome";
import { createPhoneRig } from "../phone/phoneRig";
import { createMusic } from "../audio/music";
import { createSkybox } from "./helpers/skybox";

registerBuiltInLoaders();

const entreeUrl = new URL("../assets/scenes3d/Entree.glb", import.meta.url).href;

export function createSceneEntree(canvas: HTMLCanvasElement): Scene {
  const engine = new Engine(canvas, true);
  const sceneEntree = new Scene(engine);

  const light = new HemisphericLight(
    "hemiLight",
    new Vector3(0, 0.7, 0),
    sceneEntree,
  );
  light.intensity = 0.7;

  sceneEntree.clearColor = new Color4(0.01, 0.01, 0.05, 1);

  const sun = new DirectionalLight(
    "sun",
    new Vector3(-0.5, -1, 0.3),
    sceneEntree,
  );
  sun.position = new Vector3(15, 25, 8);
  sun.intensity = 0.9;

  const shadows = new ShadowGenerator(2048, sun);
  shadows.useBlurExponentialShadowMap = true;
  shadows.blurKernel = 16;

  createSkybox(sceneEntree);

  //   const box = MeshBuilder.CreateBox('box', { size: 1 }, sceneEntree)
  //    box.position = new Vector3(0, 0.5, 0)

  // import glb
  ImportMeshAsync(entreeUrl, sceneEntree)
    .then((result) => {
      const rootNode = result.meshes[0];
      rootNode.position = new Vector3(-5, -3, -5);

      for (const mesh of result.meshes) {
        mesh.checkCollisions = true;
        mesh.receiveShadows = true;
        if (mesh.getTotalVertices() > 0) {
          shadows.addShadowCaster(mesh);
        }
      }

      console.log(
        "GLB chargé avec succès :",
        result.meshes.map((m) => m.name),
      );
    })
    .catch((error) => {
      console.error("Erreur lors du chargement du GLB :", error);
    });

  const player = createPlayer(sceneEntree, canvas);
  createWelcome(sceneEntree, player.camera);
  createPhoneRig(sceneEntree, player.camera);
  createMusic();

  window.addEventListener("resize", () => engine.resize());

  engine.runRenderLoop(() => sceneEntree.render());

  return sceneEntree;
}
