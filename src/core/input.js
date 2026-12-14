// Input manager: keyboard, mouse, pointer lock. UI layers can pause
// game input by pushing "capture" (e.g. inventory open). Gamepad and touch
// controls feed the same state through the "virtual" helpers below.

import { resolveBindings } from './keybinds.js';

// left and right modifier keys stand in for each other (Shift, Ctrl, Alt):
// the defaults name the left one, and the right one used to do nothing
const TWIN_KEYS = {
  ShiftLeft: 'ShiftRight', ShiftRight: 'ShiftLeft', ControlLeft: 'ControlRight', ControlRight: 'ControlLeft',
  AltLeft: 'AltRight', AltRight: 'AltLeft', MetaLeft: 'MetaRight', MetaRight: 'MetaLeft',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseButtons = new Set();
    this.dx = 0;
    this.dy = 0;
    this.wheel = 0;
    this.captured = false;      // true when a UI layer owns input
    this.pointerLocked = false;
    this.bindings = resolveBindings();   // action id -> KeyboardEvent.code

    // gamepad / touch state, merged with keyboard + mouse by down()/mouseDown()
    this.virtualKeys = new Set();
    this.virtualButtons = new Set();
    this.pulses = new Set();             // mouse buttons "clicked" for one frame
    this.move = { x: 0, y: 0 };          // analog movement, x = strafe, y = forward
    this.altInput = null;                // 'gamepad' | 'touch' once one has been used
    this.toggled = new Set();            // actions in press-to-toggle mode (settings: sneak)
    this.latched = new Set();            // ...and which of them are on
    this.rawMouse = true;                // ask for mouse movement without the system's acceleration

    this.onKeyDown = null;      // (code, event) => bool handled
    this.onMouseDown = null;    // (button) => void
    this.onMouseUp = null;
    this.onWheel = null;

    // every listener is registered with this signal so dispose() removes them all
    this._abort = new AbortController();
    const opts = { signal: this._abort.signal };

    document.addEventListener('keydown', (e) => {
      // F-keys the game uses, and a Chromebook's top-row Back / Forward keys
      // (where F1 / F2 sit), shouldn't do their browser thing mid-game
      if (e.code === 'F1' || e.code === 'F3' || e.code === 'F5' || e.code === 'BrowserBack' || e.code === 'BrowserForward') e.preventDefault();
      if (this.onKeyDown && this.onKeyDown(e.code, e)) return;
      if (!this.captured) { this.keys.add(e.code); if (!e.repeat) this.flipToggle(e.code); }
    }, opts);
    document.addEventListener('keyup', (e) => this.keys.delete(e.code), opts);
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseButtons.clear(); this.releaseVirtual(); }, opts);

    // (browsers now and then report one wild jump in mouse movement, most
    // often the first event after the pointer locks: the view would whip
    // round. A single event that far, far out of line with the last is dropped)
    let lastMag = 0, skipNext = false;
    this._afterLock = () => { skipNext = true; lastMag = 0; };
    document.addEventListener('mousemove', (e) => {
      if (this.pointerLocked && !this.captured) {
        const mag = Math.max(Math.abs(e.movementX), Math.abs(e.movementY));
        if (skipNext) { skipNext = false; if (mag > 60) return; }
        if (mag > 400 && mag > lastMag * 8 + 50) { lastMag = 0; return; }
        lastMag = mag;
        this.dx += e.movementX;
        this.dy += e.movementY;
      }
    }, opts);

    canvas.addEventListener('mousedown', (e) => {
      if (this.captured) return;
      if (!this.pointerLocked) {
        this.requestLock();
        return;
      }
      this.mouseButtons.add(e.button);
      // the middle and side buttons can stand in for keys (bound as Mouse1,
      // Mouse3, Mouse4): they act like that key; unbound, middle picks a block
      const code = mouseCode(e.button);
      if (code && Object.values(this.bindings).includes(code)) {
        if (this.onKeyDown?.(code, { code, repeat: false, ctrlKey: false, preventDefault() {} })) return;
        this.keys.add(code); this.flipToggle(code);
        return;
      }
      this.onMouseDown?.(e.button);
    }, opts);
    document.addEventListener('mouseup', (e) => {
      this.mouseButtons.delete(e.button);
      const code = mouseCode(e.button);
      if (code) this.keys.delete(code);
      this.onMouseUp?.(e.button);
    }, opts);
    // a mouse's back / forward buttons would leave the page mid-game
    const noNav = (e) => { if ((e.button === 3 || e.button === 4) && (this.pointerLocked || e.target === canvas)) e.preventDefault(); };
    for (const t of ['mousedown', 'mouseup', 'auxclick']) document.addEventListener(t, noNav, opts);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts);
    // A mouse wheel notch is one hotbar step; a touchpad's two-finger scroll
    // sends a stream of small deltas, which add up to a step every ~60px
    // instead of spinning the hotbar round on every event.
    let acc = 0, lastWheel = 0;
    canvas.addEventListener('wheel', (e) => {
      if (this.captured) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      if (Math.abs(dy) < Math.abs(e.deltaX)) return;   // sideways swipe
      const now = performance.now();
      if (now - lastWheel > 250) acc = 0;   // a new gesture
      lastWheel = now;
      let steps;
      if (Math.abs(dy) >= 50) { steps = Math.sign(dy); acc = 0; }
      else {
        acc += dy;
        steps = Math.trunc(acc / 60);
        acc -= steps * 60;
      }
      if (!steps) return;
      this.wheel += steps;
      for (let i = 0; i < Math.abs(steps); i++) this.onWheel?.(Math.sign(steps));
    }, { passive: true, signal: this._abort.signal });

    document.addEventListener('pointerlockchange', () => {
      // a lock asked for just before a menu opened (E pressed twice quickly)
      // can arrive with the menu up: give it straight back, or the cursor
      // would be hidden and frozen over the inventory
      if (document.pointerLockElement === canvas && this.captured) { document.exitPointerLock(); return; }
      this.pointerLocked = document.pointerLockElement === canvas;
      if (this.pointerLocked) { this.altInput = null; this._afterLock(); }   // back on mouse + keyboard
      if (!this.pointerLocked) {
        this.keys.clear();
        this.mouseButtons.clear();
        this.onLockLost?.();
      }
      this.onLockChange?.(this.pointerLocked);
    }, opts);
  }

  // AbortSignal for listeners other modules want torn down with this input
  get signal() { return this._abort.signal; }

  dispose() {
    this._abort.abort();
    this.releaseLock();
  }

  requestLock() {
    // touch play looks by dragging; locking the pointer would only get in the way
    if (this.altInput === 'touch') return;
    // rejected without a user gesture (e.g. resuming with a gamepad); harmless.
    // Raw movement (no system acceleration) where the browser offers it,
    // else the ordinary lock
    const c = this.canvas;
    if (!c.requestPointerLock) return;
    if (this.rawMouse) {
      let r;
      try { r = c.requestPointerLock({ unadjustedMovement: true }); } catch { r = null; }
      if (r?.catch) { r.catch((err) => { if (err?.name === 'NotSupportedError') c.requestPointerLock()?.catch?.(() => {}); }); return; }
      if (r === undefined) return;   // (an older browser: no promise, the lock is on its way)
    }
    c.requestPointerLock()?.catch?.(() => {});
  }

  releaseLock() {
    if (this.pointerLocked) document.exitPointerLock();
  }

  // Call once per frame after consuming dx/dy.
  endFrame() {
    this.dx = 0;
    this.dy = 0;
    this.wheel = 0;
    this.pulses.clear();
  }

  // a press of a toggled action's key switches it on or off
  flipToggle(code) {
    for (const id of this.toggled) {
      if (!this.is(code, id)) continue;
      if (this.latched.has(id)) this.latched.delete(id); else this.latched.add(id);
    }
  }

  // let go of a toggled action (getting off a horse, dying)
  unlatch(id) { this.latched.delete(id); }

  down(code) {
    if (this.captured) return false;
    const twin = TWIN_KEYS[code];   // a modifier bound to one side works from either
    return this.keys.has(code) || this.virtualKeys.has(code) || (!!twin && this.keys.has(twin));
  }

  // ---- virtual input (gamepad / touch) ----

  // press an action once, as if its key was tapped
  tapAction(id) {
    const code = id === 'pause' ? 'Escape' : this.bindings[id];
    this.onKeyDown?.(code, { code, repeat: false, ctrlKey: false, preventDefault() {} });
  }

  // hold or release an action's key
  holdAction(id, on) {
    const code = this.bindings[id];
    if (on) this.virtualKeys.add(code);
    else this.virtualKeys.delete(code);
  }

  // hold or release a mouse button (0 mine/attack, 2 use/place)
  holdButton(button, on) {
    if (on && !this.virtualButtons.has(button)) {
      this.virtualButtons.add(button);
      if (!this.captured) this.onMouseDown?.(button);
    } else if (!on && this.virtualButtons.delete(button)) {
      this.onMouseUp?.(button);
    }
  }

  // a single click: fires the press handler and holds the button for one frame
  clickButton(button) {
    if (this.captured) return;
    this.onMouseDown?.(button);
    this.pulses.add(button);
  }

  releaseVirtual() {
    this.virtualKeys.clear();
    for (const b of [...this.virtualButtons]) this.holdButton(b, false);
    this.move.x = this.move.y = 0;
  }

  // is the key bound to this action held?
  action(id) {
    // toggled: on while latched; the keyboard's key only flips it (a
    // controller's or touch button's hold still counts)
    if (this.toggled.has(id)) return !this.captured && (this.latched.has(id) || this.virtualKeys.has(this.bindings[id]));
    return this.down(this.bindings[id]);
  }

  // does this key code trigger the action?
  is(code, id) {
    const b = this.bindings[id];
    return b === code || TWIN_KEYS[b] === code;
  }

  mouseDown(button) {
    return !this.captured && (this.mouseButtons.has(button) || this.virtualButtons.has(button) || this.pulses.has(button));
  }
}

// a mouse button as a bindable code: middle, back and forward (left and
// right are mining and placing)
export function mouseCode(button) {
  return button === 1 ? 'Mouse1' : button === 3 ? 'Mouse3' : button === 4 ? 'Mouse4' : null;
}
