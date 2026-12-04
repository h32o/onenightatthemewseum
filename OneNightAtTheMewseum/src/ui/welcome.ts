import welcomeUrl from "../assets/images/welcome.svg";
import type { Camera, Scene } from "@babylonjs/core";

const ENTER_DISTANCE = 5;
const FADE_DURATION = 2400;
const HOLD_FALLBACK = 20000;

let shown = false;

export function createWelcome(scene: Scene, camera: Camera): HTMLImageElement | null {
  if (shown) return null;
  shown = true;

  const image = document.createElement("img");
  image.src = welcomeUrl;
  image.alt = "One Night at the Mewseum";
  image.className = "welcome";
  document.querySelector("#app")!.appendChild(image);

  requestAnimationFrame(() =>
    requestAnimationFrame(() => image.classList.add("welcome-visible")),
  );

  const start = camera.position.clone();
  let leaving = false;
  let fallback = 0;

  const leave = () => {
    if (leaving) return;
    leaving = true;

    window.clearTimeout(fallback);
    scene.onBeforeRenderObservable.removeCallback(watch);
    image.classList.remove("welcome-visible");
    image.classList.add("welcome-leaving");
    window.setTimeout(() => image.remove(), FADE_DURATION + 120);
  };

  function watch() {
    const offsetX = camera.position.x - start.x;
    const offsetZ = camera.position.z - start.z;

    if (offsetX * offsetX + offsetZ * offsetZ < ENTER_DISTANCE * ENTER_DISTANCE) {
      return;
    }

    leave();
  }

  scene.onBeforeRenderObservable.add(watch);
  fallback = window.setTimeout(leave, HOLD_FALLBACK);

  return image;
}
