// Home: one house that gets better a step at a time, and the things around it. One button each. Rules only, the shapes are in base.js.
import { PIECES, box, rooms, cleanBase, refund } from './build.js';
const up = (list, y = 1) => list.map(b => ({ ...b, y })), hall = (roof, o) => { const top = box(2, 1, 4, 3, 99, { ...o, roof, win: 1 }), low = box(1, 1, 6, 3, 4, { ...o, roof, win: 1 }).filter(b => !(b.p === roof && b.x > 1 && b.x < 6)); return [...low, ...up(top)]; };
const S = { stone: 'stonewall', deck: 'stonefloor' };
// name, what it's like, cost, how well it keeps the cold out (0 to 35), what it's made of.
// The first few come quickly. After that each one asks for about half as much again, so there is always a next one worth saving for. The big ones need helpers, and helpers eat.
export const HOUSE = [
  ['Bare ground', 'Ash and sky.', null, 0, []],
  ['Lean-to', 'Branches against a pole. It keeps some of the rain off.', { wood: 12 }, 8, [{ p: 'leanto', x: 3, z: 4 }]],
  ['Hide shelter', 'Hides over the branches, and a dry place to lie down.', { wood: 26, hide: 4 }, 12, [{ p: 'hideout', x: 3, z: 4 }]],
  ['Turf hut', 'Low, dark and warm. The wind goes over the top of you.', { wood: 55, stone: 20, hide: 6 }, 16, [{ p: 'turf', x: 3, z: 3 }]],
  ['Log hut', 'Four real walls and a door that shuts.', { wood: 120, stone: 45, hide: 10 }, 20, box(4, 2, 2, 2, 5)],
  ['Cabin', 'Room to stand up, stretch out and swing your arms.', { wood: 220, stone: 90, hide: 18, iron: 8 }, 23, box(3, 1, 3, 3, 4)],
  ['Windowed cabin', 'Morning light, and a view of the water.', { wood: 360, stone: 160, hide: 28, iron: 22, food: 60 }, 26, box(3, 1, 3, 3, 3, { win: 1 })],
  ['Long cabin', 'A second room. You could have people over.', { wood: 560, stone: 270, hide: 42, iron: 40, food: 140 }, 28, box(2, 1, 4, 3, 4, { win: 1 })],
  ['Stone house', 'Nobody burns this one down.', { wood: 760, stone: 560, hide: 60, iron: 70, food: 260 }, 30, box(2, 1, 4, 3, 4, { wall: S.stone, floor: S.deck, win: 1 })],
  ['Longhouse', 'Long enough for a feast, and a fire down the middle.', { wood: 1250, stone: 820, hide: 90, iron: 110, food: 450 }, 32, box(1, 1, 6, 3, 4, { win: 1, floor: S.deck })],
  ['Slate hall', 'You can see the roof shining from Rundle.', { wood: 1700, stone: 1450, hide: 130, iron: 170, food: 700 }, 34, box(1, 1, 6, 3, 4, { wall: S.stone, floor: S.deck, roof: 'slate', win: 1 })],
  ['Jarl’s hall', 'Two floors. Songs get written about places like this.', { wood: 2600, stone: 2200, hide: 200, iron: 270, food: 1000 }, 35, hall('slate', { wall: S.stone, floor: S.deck })],
];
const fence = (l, a = []) => { for (let x = 0; x < 8; x++) if (x !== 4) a.push({ p: 'fence', x, z: 6, e: 0 }); if (l > 1) for (let z = 0; z < 6; z++) a.push({ p: 'fence', x: 0, z, e: 1 }, { p: 'fence', x: 8, z, e: 1 }); if (l > 2) a.push({ p: 'arch', x: 4, z: 5 }); return a; };
const one = (p, x, z, r) => l => [{ p, x, z, r, l }];
// What the next level of something says. l: how many it has now
export const yardText = (id, l) => l && YARD[id].next?.[l - 1] || YARD[id].text;
// after: mountains taken first. job: which work goes faster, 6% a level. next: what the second level brings, then the third.
export const YARD = {
  smoker: { name: 'Roasting pit', text: 'Stews take less food.', next: ['A turning spit and a roof over the coals.'], cost: [{ wood: 14, stone: 16 }, { wood: 70, stone: 80, iron: 8 }], comfort: 1, put: one('smoker', 2, 5) },
  outhouse: { name: 'Outhouse', text: 'A small dignity.', next: ['A proper roof, a stone step and a lantern for the dark.', 'Stone walls and carved gables. Finer than some people’s houses.'], cost: [{ wood: 32, stone: 6 }, { wood: 110, stone: 45, hide: 6 }, { wood: 340, stone: 260, iron: 22 }], comfort: 2, put: one('outhouse', 0, 2, 0) },
  shed: { name: 'Woodshed', text: 'Dry wood, sharp axe.', next: ['Twice the stack.', 'Barrels, and dry kindling all winter.'], cost: [{ wood: 40 }, { wood: 150, stone: 40 }, { wood: 480, stone: 120, iron: 30 }], job: 'work', put: l => [{ p: 'logs', x: 7, z: 3, r: 1 }, ...(l > 1 ? [{ p: 'logs', x: 7, z: 2, r: 1 }] : []), ...(l > 2 ? [{ p: 'barrel', x: 7, z: 4 }] : [])] },
  fence: { name: 'Fence', text: 'So you know where home starts.', next: ['All the way around.', 'A carved gate to walk in under.'], cost: [{ wood: 50 }, { wood: 140, stone: 20 }, { wood: 420, hide: 30, iron: 24 }], comfort: 1, put: l => fence(l) },
  drying: { name: 'Drying rack', text: 'Nothing goes to waste.', next: ['A second frame, twice the hides.', 'A roof, so rain never spoils a hunt.'], cost: [{ wood: 45, hide: 6 }, { wood: 160, hide: 24 }, { wood: 460, hide: 60, iron: 20 }], job: 'hunt', put: one('rack', 3, 5) },
  bench: { name: 'Stonecutter’s bench', text: 'The right wedge for every rock.', next: ['A grinding wheel for the edges.', 'A roof overhead and iron on the wall.'], cost: [{ wood: 40, stone: 40 }, { wood: 130, stone: 150, iron: 10 }, { wood: 400, stone: 440, iron: 40 }], job: 'quarry', put: one('bench', 0, 4) },
  torches: { name: 'Torches', text: 'You can find your way back in the dark.', next: ['One on each side of the path.'], cost: [{ wood: 24, hide: 3 }, { wood: 110, hide: 12, iron: 6 }], comfort: 1, put: l => [{ p: 'torch', x: 2, z: 4 }, ...(l > 1 ? [{ p: 'torch', x: 5, z: 4 }] : [])] },
  wolf: { name: 'Carving of {wolf}', text: 'She keeps watch by the path.', cost: [{ wood: 60, stone: 30 }], comfort: 3, put: one('wolf', 5, 5) },
  well: { name: 'Well', text: 'Cold, clean and close.', next: ['A stone apron, a trough and a slate roof.'], cost: [{ wood: 60, stone: 130 }, { wood: 280, stone: 420, iron: 30 }], comfort: 2, after: 1, put: one('well', 0, 5) },
  garden: { name: 'Herb garden', text: 'Something growing, for a change.', next: ['Taller rows, and a trellis of beans.'], cost: [{ wood: 90, stone: 60 }, { wood: 260, stone: 180 }], comfort: 2, after: 2, put: one('garden', 1, 5) },
  bath: { name: 'Bathing tub', text: 'Your legs will thank you.', next: ['Paving, a stove to heat it and a roof for the snow.'], cost: [{ wood: 300, stone: 260, iron: 20 }, { wood: 700, stone: 620, hide: 40, iron: 70 }], comfort: 4, after: 3, put: one('bath', 0, 3) },
  canoe: { name: 'Birchbark canoe', text: 'For the far side of the lake.', cost: [{ wood: 420, hide: 50, iron: 12 }], comfort: 2, after: 4, put: one('canoe', 7, 1) },
  tower: { name: 'Watchtower', text: 'No one walks up on you again.', cost: [{ wood: 900, stone: 420, iron: 60 }], comfort: 3, after: 6, put: one('tower', 0, 0) },
  beacon: { name: 'Beacon', text: 'Lit, it can be seen from every peak.', cost: [{ wood: 900, stone: 1400, iron: 90 }], comfort: 4, after: 9, put: one('beacon', 7, 0) },
};
export const yardOpen = (id, beaten) => beaten >= (YARD[id].after || 0), yardNew = n => Object.keys(YARD).filter(k => (YARD[k].after || 0) === n && n);
// Carving the beams never ends. It's what a finished house does with a full woodshed.
export const carveCost = n => { const k = 1.14 ** n, r = x => Math.round(x * k / 5) * 5; return { wood: r(180), stone: r(120), hide: r(90), iron: r(15), food: r(90) }; };
export const nextHouse = s => HOUSE[s.house + 1] || null, yardCost = (s, id) => YARD[id].cost[s.yard[id]] || null;
export const walls = s => HOUSE[s.house][3];
export const comfort = s => s.house * 1.5 + Object.entries(YARD).reduce((n, [k, y]) => n + (y.comfort || 0) * s.yard[k], 0) + Math.min(10, s.carved * .5);
export const helps = (s, job) => Object.entries(YARD).reduce((n, [k, y]) => n + (y.job === job ? s.yard[k] * .06 : 0), 0);
export const layout = s => [...HOUSE[s.house][4], ...Object.entries(YARD).flatMap(([k, y]) => s.yard[k] ? y.put(s.yard[k]) : [])];
export const noYard = () => Object.fromEntries(Object.keys(YARD).map(k => [k, 0]));
// Houses built piece by piece in older versions: you keep a house about that size, and every log comes back.
export function fromPieces(raw) { const b = cleanBase(raw), n = rooms(b).length; return { house: !b.length ? 0 : n >= 14 ? 9 : n >= 11 ? 7 : n >= 8 ? 5 : n >= 3 ? 4 : 1, back: refund(b) }; }
export { PIECES };
