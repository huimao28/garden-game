// input.js — keyboard and mouse, translated into game actions.

const KEY_ACTIONS = {
  Digit1: 'seed-0', Digit2: 'seed-1', Digit3: 'seed-2',
  Digit4: 'seed-3', Digit5: 'seed-4', Digit6: 'seed-5',
  KeyQ: 'water', KeyE: 'harvest', KeyN: 'endday', KeyS: 'sell', KeyP: 'pause',
};

// Attach listeners to the canvas. handlers: { onKey(action), onClick(x, y),
// onMove(x, y), onLeave() }. Coordinates are canvas pixels (canvas is 1280x800).
export function bindInput(canvas, handlers) {
  window.addEventListener('keydown', (event) => {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    event.preventDefault();
    handlers.onKey(action);
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onMove(x, y);
  });

  canvas.addEventListener('mouseleave', () => handlers.onLeave());

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onClick(x, y);
  });
}
