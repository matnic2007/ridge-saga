// The parts a home is drawn from, and where they stand. What you can upgrade is in homestead.js, the shapes are in base.js.
// The plot is COLS by ROWS cells, each CELL metres wide. Things that stand on a cell have x, z. Walls stand on the edge
// of a cell: e 0 is the back edge (toward the lake), 1 is the left edge. y is the storey, 0 or 1.
export const CELL = 1.35, COLS = 8, ROWS = 6, STOREY = 2.15, AT = [-7.4, -11.4];   // back left corner of the plot
const P = (name, kind, cost, o = {}) => ({ name, kind, cost, comfort: 0, after: 0, ...o });
// kind: floor, wall (edge), roof, or thing (a cell). after: mountains taken before you can build it.
export const PIECES = {
  floor: P('Plank floor', 'floor', { wood: 2 }, { tab: 'frame' }), wall: P('Log wall', 'wall', { wood: 2 }, { tab: 'frame' }), door: P('Door', 'wall', { wood: 3 }, { tab: 'frame' }), roof: P('Thatched roof', 'roof', { wood: 2 }, { tab: 'frame' }),
  window: P('Window wall', 'wall', { wood: 3 }, { tab: 'frame', after: 1 }), stonefloor: P('Stone floor', 'floor', { stone: 3 }, { tab: 'frame', after: 2 }), stonewall: P('Stone wall', 'wall', { stone: 5 }, { tab: 'frame', after: 3 }), slate: P('Slate roof', 'roof', { wood: 2, stone: 3 }, { tab: 'frame', after: 5 }),
  bed: P('Bed', 'thing', { wood: 8, hide: 2 }, { tab: 'inside', comfort: 2 }), rug: P('Hide rug', 'thing', { hide: 4 }, { tab: 'inside', comfort: 1, flat: 1 }), table: P('Table and stools', 'thing', { wood: 10 }, { tab: 'inside', comfort: 1 }), hearth: P('Stone hearth', 'thing', { stone: 12, wood: 4 }, { tab: 'inside', comfort: 2, after: 1 }), chest: P('Sea chest', 'thing', { wood: 8 }, { tab: 'inside', comfort: 1, after: 1 }), shelf: P('Shield rack', 'thing', { wood: 12, hide: 2 }, { tab: 'inside', comfort: 1, after: 3 }), loom: P('Loom', 'thing', { wood: 16, hide: 6 }, { tab: 'inside', comfort: 1, after: 4 }), bath: P('Hot bath', 'thing', { wood: 20, stone: 20 }, { tab: 'inside', comfort: 2, after: 2 }), throne: P('High seat', 'thing', { wood: 30, stone: 20, hide: 8 }, { tab: 'inside', comfort: 2, after: 8 }),
  torch: P('Torch', 'thing', { wood: 2 }, { tab: 'yard', comfort: 1 }), fence: P('Fence', 'wall', { wood: 1 }, { tab: 'yard' }), logs: P('Woodpile', 'thing', { wood: 6 }, { tab: 'yard' }), barrel: P('Barrels', 'thing', { wood: 6 }, { tab: 'yard', after: 1 }), rack: P('Drying rack', 'thing', { wood: 8, hide: 2 }, { tab: 'yard', after: 2 }), garden: P('Herb garden', 'thing', { wood: 6, stone: 4 }, { tab: 'yard', comfort: 1, after: 3 }), canoe: P('Red canoe', 'thing', { wood: 24, hide: 4 }, { tab: 'yard', after: 5 }), tower: P('Watchtower', 'thing', { wood: 40, stone: 30 }, { tab: 'yard', after: 6 }),
  leanto: P('Lean-to', 'thing', {}), hideout: P('Hide shelter', 'thing', {}), turf: P('Turf hut', 'thing', {}), outhouse: P('Outhouse', 'thing', {}), smoker: P('Roasting pit', 'thing', {}), well: P('Well', 'thing', {}), bench: P('Stonecutter’s bench', 'thing', {}),
  wolf: P('Carving of your wolf', 'thing', { wood: 12, stone: 6 }, { tab: 'glory', comfort: 2 }), banner: P('Banner', 'thing', { wood: 4, hide: 2 }, { tab: 'glory', comfort: 1, after: 2 }), trophy: P('Boss trophy', 'thing', { wood: 6, stone: 6 }, { tab: 'glory', comfort: 1, after: 2 }), arch: P('Carved gate', 'thing', { wood: 30, hide: 4 }, { tab: 'glory', after: 7 }), beacon: P('Beacon', 'thing', { wood: 40, stone: 60 }, { tab: 'glory', comfort: 2, after: 9 }),
};
const key = (x, z, y = 0) => x + ',' + z + ',' + y, inside = (x, z) => x >= 0 && z >= 0 && x < COLS && z < ROWS;
const layer = b => { const k = PIECES[b.p].kind; return k === 'thing' ? PIECES[b.p].flat ? 'flat' : 'thing' : k; };
const slot = b => layer(b) + key(b.x, b.z, b.y) + (layer(b) === 'wall' ? ':' + b.e : '');
const free = (base, b) => !base.some(o => slot(o) === slot(b));
export const refund = list => list.reduce((o, b) => { for (const [k, n] of Object.entries(PIECES[b.p].cost)) o[k] = (o[k] || 0) + n; return o; }, {});

// Indoors: under a roof, and no gap in the walls to reach it from outside.
export function rooms(base) {
  const wall = new Set(base.filter(o => layer(o) === 'wall' && o.p !== 'fence' && !o.y).map(o => o.x + ',' + o.z + ':' + o.e)), roof = new Set(base.filter(o => layer(o) === 'roof' || layer(o) === 'floor' && o.y).map(o => o.x + ',' + o.z)), seen = new Set(), todo = [[-1, -1]];
  while (todo.length) { const [x, z] = todo.pop(), k = x + ',' + z; if (seen.has(k) || x < -1 || z < -1 || x > COLS || z > ROWS) continue; seen.add(k); if (!wall.has(x + ',' + z + ':0')) todo.push([x, z - 1]); if (!wall.has(x + ',' + (z + 1) + ':0')) todo.push([x, z + 1]); if (!wall.has(x + ',' + z + ':1')) todo.push([x - 1, z]); if (!wall.has(x + 1 + ',' + z + ':1')) todo.push([x + 1, z]); }
  const out = []; for (let x = 0; x < COLS; x++) for (let z = 0; z < ROWS; z++) if (!seen.has(x + ',' + z) && roof.has(x + ',' + z)) out.push([x, z]); return out;
}
// A whole house: where it stands, how big, and which cell the door is in
export const box = (x0, z0, w, d, door, o = {}) => { const a = []; for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) a.push({ p: o.floor || 'floor', x, z }); for (let x = x0; x < x0 + w; x++) { a.push({ p: o.wall || 'wall', x, z: z0, e: 0 }, { p: x === door ? 'door' : o.win && (x - x0) % 2 ? 'window' : o.wall || 'wall', x, z: z0 + d, e: 0 }); } for (let z = z0; z < z0 + d; z++) a.push({ p: o.wall || 'wall', x: x0, z, e: 1 }, { p: o.win && z === z0 + 1 ? 'window' : o.wall || 'wall', x: x0 + w, z, e: 1 }); for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) a.push({ p: o.roof || 'roof', x, z }); return a; };
export const PLANS = {
  hut: ['Small hut', 'One room, a door and a roof. Tonight’s roof.', box(4, 2, 2, 2, 5), 0], cabin: ['Cabin', 'Room for a bed, a table and a hearth.', [...box(3, 1, 3, 3, 4, { win: 1 }), { p: 'bed', x: 3, z: 1, r: 0 }, { p: 'table', x: 5, z: 2, r: 0 }], 1], hall: ['Longhouse', 'A hall long enough for a feast.', [...box(1, 1, 6, 3, 4, { win: 1 }), { p: 'hearth', x: 3, z: 2, r: 0 }, { p: 'bed', x: 1, z: 1, r: 0 }, { p: 'table', x: 5, z: 2, r: 0 }, { p: 'chest', x: 6, z: 1, r: 0 }], 3],
};
export function cleanBase(raw) {
  const out = []; for (const b of (Array.isArray(raw) ? raw : []).slice(0, 600)) { if (!b || !Object.hasOwn(PIECES, b.p) || ![b.x, b.z].every(Number.isInteger)) continue; const o = { p: b.p, x: b.x, z: b.z }; if (b.y === 1) o.y = 1; if (PIECES[b.p].kind === 'wall') o.e = b.e ? 1 : 0; else if (Number.isInteger(b.r)) o.r = ((b.r % 4) + 4) % 4; if (free(out, o)) out.push(o); }
  return out;
}
export const place = b => [AT[0] + (b.x + .5) * CELL, AT[1] + (b.z + .5) * CELL];   // the middle of a cell, in the world
