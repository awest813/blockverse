// On-screen touch controls for phones and tablets: a movement stick, drag to
// look, tap to use / place (or hit a mob), touch-and-hold to mine, plus jump,
// sneak and menu buttons. Shown automatically on the first touch.

import { currentGuiScale, fullscreenSupported, isFullscreen, setFullscreen } from './display.js';

const LOOK_GAIN = 1.4;      // touch drag pixels -> mouse pixels
const HOLD_MS = 280;        // touch-and-hold this long (without dragging) to mine
const TAP_SLOP = 12;        // px of drift still counted as a tap

export class TouchControls {
  constructor(game) {
    this.game = game;
    this.input = game.input;
    this.root = document.getElementById('touch-controls');
    this.hudEl = document.getElementById('hud');
    this.enabled = false;
    this.look = null;        // active look pointer {id, x, y, sx, sy, t, mining, timer}
    this.stickId = null;
    this.sneak = false;
    const signal = game.input.signal;

    this.build();
    // the first touch anywhere switches the HUD into touch mode; a mouse click switches back
    window.addEventListener('pointerdown', (e) => {
      // a stylus counts as touch: a Chromebook folded into a tablet, an iPad
      if (e.pointerType === 'touch' || e.pointerType === 'pen') this.enable();
      else if (e.pointerType === 'mouse' && this.enabled) this.disable();
    }, { capture: true, signal });
    if (matchMedia('(pointer: coarse)').matches) this.enable();

    // tap a hotbar slot to select it
    game.hud.hotbarEl.addEventListener('pointerdown', (e) => {
      const i = game.hud.slots.indexOf(e.target.closest('.slot'));
      if (i < 0 || !this.enabled) return;
      game.player.selected = i;
      game.hud.renderHotbar();
    }, { signal });
  }

  build() {
    const r = this.root;
    r.innerHTML = '';
    const el = (cls, parent = r, text = '') => {
      const d = document.createElement('div');
      d.className = cls;
      if (text) d.textContent = text;
      parent.appendChild(d);
      return d;
    };

    const look = el('tc-look');
    look.addEventListener('pointerdown', (e) => this.lookStart(e));
    look.addEventListener('pointermove', (e) => this.lookMove(e));
    look.addEventListener('pointerup', (e) => this.lookEnd(e, false));
    look.addEventListener('pointercancel', (e) => this.lookEnd(e, true));

    const stick = el('tc-stick');
    this.knob = el('tc-knob', stick);
    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.stickId !== null) return;
      this.stickId = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      this.stickMove(e, stick);
    });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === this.stickId) this.stickMove(e, stick); });
    const stickEnd = (e) => {
      if (e.pointerId !== this.stickId) return;
      this.stickId = null;
      this.input.move.x = this.input.move.y = 0;
      this.input.holdAction('sprint', false);
      this.knob.style.transform = '';
    };
    stick.addEventListener('pointerup', stickEnd);
    stick.addEventListener('pointercancel', stickEnd);

    // buttons: [class, label, aria label, down handler, up handler]
    const button = (cls, label, aria, down, up = null) => {
      const b = el(`tc-btn ${cls}`, r, label);
      b.setAttribute('role', 'button');
      b.setAttribute('aria-label', aria);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); down(); });
      const release = () => { b.classList.remove('down'); up?.(); };
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('pointerleave', release);
      return b;
    };
    button('tc-jump', '⤒', 'Jump', () => {
      this.input.tapAction('jump');   // double-tap toggles flight in creative
      this.input.holdAction('jump', true);
    }, () => this.input.holdAction('jump', false));
    this.sneakBtn = button('tc-sneak tc-text', 'Sneak', 'Sneak (toggle)', () => {
      this.sneak = !this.sneak;
      this.sneakBtn.classList.toggle('on', this.sneak);
      this.input.holdAction('sneak', this.sneak);
    });
    button('tc-inv', '▦', 'Inventory', () => this.input.tapAction('inventory'));
    button('tc-drop tc-text', 'Drop', 'Drop item', () => this.input.tapAction('drop'));
    button('tc-chat', '…', 'Chat', () => this.input.tapAction('chat'));
    button('tc-pause', 'II', 'Pause', () => this.input.tapAction('pause'));
    // fullscreen hides the browser's bars (and turns a phone sideways where
    // the browser lets a page do that); gone once fullscreen or where the
    // browser has no fullscreen (iPhone Safari)
    if (fullscreenSupported()) {
      // (on click, not touch-down: a touch only counts as the user's go-ahead
      // for fullscreen once the finger lifts)
      this.fsBtn = button('tc-fs', '⛶', 'Fullscreen', () => {});
      this.fsBtn.addEventListener('click', () => setFullscreen(true));
      const sync = () => this.fsBtn.classList.toggle('hidden', isFullscreen());
      document.addEventListener('fullscreenchange', sync, { signal: this.input.signal });
      sync();
    }
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    this.input.altInput = 'touch';
    this.root.classList.remove('hidden');
    this.hudEl.classList.add('touch');
    this.portraitHint();
  }

  // a phone held upright: the view is a narrow slot, so suggest turning it
  // (once per visit; portrait still works, the controls move up for it)
  portraitHint() {
    if (this._hinted || !this.game.running) return;
    this._hinted = true;
    if (window.innerHeight > window.innerWidth && Math.min(window.innerWidth, window.innerHeight) <= 600) {
      this.game.hud.toast('Turn your phone sideways', 'The world is much wider in landscape.', null, 6000);
      return;
    }
    // iPhone Safari has no fullscreen for pages; added to the Home Screen the
    // game opens without the browser's bars (said once per device)
    const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
    if (fullscreenSupported() || installed || !/iPhone|iPod/.test(navigator.userAgent)) return;
    try {
      if (localStorage.getItem('blockverse-a2hs-told')) return;
      localStorage.setItem('blockverse-a2hs-told', '1');
    } catch { return; }
    this.game.hud.toast('Play full screen', 'Tap Share, then Add to Home Screen, and open BlockVerse from there.', null, 9000);
  }

  disable() {
    this.enabled = false;
    this.input.altInput = null;
    this.root.classList.add('hidden');
    this.hudEl.classList.remove('touch');
    this.input.releaseVirtual();
    this.sneak = false;
    this.sneakBtn.classList.remove('on');
  }

  dispose() {
    clearTimeout(this.look?.timer);
    this.root.innerHTML = '';
    this.root.classList.add('hidden');
    this.hudEl.classList.remove('touch');
  }

  // ---- movement stick ----

  stickMove(e, stick) {
    const r = stick.getBoundingClientRect();
    const radius = r.width / 2;
    let x = (e.clientX - (r.left + radius)) / radius;
    let y = (e.clientY - (r.top + radius)) / radius;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    this.input.move.x = Math.abs(x) < 0.12 ? 0 : x;
    this.input.move.y = Math.abs(y) < 0.12 ? 0 : -y;
    // pushing the stick all the way forward sprints
    this.input.holdAction('sprint', y < -0.92);
    // the knob lives inside the zoomed HUD, so convert screen px to HUD px
    // (the touch HUD never zooms below 0.85, see #hud.touch in style.css)
    const k = (radius * 0.55) / Math.max(currentGuiScale(), 0.85);
    this.knob.style.transform = `translate(${x * k}px, ${y * k}px)`;
  }

  // ---- look / tap / hold ----

  lookStart(e) {
    e.preventDefault();
    if (this.look) return;   // one look finger at a time
    e.currentTarget.setPointerCapture(e.pointerId);
    const look = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), mining: false };
    // holding still starts mining (and hits a mob if one is under the crosshair)
    look.timer = setTimeout(() => {
      look.mining = true;
      this.input.holdButton(0, true);
      this.game.haptic?.(8);   // a tick under the finger: you're mining now, not looking
    }, HOLD_MS);
    this.look = look;
  }

  lookMove(e) {
    const look = this.look;
    if (!look || e.pointerId !== look.id) return;
    this.input.dx += (e.clientX - look.x) * LOOK_GAIN;
    this.input.dy += (e.clientY - look.y) * LOOK_GAIN;
    look.x = e.clientX;
    look.y = e.clientY;
    if (!look.mining && Math.hypot(look.x - look.sx, look.y - look.sy) > TAP_SLOP) clearTimeout(look.timer);
  }

  lookEnd(e, cancelled) {
    const look = this.look;
    if (!look || e.pointerId !== look.id) return;
    this.look = null;
    clearTimeout(look.timer);
    if (look.mining) {
      this.input.holdButton(0, false);
      return;
    }
    const still = Math.hypot(look.x - look.sx, look.y - look.sy) <= TAP_SLOP;
    if (!cancelled && still && !this.game.uiOpen && !this.game.player.dead) {
      // a tap hits a mob in reach, otherwise uses / places
      if (!this.game.attackMob()) this.input.clickButton(2);
    }
  }
}
