// Night Market Duel — keyboard + mouse input for two players on one keyboard.
// P1: A/D move, W jump, S block, F jab, G kick, H sweep, T special.
// P2: Arrow keys move/jump/block, K jab, L kick, ; sweep, ' special.
// Enter / click starts, R rematches, C toggles CPU for P2, M mutes.
const keys = new Set();
let clickQueue = [];

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', sweep: 'KeyH', special: 'KeyT',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyK', kick: 'KeyL', sweep: 'Semicolon', special: 'Quote',
};

const PREVENT = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Semicolon', 'Quote']);

export function initInput(canvas, onAction) {
  window.addEventListener('keydown', (e) => {
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      keys.add(e.code);
      if (onAction) onAction(e.code);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    clickQueue.push({ x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) });
  });
}

export function isDown(code) { return keys.has(code); }
export function takeClicks() { const c = clickQueue; clickQueue = []; return c; }
export function heldKeys(map) {
  return {
    left: isDown(map.left), right: isDown(map.right),
    jump: isDown(map.jump), block: isDown(map.block),
  };
}
// Edge-triggered attack presses, consumed once per frame by the game loop.
const pressed = new Set();
export function pressAttack(code) { pressed.add(code); }
export function consumePress(map, action) {
  const code = map[action];
  if (pressed.has(code)) { pressed.delete(code); return true; }
  return false;
}
export function clearPresses() { pressed.clear(); }
