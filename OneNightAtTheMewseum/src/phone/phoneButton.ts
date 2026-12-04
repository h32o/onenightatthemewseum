export interface PhoneButton {
  setOpen(open: boolean): void;
  dispose(): void;
}

let current: PhoneButton | null = null;

export function createPhoneButton(onToggle: () => void): PhoneButton | null {
  if (current) return current;
  if (!window.matchMedia("(pointer: coarse)").matches) return null;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "phone-button";
  button.textContent = "📱";
  button.setAttribute("aria-label", "Téléphone");
  document.body.appendChild(button);

  const tap = (event: PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onToggle();
  };

  button.addEventListener("pointerdown", tap);

  const handle: PhoneButton = {
    setOpen(open: boolean) {
      button.textContent = open ? "✕" : "📱";
    },
    dispose() {
      button.removeEventListener("pointerdown", tap);
      button.remove();
      current = null;
    },
  };

  current = handle;
  return handle;
}
