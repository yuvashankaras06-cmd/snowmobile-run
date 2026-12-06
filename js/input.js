const LEFT_KEYS = new Set(["ArrowLeft", "KeyA"]);
const RIGHT_KEYS = new Set(["ArrowRight", "KeyD"]);
const ACCELERATE_KEYS = new Set(["ArrowUp", "KeyW"]);
const BRAKE_KEYS = new Set(["ArrowDown", "KeyS"]);

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, accelerate: false, brake: false };

    window.addEventListener("keydown", (event) => {
      if (this.isControlKey(event.code)) {
        event.preventDefault();
        this.keys.add(event.code);
      }
    });

    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
    window.addEventListener("blur", () => {
      this.keys.clear();
      for (const control of Object.keys(this.touch)) this.touch[control] = false;
    });
  }

  isControlKey(code) {
    return LEFT_KEYS.has(code) || RIGHT_KEYS.has(code) || ACCELERATE_KEYS.has(code) || BRAKE_KEYS.has(code);
  }

  get horizontal() {
    const left = this.touch.left || [...LEFT_KEYS].some((key) => this.keys.has(key));
    const right = this.touch.right || [...RIGHT_KEYS].some((key) => this.keys.has(key));
    return Number(right) - Number(left);
  }

  get accelerating() {
    return this.touch.accelerate || [...ACCELERATE_KEYS].some((key) => this.keys.has(key));
  }

  get braking() {
    return this.touch.brake || [...BRAKE_KEYS].some((key) => this.keys.has(key));
  }

  bindTouchButton(button, control) {
    if (!(control in this.touch)) throw new Error(`Unknown touch control: ${control}`);
    let pointerId = null;
    const release = () => {
      this.touch[control] = false;
      if (pointerId !== null && button.hasPointerCapture(pointerId)) {
        button.releasePointerCapture(pointerId);
      }
      pointerId = null;
    };

    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      pointerId = event.pointerId;
      this.touch[control] = true;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  }
}
