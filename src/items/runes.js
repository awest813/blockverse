// Experience and runes.
//
// Experience: points for what you do the hard way (monsters and game
// you bring down, ore you dig, what you smelt, animals you breed, trades
// you make), counted up in levels. Each level costs a little more than
// the last. Dying costs you half of it.
//
// Runes: at an etching table, spend levels to cut a rune into a tool,
// weapon, bow or piece of armour. Each table offers three runes for what
// you hold; bookshelves around it (within two blocks) let it offer
// stronger ones. An item takes up to two different runes, each up to
// level III. A stack's runes are kept on it: {id, count, dur, runes: {keen: 2}}.

import { itemInfo } from './items.js';
import { mulberry32 } from '../core/rng.js';

// ---- experience ----
export const pointsToNext = (level) => 10 + 4 * level;
export const pointsForLevel = (level) => 10 * level + 2 * level * (level - 1);   // (the sum of pointsToNext below it)

export function levelOf(xp) {
  let level = 0;
  while (xp >= pointsForLevel(level + 1)) level++;
  const into = xp - pointsForLevel(level);
  return { level, into, need: pointsToNext(level), frac: into / pointsToNext(level) };
}

// ---- runes ----
const cls = (stack) => itemInfo(stack?.id)?.tool?.class;
const isWeapon = (s) => ['sword', 'spear', 'axe'].includes(cls(s));
const isDigger = (s) => ['pickaxe', 'axe', 'shovel', 'hoe'].includes(cls(s));
const durable = (s) => s?.dur !== undefined;
const isArmour = (s) => !!itemInfo(s?.id)?.armor;
const isBow = (s) => !!itemInfo(s?.id)?.bow;

export const RUNES = {
  keen: { name: 'Keen', fits: isWeapon, about: 'hits harder' },
  kindling: { name: 'Kindling', fits: (s) => ['sword', 'spear'].includes(cls(s)), about: 'sets what it hits alight' },
  swift: { name: 'Swift', fits: isDigger, about: 'digs faster' },
  bounty: { name: 'Bounty', fits: (s) => cls(s) === 'pickaxe', about: 'more from ore' },
  sturdy: { name: 'Sturdy', fits: (s) => durable(s) && (isWeapon(s) || isDigger(s) || isArmour(s) || isBow(s) || cls(s) === 'shears' || cls(s) === 'rod'), about: 'wears more slowly' },
  warding: { name: 'Warding', fits: isArmour, about: 'turns blows' },
  lightstep: { name: 'Lightstep', fits: (s) => itemInfo(s?.id)?.armor?.slot === 3, about: 'softens falls' },
  power: { name: 'Power', fits: isBow, about: 'arrows hit harder' },
};
export const MAX_TIER = 3, MAX_RUNES = 2;
const NUMERALS = ['', 'I', 'II', 'III'];

export const runeLevel = (stack, key) => (stack?.runes && Number.isInteger(stack.runes[key]) ? Math.min(MAX_TIER, Math.max(0, stack.runes[key])) : 0);
export const runeLabel = (key, tier) => `${RUNES[key]?.name ?? key} ${NUMERALS[tier] ?? tier}`;
export const runesOf = (stack) => Object.entries(stack?.runes ?? {}).filter(([k, t]) => RUNES[k] && Number.isInteger(t) && t > 0);
export const canEtch = (stack) => !!stack && stack.count === 1 && Object.values(RUNES).some((r) => r.fits(stack));

// level cost of cutting a rune of this tier
export const etchCost = (tier) => [0, 3, 7, 12][tier];
// how strong a table's runes can be: bookshelves round it raise it
export const tableTier = (shelves) => (shelves >= 10 ? 3 : shelves >= 4 ? 2 : 1);

// The table's three offers for a stack: runes it fits that it hasn't
// maxed (and room for a new one), each at a tier the table can cut. The
// same each time you look, until you etch something (seed is the player's).
export function offersFor(stack, shelves, seed) {
  if (!canEtch(stack)) return [];
  const have = runesOf(stack);
  const top = tableTier(shelves);
  const pool = Object.keys(RUNES).filter((k) => RUNES[k].fits(stack)
    && runeLevel(stack, k) < top
    && (runeLevel(stack, k) > 0 || have.length < MAX_RUNES));
  const rng = mulberry32((seed ^ (stack.id * 2654435761)) >>> 0);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 3).map((key, i) => {
    // the first offer is the cheapest step up; the others may reach
    // further (the third as far as two steps) when the table allows
    const from = runeLevel(stack, key);
    const tier = Math.min(top, from + 1 + Math.floor(rng() * (i + 1)));
    return { key, tier, cost: etchCost(tier) - etchCost(from) };
  });
}

// two items mended into one keep the runes of both (the stronger of each;
// the two strongest if that's more than an item takes), or none: undefined
export function mergeRunes(a, b) {
  const all = {};
  for (const [k, t] of [...runesOf(a), ...runesOf(b)]) all[k] = Math.max(all[k] ?? 0, Math.min(MAX_TIER, t));
  const keep = Object.entries(all).sort((p, q) => q[1] - p[1]).slice(0, MAX_RUNES);
  return keep.length ? Object.fromEntries(keep) : undefined;
}

export function etch(stack, offer) {
  stack.runes = { ...(stack.runes ?? {}), [offer.key]: offer.tier };
}

// ---- what the runes do (read by the game where each applies) ----
export const keenBonus = (stack) => 1.25 * runeLevel(stack, 'keen');
export const swiftMult = (stack) => 1 + 0.35 * runeLevel(stack, 'swift');
export const kindlingTime = (stack) => 2 * runeLevel(stack, 'kindling');
export const powerMult = (stack) => 1 + 0.25 * runeLevel(stack, 'power');
// a Sturdy item skips a use's wear: I a third of the time, III over half
export const sturdySkips = (stack, rng = Math.random) => rng() < runeLevel(stack, 'sturdy') / (runeLevel(stack, 'sturdy') + 2);
// Bounty: a chance per level of one more of what an ore drops
export const bountyExtra = (stack, rng = Math.random) => (rng() < 0.3 * runeLevel(stack, 'bounty') ? 1 : 0);
// Warding on worn armour: 3% less harm a level a piece (up to 36%)
export const wardingCut = (armor) => Math.min(0.36, 0.03 * armor.reduce((n, s) => n + runeLevel(s, 'warding'), 0));
// Lightstep boots: a quarter off a fall a level
export const lightstepCut = (boots) => 0.25 * runeLevel(boots, 'lightstep');
