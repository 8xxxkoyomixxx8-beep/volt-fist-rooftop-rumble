// Keyboard state for two players on one keyboard. Tracks which keys are
// held (isDown) and which went down since the last frame (wasPressed), so
// attacks fire on the press, not on key repeat. Game keys are swallowed so
// the arrow keys never scroll the page.

const GAME_CODES = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Comma', 'Period', 'Enter', 'Space',
]);

export class Input {
  constructor(window_) {
    this.down = new Set();
    this.pressed = new Set();
    window_.addEventListener('keydown', (event) => {
      if (GAME_CODES.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    });
    window_.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    window_.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  isDown(code) {
    return this.down.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Called once at the end of every simulated frame.
  endFrame() {
    this.pressed.clear();
  }
}
