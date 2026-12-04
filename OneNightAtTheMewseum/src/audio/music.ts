const tracks = import.meta.glob<string>("../assets/music/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

const VOLUME = 0.4;
const FADE_TIME = 4000;

export function createMusic(): HTMLAudioElement | null {
  const [track] = Object.values(tracks);
  if (!track) return null;

  const audio = new Audio(track);
  audio.loop = true;
  audio.volume = 0;
  audio.preload = "auto";

  let started = false;

  const fadeIn = () => {
    const startedAt = performance.now();
    const step = () => {
      const progress = Math.min(1, (performance.now() - startedAt) / FADE_TIME);
      audio.volume = VOLUME * progress;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const start = () => {
    if (started) return;

    audio
      .play()
      .then(() => {
        started = true;
        window.removeEventListener("pointerdown", start);
        window.removeEventListener("keydown", start);
        fadeIn();
      })
      .catch(() => {});
  };

  window.addEventListener("pointerdown", start);
  window.addEventListener("keydown", start);
  start();

  return audio;
}
