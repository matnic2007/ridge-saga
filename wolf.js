// The wolf: one soft sculpture with a skeleton, covered in fur. Poses say where the body and paws are, like the people.
import * as T from './vendor/three.module.min.js';
import { carve, noise } from './body.js';
import { fur, furMat } from './hero.js';

const V = (x, y, z) => new T.Vector3(x, y, z), X = V(1, 0, 0), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Joints at rest, standing and facing +z. Metres.
const J = { hips: [0, .67, -.36], chest: [0, .66, .1], neck: [0, .74, .36], head: [0, .95, .55], tail: [0, .69, -.5], tip: [0, .47, -.62] };
for (const [k, s] of [['L', 1], ['R', -1]]) Object.assign(J, { ['fa' + k]: [s * .095, .58, .29], ['fb' + k]: [s * .1, .4, .24], ['fc' + k]: [s * .095, .19, .28], ['ha' + k]: [s * .09, .6, -.36], ['hb' + k]: [s * .105, .4, -.26], ['hc' + k]: [s * .095, .22, -.45] });
const PAW = { f: [.035, .31], h: [.035, -.4] }, NAMES = Object.keys(J), AT = NAMES.map(k => V(...J[k]));
const END = { hips: 'chest', chest: 'neck', neck: 'head', head: [0, .9, .8], tail: 'tip', tip: [0, .22, -.68] }; for (const k of 'LR') { const s = k === 'L' ? 1 : -1; Object.assign(END, { ['fa' + k]: 'fb' + k, ['fb' + k]: 'fc' + k, ['fc' + k]: [s * .095, .03, .31], ['ha' + k]: 'hb' + k, ['hb' + k]: 'hc' + k, ['hc' + k]: [s * .095, .03, -.4] }); }
const segs = NAMES.map(k => [V(...J[k]), typeof END[k] === 'string' ? V(...J[END[k]]) : V(...END[k])]);
const far = (p, [a, b]) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / d.lengthSq())); return p.distanceTo(a.clone().addScaledVector(d, t)); };

function shapes() {
  const both = f => [f(1), f(-1)].flat();
  const body = carve([
    { e: [0, .655, .2, .132, .175, .25], k: .06 }, { e: [0, .675, -.08, .115, .135, .27], k: .06 }, { e: [0, .66, -.34, .118, .14, .18], k: .06 }, { e: [0, .74, .3, .1, .1, .15], k: .06 },
    { r: [0, .72, .3, 0, .91, .5, .145, .108], k: .07 }, { r: [0, .62, .4, 0, .81, .53, .105, .085], k: .07 },   // neck and the thick ruff under it
    { r: [0, .69, -.48, 0, .5, -.61, .042, .066], k: .04 }, { r: [0, .5, -.61, 0, .24, -.675, .066, .018], k: .04 },
    ...both(s => [{ r: [s * .085, .6, .28, s * .1, .4, .24, .08, .044], k: .04 }, { r: [s * .08, .62, -.34, s * .105, .41, -.27, .108, .055], k: .05 }]),
  ], .017);
  const legs = carve(both(s => [
    { r: [s * .1, .42, .245, s * .095, .19, .28, .041, .026], k: .015 }, { r: [s * .095, .19, .28, s * .095, .055, .305, .026, .027], k: .015 }, { e: [s * .095, .032, .335, .036, .03, .056], k: .015 },
    { r: [s * .105, .42, -.265, s * .095, .225, -.45, .05, .025], k: .015 }, { r: [s * .095, .225, -.45, s * .095, .055, -.41, .025, .025], k: .015 }, { e: [s * .095, .032, -.375, .034, .029, .054], k: .015 },
  ]), .0095);
  const head = carve([
    { e: [0, .985, .575, .088, .076, .09], k: .03 }, { r: [0, .962, .63, 0, .938, .768, .056, .034], k: .035 }, { r: [0, .922, .63, 0, .91, .738, .04, .023], k: .015 },
    ...both(s => [{ e: [s * .07, .945, .55, .054, .066, .06], k: .03 }, { e: [s * .034, .998, .645, .022, .014, .028], k: .02 }, { r: [s * .046, 1.035, .545, s * .062, 1.135, .53, .034, .007], k: .012 }, { e: [s * .056, 1.085, .562, .014, .036, .012], cut: 1, k: .008 }]),
  ], .0085);
  return [[body, .052, 9, 105], [legs, .011, 5, 190], [head, .017, 7, 190]];
}
let built = null;
function prepare() {
  if (built) return built; const dark = new T.Color('#4b4e55'), mid = new T.Color('#8d8c88'), pale = new T.Color('#d9d2c3'), c = new T.Color(), p = V(0, 0, 0);
  return built = shapes().map(([g, len, layers, freq], part) => {
    const a = g.attributes.position, n = a.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(a, i); let w;
      if (part === 2) w = [[NAMES.indexOf('head'), 1]]; else {
        w = segs.map((s, k) => { const nm = NAMES[k]; if (/[LR]$/.test(nm) && (nm.endsWith('L') ? 1 : -1) * p.x < -.012) return [k, 0]; if (part === 1 && !/^(f|h)[abc]/.test(nm)) return [k, 0]; const lim = /^(fa|ha)/.test(nm) ? .075 : 0; return [k, Math.exp(-(Math.max(0, far(p, s) + lim * (p.y > .6 ? 1 : 0)) ** 2) / .0035)]; }).sort((x, y) => y[1] - x[1]).slice(0, 4);
      }
      const t = w.reduce((s, q) => s + q[1], 0) || 1; w.forEach(([k, v], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = v / t; });
      // dark saddle and brow, pale belly, legs, cheeks and muzzle
      const nz = (noise(p.x * 14 + 9, p.y * 14 + 9, p.z * 14 + 9) - .5) * .5; let k = part === 0 ? sm(.5, .84, p.y - Math.max(0, p.z - .1) * .42 + nz * .16 + g.attributes.normal.getY(i) * .07) : part === 1 ? sm(.15, .5, p.y) * .45 : Math.max(sm(.945, 1.01, p.y - Math.abs(p.x) * .25 - Math.max(0, p.z - .62) * .12 + nz * .03), 0) * .95; if (part === 0 && p.z < -.5) k = .5 + .5 * sm(.42, .26, p.y);
      k < .5 ? c.copy(pale).lerp(mid, k * 2) : c.copy(mid).lerp(dark, k * 2 - 1); col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setAttribute('color', new T.BufferAttribute(col, 3)); const f = fur(g, len, layers, .55); f.userData.keep = 1; g.dispose(); return [f, freq];
  });
}

const rot = (v, a) => V(v.x, v.y * Math.cos(a) - v.z * Math.sin(a), v.y * Math.sin(a) + v.z * Math.cos(a)), ang = v => Math.atan2(v.z, v.y), off = (a, b) => V(...J[a]).sub(V(...J[b])), R = Math.PI / 180;
// y, z: where the hips are. pitch: body tilt, chest: extra tilt further forward, neck and head: tilts, turn: look sideways. fl, fr, hl, hr: [y, z, foot tilt] of each paw.
const stand = { y: .67, z: -.36, pitch: 0, chest: 0, neck: 0, head: 0, turn: 0, tail: 0, tip: 0, roll: 0, lift: 0, wag: 0, fl: [0, .31, 0], fr: [0, .31, 0], hl: [0, -.4, 0], hr: [0, -.4, 0] };
export const POSE = {
  stand: t => ({ ...stand, fl: [0, .33, 0], hl: [0, -.36, 0], neck: 2 * Math.sin(t * .9), turn: 14 * Math.sin(t * .35), tail: 5 * Math.sin(t * 1.7) }),
  sit: t => ({ ...stand, y: .235, z: -.24, pitch: -42, chest: -14, neck: 34, head: 44 + 2 * Math.sin(t), turn: 10 * Math.sin(t * .4), fl: [0, .17, 0], fr: [0, .15, 0], hl: [0, .06, 80], hr: [0, .06, 80], tail: -36, tip: -52 + 4 * Math.sin(t * 2) }),
  howl: t => ({ ...POSE.sit(t), neck: 12, head: -12 + 2 * Math.sin(t * 2), turn: 0 }),
  rest: t => ({ ...stand, y: .2, z: -.3, pitch: 3, chest: -6, neck: 24 + 2 * Math.sin(t * .8), head: 6, turn: 8 * Math.sin(t * .3), fl: [0, .52, -78], fr: [0, .56, -78], hl: [0, .0, 82], hr: [0, .0, 82], tail: 34, tip: 30 }),
  walk: t => { const s = t * 6.6, f = (o, z) => { const a = s + o; return [Math.max(0, Math.cos(a)) * .085, z + Math.sin(a) * .15, -Math.sin(a) * 16]; }; return { ...stand, y: .665 + .008 * Math.sin(s * 2), chest: 1.5 * Math.sin(s * 2), neck: 8 + 2 * Math.sin(s * 2), head: 4, fl: f(0, .3), fr: f(Math.PI, .3), hl: f(Math.PI * 1.5, -.4), hr: f(Math.PI * .5, -.4), tail: 5 * Math.sin(s) }; },
  trot: t => { const s = t * 10, f = (o, z) => { const a = s + o; return [Math.max(0, Math.cos(a)) * .12, z + Math.sin(a) * .2, -Math.sin(a) * 22]; }; return { ...stand, y: .67 + .016 * Math.sin(s * 2), neck: 2 + 3 * Math.sin(s * 2), head: 2, fl: f(0, .3), fr: f(Math.PI, .3), hl: f(Math.PI, -.38), hr: f(0, -.38), tail: 24, tip: 6 + 6 * Math.sin(s), wag: 12 * Math.sin(s * .5) }; },
  run: t => { const s = t * 15, f = (o, z, r) => { const a = s + o; return [Math.max(0, Math.cos(a)) * .2 + .05 * Math.max(0, Math.sin(s + 1)), z + Math.sin(a) * r, -Math.sin(a) * 34]; }; return { ...stand, y: .66 + .06 * Math.sin(s + 1), pitch: 9 * Math.sin(s - .4), chest: -8 * Math.sin(s + .5), neck: 22 - 8 * Math.sin(s), head: -12 + 4 * Math.sin(s), fl: f(0, .34, .36), fr: f(.55, .34, .36), hl: f(3.5, -.3, .36), hr: f(4, -.3, .36), tail: 36 + 8 * Math.sin(s), tip: 14 }; },
  bow: t => { const h = Math.max(0, Math.sin(t * 5)) * .02; return { ...stand, y: .68 + h, z: -.3, pitch: 25, chest: 7, neck: -28, head: 2 + 3 * Math.sin(t * 5), turn: 9 * Math.sin(t * 1.3), fl: [0, .6, -52], fr: [0, .55, -52], hl: [0, -.4, 0], hr: [0, -.32, 0], tail: 46, tip: 20, wag: 38 * Math.sin(t * 15) }; },
  sleep: t => ({ ...POSE.rest(0), neck: 62 + 1.2 * Math.sin(t * .9), head: -34, turn: 10, wag: 26, tail: 30 }),
  stir: t => ({ ...POSE.rest(0), neck: 30 + 3 * Math.sin(t * 1.1), head: 2 + 3 * Math.sin(t * .8), turn: -30 + 4 * Math.sin(t * .7), tail: 30, tip: 26 }),   // awake, but only just
  up: t => ({ ...POSE.sit(t), neck: 22, head: 18 + 2 * Math.sin(t), turn: 0, wag: 30 * Math.sin(t * 11), tail: -30 }),
  lean: t => ({ ...POSE.sit(t), chest: -4, neck: 46, head: 40, turn: 4 * Math.sin(t * 3), wag: 18 * Math.sin(t * 9) }),
  happy: t => ({ ...stand, neck: -4, head: -4 + 2 * Math.sin(t * 6), turn: 10 * Math.sin(t * .8), tail: 40, tip: 14, wag: 40 * Math.sin(t * 13) }),
  guard: t => ({ ...stand, y: .62, pitch: 7, chest: 6, neck: 38, head: -20, tail: 34, tip: 8, fl: [0, .39, 0], fr: [0, .25, 0], hl: [0, -.34, 0], hr: [0, -.5, 0], lift: 0, shake: .004 }),
  still: () => ({ ...stand, y: 0, z: -.36, pitch: 2, chest: 5, neck: 26, head: 10, tail: -8, tip: -10, fl: [.1, .5, -20], fr: [.17, .42, -20], hl: [.06, -.5, 10], hr: [.14, -.4, 10], roll: 84, lift: .125, free: 1 }),
};
export class Wolf {
  constructor(o = {}) {
    this.group = new T.Group(); this.root = new T.Group(); this.group.add(this.root); this.bones = NAMES.map(() => new T.Bone()); this.bones.forEach(b => this.root.add(b)); this.b = Object.fromEntries(NAMES.map((n, i) => [n, this.bones[i]])); this.pup = o.pup ? 1.42 : 1; this.t = 0;
    const skel = this.skel = new T.Skeleton(this.bones, AT.map(p => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
    for (const [g, freq] of prepare()) { const m = new T.SkinnedMesh(g, furMat(o.color || '#ffffff', null, freq, { vertexColors: true })); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.root.add(m); m.bind(skel, new T.Matrix4()); }
    const hd = V(...J.head), put = (g, m, x, y, z) => { const q = new T.Mesh(g, m); q.position.set(x, y, z).sub(hd); this.b.head.add(q); return q; }, black = new T.MeshStandardMaterial({ color: '#15120f', roughness: .3 });
    const nose = put(new T.SphereGeometry(.019, 12, 9), black, 0, .95, .803); nose.scale.set(1.15, .85, .9); this.eyes = [];
    for (const s of [1, -1]) { put(new T.SphereGeometry(.0155, 12, 9), black, s * .0405, .994, .667); const e = put(new T.SphereGeometry(.0105, 12, 9), new T.MeshStandardMaterial({ color: '#e0a03a', roughness: .15, emissive: '#7a4a08', emissiveIntensity: .7 }), s * .0432, .9955, .6735); this.eyes.push(e); put(new T.SphereGeometry(.0048, 8, 6), black, s * .0462, .9965, .682); }
    this.tongue = put(new T.SphereGeometry(.013, 10, 8), new T.MeshStandardMaterial({ color: '#c9606a', roughness: .45 }), .006, .902, .752); this.tongue.scale.set(1, 1.9, .5); this.tongue.rotation.x = -.5; this.tongue.visible = !!o.happy;
    if (o.scale) this.group.scale.setScalar(o.scale); this.act = o.act || 'stand'; this.pose(POSE[this.act](0));
  }
  // Moves blend into each other, so she never snaps from one to the next
  to(act, d = .3) { if (act === this.act) return; this.from = this.last; this.act = act; this.k = 0; this.d = d; }
  tick(dt) { this.t += dt; let p = POSE[this.act](this.t); if (this.from) { this.k += dt / this.d; if (this.k >= 1) this.from = null; else { const k = this.k * this.k * (3 - 2 * this.k), a = this.from, m = (x, y) => typeof x === 'number' ? x + (y - x) * k : Array.isArray(x) ? x.map((v, i) => m(v, y[i])) : y; p = Object.fromEntries(Object.keys(p).map(q => [q, m(a[q] ?? p[q], p[q])])); } } this.pose(p); if (this.tongue.visible) this.tongue.scale.y = 1.9 + .3 * Math.sin(this.t * 14); }
  carry(o) { o.position.set(0, -.03, .185); o.rotation.set(0, 0, Math.PI / 2); this.b.head.add(o); return o; }   // in her teeth
  pose(p) {
    this.last = p;    const b = this.b, set = (n, pos, a, yaw = 0) => { b[n].position.copy(pos); b[n].quaternion.setFromAxisAngle(X, a * R); if (yaw) b[n].quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw * R)); return pos; }, br = Math.sin(this.t * 1.9) * .006;
    const H = set('hips', V(0, p.y, p.z), p.pitch), c = p.pitch + p.chest, C = set('chest', H.clone().add(rot(off('chest', 'hips'), p.pitch * R)), c), n = c + p.neck, Nk = set('neck', C.clone().add(rot(off('neck', 'chest'), c * R)), n, p.turn * .4);
    b.chest.scale.set(1 + br, 1 + br, 1); const yaw = q => q.applyAxisAngle(V(0, 1, 0), p.turn * .4 * R); set('head', Nk.clone().add(yaw(rot(off('head', 'neck'), n * R))), c + p.neck * .4 + p.head, p.turn); b.head.scale.setScalar(this.pup);
    const Tl = set('tail', H.clone().add(rot(off('tail', 'hips'), p.pitch * R)), p.pitch + p.tail, p.wag); set('tip', Tl.clone().add(rot(off('tip', 'tail'), (p.pitch + p.tail) * R).applyAxisAngle(V(0, 1, 0), p.wag * R)), p.pitch + p.tail + p.tip, p.wag * 1.5);
    for (const [leg, from, a, base] of [['f', 'chest', c, C], ['h', 'hips', p.pitch, H]]) for (const k of ['L', 'R']) {
      const [fy, fz, ft] = p[leg + k.toLowerCase()], [A, B, D] = ['a', 'b', 'c'].map(q => leg + q + k), S = base.clone().add(rot(off(A, from), a * R)), paw0 = V(J[D][0], PAW[leg][0], PAW[leg][1]), foot = V(J[D][0], fy + PAW[leg][0], fz), down = paw0.clone().sub(V(...J[D])), W = foot.clone().sub(rot(down, ft * R));
      const u = off(B, A), v = off(D, B); u.x = v.x = 0; const l1 = u.length(), l2 = v.length(), d = W.clone().sub(S); d.x = 0; const L = Math.min(l1 + l2 - .002, Math.max(Math.abs(l1 - l2) + .01, d.length())), e = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))) * (leg === 'f' ? 1 : -1), dir = ang(d) , a1 = dir + e, K = S.clone().add(V(J[B][0] - J[A][0], Math.cos(a1) * l1, Math.sin(a1) * l1)), end = S.clone().add(V(J[D][0] - J[A][0], Math.cos(dir) * L, Math.sin(dir) * L));
      set(A, S, (a1 - ang(u)) / R); set(B, K, (ang(end.clone().sub(K)) - ang(v)) / R); set(D, end, ft);
    }
    this.root.rotation.z = p.roll * R; this.root.position.set(p.shake ? (Math.random() - .5) * p.shake : 0, p.lift, 0);
  }
  free() { this.group.removeFromParent(); this.group.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); o.material?.dispose?.(); }); this.skel.dispose(); }
}
