// Emberfall Vale — keyboard and mouse input. Keys are tracked as held/pressed so
// the game can tell a fresh tap (eat, build, pause) from a held key (walking).
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'action',
  KeyE: 'eat',
  KeyF: 'fire',
  KeyB: 'shelter',
  KeyQ: 'torch',
  KeyM: 'mute',
  KeyP: 'pause', Escape: 'pause',
  Enter: 'confirm',
};

export function createInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, worldX: 0, worldY: 0 },
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) input.pressed.add(action);
    input.held.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input.held.delete(action);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** Clear the one-frame pressed/clicked flags at the end of a frame. */
export function endFrameInput(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
