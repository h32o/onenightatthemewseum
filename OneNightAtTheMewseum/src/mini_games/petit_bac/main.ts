import { Application } from "pixi.js";
import { createPetitBac } from "./index";
import { GAME_WIDTH, GAME_HEIGHT } from "./config";

async function start() {
  const app = new Application();

  await app.init({
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    background: "#1a1a2e",
  });

  app.canvas.style.display = "block";
  app.canvas.style.margin = "0 auto";
  app.canvas.style.maxWidth = "100%";
  app.canvas.style.height = "auto";
  document.body.style.margin = "0";
  document.body.style.background = "#000";

  document.body.appendChild(app.canvas);

  createPetitBac(app);
}

start();