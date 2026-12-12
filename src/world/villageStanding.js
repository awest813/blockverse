// A village's opinion of you, and what it asks of you.
//
// Standing (per village, -100 to 100, starting at 0) goes up as you trade
// there, finish its requests and put down monsters about it, and down when
// you strike or kill its people. It shifts prices (a friend pays more and
// is charged less, by up to a quarter), colours how they greet you, and at
// -50 or below they won't trade with you at all. It drifts back toward 0 a
// point a day.
//
// Requests: two or three at a time, drawn mostly from what the village is
// short of (the jobs it hasn't got: a village with no shepherd wants wool,
// one with no cook wants cheese and butter), and now and then a call to
// clear the monsters about it. Each pays coins and standing (and some a
// rare thing besides), and lasts a few days. They're listed in any
// villager's trade window.
//
// On the village record: standing, standingAt (when the drift was last
// applied), ups {day, trade, hunt} (today's gains from trade and monsters,
// which are capped), requests [...], reqDay.

import { B } from '../blocks/blocks.js';
import { I } from '../items/itemIds.js';
import { worldClock } from '../core/clock.js';
import { DAY_LENGTH_SECONDS } from '../core/constants.js';
import { SELLS } from './market.js';

export const MIN = -100, MAX = 100;
export const SHUNNED = -50;     // at or below: no trade
const CAPS = { trade: 5, hunt: 10, gift: 6 };   // standing a day from trade, monsters and gifts
const KEEP_DAYS = 3;            // a request stands this many days
const MAX_REQUESTS = 3;

const today = () => Math.floor(worldClock.now / DAY_LENGTH_SECONDS);

// the record's standing, drifted toward 0 for the days gone by
export function standing(rec) {
  if (!Number.isFinite(rec.standing)) rec.standing = 0;
  rec.standing = Math.max(MIN, Math.min(MAX, rec.standing));
  const now = worldClock.now;
  if (Number.isFinite(rec.standingAt) && now > rec.standingAt) {
    const drift = (now - rec.standingAt) / DAY_LENGTH_SECONDS;
    rec.standing = rec.standing > 0 ? Math.max(0, rec.standing - drift) : Math.min(0, rec.standing + drift);
  }
  rec.standingAt = now;
  return rec.standing;
}

const LABELS = [[85, 'Hero'], [50, 'Friend'], [15, 'Welcome'], [-15, 'Stranger'], [SHUNNED + 1, 'Distrusted'], [MIN, 'Unwelcome']];
export const standingLabel = (s) => LABELS.find(([at]) => s >= at)[1];

// today's capped gains (trade, hunting)
function ups(rec) {
  const d = today();
  if (!rec.ups || typeof rec.ups !== 'object' || rec.ups.day !== d) rec.ups = { day: d, trade: 0, hunt: 0, gift: 0 };
  return rec.ups;
}

// Change the standing by d (capped kinds: 'trade', 'hunt'). Returns the
// change made; a word on the HUD when it crosses into another label.
export function shiftStanding(game, v, rec, d, kind = null) {
  const before = standing(rec);
  if (kind) {
    const u = ups(rec), cap = CAPS[kind] ?? 0;
    d = Math.max(0, Math.min(d, cap - (u[kind] ?? 0)));
    u[kind] = (u[kind] ?? 0) + d;
  }
  if (!d) return 0;
  rec.standing = Math.max(MIN, Math.min(MAX, before + d));
  const was = standingLabel(before), now = standingLabel(rec.standing);
  if (was !== now) {
    const say = {
      Hero: `The folk of ${v.name} sing your praises`,
      Friend: `${v.name} counts you a friend`,
      Welcome: `You're welcome in ${v.name}`,
      Stranger: `${v.name} is wary of you`,
      Distrusted: `${v.name} doesn't trust you`,
      Unwelcome: `${v.name} won't deal with you any more`,
    }[now];
    game.hud?.showLabel?.(say, d < 0);
  }
  return rec.standing - before;
}

// what each job is glad to be given (sneak and use a villager with one)
export const FAVOURITES = {
  farmer: [I.BREAD, I.GOLDEN_CARROT, I.APPLE], smith: [I.COAL, I.IRON_INGOT, I.GOLD_INGOT], cook: [I.CHEESE, I.BUTTER, I.HONEY_BOWL],
  librarian: [I.BOOK, I.PAPER, I.FEATHER], stablehand: [I.APPLE, I.GOLDEN_CARROT, I.SUGAR], shepherd: [B.WOOL, I.BREAD, I.STRING],
  butcher: [I.BEEF_COOKED, I.PORKCHOP_COOKED, I.COAL], beekeeper: [B.DANDELION, B.POPPY, B.CORNFLOWER, I.HONEYCOMB], fisher: [I.FISH_COOKED, I.STRING, I.BREAD],
  none: [I.BREAD, I.COOKIE, I.APPLE], child: [I.COOKIE, I.BERRIES, I.TOFFEE_APPLE, I.APPLE],
};

// price factors: what they pay you, and what they charge you
export const pays = (rec) => 1 + 0.15 * (standing(rec) / MAX);
export const charges = (rec) => 1 - 0.25 * (standing(rec) / MAX);
// a sale price in whole coins (never under one)
export const chargeOf = (rec, price) => Math.max(1, Math.round(price * charges(rec)));

// ---- requests ----

// what a village short of a job asks for: [item, how many]
const WANTS = {
  shepherd: [[B.WOOL, 12], [I.STRING, 8]],
  butcher: [[I.BEEF_RAW, 8], [I.PORKCHOP_RAW, 8], [I.LEATHER, 6]],
  cook: [[I.CHEESE, 3], [I.BUTTER, 4], [I.BREAD, 8]],
  beekeeper: [[I.HONEY_BOWL, 2], [I.HONEYCOMB, 6]],
  fisher: [[I.FISH_RAW, 8], [I.FISH_COOKED, 6]],
  smith: [[I.IRON_INGOT, 6], [I.COAL, 16]],
  farmer: [[I.WHEAT, 24], [I.CARROT, 16], [I.POTATO, 16]],
  stablehand: [[B.HAY_BALE, 6], [I.APPLE, 8]],
  librarian: [[I.BOOK, 3], [I.PAPER, 12]],
};
const ANY = [[I.EGG, 12], [I.MILK_BUCKET, 3], [B.TORCH, 16], [I.FEATHER, 10]];
const VALUE = new Map([[B.WOOL, 1], [I.STRING, 0.5], [I.FISH_RAW, 1.5], [I.FISH_COOKED, 2], [I.IRON_INGOT, 3], [I.COAL, 1],
  [B.HAY_BALE, 2], [I.APPLE, 1], [I.BOOK, 3], [I.PAPER, 0.5], [B.TORCH, 0.5], [I.BREAD, 1.5]]);
const BONUS = [I.GOLDEN_APPLE, I.DIAMOND, I.NAME_TAG, I.SADDLE, I.GOLDEN_CARROT];
const worth = (id) => SELLS.get(id) ?? VALUE.get(id) ?? 1;

const validRequest = (q) => q && typeof q === 'object' && (q.kind === 'bring' ? Number.isInteger(q.item) : q.kind === 'hunt')
  && Number.isInteger(q.n) && q.n > 0 && Number.isFinite(q.coins) && Number.isFinite(q.until);

function roll(rec, have) {
  const jobs = new Set(rec.residents.filter((r) => r.alive && !r.kid).map((r) => r.job));
  const pool = [];
  for (const [job, wants] of Object.entries(WANTS)) for (const w of wants) for (let k = jobs.has(job) ? 1 : 3; k > 0; k--) pool.push(w);
  for (const w of ANY) pool.push(w);
  const taken = new Set(have.map((q) => q.kind === 'hunt' ? 'hunt' : q.item));
  const d = today();
  // now and then: the monsters about the place
  if (!taken.has('hunt') && Math.random() < 0.3) {
    const n = 4 + Math.floor(Math.random() * 4);
    return { kind: 'hunt', n, got: 0, coins: n * 3, standing: 10, until: d + KEEP_DAYS, ...(Math.random() < 0.25 ? { bonus: BONUS[(Math.random() * BONUS.length) | 0] } : {}) };
  }
  const options = pool.filter(([id]) => !taken.has(id));
  if (!options.length) return null;
  const [item, n] = options[(Math.random() * options.length) | 0];
  return {
    kind: 'bring', item, n, coins: Math.max(2, Math.ceil(n * worth(item) * 1.5)), standing: 6 + Math.floor(Math.random() * 5),
    until: d + KEEP_DAYS, ...(Math.random() < 0.2 ? { bonus: BONUS[(Math.random() * BONUS.length) | 0] } : {}),
  };
}

// the village's requests now (old ones gone, new ones posted each morning)
export function requests(rec) {
  const d = today();
  let list = Array.isArray(rec.requests) ? rec.requests.filter(validRequest).filter((q) => q.until >= d) : [];
  if (rec.reqDay !== d) {
    rec.reqDay = d;
    for (let i = 0; list.length < MAX_REQUESTS && i < 6; i++) { const q = roll(rec, list); if (q) list.push(q); }
  }
  list = list.slice(0, MAX_REQUESTS);
  rec.requests = list;
  return list;
}

export const daysLeft = (q) => q.until - today() + 1;

// A monster put down by the player at (x, z): a village it's in counts it
// toward its standing and any call to clear monsters.
export function monsterSlain(game, v, rec) {
  shiftStanding(game, v, rec, 2, 'hunt');
  const q = requests(rec).find((r) => r.kind === 'hunt' && r.got < r.n);
  if (q) {
    q.got++;
    if (q.got === q.n) game.hud?.showLabel?.(`${v.name}'s monsters are cleared: tell them`);
  }
}
