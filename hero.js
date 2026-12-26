// One character: sculpted body, face, hair, gear, and a skeleton that is posed by saying where hands and feet go.
import * as T from './vendor/three.module.min.js';
import { BONES, GROUPS, HERO, joints, sculpt, carve, noise } from './body.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
export const SKINS = ['#f3c9a5', '#e0a77c', '#c98a5e', '#a5683f', '#7c4a2d', '#553020'];
export const HAIRS = ['#23170f', '#5a3319', '#9a4a1c', '#c9853a', '#e9c987', '#b9bec4', '#3f6d8c', '#7d2b3a'];
export const DYES = ['#8c3b2e', '#2f5673', '#3f5f43', '#c08a34', '#5a3f63', '#3a3f47', '#d8cfbd', '#6b4a2f'];
export const LOOKS = {
  hair: ['Shaved', 'Short', 'Swept', 'Mohawk', 'Long', 'Topknot', 'Braids', 'Ponytail'],
  beard: ['None', 'Short', 'Full', 'Long', 'Braided', 'Moustache'],
  face: ['Square', 'Lean', 'Round', 'Hawk'], paint: ['None', 'Eye band', 'Claw', 'Chin stripes', 'Half face'],
};

// ---------- Materials with a glow that lights up whichever muscles are working ----------
function mat(color, o, glow, k = .6) {
  const m = new T.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o });
  if (glow) m.onBeforeCompile = s => {
    s.uniforms.uGlow = glow;
    s.vertexShader = 'attribute float mg;uniform float uGlow[8];varying float vGl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl=uGlow[int(mg+.5)];');
    s.fragmentShader = 'varying float vGl;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.36,.08)*vGl*' + k.toFixed(2) + ';');
  };
  if (glow) m.customProgramCacheKey = () => 'glow' + k;
  return m;
}
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const steel = (c = '#aebac4') => new T.MeshStandardMaterial({ color: c, roughness: .34, metalness: .85 });
const wood = (c = '#6b452a') => new T.MeshStandardMaterial({ color: c, roughness: .85 });

// ---------- Heads ----------
function faceShapes(o, f) {
  const n = o.face || 0, jaw = [1.08, .92, 1.04, .97][n], nose = [1, 1, .85, 1.3][n], fat = [0, -.006, .012, -.002][n];
  return [
    { e: [0, .168, -.008, .089, .1, .108] }, { e: [0, .088, .022, (.064 - .008 * f) * jaw, .062, .062], k: .04 }, { e: [0, .042, .062, .03 * jaw - .006 * f, .022, .024], k: .025 },
    { e: [.04, .1, .052, .034 + fat, .03 + fat, .03] }, { e: [-.04, .1, .052, .034 + fat, .03 + fat, .03] },
    { r: [-.042, .16 + .004 * f, .083, .042, .16 + .004 * f, .083, .014 - .005 * f, .014 - .005 * f], k: .016 },
    { r: [0, .152, .095, 0, .113, .106 + .014 * nose, .009, .0155 * (1 - .15 * f)], k: .012 },
    { e: [0, .077, .083, .023, .007, .012], k: .008 }, { e: [0, .066, .081, .02, .0075, .012], k: .008 },
    { e: [.092, .128, -.006, .012, .028, .018], k: .012 }, { e: [-.092, .128, -.006, .012, .028, .018], k: .012 },
    { e: [.036, .135, .1, .024, .0175, .014], cut: 1, k: .01 }, { e: [-.036, .135, .1, .024, .0175, .014], cut: 1, k: .01 },
  ];
}
const strand = (x, y, z) => .0035 * Math.sin(x * 260 + Math.sin(y * 40) * 2) * (.6 + .4 * Math.sin(z * 90));
const cap = (g = 0) => [{ e: [0, .185, -.022, .096 + g, .098 + g, .108 + g] }, { e: [0, .112, .068, .078, .078, .075], cut: 1, k: .014 }, { e: [0, .06, .02, .14, .058, .14], cut: 1, k: .02 }];
const HAIR = [
  null, () => cap(), () => [...cap(.004), { r: [-.05, .255, .055, .06, .275, .04, .026, .034], k: .03 }, { r: [.05, .27, .03, .05, .24, -.08, .036, .03], k: .03 }],
  () => [0, 1, 2, 3, 4, 5].map(i => ({ e: [0, .235 + .035 * Math.sin((i + 1) * .5), .07 - i * .04, .02, .05, .034], k: .02 })),
  () => [...cap(.006), { r: [-.075, .19, -.03, -.09, .0, -.03, .036, .024], k: .03 }, { r: [.075, .19, -.03, .09, .0, -.03, .036, .024], k: .03 }, { r: [0, .2, -.09, 0, -.09, -.095, .07, .04], k: .05 }],
  () => [...cap(.002), { e: [0, .3, -.045, .038, .036, .038], k: .015 }, { r: [0, .315, -.05, 0, .27, -.12, .022, .01], k: .015 }],
  () => [...cap(.003), ...[-1, 1].flatMap(s => [0, 1, 2, 3, 4, 5].map(i => ({ e: [s * (.082 + .008 * Math.sin(i * 1.3)), .1 - i * .036, .03 + i * .005, .018 - i * .0012, .023, .018 - i * .0012], k: .006 })))],
  () => [...cap(.003), { e: [0, .23, -.13, .03, .03, .03], k: .015 }, { r: [0, .22, -.14, 0, .02, -.15, .036, .014], k: .02 }],
];
const chin = (len, w = 1) => [{ e: [0, .055, .052, .06 * w, .034, .045], k: .03 }, { r: [-.066 * w, .115, .012, -.03, .04, .062, .015, .024], k: .03 }, { r: [.066 * w, .115, .012, .03, .04, .062, .015, .024], k: .03 }, { r: [-.03, .09, .098, .03, .09, .098, .009, .009], k: .012 }, ...(len ? [{ r: [0, .04, .068, 0, .04 - len, .085, .044 * w, .012], k: .03 }] : []), { e: [0, .072, .112, .02, .006, .02], cut: 1, k: .006 }];
const BEARD = [null, () => chin(0), () => chin(.06, 1.06), () => chin(.16, 1.06), () => [...chin(.03, 1.04), ...[0, 1, 2, 3, 4].map(i => ({ e: [0, .012 - i * .03, .08 + i * .003, .022 - i * .0025, .02, .02 - i * .002], k: .005 }))], () => [{ r: [-.004, .093, .106, -.045, .072, .088, .011, .006], k: .008 }, { r: [.004, .093, .106, .045, .072, .088, .011, .006], k: .008 }]];
const cache = new Map(), keep = (k, f) => { if (!cache.has(k)) cache.set(k, f()); const g = cache.get(k); g.userData.keep = 1; return g; };
// Take something off the hero and give its memory back. Shared shapes stay.
const free = o => { o.removeFromParent(); o.traverse(c => { if (c.geometry && !c.geometry.userData.keep) c.geometry.dispose(); for (const m of [c.material].flat()) m?.dispose?.(); c.skeleton?.dispose(); }); };

// ---------- Things to wear and hold ----------
const lathe = (pts, n = 20) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
export const HELMS = {
  cap: c => { const g = new T.Group(); g.add(mesh(lathe([[.112, 0], [.112, .03], [.1, .08], [.06, .125], [0, .14]]), wood(c || '#5b3b26'))); g.add(mesh(new T.TorusGeometry(.11, .012, 6, 24).rotateX(Math.PI / 2), wood('#3a2718'))); return g; },
  nasal: c => { const g = new T.Group(), m = steel(c); g.add(mesh(lathe([[.114, 0], [.114, .03], [.104, .08], [.06, .14], [0, .175]]), m)); g.add(mesh(new T.TorusGeometry(.113, .011, 6, 24).rotateX(Math.PI / 2), steel('#8a6a3c'))); g.add(mesh(new T.BoxGeometry(.018, .085, .012), steel('#8a6a3c'), 0, -.03, .116)); return g; },
  horned: c => { const g = HELMS.nasal(c), m = new T.MeshStandardMaterial({ color: '#e6d9bd', roughness: .5 }); for (const s of [-1, 1]) { const curve = new T.CatmullRomCurve3([V(s * .1, .04, 0), V(s * .17, .05, .01), V(s * .205, .11, .02), V(s * .19, .185, .03)]); const t = new T.TubeGeometry(curve, 10, .022, 8), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 9) / 10, c0 = curve.getPoint(Math.min(1, k)), q = V().fromBufferAttribute(p, i).sub(c0).multiplyScalar(1 - k * .85).add(c0); p.setXYZ(i, q.x, q.y, q.z); } t.computeVertexNormals(); g.add(mesh(t, m)); } return g; },
  wolf: c => { const g = new T.Group(), fur = new T.MeshStandardMaterial({ color: c || '#59606a', roughness: 1 }); g.add(mesh(keep('wolf', () => carve([{ e: [0, .05, -.03, .125, .11, .13] }, { r: [0, .09, .06, 0, .075, .17, .055, .03], k: .04 }, { e: [.075, .16, .01, .024, .05, .018], k: .02 }, { e: [-.075, .16, .01, .024, .05, .018], k: .02 }, { r: [0, -.02, -.1, 0, -.2, -.13, .11, .07], k: .05 }, { e: [0, -.06, .1, .1, .1, .1], cut: 1, k: .02 }], .011, (x, y, z) => .012 * noise(x * 60, y * 30, z * 60))), fur)); for (const s of [-1, 1]) g.add(mesh(new T.SphereGeometry(.009, 8, 6), new T.MeshBasicMaterial({ color: '#ffc145' }), s * .036, .115, .115)); return g; },
  crown: c => { const g = new T.Group(), m = steel(c || '#e2ae3f'); g.add(mesh(new T.CylinderGeometry(.115, .11, .04, 24, 1, true), Object.assign(m, { side: T.DoubleSide }))); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.add(mesh(new T.ConeGeometry(.018, i ? .06 : .09, 4), m, Math.sin(a) * .113, i ? .045 : .06, Math.cos(a) * .113)); } g.add(mesh(new T.OctahedronGeometry(.016), new T.MeshStandardMaterial({ color: '#c0392b', roughness: .15, emissive: '#5a0d06' }), 0, .01, .118)); return g; },
};
const plate = (pts, depth) => { const s = new T.Shape(); pts.forEach((p, i) => i ? (p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p)) : s.moveTo(...p)); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1 }).translate(0, 0, -depth / 2); };
// Weapons point up the +y axis with the grip at 0.
export const WEAPONS = {
  club: c => { const g = new T.Group(); g.add(mesh(lathe([[0, -.12], [.018, -.12], [.02, .1], [.05, .38], [.052, .5], [.03, .56], [0, .57]], 9), wood(c || '#6b452a'))); for (let i = 0; i < 8; i++) { const a = i * 2.4, k = mesh(new T.ConeGeometry(.012, .04, 5), steel(), Math.sin(a) * .058, .36 + i * .02, Math.cos(a) * .058); k.rotation.set(Math.cos(a) * 1.57, 0, -Math.sin(a) * 1.57); g.add(k); } return g; },
  axe: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.016, .019, .78, 8), wood(), 0, .22)); g.add(mesh(plate([[-.03, .44], [.05, .45], [.16, .58, .2, .6], [.24, .44, .17, .3], [.07, .39, .05, .4], [-.03, .4]], .018), steel(c), 0, .02)); return g; },
  greataxe: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.018, .021, 1.05, 8), wood('#40291a'), 0, .28)); for (const s of [0, Math.PI]) { const b = mesh(plate([[0, .58], [.05, .58], [.17, .72, .22, .75], [.29, .55, .2, .36], [.07, .5, .05, .52], [0, .52]], .02), steel(c), 0, .02); b.rotation.y = s; g.add(b); } g.add(mesh(new T.ConeGeometry(.022, .12, 6), steel(c), 0, .85)); return g; },
  sword: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.016, .016, .15, 8), wood('#40291a'))); g.add(mesh(new T.SphereGeometry(.026, 10, 8), steel('#e2ae3f'), 0, -.09)); g.add(mesh(new T.BoxGeometry(.17, .026, .034), steel('#e2ae3f'), 0, .085)); g.add(mesh(plate([[-.03, .1], [.03, .1], [.024, .74], [0, .82], [-.024, .74]], .007), steel(c))); return g; },
  hammer: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.018, .022, .8, 8), wood('#40291a'), 0, .22)); g.add(mesh(new T.BoxGeometry(.27, .14, .14, 2, 1, 1), steel(c), 0, .58)); for (const s of [-1, 1]) g.add(mesh(new T.BoxGeometry(.03, .17, .17), steel('#e2ae3f'), s * .1, .58)); return g; },
  frost: c => { const g = new T.Group(), ice = new T.MeshStandardMaterial({ color: '#bfeeff', emissive: '#2fa6d8', emissiveIntensity: .7, roughness: .15 }); g.add(mesh(new T.CylinderGeometry(.018, .02, .95, 8), wood('#2b3440'), 0, .26)); g.add(mesh(plate([[0, .56], [.04, .56], [.14, .68, .2, .76], [.32, .54, .16, .3], [.06, .46, .04, .5], [0, .5]], .02), ice, 0, .02)); g.add(mesh(new T.ConeGeometry(.03, .2, 5).rotateZ(Math.PI / 2), ice, -.1, .55)); return g; },
  none: () => new T.Group(),
};
export function weight(kind, big = 1, c = '#30363d') {   // origin at the grip
  const g = new T.Group(), iron = new T.MeshStandardMaterial({ color: c, roughness: .5, metalness: .55 }), r = .045 + .035 * big;
  g.userData.hang = kind !== 'dumbbell'; if (kind === 'kettlebell') { g.add(mesh(new T.TorusGeometry(.044, .012, 8, 20), iron, 0, -.03)); g.add(mesh(new T.SphereGeometry(.062 + .035 * big, 18, 14), iron, 0, -.115 - .03 * big)); return g; }
  if (kind === 'bag') { g.add(mesh(new T.TorusGeometry(.03, .008, 6, 14), wood('#40291a'), 0, 0)); g.add(mesh(keep('bag', () => carve([{ e: [0, -.18, 0, .14, .16, .09] }, { e: [0, -.2, .07, .09, .09, .05], k: .02 }], .014)), wood('#8a5a33'))); return g; }
  g.add(mesh(new T.CylinderGeometry(.014, .014, .15, 10).rotateX(Math.PI / 2), steel()));
  for (const s of [-1, 1]) { g.add(mesh(new T.CylinderGeometry(r, r, .05, 8).rotateX(Math.PI / 2), iron, 0, 0, s * .1)); g.add(mesh(new T.CylinderGeometry(r * .8, r * .8, .02, 8).rotateX(Math.PI / 2), iron, 0, 0, s * .135)); }
  return g;
}

// ---------- The character ----------
export const zero = () => Object.fromEntries(GROUPS.map(g => [g, 0]));
export class Hero {
  constructor(o = {}) {
    this.group = new T.Group(); this.glow = { value: new Array(8).fill(0) }; this.bones = BONES.map(() => new T.Bone()); this.bones.forEach(b => this.group.add(b));
    this.b = Object.fromEntries(BONES.map((n, i) => [n, this.bones[i]])); this.skins = []; this.worn = []; this.props = []; this.hands = [V(), V()]; this.time = 0;
    this.build(o);
  }
  // o: dims, muscle, frame, look {skin, hair, hairColor, beard, face, paint, eye}, wear {top, topC, legs, legsC, boots, bracers, belt, helm, helmC, pads, cloak, cloakC, weapon, weaponC}, extra(hero)
  build(o) {
    this.o = o; const d = { ...HERO, ...o.dims }, m = { ...zero(), ...o.muscle }, f = o.frame || 0, L = o.look || {}, W = o.wear || {}, j0 = joints(d), H = j0.hipY, C = [];
    const under = !o.bare, lk = W.legs || (under ? 'under' : ''), tk = W.top || (under ? 'under' : '');   // nobody is ever undressed: linens stay on under everything
    const legs = { under: [.5, .014], shorts: [.5, .02], trousers: [.17, .02], baggy: [.2, .03] }[lk]; if (legs) C.push({ id: 'legs', t: legs[1], from: legs[0] * H, to: H + .085, rough: lk === 'baggy' ? .022 : .008 });
    const top = { under: { from: H - .02, neck: .53, sleeve: .1 }, tank: { from: H - .13, neck: .54, sleeve: .07 }, tunic: { from: H - .14, neck: .55, sleeve: .19 }, long: { from: H - .15, neck: .56, sleeve: .47 }, fur: { from: H - .05, neck: .54, rough: .05, t: .014 }, mail: { from: H - .15, neck: .55, sleeve: .22, t: .018 } }[tk]; if (top) C.push({ id: 'top', t: .015, hang: 0, ...top });
    if (W.belt !== 0) C.push({ id: 'belt', t: .026, from: H + .045, to: H + .1, ...(top && { hang: .011 }) });
    if (W.boots) C.push({ id: 'boots', t: .015, from: -.1, to: W.boots === 'high' ? H * .47 : H * .3, rough: W.boots === 'fur' ? .035 : 0 });
    if (W.bracers) C.push({ id: 'bracers', zone: 'arm', t: .013, from: .33, to: .5 }); else if (o.wraps !== 0) C.push({ id: 'wraps', zone: 'arm', t: .006, from: .47, to: .57 });
    const r = sculpt(d, m, f, C, o.h); this.j = r.joints; this.d = d;
    for (const s of this.skins) free(s); this.skins = [];
    for (const w of this.worn) free(w); this.worn = [];
    const skel = new T.Skeleton(this.bones, BONES.map(n => new T.Matrix4().makeTranslation(...this.j.rest[n].clone().negate().toArray())));
    const skinColor = L.skinHex || SKINS[L.skin ?? 1], put = (g, material) => { const s = new T.SkinnedMesh(g, material); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; this.group.add(s); s.bind(skel, new T.Matrix4()); this.skins.push(s); return s; };
    const skinM = mat(skinColor, { roughness: .62, flatShading: !!o.flat, ...o.skinMat }, this.glow); put(r.body, skinM);
    const cloth = { legs: [lk === 'under' ? '#a79b83' : W.legsC || '#4a4038', { roughness: .95 }], top: [tk === 'under' ? '#cdc1a6' : W.topC || '#8c3b2e', W.top === 'mail' ? { roughness: .42, metalness: .75 } : { roughness: .93 }], belt: [W.beltC || '#33241a', { roughness: .6 }], boots: [W.bootsC || '#3c2a1d', { roughness: .8 }], bracers: [W.bracersC || '#4b3222', W.bracers === 'steel' ? { roughness: .35, metalness: .8 } : { roughness: .7 }], wraps: ['#d6cbb5', { roughness: 1 }] };
    for (const [id, g] of Object.entries(r.clothes)) put(g, mat(cloth[id][0], { ...cloth[id][1], side: T.DoubleSide }, this.glow, .16));   // cloth only warms a little, or it reads as bare skin
    // head
    const head = new T.Group(); head.scale.setScalar(d.head * 1.06); this.b.head.add(head); this.worn.push(head); this.headG = head;
    if (!o.noFace) {
      head.add(mesh(keep(`h${L.face || 0}${f}`, () => carve(faceShapes(L, f), .0078)), mat(skinColor, { roughness: .62, flatShading: !!o.flat, ...o.skinMat })));
      const hair = mat(L.hairHex || HAIRS[L.hairColor ?? 1], { roughness: .85 }), white = new T.MeshStandardMaterial({ color: o.eyeHex ? o.eyeHex : '#f4efe6', roughness: .3, emissive: o.eyeHex || '#000', emissiveIntensity: 1.4 }), iris = new T.MeshStandardMaterial({ color: L.eye || '#3b2a1c', roughness: .15 });
      this.lids = [];
      for (const s of [-1, 1]) { const e = new T.Group(); e.position.set(s * .036, .135, .0805); e.add(mesh(new T.SphereGeometry(.0205, 14, 10), white)); if (!o.eyeHex) e.add(mesh(new T.SphereGeometry(.0125, 12, 8), iris, 0, 0, .0105)); head.add(e); if (!o.eyeHex) { const lid = mesh(new T.SphereGeometry(.0218, 14, 8, 0, Math.PI * 2, 0, 1.18), mat(skinColor, { roughness: .7 })); lid.position.copy(e.position); lid.rotation.x = .36; head.add(lid); } this.lids.push(e); const brow = mesh(new T.CapsuleGeometry(.0055, .026, 3, 6).rotateZ(Math.PI / 2), hair, s * .038, .1655, .1); brow.rotation.set(0, s * .35, s * (f > .5 ? .13 : .2)); if (!o.bald) head.add(brow); }
      head.add(mesh(new T.CapsuleGeometry(.0028, .03, 2, 6).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: '#5a2a20', roughness: .8 }), 0, .0725, .0935));
      const hid = W.helm && W.helm !== 'none', hs = L.hair ?? 1; if (hs && HAIR[hs] && !(hid && [3, 5].includes(hs))) { const hm = mesh(keep('hair' + hs, () => carve(HAIR[hs](), .0085, strand)), hair); if (hid) hm.scale.set(.97, .93, .97); head.add(hm); }
      if (L.beard) head.add(mesh(keep('beard' + L.beard, () => carve(BEARD[L.beard](), .0075, strand)), hair));
      if (L.paint) this.paint(head, L.paint, L.paintC || '#2f5673');
    }
    if (W.helm && HELMS[W.helm]) { const h = HELMS[W.helm](W.helmC); h.position.set(0, .172, -.012); h.scale.setScalar(1.02); head.add(h); }
    if (W.pads) for (const [s, k] of [[1, 'L'], [-1, 'R']]) { const g = new T.Group(), fur = W.pads === 'fur', pm = fur ? new T.MeshStandardMaterial({ color: W.padsC || '#6f6457', roughness: 1 }) : steel(W.padsC), big = 1 + .42 * m.shoulders; g.add(mesh(fur ? keep('pad', () => carve([{ e: [0, 0, 0, .095, .062, .098] }], .011, (x, y, z) => .024 * noise(x * 60, y * 40, z * 60) - .008)) : new T.SphereGeometry(.09, 16, 8, 0, 7, 0, 1.5), pm)); if (!fur) g.add(mesh(new T.TorusGeometry(.09, .009, 6, 20).rotateX(Math.PI / 2), steel('#b98a3c'), 0, .008)); g.scale.setScalar(big); g.position.set(s * .02, .022, 0); g.rotation.z = -s * .5; this.b['arm' + k].add(g); this.worn.push(g); }
    this.setWeapon(W.weapon, W.weaponC); this.setCloak(W.cloak, W.cloakC); o.extra?.(this);
  }
  paint(head, id, c) {   // face paint sits just above the skin
    const m = new T.MeshStandardMaterial({ color: c, roughness: .9 }), bar = (x, y, z, w, h, ry = 0, rz = 0) => { const p = mesh(new T.BoxGeometry(w, h, .004), m, x, y, z); p.rotation.set(0, ry, rz); p.castShadow = false; head.add(p); };
    if (id === 1) for (const s of [-1, 1]) { bar(s * .054, .118, .087, .04, .012, s * .55); bar(s * .02, .121, .1025, .03, .012, s * .2); }
    if (id === 2) for (const i of [0, 1, 2]) bar(.04 + i * .014, .105 - i * .002, .094 - i * .009, .005, .05, .5 + i * .15, .25);
    if (id === 3) for (const i of [-1, 0, 1]) bar(i * .013, .047, .0885 - Math.abs(i) * .004, .005, .03, i * .3);
    if (id === 4) { for (const i of [0, 1, 2, 3]) bar(.03 + i * .015, .108, .0975 - i * i * .0035, .012, .055 - i * .006, .25 + i * .2); bar(.036, .184, .093, .05, .022, .35); }
  }
  setWeapon(id, c) { if (this.weapon) free(this.weapon); this.weapon = null; if (!id || id === 'none') return; const w = this.weapon = WEAPONS[id](c), a = V(-.62, -.785, 0).normalize().multiplyScalar(.062); w.position.copy(a); w.quaternion.setFromUnitVectors(Y, V(-.62 * .62, -.785 * .62, .8).normalize()); this.b.handR.add(w); }
  setCloak(on, c = '#8c3b2e') {
    if (this.cloak) { free(this.cloak); this.cloak = null; } if (!on) return;
    const g = new T.PlaneGeometry(1, 1, 8, 9), fur = on === 'fur'; this.cloak = mesh(g, new T.MeshStandardMaterial({ color: c, roughness: .95, side: T.DoubleSide })); this.cloak.frustumCulled = false; this.group.add(this.cloak);
    const ruff = mesh(keep('ruff', () => carve(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 4.4 + Math.PI; return { e: [Math.sin(a) * .135, Math.abs(i - 4) * -.012 + .03, Math.cos(a) * .1 - .01, .05, .042, .05], k: .03 }; }), .012, (x, y, z) => .022 * noise(x * 60, y * 40, z * 60) - .006)), new T.MeshStandardMaterial({ color: fur ? '#e3dccd' : '#54483c', roughness: 1 })); ruff.position.set(0, this.j.shUp - this.j.chestUp + .01, 0); this.b.chest.add(ruff); this.worn.push(ruff);
  }
  free() { free(this.group); }
  setProps(list) { for (const p of this.props) free(p.obj); this.props = list; for (const p of list) this.group.add(p.obj); }

  // ---------- Posing ----------
  pose(p, dt = 0) {
    const j = this.j, b = this.b, q = new T.Quaternion, D = Math.PI / 180; this.time += dt;
    const k = this.d.leg, hip = V(p.hip[0], p.hip[1] * j.hipY / .93, p.hip[2] * k);
    const R = new T.Quaternion().setFromAxisAngle(X, p.pitch * D).multiply(q.setFromAxisAngle(Z, p.roll * D).clone()), Rt = R.clone().multiply(q.setFromAxisAngle(X, (p.bend || 0) * D)).multiply(new T.Quaternion().setFromAxisAngle(Y, p.twist * D)), Rp = new T.Quaternion().setFromAxisAngle(X, p.pitch * D * (p.lie ? 1 : .72)).multiply(q.setFromAxisAngle(Z, p.roll * D).clone());
    b.pelvis.position.copy(hip); b.pelvis.quaternion.copy(Rp);
    const breathe = Math.sin(this.time * (p.pant ? 4.4 : 1.7)) * (p.pant ? .008 : .004);
    b.chest.position.copy(hip).add(V(0, j.chestUp, 0).applyQuaternion(Rt)); b.chest.quaternion.copy(Rt); b.chest.scale.set(1 + breathe, 1 + breathe * .4, 1 + breathe * 2);
    b.head.position.copy(hip).add(V(0, j.neckUp, 0).applyQuaternion(Rt));
    const look = p.lie ? 0 : -p.pitch * .72; b.head.quaternion.copy(Rt).multiply(new T.Quaternion().setFromAxisAngle(Y, (p.turn || 0) * D - (p.lie ? 0 : p.twist * D * .7))).multiply(new T.Quaternion().setFromAxisAngle(X, (look + (p.nod || 0)) * D));
    const limb = (n1, n2, n3, S, E, l1, l2, pole, restDir, restFront, front) => {
      const d = E.clone().sub(S); let L = d.length(); const max = (l1 + l2) * .9995; if (L > max) { d.multiplyScalar(max / L); L = max; } L = Math.max(L, Math.abs(l1 - l2) + .02); d.normalize();
      const pp = pole.clone().addScaledVector(d, -pole.dot(d)); if (pp.lengthSq() < 1e-6) pp.set(d.y, -d.x, .01); pp.normalize();
      const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), a = Math.acos(T.MathUtils.clamp(c, -1, 1)), K = S.clone().addScaledVector(d, Math.cos(a) * l1).addScaledVector(pp, Math.sin(a) * l1), W = S.clone().addScaledVector(d, L);
      const frame = (dir, fr) => { const y = dir.clone().normalize(), z = fr.clone().addScaledVector(y, -fr.dot(y)).normalize(), x = V().crossVectors(y, z); return new T.Matrix4().makeBasis(x, y, z); }, rest = frame(restDir, restFront).invert(), fr = pp.clone().multiplyScalar(front);
      const Q = dir => new T.Quaternion().setFromRotationMatrix(frame(dir, fr).multiply(rest)), q1 = Q(K.clone().sub(S)), q2 = Q(W.clone().sub(K));
      b[n1].position.copy(S); b[n1].quaternion.copy(q1); b[n2].position.copy(K); b[n2].quaternion.copy(q2);
      return { K, W, q2 };
    };
    [[1, 'L', p.hl, p.fl, p.el, p.kl, p.fpl], [-1, 'R', p.hr, p.fr, p.er, p.kr, p.fpr]].forEach(([s, n, h, ft, ep, kp, fp], i) => {
      const S = hip.clone().add(V(s * j.shX, j.shUp, 0).applyQuaternion(Rt)), sp = h[3], ar = j.reach / .32, E = sp === 'g' ? V(s * h[0], h[1], h[2]) : V(s * h[0], h[1], h[2]).multiplyScalar(ar); if (sp === 't') E.applyQuaternion(Rt); if (sp !== 'g') E.add(S);
      const r = limb('arm' + n, 'fore' + n, 'hand' + n, S, E, j.upper, j.reach, V(s * ep[0], ep[1], ep[2]).applyQuaternion(Rt), V(s * .62, -.785, 0), Z, -1);
      const dir = r.W.clone().sub(r.K).normalize(); b['hand' + n].position.copy(r.K).addScaledVector(dir, j.fore); b['hand' + n].quaternion.copy(r.q2); this.hands[i].copy(r.K).addScaledVector(dir, j.fore + .062);
      const HP = hip.clone().add(V(s * j.hipX, -.005, 0).applyQuaternion(Rp)), an = V(s * ft[0], (ft[1] + .09), ft[2] * k), l = limb('thigh' + n, 'shin' + n, 'foot' + n, HP, an, j.thigh, j.shin, V(s * kp[0], kp[1], kp[2]), V(0, -1, 0), Z, 1);
      b['foot' + n].position.copy(l.W); b['foot' + n].quaternion.setFromAxisAngle(Y, s * (kp[2] > .2 ? Math.atan2(kp[0], kp[2]) : 0) * .8).multiply(new T.Quaternion().setFromAxisAngle(X, fp * D));
    });
    // weights follow the hands
    for (const w of this.props) { const at = w.at === 'both' ? this.hands[0].clone().add(this.hands[1]).multiplyScalar(.5) : this.hands[w.at === 'L' ? 0 : 1]; w.obj.position.copy(at); w.obj.rotation.set(0, (p.grip || 0) * Math.PI / 2, 0); if (w.obj.userData.hang) w.obj.rotation.x = -(p.arc || 0) * Math.PI / 2; else if (p.gripUp) w.obj.rotateX(p.gripUp * Math.PI / 2); }
    if (this.lids) { const bl = this.time % 3.7 < .12 ? .12 : 1; for (const e of this.lids) e.scale.y = bl; }
    if (this.cloak) this.drape(hip, Rt, p);
  }
  drape(hip, Rt, p) {
    const a = this.cloak.geometry.attributes.position, j = this.j, t = this.time, back = V(0, 0, -1).applyQuaternion(Rt); let i = 0; back.y = 0;
    for (let r = 0; r <= 9; r++) for (let c = 0; c <= 8; c++, i++) {
      const u = c / 8 - .5, v = r / 9, S = hip.clone().add(V(u * j.shX * 1.75, j.shUp + .035 - Math.abs(u) * .05, -.085 - this.o.muscle?.back * .03 - .035 * Math.cos(u * 3) - (this.d.bulk || 0) * .1).applyQuaternion(Rt));
      S.addScaledVector(back, .05 + .16 * v + .035 * Math.sin(t * 2.2 + u * 5 + v * 4) * v + (p.wind || 0) * v * .35); S.x += u * .2 * v + .02 * Math.sin(t * 1.4 + v * 5) * v; S.y -= v * (j.hipY + j.shUp - .3) * (p.pitch > 40 ? .5 : 1); S.addScaledVector(back, .025 * Math.sin(u * 22) * v); if (S.y < .03) S.y = .03;
      a.setXYZ(i, S.x, S.y, S.z);
    }
    a.needsUpdate = true; this.cloak.geometry.computeVertexNormals();
  }
}
