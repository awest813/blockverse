// HUD: hotbar, health / hunger / air bars, held-item label, debug overlay,
// and the "click to play" prompt shown while the pointer isn't locked.

import { levelOf, runesOf } from '../items/runes.js';
import { itemInfo } from '../items/items.js';
import { GAMEMODE_CREATIVE } from '../core/constants.js';
import { HUD_ICONS } from './icons.js';
import { I as I_ITEMS } from '../items/itemIds.js';

export function durabilityColor(frac) {
  return frac > 0.5 ? '#4caf50' : frac > 0.2 ? '#ffb300' : '#e53935';
}

// Fill a slot element with a stack's icon, count and durability bar.
// Shared by the hotbar and every container window.
export function fillSlot(el, stack, atlas) {
  el.innerHTML = '';
  el.classList.toggle('etched', runesOf(stack).length > 0);   // (a faint shimmer on a runed item)
  if (!stack) return;
  const img = document.createElement('img');
  img.src = atlas.icon(stack.id);
  img.draggable = false;
  img.alt = '';
  el.appendChild(img);
  if (stack.count > 1) {
    const c = document.createElement('span');
    c.className = 'count';
    c.textContent = stack.count;
    el.appendChild(c);
  }
  if (stack.dur !== undefined) {
    const info = itemInfo(stack.id);
    const max = info?.tool?.durability ?? info?.armor?.durability ?? info?.bow?.durability;
    if (max && stack.dur < max) {
      const bar = document.createElement('div');
      bar.className = 'durability';
      const fill = document.createElement('div');
      const frac = stack.dur / max;
      fill.style.width = `${Math.round(frac * 100)}%`;
      fill.style.background = durabilityColor(frac);
      bar.appendChild(fill);
      el.appendChild(bar);
    }
  }
}

export class Hud {
  constructor(atlas, player) {
    this.atlas = atlas;
    this.player = player;
    this.root = document.getElementById('hud');
    this.hotbarEl = document.getElementById('hotbar');
    this.healthEl = document.getElementById('health-bar');
    this.xpEl = document.getElementById('xp-bar');
    this.hungerEl = document.getElementById('hunger-bar');
    this.airEl = document.getElementById('air-bar');
    this.armorEl = document.getElementById('armor-bar');
    this.effectsEl = document.getElementById('effects');
    this.labelEl = document.getElementById('held-item-label');
    this.debugEl = document.getElementById('debug-overlay');
    this.promptEl = document.getElementById('click-to-play');
    this.fpsEl = document.getElementById('fps-counter');
    this.saveEl = document.getElementById('save-indicator');
    this.bossEl = document.getElementById('boss-bar');
    this.toastsEl = document.getElementById('toasts');
    this.toastsEl.innerHTML = '';
    this.invHintEl = document.getElementById('inventory-hint');
    this.invHintEl.classList.add('hidden');
    document.getElementById('sleep-fade').classList.remove('on');
    this.vignetteEl = document.getElementById('vignette');
    // drop the flash class afterwards so the low-health pulse can resume
    this.vignetteEl.onanimationend = (e) => {
      if (e.animationName === 'hurt-flash') this.vignetteEl.classList.remove('hit');
    };
    this._labelTimer = null;
    this._lastSelected = -1;
    this._statsKey = '';

    this.slots = [];
    this.hotbarEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const el = document.createElement('div');
      el.className = 'slot';
      this.hotbarEl.appendChild(el);
      this.slots.push(el);
    }

    // remember counts so pickups can flash the slot that grew
    this._counts = new Array(9).fill(0);
    player.events.addEventListener('inventory', (e) => {
      if (e.detail?.loaded) this._primed = false;   // (a save just loaded: nothing was picked up)
      this.renderHotbar();
    });
    this.renderHotbar();
    this.renderStats();
  }

  show() { this.root.classList.remove('hidden'); }
  hide() {
    this.root.classList.add('hidden');
    this.root.classList.remove('bare');
    this.setPrompt(false);
  }

  setPrompt(visible) {
    this.promptEl.classList.toggle('hidden', !visible);
  }

  renderHotbar() {
    const p = this.player;
    for (let i = 0; i < 9; i++) {
      const el = this.slots[i];
      el.classList.toggle('selected', i === p.selected);
      const s = p.inventory[i];
      fillSlot(el, s, this.atlas);
      const count = s?.count ?? 0;
      if (this._primed && count > this._counts[i]) {
        el.classList.remove('bump');
        void el.offsetWidth;   // restart the animation
        el.classList.add('bump');
      }
      this._counts[i] = count;
    }
    this._primed = true;
    if (p.selected !== this._lastSelected) {
      this._lastSelected = p.selected;
      this.showLabel();
    }
  }

  // a brief "Saving…" in the corner (held for at least a moment so it can be read)
  showSaving(promise) {
    if (!this.saveEl) return;
    this.saveEl.classList.add('on');
    const t0 = performance.now();
    const off = () => setTimeout(() => this.saveEl.classList.remove('on'), Math.max(0, 600 - (performance.now() - t0)));
    promise.then(off, off);
  }

  // a boss's name and health across the top of the screen (null hides it);
  // only touches the DOM when something changed
  setBoss(boss) {
    if (!this.bossEl) return;
    const key = boss ? `${boss.boss.name}|${Math.max(0, Math.ceil(boss.health))}|${boss.maxHealth}` : '';
    if (key === this._bossKey) return;
    this._bossKey = key;
    this.bossEl.classList.toggle('hidden', !boss);
    if (!boss) return;
    this.bossEl.querySelector('.boss-name').textContent = boss.boss.name;
    this.bossEl.querySelector('.boss-fill').style.width = `${Math.max(0, boss.health / boss.maxHealth) * 100}%`;
    this.bossEl.setAttribute('aria-label', `${boss.boss.name}: ${Math.max(0, Math.ceil(boss.health))} of ${boss.maxHealth} health`);
  }

  // text defaults to the held item's name
  // the inspect card under the crosshair ({title, lines} or null to hide)
  setInspect(card) {
    this.inspectEl ??= document.getElementById('inspect-card');
    const el = this.inspectEl;
    if (!el) return;
    const key = card ? card.title + '|' + card.lines.join('|') : '';
    if (key === this._inspectKey) return;
    this._inspectKey = key;
    el.classList.toggle('hidden', !card);
    if (!card) return;
    el.textContent = '';
    const t = document.createElement('div');
    t.className = 'title';
    t.textContent = card.title;
    el.appendChild(t);
    for (const line of card.lines) { const d = document.createElement('div'); d.textContent = line; el.appendChild(d); }
  }

  // a steady line above the held item's name: what a compass or clock in
  // hand says (null hides it)
  setReadout(text) {
    if (!this.readoutEl) {
      this.readoutEl = document.createElement('div');
      this.readoutEl.id = 'tool-readout';
      this.readoutEl.setAttribute('aria-live', 'off');
      this.labelEl.parentNode.appendChild(this.readoutEl);
    }
    if (this.readoutEl.textContent !== (text ?? '')) this.readoutEl.textContent = text ?? '';
    this.readoutEl.classList.toggle('hidden', !text);
  }

  showLabel(text = null, warn = false) {
    const s = this.player.heldStack();
    this.labelEl.textContent = text ?? (s ? itemInfo(s.id)?.display ?? '' : '');
    this.labelEl.classList.toggle('warn', warn);
    this.labelEl.style.opacity = '1';
    clearTimeout(this._labelTimer);
    this._labelTimer = setTimeout(() => { this.labelEl.style.opacity = '0'; }, 1600);
  }

  // what's on you for now: a hot meal's warmth, venom, with the time left
  renderEffects() {
    const p = this.player;
    const fx = p.mode === GAMEMODE_CREATIVE || p.dead ? [] : [
      p.warmTime > 0 && ['warm', 'Warm', p.warmTime],
      p.poisonTime > 0 && ['poison', 'Poisoned', p.poisonTime],
    ].filter(Boolean);
    const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;   // whole seconds
    const key = fx.map(([k, , s]) => `${k}${Math.ceil(s)}`).join('|');
    if (key === this._fxKey) return;
    this._fxKey = key;
    this.effectsEl.replaceChildren(...fx.map(([kind, label, secs]) => {
      const chip = document.createElement('div');
      chip.className = `effect effect-${kind}`;
      const img = document.createElement('img');
      img.src = kind === 'warm' ? this.atlas.icon(I_ITEMS.BEEF_STEW) : HUD_ICONS.poisonFull;
      img.alt = '';
      chip.append(img, `${label} ${clock(Math.ceil(secs))}`);
      if (secs < 10 && kind === 'warm') chip.classList.add('ending');
      return chip;
    }));
  }

  // experience: the bar fills toward the next level (not in creative)
  renderXp() {
    const p = this.player, el = this.xpEl;
    if (!el) return;
    const { level, frac } = levelOf(p.xp);
    const key = p.mode === GAMEMODE_CREATIVE ? 'c' : `${level}|${Math.round(frac * 200)}`;
    if (key === this._xpKey) return;
    this._xpKey = key;
    el.classList.toggle('hidden', p.mode === GAMEMODE_CREATIVE);
    el.firstElementChild.style.width = `${(frac * 100).toFixed(1)}%`;
    el.lastElementChild.textContent = level > 0 ? level : '';
    el.title = `Experience: level ${level}, ${Math.round(frac * 100)}% to the next`;
  }

  renderStats() {
    const p = this.player;
    this.renderEffects();
    this.renderXp();
    const creative = p.mode === GAMEMODE_CREATIVE;
    // called several times a second; only touch the DOM when something changed
    const armor = p.armorPoints();
    const poisoned = p.poisonTime > 0;
    const key = creative ? 'c' : `${p.health}|${p.hunger}|${p.air}|${armor}|${poisoned}`;
    if (key === this._statsKey) return;
    this._statsKey = key;

    this.healthEl.innerHTML = '';
    this.hungerEl.innerHTML = '';
    this.airEl.innerHTML = '';
    this.armorEl.innerHTML = '';
    if (creative) { this.setLowHealth(false); return; }

    const icon = (src) => {
      const el = document.createElement('img');
      el.className = 'stat-icon';
      el.src = src;
      el.alt = '';
      el.draggable = false;
      return el;
    };
    const I = HUD_ICONS;

    for (let i = 0; i < 10; i++) {
      const v = p.health - i * 2;
      // poisoned hearts go green until it wears off (or milk cures it)
      this.healthEl.appendChild(icon(v >= 2 ? (poisoned ? I.poisonFull : I.heartFull) : v >= 1 ? (poisoned ? I.poisonHalf : I.heartHalf) : I.heartEmpty));
    }
    this.healthEl.classList.toggle('low', p.health <= 4);
    this.setLowHealth(p.health <= 4);

    // armour bar only appears once something is worn
    if (armor > 0) {
      for (let i = 0; i < 10; i++) {
        const v = armor - i * 2;
        this.armorEl.appendChild(icon(v >= 2 ? I.armorFull : v >= 1 ? I.armorHalf : I.armorEmpty));
      }
    }

    // hunger drains from the left, like the bar it mirrors
    for (let i = 9; i >= 0; i--) {
      const v = p.hunger - i * 2;
      this.hungerEl.appendChild(icon(v >= 2 ? I.foodFull : v >= 1 ? I.foodHalf : I.foodEmpty));
    }
    // too hungry to sprint or heal: the bar jitters
    this.hungerEl.classList.toggle('low', p.hunger <= 6);

    if (p.air < 20) {
      for (let i = 9; i >= 0; i--) {
        const bub = icon(I.bubble);
        bub.style.visibility = p.air - i * 2 >= 1 ? 'visible' : 'hidden';
        this.airEl.appendChild(bub);
      }
    }
  }

  // red edge flash when hurt
  flashDamage() {
    const v = this.vignetteEl;
    v.classList.remove('hit');
    void v.offsetWidth;
    v.classList.add('hit');
  }

  setBowCharge(f) {
    const el = document.getElementById('bow-charge');
    el.classList.toggle('hidden', f <= 0);
    el.firstChild.style.width = `${Math.round(f * 100)}%`;
    el.classList.toggle('full', f >= 1);
  }

  sleepFade(on) {
    document.getElementById('sleep-fade').classList.toggle('on', on);
  }

  setLowHealth(on) {
    this.vignetteEl.classList.toggle('low', on);
  }

  // pop-up card (top right) for tips and milestones
  toast(title, text, iconId = null, ms = 9000) {
    const el = document.createElement('div');
    el.className = 'toast';
    if (iconId) {
      const img = document.createElement('img');
      img.src = this.atlas.icon(iconId);
      img.alt = '';
      el.appendChild(img);
    }
    const body = document.createElement('div');
    const t = document.createElement('div');
    t.className = 'toast-title';
    t.textContent = title;
    body.appendChild(t);
    if (text) {
      const d = document.createElement('div');
      d.className = 'toast-text';
      d.textContent = text;
      body.appendChild(d);
    }
    el.appendChild(body);
    this.toastsEl.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 400);
  }

  toastBusy() {
    return this.toastsEl.childElementCount > 0;
  }

  // "E  Inventory & crafting" chip beside the hotbar until the player has found it
  setInventoryHint(label) {
    this.invHintEl.classList.toggle('hidden', !label);
    this.root.classList.toggle('inv-hint-on', !!label);   // also pulses the touch ▦ button
    if (!label || this.invHintEl.dataset.label === label) return;
    this.invHintEl.dataset.label = label;
    const kbd = document.createElement('kbd');
    kbd.textContent = label;
    this.invHintEl.replaceChildren(kbd, ' Inventory & crafting');
  }

  // the corner readout: frames a second and/or where you are and which way
  // you face
  showFps(fps, coords = false) {
    this.fpsOn = fps; this.coordsOn = coords;
    this.fpsEl.classList.toggle('hidden', !fps && !coords);
  }

  setFps(fps, p) {
    const parts = [];
    if (this.fpsOn) parts.push(`${fps} FPS`);
    if (this.coordsOn && p) {
      const yaw = ((p.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const facing = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'][Math.round(yaw / (Math.PI / 4)) % 8];
      parts.push(`${Math.floor(p.x)} ${Math.floor(p.y)} ${Math.floor(p.z)} ${facing}`);
    }
    const text = parts.join('  ');
    if (this.fpsEl.textContent !== text) this.fpsEl.textContent = text;
  }

  setDebug(text) {
    this.debugEl.textContent = text;
  }

  toggleDebug() {
    const on = this.debugEl.classList.toggle('hidden') === false;
    this.root.classList.toggle('debug-on', on);
  }

  // F1: hide everything but chat, for screenshots
  toggleHidden() {
    this.root.classList.toggle('bare');
  }
}
