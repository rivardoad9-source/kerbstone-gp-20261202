// Keyboard and mouse. Keyboard: arrows or WASD to drive, Space for the handbrake, Shift to fire SURGE. Mouse: every
// menu is clickable, and with mouse steering on, the pointer's side of the screen steers, left button is throttle and
// right button is brake. Coordinates are converted to the canvas's own 1280x800 space whatever the window size.
export function createInput(canvas, width, height) {
  const keys = new Set();
  const pressed = new Set();
  const state = {
    mouseX: width / 2, mouseY: height / 2, mouseDown: false, rightDown: false, clicks: [], mouseSteer: false,
    keys, pressed,
  };
  const toCanvas = (ev) => {
    const r = canvas.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * width, ((ev.clientY - r.top) / r.height) * height];
  };
  window.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(ev.key)) ev.preventDefault();
    if (!keys.has(ev.code)) pressed.add(ev.code);
    keys.add(ev.code);
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (ev) => {
    [state.mouseX, state.mouseY] = toCanvas(ev);
  });
  canvas.addEventListener('mousedown', (ev) => {
    [state.mouseX, state.mouseY] = toCanvas(ev);
    if (ev.button === 0) state.mouseDown = true;
    if (ev.button === 2) state.rightDown = true;
  });
  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 0) state.mouseDown = false;
    if (ev.button === 2) state.rightDown = false;
  });
  canvas.addEventListener('click', (ev) => {
    const [x, y] = toCanvas(ev);
    state.clicks.push({ x, y });
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  state.down = (...codes) => codes.some((c) => keys.has(c));
  /** Was any of these keys pressed since the last frame? (consumes it) */
  state.hit = (...codes) => {
    const any = codes.some((c) => pressed.has(c));
    codes.forEach((c) => pressed.delete(c));
    return any;
  };
  state.takeClick = () => state.clicks.shift() ?? null;
  state.endFrame = () => {
    pressed.clear();
    state.clicks.length = 0;
  };
  /** Driving input for this step. */
  state.driving = () => {
    let steer = (state.down('ArrowRight', 'KeyD') ? 1 : 0) - (state.down('ArrowLeft', 'KeyA') ? 1 : 0);
    let throttle = state.down('ArrowUp', 'KeyW') ? 1 : 0;
    let brake = state.down('ArrowDown', 'KeyS') ? 1 : 0;
    if (state.mouseSteer) {
      steer = Math.max(-1, Math.min(1, (state.mouseX - width / 2) / (width * 0.28)));
      if (state.mouseDown) throttle = 1;
      if (state.rightDown) brake = 1;
    }
    return { steer, throttle, brake, handbrake: state.down('Space'), boost: state.down('ShiftLeft', 'ShiftRight') };
  };
  return state;
}
