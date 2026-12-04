const SEEN_KEY = "mewseum-tutorial-seen";
const SHOW_DELAY = 2600;

interface Control {
  key: string;
  label: string;
}

const connectedPads = (): number => {
  if (typeof navigator.getGamepads !== "function") return 0;

  let count = 0;
  for (const pad of navigator.getGamepads()) {
    if (pad && pad.connected !== false) count += 1;
  }

  return count;
};

const finePointer = () => window.matchMedia("(any-pointer: fine)").matches;
const coarsePointer = () => window.matchMedia("(any-pointer: coarse)").matches;

const controls = (): { subtitle: string; rows: Control[] } => {
  const fine = finePointer();
  const coarse = coarsePointer() || !fine;
  const pads = connectedPads();
  const detected: string[] = [];

  if (fine) detected.push("clavier et souris");
  if (coarsePointer()) detected.push("tactile");
  if (pads > 0) detected.push(pads > 1 ? `${pads} manettes` : "manette");

  const rows: Control[] = [];

  if (fine) {
    rows.push(
      { key: "ZQSD", label: "Se déplacer — les flèches marchent aussi" },
      { key: "Souris", label: "Regarder autour de soi" },
      { key: "E", label: "Parler à Mewsy" },
      { key: "P", label: "Sortir ou ranger le téléphone" },
    );
  }

  if (coarse) {
    rows.push(
      { key: "Joystick", label: "Se déplacer, pouce gauche" },
      { key: "Glisser", label: "Regarder autour de soi" },
      { key: "Mewsy", label: "Toucher la mascotte pour lui parler" },
      { key: "📱", label: "Ouvrir le téléphone, bouton à gauche" },
    );
  }

  if (pads > 0) {
    rows.push(
      { key: "Stick gauche", label: "Se déplacer" },
      { key: "Stick droit", label: "Regarder autour de soi" },
    );
  }

  return {
    subtitle: detected.length ? `Détecté : ${detected.join(", ")}.` : "Commandes du musée.",
    rows,
  };
};

export function createTutorial(): void {
  const app = document.querySelector("#app");
  if (!app) return;

  const root = document.createElement("div");
  root.className = "tutorial";

  const card = document.createElement("div");
  card.className = "tutorial-card";

  const title = document.createElement("div");
  title.className = "tutorial-title";
  title.textContent = "Se déplacer";

  const subtitle = document.createElement("div");
  subtitle.className = "tutorial-subtitle";

  const list = document.createElement("div");
  list.className = "tutorial-list";

  const close = document.createElement("button");
  close.className = "tutorial-close";
  close.type = "button";
  close.textContent = "Compris";

  const help = document.createElement("button");
  help.className = "tutorial-help";
  help.type = "button";
  help.textContent = "?";
  help.setAttribute("aria-label", "Aide et commandes");
  help.title = "Aide et commandes";

  card.append(title, subtitle, list, close);
  root.append(card);
  app.append(root, help);

  const render = () => {
    const { subtitle: text, rows } = controls();

    subtitle.textContent = text;
    list.replaceChildren();

    for (const control of rows) {
      const row = document.createElement("div");
      row.className = "tutorial-row";

      const key = document.createElement("span");
      key.className = "tutorial-key";
      key.textContent = control.key;

      const label = document.createElement("span");
      label.className = "tutorial-label";
      label.textContent = control.label;

      row.append(key, label);
      list.appendChild(row);
    }
  };

  const open = () => {
    render();
    root.classList.add("tutorial-open");
  };

  const hide = () => root.classList.remove("tutorial-open");

  const refresh = () => {
    if (root.classList.contains("tutorial-open")) render();
  };

  close.addEventListener("click", () => {
    hide();
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {}
  });

  help.addEventListener("click", open);

  window.addEventListener("gamepadconnected", refresh);
  window.addEventListener("gamepaddisconnected", refresh);

  for (const query of ["(any-pointer: fine)", "(any-pointer: coarse)"]) {
    const media = window.matchMedia(query);
    if (typeof media.addEventListener === "function") media.addEventListener("change", refresh);
  }

  const seen = (() => {
    try {
      return window.localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      return false;
    }
  })();

  if (!seen) {
    window.setTimeout(open, SHOW_DELAY);
  }

  render();
}
