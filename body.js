// Sculpts characters from soft shapes (a signed distance field), then turns them into meshes that bend with the skeleton.
// Because the body is sculpted from numbers, muscles can really grow: change a number, sculpt again.
import * as T from './vendor/three.module.min.js';

export const BONES = ['pelvis', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR'];
const B = Object.fromEntries(BONES.map((b, i) => [b, i]));
// Muscle groups that can grow and glow. 7 = none.
export const GROUPS = ['chest', 'back', 'shoulders', 'arms', 'core', 'legs', 'glutes'];
const G = { chest: 0, back: 1, shoulders: 2, arms: 3, core: 4, legs: 5, glutes: 6, none: 7 };

export const HERO = { leg: 1, torso: 1, arm: 1, sh: 1, hip: 1, head: 1, bulk: 0, belly: 0 };
const A = [.62, -.785];   // arms hang out at an angle while being sculpted

export function joints(d) {
  const thigh = .43 * d.leg, shin = .41 * d.leg, ankle = .09, hipY = ankle + shin + thigh, sy = hipY + .5 * d.torso, u = .285 * d.arm, f = .255 * d.arm;
  const j = { thigh, shin, ankle, upper: u, fore: f, reach: f + .065, hipY, hipX: .1 * d.hip, shX: .19 * d.sh, shUp: .5 * d.torso, chestUp: .16 * d.torso, neckUp: .57 * d.torso };
  const v = (x, y, z) => new T.Vector3(x, y, z);
  j.rest = { pelvis: v(0, hipY, 0), chest: v(0, hipY + j.chestUp, 0), head: v(0, hipY + j.neckUp, 0) };
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    const sh = v(s * j.shX, sy, 0), a = v(s * A[0], A[1], 0).normalize();
    Object.assign(j.rest, { ['arm' + k]: sh, ['fore' + k]: sh.clone().addScaledVector(a, u), ['hand' + k]: sh.clone().addScaledVector(a, u + f), ['thigh' + k]: v(s * j.hipX, hipY, 0), ['shin' + k]: v(s * j.hipX, hipY - thigh, 0), ['foot' + k]: v(s * j.hipX, ankle, 0) });
  }
  return j;
}

// ---------- Shapes: [bone, muscle, zone, kind, numbers...]. zone 0 torso, 1 arm, 2 leg ----------
function shapes(d, j, m, f) {
  const P = [], b = d.bulk, H = j.hipY, t = d.torso, R = j.rest;
  const ball = (bone, g, z, x, y, zz, rx, ry, rz, k = .035) => P.push({ bone: B[bone], g: G[g], z, e: 1, x, y, zz, rx, ry, rz, k });
  const rod = (bone, g, z, a, c, r1, r2, k = .03) => P.push({ bone: B[bone], g: G[g], z, a, ab: c.clone().sub(a), l2: c.distanceToSquared(a), r1, r2, k });
  const v = (x, y, z) => new T.Vector3(x, y, z);
  ball('pelvis', 'core', 0, 0, H + .035, 0, (.148 + .022 * f + b * .06) * d.hip, .11, .105 + .01 * f + b * .05);
  ball('chest', 'core', 0, 0, H + .17 * t, .004 + d.belly * .05, .143 - .02 * f + .012 * m.core + b * .07 + d.belly * .08, .13 * t + d.belly * .03, .1 - .006 * f + .008 * m.core + b * .06 + d.belly * .12, .05);
  ball('chest', 'chest', 0, 0, H + .36 * t, -.006, (.158 - .014 * f + .022 * m.back + b * .06) * d.sh, .165 * t, .11 + .012 * m.chest + b * .06, .05);
  rod('head', 'none', 0, v(0, H + .5 * t, -.012), v(0, H + .64 * t, .008), .058 - .01 * f + .016 * m.back + b * .02, .052 - .008 * f + .01 * m.back + b * .02);
  for (const y of [.115, .175, .235]) for (const s of [-1, 1]) ball('chest', 'core', 0, s * .032, H + y * t, .088 + .012 * m.core + b * .05 + d.belly * .16, .029, .026 * t, .013 + .014 * m.core, .012);
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    // torso
    ball('chest', 'back', 0, s * (.112 + .022 * m.back) * d.sh, H + .35 * t, -.035, .05 + .04 * m.back + b * .03, .13 * t, .058 + .022 * m.back);
    if (f > .5) ball('chest', 'chest', 0, s * .07, H + .39 * t, .066, .07, .064, .044 + .008 * m.chest, .045);
    else ball('chest', 'chest', 0, s * (.074 + .006 * m.chest) * d.sh, H + .42 * t, .066 + .012 * m.chest + b * .05, .092 + .012 * m.chest, .05 + .012 * m.chest, .026 + .014 * m.chest, .036);   // flat plates, not mounds
    rod('chest', 'back', 0, v(s * .13 * d.sh, H + .515 * t, -.018), v(s * .03, H + .6 * t, -.02), .034 + .02 * m.back + b * .02, .03 + .02 * m.back + b * .02);
    ball('pelvis', 'glutes', 0, s * .072 * d.hip, H - .02, -.058 - .01 * m.glutes, .078 + .01 * f + .012 * m.glutes, .082 + .012 * m.glutes, .07 + .024 * m.glutes + .008 * f);
    // arm
    const sh = R['arm' + k], el = R['fore' + k], wr = R['hand' + k], a = wr.clone().sub(sh).normalize(), at = (q, z, o = 0) => sh.clone().addScaledVector(a, q).add(v(s * o, 0, z)), u = j.upper, w = j.fore;
    ball('arm' + k, 'shoulders', 1, sh.x + s * (.006 + .012 * m.shoulders), sh.y - .012, 0, .056 - .006 * f + .03 * m.shoulders + b * .03, .062 - .004 * f + .026 * m.shoulders + b * .03, .058 - .004 * f + .028 * m.shoulders + b * .03);
    rod('arm' + k, 'arms', 1, at(.03, 0), el, .044 - .006 * f + b * .03, .036 - .004 * f + b * .025);
    rod('arm' + k, 'arms', 1, at(u * .38, .012 + .012 * m.arms), at(u * .74, .012 + .01 * m.arms), .03 - .003 * f + .026 * m.arms + b * .02, .028 - .003 * f + .02 * m.arms + b * .02, .018);
    rod('arm' + k, 'arms', 1, at(u * .3, -.014 - .01 * m.arms), at(u * .72, -.012 - .006 * m.arms), .03 - .003 * f + .026 * m.arms + b * .02, .026 + .014 * m.arms + b * .02, .018);
    rod('fore' + k, 'arms', 1, at(u + .01, 0), at(u + w * .42, 0, .004), .036 - .004 * f + .01 * m.arms + b * .025, .036 - .005 * f + .016 * m.arms + b * .025, .02);
    rod('fore' + k, 'none', 1, at(u + w * .4, 0), wr, .033 - .004 * f + .008 * m.arms + b * .02, .025 - .003 * f + b * .015, .02);
    const hd = at(u + w + .062, .004);
    ball('hand' + k, 'none', 1, hd.x, hd.y, hd.z, .034 + b * .02, .043 + b * .02, .044 + b * .02, .016);
    rod('hand' + k, 'none', 1, at(u + w + .03, .03), at(u + w + .075, .046, -.012), .014 + b * .008, .013 + b * .008, .008);
    // leg
    const hp = R['thigh' + k], kn = R['shin' + k], an = R['foot' + k], lg = (y, z, o = 0) => v(hp.x + s * o, y, z);
    rod('thigh' + k, 'legs', 2, lg(H - .02, 0, .004), kn, .08 + .008 * f + .014 * m.legs + b * .04, .05 - .004 * f + b * .03);
    rod('thigh' + k, 'legs', 2, lg(H - .1 * d.leg, .022 + .012 * m.legs, .01), lg(kn.y + .08, .016 + .008 * m.legs, .012), .05 + .028 * m.legs + b * .02, .034 + .022 * m.legs + b * .02, .022);
    rod('thigh' + k, 'legs', 2, lg(H - .1 * d.leg, -.024), lg(kn.y + .08, -.016), .048 + .02 * m.legs + b * .02, .032 + .012 * m.legs, .022);
    ball('shin' + k, 'none', 2, kn.x, kn.y, .008, .04 - .004 * f + b * .03, .046, .042 + b * .03);
    rod('shin' + k, 'legs', 2, kn, an, .043 - .004 * f + b * .03, .03 - .002 * f + b * .025);
    rod('shin' + k, 'legs', 2, lg(kn.y - .07 * d.leg, -.02 - .008 * m.legs), lg(kn.y - .17 * d.leg, -.016), .036 + .02 * m.legs + b * .02, .026 + .01 * m.legs + b * .02, .02);
    rod('foot' + k, 'none', 2, v(hp.x, .05, -.035), v(hp.x + s * .012, .036, .135), .043 + b * .02, .036 + b * .015);
  }
  return P;
}
function dist(p, x, y, z) {
  if (p.e) {
    const X = x - p.x, Y = y - p.y, Z = z - p.zz, a = X / p.rx, b = Y / p.ry, c = Z / p.rz, k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-4) return -Math.min(p.rx, p.ry, p.rz);
    const e = a / p.rx, f = b / p.ry, g = c / p.rz;
    return k0 * (k0 - 1) / Math.sqrt(e * e + f * f + g * g);
  }
  const X = x - p.a.x, Y = y - p.a.y, Z = z - p.a.z, t = Math.max(0, Math.min(1, (X * p.ab.x + Y * p.ab.y + Z * p.ab.z) / p.l2)), a = X - t * p.ab.x, b = Y - t * p.ab.y, c = Z - t * p.ab.z;
  return Math.sqrt(a * a + b * b + c * c) - (p.r1 + (p.r2 - p.r1) * t);
}
const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - h * h / (4 * k); };

// ---------- Turning a field into a mesh (surface nets) ----------
function grid(lo, hi, h) { const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1); return { lo, h, n, size: n[0] * n[1] * n[2] }; }
function net(F, g) {
  const [nx, ny, nz] = g.n, id = new Int32Array(g.size).fill(-1), pos = [], nor = [], idx = [], sx = 1, sy = nx, sz = nx * ny, C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0, o = j * sy + k * sz; i < nx - 1; i++, o++) {
    let mask = 0; for (let c = 0; c < 8; c++) if (F[o + C[c]] < 0) mask |= 1 << c;
    if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) { const A = F[o + C[a]], Bv = F[o + C[b]]; if (A < 0 === Bv < 0) continue; const t = A / (A - Bv); x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++; }
    x /= n; y /= n; z /= n;
    id[o] = pos.length / 3; pos.push(g.lo[0] + (i + x) * g.h, g.lo[1] + (j + y) * g.h, g.lo[2] + (k + z) * g.h);
    const v = c => F[o + C[c]], X = (v(1) + v(3) + v(5) + v(7) - v(0) - v(2) - v(4) - v(6)), Y = (v(2) + v(3) + v(6) + v(7) - v(0) - v(1) - v(4) - v(5)), Z = (v(4) + v(5) + v(6) + v(7) - v(0) - v(1) - v(2) - v(3)), L = Math.hypot(X, Y, Z) || 1;
    nor.push(X / L, Y / L, Z / L);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1, o = 1 + j * sy + k * sz; i < nx - 1; i++, o++) {
    const a = F[o] < 0;
    for (const [d, u, w] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) {
      if (a === F[o + d] < 0) continue;
      const p = id[o], q = id[o - u], r = id[o - u - w], s = id[o - w];
      if (a) idx.push(p, q, r, p, r, s); else idx.push(p, r, q, p, s, r);
    }
  }
  return { pos, nor, idx };
}
function geo({ pos, nor, idx }) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), L = (p, q, t) => p + (q - p) * t;
  return L(L(L(hash(X, Y, Z), hash(X + 1, Y, Z), a), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), a), b), L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), a), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), a), b), c);
}

// Sculpt the body and whatever clothes sit on it. clothes: [{ id, zone, t (thickness), from, to, sleeve, rough }]
export function sculpt(d, m, f, clothes = [], h = .0145) {
  m = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, (d.lean ?? -.25) + v * (f > .5 ? 1.55 : 1.95)]));   // from skinny to mighty
  const j = joints(d), P = shapes(d, j, m, f), wide = Math.abs(j.rest.handR.x) + .13 + d.bulk * .05, deep = .2 + d.bulk * .12 + d.belly * .14;
  const g = grid([-wide, -.02, -deep], [wide, j.hipY + .6 * d.torso, deep + .03], h), [nx, ny, nz] = g.n, S = [0, 1, 2].map(() => new Float32Array(g.size)), F = new Float32Array(g.size);
  const zones = [0, 1, 2].map(z => P.filter(p => p.z === z));
  for (let k = 0, o = 0; k < nz; k++) { const z = g.lo[2] + k * h; for (let q = 0; q < ny; q++) { const y = g.lo[1] + q * h; for (let i = 0; i < nx; i++, o++) {
    const x = g.lo[0] + i * h; let all = 9;
    for (let zn = 0; zn < 3; zn++) {
      let v = 9;
      if (!(zn === 2 && y > j.hipY + .12 || zn === 1 && Math.abs(x) < .06 || zn === 0 && y < j.hipY - .2)) for (const p of zones[zn]) v = smin(v, dist(p, x, y, z), p.k);
      S[zn][o] = v; all = smin(all, v, zn === 1 ? .04 : .03);
    }
    F[o] = all;
  } } }
  const a = new T.Vector3(A[0], A[1], 0).normalize();
  // Loose cloth hangs from the shoulders and chest, so it follows this simple outline and not every muscle under it.
  const front = f > .5 ? .118 + .008 * m.chest : .1 + .026 * m.chest, B0 = d.bulk * .07, G0 = d.belly * .14;
  const rows = [[-.3, .262 * d.hip, .2], [-.02, .2 * d.hip, .158], [.08, (.158 - .008 * f) * d.hip, .124], [.2, .158 - .014 * f + .012 * m.core, .124 + .028 * m.core], [.37, (.166 - .012 * f + .022 * m.back) * d.sh, front + .008], [.55, .15 * d.sh, .1]];
  const hang = (x, y, z) => { const q = (y - j.hipY) / d.torso; let i = 0; while (i < rows.length - 2 && q > rows[i + 1][0]) i++; const [q0, w0, d0] = rows[i], [q1, w1, d1] = rows[i + 1], u = Math.max(0, Math.min(1, (q - q0) / (q1 - q0))), k = u * u * (3 - 2 * u), W = w0 + (w1 - w0) * k + B0, D = d0 + (d1 - d0) * k + B0 + G0, fold = q < .3 ? .006 * Math.sin(Math.atan2(x, z) * 11) * Math.min(1, (.3 - q) * 3) : 0; return (Math.hypot(x / W, (z - .004) / D) - 1) * Math.min(W, D) - fold; };
  const skin = raw => {   // which bones move each point, and which muscle it belongs to
    const n = raw.pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), mg = new Float32Array(n), near = new Float32Array(BONES.length);
    for (let i = 0; i < n; i++) {
      const x = raw.pos[i * 3], y = raw.pos[i * 3 + 1], z = raw.pos[i * 3 + 2]; near.fill(9); let bg = 9, gi = 7;
      for (const p of P) { if (p.bone % 2 === 1 && p.bone > 2 && x < -.03 || p.bone % 2 === 0 && p.bone > 2 && x > .03) continue; const v = dist(p, x, y, z); if (v < near[p.bone]) near[p.bone] = v; if (v < bg) { bg = v; gi = p.g; } }
      const lo = Math.min(...near), w = [...near].map((v, b) => [Math.exp(-(v - lo) / .017), b]).sort((p, q) => q[0] - p[0]).slice(0, 4), sum = w.reduce((s, q) => s + q[0], 0);
      w.forEach(([v, b], c) => { si[i * 4 + c] = b; sw[i * 4 + c] = v / sum; }); mg[i] = gi;
    }
    const out = geo(raw); out.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); out.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); out.setAttribute('mg', new T.BufferAttribute(mg, 1));
    return out;
  };
  const out = { joints: j, body: skin(net(F, g)), clothes: {} };
  for (const c of clothes) {
    const Q = new Float32Array(g.size);
    for (let k = 0, o = 0; k < nz; k++) for (let q = 0; q < ny; q++) for (let i = 0; i < nx; i++, o++) {
      if (F[o] > .1) { Q[o] = 1; continue; }
      const x = g.lo[0] + i * h, y = g.lo[1] + q * h, z = g.lo[2] + k * h, body = Math.min(S[0][o], S[2][o]), arm = S[1][o], u = (Math.abs(x) - j.shX) * a.x + (y - j.hipY - j.shUp) * a.y;
      let r;
      if (c.zone === 'arm') r = Math.max(arm - body, c.from * d.arm - u, u - c.to * d.arm);
      else {
        const torso = body - arm + (c.sleeve ? 0 : .004), top = c.neck ? (y - j.hipY - (c.neck + Math.min(.12, Math.abs(x) * .3)) * d.torso) : y - c.to;
        r = Math.max(c.sleeve ? Math.min(torso, u - c.sleeve * d.arm) : torso, top, c.from - y);
        if (c.open) r = Math.max(r, -(Math.abs(x) - c.open * Math.max(0, z > 0 ? 1 : -1)));
      }
      const thick = c.t + (c.hang === 0 && y < j.hipY + .045 ? .022 : 0) + (c.rough ? c.rough * noise(x * 34, y * 15, z * 34) : 0);
      Q[o] = Math.max(c.hang == null ? F[o] - thick : Math.min(F[o] - thick, hang(x, y, z) - c.hang), r);
    }
    out.clothes[c.id] = skin(net(Q, g));
  }
  return out;
}

// Small rigid sculptures: heads, hair, beards. list: shapes as {e:[x,y,z,rx,ry,rz]} or {r:[ax,ay,az,bx,by,bz,r1,r2]}, k = softness, cut = carve away
export function carve(list, h = .0085, wave) {
  const P = list.map(s => s.e ? { e: 1, x: s.e[0], y: s.e[1], zz: s.e[2], rx: s.e[3], ry: s.e[4], rz: s.e[5], k: s.k ?? .02, cut: s.cut } : (() => { const a = new T.Vector3(...s.r.slice(0, 3)), b = new T.Vector3(...s.r.slice(3, 6)); return { a, ab: b.clone().sub(a), l2: Math.max(1e-6, a.distanceToSquared(b)), r1: s.r[6], r2: s.r[7], k: s.k ?? .02, cut: s.cut }; })());
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of P) if (!p.cut) { const pts = p.e ? [[p.x - p.rx, p.y - p.ry, p.zz - p.rz], [p.x + p.rx, p.y + p.ry, p.zz + p.rz]] : [p.a, p.a.clone().add(p.ab)].flatMap(q => { const r = Math.max(p.r1, p.r2); return [[q.x - r, q.y - r, q.z - r], [q.x + r, q.y + r, q.z + r]]; }); for (const q of pts) q.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); }
  const g = grid(lo.map(v => v - h * 3), hi.map(v => v + h * 3), h), F = new Float32Array(g.size), [nx, ny, nz] = g.n;
  for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) {
    const x = g.lo[0] + i * h, y = g.lo[1] + j * h, z = g.lo[2] + k * h; let v = 9;
    for (const p of P) if (!p.cut) v = smin(v, dist(p, x, y, z), p.k);
    for (const p of P) if (p.cut) v = -smin(-v, dist(p, x, y, z), p.k);
    F[o] = wave ? v + wave(x, y, z) : v;
  }
  return geo(net(F, g));
}
