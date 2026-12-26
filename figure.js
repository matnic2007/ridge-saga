// The character: one jointed figure used both for quarry work and for showing the exercises.
// A pose is hip, torso angle, feet and hands. Knees and elbows are worked out from those.
// Coordinates: ground is y = 0, up is negative, and the character faces right.
const Figure = (() => {
  const LEG = 24.6, ARM = 20, TORSO = 34, D = Math.PI / 180;

  function bend(ax, ay, bx, by, len, side) {
    let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .01;
    const k = Math.min(1, (len * 2 - .05) / d); dx *= k; dy *= k; d = Math.max(1, d * k);
    const a = Math.atan2(dy, dx) + side * Math.acos(Math.min(1, d / (2 * len)));
    return [ax + len * Math.cos(a), ay + len * Math.sin(a), ax + dx, ay + dy];
  }

  // h hip, t torso lean, f/b front and back foot, H/B front and back hand, a tool angle
  const STAND = { h: [0, -50], t: 3, f: [6, 0], b: [-6, 0], H: [9, -48], B: [3, -48], a: 0 };
  const P = o => ({ ...STAND, ...o });
  const mix = (p, q, u) => { const o = {}; for (const k in STAND) o[k] = Array.isArray(p[k]) ? [p[k][0] + (q[k][0] - p[k][0]) * u, p[k][1] + (q[k][1] - p[k][1]) * u] : p[k] + (q[k] - p[k]) * u; return o; };
  // Keyframes: [time 0..1, pose, 'hit' for a fast strike into this pose]
  const keys = (...ks) => u => {
    let i = ks.length - 1; while (i > 0 && ks[i][0] > u) i--;
    const a = ks[i], b = ks[(i + 1) % ks.length], end = i + 1 < ks.length ? b[0] : 1;
    const v = (u - a[0]) / (end - a[0]);
    return mix(a[1], b[1], b[2] === 'hit' ? v * v * v : (1 - Math.cos(v * Math.PI)) / 2);
  };
  const updown = (a, b, hold = .12) => keys([0, a], [hold, a], [.5, b], [.5 + hold, b]);
  const still = p => u => { const y = Math.sin(u * 2 * Math.PI) * .7; return { ...p, h: [p.h[0], p.h[1] + y], t: p.t + y * .5 }; };

  const foot = (p, s, lift) => { p = (p + 1) % 1; if (p < .5) return [s * (1 - 4 * p), 0]; const v = (p - .5) * 2; return [-s + 2 * s * v, -lift * Math.sin(Math.PI * v)]; };
  const walk = (o = {}, s = 15, lift = 9) => u => {
    const sw = Math.cos(u * 2 * Math.PI), hy = (o.y || -49) + 1.4 * Math.cos(u * 4 * Math.PI), t = o.t ?? 5;
    const p = { ...STAND, h: [0, hy], t, f: foot(u, s, lift), b: foot(u + .5, s, lift), H: [6 - sw * 13, hy + 5 - Math.abs(sw) * 3], B: [4 + sw * 13, hy + 5 - Math.abs(sw) * 3], a: o.a || 0 };
    if (o.H) p.H = [o.H[0], o.H[1] + (hy + 49)]; if (o.B) p.B = [o.B[0], o.B[1] + (hy + 49)];
    return p;
  };
  const crawl = u => { const g = (p, x) => { const [a, y] = foot(p, 9, 5); return [x + a, y]; };
    return P({ h: [-16, -36], t: 82, f: g(u, -8), b: g(u + .5, -12), H: g(u + .5, 20), B: g(u, 17) }); };

  // ---------- Things to hold: drawn at the front hand, handle pointing right at angle 0 ----------
  const HOLD = {
    pick: '<path stroke="#8a5a3b" stroke-width="4" stroke-linecap="round" d="M-8 0h50"/><path fill="#c3d3cf" d="M37-4q9 1 10 0 2 13-6 25-1-12-4-17zM37 4q9-1 10 0 2-13-6-25-1 12-4 17z"/>',
    axe: '<path stroke="#8a5a3b" stroke-width="4" stroke-linecap="round" d="M-8 0h48"/><path fill="#e8824a" d="M30-4h13v9q3 8 5 11-12 4-23 0 4-6 5-11z"/><path fill="#ffc79f" d="M25 16q11 4 23 0l-1-3q-10 3-21 0z"/>',
    saw: '<path fill="#8a5a3b" d="M-5-6h10v13H-5z"/><path fill="#c3d3cf" d="M5-6h52v8l-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4z"/>',
    hammer: '<path stroke="#8a5a3b" stroke-width="4" stroke-linecap="round" d="M-3 0h22"/><path fill="#c3d3cf" d="M16-8h9V9h-9z"/>',
    stone: '<path fill="#a7beb1" d="M-14-9L2-14l13 7 1 13-12 8-16-3z"/><path fill="#7b958a" d="M4-1l11-6 1 13-12 8z"/>',
    boulder: '<path fill="#a7beb1" d="M-20-14L2-22l19 10 2 21-17 13-24-5z"/><path fill="#7b958a" d="M6-2l15-10 2 21L6 22z"/>',
    ore: '<path fill="#92aa9e" d="M-14-9L2-14l13 7 1 13-12 8-16-3z"/><path fill="#e8824a" d="M-7-6l8-3 5 5-6 5zM3 5l6-3 2 5-6 3z"/>',
    log: '<path fill="#a86f45" d="M-34-8h62v15h-62z"/><path fill="#8a5a3b" d="M-34 1h62v6h-62z"/><ellipse cx="28" cy="-.5" rx="4" ry="7.5" fill="#e6bb8d"/>',
    staff: '<path stroke="#8a5a3b" stroke-width="3.5" stroke-linecap="round" d="M0-34v82"/>',
    dumbbell: '<path stroke="#b9d2c8" stroke-width="3" d="M-8 0H8"/><path fill="#f6fbf8" d="M-13-7h6V7h-6zM7-7h6V7H7z"/>',
    kettlebell: '<path fill="none" stroke="#b9d2c8" stroke-width="3" d="M-5 6q-3-8 5-8t5 8"/><circle cy="12" r="8.5" fill="#f6fbf8"/>',
    club: '<path fill="#8a5a3b" d="M-9-3l30 0 20-6q8 9 0 18l-20-6-30 0z"/><path fill="#c3d3cf" d="M28-9l4-5 3 6zM36 8l5 5 1-7z"/>',
    warhammer: '<path stroke="#6d452e" stroke-width="5" stroke-linecap="round" d="M-9 0h48"/><path fill="#8fb3bd" d="M30-17h18v34H30z"/><path fill="#dff2f5" d="M30-17h18v8H30z"/><path fill="none" stroke="#e8824a" stroke-width="2" d="M35-3l8 6M43-3l-8 6"/>',
    spear: '<path stroke="#8a5a3b" stroke-width="3.5" stroke-linecap="round" d="M-34 0h74"/><path fill="#dfeae5" d="M38-5l20 5-20 5z"/>',
    bow: '<path fill="none" stroke="#a86f45" stroke-width="4.5" stroke-linecap="round" d="M-6-36Q14-20 4 0 14 20-6 36"/>',
    shield: '<circle r="22" fill="#6d452e"/><circle r="19" fill="TUNIC"/><path fill="#f3ead6" d="M0 0V-19A19 19 0 0 1 19 0zM0 0v19A19 19 0 0 1-19 0z"/><circle r="6" fill="#c3d3cf"/><circle r="2.5" fill="#748d82"/>',
    oar: '<path stroke="#a86f45" stroke-width="4" stroke-linecap="round" d="M-14-6L52 30"/><path fill="#8a5a3b" d="M46 22l20 10-5 9-20-10z"/>',
    bag: '<path fill="#ffb27d" d="M-10-11q10-6 20 0l2 22q-12 4-24 0z"/><path fill="#c9693a" d="M-7 1H7v8H-7z"/>',
  };
  const BOAT = '<path fill="#6d452e" d="M-62-20q-10-22-22-26 18-2 26 14h122q10-16 28-14-14 6-22 26-8 18-24 20H-40q-16-2-22-20z"/><path fill="#a86f45" d="M-60-26H66l-4 8H-56z"/><path fill="none" stroke="#4a2e1e" stroke-width="2" d="M-52-10H58"/>';
  const ANVIL = '<path fill="#6d452e" d="M40 0l3-22h24l3 22z"/><path fill="#33453f" d="M34-40h46q-4 10-16 11v7H44v-7q-10-2-10-11z"/><path fill="#ffb27d" d="M46-44h22v5H46z"/>';
  const CART = '<path fill="#a86f45" d="M34-46h58l-8 28H42z"/><path fill="#d9a06c" d="M30-50h66v7H30z"/><path stroke="#8a5a3b" stroke-width="5" stroke-linecap="round" d="M32-47L18-58"/><g class="wheel"><circle cx="63" cy="-14" r="14" fill="#6d452e"/><circle cx="63" cy="-14" r="9" fill="#d9a06c"/><path stroke="#6d452e" stroke-width="3" d="M63-26v24M51-14h24"/></g>';
  const heap = n => ['M36-50l6-12 13-3 7 15z', 'M56-50l5-14 14-2 8 16z', 'M46-61l8-12 13 1 5 13z', 'M66-62l8-9 10 5 4 16-14 1z'].slice(0, n).map((d, i) => `<path fill="${i % 2 ? '#92aa9e' : '#e8824a'}" d="${d}"/>`).join('');
  const ROCK = '<path fill="#92aa9e" d="M58 0l6-38 18-24 30-4 26 18 8 48z"/><path fill="#748d82" d="M94 0l6-40 12-26 26 18 8 48z"/><path fill="none" stroke="#e8824a" stroke-width="4" stroke-linecap="round" d="M70-34l12-7 9 5M78-14l13 4M108-48l9 9-2 12"/>';
  const trunk = (x, w, h) => `<path fill="#a86f45" d="M${x} 0l3-${h}h${w - 6}l3 ${h}z"/><path fill="#8a5a3b" d="M${x + w * .6} 0l1-${h}h${w * .4 - 4}l3 ${h}z"/>`;
  const TREE = trunk(62, 24, 100) + '<path fill="#245141" d="M74-190l34 56H92l28 46H28l28-46H40z"/>';
  const blocks = rows => rows.map(([x, y, w], i) => `<path fill="${i % 2 ? '#92aa9e' : '#a7beb1'}" stroke="#56716b" stroke-width="1.5" d="M${x} ${y}h${w}v-18h-${w}z"/>`).join('');
  const POST = '<path fill="#8a5a3b" d="M26-128h70v10H26z"/><path fill="#a86f45" d="M80-118h12V0H80z"/><circle cx="50" cy="-112" r="8" fill="#6d452e"/>';

  // ---------- Quarry work ----------
  const pickup = (drop, put) => keys([0, P({ h: [-6, -28], t: 38, H: [27, -12], B: [22, -10] })], [.1, P({ h: [-6, -28], t: 38, H: [27, -12], B: [22, -10] })],
    [.38, P({ h: [0, -50], t: -2, H: [20, -62], B: [16, -58] })], [.58, P({ t: 10, H: put, B: [put[0] - 5, put[1] + 3] })], [.66, P({ t: 10, H: put, B: [put[0] - 5, put[1] + 3] })], [.84, P({ t: 5 })]);
  const swing = hit => keys([0, P({ h: [-3, -49], t: -9, f: [12, 0], b: [-12, 0], H: [2, -112], B: [-3, -106], a: -140 })], [.22, P({ h: [-3, -49], t: -11, f: [12, 0], b: [-12, 0], H: [0, -113], B: [-5, -107], a: -146 })], [.42, hit, 'hit'], [.56, hit]);
  const ACTS = {
    mine: { dur: 2.4, pose: swing(P({ h: [-2, -44], t: 30, f: [13, 0], b: [-13, 0], H: [30, -48], B: [21, -46], a: 4 })), hold: 'pick', back: ROCK, hit: [.42, 74, -42, '#e8824a'] },
    chop: { dur: 2.4, pose: swing(P({ h: [-2, -46], t: 24, f: [13, 0], b: [-13, 0], H: [29, -58], B: [20, -56], a: 0 })), hold: 'axe', back: TREE + '<path fill="#e6bb8d" d="M63-54l14-8 1 18z"/>', hit: [.42, 68, -50, '#e6bb8d'] },
    saw: { dur: 1.8, pose: updown(P({ h: [-6, -46], t: 24, f: [12, 0], b: [-16, 0], H: [12, -52], B: [28, -36], a: 8 }), P({ h: [-2, -46], t: 32, f: [12, 0], b: [-16, 0], H: [34, -49], B: [30, -36], a: 8 }), 0), hold: 'saw',
      front: '<path fill="#a86f45" d="M34-38h84v22H34z"/><path fill="#8a5a3b" d="M34-25h84v9H34z"/><ellipse cx="34" cy="-27" rx="5" ry="11" fill="#e6bb8d"/><path stroke="#6d452e" stroke-width="5" d="M50-16L42 0M50-16l8 16M100-16L92 0M100-16l8 16"/>', hit: [.5, 62, -16, '#e6bb8d'] },
    load: { dur: 3.2, pose: pickup(0, [38, -62]), hold: 'ore', show: u => u < .66, back: CART, heap: 1 },
    lowstone: { dur: 3.2, pose: pickup(0, [38, -52]), hold: 'stone', show: u => u < .66, back: blocks([[48, 0, 34], [82, 0, 34], [48, -18, 22], [70, -18, 34]]) },
    setstone: { dur: 2.8, pose: updown(P({ t: -2, H: [20, -78], B: [15, -74] }), P({ t: 4, H: [24, -118], B: [18, -115] })), hold: 'stone', back: blocks([[44, 0, 34], [78, 0, 34], [44, -18, 22], [66, -18, 40], [44, -36, 34], [78, -36, 34], [44, -54, 24], [68, -54, 36], [44, -72, 34], [78, -72, 34]]) },
    haul: { dur: 1.1, pose: walk({ t: 14, H: [20, -58], B: [19, -56] }), back: CART, heap: 1, scroll: 1 },
    shove: { dur: 2.6, pose: updown(P({ h: [-22, -42], t: 38, f: [-8, 0], b: [-46, 0], H: [18, -56], B: [17, -50] }), P({ h: [-13, -43], t: 40, f: [-8, 0], b: [-46, 0], H: [35, -57], B: [34, -51] })), back: '<path fill="#92aa9e" d="M36 0l-4-34 14-30 34-8 26 20 8 52z"/><path fill="#748d82" d="M76 0l4-72 26 20 8 52z"/>', move: u => `translate(${-14 + 14 * (1 - Math.cos(u * 2 * Math.PI)) / 2})` },
    topple: { dur: 2.8, pose: updown(P({ h: [-6, -45], t: 28, f: [8, 0], b: [-30, 0], H: [40, -80], B: [40, -72] }), P({ h: [4, -45], t: 32, f: [8, 0], b: [-30, 0], H: [57, -76], B: [57, -68] })), back: TREE, move: u => `rotate(${-6 + 13 * (1 - Math.cos(u * 2 * Math.PI)) / 2} 74 0) translate(-10)` },
    stump: { dur: 2.8, pose: updown(P({ h: [2, -49], t: 14, f: [26, -22], b: [-10, 0] }), P({ h: [24, -71], t: 4, f: [28, -22], b: [20, -22], H: [32, -70], B: [22, -70] })), back: '<path fill="#a86f45" d="M10 0l4-22h38l5 22z"/><ellipse cx="33" cy="-22" rx="19" ry="4" fill="#e6bb8d"/>' },
    logs: { dur: 1.15, pose: walk({ t: 7, H: [16, -90], B: [2, -92] }), hold: 'log', scroll: 1 },
    hoist: { dur: 2.4, pose: updown(P({ h: [-6, -46], t: 10, f: [14, 0], b: [-16, 0], H: [28, -98], B: [22, -88] }), P({ h: [-12, -42], t: -14, f: [14, 0], b: [-16, 0], H: [4, -64], B: [0, -58] })), back: POST, rope: [44, -114],
      extra: '<path stroke="#e2d9c4" stroke-width="2.5" d="M58-112v52"/><path fill="#a86f45" d="M44-60h28v24H44z"/><path fill="#e8824a" d="M46-60l8-9 9 4 6 5z"/>', extraMove: u => `translate(0 ${30 - 34 * (1 - Math.cos(u * 2 * Math.PI)) / 2})` },
    brace: { dur: 1.6, pose: still(P({ h: [-14, -44], t: 26, f: [0, 0], b: [-36, 0], H: [34, -86], B: [34, -72] })), back: '<path fill="#a86f45" d="M34 0h13v-128H34z"/><path fill="#8a5a3b" d="M-34-140h150v13H-34z"/><path fill="#748d82" d="M-40-138l20-24 38 6 30-10 40 8 34 20z"/>', hit: [.5, 10, -126, '#a7beb1'] },
    tread: { dur: 2.6, pose: walk({ t: 8, y: -44, H: [22, -66], B: [-12, -62] }, 17, 17), scroll: .6 },
    creep: { dur: 1.7, pose: crawl, scroll: .5 },
    scout: { dur: 1.15, pose: u => { const p = walk({ t: 6 })(u); p.H = [20, -58 + Math.sin(u * 4 * Math.PI)]; return p; }, hold: 'staff', scroll: 1 },
    boss: { dur: 1.3, pose: walk({ t: -4, H: [21, -64], B: [16, -58] }, 12, 8), hold: 'boulder', scroll: .6 },
    smith: { dur: 1.5, pose: keys([0, P({ t: 8, H: [12, -104], B: [30, -46], a: -115 })], [.4, P({ t: 20, H: [32, -56], B: [34, -46], a: 8 }), 'hit'], [.55, P({ t: 20, H: [32, -56], B: [34, -46], a: 8 })]), hold: 'hammer', back: ANVIL, hit: [.4, 56, -44, '#ffc79f'] },
    oars: { dur: 2.2, pose: updown(P({ h: [-14, -24], t: 30, f: [24, -12], b: [20, -12], H: [32, -44], B: [30, -42], a: -14 }), P({ h: [-14, -24], t: -20, f: [24, -12], b: [20, -12], H: [2, -48], B: [0, -46], a: 4 })), hold: 'oar', front: BOAT, scroll: .8, bobs: 1 },
    // ---------- Fighting: one set is one hit ----------
    leap: { dur: 2.4, fight: 1, pose: keys([0, P({ h: [-6, -26], t: 32, f: [8, 0], b: [-10, 0], H: [4, -34], B: [0, -34], a: 40 })], [.2, P({ h: [-6, -25], t: 34, f: [8, 0], b: [-10, 0], H: [2, -34], B: [-2, -34], a: 44 })], [.42, P({ h: [12, -64], t: 4, f: [16, -20], b: [0, -15], H: [16, -124], B: [10, -119], a: -120 })], [.58, P({ h: [18, -46], t: 28, f: [32, 0], b: [4, 0], H: [50, -58], B: [42, -56], a: 6 }), 'hit'], [.7, P({ h: [18, -46], t: 28, f: [32, 0], b: [4, 0], H: [50, -58], B: [42, -56], a: 6 })]), hold: 'weapon', hit: [.58, 88, -56, '#ffc79f'] },
    cleave: { dur: 2.2, fight: 1, pose: swing(P({ h: [8, -46], t: 26, f: [24, 0], b: [-12, 0], H: [40, -56], B: [31, -54], a: 0 })), hold: 'weapon', hit: [.42, 82, -54, '#ffc79f'] },
    jab: { dur: 1.6, fight: 1, pose: keys([0, P({ h: [-2, -48], t: 8, f: [12, 0], b: [-12, 0], H: [14, -50], B: [12, -70], a: 60 })], [.4, P({ h: [6, -49], t: 10, f: [20, 0], b: [-12, 0], H: [36, -86], B: [10, -64], a: -40 }), 'hit'], [.55, P({ h: [6, -49], t: 10, f: [20, 0], b: [-12, 0], H: [36, -86], B: [10, -64], a: -40 })]), hold: 'weapon', hit: [.4, 70, -92, '#ffc79f'] },
    bash: { dur: 2, fight: 1, pose: keys([0, P({ h: [-12, -44], t: 14, f: [2, 0], b: [-26, 0], H: [12, -66], B: [2, -56] })], [.45, P({ h: [18, -46], t: 32, f: [34, 0], b: [-8, 0], H: [66, -72], B: [36, -56] }), 'hit'], [.6, P({ h: [18, -46], t: 32, f: [34, 0], b: [-8, 0], H: [66, -72], B: [36, -56] })]), hold: 'shield', hit: [.45, 84, -70, '#f3ead6'] },
    guard: { dur: 2, fight: 1, pose: u => { const k = Math.max(0, 1 - Math.abs(u - .55) * 7); return P({ h: [-4 - 7 * k, -42 + 2 * k], t: 16 - 10 * k, f: [14, 0], b: [-22, 0], H: [30 - 7 * k, -62], B: [22 - 7 * k, -56] }); }, hold: 'shield', lunge: .55, hit: [.55, 48, -64, '#f3ead6'] },
    bow: { dur: 2.4, fight: 1, bow: 1, pose: keys([0, P({ t: -2, f: [12, 0], b: [-12, 0], H: [36, -84], B: [30, -84] })], [.5, P({ t: -6, f: [12, 0], b: [-12, 0], H: [36, -85], B: [-6, -86] })], [.62, P({ t: -6, f: [12, 0], b: [-12, 0], H: [36, -85], B: [-6, -86] })], [.66, P({ t: -4, f: [12, 0], b: [-12, 0], H: [36, -84], B: [-16, -84] }), 'hit'], [.8, P({ t: -4, f: [12, 0], b: [-12, 0], H: [36, -84], B: [-14, -82] })]), hold: 'bow', hit: [.74, 92, -84, '#ffc79f'],
      extra: '<path stroke="#f3ead6" stroke-width="2.5" d="M0 0h42"/><path fill="#dfeae5" d="M40-4l11 4-11 4z"/><path fill="#a63d2f" d="M0 0l-6-5h9l5 5-5 5h-9z"/>', extraMove: (u, B) => u < .63 ? `translate(${B[2].toFixed(1)} ${B[3].toFixed(1)})` : u < .75 ? `translate(${(-8 + (u - .63) * 620).toFixed(1)} -84)` : 'translate(-999)' },
    hurl: { dur: 2.2, fight: 1, pose: keys([0, P({ t: 4, f: [12, 0], b: [-12, 0], H: [2, -98], B: [22, -78], a: -4 })], [.35, P({ h: [-6, -48], t: -16, f: [12, 0], b: [-16, 0], H: [-30, -100], B: [26, -86], a: -8 })], [.48, P({ h: [8, -47], t: 24, f: [24, 0], b: [-14, 0], H: [52, -84], B: [4, -62], a: 6 }), 'hit'], [.65, P({ h: [8, -47], t: 24, f: [24, 0], b: [-14, 0], H: [52, -84], B: [4, -62], a: 6 })]), hold: 'spear', show: u => u < .46 || u > .9, hit: [.56, 92, -78, '#ffc79f'],
      extra: '<path stroke="#8a5a3b" stroke-width="3.5" stroke-linecap="round" d="M-34 0h74"/><path fill="#dfeae5" d="M38-5l20 5-20 5z"/>', extraMove: u => u < .46 || u > .57 ? 'translate(-999)' : `translate(${(44 + (u - .46) * 380).toFixed(1)} -80)` },
    advance: { dur: 1.3, fight: 1, pose: walk({ t: 12, y: -46, H: [30, -62], B: [18, -56] }, 14, 9), hold: 'shield', scroll: .7, lunge: .5, hit: [.5, 60, -62, '#f3ead6'] },
    hammer: { dur: 1.5, pose: keys([0, P({ t: 10, H: [14, -98], B: [26, -46], a: -110 })], [.35, P({ t: 18, H: [28, -58], B: [28, -46], a: 10 }), 'hit'], [.5, P({ t: 18, H: [28, -58], B: [28, -46], a: 10 })]), hold: 'hammer', hit: [.35, 50, -46, '#ffc79f'] },
    cheer: { dur: 1, pose: keys([0, P({ h: [0, -46], t: 0, H: [15, -116], B: [-15, -114] })], [.5, P({ h: [0, -57], t: -3, f: [7, -6], b: [-7, -6], H: [18, -126], B: [-18, -124] })]), back: CART, heap: 1, at: 40 },
  };

  // ---------- Exercises. `w` says where the weight goes: one hand, both hands together, or a pair ----------
  const CHAIR = '<path stroke="#7fa89d" stroke-width="4" stroke-linecap="round" d="M26-26h26M29-26V0M50-26V0M50-26v-28"/>';
  const floor = o => P({ h: [0, -7], t: -88, f: [24, 0], b: [20, 0], H: [4, -4], B: [2, -4], ...o });
  const hinge = o => P({ h: [-13, -45], t: 66, H: [20, -20], B: [16, -20], ...o });
  const stand = P({ H: [9, -47], B: [5, -47] });
  const deadlift = updown(stand, hinge());
  const split = updown(P({ h: [-4, -46], f: [18, 0], b: [-24, 0] }), P({ h: [-3, -26], f: [18, 0], b: [-24, 0], H: [6, -24], B: [0, -24] }));
  const bent = o => P({ h: [-13, -45], t: 62, H: [18, -22], B: [15, -22], ...o });
  const DEMOS = {
    deadlift: { dur: 2.8, pose: deadlift, w: 'pair' }, rdl: { dur: 3, pose: updown(stand, hinge({ H: [16, -28], B: [12, -28] })), w: 'pair' },
    stagger: { dur: 2.8, pose: updown(P({ f: [6, 0], b: [-16, 0], H: [9, -47], B: [3, -47] }), hinge({ f: [4, 0], b: [-22, 0] })), w: 'one' },
    swing: { dur: 1.6, pose: keys([0, hinge({ t: 58, H: [-4, -36], B: [-6, -36] })], [.45, P({ t: -4, H: [38, -84], B: [36, -82] })]), w: 'both' },
    bridge: { dur: 2.6, pose: updown(floor({ H: [2, -16], B: [0, -16] }), floor({ h: [1, -24], t: -118, H: [4, -30], B: [2, -30] })), w: 'both' },
    squat: { dur: 2.8, pose: updown(P({ H: [15, -70], B: [13, -68] }), P({ h: [-14, -24], t: 24, f: [8, 0], b: [-2, 0], H: [17, -44], B: [15, -42] })), w: 'both' },
    split: { dur: 2.8, pose: split, w: 'pair' }, lunge: { dur: 3.2, pose: updown(stand, P({ h: [-8, -28], t: 5, f: [10, 0], b: [-34, 0], H: [2, -27], B: [-4, -27] })), w: 'pair' },
    pushup: { dur: 2.4, pose: updown(P({ h: [4, -21], t: 67, f: [-46, 0], b: [-44, 0], H: [37, 0], B: [35, 0] }), P({ h: [5, -9], t: 83, f: [-46, 0], b: [-44, 0], H: [37, 0], B: [35, 0] })) },
    press: { dur: 2.6, pose: updown(P({ t: 0, H: [11, -88], B: [-2, -50] }), P({ t: 0, H: [4, -123], B: [-2, -50] })), w: 'one' },
    floorpress: { dur: 2.6, pose: updown(floor({ H: [-28, -24], B: [-32, -24] }), floor({ H: [-32, -46], B: [-34, -46] })), w: 'pair' },
    row: { dur: 2.4, pose: updown(bent({ H: [18, -23], B: [34, -28] }), bent({ H: [1, -52], B: [34, -28] })), w: 'one', back: CHAIR },
    bentrow: { dur: 2.4, pose: updown(bent(), bent({ H: [3, -50], B: [1, -50] })), w: 'pair' },
    fly: { dur: 2.8, pose: updown(bent(), bent({ H: [46, -84], B: [-14, -80] })), w: 'pair' },
    carry: { dur: 1.2, pose: walk({ t: 2, H: [5, -46], B: [1, -46] }, 12), w: 'pair' }, rack: { dur: 1.2, pose: walk({ t: 0, H: [15, -68], B: [13, -66] }, 12), w: 'both' },
    plank: { dur: 2, pose: still(P({ h: [1, -17], t: 81, f: [-48, 0], b: [-46, 0], H: [50, 0], B: [48, 0] })) },
    side: { dur: 2, pose: still(P({ h: [-2, -20], t: 66, f: [-50, 0], b: [-46, 0], H: [34, 0], B: [30, -72] })) },
    crawl: { dur: 1.7, pose: crawl },
    deadbug: { dur: 3.6, pose: keys([0, floor({ f: [18, -32], b: [16, -32], H: [-32, -46], B: [-34, -46] })], [.25, floor({ f: [48, -8], b: [16, -32], H: [-32, -46], B: [-68, -16] })], [.5, floor({ f: [18, -32], b: [16, -32], H: [-32, -46], B: [-34, -46] })], [.75, floor({ f: [18, -32], b: [48, -8], H: [-68, -16], B: [-34, -46] })]) },
    airsquat: { dur: 3, pose: keys([0, P({ H: [10, -58], B: [8, -58] })], [.4, P({ h: [-14, -24], t: 26, f: [8, 0], b: [-2, 0], H: [34, -58], B: [32, -56] })], [.7, P({ H: [10, -58], B: [8, -58] })], [.82, P({ h: [2, -57], f: [6, -7], b: [-6, -7], H: [12, -64], B: [10, -64] })]) },
    sumosquat: { dur: 2.8, pose: updown(P({ f: [16, 0], b: [-16, 0], H: [4, -46], B: [1, -46] }), P({ h: [-4, -26], t: 10, f: [18, 0], b: [-18, 0], H: [4, -20], B: [1, -20] })), w: 'both' },
    frontsquat: { dur: 2.8, pose: updown(P({ H: [14, -80], B: [11, -78] }), P({ h: [-12, -24], t: 16, f: [8, 0], b: [-2, 0], H: [15, -54], B: [12, -52] })), w: 'pair' },
    sumodl: { dur: 2.8, pose: updown(P({ f: [16, 0], b: [-16, 0], H: [4, -46], B: [1, -46] }), P({ h: [-10, -34], t: 46, f: [16, 0], b: [-16, 0], H: [12, -18], B: [9, -18] })), w: 'both' },
    ohp: { dur: 2.6, pose: updown(P({ t: 0, H: [12, -86], B: [8, -86] }), P({ t: 0, H: [4, -123], B: [0, -123] })), w: 'pair' },
    pushpress: { dur: 2, pose: keys([0, P({ t: 0, H: [12, -86], B: [8, -86] })], [.22, P({ h: [-3, -40], t: 2, f: [8, 0], b: [-4, 0], H: [11, -75], B: [7, -75] })], [.45, P({ h: [0, -53], t: 0, H: [4, -126], B: [0, -126] }), 'hit'], [.65, P({ h: [0, -51], t: 0, H: [4, -124], B: [0, -124] })]), w: 'pair' },
    pullover: { dur: 3, pose: updown(floor({ H: [-32, -46], B: [-34, -46] }), floor({ H: [-69, -20], B: [-69, -18] })), w: 'both' },
    curl: { dur: 2.6, pose: updown(P({ t: 0, H: [9, -46], B: [5, -46] }), P({ t: 0, H: [15, -79], B: [12, -79] })), w: 'pair' },
    hammercurl: { dur: 2.6, pose: updown(P({ t: 0, H: [9, -46], B: [5, -46], a: 0 }), P({ t: 0, H: [15, -79], B: [12, -79], a: -80 })), w: 'pair' },
    revcurl: { dur: 2.8, pose: updown(P({ t: 0, H: [9, -46], B: [5, -46] }), P({ t: 0, H: [19, -75], B: [16, -75] })), w: 'pair' },
    triceps: { dur: 2.6, pose: updown(P({ t: 0, H: [3, -123], B: [1, -123] }), P({ t: 0, H: [-15, -95], B: [-16, -94] })), w: 'both' },
    kickback: { dur: 2.4, pose: updown(bent({ H: [4, -34], B: [34, -28] }), bent({ H: [-22, -52], B: [34, -28] })), w: 'one', back: CHAIR },
    lateral: { dur: 2.8, pose: updown(P({ t: 0, H: [9, -46], B: [-7, -46] }), P({ t: 0, H: [39, -84], B: [-37, -84] })), w: 'pair' },
    frontraise: { dur: 2.8, pose: updown(P({ t: -2, H: [10, -46], B: [6, -46] }), P({ t: -2, H: [38, -85], B: [35, -84] })), w: 'pair' },
    waiter: { dur: 1.2, pose: walk({ t: 0, H: [4, -122], B: [-6, -48] }, 12), w: 'one' },
    twist: { dur: 2.4, pose: updown(P({ h: [-14, -9], t: -24, f: [30, 0], b: [26, 0], H: [6, -34], B: [4, -32] }), P({ h: [-14, -9], t: -24, f: [30, 0], b: [26, 0], H: [-22, -14], B: [-18, -16] })), w: 'both' },
    halo: { dur: 3, pose: u => { const a = u * 2 * Math.PI; return P({ t: 0, H: [2 + 20 * Math.cos(a), -108 - 8 * Math.sin(a)], B: [-1 + 19 * Math.cos(a), -107 - 8 * Math.sin(a)] }); }, w: 'both' },
    walk: { dur: 1.15, pose: walk() },
    march: { dur: 1.4, pose: walk({ t: 0 }, 2, 24) },
  };

  // ---------- Drawing ----------
  const TUNICS = [['#e8824a', '#b3541f', '#f39a63'], ['#4f83b5', '#2f5a86', '#6d9ecb'], ['#b0485e', '#7d2c40', '#c9667a'], ['#d9b25a', '#a07c2c', '#e8c97f']];
  const HOOD = '<path fill="#5d6f6a" d="M-12 9q-5-26 9-27 15-1 15 14l-4 13q-10 5-20 0z"/>', HOOD_LOW = '<path fill="#43524e" d="M-12 7q11 7 21 2l1 5q-11 5-22 0z"/>';
  const HELM = '<path fill="#43524e" d="M-12 9q-4-16-1-20l16 2 2 16q-8 5-17 2z"/><path fill="#a9bfc4" d="M-13-6q-1-15 14-16 13 1 13 14l-1 3-26 1z"/><path fill="#e8824a" d="M-14-7l28-1v4l-28 2z"/><path fill="#dff2f5" d="M8-8h4l1 11-4-1z"/><path fill="#dff2f5" d="M-2-22l3-5 3 5z"/>';
  const FACE = '<path fill="#d99f77" d="M-1-9q11-2 12 6l2 3-3 1q0 8-8 8-6-2-6-9z"/>';
  const BEARD = '<path fill="#8f4a22" d="M-4 0q7 6 14 1 1 11-4 20l-3-3-3 3q-6-8-4-21z"/><path fill="#e8c97f" d="M1 14h7v2.5H1z"/>', EYE = '<circle cx="6" cy="-3" r="1.6" fill="#25100a"/>';
  // What the character wears: set by the page from the gear that has been made.
  const look = { color: 0, beard: true, cloak: false, helm: false, weapon: 'club' };
  const limb = (c, w) => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function markup(def, o) {
    const look = o.demo ? { ...Figure.look, cloak: false, helm: false } : Figure.look;
    const [main, dark, light] = TUNICS[look.color] || TUNICS[0], thing = (HOLD[o.hold] || '').replace('TUNIC', main), over = o.hold === 'shield';
    return `<g class="prop">${def.back || ''}${def.heap ? heap(o.heap ?? 2) : ''}</g>
      <path class="rope" stroke="#e2d9c4" stroke-width="2.5"/><g class="extra">${def.extra || ''}</g>
      <g class="bh"></g>${limb(dark, 8)}${limb('#4d625b', 10)}${limb('#6d452e', 9)}
      <path class="torso" stroke="${main}" stroke-width="19" stroke-linecap="round"/><path class="belt" stroke="#6d452e" stroke-width="5"/>
      ${limb('#6b847b', 10)}${limb('#8a5a3b', 9)}
      <path class="cloak" fill="#5b4334" stroke="#8a6a52" stroke-width="3" stroke-linejoin="round"/>
      <g class="head">${look.helm ? HELM : HOOD}${FACE}${look.beard ? BEARD : ''}${look.helm ? '<path fill="#a9bfc4" d="M-13-6l26-1 0-4-26 1z"/><path fill="#dff2f5" d="M8-9h4l1 10-4-1z"/>' : HOOD_LOW}${EYE}${look.beard && !look.helm ? BEARD : ''}</g>
      <g class="held">${over ? '' : thing}</g>${limb(light, 8)}<circle class="hand" r="5" fill="#d99f77"/><g class="over">${over ? thing : ''}</g>
      <g class="front">${def.front || ''}</g><g class="chips">${def.hit ? Array.from({ length: 6 }, (_, i) => `<path fill="${def.hit[3]}" d="M-${2 + i % 3} 0l${2 + i % 3}-${3 + i % 2} ${3 + i % 2} ${3 + i % 2}-4 3z"/>`).join('') : ''}</g>`;
  }

  function build(g) {
    const act = g.dataset.act, demo = g.dataset.demo, def = demo ? DEMOS[demo] : ACTS[act];
    const kit = g.dataset.kit || '', hold = demo ? (def.w && kit) : def.hold === 'weapon' ? look.weapon : def.hold;
    g.innerHTML = markup(def, { demo, hold, heap: +(g.dataset.heap || 2) });
    const L = [...g.querySelectorAll('path[fill=none][stroke-linejoin]')], q = c => g.querySelector('.' + c);
    const pair = demo && def.w === 'pair' && g.dataset.pair === '1';
    if (pair) q('bh').innerHTML = HOLD[hold];
    return { g, def, demo, pair, L, torso: q('torso'), head: q('head'), held: q(hold === 'shield' ? 'over' : 'held'), belt: q('belt'), cloak: q('cloak'), front: q('front'), foe: demo ? null : g.closest('svg').querySelector('.foe-in'), bh: q('bh'), hand: q('hand'), prop: q('prop'), extra: q('extra'), rope: q('rope'),
      chips: [...q('chips').children], layers: def.scroll && !demo ? [...g.closest('svg').querySelectorAll('[data-par]')] : [] };
  }

  function draw(f, time) {
    const { def } = f, u = (time / def.dur) % 1, p = def.pose(u), set = (e, k, v) => e.setAttribute(k, v), n = v => v.toFixed(1);
    const [hx, hy] = p.h, r = p.t * D, sx = hx + TORSO * Math.sin(r), sy = hy - TORSO * Math.cos(r);
    const line = (e, x, y, j) => set(e, 'd', `M${n(x)} ${n(y)}L${n(j[0])} ${n(j[1])} ${n(j[2])} ${n(j[3])}`);
    const boot = (e, j) => set(e, 'd', `M${n(j[2] - 1)} ${n(j[3] - 4)}l6 0`);
    const B = bend(sx, sy, ...p.B, ARM, 1), H = bend(sx, sy, ...p.H, ARM, 1), b = bend(hx, hy, p.b[0], p.b[1] - 3, LEG, -1), a = bend(hx, hy, p.f[0], p.f[1] - 3, LEG, -1);
    line(f.L[0], sx, sy, B); line(f.L[1], hx, hy, b); boot(f.L[2], b); line(f.L[3], hx, hy, a); boot(f.L[4], a); line(f.L[5], sx, sy, H);
    set(f.torso, 'd', `M${n(hx)} ${n(hy - 1)}L${n(sx - 3 * Math.sin(r))} ${n(sy + 3 * Math.cos(r))}`);
    set(f.belt, 'd', `M${n(hx - 9 * Math.cos(r) + 3 * Math.sin(r))} ${n(hy - 9 * Math.sin(r) - 3 * Math.cos(r))}l${n(18 * Math.cos(r))} ${n(18 * Math.sin(r))}`);
    if (look.cloak && !f.demo && Math.abs(p.t) < 60) { // hangs from the shoulders and trails a little
      const w = 5 * Math.sin(time * 3), bx = hx - 20 - (def.scroll ? 8 : 0) + w * .6, by = Math.min(-8, hy + 26);
      set(f.cloak, 'd', `M${n(sx + 5)} ${n(sy - 7)}Q${n(sx - 14)} ${n(sy - 6)} ${n(sx - 13)} ${n(sy + 12)}L${n(bx)} ${n(by)}l7-3 6 5 6-4L${n(hx - 5)} ${n(hy - 4)}Z`);
    } else set(f.cloak, 'd', 'M0 0');
    set(f.head, 'transform', `translate(${n(sx + 17 * Math.sin(r))} ${n(sy - 17 * Math.cos(r))}) rotate(${n(Math.abs(p.t) > 80 && p.t < 0 ? p.t : p.t * .6)})`);
    set(f.hand, 'cx', n(H[2])); set(f.hand, 'cy', n(H[3]));
    const both = def.w === 'both' || (def.w === 'pair' && !f.pair) && def !== DEMOS.split && def !== DEMOS.lunge && def !== DEMOS.carry;
    const x = both ? (H[2] + B[2]) / 2 : H[2], y = both ? (H[3] + B[3]) / 2 : H[3];
    set(f.held, 'transform', `translate(${n(x)} ${n(y)}) rotate(${n(p.a)})`);
    f.held.style.display = def.show && !def.show(u) ? 'none' : '';
    if (f.pair) set(f.bh, 'transform', `translate(${n(B[2])} ${n(B[3])})`);
    if (def.rope) set(f.rope, 'd', `M${n(B[2] - 6)} ${n(B[3] + 22)}L${n(H[2])} ${n(H[3])}L${def.rope[0]} ${def.rope[1]}`), set(f.rope, 'fill', 'none');
    const since = def.hit ? (u - def.hit[0] + 1) % 1 * def.dur : 9;
    set(f.prop, 'transform', def.move ? def.move(u) : def.hit && since < .16 ? `translate(${n(2.5 * Math.sin(since * 80))})` : '');
    if (def.extraMove) set(f.extra, 'transform', def.extraMove(u, B));
    if (def.bow) set(f.rope, 'd', `M${n(H[2] - 6)} ${n(H[3] - 36)}L${u < .64 ? n(B[2]) : n(H[2] - 6)} ${u < .64 ? n(B[3]) : n(H[3])}L${n(H[2] - 6)} ${n(H[3] + 36)}`), set(f.rope, 'fill', 'none');
    if (def.bobs) f.g.style.translate = `0 ${n(2 * Math.sin(time * 2))}px`;
    if (f.foe) { // breathe, flinch when struck, lunge when it is the one attacking
      const hurt = def.lunge ? 0 : Math.max(0, 1 - since / .35), go = def.lunge ? Math.max(0, 1 - Math.abs(u - def.lunge) * 6) : 0;
      set(f.foe, 'transform', `translate(${n(10 * hurt - 34 * go)} 0) rotate(${n(5 * hurt - 4 * go)}) scale(1 ${(1 + .018 * Math.sin(time * 2.4)).toFixed(3)})`);
    }
    f.chips.forEach((c, i) => {
      const v = since / .7; c.style.opacity = v < 1 ? 1 - v * v : 0;
      if (v < 1) set(c, 'transform', `translate(${n(def.hit[1] + (i * 37 % 60 - 38) * v)} ${n(def.hit[2] - (24 + i * 17 % 30) * v + 70 * v * v)}) rotate(${n(i * 60 + v * 300)})`);
    });
    for (const l of f.layers) set(l, 'transform', `translate(${n(-(time * 48 * def.scroll * l.dataset.par) % 400)})`);
  }

  let live = [];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function mount(root) {
    live = [...root.querySelectorAll('[data-act],[data-demo]')].map(build);
    live.forEach(f => draw(f, calm.matches ? f.def.dur * (f.def.hit ? f.def.hit[0] : .5) : performance.now() / 1000));
  }
  (function tick() {
    requestAnimationFrame(tick);
    if (!calm.matches) for (const f of live) if (f.g.isConnected) draw(f, performance.now() / 1000);
  })();
  return { mount, look, TUNICS, ACTS, DEMOS };
})();
