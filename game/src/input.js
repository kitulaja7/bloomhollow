// BLOOMHOLLOW — keyboard + mouse input, translated into game intents.
// The game is mouse-first: click a plot to plant, water or harvest, click
// the seed packets to choose what to plant. Keys 1-5 pick seeds, C toggles
// the watering can / shovel, F feeds compost, N ends the day, R restarts.

export function newInput() {
  return {
    mouseX: 0, mouseY: 0, mouseDown: false, clicked: false,
    keys: {}, pressed: {},
  };
}

// Wire the canvas and window to an input state object.
export function bindInput(input, canvas) {
  const toLocal = (ev) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (ev.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (ev.clientY - r.top) * (canvas.height / r.height);
  };
  canvas.addEventListener('mousemove', toLocal);
  canvas.addEventListener('mousedown', (ev) => { toLocal(ev); input.mouseDown = true; input.clicked = true; });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  window.addEventListener('keydown', (ev) => {
    if (!ev.repeat) input.pressed[ev.key.toLowerCase()] = true;
    input.keys[ev.key.toLowerCase()] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(ev.key.toLowerCase())) ev.preventDefault();
  });
  window.addEventListener('keyup', (ev) => { input.keys[ev.key.toLowerCase()] = false; });
  return input;
}

// True once for the frame the key was pressed, then cleared by the loop.
export function wasPressed(input, key) {
  return !!input.pressed[key];
}

// Clear the one-frame flags at the end of each frame.
export function endFrame(input) {
  input.pressed = {};
  input.clicked = false;
}
