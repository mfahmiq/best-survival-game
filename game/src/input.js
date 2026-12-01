// Emberfall Vale — keyboard and mouse. One object holds the live state; the
// game reads it each frame and never touches DOM events itself.
import { TUNING } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false, // set on mousedown, consumed by the game loop
    pressedKeys: new Set(), // keys pressed since the last frame, consumed by the game loop
  };

  const keyName = (event) => event.key.length === 1 ? event.key.toLowerCase() : event.key;

  window.addEventListener('keydown', (event) => {
    const name = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!input.keys.has(name)) input.pressedKeys.add(name);
    input.keys.add(name);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  const trackMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    // Mouse coordinates are in screen pixels; the game draws in zoomed logical units.
    input.mouseX = (event.clientX - rect.left) / TUNING.viewZoom;
    input.mouseY = (event.clientY - rect.top) / TUNING.viewZoom;
  };
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    trackMouse(event);
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function endFrameInput(input) {
  input.clicked = false;
  input.pressedKeys.clear();
}

export function isMoveKey(input, ...names) {
  return names.some((name) => input.keys.has(name));
}
