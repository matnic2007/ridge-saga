// The human model (MakeHuman, CC0; see models/LICENSE.txt): loads it, grows its muscles, and cuts clothes to fit whatever size it is.
import * as T from './vendor/three.module.min.js';
import { noise } from './body.js';

const url = f => new URL('./models/' + f, import.meta.url).href;
const [meta, bin] = await Promise.all([fetch(url('people.json')).then(r => r.json()), fetch(url('people.bin')).then(r => r.arrayBuffer())]);
export const BONES = meta.bones, GROUPS = meta.groups;
const N = meta.n, U = 1 / (meta.q * 10), SKIN = 13380;   // file units to metres; the first SKIN points are skin, the rest are cloth guides and joint markers
const get = (A, r) => new A(bin, r[0], r[1]), sp = m => ({ i: get(Uint16Array, m.i), d: get(Int16Array, m.d) });
const SI = get(Uint8Array, meta.si), SW = get(Uint8Array, meta.sw), PART = Object.fromEntries(Object.entries(meta.parts).map(([k, p]) => [k, { v: get(Uint16Array, p.v), i: get(Uint16Array, p.i), uv: p.uv && get(Uint16Array, p.uv) }]));
const FRAMES = meta.frames.map(f => ({ base: get(Int16Array, f.base), mask: get(Uint8Array, f.mask), hi: f.hi.map(sp), lo: f.lo.map(sp), heavy: sp(f.heavy), fist: sp(f.fist), flat: sp(f.flat), hand: f.hand })), MORPH = Object.fromEntries(Object.entries(meta.morphs).map(([k, m]) => [k, sp(m)]));
const FIT = Object.fromEntries(Object.entries(meta.fits).map(([k, f]) => [k, { scale: f.scale, ref: get(Uint16Array, f.ref), w: get(Float32Array, f.w), of: get(Float32Array, f.of), v: get(Uint16Array, f.v), uv: get(Float32Array, f.uv), i: get(Uint16Array, f.i) }]));
const loader = new T.TextureLoader(), texs = {}, load = async (n, srgb) => { const t = await loader.loadAsync(url(n + '.jpg')); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; t.userData.keep = 1; texs[n] = t; };
await Promise.all([...['skin0', 'skin1', 'eye-brown', 'eye-blue'].map(n => load(n, 1)), ...['short02', 'short04', 'short03', 'long01', 'braid01', 'ponytail01', 'bob01', 'brows', 'browsF', 'lashes'].map(n => load(n))]);
export const TEX = texs;

export const HERO = { leg: 1, torso: 1, arm: 1, sh: 1, hip: 1, head: 1, bulk: 0, belly: 0, thin: 0 };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, V3 = (...a) => new T.Vector3(...a);
// Skin triangles and neighbours, by point rather than by texture corner, so seams never show.
const tris = p => Uint16Array.from(p.i, q => p.v[q]), BODY = tris(PART.body);
const ring = (idx, n) => { const s = Array.from({ length: n }, () => new Set()); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3]; s[a].add(b); s[b].add(a); } return s.map(q => [...q]); };
const NEAR = ring(BODY, SKIN);
export function normals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { n[o] += x; n[o + 1] += y; n[o + 2] += z; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
}

// ---------- The body ----------
// muscle: 0 is a beginner, 1 is a legend. Each muscle group moves on its own.
export function shape(d, m, frame, look = {}) {
  const F = FRAMES[frame ? 1 : 0], p = Float32Array.from(F.base), add = (s, k) => { if (!k) return; const { i, d } = s; for (let q = 0; q < i.length; q++) { const o = i[q] * 3; p[o] += d[q * 3] * k; p[o + 1] += d[q * 3 + 1] * k; p[o + 2] += d[q * 3 + 2] * k; } };
  add(MORPH['face' + (look.face || 0)], frame ? .3 : 1); if (!frame) add(MORPH.rugged, 1); add(MORPH.brute, look.brute || 0); add(MORPH.gaunt, look.gaunt || 0); add(F.heavy, d.bulk * 1.15); add(MORPH.belly, d.belly * 1.1);
  // neighbours never lag far behind, so one well-trained muscle still sits on a believable body
  const by = { chest: ['shoulders', 'back'], back: ['shoulders', 'chest'], shoulders: ['arms', 'chest', 'back'], arms: ['shoulders'], core: ['chest'], legs: ['glutes'], glutes: ['legs'] }, size = g => Math.max(m[g] || 0, ...by[g].map(n => (m[n] || 0) - .42));
  const her = { chest: 1, back: 1.05, shoulders: 1.15, arms: 1.35, core: 1.5, legs: 1.5, glutes: 1.5 };   // a woman's muscle shows most in the legs, core and arms
  GROUPS.forEach((g, k) => { const t = (d.lean ?? -.55) * (frame ? .75 : 1) + size(g) * (frame ? her[g] : 2.2); if (t < 0) add(F.lo[k], -t); else add(F.hi[k], t); });
  let floor = 1e9; for (let i = 0; i < SKIN; i++) floor = Math.min(floor, p[i * 3 + 1]); for (let i = 0; i < N; i++) { p[i * 3] *= U; p[i * 3 + 1] = (p[i * 3 + 1] - floor) * U; p[i * 3 + 2] *= U; }
  const J = {}; for (const k in meta.joints) { const v = meta.joints[k], c = V3(); for (const i of v) c.add(V3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); J[k] = c.divideScalar(v.length); }
  J.pelvis = J.hipL.clone().add(J.hipR).multiplyScalar(.5);
  if (d.thin > 0) waste(p, J, d.thin);
  if (['leg', 'arm', 'sh', 'hip', 'head', 'torso'].some(k => d[k] !== 1)) resize(p, J, d);
  return { p, J, F, m, wrist: { L: meta.joints.wrL, R: meta.joints.wrR } };
}
// Skin and bones: flesh falls away from the limbs and belly, but joints stay as wide as ever.
function waste(p, J, k) {
  const L = {}, tor = { pelvis: 1, spine: 1, chest: 1, clavL: 1, clavR: 1, neck: 1 }, y0 = J.pelvis.y, y1 = J.neck.y; for (const s of ['L', 'R']) { L['arm' + s] = ['sh', 'el', .4]; L['fore' + s] = L['twist' + s] = ['el', 'wr', .5]; L['thigh' + s] = ['hip', 'knee', .46]; L['shin' + s] = ['knee', 'ankle', .5]; for (const b of ['arm', 'fore', 'twist', 'thigh', 'shin']) { const q = L[b + s]; const a = J[q[0] + s], e = J[q[1] + s]; L[b + s] = { a, d: e.clone().sub(a), l2: e.distanceToSquared(a), mid: q[2] }; } }
  const v = V3(), o = V3(), r = V3();
  for (let i = 0; i < N; i++) { v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); r.set(0, 0, 0); let t = 0; for (let c = 0; c < 4; c++) { const w = SW[i * 4 + c]; if (!w) continue; const b = BONES[SI[i * 4 + c]], q = L[b]; t += w; if (q) { o.copy(v).sub(q.a); const u = o.dot(q.d) / q.l2, end = Math.exp(-(((u < .5 ? u : 1 - u) / .13) ** 2)), f = 1 - k * (1 - (q.mid + (.78 - q.mid) * end)); o.addScaledVector(q.d, -u).multiplyScalar(f).addScaledVector(q.d, u).add(q.a); r.addScaledVector(o, w); } else if (tor[b]) { const u = (v.y - y0) / (y1 - y0), wa = Math.exp(-(((u - .3) / .22) ** 2)), up = smooth(.55, .85, u), fx = 1 - k * (.27 + .1 * wa - .03 * up), fz = 1 - k * (.32 + .17 * wa - .04 * up), z = J.spine.z - .01; r.addScaledVector(o.set(v.x * fx, v.y, z + (v.z - z) * fz), w); } else r.addScaledVector(v, w); }
    if (t) { p[i * 3] = r.x / t; p[i * 3 + 1] = r.y / t; p[i * 3 + 2] = r.z / t; } }
  for (const s of ['L', 'R']) for (const n of ['clav']) J[n + s].x *= 1 - k * .16;
}
// Other creatures: longer arms, shorter legs, bigger heads.
function resize(p, J, d) {
  const O = Object.fromEntries(Object.entries(J).map(([k, v]) => [k, v.clone()])), Q = J, scale = {}, set = (b, k, axis) => { scale[b] = { k, axis }; }, down = (a, b, k) => Q[a].clone().add(O[b].clone().sub(O[a]).multiplyScalar(k)), legs = (O.pelvis.y - O.ankleL.y) * (d.leg - 1);
  const lift = v => { v.y += legs; return v; }; for (const k of ['pelvis', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR']) lift(Q[k]);
  for (const k of ['spine', 'chest', 'neck', 'head', 'clavL', 'clavR']) Q[k].y = Q.pelvis.y + (O[k].y - O.pelvis.y) * d.torso;
  const from = { pelvis: 'pelvis', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head' }; set('pelvis', V3(d.hip, 1, 1 + (d.hip - 1) * .6)); set('spine', V3((d.hip + d.sh) / 2, d.torso, 1)); set('chest', V3(d.sh, d.torso, 1 + (d.sh - 1) * .5)); set('neck', V3(1 + (d.sh - 1) * .8, d.torso, 1 + (d.sh - 1) * .6)); set('head', V3(d.head, d.head, d.head));
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    Q['hip' + k].set(O['hip' + k].x * d.hip, Q.pelvis.y + O['hip' + k].y - O.pelvis.y, O['hip' + k].z); Q['knee' + k].copy(down('hip' + k, 'knee' + k, d.leg)); Q['ankle' + k].copy(Q['knee' + k]).add(O['ankle' + k].clone().sub(O['knee' + k]).multiplyScalar(d.leg)); Q['toes' + k].copy(Q['ankle' + k]).add(O['toes' + k].clone().sub(O['ankle' + k]));
    Q['sh' + k].set(O['sh' + k].x * d.sh, Q.chest.y + (O['sh' + k].y - O.chest.y) * d.torso, O['sh' + k].z); let last = 'sh' + k; for (const n of ['el', 'mid', 'wr']) { const q = Q[last].clone().add(O[n + k].clone().sub(O[last]).multiplyScalar(d.arm)); Q[n + k].copy(q); last = n + k; }
    const fat = 1 + (d.sh - 1) * .6; from['clav' + k] = 'clav' + k; set('clav' + k, V3(d.sh, 1, 1)); from['arm' + k] = 'sh' + k; from['fore' + k] = 'el' + k; from['twist' + k] = 'mid' + k; from['hand' + k] = 'wr' + k; from['thigh' + k] = 'hip' + k; from['shin' + k] = 'knee' + k; from['foot' + k] = 'ankle' + k; from['toes' + k] = 'toes' + k;
    for (const [b, a, c, l, w] of [['arm', 'sh', 'el', d.arm, fat], ['fore', 'el', 'wr', d.arm, fat], ['twist', 'el', 'wr', d.arm, fat], ['thigh', 'hip', 'knee', d.leg, d.hip], ['shin', 'knee', 'ankle', d.leg, d.hip]]) scale[b + k] = { w, l, axis: O[c + k].clone().sub(O[a + k]).normalize() }; const hw = 1 + (d.arm - 1) * .8; set('hand' + k, V3(hw, hw, hw)); set('foot' + k, V3(1, 1, 1)); set('toes' + k, V3(1, 1, 1));
  }
  const v = V3(), r = V3(), o = V3();
  for (let i = 0; i < N; i++) { v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); r.set(0, 0, 0); let t = 0; for (let c = 0; c < 4; c++) { const w = SW[i * 4 + c]; if (!w) continue; const b = BONES[SI[i * 4 + c]], j = from[b], s = scale[b]; o.copy(v).sub(O[j]); if (s.axis) { const q = o.dot(s.axis); o.multiplyScalar(s.w).addScaledVector(s.axis, q * (s.l - s.w)); } else o.multiply(s.k); r.addScaledVector(o.add(Q[j]), w); t += w; } if (t) { r.divideScalar(t); p[i * 3] = r.x; p[i * 3 + 1] = r.y; p[i * 3 + 2] = r.z; } }
}

// ---------- Meshes ----------
const finish = o => { const g = new T.BufferGeometry(), a = (n, A, s) => g.setAttribute(n, new T.BufferAttribute(A, s)); a('position', o.pos, 3); a('normal', o.nor, 3); a('skinIndex', o.si, 4); a('skinWeight', o.sw, 4); a('mg', o.mg, 4); a('mh', o.mh, 3); if (o.uv) a('uv', o.uv, 2); if (o.ex) a('ex', o.ex, 4); g.setIndex(new T.BufferAttribute(o.idx instanceof Uint32Array ? o.idx : Uint32Array.from(o.idx), 1)); return g; };
// hide(point) says where clothes cover the skin, so skin never pokes through cloth
export function skin(B, hide) {
  const { p, F } = B, nor = normals(p, BODY), v = PART.body.v, n = v.length, o = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), si: new Uint8Array(n * 4), sw: new Float32Array(n * 4), mg: new Float32Array(n * 4), mh: new Float32Array(n * 3), uv: new Float32Array(n * 2), ex: new Float32Array(n * 4) };
  const ao = new Float32Array(SKIN); for (let i = 0; i < SKIN; i++) { const q = NEAR[i]; if (!q.length) continue; let x = 0, y = 0, z = 0, l = 0; for (const k of q) { const a = p[k * 3] - p[i * 3], b = p[k * 3 + 1] - p[i * 3 + 1], c = p[k * 3 + 2] - p[i * 3 + 2]; x += a; y += b; z += c; l += Math.hypot(a, b, c); } ao[i] = (x * nor[i * 3] + y * nor[i * 3 + 1] + z * nor[i * 3 + 2]) / (l || 1); }
  for (let r = 0; r < 2; r++) { const c = ao.slice(); for (let i = 0; i < SKIN; i++) { const q = NEAR[i]; if (!q.length) continue; let s = 0; for (const k of q) s += c[k]; ao[i] = (c[i] + s / q.length) / 2; } }
  const cover = hide ? Uint8Array.from({ length: SKIN }, (_, i) => hide(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], i) ? 1 : 0) : null, H = headFrame(B);
  for (let i = 0; i < n; i++) { const k = v[i]; for (let a = 0; a < 3; a++) { o.pos[i * 3 + a] = p[k * 3 + a]; o.nor[i * 3 + a] = nor[k * 3 + a]; } for (let a = 0; a < 4; a++) { o.si[i * 4 + a] = SI[k * 4 + a]; o.sw[i * 4 + a] = SW[k * 4 + a] / 255; o.mg[i * 4 + a] = F.mask[k * 7 + a] / 255; if (a < 3) o.mh[i * 3 + a] = F.mask[k * 7 + 4 + a] / 255; } o.uv[i * 2] = PART.body.uv[i * 2] / 65535; o.uv[i * 2 + 1] = PART.body.uv[i * 2 + 1] / 65535; o.ex[i * 4] = (p[k * 3] - H.at.x) / H.s; o.ex[i * 4 + 1] = (p[k * 3 + 1] - H.at.y) / H.s; o.ex[i * 4 + 2] = (p[k * 3 + 2] - H.at.z) / H.s; o.ex[i * 4 + 3] = clamp(ao[k] * 3.2, -.35, .75); }
  const I = PART.body.i, idx = []; for (let t = 0; t < I.length; t += 3) if (!cover || !(cover[v[I[t]]] && cover[v[I[t + 1]]] && cover[v[I[t + 2]]])) idx.push(I[t], I[t + 1], I[t + 2]); o.idx = idx;
  const g = finish(o); g.morphTargetsRelative = true; g.morphAttributes.position = []; g.morphAttributes.normal = [];
  for (const s of [F.fist, F.flat]) for (const side of [1, -1]) { const q = p.slice(); for (let i = 0; i < s.i.length; i++) { const k = s.i[i]; if (k >= SKIN || F.base[k * 3] * side < 0) continue; for (let a = 0; a < 3; a++) q[k * 3 + a] += s.d[i * 3 + a] * U; } const nn = normals(q, BODY), dp = new Float32Array(n * 3), dn = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = v[Math.floor(i / 3)] * 3 + i % 3; dp[i] = q[k] - p[k]; dn[i] = nn[k] - nor[k]; } g.morphAttributes.position.push(new T.BufferAttribute(dp, 3)); g.morphAttributes.normal.push(new T.BufferAttribute(dn, 3)); }
  { const q = shut(B), nn = normals(q, BODY), dp = new Float32Array(n * 3), dn = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = v[Math.floor(i / 3)] * 3 + i % 3; dp[i] = q[k] - p[k]; dn[i] = dp[i] ? nn[k] - nor[k] : 0; } g.morphAttributes.position.push(new T.BufferAttribute(dp, 3)); g.morphAttributes.normal.push(new T.BufferAttribute(dn, 3)); }
  return g;
}
// Where the face is: helmets, horns, paint and beards are all placed in this little space (eyes at height .135, crown at .268).
export function headFrame(B) { if (B.H) return B.H; const { p } = B, e = V3(), r = FIT.eyes.ref; for (let i = 0; i < r.length; i += 3) e.add(V3(p[r[i] * 3], p[r[i] * 3 + 1], p[r[i] * 3 + 2])); e.divideScalar(r.length / 3); e.x = 0; let top = 0; for (let i = 0; i < SKIN; i++) top = Math.max(top, p[i * 3 + 1]); const s = (top - e.y) / .133; return B.H = { s, at: V3(0, e.y - .135 * s, e.z - .076 * s), eye: e, top }; }
// The same face with its eyes shut: each upper lid slides down over the eyeball until it meets the lower one.
export function shut(B) {
  if (B.shut) return B.shut; const { p } = B, q = p.slice(), e = fitted(B, 'eyes').attributes.position;
  let rim = null;   // the left lid's outline serves both eyes, since faces are symmetrical
  for (const s of [1, -1]) {
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < e.count; i++) if (e.getX(i) * s > 0) [e.getX(i), e.getY(i), e.getZ(i)].forEach((v, a) => { lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); });
    const c = lo.map((v, a) => (v + hi[a]) / 2), R = (hi[1] - lo[1]) / 2, D = 180 / Math.PI, polar = i => { const x = (p[i * 3] - c[0]) * s, y = p[i * 3 + 1] - c[1], z = p[i * 3 + 2] - c[2], r = Math.hypot(x, y, z); return { x, z, r, az: Math.atan2(x, z) * D, el: Math.asin(y / r) * D }; };
    rim ??= Array.from({ length: 28 }, (_, i) => polar(SKIN - 28 + i)).sort((a, b) => a.az - b.az); const A = rim[0], Z = rim[rim.length - 1], mid = a => A.el + (Z.el - A.el) * clamp((a - A.az) / (Z.az - A.az)), up = [A, ...rim.filter(v => v !== A && v !== Z && v.el > mid(v.az)), Z], dn = [A, ...rim.filter(v => v !== A && v !== Z && v.el <= mid(v.az)), Z];
    const at = (L, a) => { for (let i = 1; i < L.length; i++) if (a <= L[i].az) return L[i - 1].el + (L[i].el - L[i - 1].el) * clamp((a - L[i - 1].az) / (L[i].az - L[i - 1].az || 1)); return L[L.length - 1].el; };
    for (let i = 0; i < SKIN; i++) { if (Math.abs(p[i * 3 + 1] - c[1]) > R * 2 || p[i * 3] * s < 0) continue; const v = polar(i); if (v.r > R * 1.5 || v.z < -R * .2 || v.az < A.az - 1 || v.az > Z.az + 1) continue; const u = at(up, v.az), l = at(dn, v.az); if (v.el < (u + l) / 2) continue;
      const k = (1 - clamp((v.el - u) / 52)) * (1 - smooth(R * 1.2, R * 1.5, v.r)), el = (v.el - (u - l) * k) / D, r = v.r > R * .99 ? Math.max(v.r, R * (1 + .07 * k)) : v.r, f = r * Math.cos(el) / Math.hypot(v.x, v.z); q[i * 3] = c[0] + v.x * f * s; q[i * 3 + 1] = c[1] + r * Math.sin(el); q[i * 3 + 2] = c[2] + v.z * f; }
  }
  return B.shut = q;
}
// Hair, brows, lashes and eyes follow the face they sit on.
export function fitted(B, name, o = {}) {
  const f = FIT[name], { p } = B, sc = f.scale.map(([a, b, k], ax) => Math.abs(p[a * 3 + ax] - p[b * 3 + ax]) / (k * .1) * .1), n = f.ref.length / 3, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) q[i * 3 + a] = p[f.ref[i * 3] * 3 + a] * f.w[i * 3] + p[f.ref[i * 3 + 1] * 3 + a] * f.w[i * 3 + 1] + p[f.ref[i * 3 + 2] * 3 + a] * f.w[i * 3 + 2] + f.of[i * 3 + a] * sc[a];
  const idx0 = Uint16Array.from(f.i, k => f.v[k]), nn = normals(q, idx0), m = f.v.length, out = { pos: new Float32Array(m * 3), nor: new Float32Array(m * 3), si: new Uint8Array(m * 4), sw: new Float32Array(m * 4), mg: new Float32Array(m * 4), mh: new Float32Array(m * 3), uv: Float32Array.from(f.uv), idx: f.i }, hb = BONES.indexOf('head'), cb = BONES.indexOf('chest'), y0 = B.J.neck.y + .02, y1 = B.J.head.y - .01;
  for (let i = 0; i < m; i++) { const k = f.v[i]; for (let a = 0; a < 3; a++) { out.pos[i * 3 + a] = q[k * 3 + a]; out.nor[i * 3 + a] = nn[k * 3 + a]; } if (o.back && q[k * 3 + 1] < B.J.head.y) out.pos[i * 3 + 2] -= smooth(B.J.head.y, B.J.neck.y - .1, q[k * 3 + 1]) * o.back; const h = smooth(y0, y1, q[k * 3 + 1]); out.si.set([hb, cb, 0, 0], i * 4); out.sw.set([h, 1 - h, 0, 0], i * 4); }
  const g = finish(out); if (o.shut) { const c = fitted({ ...B, p: shut(B) }, name).attributes.position.array, d = Float32Array.from(c, (v, i) => v - out.pos[i]); g.morphTargetsRelative = true; g.morphAttributes.position = [new T.BufferAttribute(d, 3)]; }
  return g;
}
// How close each bit of scalp is to solid hair (1 is under it), so hairlines can fade out instead of stopping dead.
export function scalp(B, g, pts, reach) {
  const v = PART.body.v, y0 = B.J.head.y - .02, memo = new Map(), out = new Float32Array(v.length), dir = new Map();
  for (let i = 0; i < v.length; i++) { const k = v[i]; if (B.p[k * 3 + 1] < y0) continue; if (!memo.has(k)) { let best = 1, w = null; const x = B.p[k * 3], y = B.p[k * 3 + 1], z = B.p[k * 3 + 2]; for (const q of pts) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < best) { best = d; w = q; } } memo.set(k, 1 - smooth(reach * .35, reach, Math.sqrt(best))); dir.set(k, w); } out[i] = memo.get(k); }
  g.setAttribute('hr', new T.BufferAttribute(out, 1)); return out;
}

// ---------- Clothes: cut from guide shapes that already follow the body ----------
const refine = idx => { const mid = new Map(), pairs = []; let n = 0; const ids = new Map(), own = []; for (const i of idx) if (!ids.has(i)) { ids.set(i, own.length); own.push(i); } n = own.length; const M = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!mid.has(k)) { mid.set(k, n + pairs.length); pairs.push([a, b]); } return mid.get(k); }, out = []; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(e => ids.get(idx[t + e])), x = M(a, b), y = M(b, c), z = M(c, a); out.push(a, x, z, x, b, y, z, y, c, x, y, z); } return { own, pairs, idx: Uint32Array.from(out), near: ring(out, n + pairs.length) }; };
const TIGHTS = refine(tris(PART.tights)), SKIRT = refine(tris(PART.skirt));
function guide(B, G) {   // finer copy of a guide shape, with everything a mesh needs
  const n = G.own.length + G.pairs.length, pos = new Float32Array(n * 3), wt = new Array(n), mk = new Float32Array(n * 7), { p, F } = B;
  G.own.forEach((k, i) => { for (let a = 0; a < 3; a++) pos[i * 3 + a] = p[k * 3 + a]; const w = {}; for (let c = 0; c < 4; c++) if (SW[k * 4 + c]) w[SI[k * 4 + c]] = SW[k * 4 + c] / 255; wt[i] = w; for (let g = 0; g < 7; g++) mk[i * 7 + g] = F.mask[k * 7 + g] / 255; });
  G.pairs.forEach(([a, b], q) => { const i = G.own.length + q; for (let c = 0; c < 3; c++) pos[i * 3 + c] = (pos[a * 3 + c] + pos[b * 3 + c]) / 2; wt[i] = blend(wt[a], wt[b], .5); for (let g = 0; g < 7; g++) mk[i * 7 + g] = (mk[a * 7 + g] + mk[b * 7 + g]) / 2; });
  return { pos, wt, mk, idx: G.idx, near: G.near };
}
const blend = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] * (1 - t); for (const k in b) o[k] = (o[k] || 0) + b[k] * t; return o; };
const relax = (g, n, keep) => { for (let r = 0; r < n; r++) { const c = g.pos.slice(); for (let i = 0; i < g.near.length; i++) { const q = g.near[i], k = keep ? keep(i, c) : 1; if (!k || q.length < 3) continue; for (let a = 0; a < 3; a++) { let s = 0; for (const j of q) s += c[j * 3 + a]; g.pos[i * 3 + a] = c[i * 3 + a] + (s / q.length - c[i * 3 + a]) * .6 * k; } } } };
// Measure a point against the body: height, how far down the arm, how far round.
export function gauge(B) {
  const { J } = B, a = J.elL.clone().sub(J.shL), L = a.length(), f = J.wrL.clone().sub(J.elL), M = f.length(); a.normalize(); f.normalize();
  return (x, y, z, aw = 1) => { const X = Math.abs(x), dx = X - J.shL.x, dy = y - J.shL.y, dz = z - J.shL.z, u = (dx * a.x + dy * a.y + dz * a.z) / L, v = ((X - J.elL.x) * f.x + (y - J.elL.y) * f.y + (z - J.elL.z) * f.z) / M, fore = clamp(v * 4 + .5); return -.4 + (Math.max(-.4, u < .8 ? u : u * (1 - fore) + (1 + v) * fore) + .4) * smooth(.12, .5, aw); };   // 0 shoulder, 1 elbow, 2 wrist
}
// cut: value at each point, keep where it is above 0. Straight, clean hems with a real edge.
function tailor(B, g, cut, o = {}) {
  const n = g.pos.length / 3, f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = cut(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], armOf(g.wt[i]));
  const nor = normals(g.pos, g.idx), P = [], Nn = [], Wt = [], K = [], E = [], id = new Map(), idx = [], hem = [];
  const put = i => { if (!id.has(i)) { id.set(i, P.length); P.push([g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]); Nn.push([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]); Wt.push(g.wt[i]); K.push(g.mk.subarray(i * 7, i * 7 + 7)); E.push(f[i]); } return id.get(i); };
  const edge = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!id.has(k)) { if (a > b) [a, b] = [b, a]; const t = f[a] / (f[a] - f[b]), L = (A, s) => Array.from({ length: s }, (_, c) => A[a * s + c] + (A[b * s + c] - A[a * s + c]) * t); id.set(k, P.length); P.push(L(g.pos, 3)); Nn.push(L(nor, 3)); Wt.push(blend(g.wt[a], g.wt[b], t)); K.push(L(g.mk, 7)); E.push(0); } return id.get(k); };
  for (let t = 0; t < g.idx.length; t += 3) { const v = [g.idx[t], g.idx[t + 1], g.idx[t + 2]], s = v.map(i => f[i] > 0), c = s.filter(Boolean).length; if (!c) continue; if (c === 3) { idx.push(...v.map(put)); continue; } const r = c === 1 ? s.indexOf(true) : s.indexOf(false), a = v[r], b = v[(r + 1) % 3], d = v[(r + 2) % 3], x = edge(a, b), y = edge(d, a); if (c === 1) { idx.push(put(a), x, y); hem.push([x, y]); } else { const q = put(b), w = put(d); idx.push(x, q, w, x, w, y); hem.push([y, x]); } }
  const t0 = o.t || 0, J = B.J, wave = o.wave; P.forEach((p, i) => { const k = t0 + (wave ? wave(p, E[i], armOf(Wt[i])) : 0); p.forEach((_, a) => { p[a] += Nn[i][a] * k; }); });
  const flat = new Float32Array(P.flat()); let nn = normals(flat, idx); const lip = o.lip ?? .007, m0 = P.length, inner = new Map(), ins = i => { if (!inner.has(i)) { inner.set(i, P.length); P.push(P[i].map((v, a) => v - nn[i * 3 + a] * lip)); Wt.push(Wt[i]); K.push(K[i]); E.push(-.001); } return inner.get(i); };
  for (const [a, b] of hem) { const c = ins(a), d = ins(b); idx.push(a, d, b, a, c, d); }
  const m = P.length, out = { pos: new Float32Array(P.flat()), nor: new Float32Array(m * 3), si: new Uint8Array(m * 4), sw: new Float32Array(m * 4), mg: new Float32Array(m * 4), mh: new Float32Array(m * 3), uv: new Float32Array(m * 2), ex: new Float32Array(m * 4), idx: Uint32Array.from(idx) }; out.nor.set(nn); for (const [i, j] of inner) for (let a = 0; a < 3; a++) out.nor[j * 3 + a] = -nn[i * 3 + a] * .4 + (a === 1 ? -.9 : 0);
  const el = J.elL, ar = J.elL.clone().sub(J.shL).normalize();
  for (let i = 0; i < m; i++) { const e = Object.entries(Wt[i]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = e.reduce((s, q) => s + q[1], 0) || 1; e.forEach(([b, w], c) => { out.si[i * 4 + c] = +b; out.sw[i * 4 + c] = w / t; }); for (let a = 0; a < 7; a++) (a < 4 ? out.mg : out.mh)[a < 4 ? i * 4 + a : i * 3 + a - 4] = K[i][a]; const [x, y, z] = P[i], arm = o.gauge ? o.gauge(x, y, z, armOf(Wt[i])) : -1; if (arm > .02) { const s = Math.sign(x), X = Math.abs(x) - el.x, Y = y - el.y, Z = z - el.z; out.uv[i * 2] = Math.atan2(Z, X * ar.y - Y * ar.x) * .06; out.uv[i * 2 + 1] = arm * .26; } else { const cx = o.legs && y < J.pelvis.y - .06 ? Math.sign(x) * (J.hipL.x + (J.kneeL.x - J.hipL.x) * (J.hipL.y - y) / .43) : 0; out.uv[i * 2] = Math.atan2(x - cx, z) * (cx ? .08 : .16); out.uv[i * 2 + 1] = y; } out.ex[i * 4] = E[i]; out.ex[i * 4 + 1] = x; out.ex[i * 4 + 2] = y; out.ex[i * 4 + 3] = z; }
  return finish(out);
}
const merge = gs => { const out = new T.BufferGeometry(); let n = 0; const idx = []; for (const g of gs) { for (const i of g.index.array) idx.push(i + n); n += g.attributes.position.count; } for (const k in gs[0].attributes) { const s = gs[0].attributes[k].itemSize, A = gs[0].attributes[k].array.constructor, a = new A(n * s); let o = 0; for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, s)); } out.setIndex(new T.BufferAttribute(Uint32Array.from(idx), 1)); return out; };

const ARM = new Set(BONES.map((b, i) => /^(arm|fore|twist|hand)/.test(b) ? i : -1)), armOf = w => { let s = 0; for (const k in w) if (ARM.has(+k)) s += w[k]; return s; }, skinArm = i => { let s = 0; for (let c = 0; c < 4; c++) if (ARM.has(SI[i * 4 + c])) s += SW[i * 4 + c] / 255; return s; };
// Everything worn. Heights are fractions of the leg (hip = 1) or of the arm (elbow 1, wrist 2).
function outside(B, s, gap, snug = () => 0) {   // push a hanging cloth clear of the body under it, by height and direction
  const R = new Map(), { p } = B, key = (y, a) => Math.round(y / .025) * 100 + ((Math.round(a / Math.PI * 16) + 32) % 32), T = TIGHTS.own; for (const i of T) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; if (y > B.J.chest.y || y < .3 || skinArm(i) > .1) continue; const a = Math.atan2(x, z), r = Math.hypot(x, z); for (const dy of [-.025, 0, .025]) for (const da of [-.2, 0, .2]) { const k = key(y + dy, a + da); if ((R.get(k) || 0) < r) R.set(k, r); } }
  const n = s.pos.length / 3, want = new Float32Array(n); for (let i = 0; i < n; i++) { const x = s.pos[i * 3], z = s.pos[i * 3 + 2], r = Math.hypot(x, z); const q = (R.get(key(s.pos[i * 3 + 1], Math.atan2(x, z))) || 0) + (gap.call ? gap(s.pos[i * 3 + 1]) : gap), k = snug(s.pos[i * 3 + 1]); want[i] = Math.max(q, r * (1 - k) + q * k); }
  for (let q = 0; q < 10; q++) { const c = want.slice(); for (let i = 0; i < n; i++) { let t = 0; for (const j of s.near[i]) t += c[j]; want[i] = c[i] * .4 + .6 * t / s.near[i].length; } }
  for (let i = 0; i < n; i++) { const k = want[i] / Math.max(1e-4, Math.hypot(s.pos[i * 3], s.pos[i * 3 + 2])); s.pos[i * 3] *= k; s.pos[i * 3 + 2] *= k; }
}
// Cloth at the waist bends exactly as the body under it does, so no gap opens when the wearer leans.
function cling(B, s, y0, y1) {
  const { p } = B, own = [...TIGHTS.own].filter(i => p[i * 3 + 1] > y0 - .06 && p[i * 3 + 1] < y1 + .12 && skinArm(i) < .05); for (let i = 0; i < s.wt.length; i++) { const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], k = smooth(y0, y1, y); if (!k) continue; const near = [[9, 0], [9, 0], [9, 0]]; for (const q of own) { const d = (p[q * 3] - x) ** 2 + ((p[q * 3 + 1] - y) * 1.6) ** 2 + (p[q * 3 + 2] - z) ** 2; if (d < near[2][0]) { near[2] = [d, q]; near.sort((a, b) => a[0] - b[0]); } }
    const w = {}; let t = 0; for (const [d, q] of near) { const f = 1 / (d + 1e-5); t += f; for (let c = 0; c < 4; c++) if (SW[q * 4 + c]) w[SI[q * 4 + c]] = (w[SI[q * 4 + c]] || 0) + SW[q * 4 + c] / 255 * f; } for (const b in w) w[b] /= t; s.wt[i] = blend(s.wt[i], w, k); }
}
// Near the waist, lay one cloth right on top of another, so a bent back can't lift it away.
function snugTo(s, g, y0, y1) {
  const P = g.pos, own = []; for (let i = 0; i < P.length / 3; i++) if (P[i * 3 + 1] > y0 - .06 && P[i * 3 + 1] < y1 + .16 && armOf(g.wt[i]) < .05) own.push(i);
  for (let i = 0; i < s.pos.length / 3; i++) { const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], k = smooth(y0, y1, y); if (!k) continue; const near = [[9, 0], [9, 0], [9, 0]]; for (const q of own) { const d = (P[q * 3] - x) ** 2 + ((P[q * 3 + 1] - y) * 2) ** 2 + (P[q * 3 + 2] - z) ** 2; if (d < near[2][0]) { near[2] = [d, q]; near.sort((a, b) => a[0] - b[0]); } }
    let r = 0, t = 0; for (const [d, q] of near) { const f = 1 / (d + 1e-5); t += f; r += Math.hypot(P[q * 3], P[q * 3 + 2]) * f; } const f = 1 + (r / t / Math.max(1e-4, Math.hypot(x, z)) - 1) * k; s.pos[i * 3] *= f; s.pos[i * 3 + 2] *= f; }
}
export function clothe(B, W) {
  const { J, p } = B, hy = J.pelvis.y, G = gauge(B), out = {}, lady = B.F === FRAMES[1], base = () => guide(B, TIGHTS), waist = hy + (lady ? .165 : .1), skirt = () => { const s = guide(B, SKIRT); if (lady) for (let i = 1; i < s.pos.length; i += 3) if (s.pos[i] > hy) s.pos[i] = hy + (s.pos[i] - hy) * 1.45; return s; }, w = (x, y, z, s) => noise(x * s + 40, y * s + 40, z * s + 40) - .5, cover = []; let shell;
  const loose = (g, n) => relax(g, n, (i, c) => c[i * 3 + 1] > .13 && G(c[i * 3], c[i * 3 + 1], c[i * 3 + 2], armOf(g.wt[i])) < 1.8 ? 1 : 0);
  if (W.legs) {
    const { to, t, fold } = { under: { to: .56, t: .007, fold: .005 }, shorts: { to: .55, t: .014, fold: .012 }, trousers: { to: .13, t: .009, fold: .012 }, baggy: { to: .2, t: .03, fold: .03 }, tight: { to: .1, t: .004, fold: .003 } }[W.legs], y0 = to * hy, g = base(), hem = { under: .93, tank: .77, tunic: .7, long: .68, fur: .84, mail: .66, coat: .64 }[W.top], ceil = hem ? Math.max(y0 + .1, hem * hy + .085) : waist + .02; loose(g, 3);   // under a tunic only the part that shows is made
    out.legs = tailor(B, g, (x, y, z, q) => Math.min(y - y0 - (W.legs === 'shorts' || W.legs === 'under' ? w(x, 0, z, 30) * .02 : 0), ceil - y, G(x, y, z, q) > .02 ? -.02 : 1), { t, legs: 1, wave: ([x, y, z], e) => { const k = smooth(hy, hy - .15, y), knee = Math.exp(-(((y - J.kneeL.y) / .11) ** 2)), cuff = W.legs === 'baggy' ? -smooth(.1, 0, e) * t : 0; return k * fold * (w(x, y * 2.2, z, 13) * 1.5 + knee * w(x, y * 3.4, z, 16) * 1.6 + .35) + cuff; } });
    cover.push((x, y, z, i) => y > y0 + .04 && y < waist && skinArm(i) < .3);
  }
  if (W.top) {
    const { sleeve, hem, t, fold, neck, soft } = { under: { sleeve: .34, hem: .93, t: .006, fold: .006, neck: .02, soft: 5 }, tank: { sleeve: .16, hem: .77, t: .009, fold: .01, neck: .035, soft: 6 }, tunic: { sleeve: .72, hem: .7, t: .011, fold: .012, neck: .03, soft: 6 }, long: { sleeve: 1.86, hem: .68, t: .013, fold: .014, neck: .02, soft: 6 }, fur: { sleeve: .1, hem: .84, t: .012, fold: 0, neck: .05, soft: 6 }, mail: { sleeve: .8, hem: .66, t: .013, fold: .003, neck: .02, soft: 6 }, coat: { sleeve: 1.88, hem: .64, t: .026, fold: .016, neck: .02, soft: 14 } }[W.top], coat = W.top === 'coat';
    const g = base(), n0 = J.neck, neckline = (x, y, z) => { const d = Math.hypot(x, z - n0.z - .012), v = z > n0.z ? smooth(.05, 0, Math.abs(x)) * neck * 1.5 : 0; return Math.max(n0.y + .028 - y - v - neck * .6, d - .078 - neck * .7) * 1; };
    loose(g, soft + (lady ? 1 : 0)); shell = g; const split = waist - .035, T0 = tailor(B, g, (x, y, z, q) => { const a = G(x, y, z, q); return Math.min((sleeve - a) * .25 + (sleeve < 1 ? w(x, y, z, 26) * .008 : 0), y - split, neckline(x, y, z)); }, { t, gauge: G, wave: ([x, y, z], e, q) => { const a = G(x, y, z, q), belly = smooth(waist + .2, waist, y); return fold * (w(x, y * .8, z, 11) + belly * Math.sin(Math.atan2(x, z) * 13 + w(x, y, z, 5) * 5) * .35 + (a > .1 ? w(x * 2, y * 2.5, z, 15) * 1.3 : 0)); } });
    const s = skirt(), y1 = hem * hy; relax(s, 2); outside(B, s, y => .003 + smooth(waist, waist - .1, y) * ({ under: .01, shorts: .022, trousers: .017, baggy: .036 }[W.legs] || .01) * (coat ? 1.9 : 1), y => Math.max(lady ? .6 : .2, smooth(waist - .16, waist - .03, y))); const pull = J.hipL.x; for (let i = 0; i < s.pos.length / 3; i++) { const y = s.pos[i * 3 + 1], k = smooth(waist, y1, y); const x = s.pos[i * 3], z = s.pos[i * 3 + 2], a = clamp((hy + .03 - y) / (coat ? .19 : .22)) * (coat ? .98 - (z > 0 ? .6 * Math.exp(-((x / .06) ** 2)) : 0) : .92), L = {}, th = [BONES.indexOf('thighL'), BONES.indexOf('thighR')], lr = smooth(-pull, pull, x); L[BONES.indexOf('pelvis')] = 1 - a; L[th[0]] = a * lr; L[th[1]] = a * (1 - lr); if (y > waist - .02) { const q = smooth(waist - .02, waist + .06, y); L[BONES.indexOf('pelvis')] *= 1 - q; L[BONES.indexOf('spine')] = q; } s.wt[i] = L; } cling(B, s, waist - .09, waist - .03); snugTo(s, g, waist - .075, waist - .012);
    const flow = ([x, y, z]) => { const k = smooth(waist, y1, y), a = Math.atan2(x, z); return k * (fold + .006) * (Math.sin(a * 11 + w(x, 0, z, 6) * 6) * 1.1 + .7); }, T1 = tailor(B, s, (x, y, z) => Math.min(y - y1 - w(x, 1, z, 9) * .012 - (W.top === 'mail' ? .012 * Math.sin(Math.atan2(x, z) * 16) : 0), waist + .012 - y), { t: t + .004, wave: flow });
    if (coat) { const front = (x, z) => z > 0 ? .017 - Math.abs(x) : -1;   // fleece where the hide is turned back: cuffs, hem and the front edge
      out.fleece = merge([tailor(B, g, (x, y, z, q) => { const a = G(x, y, z, q); return Math.min(a - 1.62, 1.93 - a) * .26; }, { t: t + .004, gauge: G }), tailor(B, g, (x, y, z, q) => Math.min(front(x, z), y - waist - .02, neckline(x, y, z), .15 - q), { t: t + .003 }), tailor(B, s, (x, y, z) => Math.min(waist - .03 - y, y - y1 - w(x, 1, z, 9) * .012, Math.max(front(x, z), y1 + .05 - y)), { t: t + .006, wave: flow })]); }
    out.top = merge([T0, T1]); cover.push((x, y, z, i) => { const a = G(x, y, z, skinArm(i)); return a < sleeve - .16 && y > y1 + .03 && y < n0.y + .015 && neckline(x, y, z) > .02 && (y > hy + .02 || !W.legs || y > y1 + .05); });
  }
  if (W.belt !== 0) { const g = skirt(); relax(g, 2); outside(B, g, .004, () => 1); cling(B, g, waist - .2, waist - .1); snugTo(g, W.top ? shell : base(), waist - .2, waist - .1); out.belt = tailor(B, g, (x, y) => .024 - Math.abs(y - (waist - .012 + .012 * 0)), { t: W.top === 'coat' ? .046 : W.top ? .021 : .013, lip: .016 }); }
  if (W.boots) { const y1 = (W.boots === 'high' ? .5 : W.boots === 'low' ? .2 : .36) * hy, g = base(); relax(g, 2, (i, c) => c[i * 3 + 1] > .1 ? 1 : .35); out.boots = tailor(B, g, (x, y, z) => Math.min(y1 - y + w(x, 0, z, 20) * .012, 1), { t: .012, legs: 1, lip: .01, wave: ([x, y, z]) => (y < .03 ? .003 : 0) + smooth(.09, .2, y) * (.006 + .006 * w(x, y * 2, z, 15)) }); cover.push((x, y) => y < y1 - .04); }
  if (W.bracers || W.wraps) { const [a0, a1] = W.bracers ? [1.32, 1.93] : [1.62, 1.97], g = base(); out[W.bracers ? 'bracers' : 'wraps'] = tailor(B, g, (x, y, z, q) => { const a = G(x, y, z, q); return Math.min(a - a0, a1 - a) * .24; }, { t: W.bracers ? .007 : .003, gauge: G, lip: .005 }); }
  return { ...out, waist, cover: (x, y, z, i) => cover.some(f => f(x, y, z, i)) };
}
// Skin triangles inside a region, for growing beards and mohawks
export function patch(B, test) { const H = headFrame(B), { p } = B, q = i => V3((p[i * 3] - H.at.x) / H.s, (p[i * 3 + 1] - H.at.y) / H.s, (p[i * 3 + 2] - H.at.z) / H.s), out = []; for (let t = 0; t < BODY.length; t += 3) { const a = p[BODY[t] * 3 + 1]; if (a < B.J.neck.y) continue; const v = [q(BODY[t]), q(BODY[t + 1]), q(BODY[t + 2])], c = v[0].clone().add(v[1]).add(v[2]).divideScalar(3); if (test(c)) out.push(v); } return out; }
