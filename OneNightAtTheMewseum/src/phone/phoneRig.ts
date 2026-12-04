import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  StandardMaterial,
  TransformNode,
  Vector3,
  type Camera,
  type Scene,
} from "@babylonjs/core";
import { createPhone } from "./index";
import { W, H } from "./phoneGui/constants";
import { setKeyboardEnabled } from "../player/helpers/keyboard";
import { decathlonApp, setPendingProduct } from "./apps/decathlonApp";

/**
 * Permet à la salle Décathlon (touche E) d'ouvrir le téléphone directement
 * sur la fiche d'une pièce exposée, sans passer par un autre onglet.
 */
let openProduct: ((key: string) => void) | null = null;

export function showPhoneProduct(key: string): boolean {
  if (openProduct === null) return false;
  openProduct(key);
  return true;
}
import { createPhoneButton } from "./phoneButton";

const OPEN_TIME = 2.4;
const RAISE_END = 0.45;
const ZOOM_START = 0.58;
const ZOOM_END = 0.96;
const OVERLAY_START = 0.84;
const SCREEN_ON_START = 0.05;
const SCREEN_ON_TIME = 0.3;
const ZOOM_SCALE = 4;

const HIDDEN_POSITION = new Vector3(0.34, -1.05, 1.35);
const HIDDEN_ROTATION = new Vector3(-1.15, -0.55, 0.18);
const REST_POSITION = new Vector3(0.18, -0.26, 1.15);
const REST_ROTATION = new Vector3(-0.25, -0.4, -0.08);
const ZOOM_POSITION = new Vector3(0, 0, 1.15);
const NO_ROTATION = Vector3.Zero();

export function createPhoneRig(scene: Scene, camera: Camera): void {
  const view = document.createElement("div");
  view.className = "phone-view";
  document.querySelector("#app")!.appendChild(view);

  const phone = createPhone(view);

  const phoneNode = new TransformNode("phone", scene);
  phoneNode.parent = camera;

  const body = MeshBuilder.CreateBox(
    "phoneBody",
    { width: 0.25, height: 0.43, depth: 0.024 },
    scene,
  );
  const bodyMat = new StandardMaterial("phoneBodyMat", scene);
  bodyMat.disableLighting = true;
  bodyMat.emissiveColor = new Color3(0.07, 0.07, 0.09);
  bodyMat.specularColor = new Color3(0, 0, 0);
  body.material = bodyMat;
  body.parent = phoneNode;
  body.renderingGroupId = 1;
  body.isPickable = false;

  const texture = new DynamicTexture(
    "phoneScreen",
    { width: W, height: H },
    scene,
    false,
  );
  const ctx = texture.getContext();

  const screen = MeshBuilder.CreatePlane(
    "phoneScreen",
    { width: 0.22, height: 0.391 },
    scene,
  );
  const screenMat = new StandardMaterial("phoneScreenMat", scene);
  screenMat.disableLighting = true;
  screenMat.emissiveTexture = texture;
  screenMat.specularColor = new Color3(0, 0, 0);
  screen.material = screenMat;
  screen.parent = phoneNode;
  screen.position.z = -0.0126;
  screen.renderingGroupId = 1;
  screen.isPickable = false;

  scene.setRenderingAutoClearDepthStencil(1, true);

  let progress = 0;
  let target = 0;
  let ready = false;

  applyPose(phoneNode, texture, progress);
  phoneNode.setEnabled(false);

  phone
    .init()
    .then(() => {
      view.appendChild(phone.canvas);
      phone.fit(window.innerWidth);
      phone.setInputEnabled(false);
      window.addEventListener("resize", () => phone.fit(window.innerWidth));
      ready = true;

      openProduct = (key: string) => {
        setPendingProduct(key);
        if (target !== 1) {
          target = 1;
          setKeyboardEnabled(false);
          phone.setInputEnabled(false);
        }
        phone.goHome();
        phone.openApp(decathlonApp);
      };
    })
    .catch((error) => {
      console.error("Erreur lors du chargement du téléphone :", error);
    });

  const button = createPhoneButton(() => toggle());

  function toggle() {
    if (!ready) return;

    target = target === 1 ? 0 : 1;
    if (target === 1) {
      setKeyboardEnabled(false);
      phone.setInputEnabled(false);
    }

    button?.setOpen(target === 1);
  }

  window.addEventListener("keydown", (event) => {
    if (event.repeat || event.key.toLowerCase() !== "p") return;
    toggle();
  });

  scene.onBeforeRenderObservable.add(() => {
    if (progress !== target) {
      const delta = scene.getEngine().getDeltaTime() / 1000;
      const step = delta / OPEN_TIME;
      progress =
        target > progress
          ? Math.min(target, progress + step)
          : Math.max(target, progress - step);
      applyPose(phoneNode, texture, progress);
    }

    phoneNode.setEnabled(progress > 0);

    const fade = easeInOutQuad(
      clamp01((progress - OVERLAY_START) / (1 - OVERLAY_START)),
    );
    view.style.display = fade > 0 ? "flex" : "none";
    view.style.opacity = String(fade);
    view.style.transform = `scale(${1.06 - fade * 0.06})`;

    if (progress === 0) {
      setKeyboardEnabled(true);
      return;
    }

    if (!ready) return;

    phone.tick(scene.getEngine().getDeltaTime());
    ctx.drawImage(phone.canvas, 0, 0, W, H);
    texture.update();
    phone.setInputEnabled(progress === 1);
  });
}

function applyPose(
  phone: TransformNode,
  screen: DynamicTexture,
  progress: number,
): void {
  const raise = easeOutBack(clamp01(progress / RAISE_END));
  const zoom = easeInOutCubic(
    clamp01((progress - ZOOM_START) / (ZOOM_END - ZOOM_START)),
  );

  const swing = Math.sin(Math.PI * clamp01(raise)) * 0.05;
  const lifted = Vector3.Lerp(HIDDEN_POSITION, REST_POSITION, raise);
  lifted.x += swing;
  lifted.z += swing * 0.6;

  phone.position.copyFrom(Vector3.Lerp(lifted, ZOOM_POSITION, zoom));
  phone.rotation.copyFrom(
    Vector3.Lerp(
      Vector3.Lerp(HIDDEN_ROTATION, REST_ROTATION, raise),
      NO_ROTATION,
      zoom,
    ),
  );
  phone.scaling.setAll(1 + (ZOOM_SCALE - 1) * zoom);
  screen.level = clamp01((progress - SCREEN_ON_START) / SCREEN_ON_TIME);
}

function easeOutBack(value: number): number {
  const back = 1.4;
  return 1 + (back + 1) * (value - 1) ** 3 + back * (value - 1) ** 2;
}

function easeInOutQuad(value: number): number {
  return value < 0.5
    ? 2 * value * value
    : 1 - (-2 * value + 2) ** 2 / 2;
}

function easeInOutCubic(value: number): number {
  return value < 0.5
    ? 4 * value ** 3
    : 1 - (-2 * value + 2) ** 3 / 2;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
