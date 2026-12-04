import welcomeUrl from "../assets/images/welcome.svg";
import type { Camera, Scene } from "@babylonjs/core";

const ENTER_DISTANCE = 6;
const FADE_DURATION = 1000;

export function createWelcome(scene: Scene, camera: Camera): HTMLImageElement {
  const image = document.createElement("img");
  image.src = welcomeUrl;
  image.className = "welcome";
  document.querySelector("#app")!.appendChild(image);

  const start = camera.position.clone();
  let leaving = false;

  scene.onBeforeRenderObservable.add(() => {
    if (leaving) return;

    const offsetX = camera.position.x - start.x;
    const offsetZ = camera.position.z - start.z;
    if (offsetX * offsetX + offsetZ * offsetZ < ENTER_DISTANCE * ENTER_DISTANCE) {
      return;
    }

    leaving = true;
    image.classList.add("welcome-leaving");
    window.setTimeout(() => image.remove(), FADE_DURATION);
  });

  return image;
}
