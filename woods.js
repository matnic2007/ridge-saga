// Out in the woods: felling trees, hunting, breaking stone and setting snares. You do the work here; the jobs on the camp screen are for while you're away.
import * as T from './vendor/three.module.min.js';
import * as G from './game.js';
import { ACT } from './moves.js';
import { mat, rock, fir, put } from './scenery.js';
import { carve } from './body.js';
import { fur, furMat } from './hero.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const DX = .72, DZ = -.69;   // the way a tree falls: across the picture, away from you
const PLACE = { wood: 'grove', hunt: 'meadow', rock: 'babel', '': 'grove' };

// ---------- Animals ----------
// One soft body, legs with knees, and a neck that goes down to graze and up to listen. Made to be seen from a few metres away.
const BEASTS = {
  hare: { s: .62, body: '#a08a6c', pale: '#e8dfce', len: .2, leg: .14, neck: .1, thick: .1, ears: .15, hop: 1 },
  deer: { s: 1, body: '#9a6b42', pale: '#e6d6ba', len: .42, leg: .62, neck: .42, thick: .17, ears: .12, antler: .32 },
  elk: { s: 1.22, body: '#a5805a', pale: '#d9c49c', len: .56, leg: .74, neck: .5, thick: .23, ears: .13, antler: .75, ruff: 1 },
  moose: { s: 1.4, body: '#4e3a2c', pale: '#7a6450', len: .6, leg: .86, neck: .36, thick: .28, ears: .14, antler: .5, palm: 1, ruff: 1 },
};
const KIND = ['hare', 'deer', 'elk', 'moose'];
class Beast {
  constructor(kind) {
    const b = this.o = BEASTS[kind], g = this.group = new T.Group(), H = b.leg + b.thick * .7, two = f => [f(1), f(-1)]; this.kind = kind; this.t = 0; this.up = 0; this.goal = 0; this.run = 0; g.scale.setScalar(b.s); this.H = H;
    const coat = (geo, c, len = .02) => { const f = fur(geo, len, 6, .5); geo.dispose(); const m = new T.Mesh(f, furMat(c, null, 150)); m.castShadow = m.receiveShadow = true; return m; }, k = b.thick;
    this.body = new T.Group(); g.add(this.body); this.body.position.y = H;
    this.body.add(coat(carve([{ e: [0, 0, b.len * .62, k * .8, k * 1.06, b.len * .55], k: .08 }, { e: [0, .01, 0, k * .82, k, b.len * .7], k: .08 }, { e: [0, .02, -b.len * .62, k * .84, k * 1.02, b.len * .5], k: .08 }, ...two(s => ({ e: [s * k * .5, -k * .45, -b.len * .7, k * .42, k * .8, k * .62], k: .05 })), ...two(s => ({ e: [s * k * .5, -k * .4, b.len * .72, k * .34, k * .75, k * .5], k: .05 }))], kind === 'hare' ? .012 : .024), b.body, .024));
    const tail = coat(carve([{ e: [0, 0, 0, .05, .07, .05] }], .014), b.pale, .03); tail.position.set(0, k * .5, -b.len * 1.15); this.body.add(tail);
    this.neck = new T.Group(); this.neck.position.set(0, k * .35, b.len * .98); this.body.add(this.neck); const L = b.neck, nk = coat(carve([{ r: [0, -.04, -.06, 0, L * .94, L * .16, k * .62, k * .34], k: .05 }, ...(b.ruff ? [{ r: [0, 0, .03, 0, L * .6, L * .16, k * .7, k * .4], k: .05 }] : [])], kind === 'hare' ? .01 : .018), b.ruff ? '#5d432f' : b.body, b.ruff ? .035 : .018); this.neck.add(nk);
    this.head = new T.Group(); this.head.position.set(0, L, L * .17); this.neck.add(this.head); const h = kind === 'hare' ? .62 : kind === 'moose' ? 1.35 : 1; this.head.add(coat(carve([{ e: [0, .01, .03, .062 * h, .07 * h, .085 * h], k: .03 }, { r: [0, -.01, .07 * h, 0, -.05 * h, .25 * h, .05 * h, (kind === 'moose' ? .05 : .03) * h], k: .035 }], .011), b.body, .009));
    const dark = new T.MeshStandardMaterial({ color: '#14100d', roughness: .3 }), bone = new T.MeshStandardMaterial({ color: '#c9b48e', roughness: .75 }); put(this.head, new T.SphereGeometry(.018 * h, 10, 8), dark, 0, -.035 * h, .278 * h).scale.set(1.2, .8, .7); this.ears = [];
    for (const s of [1, -1]) { put(this.head, new T.SphereGeometry(.0125 * h, 10, 8), dark, s * .053 * h, .022 * h, .075 * h); const e = put(this.head, new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: b.body, roughness: 1 }), s * .06 * h, .055 * h, -.01); e.geometry.translate(0, .9, 0); e.scale.set(.024 * h, b.ears * .55, .011); e.rotation.z = -s * (kind === 'hare' ? .18 : 1); this.ears.push(e);
      if (b.antler) { const a = b.antler, A = (x0, y0, z0, x1, y1, z1, r) => { const p = V(x0, y0, z0), d = V(x1, y1, z1).sub(p), m = put(this.head, new T.CylinderGeometry(r * .6, r, d.length(), 7), bone); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }; if (b.palm) { const p = put(this.head, new T.SphereGeometry(1, 12, 8), bone, s * a * .82, .22, -.06); p.scale.set(a * .46, .05, .2); p.rotation.set(.35, 0, s * .5); A(s * .04, .06, 0, s * a * .5, .16, -.03, .026); for (let i = 0; i < 5; i++) A(s * a * (.75 + i * .11), .22 + i * .045, .02 - i * .05, s * a * (.85 + i * .13), .42 + i * .03, .05 - i * .07, .016); } else { const pts = [[.03, .06, 0], [a * .34, a * .42, -a * .3], [a * .5, a * .95, -a * .42], [a * .4, a * 1.4, -a * .22]]; for (let i = 0; i < 3; i++) { A(s * pts[i][0], pts[i][1], pts[i][2], s * pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], .021 - i * .004); const q = pts[i]; A(s * q[0], q[1], q[2], s * (q[0] + a * .1), q[1] + a * .22, q[2] + a * .34, .013); } } } }
    this.legs = []; const lm = new T.MeshStandardMaterial({ color: new T.Color(b.body).multiplyScalar(kind === 'moose' ? 1.5 : .72), roughness: 1 }); for (const [z, o] of [[b.len * .74, 0], [-b.len * .74, 2.2]]) for (const s of [1, -1]) { const hip = new T.Group(), kn = new T.Group(), l1 = H * .5, l2 = H * .5; hip.position.set(s * k * .5, 0, z); put(hip, new T.CylinderGeometry(k * .34, k * .17, l1, 9).translate(0, -l1 / 2, 0), lm); kn.position.y = -l1; put(kn, new T.CylinderGeometry(k * .17, k * .1, l2, 8).translate(0, -l2 / 2, 0), lm); put(kn, new T.CylinderGeometry(k * .12, k * .16, k * .2, 8).translate(0, -l2 + k * .1, .008), dark); hip.add(kn); this.body.add(hip); this.legs.push({ hip, kn, p: o + (s > 0 ? 0 : Math.PI), back: z < 0 }); }
  }
  tick(dt) {
    this.t += dt; const t = this.t, b = this.o; this.up += (this.goal - this.up) * (1 - Math.exp(-dt * (this.goal ? 9 : 3))); const u = this.up, chew = (1 - u) * Math.sin(t * 5) * .04;
    const down = b.hop ? .9 : 2.05; this.neck.rotation.x = down * (1 - u) + .28 * u + chew * .4 + (this.run ? .35 + .1 * Math.sin(t * 13) : 0); this.head.rotation.x = -(down * (1 - u)) * .42 + chew + .12 * u; this.head.rotation.y = u * .55 * Math.sin(t * .9) + this.twitch * .1; this.ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 22 + i) * .5 * this.twitch + .25 * (1 - u); });
    if (this.run) { const w = t * (b.hop ? 15 : 12), g = this.group; g.position.x += Math.sin(g.rotation.y) * this.run * dt; g.position.z += Math.cos(g.rotation.y) * this.run * dt; this.body.position.y = this.H + Math.abs(Math.sin(w * .5)) * (b.hop ? .3 : .16); this.body.rotation.x = Math.sin(w) * .1; for (const l of this.legs) { const a = Math.sin(w + (l.back ? 2.4 : 0) + (l.p > 3 ? .5 : 0)); l.hip.rotation.x = a * .85; l.kn.rotation.x = l.back ? -.2 - Math.max(0, -a) * .8 : .15 + Math.max(0, a) * 1; } this.run = Math.min(9, this.run + dt * 9); }
    else { this.body.rotation.x = b.hop ? 0 : .07 * (1 - u); for (const l of this.legs) { l.hip.rotation.x = l.back ? .1 : -.04 + .22 * (1 - u) * (l.p > 3 ? 1 : -.6); l.kn.rotation.x = l.back ? -.2 : .06; } }
  }
  twitch = 0;
  flee(a) { this.goal = 1; this.up = 1; this.group.rotation.y = a; this.run = 3.5; }
}

export class Woods {
  constructor(game) { this.g = game; this.mode = ''; this.stuff = []; this.hold = false; }
  get s() { return this.g.s; } get w() { return this.g.world; } get h() { return this.g.hero; } get day() { return G.dayOf(this.g.now()); }
  add(o) { this.stuff.push(o); this.w.scene.add(o); return o; }
  clear() { for (const o of this.stuff) { o.removeFromParent(); o.traverse(q => { if (q.geometry && !q.geometry.userData.keep) q.geometry.dispose(); }); } this.stuff = []; this.tree = this.beast = this.block = this.bits = this.spear = this.loop = null; }
  leave() { this.mode = ''; this.hold = false; this.clear(); }
  look() { const t = this.s.tools; this.h.setWeapon('axe', ['#7d7468', '#a7a59c', '#aeb8be', '#c6d2d8', '#d9e6ee'][t.axe - 1]); }
  // The clearing you see while you choose
  arrive() { const { w, h } = this; this.clear(); this.mode = 'menu'; w.setPlace(PLACE['']); h.setProps([]); this.look(); h.group.position.set(.5, 0, .2); h.group.rotation.set(0, -.15, 0); w.stump.visible = false; w.boulder.visible = false; const t = G.TREES[this.s.tools.axe - 1], tr = this.add(fir(this.s.felled + 3, t[3], t[4], ['#2a5038', '#4c7446'])); tr.position.set(-1.7, 0, -2.4); for (let i = 0; i < this.s.traps.length; i++) this.snare(1.9 + i * .55, -1.4 - (i % 2) * .5); }
  snare(x, z) { const W = mat('wood', '#6d4a30'), g = this.add(new T.Group()); g.position.set(x, 0, z); for (const s of [-1, 1]) { const p = put(g, new T.CylinderGeometry(.014, .02, .42, 6), W, s * .15, .2, 0); p.rotation.z = -s * .08; } const c = put(g, new T.CylinderGeometry(.012, .012, .4, 6), W, 0, .4, 0); c.rotation.z = Math.PI / 2; put(g, new T.TorusGeometry(.085, .006, 6, 22), new T.MeshStandardMaterial({ color: '#c9b48a', roughness: 1 }), 0, .24, 0); put(g, new T.CylinderGeometry(.004, .004, .08, 4), W, 0, .36, 0); return g; }
  start(kind) {
    if (!G.tripsLeft(this.s, this.day)) return false; const { w, h, s } = this; this.clear(); this.kind = kind; this.mode = kind; this.done = 0; this.score = 0; this.hits = 0; this.t = 0; this.phase = 'gap'; this.wait = .9; this.at = null; this.tries = 0; this.got = null; w.setPlace(PLACE[kind]); w.stump.visible = w.boulder.visible = false; h.setProps([]); h.group.rotation.set(0, Math.PI, 0);
    if (kind === 'wood') {
      const t = this.t0 = G.TREES[s.tools.axe - 1]; this.need = t[2]; this.look(); this.tree = this.add(fir(s.felled + 3, t[3], t[4], ['#2a5038', '#4c7446'])); this.r = t[3]; h.group.position.set(-.1, 0, 1.02 + t[3]); this.notch = this.add(new T.Mesh(new T.SphereGeometry(t[3] * .95, 14, 10), mat('wood', '#e2bd84'))); this.notch.position.set(.02, .82, t[3] * .82); this.notch.scale.setScalar(.01); this.ang = 0; this.av = 0; this.cam = { az: .95, dist: 6.2 + t[4] * .12, y: 1.25, x: -.1, z: .5, el: .05 };
    } else if (kind === 'rock') { const q = this.t0 = G.ROCKS[s.tools.pick - 1]; this.need = 3 + (s.tools.pick > 2 ? 1 : 0); h.setWeapon('hammer', '#8f979b'); this.block = this.add(new T.Mesh(rock(.5 + s.tools.pick * .05, 5 + s.tools.pick), mat('stone', s.tools.pick > 2 ? '#8d7466' : '#9aa1a4'))); this.block.castShadow = this.block.receiveShadow = true; this.block.position.set(0, .28, 0); h.group.position.set(0, 0, .95); this.cam = { az: 1, dist: 5.4, y: .9, x: 0, z: .4, el: .08 }; }
    else {
      const q = this.t0 = G.GAME[s.tools.spear - 1]; h.setWeapon(null); this.beast = new Beast(KIND[s.tools.spear - 1]); this.add(this.beast.group); this.beast.group.position.set(.95, w.high(.95, -3.4), -3.4); this.beast.group.rotation.y = -1.15; this.z = this.z0 = 7.6; this.near = 1.7; this.look2 = 1.6 + Math.random() * 1.6; this.warn = 0; this.seen = 0; h.group.position.set(-.35, 0, this.z);
      const sp = this.spear = this.add(new T.Group()); put(sp, new T.CylinderGeometry(.013, .017, 1.7, 7), mat('wood', '#7a5a3c')); if (s.tools.spear > 1) { const tip = put(sp, new T.ConeGeometry(.035, .17, 4), new T.MeshStandardMaterial({ color: s.tools.spear > 2 ? '#c3ced4' : '#6d6f70', metalness: s.tools.spear > 2 ? .8 : .1, roughness: .4 }), 0, .92, 0); tip.scale.z = .4; } this.slim = w.cam.aspect < 1; if (this.slim) this.beast.group.position.x = .42; this.cam = this.slim ? { az: .13, dist: 7, y: 1.2, x: -.02, z: this.z - 1.9, el: .1 } : { az: .2, dist: 5.6, y: 1.15, x: .15, z: this.z - 1.9, el: .1 };
    }
    w.goalShift = .06; w.shot(this.cam, 1); this.view = { az: this.cam.az, dist: this.cam.dist }; h.pose(this.pose(0), 0); return true;
  }
  pose(dt) { return (this.kind === 'wood' ? ACT.fell(0) : this.kind === 'rock' ? ACT.split(0) : ACT.stalk(0)); }
  // ---- the rhythm of an axe: tap as the rings meet
  tap() {
    if (this.mode === 'over' || !['wood', 'rock', 'hunt'].includes(this.mode)) return false; if (this.phase === 'swing' && this.at == null && this.t / this.len > .2) { this.at = this.t; return true; } return this.mode === 'hunt';
  }
  press(on) { this.hold = on; }
  judge() { return this.at == null ? 0 : G.judge((this.at - this.len) - .02, 1.35); }
  tick(dt) {
    if (!this.mode || this.mode === 'menu') { if (this.mode === 'menu') this.g.idle(); return; } this.t += dt; this.clock = (this.clock || 0) + dt; const { h, w } = this;
    if (this.bits) this.scatter(dt); if (this.fly) this.flight(dt); this.beast?.tick(dt);
    if (this.mode === 'over') { this.after(dt); return; } if (this.mode === 'hunt') return this.stalk(dt);
    const f = this.mode === 'wood' ? ACT.fell : ACT.split, hit = this.mode === 'wood' ? .52 : .54, y = this.mode === 'wood' ? .85 : .5, z = this.mode === 'wood' ? this.r : .1;
    if (this.falling) { this.timber(dt); return; }
    if (this.phase === 'gap') { h.pose(f(0), dt); if ((this.wait -= dt) <= 0) { this.phase = 'swing'; this.t = 0; this.at = null; this.len = Math.max(.72, 1.12 - this.hits * .06); } }
    else if (this.phase === 'swing') { const p = this.t / this.len; h.pose(f(Math.min(hit, p * hit)), dt); this.g.ring(...w.screen(0, y, z), p); if (p >= 1 && (this.at != null || this.t > this.len + .16)) this.land(this.judge(), y, z); }
    else { this.back += dt / .62; h.pose(f(Math.min(1, hit + this.back * (1 - hit))), dt); if (this.back >= 1) { this.phase = 'gap'; this.wait = .1; } }
  }
  land(q, y, z) {
    const { w, g } = this; this.phase = 'back'; this.back = 0; this.g.ring(0, 0, 0, false); this.tries++; const wood = this.mode === 'wood';
    if (!q) { g.sfx.no(); g.pop([0, y + .45, z], 'Glanced off', 'bad'); w.shake = .15; } else { this.hits++; this.score += [0, .35, .75, 1][q]; wood ? g.sfx.chop() : (g.sfx.parry(), g.sfx.chop()); g.buzz(q === 3 ? [20, 20, 40] : 25); w.shake = q === 3 ? .55 : .3; w.burst(0, y, z, wood ? '#f0cd92' : '#ffe9c4', q === 3 ? 44 : 20, q === 3 ? 3.4 : 2.4); g.stop(q === 3 ? .06 : .03); if (q === 3) { g.pop([0, y + .5, z], 'Clean', 'crit2'); g.great(); } this.chip(q); this.shiver = 1; }
    if (this.hits >= this.need || this.tries >= this.need + 4) { this.g.ring(0, 0, 0, false); this.falling = 1; this.fw = 0; if (wood) { g.sfx.creak(); g.cue('Timber!'); } else this.crack(); }
  }
  chip(q) {   // the cut deepens, and chips fly off with weight
    if (this.mode === 'wood') { const k = this.hits / this.need; this.notch.scale.set(.5 + k * .32, .14 + k * .16, .3 + k * .28); } else { this.block.rotation.y += .04; this.block.position.y -= .006; }
    const m = this.mode === 'wood' ? mat('wood', '#e2bd84') : mat('stone', '#9aa1a4'), y = this.mode === 'wood' ? .82 : .55; this.bits ??= []; for (let i = 0; i < 3 + q * 2; i++) { const s = .025 + Math.random() * .045, o = this.add(new T.Mesh(this.mode === 'wood' ? new T.BoxGeometry(s * 1.8, s * .5, s) : new T.IcosahedronGeometry(s, 0), m)); o.castShadow = true; o.position.set((Math.random() - .5) * .1, y, this.r || .25); this.bits.push({ o, v: V((Math.random() - .5) * 3, 1.2 + Math.random() * 2.2, .5 + Math.random() * 1.8), w: V(Math.random() * 14, Math.random() * 14, Math.random() * 14), r: s * .4 }); }
  }
  scatter(dt) { for (const b of this.bits) { if (b.rest) continue; b.v.y -= 9.8 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt; if (b.o.position.y < b.r) { b.o.position.y = b.r; if (b.v.y < -1.2) { b.v.y *= -.32; b.v.x *= .6; b.v.z *= .6; b.w.multiplyScalar(.5); } else { b.v.set(0, 0, 0); b.rest = 1; } } } }
  // The tree tips like the heavy pole it is: slowly at first, then all at once, and it bounces on its own branches.
  timber(dt) {
    const H = this.t0[4], t = this.tree, { h, w, g } = this; this.fw += dt; if (this.back < 1) { this.back += dt / .62; h.pose(ACT.fell(Math.min(1, .52 + this.back * .48)), dt); } else h.pose(ACT.hips(.1), dt);
    if (this.fw > .35) { if (!this.av && !this.ang) this.av = .1; this.av += 1.5 * 9.8 / H * Math.sin(this.ang + .035) * dt; this.av *= Math.exp(-dt * .12); this.ang += this.av * dt; }
    const flat = Math.PI / 2 - .09; if (this.ang > flat) { this.ang = flat; if (this.av > .25) { if (!this.landed) { this.landed = 1; g.sfx.crash(); g.buzz([80, 40, 120]); w.shake = Math.min(1.9, .7 + H * .09); for (let i = 1; i < 6; i++) w.burst(DX * H * i / 6, .25, DZ * H * i / 6, '#c9bd9a', 24, 3.2); this.cut(); } this.av *= -.2; } else { this.av = 0; if (!this.rested) { this.rested = 1; this.fw = 0; } } }
    if (this.shiver > 0) this.shiver -= dt * 2; const ax = V(DZ, 0, -DX), y0 = .82; t.quaternion.setFromAxisAngle(ax, this.ang); const off = ease((this.ang - .5) / 1) * (this.r + .45); t.position.set(DX * off, y0 - off * .35, DZ * off).sub(V(0, y0, 0).applyQuaternion(t.quaternion)); if (this.ang > .02) this.notch.visible = this.ang < .5;
    const lie = ease(this.ang / 1.4); Object.assign(w.goal, { az: .95 - lie * .2, dist: this.cam.dist + lie * (1.2 + H * .42), y: 1.25, x: this.cam.x + DX * H * .24 * lie, z: this.cam.z + DZ * H * .24 * lie }); if (this.rested && this.fw > .55) this.finish();
  }
  cut() { const s = this.add(new T.Group()); put(s, new T.CylinderGeometry(this.r * .98, this.r * 1.12, .82, 16), mat('wood', '#5b4330'), 0, .41, 0); put(s, new T.CylinderGeometry(this.r * .95, this.r * .95, .02, 16), mat('wood', '#e2bd84'), 0, .83, 0); }
  crack() { this.block.visible = false; this.g.sfx.broke(); this.w.shake = .9; const m = this.block.material; this.bits ??= []; for (let i = 0; i < 11; i++) { const s = .12 + Math.random() * .13, o = this.add(new T.Mesh(rock(s, i + 2, 2), i % 4 === 1 && this.s.tools.pick > 1 ? mat('stone', '#a5643c') : m)); o.castShadow = o.receiveShadow = true; const a = i / 11 * 6.28; o.position.set(Math.sin(a) * .2, .25 + Math.random() * .3, Math.cos(a) * .2 - .1); this.bits.push({ o, v: V(Math.sin(a) * (1 + Math.random()), 1 + Math.random() * 1.6, Math.cos(a) * 1.1 - .7), w: V(Math.random() * 6, Math.random() * 6, Math.random() * 6), r: s * .55 }); } this.finish(); }
  // ---- hunting: creep while it eats, freeze when it listens, then one clean throw
  stalk(dt) {
    const { h, w, g, beast: b } = this;
    if (this.phase === 'fled') { h.pose(ACT.idle(this.clock * .2 % 1), dt); if ((this.wait -= dt) < 0) this.finish(); return; }
    if (this.phase === 'gap' || this.phase === 'creep') {
      this.phase = 'creep'; const go = this.hold && this.t > .3; this.walk = (this.walk || 0) + dt * (go ? .72 : 0); this.v = (this.v || 0) + ((go ? 1.05 : 0) - (this.v || 0)) * (1 - Math.exp(-dt * 9)); this.z -= this.v * dt; h.group.position.z = this.z; h.pose({ ...ACT.stalk(this.walk % 1), gait: this.v > .15 }, dt); if (this.v > .5 && (this.foot = (this.foot || 0) + dt) > .62) { this.foot = 0; g.sfx.step(); }
      this.carry(); this.look2 -= dt; if (this.look2 < .65 && !b.goal) b.twitch = 1; if (this.look2 <= 0) { b.goal = b.goal ? 0 : 1; b.twitch = 0; this.look2 = b.goal ? 1.1 + Math.random() * 1.1 : 1.5 + Math.random() * 2.1; g.cue(b.goal ? 'Freeze' : 'Creep closer', b.goal ? 'red' : ''); if (b.goal) { g.sfx.heart(); this.seen = 0; } }
      if (b.goal && b.up > .45 && this.v > .3) this.seen += dt; if (this.seen > .22) { this.phase = 'fled'; this.wait = 1.9; b.flee(2.4); g.sfx.whoosh(); g.cue('It heard you', 'red'); g.buzz([40, 40, 40]); this.score = 0; this.missed = 1; return; }
      Object.assign(w.goal, { z: this.z - 2.1, dist: this.slim ? 7 : 5.7 }); if (this.z <= this.near) { this.phase = 'swing'; this.t = -.5; this.len = 1.15; this.at = null; b.goal = 0; b.up *= .6; b.twitch = 0; g.cue('One clean throw'); }
      return;
    }
    if (this.phase === 'swing') { const p = this.t / this.len; h.pose(this.t < 0 ? ACT.aimed(0) : ACT.toss(clamp(p * .4 + .0, 0, .4)), dt); this.carry(1); const q = b.group.position; if (this.t > 0) g.ring(...w.screen(q.x, b.H * b.o.s, q.z), p); if (p >= 1 && (this.at != null || this.t > this.len + .16)) { const j = this.judge(); g.ring(0, 0, 0, false); this.throw = 0; this.phase = 'thrown'; g.sfx.whoosh(); const a = this.spear.position.clone(), e = V(q.x + (j ? 0 : .75), j ? b.H * b.o.s : .1, q.z + (j ? 0 : -.7)); this.fly = { a, e, t: 0, d: .42, j }; this.score = [0, .4, .8, 1][j]; if (j === 3) g.great(); } return; }
    h.pose(ACT.toss(Math.min(1, .4 + (this.throw += dt / 1.2))), dt); if (this.fly || this.throw < .55) return; if (!this.over) { this.over = 1; } this.finish();
  }
  carry(aim) { const b = this.h.b.handR, p = this.h.out(b.position.clone()), s = this.spear; s.position.copy(p).add(V(0, .02, aim ? -.1 : -.25)); s.rotation.set(-Math.PI / 2 + (aim ? .1 : .12), 0, 0); }
  flight(dt) { const f = this.fly; f.t += dt / f.d; const k = Math.min(1, f.t), p = f.a.clone().lerp(f.e, k), arc = .35; p.y += Math.sin(k * Math.PI) * arc; const d = f.e.clone().sub(f.a).setLength(1); d.y += Math.cos(k * Math.PI) * arc * .5; this.spear.position.copy(p); this.spear.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); if (k >= 1) { this.fly = null; const { g, beast: b } = this; if (f.j) { g.sfx.hit(); g.buzz([30, 30, 60]); g.fade(); setTimeout(() => { if (this.beast === b) { b.group.visible = false; this.spear.visible = false; } }, 230); } else { b.flee(2.6); g.sfx.chop(); this.missed = 1; g.cue('Missed', 'red'); this.wait = 1.4; } } }
  finish() {
    if (this.mode === 'over') return; const wood = this.kind === 'wood', how = this.kind === 'hunt' ? this.score : clamp((this.score / this.need) - Math.max(0, this.tries - this.need) * .06), first = this.s.felled; this.how = how; this.got = G.trip(this.s, this.kind, how, this.day); this.mode = 'over'; this.falling = 0; this.t = 0; this.g.cue(''); if (this.beast && !this.missed) this.beast.group.visible = false;
    if (wood) this.logs(); this.g.over(this.got, how);
  }
  logs() { const m = mat('wood', '#6b4d34'), e = mat('wood', '#e2bd84'); [[0, .1], [.24, .1], [.12, .29]].forEach(([x, y], i) => { const g = this.add(new T.Group()); g.position.set(1.05 + x, y, .5); put(g, new T.CylinderGeometry(.11, .115, .85, 12).rotateX(Math.PI / 2), m); put(g, new T.CylinderGeometry(.1, .1, .86, 12).rotateX(Math.PI / 2), e); }); }
  after(dt) { const { h, w } = this, u = this.t, good = this.how > .35 || this.kind !== 'hunt'; if (!this.turned) { this.turned = 1; this.r0 = h.group.rotation.y; } const k = ease(u / .7); h.group.rotation.y = Math.PI + ((this.kind === 'hunt' ? .25 : .75) - Math.PI) * k; h.pose(good && u < 2.6 ? ACT.cheer(u / 1.3 % 1) : ACT.hips(u / 5 % 1), dt); if (this.kind !== 'wood') Object.assign(w.goal, { x: h.group.position.x, z: h.group.position.z, dist: 5.4, y: 1.05, az: .5 }); else Object.assign(w.goal, { az: .62, dist: 7.6, y: 1, x: .75, z: .5 }); w.goalShift = .17; }
}
