import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  MeshBuilder,
  StandardMaterial,
  Color3,
  ImportMeshAsync,
} from "@babylonjs/core";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { createPlayer } from "../player";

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

  //   const box = MeshBuilder.CreateBox('box', { size: 1 }, sceneEntree)
  //    box.position = new Vector3(0, 0.5, 0)

  // import glb
  ImportMeshAsync(entreeUrl, sceneEntree)
    .then((result) => {
      const rootNode = result.meshes[0];
      rootNode.position = new Vector3(-5, -3, -5);

      // moveWithCollisions only blocks on meshes flagged individually,
      // so every part of the room must opt in.
      for (const mesh of result.meshes) {
        mesh.checkCollisions = true;
      }

      console.log(
        "GLB chargé avec succès :",
        result.meshes.map((m) => m.name),
      );
    })
    .catch((error) => {
      console.error("Erreur lors du chargement du GLB :", error);
    });

  createPlayer(sceneEntree, canvas);

  window.addEventListener("resize", () => engine.resize());

  engine.runRenderLoop(() => sceneEntree.render());

  return sceneEntree;
}
