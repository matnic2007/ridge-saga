// The wolf: one soft sculpture with a skeleton, covered in fur. Poses say where the body and paws are, like the people.
import * as T from './vendor/three.module.min.js';
import { carve, noise } from './body.js';
import { fur, furMat } from './hero.js';

const V = (x, y, z) => new T.Vector3(x, y, z), X = V(1, 0, 0), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Two bodies share one skeleton: the grown wolf, and the pup, who is mostly head. Joints at rest, standing and facing +z. Metres.
const both = f => [f(1), f(-1)].flat(), lerp = (a, b, t) => a + (b - a) * t;
const legs = (J, fa, fb, fc, ha, hb, hc, ear) => { for (const [k, s] of [['L', 1], ['R', -1]]) Object.assign(J, Object.fromEntries(Object.entries({ fa, fb, fc, ha, hb, hc, ear }).map(([n, [x, y, z]]) => [n + k, [s * x, y, z]]))); return J; };
const RIGS = {
  wolf: {
    J: legs({ hips: [0, .67, -.36], chest: [0, .66, .1], neck: [0, .74, .36], head: [0, .95, .55], tail: [0, .69, -.5], tip: [0, .47, -.62] }, [.095, .58, .29], [.1, .4, .24], [.095, .19, .28], [.09, .6, -.36], [.105, .4, -.26], [.095, .22, -.45], [.048, 1.045, .543]),
    paw: { f: [.035, .31], h: [.035, -.4] }, end: [[0, .9, .8], [0, .22, -.68]], fit: [1, 1], soft: .0035, high: .6, mouth: [0, -.03, .185], chin: [0, .885, .69], nose: [0, .95, .803, .019], eye: [.0415, .994, .664, .0165], tongue: [.006, .902, .752, .013], lengths: [[.052, 9, 105, .017], [.011, 5, 190, .0095], [.017, 7, 190, .0085]],
    body: [
      { e: [0, .655, .2, .132, .175, .25], k: .06 }, { e: [0, .675, -.08, .115, .135, .27], k: .06 }, { e: [0, .66, -.34, .118, .14, .18], k: .06 }, { e: [0, .74, .3, .1, .1, .15], k: .06 },
      { r: [0, .72, .3, 0, .91, .5, .145, .108], k: .07 }, { r: [0, .62, .4, 0, .81, .53, .105, .085], k: .07 },   // neck and the thick ruff under it
      { r: [0, .69, -.48, 0, .5, -.61, .042, .066], k: .04 }, { r: [0, .5, -.61, 0, .24, -.675, .066, .018], k: .04 },
      ...both(s => [{ r: [s * .085, .6, .28, s * .1, .4, .24, .08, .044], k: .04 }, { r: [s * .08, .62, -.34, s * .105, .41, -.27, .108, .055], k: .05 }]),
    ],
    legs: both(s => [
      { r: [s * .1, .42, .245, s * .095, .19, .28, .041, .026], k: .015 }, { r: [s * .095, .19, .28, s * .095, .055, .305, .026, .027], k: .015 }, { e: [s * .095, .032, .335, .036, .03, .056], k: .015 },
      { r: [s * .105, .42, -.265, s * .095, .225, -.45, .05, .025], k: .015 }, { r: [s * .095, .225, -.45, s * .095, .055, -.41, .025, .025], k: .015 }, { e: [s * .095, .032, -.375, .034, .029, .054], k: .015 },
    ]),
    head: [
      { e: [0, .985, .575, .088, .076, .09], k: .03 }, { r: [0, .962, .63, 0, .938, .768, .056, .034], k: .035 }, { r: [0, .922, .63, 0, .91, .738, .04, .023], k: .015 },
      ...both(s => [{ e: [s * .07, .945, .55, .054, .066, .06], k: .03 }, { e: [s * .034, .998, .645, .022, .014, .028], k: .02 }, { r: [s * .046, 1.035, .545, s * .062, 1.135, .53, .034, .007], k: .012 }, { e: [s * .056, 1.085, .562, .014, .036, .012], cut: 1, k: .008 }]),
    ],
    shade(p, part, nz, ny) { let k = part === 0 ? sm(.5, .84, p.y - Math.max(0, p.z - .1) * .42 + nz * .16 + ny * .07) : part === 1 ? sm(.15, .5, p.y) * .45 : sm(.945, 1.01, p.y - Math.abs(p.x) * .25 - Math.max(0, p.z - .62) * .12 + nz * .03) * .95; if (part === 0 && p.z < -.5) k = .5 + .5 * sm(.42, .26, p.y); return k; }, dyes: ['#4b4e55', '#8d8c88', '#d9d2c3'],
  },
  // About twice life size, so a scale of .45 is eight weeks old and .75 is a gangly four months
  pup: {
    J: legs({ hips: [0, .4, -.2], chest: [0, .41, .06], neck: [0, .47, .19], head: [0, .615, .28], tail: [0, .43, -.3], tip: [0, .37, -.41] }, [.072, .35, .15], [.08, .225, .125], [.078, .105, .15], [.07, .36, -.2], [.088, .22, -.14], [.08, .125, -.245], [.085, .7, .275]),
    paw: { f: [.03, .17], h: [.03, -.215] }, end: [[0, .59, .47], [0, .32, -.49]], fit: [.6, .55], soft: .0019, high: .36, mouth: [0, -.032, .165], chin: [0, .545, .39], nose: [0, .627, .487, .0195], eye: [.056, .664, .389, .0225], tongue: [.004, .566, .448, .014], lengths: [[.05, 9, 120, .014], [.02, 6, 170, .009], [.027, 8, 165, .009]],
    body: [
      { e: [0, .405, .08, .118, .125, .15], k: .05 }, { e: [0, .385, -.06, .118, .122, .16], k: .05 }, { e: [0, .395, -.2, .11, .118, .12], k: .05 },
      { r: [0, .43, .14, 0, .58, .25, .108, .095], k: .06 }, { r: [0, .38, .17, 0, .52, .27, .08, .07], k: .06 }, { r: [0, .425, -.29, 0, .345, -.45, .043, .02], k: .04 },
      ...both(s => [{ r: [s * .07, .36, .15, s * .08, .225, .125, .062, .043], k: .04 }, { r: [s * .066, .36, -.19, s * .088, .23, -.15, .083, .05], k: .04 }]),
    ],
    legs: both(s => [
      { r: [s * .08, .25, .13, s * .078, .105, .15, .041, .034], k: .015 }, { r: [s * .078, .105, .15, s * .078, .05, .16, .034, .034], k: .015 }, { e: [s * .078, .033, .182, .042, .034, .054], k: .015 },
      { r: [s * .088, .24, -.145, s * .08, .125, -.245, .047, .032], k: .015 }, { r: [s * .08, .125, -.245, s * .08, .05, -.225, .032, .032], k: .015 }, { e: [s * .08, .032, -.198, .04, .033, .052], k: .015 },
    ]),
    head: [
      { e: [0, .672, .288, .112, .098, .104], k: .04 }, { r: [0, .622, .37, 0, .606, .452, .053, .038], k: .035 }, { r: [0, .584, .36, 0, .572, .428, .038, .026], k: .015 },
      ...both(s => [{ e: [s * .064, .618, .31, .062, .06, .066], k: .035 }, { e: [s * .052, .706, .365, .026, .015, .024], k: .02 }, { r: [s * .078, .725, .272, s * .112, .822, .262, .04, .015], k: .014 }, { e: [s * .1, .775, .294, .017, .036, .014], cut: 1, k: .008 }]),
    ],
    shade(p, part, nz, ny) { return part === 0 ? .16 + .78 * sm(.3, .5, p.y - Math.max(0, p.z - .1) * .3 + nz * .12 + ny * .05) : part === 1 ? .1 + sm(.1, .26, p.y) * .5 : Math.max(.95 * sm(.655, .74, p.y - Math.max(0, .06 - Math.abs(p.x)) * .25 - Math.max(0, p.z - .36) * .7 + nz * .03), .62 * sm(.075, .1, Math.abs(p.x)) * sm(.4, .33, p.z) * sm(.58, .63, p.y)); }, dyes: ['#494549', '#8f8577', '#cdc1ad'],
  },
};
// The young dog: her shape, a smaller frame, and a coat nobody could mistake for hers. Russet, with a white chest, socks and blaze.
RIGS.dog = { ...RIGS.wolf, dyes: ['#4b2f20', '#80573a', '#e6d9c3'], shade(p, part, nz) { return part === 0 ? (p.z < -.5 ? .4 + .5 * sm(.3, .5, p.y) : sm(p.z < .02 ? .36 : .5, p.z < .02 ? .5 : .68, p.y - Math.max(0, p.z - .12) * .62 + nz * .12) * .92) : part === 1 ? sm(.17, .25, p.y + nz * .05) * .8 : Math.min(sm(.012, .03, Math.abs(p.x) + nz * .01), 1) * sm(.93, .975, p.y - Math.max(0, p.z - .64) * .25 + nz * .03) * .85; } };
const NAMES = Object.keys(RIGS.wolf.J);
for (const r of Object.values(RIGS)) { const e = r.end; r.at = NAMES.map(k => V(...r.J[k])); r.segs = NAMES.map(k => { const s = k.slice(-1), n = { hips: 'chest', chest: 'neck', neck: 'head', tail: 'tip' }[k] || { fa: 'fb', fb: 'fc', ha: 'hb', hb: 'hc' }[k.slice(0, 2)] + s, x = r.J[k][0]; return [V(...r.J[k]), k === 'head' ? V(...e[0]) : k === 'tip' ? V(...e[1]) : k.startsWith('fc') ? V(x, .03, r.paw.f[1]) : k.startsWith('hc') ? V(x, .03, r.paw.h[1]) : k.startsWith('ear') ? V(x * 1.3, r.J[k][1] + .08, r.J[k][2]) : V(...r.J[n])]; }); }
const far = (p, [a, b]) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / d.lengthSq())); return p.distanceTo(a.clone().addScaledVector(d, t)); };
const built = {};
function prepare(kind) {
  if (built[kind]) return built[kind]; const r = RIGS[kind], [dark, mid, pale] = r.dyes.map(q => new T.Color(q)), c = new T.Color(), p = V(0, 0, 0), hd = NAMES.indexOf('head');
  return built[kind] = [r.body, r.legs, r.head].map((list, part) => {
    const [len, layers, freq, h] = r.lengths[part], g = carve(list, h), a = g.attributes.position, n = a.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(a, i); let w;
      if (part === 2) { const ear = NAMES.indexOf(p.x > 0 ? 'earL' : 'earR'), y0 = r.J.earL[1], k = Math.abs(p.x) > r.J.earL[0] * .55 ? sm(y0, y0 + .035, p.y) : 0; w = [[hd, 1 - k], [ear, k]]; } else {
        w = r.segs.map((s, k) => { const nm = NAMES[k]; if (nm.startsWith('ear')) return [k, 0]; if (/[LR]$/.test(nm) && (nm.endsWith('L') ? 1 : -1) * p.x < -.012) return [k, 0]; if (part === 1 && !/^(f|h)[abc]/.test(nm)) return [k, 0]; const lim = /^(fa|ha)/.test(nm) ? .075 : 0; return [k, Math.exp(-(Math.max(0, far(p, s) + lim * (p.y > r.high ? 1 : 0)) ** 2) / r.soft)]; }).sort((x, y) => y[1] - x[1]).slice(0, 4);
      }
      const t = w.reduce((s, q) => s + q[1], 0) || 1; w.forEach(([k, v], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = v / t; });
      // dark saddle and brow, pale belly, legs, cheeks and muzzle
      const nz = (noise(p.x * 14 + 9, p.y * 14 + 9, p.z * 14 + 9) - .5) * .5, k = r.shade(p, part, nz, g.attributes.normal.getY(i));
      k < .5 ? c.copy(pale).lerp(mid, k * 2) : c.copy(mid).lerp(dark, Math.min(1, k * 2 - 1)); col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setAttribute('color', new T.BufferAttribute(col, 3)); const f = fur(g, len, layers, .55); f.userData.keep = 1; g.dispose(); return [f, freq];
  });
}

const rot = (v, a) => V(v.x, v.y * Math.cos(a) - v.z * Math.sin(a), v.y * Math.sin(a) + v.z * Math.cos(a)), ang = v => Math.atan2(v.z, v.y), R = Math.PI / 180;
// y, z: where the hips are. pitch: body tilt, chest: extra tilt further forward, neck and head: tilts, turn: look sideways. fl, fr, hl, hr: [y, z, foot tilt] of each paw.
const stand = { y: .67, z: -.36, pitch: 0, chest: 0, neck: 0, head: 0, turn: 0, tail: 0, tip: 0, roll: 0, tilt: 0, lift: 0, wag: 0, ears: 0, shut: 0, fl: [0, .31, 0], fr: [0, .31, 0], hl: [0, -.4, 0], hr: [0, -.4, 0] };
export const POSE = {
  stand: t => ({ ...stand, fl: [0, .33, 0], hl: [0, -.36, 0], neck: 2 * Math.sin(t * .9), turn: 14 * Math.sin(t * .35), tail: 5 * Math.sin(t * 1.7) }),
  sit: t => ({ ...stand, y: .235, z: -.24, pitch: -42, chest: -14, neck: 34, head: 44 + 2 * Math.sin(t), turn: 10 * Math.sin(t * .4), fl: [0, .17, 0], fr: [0, .15, 0], hl: [0, .06, 80], hr: [0, .06, 80], tail: -36, tip: -52 + 4 * Math.sin(t * 2) }),
  howl: t => ({ ...POSE.sit(t), neck: 12, head: -12 + 2 * Math.sin(t * 2), turn: 0 }),
  rest: t => ({ ...stand, y: .2, z: -.3, pitch: 3, chest: -6, neck: 24 + 2 * Math.sin(t * .8), head: 6, turn: 8 * Math.sin(t * .3), fl: [0, .52, -78], fr: [0, .56, -78], hl: [0, .0, 82], hr: [0, .0, 82], tail: 34, tip: 30 }),
  walk: t => { const s = t * 6.6, f = (o, z) => { const a = s + o; return [Math.max(0, Math.cos(a)) * .085, z + Math.sin(a) * .15, -Math.sin(a) * 16]; }; return { ...stand, y: .665 + .008 * Math.sin(s * 2), chest: 1.5 * Math.sin(s * 2), neck: 8 + 2 * Math.sin(s * 2), head: 4, fl: f(0, .3), fr: f(Math.PI, .3), hl: f(Math.PI * 1.5, -.4), hr: f(Math.PI * .5, -.4), tail: 5 * Math.sin(s) }; },
  trot: t => { const s = t * 10, f = (o, z) => { const a = s + o; return [Math.max(0, Math.cos(a)) * .12, z + Math.sin(a) * .2, -Math.sin(a) * 22]; }; return { ...stand, y: .67 + .016 * Math.sin(s * 2), neck: 2 + 3 * Math.sin(s * 2), head: 2, fl: f(0, .3), fr: f(Math.PI, .3), hl: f(Math.PI, -.38), hr: f(0, -.38), tail: 24, tip: 6 + 6 * Math.sin(s), wag: 12 * Math.sin(s * .5) }; },
  run: t => { const s = t * 15, f = (o, z, r) => { const a = s + o; return [Math.max(0, Math.cos(a)) * .2 + .05 * Math.max(0, Math.sin(s + 1)), z + Math.sin(a) * r, -Math.sin(a) * 34]; }; return { ...stand, y: .66 + .06 * Math.sin(s + 1), pitch: 9 * Math.sin(s - .4), chest: -8 * Math.sin(s + .5), neck: 22 - 8 * Math.sin(s), head: -12 + 4 * Math.sin(s), fl: f(0, .34, .36), fr: f(.55, .34, .36), hl: f(3.5, -.3, .36), hr: f(4, -.3, .36), tail: 36 + 8 * Math.sin(s), tip: 14 }; },
  bow: t => { const h = Math.max(0, Math.sin(t * 5)) * .02; return { ...stand, y: .68 + h, z: -.3, pitch: 25, chest: 7, neck: -28, head: 2 + 3 * Math.sin(t * 5), turn: 9 * Math.sin(t * 1.3), fl: [0, .6, -52], fr: [0, .55, -52], hl: [0, -.4, 0], hr: [0, -.32, 0], tail: 46, tip: 20, wag: 38 * Math.sin(t * 15) }; },
  sleep: t => ({ ...POSE.rest(0), neck: 62 + 1.2 * Math.sin(t * .9), head: -34, turn: 10, wag: 26, tail: 30, shut: 1 }),
  stir: t => ({ ...POSE.rest(0), neck: 30 + 3 * Math.sin(t * 1.1), head: 2 + 3 * Math.sin(t * .8), turn: -30 + 4 * Math.sin(t * .7), tail: 30, tip: 26 }),   // awake, but only just
  up: t => ({ ...POSE.sit(t), neck: 22, head: 18 + 2 * Math.sin(t), turn: 0, wag: 30 * Math.sin(t * 11), tail: -30 }),
  lean: t => ({ ...POSE.sit(t), chest: -4, neck: 46, head: 40, turn: 4 * Math.sin(t * 3), wag: 18 * Math.sin(t * 9) }),
  happy: t => ({ ...stand, neck: -4, head: -4 + 2 * Math.sin(t * 6), turn: 10 * Math.sin(t * .8), tail: 40, tip: 14, wag: 40 * Math.sin(t * 13) }),
  guard: t => ({ ...stand, y: .62, pitch: 7, chest: 6, neck: 38, head: -20, tail: 34, tip: 8, fl: [0, .39, 0], fr: [0, .25, 0], hl: [0, -.34, 0], hr: [0, -.5, 0], lift: 0, shake: .004 }),
  // front paws up on something, stretching to see
  paws: t => ({ ...stand, y: .56, z: -.3, pitch: -46, chest: -6, neck: 34, head: 22 + 3 * Math.sin(t * 2), fl: [.5, .32, 10], fr: [.5, .3, 10], hl: [0, -.34, 0], hr: [0, -.22, 0], tail: 26, tip: 10, wag: 36 * Math.sin(t * 14) }),
  // hanging on with her teeth, everything leaning back
  tug: t => { const s = Math.sin(t * 13), g = Math.max(0, Math.sin(t * 2.6)); return { ...stand, y: .5 - .05 * g, z: -.4 - .07 * g, pitch: 10, chest: 4, neck: -2, head: 8 + 5 * g, turn: 13 * s * g, fl: [0, .5, -26], fr: [0, .42, -22], hl: [0, -.36, 0], hr: [0, -.24, 0], tail: 44, tip: 18, wag: 26 * Math.sin(t * 16) }; },
  // nose right down in it
  dip: t => ({ ...stand, y: .66, z: -.36, pitch: 15, chest: 12, neck: 42 + 3 * Math.sin(t * 7), head: 14 + 4 * Math.sin(t * 9), turn: 5 * Math.sin(t * 5), fl: [0, .4, 0], fr: [0, .28, 0], tail: 36, tip: 10, wag: 30 * Math.sin(t * 12) }),
  eat: t => ({ ...POSE.sit(t), neck: 36, head: 40 + 4 * Math.sin(t * 9), turn: 0, tail: -30, wag: 22 * Math.sin(t * 9) }),
  // the picture of innocence
  away: t => ({ ...POSE.sit(t), neck: 26, head: 24, turn: 52 + 3 * Math.sin(t * .8), ears: 14, tail: -30, wag: 10 * Math.sin(t * 6) }),
  look: t => ({ ...POSE.sit(t), neck: 24, head: 14 + 1.5 * Math.sin(t), turn: 0, tilt: 17 * sm(-.25, .25, Math.sin(t * 1.5)) - 4, ears: -6, tail: -30, wag: 20 * Math.sin(t * 9) }),
  // over on her back, all feet
  flop: t => ({ ...stand, y: .24, z: -.3, pitch: 0, chest: -4, neck: 6, head: -18, turn: 16 * Math.sin(t * 5), fl: [.02 + .05 * Math.sin(t * 13), .3, 40], fr: [.02 + .05 * Math.cos(t * 12), .22, 40], hl: [.02 + .06 * Math.cos(t * 14), -.3, 30], hr: [.02 + .06 * Math.sin(t * 13), -.42, 30], roll: 168 + 10 * Math.sin(t * 5), lift: .42, tail: 20, wag: 24 * Math.sin(t * 12), free: 1 }),
  // down flat, with her chin on whatever is there. neck is worked out by rest()
  chin: t => ({ ...POSE.rest(0), neck: 34, head: 0, turn: 0, shut: 1, tail: 30, tip: 30, wag: 24 + 6 * Math.max(0, Math.sin(t * .8)) }),
  // tucked down inside a coat: only the head and the front paws come out
  bundle: t => ({ ...stand, y: .5, z: -.1, pitch: -62, chest: -6, neck: 40 + 1.5 * Math.sin(t * .9), head: 20 + 3 * Math.sin(t * .7), turn: 13 * Math.sin(t * .8), tilt: 5 * Math.sin(t * .55), fl: [.66, .3, -30], fr: [.64, .28, -30], ears: 8, tuck: 1 }),
  // gone. Lying where she stood guard, as if asleep
  gone: () => ({ ...POSE.rest(0), neck: 58, head: -30, turn: 8, tail: 30, tip: 30, wag: 24, ears: 16, shut: 1, calm: 1 }),
  still: () => ({ ...stand, y: 0, z: -.36, pitch: 2, chest: 5, neck: 26, head: 10, tail: -8, tip: -10, fl: [.1, .5, -20], fr: [.17, .42, -20], hl: [.06, -.5, 10], hr: [.14, -.4, 10], roll: 84, lift: .125, free: 1, shut: 1 }),
};
export class Wolf {
  // o: pup, scale, act, happy (tongue out), color
  constructor(o = {}) {
    const kind = o.pup ? 'pup' : o.dog ? 'dog' : 'wolf', r = this.r = RIGS[kind], J = r.J; this.off = (a, b) => V(...J[a]).sub(V(...J[b]));
    this.group = new T.Group(); this.root = new T.Group(); this.group.add(this.root); this.bones = NAMES.map(() => new T.Bone()); this.bones.forEach(b => this.root.add(b)); this.b = Object.fromEntries(NAMES.map((n, i) => [n, this.bones[i]])); this.t = Math.random() * 3; this.flap = 0; this.flapV = 0; this.blinkAt = 1 + Math.random() * 2; this.over = null;
    const skel = this.skel = new T.Skeleton(this.bones, r.at.map(p => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
    for (const [g, freq] of prepare(kind)) { const m = new T.SkinnedMesh(g, furMat(o.color || '#ffffff', null, freq, { vertexColors: true })); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.root.add(m); m.bind(skel, new T.Matrix4()); }
    const hd = V(...J.head), put = (g, m, x, y, z, to = this.b.head) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); if (to === this.b.head) q.position.sub(hd); to.add(q); return q; }, black = new T.MeshStandardMaterial({ color: '#15120f', roughness: .3 });
    { const [x, y, z, q] = r.nose, nose = put(new T.SphereGeometry(q, 14, 10), black, x, y, z); nose.scale.set(1.15, .85, .9); } this.lids = [];
    // eyes: a dark rim, an amber iris, a big pupil, a spark of light, and a lid that comes down
    { const [ex, ey, ez, er] = r.eye, turn = kind === 'pup' ? .42 : .55, iris = new T.MeshStandardMaterial({ color: kind === 'wolf' ? '#e0a03a' : '#8a5a22', roughness: .12, emissive: '#7a4a08', emissiveIntensity: kind === 'pup' ? .35 : .6 }), spark = new T.MeshBasicMaterial({ color: '#ffffff' }), lid = new T.MeshStandardMaterial({ color: kind === 'pup' ? '#3b3631' : kind === 'dog' ? '#7a4524' : '#55524e', roughness: 1 });
      for (const s of [1, -1]) { const g = new T.Group(); g.position.set(s * ex, ey, ez).sub(hd); g.rotation.set(-.12, s * turn, 0); this.b.head.add(g); put(new T.SphereGeometry(er, 16, 12), black, 0, 0, 0, g); const i = put(new T.SphereGeometry(er * .74, 16, 12), iris, 0, 0, er * .36, g); i.scale.z = .9; const p = put(new T.SphereGeometry(er * (kind === 'pup' ? .5 : .36), 14, 10), black, 0, 0, er * .74, g); p.scale.z = .75; put(new T.SphereGeometry(er * .15, 8, 6), spark, er * .22 - s * er * .05, er * .3, er * 1.0, g); const l = put(new T.SphereGeometry(er * 1.12, 18, 9, 0, 6.2832, 0, 1.75), lid, 0, 0, 0, g); l.visible = false; this.lids.push(l); } }
    { const [x, y, z, q] = r.tongue; this.tongue = put(new T.SphereGeometry(q, 10, 8), new T.MeshStandardMaterial({ color: '#c9606a', roughness: .45 }), x, y, z); this.tongue.scale.set(1, 1.9, .5); this.tongue.rotation.x = -.5; this.tongue.visible = !!o.happy; }
    if (o.scale) this.group.scale.setScalar(o.scale); this.act = o.act || 'stand'; this.pose(this.want());
  }
  want() { const p = POSE[this.act](this.t); return this.over ? { ...p, ...this.over } : p; }
  // Moves blend into each other, so she never snaps from one to the next
  to(act, d = .3) { if (act === this.act) return; this.from = this.last; this.act = act; this.k = 0; this.d = d; }
  tick(dt) {
    this.t += dt; let p = this.want(); if (this.from) { this.k += dt / this.d; if (this.k >= 1) this.from = null; else { const k = this.k * this.k * (3 - 2 * this.k), a = this.from, m = (x, y) => typeof x === 'number' ? x + (y - x) * k : Array.isArray(x) ? x.map((v, i) => m(v, y[i])) : y; p = Object.fromEntries(Object.keys(p).map(q => [q, m(a[q] ?? p[q], p[q])])); } }
    // ears are soft: they lag behind the head and bounce
    const y = this.b.head.position.y, vy = dt > 0 ? (y - (this.hy ?? y)) / dt : 0; this.hy = y; this.flapV += (-this.flap * 190 - this.flapV * 11 + Math.max(-9, Math.min(9, vy)) * 130) * dt; this.flap = Math.max(-34, Math.min(40, this.flap + this.flapV * dt));
    if (this.t > this.blinkAt + .2) this.blinkAt = this.t + 1.6 + Math.random() * 3; this.pose(p); if (this.tongue.visible) this.tongue.scale.y = 1.9 + .3 * Math.sin(this.t * 14);
  }
  carry(o, x = 0, y = 0, z = 0) { const m = this.r.mouth; o.position.set(m[0] + x, m[1] + y, m[2] + z); o.rotation.set(0, 0, Math.PI / 2); this.b.head.add(o); return o; }   // in her teeth
  // Where a spot on her body is right now, in the world. p is where it would be if she stood still, in her own metres.
  spot(bone, p) { this.group.updateMatrixWorld(true); return V(...p).sub(V(...this.r.J[bone])).applyMatrix4(this.b[bone].matrixWorld); }
  // Bends her neck until her chin is at this height
  chinTo(y) { this.over ??= {}; let a = -10, b = 100; for (let i = 0; i < 11; i++) { const m = (a + b) / 2; this.over.neck = m; this.pose(this.want()); this.spot('head', this.r.chin).y > y ? a = m : b = m; } }
  pose(p) {
    this.last = p; const J = this.r.J, PAW = this.r.paw, [ky, kz] = this.r.fit, off = this.off, b = this.b, set = (n, pos, a, yaw = 0) => { b[n].position.copy(pos); b[n].quaternion.setFromAxisAngle(X, a * R); if (yaw) b[n].quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw * R)); return pos; }, br = p.calm ? 0 : Math.sin(this.t * 1.9) * (p.shut ? .014 : .006);
    const H = set('hips', V(0, p.y * ky, p.z * kz), p.pitch), c = p.pitch + p.chest, C = set('chest', H.clone().add(rot(off('chest', 'hips'), p.pitch * R)), c), n = c + p.neck, Nk = set('neck', C.clone().add(rot(off('neck', 'chest'), c * R)), n, p.turn * .4);
    b.chest.scale.set(1 + br, 1 + br, 1); const yaw = q => q.applyAxisAngle(V(0, 1, 0), p.turn * .4 * R); set('head', Nk.clone().add(yaw(rot(off('head', 'neck'), n * R))), c + p.neck * .4 + p.head, p.turn); if (p.tilt) b.head.quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), p.tilt * R));
    for (const [k, s] of [['earL', 1], ['earR', -1]]) { b[k].position.copy(off(k, 'head').applyQuaternion(b.head.quaternion)).add(b.head.position); b[k].quaternion.copy(b.head.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-((p.ears || 0) + this.flap) * R, 0, -s * Math.max(0, (p.ears || 0) * .8 + Math.abs(this.flap) * .5) * R))); }
    { const bt = (this.t - this.blinkAt) / .17, k = Math.max(p.shut || 0, bt > 0 && bt < 1 ? Math.sin(bt * Math.PI) : 0); for (const l of this.lids) { l.visible = k > .04; l.rotation.x = -1 + 1.95 * k; } }
    const Tl = set('tail', H.clone().add(rot(off('tail', 'hips'), p.pitch * R)), p.pitch + p.tail, p.wag); set('tip', Tl.clone().add(rot(off('tip', 'tail'), (p.pitch + p.tail) * R).applyAxisAngle(V(0, 1, 0), p.wag * R)), p.pitch + p.tail + p.tip, p.wag * 1.5);
    for (const [leg, from, a, base] of [['f', 'chest', c, C], ['h', 'hips', p.pitch, H]]) for (const k of ['L', 'R']) {
      const [fy, fz, ft] = p[leg + k.toLowerCase()], [A, B, D] = ['a', 'b', 'c'].map(q => leg + q + k), S = base.clone().add(rot(off(A, from), a * R)), paw0 = V(J[D][0], PAW[leg][0], PAW[leg][1]), foot = V(J[D][0], fy * ky + PAW[leg][0], fz * kz), down = paw0.clone().sub(V(...J[D])), W = foot.clone().sub(rot(down, ft * R));
      const u = off(B, A), v = off(D, B); u.x = v.x = 0; const l1 = u.length(), l2 = v.length(), d = W.clone().sub(S); d.x = 0; const L = Math.min(l1 + l2 - .002, Math.max(Math.abs(l1 - l2) + .01, d.length())), e = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))) * (leg === 'f' ? 1 : -1), dir = ang(d) , a1 = dir + e, K = S.clone().add(V(J[B][0] - J[A][0], Math.cos(a1) * l1, Math.sin(a1) * l1)), end = S.clone().add(V(J[D][0] - J[A][0], Math.cos(dir) * L, Math.sin(dir) * L));
      set(A, S, (a1 - ang(u)) / R); set(B, K, (ang(end.clone().sub(K)) - ang(v)) / R); set(D, end, ft);
    }
    if (p.tuck || this.tucked) { this.tucked = !!p.tuck; for (const n of NAMES) if (/^(hips|tail|tip|h[abc])/.test(n)) { b[n].scale.setScalar(p.tuck ? .02 : 1); if (p.tuck) b[n].position.copy(C); } }
    this.root.rotation.z = p.roll * R; this.root.position.set(p.shake ? (Math.random() - .5) * p.shake : 0, p.lift * ky, 0);
  }
  free() { this.group.removeFromParent(); this.group.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); o.material?.dispose?.(); }); this.skel.dispose(); }
}
