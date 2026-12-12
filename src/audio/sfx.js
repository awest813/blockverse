// Procedurally synthesized sound effects (WebAudio). No audio files —
// every sound is generated from noise bursts and oscillators.

// which volume slider each sound answers to
const CATEGORY = {
  hit: 'blocks', break: 'blocks', place: 'blocks', step: 'blocks', splash: 'blocks', explode: 'blocks', fuse: 'blocks',
  door: 'blocks', chest: 'blocks', pusher: 'blocks', sizzle: 'blocks', crackle: 'blocks', lavapop: 'blocks', drone: 'blocks', cricket: 'blocks',
  arrowhit: 'blocks', gloop: 'blocks', ignite: 'blocks', shear: 'blocks', crit: 'blocks', weak: 'blocks', sweep: 'blocks',
  simmer: 'blocks', ladle: 'blocks', wind: 'blocks', creak: 'blocks', rain: 'blocks', fizz: 'blocks',
  portalhum: 'blocks', portallight: 'blocks', portalout: 'blocks', portalgo: 'blocks',
  zombie: 'mobs', skeleton: 'mobs', spider: 'mobs', mobhurt: 'mobs', mobdeath: 'mobs', shoot: 'mobs', spawner: 'mobs',
  roar: 'mobs', pig: 'mobs', cow: 'mobs', sheep: 'mobs', chicken: 'mobs', dog: 'mobs', cat: 'mobs', dolphin: 'mobs', whale: 'mobs',
  goat: 'mobs', duck: 'mobs', horse: 'mobs', hoof: 'mobs', panda: 'mobs', sloth: 'mobs', capybara: 'mobs', polarbear: 'mobs',
  camel: 'mobs', seagull: 'mobs', pelican: 'mobs', scorpion: 'mobs', crab: 'mobs', bogtoad: 'mobs', tortoise: 'mobs',
  clang: 'mobs', shieldbreak: 'mobs', fireball: 'mobs', drake: 'mobs', wisp: 'mobs', boar: 'mobs', slagbrute: 'mobs', moth: 'mobs', deer: 'mobs', shade: 'mobs', hare: 'mobs', owl: 'mobs', heron: 'mobs', dragon: 'mobs', wingbeat: 'mobs', breath: 'mobs',
};
// how far away a positioned sound can still be heard (blocks)
const RANGE = { dragon: 96, wingbeat: 48, breath: 32, portalhum: 12, creak: 24, simmer: 8, seagull: 32, roar: 40, explode: 64, fuse: 20, crackle: 10, lavapop: 12, cricket: 20, arrowhit: 16 };
const RANGE_BY_CATEGORY = { mobs: 20, blocks: 24, ui: 24 };
// at most N copies of a sound per window (seconds): a pile of pickups or a
// sweep through a crowd shouldn't become one deafening burst
const LIMITS = { pickup: [2, 0.06], mobhurt: [3, 0.1], mobdeath: [3, 0.1], explode: [2, 0.12], hit: [3, 0.05], step: [2, 0.08], splash: [2, 0.1], arrowhit: [3, 0.06], swim: [1, 0.2],
  crackle: [2, 0.3], lavapop: [2, 0.3], simmer: [1, 0.4], xp: [2, 0.05] };

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.5;
    this._noiseBuf = null;
    this.listener = null;    // {x, y, z, yaw} for distance + panning
    this._recent = new Map();
    // browsers start audio suspended until a user gesture: unlock on any input
    const unlock = () => this.resume();
    for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { passive: true });
    // a background tab goes quiet
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      if (document.hidden) {
        // fade out first (an abrupt suspend clicks), then sleep
        this.master?.gain.setTargetAtTime(0.0001, t, 0.012);
        setTimeout(() => { if (document.hidden) this.ctx.suspend(); }, 80);
      } else {
        this.ctx.resume();
        this.master?.gain.cancelScheduledValues(t);
        this.master?.gain.setTargetAtTime(this.volume, t, 0.02);
      }
    });
  }

  ensure() {
    if (this.ctx) return true;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      // everything passes a low-pass filter that closes up underwater...
      this.muffle = this.ctx.createBiquadFilter();
      this.muffle.type = 'lowpass';
      this.muffle.frequency.value = 20000;
      // ...and a limiter, so a chain of explosions can't clip
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -14;
      this.limiter.knee.value = 6;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.15;
      const out = this.ctx.createGain();
      out.gain.value = 0.9;
      this.master.connect(this.muffle).connect(this.limiter).connect(out).connect(this.ctx.destination);
      // caves echo: a send from the master through a short damped feedback
      // delay, faded in underground (setCave)
      this.caveSend = this.ctx.createGain();
      this.caveSend.gain.value = 0;
      const delay = this.ctx.createDelay(1);
      delay.delayTime.value = 0.11;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.42;
      const damp = this.ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 1800;
      this.master.connect(this.caveSend).connect(delay).connect(damp).connect(fb).connect(delay);
      damp.connect(this.muffle);
      // music has its own volume, and skips the underwater muffle
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.volume * (this.musicVolume ?? 0.5);
      this.musicGain.connect(this.limiter);
      // 1s of white noise, reused by every noise-based effect
      const len = this.ctx.sampleRate;
      this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this._noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch {
      return false;
    }
  }

  resume() {
    if (document.hidden || !this.ensure()) return;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') this.ctx.resume();
  }

  get running() { return this.ctx?.state === 'running'; }

  setListener(x, y, z, yaw) {
    this.listener = { x, y, z, yaw };
  }

  // Underwater: muffle everything and add a low, rolling hum.
  setUnderwater(on) {
    if (on === !!this._under || !this.ctx) return;
    this._under = on;
    const t = this.ctx.currentTime;
    this.muffle.frequency.cancelScheduledValues(t);
    this.muffle.frequency.setTargetAtTime(on ? 650 : 20000, t, 0.08);
    if (on) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      src.loop = true;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.4);
      src.connect(lp).connect(g).connect(this.master);
      src.start();
      this._hum = { src, g };
    } else if (this._hum) {
      const { src, g } = this._hum;
      g.gain.setTargetAtTime(0, t, 0.1);
      src.stop(t + 0.6);
      this._hum = null;
    }
  }

  // per-category mix: {blockVolume, mobVolume, uiVolume}
  setMix(s) {
    this.mix = { blocks: s.blockVolume ?? 1, mobs: s.mobVolume ?? 1, ui: s.uiVolume ?? 1 };
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);   // no click
    this.setMusicVolume(this.musicVolume ?? 0.5);
  }

  setMusicVolume(v) {
    this.musicVolume = v;
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(this.volume * v, this.ctx.currentTime, 0.05);
  }

  // where music is mixed in (null until audio has started)
  musicBus() { return this.ensure() ? this.musicGain : null; }

  // 0 = open air, 1 = deep underground: how much the cave echo comes through
  setCave(amount) {
    if (!this.ctx || Math.abs(amount - (this._cave ?? 0)) < 0.02) return;
    this._cave = amount;
    this.caveSend.gain.setTargetAtTime(amount * 0.38, this.ctx.currentTime, 0.6);
  }

  // Filtered noise burst: the workhorse for digging/steps. Every voice goes to
  // the current play()'s output (panned or not), this._when seconds from now.
  noise({ freq = 800, q = 1, dur = 0.1, gain = 0.5, type = 'bandpass', pitchDrop = 0 }) {
    if (!this.running) return;
    const t = this.ctx.currentTime + (this._when ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    if (pitchDrop) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freq - pitchDrop), t + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    this.envelope(g, gain * (this._k ?? 1), t, dur);
    src.connect(filter).connect(g).connect(this._out ?? this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.02);
  }

  tone({ freq = 440, endFreq = null, dur = 0.15, gain = 0.25, type = 'square', hold = 0 }) {
    if (!this.running) return;
    const t = this.ctx.currentTime + (this._when ?? 0);
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    const g = this.ctx.createGain();
    this.envelope(g, gain * (this._k ?? 1), t, dur, hold);
    let node = osc;
    // buzzy waves get their harshest overtones shaved off
    if (type === 'square' || type === 'sawtooth') {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = Math.min(12000, Math.max(freq, endFreq ?? 0) * 4);
      node = osc.connect(lp);
    }
    node.connect(g).connect(this._out ?? this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // a 4ms fade-in (no click), then the usual exponential decay; `hold`
  // (a fraction of dur) sustains it first, so a moo is a moo, not a pluck
  envelope(g, peak, t, dur, hold = 0) {
    const p = Math.max(0.0002, peak);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p, t + 0.004);
    if (hold > 0) g.gain.setValueAtTime(p, t + Math.max(0.005, dur * hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.01, dur));
  }

  // Per-material noise colors for block sounds.
  materialParams(block) {
    switch (block) {
      case 'stone': return { freq: 520, q: 0.8, type: 'bandpass' };
      case 'dirt': return { freq: 300, q: 0.6, type: 'lowpass' };
      case 'sand': return { freq: 900, q: 0.4, type: 'highpass' };
      case 'wood': return { freq: 380, q: 2.2, type: 'bandpass' };
      case 'leaf': return { freq: 1600, q: 0.5, type: 'highpass' };
      case 'glass': return { freq: 2400, q: 3, type: 'bandpass' };
      case 'cloth': return { freq: 500, q: 0.3, type: 'lowpass' };
      default: return { freq: 600, q: 1, type: 'bandpass' };
    }
  }

  // opts: {vol, block, pos: {x, y, z}, pan, cause, open}
  play(name, opts = {}) {
    const cat = CATEGORY[name] ?? 'ui';
    let k = (this.mix?.[cat] ?? 1) * (opts.vol ?? 1);
    if (k <= 0 || this.volume <= 0 || !this.running) return;   // muted: build nothing
    // positioned sounds fade with distance and pan left/right (out of earshot
    // first: a far-off sound mustn't use up a nearby one's turn below)
    let pan = opts.pan ?? 0;
    const L = this.listener;
    if (opts.pos && L) {
      const dx = opts.pos.x - L.x, dy = (opts.pos.y ?? L.y) - L.y, dz = opts.pos.z - L.z;
      const d = Math.hypot(dx, dy, dz);
      const range = RANGE[name] ?? RANGE_BY_CATEGORY[cat];
      if (d >= range) return;
      k *= (1 - d / range) ** 2;
      // the listener's right-hand vector is (cos yaw, -sin yaw) for a -z forward
      const hd = Math.hypot(dx, dz);
      if (hd > 0.5) pan = ((dx * Math.cos(L.yaw) - dz * Math.sin(L.yaw)) / hd) * 0.8 * (this._under ? 0.5 : 1);
    }
    // too many of the same sound right now?
    const [max, win] = LIMITS[name] ?? [6, 0.05];
    const now = this.ctx.currentTime;
    const times = (this._recent.get(name) ?? []).filter((t) => now - t < win);
    if (times.length >= max) return;
    times.push(now);
    this._recent.set(name, times);
    let out = this.master;
    if (pan && this.ctx.createStereoPanner) {
      out = this.ctx.createStereoPanner();
      out.pan.value = Math.max(-1, Math.min(1, pan));
      out.connect(this.master);
      setTimeout(() => out.disconnect(), 4000);   // after the voices have finished
    }
    this._k = k;
    this._out = out;
    this._when = 0;
    try { this.playRaw(name, opts); } finally { this._k = 1; this._out = null; this._when = 0; }
  }

  // part of a sound a moment later, scheduled on the audio clock
  later(fn, ms) {
    const when = this._when;
    this._when = when + ms / 1000;
    try { fn(); } finally { this._when = when; }
  }

  playRaw(name, opts) {
    const m = this.materialParams(opts.block ?? 'stone');
    const detune = (0.85 + Math.random() * 0.3) * (opts.pitch ?? 1);   // (pitch: a lamb's higher bleat)
    switch (name) {
      case 'hit':
        this.noise({ ...m, freq: m.freq * detune, dur: 0.06, gain: 0.22 });
        break;
      case 'crit':     // sharp crack with a bright ring
        this.noise({ freq: 2600 * detune, q: 2, dur: 0.07, gain: 0.35 });
        this.tone({ freq: 1400, endFreq: 900, dur: 0.12, gain: 0.08, type: 'triangle' });
        break;
      case 'sweep':    // a blade swishing through the air
        this.noise({ freq: 1800 * detune, q: 0.8, dur: 0.18, gain: 0.22, pitchDrop: 1200 });
        break;
      case 'weak':     // an uncharged swing: a soft thud
        this.noise({ freq: 380 * detune, q: 1, dur: 0.05, gain: 0.12 });
        break;
      case 'spawner':  // something stirs in the cage
        this.tone({ freq: 110 * detune, endFreq: 70, dur: 0.5, gain: 0.07, type: 'sawtooth' });
        this.noise({ freq: 600, q: 1, dur: 0.3, gain: 0.08, pitchDrop: 300 });
        break;
      case 'break':
        this.noise({ ...m, freq: m.freq * detune, dur: 0.16, gain: 0.5, pitchDrop: m.freq * 0.4 });
        break;
      case 'place':
        this.noise({ ...m, freq: m.freq * detune * 1.1, dur: 0.1, gain: 0.4 });
        break;
      case 'step':
        this.noise({ ...m, freq: m.freq * detune * 0.8, dur: 0.05, gain: 0.12 });
        break;
      case 'hurt':
        if (opts.cause === 'fall') {            // a heavy thud
          this.tone({ freq: 90 * detune, endFreq: 40, dur: 0.15, gain: 0.4, type: 'sine' });
          this.noise({ freq: 200, q: 0.7, dur: 0.1, gain: 0.25, type: 'lowpass' });
        } else if (opts.cause === 'fire' || opts.cause === 'lava') {   // a sizzle
          this.noise({ freq: 3000 * detune, q: 0.6, dur: 0.3, gain: 0.18, type: 'highpass' });
          this.tone({ freq: 240 * detune, endFreq: 140, dur: 0.18, gain: 0.18, type: 'sawtooth' });
        } else if (opts.cause === 'poison') {  // a queasy wobble, softer than a blow
          this.tone({ freq: 220 * detune, endFreq: 180, dur: 0.2, gain: 0.16, type: 'triangle' });
          this.later(() => this.tone({ freq: 200 * detune, endFreq: 150, dur: 0.18, gain: 0.1, type: 'triangle' }), 90);
        } else if (opts.cause === 'drown') {    // a gurgle
          for (let i = 0; i < 3; i++) this.later(() => this.tone({ freq: (300 + i * 40) * detune, endFreq: 200, dur: 0.07, gain: 0.14, type: 'sine' }), i * 70);
        } else {
          this.tone({ freq: 260 * detune, endFreq: 130, dur: 0.22, gain: 0.3, type: 'sawtooth' });
        }
        break;
      case 'heartbeat':  // low health: lub-dub
        this.tone({ freq: 62, endFreq: 48, dur: 0.09, gain: 0.35, type: 'sine' });
        this.later(() => this.tone({ freq: 52, endFreq: 40, dur: 0.09, gain: 0.25, type: 'sine' }), 130);
        break;
      case 'burp':       // finished eating
        this.tone({ freq: 150 * detune, endFreq: 90, dur: 0.2, gain: 0.12, type: 'sawtooth' });
        break;
      case 'door':       // a creak opening, a thump shutting
        if (opts.open) {
          this.noise({ freq: 260 * detune, q: 3, dur: 0.12, gain: 0.25, type: 'bandpass' });
          this.tone({ freq: 190 * detune, endFreq: 140, dur: 0.25, gain: 0.06, type: 'triangle' });
        } else {
          this.noise({ freq: 220 * detune, q: 0.7, dur: 0.12, gain: 0.4, type: 'lowpass' });
        }
        break;
      case 'chest':      // lid creaks up, then a soft wooden tap
        this.tone({ freq: 90 * detune, endFreq: 125, dur: 0.3, gain: 0.08, type: 'sawtooth' });
        this.later(() => this.noise({ freq: 380, q: 2, dur: 0.06, gain: 0.25, type: 'bandpass' }), 260);
        break;
      case 'sizzle':     // water on fire
        this.noise({ freq: 3200 * detune, q: 0.5, dur: 0.5, gain: 0.25, type: 'highpass', pitchDrop: 1500 });
        break;
      case 'crackle':    // a campfire or a burning block, now and then
        for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) {
          this.later(() => this.noise({ freq: 2000 + Math.random() * 2500, q: 5, dur: 0.015, gain: 0.22, type: 'bandpass' }), i * (40 + Math.random() * 90));
        }
        break;
      case 'lavapop':    // a bubble bursting on lava
        this.tone({ freq: 140 * detune, endFreq: 60, dur: 0.1, gain: 0.2, type: 'sine' });
        this.noise({ freq: 600, q: 1, dur: 0.06, gain: 0.08, type: 'lowpass' });
        break;
      case 'drone':      // the deep hum of a cave
        this.tone({ freq: 55 * detune, endFreq: 52, dur: 3.5, gain: 0.07, type: 'sine' });
        this.tone({ freq: 82 * detune, endFreq: 78, dur: 3.2, gain: 0.04, type: 'sine' });
        break;
      case 'rain':       // a steady hiss of rain, and the patter of drops
        this.noise({ freq: 5200 * detune, q: 0.4, dur: 2.6, gain: 0.05, type: 'highpass' });
        this.noise({ freq: 900, q: 0.5, dur: 2.6, gain: 0.03, type: 'bandpass' });
        for (let i = 0; i < 4; i++) this.later(() => this.noise({ freq: 2500 + Math.random() * 3000, q: 4, dur: 0.012, gain: 0.04 }), Math.random() * 2400);
        break;
      case 'wind':       // a hot gust through the dead trees, dying away
        this.noise({ freq: 380 * detune, q: 0.6, dur: 3.2, gain: 0.07, type: 'lowpass' });
        this.later(() => this.noise({ freq: 600 * detune, q: 0.8, dur: 2.2, gain: 0.04, type: 'bandpass' }), 500);
        break;
      case 'creak':      // a dead trunk groaning
        this.tone({ freq: 140 * detune, endFreq: 110, dur: 0.6, gain: 0.04, type: 'sawtooth', hold: 0.3 });
        this.later(() => this.tone({ freq: 125 * detune, endFreq: 150, dur: 0.4, gain: 0.03, type: 'sawtooth' }), 380);
        break;
      case 'fireball':   // a gout of flame spat out
        this.noise({ freq: 700, q: 0.7, dur: 0.45, gain: 0.2, type: 'lowpass', pitchDrop: 400 });
        this.tone({ freq: 160 * detune, endFreq: 90, dur: 0.3, gain: 0.06, type: 'sawtooth' });
        break;
      case 'fizz':       // a fireball bursting on stone
        this.noise({ freq: 2400 * detune, q: 0.6, dur: 0.3, gain: 0.14, type: 'highpass', pitchDrop: 1200 });
        break;
      case 'drake':      // an ash drake's thin, rasping shriek
        this.tone({ freq: 620 * detune, endFreq: 380, dur: 0.45, gain: 0.07, type: 'sawtooth' });
        this.noise({ freq: 1800, q: 1.5, dur: 0.35, gain: 0.05 });
        break;
      case 'boar':       // a cinder boar: a deep, rasping snort
        this.tone({ freq: 140 * detune, endFreq: 95, dur: 0.22, gain: 0.08, type: 'sawtooth' });
        this.noise({ freq: 600, q: 0.7, dur: 0.24, gain: 0.07, type: 'lowpass' });
        break;
      case 'slagbrute':  // a slag brute: grinding rock and a low groan
        this.tone({ freq: 70 * detune, endFreq: 52, dur: 0.6, gain: 0.1, type: 'sawtooth' });
        this.noise({ freq: 300, q: 0.6, dur: 0.5, gain: 0.08, type: 'lowpass' });
        this.later(() => this.noise({ freq: 2200, q: 1.2, dur: 0.12, gain: 0.04 }), 180);
        break;
      case 'moth':       // an ember moth: a dry, papery flutter
        for (let i = 0; i < 3; i++) this.later(() => this.noise({ freq: 2600, q: 1.2, dur: 0.04, gain: 0.03, type: 'bandpass' }), i * 45);
        break;
      case 'deer':       // a deer's short, sharp bark of alarm
        this.tone({ freq: 520 * detune, endFreq: 300, dur: 0.16, gain: 0.07, type: 'triangle' });
        this.noise({ freq: 1400, q: 1.1, dur: 0.12, gain: 0.04 });
        break;
      case 'hare':       // a hare's thin squeak
        this.tone({ freq: 1300 * detune, endFreq: 900, dur: 0.12, gain: 0.05, type: 'triangle' });
        break;
      case 'heron':      // a heron's harsh, rasping croak
        this.tone({ freq: 260 * detune, endFreq: 190, dur: 0.3, gain: 0.07, type: 'sawtooth' });
        this.noise({ freq: 900, q: 1.4, dur: 0.28, gain: 0.05 });
        break;
      case 'owl':        // an owl's soft, hollow two-note hoot
        this.tone({ freq: 330 * detune, endFreq: 300, dur: 0.32, gain: 0.07, type: 'sine' });
        this.later(() => this.tone({ freq: 300 * detune, endFreq: 260, dur: 0.55, gain: 0.08, type: 'sine' }), 420);
        break;
      case 'shade':      // a shade: a cold, hollow exhale
        this.noise({ freq: 500 * detune, q: 2.5, dur: 0.9, gain: 0.09, type: 'bandpass', pitchDrop: 200 });
        this.tone({ freq: 110 * detune, endFreq: 82, dur: 0.8, gain: 0.04, type: 'sine' });
        break;
      case 'wisp':       // a cinder wisp: a crackling, breathy whistle
        this.tone({ freq: 980 * detune, endFreq: 1400, dur: 0.3, gain: 0.04, type: 'sine' });
        this.noise({ freq: 3200, q: 0.8, dur: 0.25, gain: 0.05, type: 'highpass' });
        break;
      case 'dragon':     // the Scorch Dragon: a vast, rolling roar
        this.tone({ freq: 48 * detune, endFreq: 92, dur: 0.9, gain: 0.18, type: 'sawtooth' });
        this.noise({ freq: 260, q: 0.6, dur: 1.8, gain: 0.2, type: 'lowpass' });
        this.later(() => this.tone({ freq: 92 * detune, endFreq: 40, dur: 1.4, gain: 0.16, type: 'sawtooth' }), 800);
        break;
      case 'wingbeat':   // a great leathery wingbeat
        this.noise({ freq: 180, q: 0.5, dur: 0.35, gain: 0.16, type: 'lowpass' });
        break;
      case 'breath':     // a roaring stream of fire
        this.noise({ freq: 900, q: 0.4, dur: 1.2, gain: 0.16, type: 'bandpass', pitchDrop: 300 });
        this.noise({ freq: 200, q: 0.5, dur: 1.2, gain: 0.12, type: 'lowpass' });
        break;
      case 'bell':       // the village bell: a struck bronze note, ringing on
        this.tone({ freq: 523 * detune, dur: 1.6, gain: 0.14, type: 'sine' });
        this.tone({ freq: 1250 * detune, dur: 0.9, gain: 0.05, type: 'sine' });
        this.tone({ freq: 1568 * detune, dur: 0.5, gain: 0.03, type: 'triangle' });
        this.noise({ freq: 2400, q: 3, dur: 0.05, gain: 0.08 });
        break;
      case 'clang':      // steel on a shield
        this.tone({ freq: 880 * detune, endFreq: 820, dur: 0.25, gain: 0.12, type: 'square' });
        this.tone({ freq: 1320 * detune, dur: 0.18, gain: 0.06, type: 'triangle' });
        this.noise({ freq: 3000, q: 2, dur: 0.06, gain: 0.15 });
        break;
      case 'shieldbreak': // the shield knocked aside: a heavy crack and a clatter
        this.noise({ freq: 700, q: 0.8, dur: 0.3, gain: 0.25, type: 'lowpass' });
        for (let i = 0; i < 3; i++) this.later(() => this.tone({ freq: 500 + Math.random() * 300, dur: 0.06, gain: 0.07, type: 'square' }), 90 + i * 70);
        break;
      case 'portalhum':  // an ember portal's low, wavering thrum
        this.tone({ freq: 98 * detune, endFreq: 92, dur: 2.4, gain: 0.05, type: 'triangle', hold: 1 });
        this.tone({ freq: 147 * detune, endFreq: 151, dur: 2.2, gain: 0.025, type: 'sine', hold: 1 });
        break;
      case 'portallight': // the opening catches: a roar of flame and a ringing chord
        this.noise({ freq: 500, q: 0.6, dur: 1.1, gain: 0.18, type: 'lowpass' });
        [196, 294, 392].forEach((f, i) => this.later(() => this.tone({ freq: f, dur: 0.9, gain: 0.08, type: 'triangle', hold: 0.5 }), 120 + i * 90));
        break;
      case 'portalout':  // a portal gutters out
        this.tone({ freq: 260 * detune, endFreq: 70, dur: 0.7, gain: 0.1, type: 'triangle' });
        this.noise({ freq: 900, q: 0.7, dur: 0.5, gain: 0.08, type: 'lowpass', pitchDrop: 600 });
        break;
      case 'portalgo':   // pulled through: a rising rush
        this.noise({ freq: 300, q: 0.5, dur: 1.6, gain: 0.2, type: 'bandpass', pitchDrop: -1800 });
        this.tone({ freq: 110, endFreq: 440, dur: 1.4, gain: 0.08, type: 'sawtooth' });
        break;
      case 'cricket':    // a short chirping burst on a summer night
        for (let i = 0; i < 4; i++) this.later(() => this.tone({ freq: 4400 * detune, dur: 0.025, gain: 0.025, type: 'sine' }), i * 38);
        break;
      case 'pickup':
        this.tone({ freq: 620 * detune, endFreq: 1240, dur: 0.09, gain: 0.18, type: 'sine' });
        break;
      case 'eat':
        this.noise({ freq: 420 * detune, q: 1.5, dur: 0.09, gain: 0.3, type: 'bandpass' });
        this.later(() => this.noise({ freq: 380, q: 1.5, dur: 0.09, gain: 0.25, type: 'bandpass' }), 130);
        break;
      case 'pusher':     // a pusher: a heavy stone thud and a scrape (softer going back in)
        this.noise({ freq: opts.out === false ? 500 : 340, q: 0.8, dur: opts.out === false ? 0.16 : 0.24, gain: opts.out === false ? 0.08 : 0.14, type: 'lowpass', pitchDrop: 120 });
        this.tone({ freq: 120, endFreq: 70, dur: 0.14, gain: 0.07, type: 'triangle' });
        break;
      case 'click':
        this.tone({ freq: 880, dur: 0.04, gain: 0.12, type: 'square' });
        break;
      case 'toolbreak':
        this.tone({ freq: 500, endFreq: 120, dur: 0.3, gain: 0.35, type: 'square' });
        break;
      case 'explode':
        this.noise({ freq: 700, q: 0.3, dur: 1.1, gain: 0.5, type: 'lowpass', pitchDrop: 600 });
        this.tone({ freq: 70 * detune, endFreq: 28, dur: 0.7, gain: 0.3, type: 'sine' });
        break;
      case 'fuse':
        this.noise({ freq: 3200, q: 0.5, dur: 1.4, gain: 0.22, type: 'highpass' });
        break;
      case 'zombie':   // low, wavering groan
        this.tone({ freq: 110 * detune, endFreq: 70, dur: 0.7, gain: 0.22, type: 'sawtooth', hold: 0.4 });
        this.noise({ freq: 300, q: 1.2, dur: 0.6, gain: 0.08, type: 'bandpass' });
        break;
      case 'skeleton': // dry rattle of quick clicks
        for (let i = 0; i < 4; i++) {
          this.later(() => this.noise({ freq: 2400 * detune, q: 4, dur: 0.03, gain: 0.2, type: 'bandpass' }), i * 55);
        }
        break;
      case 'spider':   // hiss
        this.noise({ freq: 5200 * detune, q: 1.5, dur: 0.35, gain: 0.12, type: 'bandpass' });
        break;
      // passive animals: quiet, so a field of them isn't a racket
      case 'pig':      // two short grunts
        for (let i = 0; i < 2; i++) this.later(() => {
          this.tone({ freq: 210 * detune, endFreq: 150, dur: 0.11, gain: 0.07, type: 'square' });
          this.noise({ freq: 400, q: 1, dur: 0.1, gain: 0.05, type: 'lowpass' });
        }, i * 140);
        break;
      case 'cow':      // a long low moo
        this.tone({ freq: 150 * detune, endFreq: 105, dur: 0.9, gain: 0.08, type: 'sawtooth', hold: 0.55 });
        break;
      case 'sheep': {  // "baa-a-a": a rise, a quavering hold, a falling end, through a nasal "aa"
        const f = [300, 345, 362, 350, 364, 348, 328, 292], g = [0.045, 0.075, 0.08, 0.075, 0.075, 0.07, 0.06, 0.05];
        for (let i = 0; i < 8; i++) this.later(() => {
          this.tone({ freq: f[i] * detune, endFreq: (f[i + 1] ?? 250) * detune, dur: 0.2, gain: g[i], type: 'sawtooth', hold: 0.35 });
          if (i % 2 === 0) this.tone({ freq: f[i] * 2 * detune, endFreq: (f[i + 1] ?? 250) * 2 * detune, dur: 0.16, gain: 0.014, type: 'square' });
        }, i * 75);
        this.noise({ freq: 1100 * detune, q: 3, dur: 0.6, gain: 0.02 });   // breathy formant
        break;
      }
      case 'chicken':  // clucks
        for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) this.later(() => this.tone({ freq: 950 * detune, endFreq: 700, dur: 0.06, gain: 0.05, type: 'triangle' }), i * 110);
        break;
      case 'goat':     // a harsh, nasal bleat
        for (let i = 0; i < 3; i++) this.later(() => this.tone({ freq: (520 - i * 30) * detune, endFreq: (470 - i * 30) * detune, dur: 0.11, gain: 0.05, type: 'square' }), i * 90);
        this.noise({ freq: 1400, q: 1.5, dur: 0.3, gain: 0.03 });
        break;
      case 'duck':     // quack quack
        for (let i = 0; i < 1 + (Math.random() * 2 | 0); i++) this.later(() => {
          this.tone({ freq: 330 * detune, endFreq: 260, dur: 0.12, gain: 0.06, type: 'sawtooth' });
          this.noise({ freq: 900, q: 2.5, dur: 0.1, gain: 0.05 });
        }, i * 180);
        break;
      case 'horse':    // a whinny: a high wavering fall, then a snort
        for (let i = 0; i < 6; i++) this.later(() => this.tone({ freq: (900 - i * 90) * detune * (i % 2 ? 1.06 : 1), dur: 0.08, gain: 0.045, type: 'sawtooth' }), i * 65);
        this.later(() => this.noise({ freq: 600, q: 0.7, dur: 0.18, gain: 0.07, type: 'lowpass' }), 470);
        break;
      case 'panda':    // a soft, nasal bleat (pitched up: a little sneeze)
        if (opts.sneeze) {
          this.noise({ freq: 2400 * detune, q: 1.2, dur: 0.12, gain: 0.07, type: 'bandpass' });
          this.tone({ freq: 700 * detune, endFreq: 420, dur: 0.08, gain: 0.04, type: 'triangle' });
        } else {
          this.tone({ freq: 240 * detune, endFreq: 200, dur: 0.35, gain: 0.06, type: 'triangle' });
          this.later(() => this.tone({ freq: 210 * detune, endFreq: 170, dur: 0.25, gain: 0.04, type: 'triangle' }), 260);
        }
        break;
      case 'sloth':    // a slow, high squeak
        this.tone({ freq: 1100 * detune, endFreq: 900, dur: 0.6, gain: 0.03, type: 'sine' });
        break;
      case 'capybara': // contented little chirps and clicks
        for (let i = 0; i < 3 + (Math.random() * 3 | 0); i++) this.later(() => this.tone({ freq: 1500 * detune, endFreq: 1250, dur: 0.035, gain: 0.03, type: 'triangle' }), i * 110);
        break;
      case 'polarbear': // a deep growl, louder when it means it
        this.noise({ freq: 260 * detune, q: 0.8, dur: 0.7, gain: 0.12, type: 'lowpass' });
        this.tone({ freq: 85 * detune, endFreq: 70, dur: 0.7, gain: 0.06, type: 'sawtooth', hold: 0.4 });
        break;
      case 'camel':    // a low, gargling grumble
        this.noise({ freq: 320 * detune, q: 1.2, dur: 0.6, gain: 0.08, type: 'lowpass' });
        for (let i = 0; i < 5; i++) this.later(() => this.tone({ freq: (120 + (i % 2) * 18) * detune, dur: 0.1, gain: 0.05, type: 'sawtooth' }), i * 90);
        break;
      case 'seagull':  // a ringing "kee-ow", once or a few times over
        for (let i = 0; i < 1 + (Math.random() * 3 | 0); i++) this.later(() => {
          this.tone({ freq: 1500 * detune, endFreq: 1050, dur: 0.22, gain: 0.05, type: 'sawtooth' });
          this.tone({ freq: 3000 * detune, endFreq: 2100, dur: 0.18, gain: 0.015, type: 'triangle' });
        }, i * 240);
        break;
      case 'pelican':  // mostly quiet: a clatter of the bill and a low grunt
        for (let i = 0; i < 4; i++) this.later(() => this.noise({ freq: 1800 * detune, q: 3, dur: 0.025, gain: 0.07 }), i * 55);
        this.later(() => this.tone({ freq: 140 * detune, endFreq: 110, dur: 0.16, gain: 0.05, type: 'square' }), 260);
        break;
      case 'crab':     // a clack-clack of claws
        for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) this.later(() => this.noise({ freq: 2600 * detune, q: 4, dur: 0.03, gain: 0.07, type: 'bandpass' }), i * 110);
        break;
      case 'bogtoad':  // a deep, throaty croak: a burst of quick low pulses
        for (let i = 0; i < 4; i++) this.later(() => this.tone({ freq: 78 * detune, endFreq: 64 * detune, dur: 0.06, gain: 0.16, type: 'square' }), i * 70);
        this.noise({ freq: 220 * detune, q: 2, dur: 0.3, gain: 0.06, type: 'bandpass' });
        break;
      case 'tortoise': // a soft, breathy hiss (quiet: it's a tortoise)
        this.noise({ freq: 1800 * detune, q: 0.7, dur: 0.4, gain: 0.04, type: 'bandpass' });
        break;
      case 'scorpion': // a dry rattle of claws and legs
        for (let i = 0; i < 5; i++) this.later(() => this.noise({ freq: (4200 + Math.random() * 1500) * detune, q: 2, dur: 0.02, gain: 0.06, type: 'bandpass' }), i * 40 + Math.random() * 20);
        break;
      case 'horn':     // a long, rough call that bends down at the end
        this.tone({ freq: 196, endFreq: 174, dur: 1.5, gain: 0.09, type: 'sawtooth', hold: 0.6 });
        this.tone({ freq: 392, endFreq: 349, dur: 1.4, gain: 0.03, type: 'square', hold: 0.6 });
        this.noise({ freq: 500, q: 0.8, dur: 0.25, gain: 0.04, type: 'lowpass' });
        break;
      case 'whistle':  // a shepherd's two notes: a rising call, then a long falling one
        this.tone({ freq: 1500, endFreq: 2100, dur: 0.22, gain: 0.06, type: 'sine' });
        this.later(() => this.tone({ freq: 2200, endFreq: 1400, dur: 0.5, gain: 0.06, type: 'sine', hold: 0.15 }), 260);
        break;
      case 'hoof':     // clip-clop
        this.noise({ freq: 1600 * detune, q: 4, dur: 0.04, gain: 0.09 });
        this.later(() => this.noise({ freq: 1250 * detune, q: 4, dur: 0.04, gain: 0.07 }), 95);
        break;
      case 'dog':      // woof
        this.tone({ freq: 260 * detune, endFreq: 150, dur: 0.13, gain: 0.09, type: 'square' });
        this.noise({ freq: 700, q: 0.8, dur: 0.1, gain: 0.06 });
        break;
      case 'cat':      // meow: up, then down
        this.tone({ freq: 520 * detune, endFreq: 820, dur: 0.18, gain: 0.05, type: 'triangle' });
        this.later(() => this.tone({ freq: 820 * detune, endFreq: 460, dur: 0.25, gain: 0.05, type: 'triangle' }), 170);
        break;
      case 'dolphin':  // clicks and a whistle
        for (let i = 0; i < 5; i++) this.later(() => this.noise({ freq: 3800, q: 6, dur: 0.02, gain: 0.08 }), i * 45);
        this.later(() => this.tone({ freq: 1800 * detune, endFreq: 2700, dur: 0.3, gain: 0.04, type: 'sine' }), 260);
        break;
      case 'whale':    // a slow rising song
        this.tone({ freq: 90 * detune, endFreq: 170, dur: 1.6, gain: 0.08, type: 'sine', hold: 0.5 });
        break;
      case 'roar':     // a dungeon boss wakes: a growl rising into a bellow
        this.tone({ freq: 62 * detune, endFreq: 130, dur: 0.6, gain: 0.13, type: 'sawtooth' });
        this.noise({ freq: 380, q: 0.8, dur: 1.2, gain: 0.14 });
        this.later(() => this.tone({ freq: 130 * detune, endFreq: 52, dur: 0.9, gain: 0.13, type: 'sawtooth' }), 550);
        break;
      case 'xp':       // experience: a soft glassy ping, never quite the same twice
        this.tone({ freq: (1400 + Math.random() * 500) * detune, endFreq: 2100, dur: 0.07, gain: 0.07, type: 'sine' });
        break;
      case 'levelup':  // a level gained: three notes climbing
        [659, 880, 1175].forEach((f, i) => this.later(() => this.tone({ freq: f, dur: 0.2, gain: 0.12, type: 'triangle', hold: i === 2 ? 0.25 : 0 }), i * 80));
        break;
      case 'etch':     // a rune cut: a scratch of the stylus and a ringing note
        this.noise({ freq: 3200, q: 2, dur: 0.18, gain: 0.12, type: 'bandpass', pitchDrop: 1600 });
        this.later(() => this.tone({ freq: 784, dur: 0.5, gain: 0.12, type: 'triangle', hold: 0.4 }), 140);
        this.later(() => this.tone({ freq: 1175, dur: 0.5, gain: 0.08, type: 'sine', hold: 0.4 }), 140);
        break;
      case 'rare':     // picked up something special: a bright two-note chime
        this.tone({ freq: 988, dur: 0.18, gain: 0.16, type: 'triangle' });
        this.later(() => this.tone({ freq: 1319, dur: 0.32, gain: 0.16, type: 'triangle', hold: 0.3 }), 90);
        break;
      case 'victory':  // a boss beaten: a bright rising arpeggio
        [523, 659, 784, 1047].forEach((f, i) => this.later(() => this.tone({ freq: f, dur: 0.3, gain: 0.14, type: 'triangle', hold: 0.3 }), i * 110));
        break;
      case 'mobhurt':
        this.tone({ freq: 340 * detune, endFreq: 220, dur: 0.1, gain: 0.12, type: 'square' });
        break;
      case 'mobdeath': // soft poof
        this.noise({ freq: 900, q: 0.6, dur: 0.35, gain: 0.3, type: 'lowpass', pitchDrop: 600 });
        break;
      case 'shoot':      // a skeleton's arrow
      case 'throw':      // the player's own bow, throws and casts (player volume)
        this.tone({ freq: 900 * detune, endFreq: 260, dur: 0.12, gain: 0.14, type: 'triangle' });
        this.noise({ freq: 2000, q: 0.8, dur: 0.08, gain: 0.12, type: 'bandpass' });
        break;
      case 'equip':
        this.tone({ freq: 340, endFreq: 520, dur: 0.08, gain: 0.16, type: 'square' });
        this.noise({ freq: 2600, q: 2, dur: 0.12, gain: 0.18, type: 'bandpass' });
        break;
      case 'ignite':     // flint and steel: a scrape, then the flame catching
        this.noise({ freq: 4200 * detune, q: 2, dur: 0.06, gain: 0.3, type: 'bandpass' });
        this.later(() => this.noise({ freq: 900, q: 0.5, dur: 0.35, gain: 0.18, type: 'lowpass', pitchDrop: -500 }), 60);
        break;
      case 'shear':      // two quick snips
        for (let i = 0; i < 2; i++) this.later(() => this.noise({ freq: 5200 * detune, q: 3, dur: 0.035, gain: 0.25, type: 'bandpass' }), i * 110);
        break;
      case 'arrowhit':   // an arrow thunking into a block
        this.noise({ freq: 700 * detune, q: 1.5, dur: 0.07, gain: 0.3, type: 'bandpass' });
        this.tone({ freq: 160 * detune, endFreq: 120, dur: 0.12, gain: 0.08, type: 'triangle' });
        break;
      case 'bowdraw':    // the string pulled back: a rising creak
        this.tone({ freq: 140 * detune, endFreq: 230, dur: 0.45, gain: 0.05, type: 'sawtooth' });
        this.noise({ freq: 1200, q: 4, dur: 0.4, gain: 0.04, type: 'bandpass' });
        break;
      case 'drop':       // an item tossed away
        this.noise({ freq: 1400 * detune, q: 0.7, dur: 0.12, gain: 0.12, type: 'bandpass', pitchDrop: 700 });
        break;
      case 'swim':       // a stroke through the water
        this.noise({ freq: 900 * detune, q: 0.6, dur: 0.22, gain: 0.1, type: 'lowpass', pitchDrop: 500 });
        break;
      case 'gloop':      // lava scooped or poured: thick and bubbling
        this.tone({ freq: 110 * detune, endFreq: 55, dur: 0.25, gain: 0.22, type: 'sine' });
        this.later(() => this.tone({ freq: 160 * detune, endFreq: 70, dur: 0.12, gain: 0.15, type: 'sine' }), 140);
        this.noise({ freq: 500, q: 0.8, dur: 0.3, gain: 0.12, type: 'lowpass' });
        break;
      case 'splash':
        this.noise({ freq: 1100, q: 0.4, dur: 0.25, gain: 0.35, type: 'highpass', pitchDrop: 600 });
        break;
      case 'simmer':   // a pot on the boil: a few soft bubbles
        for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) {
          this.later(() => this.tone({ freq: (300 + Math.random() * 300) * detune, endFreq: 700 * detune, dur: 0.05, gain: 0.05, type: 'sine' }), i * 90 + Math.random() * 60);
        }
        break;
      case 'ladle':    // a wet scoop and a clink on the bowl
        this.noise({ freq: 900 * detune, q: 0.8, dur: 0.18, gain: 0.18, type: 'lowpass' });
        this.later(() => this.tone({ freq: 1900 * detune, dur: 0.08, gain: 0.05, type: 'triangle' }), 120);
        break;
    }
  }
}
