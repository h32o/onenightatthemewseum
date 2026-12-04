const DEADZONE = 0.15;

export function applyDeadzone(value: number, deadzone: number): number {
  const abs = Math.abs(value);
  if (abs < deadzone) return 0;
  // Rescale so the usable range [-1, 1].
  return (Math.sign(value) * (abs - deadzone)) / (1 - deadzone);
}

export function watchGamepadConnection(target: Window = window): {
  index: number | null;
} {
  const connection = { index: null as number | null };

  target.addEventListener("gamepadconnected", (e) => {
    console.log("Gamepad connected:", e.gamepad.id);
    connection.index = e.gamepad.index;
  });
  target.addEventListener("gamepaddisconnected", (e) => {
    if (e.gamepad.index === connection.index) connection.index = null;
  });

  return connection;
}

export function readGamepadLook(connection: { index: number | null }): {
  x: number;
  y: number;
} {
  if (connection.index === null) return { x: 0, y: 0 };

  const gp = navigator.getGamepads()[connection.index];
  if (!gp) return { x: 0, y: 0 };

  return {
    x: applyDeadzone(gp.axes[2] ?? 0, DEADZONE),
    y: applyDeadzone(gp.axes[3] ?? 0, DEADZONE),
  };
}

export function readGamepadAxes(connection: { index: number | null }): {
  x: number; // strafe
  y: number; // forward/back
} {
  if (connection.index === null) return { x: 0, y: 0 };

  const gp = navigator.getGamepads()[connection.index];
  if (!gp) return { x: 0, y: 0 };

  return {
    x: applyDeadzone(gp.axes[0] ?? 0, DEADZONE),
    y: applyDeadzone(gp.axes[1] ?? 0, DEADZONE),
  };
}
