import { getPresence, type PresenceState } from "../net/presence";

export function createVisitorBadge(): void {
  const app = document.querySelector("#app");
  if (!app) return;

  const badge = document.createElement("div");
  badge.className = "visitors-badge";
  app.appendChild(badge);

  const render = (state: PresenceState) => {
    if (!state.connected) {
      badge.classList.remove("visitors-badge-visible");
      return;
    }

    const count = state.visitors.length;
    badge.textContent = `👥 ${count}`;
    badge.title = count > 1 ? `${count} visiteurs dans le musée` : "Seul dans le musée";
    badge.classList.add("visitors-badge-visible");
  };

  const presence = getPresence();
  presence.subscribe(render);
  render(presence.state());
}
