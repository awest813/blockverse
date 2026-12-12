// The etching table's panel: the item in your hand, the three runes this
// table offers for it, and what each costs in levels (items/runes.js).

import { B } from '../blocks/blocks.js';
import { itemInfo } from '../items/items.js';
import { GAMEMODE_CREATIVE } from '../core/constants.js';
import { RUNES, canEtch, etch, levelOf, offersFor, runeLabel, runesOf, tableTier } from '../items/runes.js';
import { fillSlot } from './hud.js';

const SHELF_REACH = 2;

// bookshelves round a table (within two blocks, at its height or one up)
export function shelvesAround(world, x, y, z) {
  let n = 0;
  for (let dy = 0; dy <= 1; dy++) {
    for (let dx = -SHELF_REACH; dx <= SHELF_REACH; dx++) {
      for (let dz = -SHELF_REACH; dz <= SHELF_REACH; dz++) {
        if ((dx || dz) && world.getBlockW(x + dx, y + dy, z + dz) === B.BOOKSHELF) n++;
      }
    }
  }
  return n;
}

export class EtchPanel {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('ui-root');
    this.pos = null;
  }

  isOpen() { return !!this.pos; }

  open(t) {
    const g = this.game;
    this.pos = { x: t.x, y: t.y, z: t.z };
    g.setUiOpen(true);
    this.render();
  }

  render() {
    const g = this.game, p = g.player, { x, y, z } = this.pos;
    const held = p.heldStack();
    const shelves = shelvesAround(g.world, x, y, z);
    const creative = p.mode === GAMEMODE_CREATIVE;
    const { level } = levelOf(p.xp);
    this.root.innerHTML = '';
    const screen = document.createElement('div');
    screen.className = 'screen dim container-screen';
    const box = document.createElement('div');
    box.className = 'etch-panel';
    const h = document.createElement('h2');
    h.textContent = 'Etching Table';
    box.appendChild(h);

    // the item in hand
    const row = document.createElement('div');
    row.className = 'etch-item';
    const slot = document.createElement('div');
    slot.className = 'slot';
    fillSlot(slot, held, g.atlas);
    const about = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'etch-name';
    name.textContent = held ? itemInfo(held.id)?.display ?? '?' : 'Nothing in your hand';
    about.appendChild(name);
    const cut = runesOf(held);
    const sub = document.createElement('div');
    sub.className = 'etch-sub';
    sub.textContent = cut.length ? cut.map(([k, t]) => runeLabel(k, t)).join(', ') : canEtch(held) ? 'No runes yet' : 'Hold a tool, weapon, bow or piece of armour to etch it';
    about.appendChild(sub);
    row.append(slot, about);
    box.appendChild(row);

    // the offers
    const offers = offersFor(held, shelves, p.etchSeed);
    const list = document.createElement('div');
    list.className = 'etch-offers';
    for (const o of offers) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn etch-offer';
      const afford = creative || level >= o.cost;
      b.disabled = !afford;
      const label = document.createElement('span');
      label.textContent = `${runeLabel(o.key, o.tier)}: ${RUNES[o.key].about}`;
      const cost = document.createElement('span');
      cost.className = 'etch-cost';
      cost.textContent = creative ? 'free' : `${o.cost} level${o.cost === 1 ? '' : 's'}`;
      b.append(label, cost);
      b.addEventListener('click', () => this.etch(o));
      list.appendChild(b);
    }
    if (canEtch(held) && !offers.length) {
      const none = document.createElement('div');
      none.className = 'etch-sub';
      none.textContent = tableTier(shelves) < 3 ? 'Nothing more this table can cut: bookshelves round it make it stronger' : 'It bears all the runes it can';
      list.appendChild(none);
    }
    box.appendChild(list);

    const foot = document.createElement('div');
    foot.className = 'etch-sub';
    const next = tableTier(shelves) === 1 ? ' (4 for level II runes)' : tableTier(shelves) === 2 ? ' (10 for level III)' : '';
    foot.textContent = `Your level: ${level}${creative ? ' (creative)' : ''} · Bookshelves nearby: ${shelves}${next}`;
    box.appendChild(foot);

    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'btn small primary';
    done.textContent = 'Done';
    done.addEventListener('click', () => this.close());
    box.appendChild(done);
    screen.appendChild(box);
    this.root.appendChild(screen);
  }

  etch(o) {
    const g = this.game, p = g.player, held = p.heldStack();
    if (!this.pos || g.world.getBlockW(this.pos.x, this.pos.y, this.pos.z) !== B.ETCHING_TABLE) { this.close(); return; }
    // (offered again now: what's in hand, or the level, may have changed)
    const shelves = shelvesAround(g.world, this.pos.x, this.pos.y, this.pos.z);
    const ok = offersFor(held, shelves, p.etchSeed).find((q) => q.key === o.key && q.tier === o.tier);
    if (!ok) { this.render(); return; }
    if (p.mode !== GAMEMODE_CREATIVE && !p.spendLevels(ok.cost)) { this.render(); return; }
    etch(held, ok);
    p.etchSeed = (Math.random() * 2 ** 31) | 0;   // a fresh set of offers next time
    p.events.dispatchEvent(new CustomEvent('inventory'));
    g.sfx?.play('etch');
    g.sparks(this.pos.x + 0.5, this.pos.y + 1.2, this.pos.z + 0.5, 0xb48cff, 14);
    g.hud.showLabel(`${itemInfo(held.id)?.display}: ${runeLabel(ok.key, ok.tier)}`);
    this.render();
  }

  close() {
    if (!this.pos) return;
    this.pos = null;
    this.root.innerHTML = '';
    this.game.setUiOpen(false);
    this.game.input.requestLock();
  }
}
