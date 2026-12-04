const tracks = import.meta.glob<string>("../assets/music/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

const VOLUME = 0.4;
const FADE_TIME = 4000;
const FADE_STEP = 50;
const RETRY_DELAY = 1500;
const GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;

let music: HTMLAudioElement | null = null;

export function createMusic(): HTMLAudioElement | null {
  if (music) return music;

  const [track] = Object.values(tracks);
  if (!track) return null;

  const audio = new Audio(track);
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0;
  audio.setAttribute("playsinline", "");
  music = audio;

  let faded = false;
  let reloaded = false;
  let retry = 0;

  const fadeIn = () => {
    if (faded) return;
    faded = true;

    const steps = Math.ceil(FADE_TIME / FADE_STEP);
    let step = 0;

    const timer = window.setInterval(() => {
      step += 1;
      audio.volume = Math.min(VOLUME, (VOLUME * step) / steps);
      if (step >= steps) window.clearInterval(timer);
    }, FADE_STEP);
  };

  const release = () => {
    window.clearInterval(retry);
    for (const gesture of GESTURES) window.removeEventListener(gesture, unlock, true);
  };

  function unlock() {
    if (!audio.paused) return;
    audio.play().catch(() => {});
  }

  audio.addEventListener("playing", () => {
    release();
    fadeIn();
  });

  audio.addEventListener("pause", () => {
    if (faded && audio.currentTime > 0 && !audio.ended) audio.play().catch(() => {});
  });

  audio.addEventListener("ended", () => {
    audio.play().catch(() => {});
  });

  audio.addEventListener("error", () => {
    if (reloaded) return;
    reloaded = true;
    audio.load();
  });

  for (const gesture of GESTURES) window.addEventListener(gesture, unlock, true);
  retry = window.setInterval(unlock, RETRY_DELAY);
  unlock();

  return audio;
}
