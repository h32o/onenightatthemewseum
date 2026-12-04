import frameIdle from "../assets/images/spritesMiaou/miaousprite1.svg";
import frameBlink from "../assets/images/spritesMiaou/miaousprite3.svg";
import frameOpen from "../assets/images/spritesMiaou/miaousprite2.svg";
import type { RoomId } from "../Scenes/museumLayout";
import {
  MEWSY_EXHAUSTED,
  MEWSY_GREETING,
  MEWSY_HINT,
  MEWSY_TEXTS,
  MEWSY_TOUCH_HINT,
} from "./mewsyTexts";

const GREETING_DELAY = 2600;
const MIN_BUBBLE_TIME = 6000;
const MAX_BUBBLE_TIME = 20000;
const BLINK_DELAY = 4000;
const BLINK_STEP = 140;
const frames = [frameIdle, frameBlink, frameOpen].map((frame) => {
  const image = document.createElement("img");
  image.src = frame;
  return image;
});

export interface Mewsy {
  setRoom(room: RoomId | null): void;
  talk(): void;
}

export function createMewsy(): Mewsy | null {
  const app = document.querySelector("#app");
  if (!app) return null;

  const root = document.createElement("div");
  root.className = "mewsy";

  const bubble = document.createElement("div");
  bubble.className = "mewsy-bubble";
  bubble.setAttribute("role", "status");
  bubble.setAttribute("aria-live", "polite");

  const sprite = document.createElement("img");
  sprite.src = frames[0].src;
  sprite.alt = "Mewsy";
  sprite.className = "mewsy-sprite";
  sprite.draggable = false;

  const hint = document.createElement("div");
  hint.className = "mewsy-hint";
  hint.textContent = window.matchMedia("(pointer: coarse)").matches
    ? MEWSY_TOUCH_HINT
    : MEWSY_HINT;

  root.append(bubble, sprite, hint);
  app.appendChild(root);

  let timer = 0;
  let blinkTimer = 0;
  let talking = false;
  let current: RoomId | null = null;
  let greeted = false;
  const heard = new Set<RoomId>();
  const spoken: Partial<Record<RoomId, number>> = {};

  const phoneOpen = () =>
    document.querySelector<HTMLElement>(".phone-view")?.style.display === "flex";

  const closeEyes = () => {
    if (!talking) return;
    sprite.src = frames[1].src;
    window.setTimeout(openEyes, BLINK_STEP);
  };

  const openEyes = () => {
    if (!talking) return;
    sprite.src = frames[2].src;
    window.setTimeout(settle, BLINK_STEP);
  };

  const settle = () => {
    if (!talking) return;
    sprite.src = frames[0].src;
    blinkTimer = window.setTimeout(closeEyes, BLINK_DELAY);
  };

  const stopTalking = () => {
    talking = false;
    window.clearTimeout(blinkTimer);
    sprite.src = frames[0].src;
  };

  const startTalking = () => {
    if (talking) return;
    talking = true;
    blinkTimer = window.setTimeout(closeEyes, BLINK_DELAY);
  };

  const say = (text: string) => {
    bubble.textContent = text;
    bubble.classList.add("mewsy-bubble-visible");
    startTalking();

    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      bubble.classList.remove("mewsy-bubble-visible");
      stopTalking();
    }, Math.min(MAX_BUBBLE_TIME, MIN_BUBBLE_TIME + text.length * 45));
  };

  const talk = () => {
    if (phoneOpen()) return;

    if (!current) {
      say(MEWSY_GREETING);
      return;
    }

    const lines = MEWSY_TEXTS[current].talk;
    const index = spoken[current] ?? 0;

    if (index < lines.length) {
      spoken[current] = index + 1;
      say(lines[index]);
      return;
    }

    say(MEWSY_EXHAUSTED[Math.floor(Math.random() * MEWSY_EXHAUSTED.length)]);
  };

  const setRoom = (room: RoomId | null) => {
    if (!room || room === current) return;
    current = room;

    if (!greeted && room === "entree") return;
    if (heard.has(room)) return;

    heard.add(room);
    say(MEWSY_TEXTS[room].intro);
  };

  window.addEventListener("keydown", (event) => {
    if (event.repeat || event.key.toLowerCase() !== "e") return;
    talk();
  });

  sprite.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    talk();
  });

  window.setTimeout(() => {
    greeted = true;
    say(MEWSY_GREETING);
  }, GREETING_DELAY);

  return { setRoom, talk };
}
