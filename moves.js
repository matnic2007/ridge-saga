// Every exercise: what to do, which muscles it trains, and how the character shows it.
// Coordinates are [outward, up, forward] in metres. Hands: 'w' = from the shoulder, 't' = from the shoulder but tilting with the torso, 'g' = a fixed spot on the ground.
const P = (o = {}) => { const e = o.el || [.25, -.15, -1], k = o.kn || [.16, 0, 1], h = o.h || [.05, -.59, .04, 'w'], f = o.f || [.12, 0, 0]; return { hip: [0, .925, 0], pitch: 0, roll: 0, twist: 0, bend: 0, nod: 0, hl: h, hr: h, fl: f, fr: f, el: e, er: e, kl: k, kr: k, fpl: 0, fpr: 0, grip: 0, gripUp: 0, arc: 0, ...o }; };
const mix = (a, b, t) => { const o = { ...a }; for (const k in a) { const x = a[k], y = b[k] ?? x; o[k] = typeof x === 'number' ? x + (y - x) * t : Array.isArray(x) ? x.map((v, i) => typeof v === 'number' ? v + (y[i] - v) * t : t < .5 ? v : y[i]) : t < .5 ? x : y; } return o; };
export { P, mix };
export const flip = p => ({ ...p, hip: [-p.hip[0], p.hip[1], p.hip[2]], roll: -p.roll, twist: -p.twist, turn: -(p.turn || 0), hl: p.hr, hr: p.hl, fl: p.fr, fr: p.fl, el: p.er, er: p.el, kl: p.kr, kr: p.kl, fpl: p.fpr, fpr: p.fpl });
const ease = t => t * t * (3 - 2 * t);
// Loop through keyframes: [time 0..1, pose]
export const track = keys => u => { u = ((u % 1) + 1) % 1; for (let i = 0; i < keys.length; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1] || [1, keys[0][1]]; if (u <= t1) return mix(a, b, ease((u - t0) / Math.max(1e-4, t1 - t0))); } return keys[0][1]; };
// Start, work, short hold, return. `at` is when the hard part is done.
const rep = (a, b, at = .42, hold = .56) => track([[0, a], [.06, a], [at, b], [hold, b], [.96, a]]);
const down = (a, b) => track([[0, a], [.06, a], [.44, b], [.54, b], [.92, a]]);

const goblet = [-.15, -.15, .25, 't'], gEl = [.35, -1, -.1], mid = (y, z) => [-.17, y, z, 'w'], hang = [.06, -.59, .05, 'w'], rackH = [.0, -.02, .17, 't'], rackE = [.25, -1, .35];
const LIE = { lie: 1, hip: [0, .125, 0], pitch: -90, f: [.13, 0, .42], kn: [.12, 1, .2], nod: 8 };
const lie = o => P({ ...LIE, ...o });
const PLANK = { lie: 1, kn: [0, -1, .15], fpl: 78, fpr: 78, nod: -14 };
export const walk = (o = {}, step = .3, lift = .13, lean = 3) => u => {
  const a = u * Math.PI * 2, leg = s => { const w = a + (s > 0 ? 0 : Math.PI); return [.095, Math.max(0, Math.cos(w)) * lift, Math.sin(w) * step]; }, tip = s => { const w = a + (s > 0 ? 0 : Math.PI); return Math.sin(w) < -.3 ? -Math.sin(w) * 34 : -Math.max(0, Math.cos(w)) * 6; };
  const sw = Math.sin(a) * .24, p = P({ hip: [0, .9 + .018 * Math.cos(a * 2), 0], pitch: lean, twist: Math.sin(a) * 6, ...o, fl: leg(1), fr: leg(-1), fpl: tip(1), fpr: tip(-1), kn: [.05, 0, 1] });
  p.fpl = tip(1); p.fpr = tip(-1); if (!o.h && !o.hl) { p.hl = [.06, -.54, .06 - sw, 'w']; p.hr = [.06, -.54, .06 + sw, 'w']; } return p;
};
const march = u => { const a = u * Math.PI * 2, l = Math.max(0, Math.sin(a)), r = Math.max(0, -Math.sin(a)); return P({ fl: [.1, l * .4, l * .2], fr: [.1, r * .4, r * .2], fpl: l * 20, fpr: r * 20, hl: [.05, -.42 + r * .18, .05 + r * .28, 'w'], hr: [.05, -.42 + l * .18, .05 + l * .28, 'w'] }); };
const splitFeet = { fl: [.1, 0, .34], fr: [.1, 0, -.42], fpl: 0, fpr: 42 };

const A = {
  squat: down(P({ h: goblet, el: gEl, f: [.17, 0, 0], kn: [.4, 0, 1], gripUp: 1 }), P({ hip: [0, .44, -.2], pitch: 26, h: goblet, el: gEl, f: [.17, 0, 0], kn: [.5, 0, 1], gripUp: 1 })),
  airsquat: track([[0, P({ f: [.15, 0, 0] })], [.05, P({ f: [.15, 0, 0] })], [.36, P({ hip: [0, .44, -.22], pitch: 30, h: [-.08, -.08, .55, 'w'], f: [.15, 0, 0], kn: [.4, 0, 1] })], [.44, P({ hip: [0, .44, -.22], pitch: 30, h: [-.08, -.08, .55, 'w'], f: [.15, 0, 0], kn: [.4, 0, 1] })], [.7, P({ f: [.15, 0, 0] })], [.8, P({ hip: [0, .99, .03], f: [.15, .065, 0], fpl: 32, fpr: 32 })], [.88, P({ hip: [0, .99, .03], f: [.15, .065, 0], fpl: 32, fpr: 32 })]]),
  split: down(P({ hip: [0, .83, -.03], h: hang, ...splitFeet }), P({ hip: [0, .5, -.05], pitch: 6, h: hang, ...splitFeet, fpr: 62, fr: [.1, .05, -.42] })),
  lunge: track([[0, P({ h: hang })], [.3, P({ hip: [0, .72, -.08], h: hang, fr: [.1, .1, -.35], fpr: 30 })], [.46, P({ hip: [0, .5, -.2], pitch: 8, h: hang, fr: [.1, .05, -.6], fpr: 62 })], [.54, P({ hip: [0, .5, -.2], pitch: 8, h: hang, fr: [.1, .05, -.6], fpr: 62 })], [.72, P({ hip: [0, .74, -.08], h: hang, fr: [.1, .1, -.32], fpr: 30 })], [.94, P({ h: hang })]]),
  sumosquat: down(P({ hip: [0, .87, 0], h: mid(-.58, .06), f: [.32, 0, 0], kn: [.9, 0, 1] }), P({ hip: [0, .49, -.1], pitch: 14, h: mid(-.56, .1), f: [.32, 0, 0], kn: [1.1, 0, 1] })),
  frontsquat: down(P({ h: rackH, el: rackE, f: [.16, 0, 0], grip: 0 }), P({ hip: [0, .45, -.19], pitch: 20, h: rackH, el: rackE, f: [.16, 0, 0], kn: [.45, 0, 1] })),
  deadlift: rep(P({ hip: [0, .6, -.24], pitch: 54, h: [.03, -.59, .06, 'w'], nod: 10 }), P({ h: [.03, -.59, .09, 'w'] })),
  rdl: down(P({ h: [-.02, -.58, .12, 'w'], grip: 1 }), P({ hip: [0, .82, -.24], pitch: 70, h: [-.02, -.59, .0, 'w'], grip: 1, nod: 12 })),
  swing: track([[0, P({ hip: [0, .76, -.24], pitch: 60, h: [-.17, -.38, -.4, 'w'], f: [.2, 0, 0], kn: [.3, 0, 1], arc: -.35 })], [.4, P({ h: [-.17, -.03, .58, 'w'], f: [.2, 0, 0], arc: .95 })], [.52, P({ h: [-.17, -.0, .58, 'w'], f: [.2, 0, 0], gripUp: 1 })]]),
  bridge: rep(lie({ h: [-.1, -.47, .17, 't'], el: [1, 0, .4] }), lie({ hip: [0, .37, .02], pitch: -122, h: [-.1, -.47, .17, 't'], el: [1, 0, .4], nod: 34 })),
  stagger: down(P({ h: [0, -.59, .08, 'w'], fr: [.1, .03, -.24], fpr: 34 }), P({ hip: [0, .8, -.24], pitch: 66, h: [0, -.59, .02, 'w'], fr: [.1, .03, -.24], fpr: 40, nod: 12 })),
  sumodl: rep(P({ hip: [0, .52, -.18], pitch: 44, h: mid(-.58, .02), f: [.32, 0, 0], kn: [.9, 0, 1], nod: 8 }), P({ hip: [0, .87, 0], h: mid(-.58, .07), f: [.32, 0, 0], kn: [.9, 0, 1] })),
  ohp: rep(P({ h: [.05, .03, .12, 't'], el: [.5, -1, .25], grip: 1 }), P({ h: [-.03, .6, .02, 't'], el: [1, -.2, .25], grip: 1 })),
  pushup: down(P({ ...PLANK, hip: [0, .5, -.5], pitch: 76, h: [.25, .05, .02, 'g'], el: [.9, -.7, -.35], f: [.09, .03, -1.24] }), P({ ...PLANK, hip: [0, .19, -.5], pitch: 87, h: [.25, .05, .02, 'g'], el: [.9, -.7, -.5], f: [.09, .03, -1.3] })),
  floorpress: rep(lie({ h: [.14, .19, .02, 'w'], el: [1, -.35, -.5], grip: 1 }), lie({ h: [-.03, .59, .0, 'w'], el: [1, -.35, -.5], grip: 1 })),
  press: rep(P({ hl: [.1, -.5, .1, 'w'], hr: [.05, .03, .12, 't'], er: [.5, -1, .25] }), P({ hl: [.1, -.5, .1, 'w'], hr: [-.03, .6, .02, 't'], er: [1, -.2, .25] })),
  pushpress: track([[0, P({ h: [.05, .03, .12, 't'], el: [.5, -1, .25], grip: 1 })], [.2, P({ hip: [0, .8, -.04], h: [.05, .03, .12, 't'], el: [.5, -1, .25], grip: 1, kn: [.3, 0, 1] })], [.4, P({ hip: [0, .95, 0], h: [-.03, .61, .02, 't'], el: [1, -.2, .25], grip: 1, f: [.12, .02, 0], fpl: 12, fpr: 12 })], [.58, P({ h: [-.03, .6, .02, 't'], el: [1, -.2, .25], grip: 1 })]]),
  row: rep(P({ hip: [0, .8, -.24], pitch: 66, hl: [.12, .5, .42, 'g'], hr: [0, -.58, .04, 'w'], fr: [.12, 0, -.2], nod: 8 }), P({ hip: [0, .8, -.24], pitch: 64, twist: -8, hl: [.12, .5, .42, 'g'], hr: [.05, -.16, -.2, 'w'], er: [.25, 0, -1], fr: [.12, 0, -.2], nod: 8 })),
  bentrow: rep(P({ hip: [0, .8, -.24], pitch: 60, h: [0, -.58, .03, 'w'], nod: 10 }), P({ hip: [0, .8, -.24], pitch: 58, h: [.05, -.2, -.17, 'w'], el: [.35, 0, -1], nod: 10 })),
  fly: rep(P({ hip: [0, .8, -.24], pitch: 66, h: [-.06, -.56, .02, 'w'], el: [1, 0, -.6], nod: 10 }), P({ hip: [0, .8, -.24], pitch: 64, h: [.54, -.05, .04, 'w'], el: [0, 0, -1], nod: 10 })),
  pullover: down(lie({ h: [-.16, .57, .05, 'w'], el: [1, 0, .3], gripUp: 1 }), lie({ h: [-.15, .1, -.54, 'w'], el: [1, 0, .5], gripUp: 1 })),
  curl: rep(P({ h: [.05, -.58, .07, 'w'], el: [.1, -.6, -1], grip: 1, sup: 1 }), P({ h: [.03, -.05, .2, 'w'], el: [.1, -1, -.35], grip: 1, sup: 1 })),
  hammercurl: rep(P({ h: [.05, -.58, .07, 'w'], el: [.1, -.6, -1] }), P({ h: [.03, -.05, .2, 'w'], el: [.1, -1, -.35], gripUp: -.8 })),
  revcurl: rep(P({ h: [.03, -.58, .09, 'w'], el: [.1, -.6, -1], grip: 1 }), P({ h: [.02, -.12, .26, 'w'], el: [.15, -1, -.35], grip: 1 })),
  triceps: down(P({ h: [-.14, .59, .02, 't'], el: [.3, 1, .4], gripUp: 1 }), P({ h: [-.13, .13, -.2, 't'], el: [.25, 1, .35], gripUp: .7 })),
  lateral: rep(P({ h: [.07, -.58, .04, 'w'] }), P({ h: [.57, -.03, .1, 'w'], el: [0, -.2, -1] })),
  kickback: rep(P({ hip: [0, .8, -.24], pitch: 66, hl: [.12, .5, .42, 'g'], hr: [.03, -.34, -.12, 'w'], er: [.1, 0, -1], fr: [.12, 0, -.2], nod: 8 }), P({ hip: [0, .8, -.24], pitch: 66, hl: [.12, .5, .42, 'g'], hr: [.04, -.12, -.57, 'w'], er: [.1, 0, -1], fr: [.12, 0, -.2], nod: 8 })),
  frontraise: rep(P({ h: [-.01, -.58, .1, 'w'], grip: 1 }), P({ h: [-.02, -.02, .59, 'w'], grip: 1, el: [.4, -.5, -.6] })),
  carry: walk({ h: [.08, -.59, .02, 'w'], twist: 0 }, .24, .1), rack: walk({ h: goblet, el: gEl, gripUp: 1 }, .22, .1), waiter: walk({ hl: [.1, -.56, .05, 'w'], hr: [-.02, .6, .02, 't'], er: [1, -.2, .2] }, .22, .1),
  plank: u => { const y = Math.sin(u * 6.283) * .006; return P({ ...PLANK, hip: [0, .3 + y, -.5], pitch: 86, h: [.15, .05, .27, 'g'], el: [.15, .2, 1], f: [.09, .03, -1.3] }); },
  deadbug: track([[0, lie({ f: [.1, .42, .32], h: [-.02, .58, 0, 'w'] })], [.24, lie({ fl: [.1, .08, .74], fr: [.1, .42, .32], hl: [-.02, .58, 0, 'w'], hr: [.02, .06, -.57, 'w'] })], [.5, lie({ f: [.1, .42, .32], h: [-.02, .58, 0, 'w'] })], [.74, lie({ fr: [.1, .08, .74], fl: [.1, .42, .32], hr: [-.02, .58, 0, 'w'], hl: [.02, .06, -.57, 'w'] })]]),
  twist: track([[0, 1], [.5, -1]].map(([t, s]) => [t, P({ hip: [0, .12, 0], pitch: -34, twist: 48 * s, h: [-.17, -.3, .28, 't'], el: [.4, -1, 0], f: [.1, .0, .62], kn: [.05, 1, .3], gripUp: 1 })])),
  side: u => { const y = Math.sin(u * 6.283) * .008; return P({ lie: 1, hip: [0, .3 + y, 0], roll: -72, hl: [.5, .05, .27, 'g'], el: [1, -.3, -.6], hr: [.1, .57, .02, 'w'], er: [0, 0, -1], fl: [-.9, -.05, .02], fr: [.88, .08, -.03], kn: [0, 0, 1] }); },
  halo: u => { const a = u * 6.283, x = Math.sin(a) * .2, z = Math.cos(a) * .2; return P({ hl: [-.15 + x, .27, z, 't'], hr: [-.15 - x, .27, z, 't'], el: [1, -.4, .2], gripUp: 1 }); },
  crawl: u => { const a = u * 6.283, s = Math.sin(a) * .11, c = Math.cos(a), up = v => Math.max(0, v) * .07; return P({ ...PLANK, hip: [0, .5, -.42], pitch: 78, nod: -20, hl: [.17, .05 + up(c), .1 + s, 'g'], hr: [.17, .05 + up(-c), .1 - s, 'g'], el: [.5, -.4, -.5], fl: [.14, .04 + up(-c), -.62 - s], fr: [.14, .04 + up(c), -.62 + s], kn: [.3, -.5, 1], fpl: 62, fpr: 62 }); },
  march, walk: walk(), arms: u => { const a = u * 6.283; return P({ h: [.5 + .1 * Math.cos(a), .02 + .16 * Math.sin(a), .1 * Math.sin(a), 'w'], el: [0, -.3, -1] }); },
  hinge: down(P({ h: [.1, -.42, .1, 't'], el: [1, 0, -.4] }), P({ hip: [0, .84, -.22], pitch: 56, h: [.1, -.42, .1, 't'], el: [1, 0, -.4], nod: 8 })),
};
// Everything outside the workouts
const guard = P({ hip: [0, .84, 0], pitch: 10, twist: -18, fl: [.13, 0, .2], fr: [.16, 0, -.24], fpr: 12, hl: [-.02, -.2, .3, 'w'], hr: [.14, -.34, .16, 'w'], el: [.4, -1, -.3], kn: [.25, 0, 1] });
const once = keys => u => { u = Math.min(1, Math.max(0, u)); for (let i = 0; i < keys.length - 1; i++) if (u <= keys[i + 1][0]) return mix(keys[i][1], keys[i + 1][1], ease((u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); return keys.at(-1)[1]; };
const cg = o => ({ ...guard, ...P({ ...guard, ...o }) });
const swingEnd = cg({ hip: [0, .72, .16], pitch: 34, twist: 32, hr: [-.24, -.42, .42, 'w'], hl: [.24, -.3, -.2, 'w'], fl: [.13, 0, .42], fr: [.16, .04, -.3], fpr: 44 });
export const ACT = {
  // moments from the story, and jobs around camp
  split: track([[0, P({ hip: [0, .9, -.02], pitch: 4, hl: [-.08, -.42, .3, 'w'], hr: [-.12, -.3, .34, 'w'], f: [.2, 0, .02] })], [.34, P({ hip: [0, .92, 0], pitch: -10, hl: [-.12, .42, .04, 'w'], hr: [-.1, .52, -.06, 'w'], el: [.7, .4, .5], f: [.2, 0, .02], nod: -8 })], [.44, P({ hip: [0, .92, 0], pitch: -10, hl: [-.12, .42, .04, 'w'], hr: [-.1, .52, -.06, 'w'], el: [.7, .4, .5], f: [.2, 0, .02], nod: -8 })], [.54, P({ hip: [0, .76, -.14], pitch: 40, hl: [-.12, -.36, .4, 'w'], hr: [-.12, -.28, .46, 'w'], f: [.2, 0, .02], kn: [.3, 0, 1], nod: 14 })], [.72, P({ hip: [0, .78, -.13], pitch: 36, hl: [-.12, -.36, .4, 'w'], hr: [-.12, -.28, .46, 'w'], f: [.2, 0, .02], kn: [.3, 0, 1], nod: 12 })]]),
  toss: once([[0, P({ hr: [.08, -.4, .2, 'w'] })], [.34, P({ hip: [0, .88, -.06], pitch: -8, twist: -46, hr: [.3, .28, -.3, 'w'], er: [.8, 0, -.6], hl: [.1, -.05, .5, 'w'], fl: [.12, 0, .28], fr: [.14, 0, -.2] })], [.46, P({ hip: [0, .86, .1], pitch: 14, twist: 34, hr: [-.05, .3, .5, 'w'], er: [.8, 0, .2], hl: [.3, -.3, -.1, 'w'], fl: [.12, 0, .3], fr: [.14, .03, -.26], fpr: 34 })], [.62, P({ hip: [0, .84, .12], pitch: 22, twist: 40, hr: [-.2, -.2, .5, 'w'], hl: [.3, -.3, -.1, 'w'], fl: [.12, 0, .3], fr: [.14, .03, -.26], fpr: 34 })], [1, P({ h: [.09, -.565, .05, 'w'] })]]),
  fish: u => { const b = Math.sin(u * 6.283); return P({ lie: 1, hip: [0, .1, 0], pitch: 10 + b, nod: 6, fl: [.13, -.5, .4], fr: [.13, -.46, .36], kn: [.1, .5, 1], hr: [-.08, -.3 + .01 * b, .36, 'w'], er: [.4, -1, -.2], hl: [-.02, -.42, .3, 'w'] }); },
  pet: u => { const b = Math.sin(u * 12.566); return P({ lie: 1, hip: [0, .2, 0], pitch: 10, nod: 10, turn: -24, hl: [-.04, -.42, .32, 'w'], hr: [.3, -.14 + .04 * b, .34 + .05 * b, 'w'], er: [.4, -1, -.2], fl: [.2, 0, .42], fr: [.16, 0, .5], kn: [.5, .8, .4] }); },
  reach: u => P({ hip: [0, .46, -.08], pitch: 34 + Math.sin(u * 6.283), nod: 18, fl: [.15, .05, -.42], fr: [.15, .05, -.42], fpl: 80, fpr: 80, h: [-.03, -.33, .5, 'w'], el: [.5, -1, 0], kn: [.2, -.4, 1] }),
  cradle: walk({ h: [-.13, -.24, .24, 'w'], el: [.5, -1, -.2], twist: 0, nod: 14 }, .22, .1),
  sprint: walk({ pitch: 17, nod: -4 }, .5, .3, 17),
  asleep: u => P({ lie: 1, hip: [0, .13, 0], pitch: -84 + .6 * Math.sin(u * 6.283), nod: 24, turn: 28, fl: [.12, .02, .86], fr: [.14, .3 * 0, .8], kn: [.1, 1, .2], fpl: 0, fpr: 0, hl: [.34, -.4, .02, 't'], hr: [-.1, -.36, .1, 't'], el: [1, 0, -.6] }),
  play: u => { const b = Math.sin(u * 6.283), c = Math.sin(u * 12.566); return P({ hip: [.07 * b, .74 + .02 * c, -.1], pitch: 26, roll: 4 * b, h: [.3, -.26 + .05 * c, .34, 'w'], el: [.7, -.4, -.4], f: [.26, 0, 0], kn: [.4, 0, 1], nod: -4 }); },
  search: u => { const b = Math.sin(u * 6.283); return P({ hip: [0, .5, -.08], pitch: 32, fl: [.14, 0, .28], fr: [.14, .05, -.4], fpr: 70, hl: [-.02, -.3, .36, 'w'], hr: [.05 + .12 * b, -.5, .38, 'w'], kn: [.2, 0, 1], nod: 20, turn: 14 * b }); },
  idle: () => P({ h: [.09, -.565, .05, 'w'], hip: [0, .92, 0], fl: [.14, 0, .04], fr: [.15, 0, -.05] }),
  weak: u => { const b = Math.sin(u * 6.283); return P({ hip: [.02, .89, -.02], pitch: 8 + b, roll: 2, nod: 17 + 2 * b, h: [-.01, -.57, .1, 'w'], el: [.2, 0, -1], fl: [.1, 0, .06], fr: [.13, 0, -.06], kn: [.02, 0, 1], shoulder: [.02, -.1, .16, 't'] }); },
  sitting: () => P({ lie: 1, hip: [0, .2, 0], pitch: 12, nod: 8, h: [-.06, -.42, .34, 'w'], fl: [.2, 0, .42], fr: [.16, 0, .5], kn: [.5, .8, .4] }),
  mourn: u => P({ hip: [0, .46, -.08], pitch: 38 + 1.5 * Math.sin(u * 6.283), nod: 30, fl: [.15, .05, -.42], fr: [.15, .05, -.42], fpl: 80, fpr: 80, h: [-.04, -.47, .3, 'w'], el: [.4, 0, -1], kn: [.2, -.4, 1] }),
  fallen: u => P({ lie: 1, hip: [0, .17, -.05], pitch: 74, fl: [.14, .02, -.8], fr: [.16, .02, -.7], fpl: 80, fpr: 80, hl: [.12, .02, .75, 'g'], hr: [.2, .02, .58, 'g'], el: [1, .2, -.3], kn: [.1, -1, 0], nod: -26 + 4 * Math.sin(u * 6.283) }),
  back: once([[0, guard], [.36, cg({ hip: [0, .8, -.06], pitch: 6, twist: -58, hr: [.5, .02, -.02, 'w'], er: [.2, -.6, -.6], hl: [.1, -.25, .3, 'w'] })], [.52, cg({ hip: [0, .78, .14], pitch: 18, twist: 44, hr: [-.44, -.06, .36, 'w'], er: [.3, -.5, .6], fl: [.13, 0, .38] })], [.68, cg({ hip: [0, .78, .14], pitch: 18, twist: 44, hr: [-.44, -.06, .36, 'w'], er: [.3, -.5, .6], fl: [.13, 0, .38] })], [1, guard]]),
  dodge: once([[0, guard], [.3, cg({ hip: [.16, .66, -.06], pitch: 20, roll: -24, twist: -10, fl: [.3, 0, .16], fr: [.1, 0, -.2] })], [.6, cg({ hip: [.12, .72, -.04], pitch: 16, roll: -14, twist: -10, fl: [.3, 0, .16], fr: [.1, 0, -.2] })], [1, guard]]),
  parry: once([[0, guard], [.16, cg({ hip: [0, .82, .06], pitch: 4, twist: 26, hr: [-.2, .06, .42, 'w'], er: [.8, -.6, .2], hl: [.06, -.16, .3, 'w'] })], [.5, cg({ hip: [0, .82, .04], pitch: 4, twist: 14, hr: [-.1, .14, .4, 'w'], er: [.8, -.6, .2], hl: [.06, -.16, .3, 'w'] })], [1, guard]]),
  reel: u => { const b = Math.sin(u * 6.283); return cg({ hip: [.04 * b, .74, -.16], pitch: 22 + 4 * b, roll: 5 * b, nod: 18, hl: [.12, -.5, .16, 'w'], hr: [.2, -.52, .1, 'w'], el: [.4, 0, -1], fr: [.18, 0, -.3] }); },
  hips: () => P({ shoulder: [.09, -.15, .17, 't'], h: [.12, -.4, .06, 't'], el: [1, .1, -.4], fl: [.17, 0, .04], fr: [.17, 0, -.04], nod: -4 }),
  guard: u => ({ ...guard, hip: [0, .84 + .012 * Math.sin(u * 6.283), 0] }),
  chop: once([[0, guard], [.38, cg({ hip: [0, .9, -.06], pitch: -10, twist: -42, hr: [.12, .5, -.14, 'w'], er: [.8, .2, .3], hl: [0, -.1, .45, 'w'] })], [.52, swingEnd], [.68, swingEnd], [1, guard]]),
  slash: once([[0, guard], [.36, cg({ hip: [0, .8, -.06], pitch: 12, twist: 52, hr: [-.42, .0, .22, 'w'], er: [.2, -.4, .6], hl: [.2, -.3, .1, 'w'] })], [.52, cg({ hip: [0, .78, .14], pitch: 18, twist: -46, hr: [.52, -.08, .18, 'w'], er: [.2, -1, -.4], fl: [.13, 0, .38] })], [.68, cg({ hip: [0, .78, .14], pitch: 18, twist: -46, hr: [.52, -.08, .18, 'w'], fl: [.13, 0, .38] })], [1, guard]]),
  leap: once([[0, guard], [.2, cg({ hip: [0, .55, -.1], pitch: 40, hr: [.2, -.5, -.1, 'w'], hl: [.1, -.5, .1, 'w'] })], [.42, cg({ hip: [0, 1.42, .2], pitch: -14, twist: 0, hr: [-.1, .56, -.12, 'w'], er: [.9, 0, .4], hl: [-.14, .54, -.1, 'w'], fl: [.12, .55, .1], fr: [.12, .38, -.2], fpl: 24, fpr: 50 })], [.55, cg({ hip: [0, .56, .42], pitch: 52, twist: 6, hr: [-.14, -.4, .42, 'w'], hl: [-.1, -.38, .4, 'w'], fl: [.18, 0, .7], fr: [.16, .05, .0], fpr: 50 })], [.74, cg({ hip: [0, .56, .42], pitch: 52, twist: 6, hr: [-.14, -.4, .42, 'w'], hl: [-.1, -.38, .4, 'w'], fl: [.18, 0, .7], fr: [.16, .05, .0], fpr: 50 })], [1, guard]]),
  hit: once([[0, guard], [.18, cg({ hip: [0, .82, -.22], pitch: -22, twist: 24, nod: -20, hl: [.25, -.15, .2, 'w'], hr: [.35, -.2, .1, 'w'] })], [1, guard]]),
  die: once([[0, guard], [.25, cg({ hip: [0, .7, -.2], pitch: -24, hl: [.4, .1, .1, 'w'], hr: [.4, .1, .1, 'w'], nod: -20 })], [.55, P({ hip: [0, .46, -.1], pitch: 6, fl: [.14, .05, -.42], fr: [.14, .05, -.42], fpl: 80, fpr: 80, h: [.15, -.55, .1, 'w'], kn: [.2, -.4, 1], nod: 30 })], [1, P({ lie: 1, hip: [0, .13, -.05], pitch: 86, fl: [.14, .02, -.85], fr: [.16, .02, -.85], fpl: 80, fpr: 80, h: [.3, -.05, .3, 'w'], kn: [.1, -1, 0], nod: 0 })]]),
  block: once([[0, guard], [.18, cg({ hip: [0, .78, -.1], pitch: -4, twist: 0, hl: [-.1, .06, .34, 'w'], hr: [-.04, .1, .3, 'w'], el: [.7, -1, 0] })], [.65, cg({ hip: [0, .78, -.1], pitch: -4, twist: 0, hl: [-.1, .06, .34, 'w'], hr: [-.04, .1, .3, 'w'], el: [.7, -1, 0] })], [1, guard]]),
  kneel: once([[0, guard], [.35, cg({ hip: [0, .7, -.2], pitch: -14, hl: [.35, -.2, .1, 'w'], hr: [.35, -.2, .1, 'w'], nod: -10 })], [1, P({ hip: [0, .5, -.08], pitch: 24, fl: [.14, 0, .28], fr: [.14, .05, -.4], fpr: 70, hl: [-.05, -.3, .36, 'w'], hr: [.14, -.52, .2, 'w'], kn: [.2, 0, 1], nod: 24 })]]),
  cheer: track([[0, P({ h: [.2, .52, .06, 'w'], el: [1, 0, -.2], nod: -14 })], [.5, P({ hip: [0, .87, 0], h: [.24, .42, .1, 'w'], el: [1, 0, -.2], nod: -8, kn: [.3, 0, 1] })]]),
  flex: track([[0, P({ hip: [0, .9, 0], h: [.24, .24, .05, 'w'], el: [1, .1, -.1], f: [.17, 0, 0], nod: -5 })], [.5, P({ hip: [0, .89, 0], h: [.2, .2, .08, 'w'], el: [1, .22, -.1], f: [.17, 0, 0], twist: 7, nod: -3 })]]),
  flex2: track([[0, P({ hip: [0, .88, 0], pitch: 10, h: [-.1, -.42, .24, 'w'], el: [1, .1, -.1], f: [.17, 0, 0], nod: -4 })], [.5, P({ hip: [0, .86, 0], pitch: 15, h: [-.13, -.4, .26, 'w'], el: [1, .16, -.1], f: [.17, 0, 0], nod: -6 })]]),
  roar: once([[0, guard], [.35, cg({ hip: [0, .78, -.04], pitch: 22, h: [.2, -.4, .1, 'w'], hl: [.2, -.4, .1, 'w'], hr: [.2, -.4, .1, 'w'] })], [.55, cg({ hip: [0, .9, 0], pitch: -16, twist: 0, hl: [.42, -.05, .05, 'w'], hr: [.42, -.05, .05, 'w'], nod: -14 })], [.85, cg({ hip: [0, .9, 0], pitch: -16, twist: 0, hl: [.42, -.05, .05, 'w'], hr: [.42, -.05, .05, 'w'], nod: -14 })], [1, guard]]),
};

// ---------- The program ----------
// pat: movement type. gain: how each rep splits between muscles. n reps or s seconds. side: each side. tier 1 light, 2 medium, 3 heavy. hold: both, pair, one.
export const PATS = { squat: 'Legs', hinge: 'Hips', push: 'Push', pull: 'Pull', arms: 'Arms', core: 'Core', carry: 'Carry' };
const M = (name, pat, gain, dur, o) => ({ name, pat, gain, dur, ...o });
export const MOVES = {
  squat: M('Goblet squat', 'squat', { legs: 3, glutes: 1 }, 3.2, { n: 10, tier: 2, hold: 'both', cue: 'Weight at your chest. Sit down between your hips.', bare: 'Slow squat', easy: 'Tap a chair at the bottom, or skip the weight.' }),
  airsquat: M('Squat to calf raise', 'squat', { legs: 3, glutes: 1 }, 3, { n: 12, cue: 'Sit back, stand up, then rise onto your toes.', easy: 'Tap a chair at the bottom.' }),
  split: M('Split squat', 'squat', { legs: 3, glutes: 1 }, 3, { n: 8, side: 1, tier: 1, hold: 'pair', cue: 'Feet stay put. Drop straight down.', bare: 'Split squat', easy: 'Hold a wall and make it shallow.' }),
  lunge: M('Reverse lunge', 'squat', { legs: 2, glutes: 2 }, 3.2, { n: 8, side: 1, tier: 1, hold: 'pair', cue: 'Step back quietly. Push through your front heel.', bare: 'Reverse lunge', easy: 'Hold a wall and take a smaller step.' }),
  sumosquat: M('Sumo squat', 'squat', { legs: 2, glutes: 2 }, 3, { n: 10, tier: 3, hold: 'both', cue: 'Wide stance, toes out. Sit straight down.', bare: 'Wide squat', easy: 'Go halfway down.' }),
  frontsquat: M('Front squat', 'squat', { legs: 3, core: 1 }, 3.2, { n: 8, tier: 2, hold: 'pair', cue: 'Weights at your shoulders, elbows up. Stay tall.', bare: 'Pause squat', easy: 'Hold one light weight at your chest.' }),
  deadlift: M('Deadlift', 'hinge', { glutes: 2, legs: 1, back: 1 }, 3, { n: 10, tier: 3, hold: 'pair', cue: 'Push your hips back, long spine, then stand tall.', bare: 'Hip hinge', easy: 'Lift from a chair seat.' }),
  rdl: M('Romanian deadlift', 'hinge', { glutes: 2, legs: 1, back: 1 }, 3.4, { n: 10, tier: 2, hold: 'pair', cue: 'Soft knees. Slide down your thighs until you feel your hamstrings.', bare: 'Slow hip hinge', easy: 'Only go as low as your knees.' }),
  swing: M('Kettlebell swing', 'hinge', { glutes: 3, back: 1 }, 1.7, { n: 15, tier: 2, hold: 'both', only: 'kettlebell', cue: 'Snap your hips. Your arms just guide it.', easy: 'Swap to deadlifts.' }),
  bridge: M('Hip bridge', 'hinge', { glutes: 3, core: 1 }, 2.8, { n: 12, tier: 2, hold: 'both', floor: 1, cue: 'Feet flat. Drive your hips up and squeeze.', bare: 'Hip bridge', easy: 'No weight, smaller lift.' }),
  stagger: M('Staggered deadlift', 'hinge', { glutes: 3, back: 1 }, 3.2, { n: 8, side: 1, tier: 2, hold: 'pair', cue: 'Back foot is just a kickstand. Hinge over the front leg.', bare: 'Staggered hinge', easy: 'Hold a chair with one hand.' }),
  sumodl: M('Sumo deadlift', 'hinge', { glutes: 2, legs: 2 }, 3, { n: 10, tier: 3, hold: 'both', cue: 'Wide stance, weight between your feet. Chest up and stand.', bare: 'Wide hinge', easy: 'Lift from a stack of books.' }),
  ohp: M('Overhead press', 'push', { shoulders: 3, arms: 1 }, 3, { n: 8, tier: 1, hold: 'pair', cue: 'Ribs down, squeeze your glutes. Press straight up.', bare: 'Backpack press', bag: 1, easy: 'Sit down and go lighter.' }),
  pushup: M('Push-up', 'push', { chest: 3, arms: 1 }, 2.8, { n: 8, floor: 1, cue: 'One straight line. Lower with control.', easy: 'Hands on a wall or a counter.' }),
  floorpress: M('Floor press', 'push', { chest: 3, arms: 1 }, 3, { n: 10, tier: 2, hold: 'pair', floor: 1, cue: 'Elbows touch the floor gently, then press.', bare: 'Backpack floor press', bag: 1, easy: 'Go lighter and slower.' }),
  press: M('One-arm press', 'push', { shoulders: 3, core: 1 }, 3, { n: 6, side: 1, tier: 1, hold: 'one', cue: 'Press beside your ear. Don’t lean away.', bare: 'Backpack press', bag: 1, easy: 'Sit down and go lighter.' }),
  pushpress: M('Push press', 'push', { shoulders: 3, legs: 1 }, 2.4, { n: 8, tier: 2, hold: 'pair', cue: 'Small dip, then drive it up with your legs.', bare: 'Backpack push press', bag: 1, easy: 'Skip the dip and go lighter.' }),
  row: M('One-arm row', 'pull', { back: 3, arms: 1 }, 2.6, { n: 10, side: 1, tier: 2, hold: 'one', stump: 1, cue: 'One hand on a chair. Pull to your hip.', bare: 'Backpack row', bag: 1, easy: 'Go lighter and slower.' }),
  bentrow: M('Bent-over row', 'pull', { back: 3, arms: 1 }, 2.6, { n: 10, tier: 2, hold: 'pair', cue: 'Hinge forward, long spine. Pull to your ribs.', bare: 'Backpack bent row', bag: 1, easy: 'Stand a little taller, go lighter.' }),
  fly: M('Reverse fly', 'pull', { back: 2, shoulders: 2 }, 2.8, { n: 10, tier: 1, hold: 'pair', cue: 'Open your arms wide and squeeze your shoulder blades.', bare: 'Bent-over arm raise', easy: 'Do it standing with no weight.' }),
  pullover: M('Pullover', 'pull', { back: 3, chest: 1 }, 3.4, { n: 8, tier: 1, hold: 'both', floor: 1, cue: 'Reach slowly over your head, then pull it back.', bare: 'Backpack pullover', bag: 1, easy: 'Only go halfway back.' }),
  curl: M('Biceps curl', 'arms', { arms: 4 }, 2.8, { n: 10, tier: 1, hold: 'pair', cue: 'Elbows pinned, palms up. Lower slowly.', bare: 'Backpack curl', bag: 1, easy: 'Go lighter and slower.' }),
  hammercurl: M('Hammer curl', 'arms', { arms: 4 }, 2.8, { n: 10, tier: 1, hold: 'pair', cue: 'Thumbs up, elbows still.', bare: 'Backpack hammer curl', bag: 1, easy: 'Go lighter and slower.' }),
  revcurl: M('Reverse curl', 'arms', { arms: 4 }, 2.8, { n: 8, tier: 1, hold: 'pair', cue: 'Palms down. Lighter than normal curls.', bare: 'Backpack reverse curl', bag: 1, easy: 'Go lighter and slower.' }),
  triceps: M('Triceps extension', 'arms', { arms: 4 }, 3, { n: 10, tier: 1, hold: 'both', cue: 'Elbows by your ears. Lower behind your head, then straighten.', bare: 'Backpack extension', bag: 1, easy: 'Do wall presses with elbows in.' }),
  lateral: M('Lateral raise', 'arms', { shoulders: 4 }, 2.8, { n: 10, tier: 1, hold: 'pair', cue: 'Lift out to shoulder height. No swinging.', bare: 'Side arm raise', easy: 'Bend your elbows.' }),
  kickback: M('Triceps kickback', 'arms', { arms: 4 }, 2.6, { n: 10, side: 1, tier: 1, hold: 'one', stump: 1, cue: 'Elbow high and still. Straighten your arm behind you.', bare: 'Arm kickback', easy: 'Go lighter and slower.' }),
  frontraise: M('Front raise', 'arms', { shoulders: 4 }, 2.8, { n: 8, tier: 1, hold: 'pair', cue: 'Straight ahead to shoulder height. No swinging.', bare: 'Front arm raise', easy: 'Stop at chest height.' }),
  carry: M('Farmer’s carry', 'carry', { back: 1, core: 2, arms: 1 }, 1.2, { s: 40, tier: 3, hold: 'pair', go: 1, cue: 'Walk tall. One weight? Swap hands halfway.', bare: 'Backpack carry', bag: 1, easy: 'Go lighter.' }),
  rack: M('Front carry', 'carry', { core: 3, back: 1 }, 1.2, { s: 40, tier: 2, hold: 'both', go: 1, cue: 'Hug it to your chest. Ribs down, walk tall.', bare: 'Bear-hug carry', bag: 1, easy: 'Go lighter.' }),
  waiter: M('Overhead carry', 'carry', { shoulders: 2, core: 2 }, 1.2, { s: 30, tier: 1, hold: 'one', go: 1, cue: 'One arm locked overhead. Swap arms halfway.', bare: 'Backpack overhead carry', bag: 1, easy: 'Hold it at your chest instead.' }),
  plank: M('Plank', 'core', { core: 4 }, 4, { s: 30, floor: 1, cue: 'Elbows under shoulders. Squeeze everything.', easy: 'Drop your knees.' }),
  deadbug: M('Dead bug', 'core', { core: 4 }, 4.4, { n: 8, floor: 1, cue: 'Opposite arm and leg. Keep your lower back flat.', easy: 'Tap one heel down at a time.' }),
  twist: M('Seated twist', 'core', { core: 4 }, 2.6, { n: 10, tier: 1, hold: 'both', floor: 1, cue: 'Lean back, chest tall. Turn your ribs, not just your arms.', bare: 'Seated twist', easy: 'Smaller turns, no weight.' }),
  side: M('Side plank', 'core', { core: 4 }, 4, { s: 20, side: 1, floor: 1, cue: 'Elbow under your shoulder. Lift your hips.', easy: 'Bend your knees.' }),
  halo: M('Halo', 'core', { core: 2, shoulders: 2 }, 3, { n: 10, tier: 1, hold: 'both', cue: 'Slow circles around your head. Ribs stay down.', bare: 'Backpack halo', bag: 1, easy: 'Go lighter, smaller circles.' }),
  crawl: M('Bear crawl', 'core', { core: 3, shoulders: 1 }, 1.6, { s: 25, floor: 1, cue: 'Knees just off the floor. Small steps.', easy: 'Put your knees down.' }),
};
export const WARM = { march: ['March', 1.1], arms: ['Arm circles', 1.6], hinge: ['Hip hinge', 3], airsquat: ['Easy squats', 3] };
for (const [id, f] of Object.entries(A)) if (MOVES[id]) MOVES[id].anim = f;
export const ANIM = A;
