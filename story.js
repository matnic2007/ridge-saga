// The opening, and the ending. Every shot is played by the real characters, so it's your own hero you're watching.
import { Hero } from './hero.js';
import { Wolf } from './wolf.js';
import { makeFoe } from './world.js';
import { ACT, ANIM } from './moves.js';
import { sfx, pad } from './sound.js';

const lv = n => Object.fromEntries(['chest', 'back', 'shoulders', 'arms', 'core', 'legs', 'glutes'].map(k => [k, n]));
const CAMP = { fire: 0, rack: 0, banner: 0, house: 1, boat: 0, statue: 0 }, FOUR = ['hask', 'orm', 'vane', 'sigrun'];
// Each shot: where, who, how the camera drifts (from, to) and the lines, one at a time. set(c) puts people in place, tick(c, t) moves them.
const OPENING = [
  { place: 'ridge', lines: ['Nine winters ago, you found her in the snow.', 'The last of her litter. Too weak to howl.'], cam: [{ az: .95, el: .16, dist: 5.4, y: .5, z: -.42 }, { az: .7, el: .1, dist: 4, y: .48, z: -.4 }], pad: 0,
    set(c) { c.wolf({ pup: 1, scale: .42, act: 'rest' }, .1, .05, 2.7); c.man(1, 0, -.95, .05, ACT.mourn, 5); } },
  { place: 'night', camp: 1, lines: ['You named her {wolf}.', 'You shared every meal, even when there was only one.'], cam: [{ az: .1, el: .1, dist: 5.6, x: .9, y: .75, z: -.7 }, { az: -.14, el: .08, dist: 4.6, x: .9, y: .7, z: -.7 }], pad: 1,
    set(c) { c.man(1, .5, -1.5, .75, ACT.sitting, 4); c.wolf({ act: 'sit' }, 1.05, -2.2, .55); } },
  { place: 'dawn', camp: 1, lines: ['Nine winters, side by side.', 'She slept across your door. Nothing ever got past her.'], cam: [{ az: .6, el: .06, dist: 6, y: .95 }, { az: .25, el: .05, dist: 5, y: .9 }], pad: 2, follow: 1,
    set(c) { c.man(1, -.42, -6, 0, ANIM.walk, 1.15); c.wolf({ act: 'walk' }, .42, -5.8, 0); }, tick(c, t) { const z = Math.min(1.6, -6 + t * 1.02); c.men[0].group.position.z = z; c.wolves[0].group.position.z = z + .2; c.z = z; } },
  { place: 'farm0', lines: ['Then the settlers came. They wanted the valley.', 'She was in the way.'], cam: [{ az: .22, el: -.02, dist: 8.2, y: 1.2 }, { az: -.06, el: -.03, dist: 6.2, y: 1.25 }], pad: 3,
    set(c) { FOUR.forEach((id, i) => c.foe(id, [-1.02, -.42, .42, 1.12][i], [-.1, -1.5, .3, -.9][i], [.15, .1, 0, -.15][i])); } },
  { place: 'dusk', camp: 1, lines: ['You were a day away, cutting wood.', 'So {wolf} stood at your door alone.'], cam: [{ az: .5, el: .02, dist: 4.4, y: .55 }, { az: .22, el: .01, dist: 2.5, y: .62, z: .15 }], pad: 4, end: 'hit',
    set(c) { c.wolf({ act: 'guard' }, 0, -.2, .1); } },
  { black: 1, lines: ['She didn’t run.'], secs: 3.2 },
  { place: 'grief', lines: ['You saw the smoke from the far side of the ridge.', 'You ran the whole way.'], cam: [{ az: 2.75, el: .3, dist: 6.4, y: .5, z: -.3 }, { az: 2.45, el: .2, dist: 4.4, y: .45, z: -.3 }], pad: 5,
    set(c) { c.wolf({ act: 'still' }, .35, .1, 1.45); c.man(1, 0, -.85, .1, ACT.mourn, 5); } },
  { place: 'farm0', lines: ['You went after them with your bare hands.', 'They laughed. Their captain wears her coat now.'], cam: [{ az: .16, el: .03, dist: 4.6, y: .62, z: .2 }, { az: .02, el: .06, dist: 5.4, y: .95, z: -.2 }], pad: 3,
    set(c) { c.man(1, -.2, .5, 2.95, ACT.fallen, 4); c.foe('vane', .35, -1.5, -.1); } },
  { place: 'night', camp: 2, lines: ['That was a year ago. You stopped eating. You stopped sleeping.', 'Now you can barely lift an axe.'], cam: [{ az: .5, el: .08, dist: 5.4, x: .3, y: .9, z: -2.7 }, { az: .3, el: .05, dist: 3.4, x: .25, y: 1.02, z: -2.7 }], pad: 5,
    set(c) { c.man(0, .1, -2.7, .35, ACT.weak, 5); } },
  { place: 'night', camp: 2, lines: ['Four of them did this. You know every name.', 'You can’t beat them. Not like this.', 'So get up.'], cam: [{ az: 3.0, el: .14, dist: 5, x: .5, y: .8, z: -3 }, { az: 3.35, el: -.02, dist: 4.4, x: .4, y: 1.25, z: -3 }], pad: 6, last: 1,
    set(c) { c.man(0, .2, -2.7, 2.8, ACT.mourn, 5); setTimeout(() => sfx.howl(), 900); }, line(c, i) { if (i === 2) { c.acts[0].f = ACT.guard; c.acts[0].len = 2.4; sfx.kill(); } } },
];
const ENDING = [
  { place: 'settle', lines: ['The gate is open. No one is left to close it.', 'You take back what was hers.'], cam: [{ az: .4, el: .05, dist: 6.2, y: 1.2 }, { az: .1, el: .02, dist: 4.4, y: 1.35 }], pad: 3, set(c) { c.man(2, 0, 0, .1, ACT.idle, 4); for (const [x, z, k] of [[-3.4, -6, 1.5], [3.2, -5.4, 1.7], [-1.6, -8.8, 1.9], [1.9, -9.2, 2]]) c.world.fire(x, z, k); } },
  { place: 'dawn', camp: 2, out: 1, lines: ['You lay it over the stones and sit with her until morning.', 'It’s quiet. For once, that’s all it is.'], cam: [{ az: .5, el: .12, dist: 6.2, x: .25, y: .7, z: -3.2 }, { az: .2, el: .08, dist: 5, x: .22, y: .65, z: -3.3 }], pad: 1, set(c) { c.man(2, -.35, -3.2, .5, ACT.sitting, 5); } },
  { place: 'day', camp: 2, out: 1, lines: ['In spring, something small and grey is asleep on the stones.', 'You put out your hand.'], cam: [{ az: .9, el: .14, dist: 5, x: .3, y: .5, z: -2.85 }, { az: .7, el: .09, dist: 3.7, x: .3, y: .48, z: -2.85 }], pad: 2, set(c) { c.wolf({ pup: 1, scale: .42, act: 'rest' }, .45, -2.5, 3.4); c.man(2, .3, -3.55 + .1, .1, ACT.mourn, 5); } },
  { black: 1, lines: ['The settlers are gone.', 'But their fires woke something older on the ridge.'], secs: 7, last: 1 },
];
export const REELS = { opening: OPENING, ending: ENDING };

export class Story {
  // look: options for the player's own hero. done() runs when it's over.
  constructor(world, reel, look, wolf, done) { Object.assign(this, { world, reel: REELS[reel], look, wolf, done, n: -1, men: [], acts: [], wolves: [], foes: [] }); this.next(); }
  text() { return this.shot.lines[this.i].replaceAll('{wolf}', this.wolf); }
  man(strong, x, z, ry, f, len) { const m = [0, .34, null][strong], o = m == null ? this.look(null) : this.look(lv(m)); if (f !== ACT.guard && strong === 1 || [ACT.sitting, ACT.mourn].includes(f) && strong === 2) o.wear = { ...o.wear, weapon: '' }; const h = new Hero(o); h.group.position.set(x, 0, z); h.group.rotation.y = ry; this.world.scene.add(h.group); this.men.push(h); this.acts.push({ f, len, t: 0 }); return h; }
  wolfAt(w, x, z, ry) { w.group.position.set(x, 0, z); w.group.rotation.y = ry; this.world.scene.add(w.group); this.wolves.push(w); return w; }
  foe(id, x, z, ry) { const h = makeFoe(id); h.group.position.set(x, 0, z); h.group.rotation.y = ry; this.world.scene.add(h.group); this.foes.push(h); return h; }
  clear() { for (const o of [...this.men, ...this.wolves, ...this.foes]) o.free(); this.men = []; this.acts = []; this.wolves = []; this.foes = []; }
  next() {   // the next line, or the next shot
    if (this.shot && this.i + 1 < this.shot.lines.length) { this.i++; this.lt = 0; this.shot.line?.(this, this.i); this.onLine?.(); return; }
    if (this.shot?.end) sfx.crit(); if (this.n + 1 >= this.reel.length) { this.over = true; this.onLine?.(); return; }
    this.n++; this.shot = this.reel[this.n]; this.i = 0; this.t = 0; this.lt = 0; this.z = null; this.dark = 1; this.clear();
    const S = this.shot; if (!S.black) { this.world.setPlace(S.place === 'farm0' ? 'dusk' : S.place, S.camp ? { ...CAMP, before: S.camp === 1, out: S.out } : undefined); const make = { man: (...a) => this.man(...a), foe: (...a) => this.foe(...a), wolf: (o, ...a) => this.wolfAt(new Wolf(o), ...a), world: this.world }; for (const k of ['men', 'wolves', 'acts']) Object.defineProperty(make, k, { get: () => this[k] }); Object.defineProperty(make, 'z', { set: v => { this.z = v; } }); this.c = make; S.set(make); }
    if (S.pad != null) pad(S.pad); this.long = (S.secs || S.lines.length * 4.4); this.onLine?.();
  }
  tick(dt) {
    if (this.over) return; const S = this.shot; this.t += dt; this.lt += dt; const each = S.secs ? S.secs / S.lines.length : 4.4; if (this.lt > each && !(S.last && this.i === S.lines.length - 1 && this.reel === OPENING)) { this.next(); if (this.over) return; }
    const k = Math.min(1, this.t / (this.long + 1)), left = this.i === this.shot.lines.length - 1 ? each - this.lt : 9; this.dark = this.shot.black ? 1 : Math.max(0, 1 - this.t * 1.7, this.shot.last ? 0 : 1 - left * 2.2);
    if (this.shot.black) return; const [a, b] = this.shot.cam, v = {}; for (const q of ['az', 'el', 'dist', 'y', 'x', 'z']) v[q] = (a[q] || 0) + ((b[q] || 0) - (a[q] || 0)) * k; this.shot.tick?.(this.c, this.t); if (this.shot.follow && this.z != null) v.z = this.z; if (innerWidth > innerHeight) v.dist *= .95; Object.assign(this.world.view, v); Object.assign(this.world.goal, v);
    this.men.forEach((h, i) => { const q = this.acts[i]; q.t += dt / q.len; h.pose(q.f(q.t % 1), dt); }); for (const w of this.wolves) w.tick(dt); this.foes.forEach((h, i) => h.pose(ACT.guard((this.t / 2.6 + i * .27) % 1), dt));
  }
  close() { this.clear(); pad(-1); }
}
