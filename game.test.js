// Run with: node game.test.js
import assert from 'node:assert'; import * as G from './game.js'; import { MOVES, ANIM } from './moves.js';
const r = G.rng(5), H = 36e5;
for (const [id, m] of Object.entries(MOVES)) { assert.ok(m.anim, id); assert.ok(m.n || m.s, id); for (const u of [0, .2, .5, .9]) { const p = m.anim(u); assert.ok(p.hip.every(Number.isFinite) && p.hl.slice(0, 3).every(Number.isFinite), id); } }
const mk = () => { const s = G.fresh(0); s.made = true; s.kinds = ['dumbbell', 'kettlebell']; s.weights.lb = { dumbbell: [10, 20, 30], kettlebell: [26] }; s.pair = true; s.swings = true; return s; };
for (const min of [5, 15, 25]) { const p = G.plan(mk(), min, 10, r); console.log(min, 'min:', p.sets.length, 'sets,', Math.round(p.secs / 60 * 10) / 10, 'min', p.sets.join(' ')); assert.ok(p.secs < min * 60 * 1.25 && p.sets.length >= 3); }
// play for weeks
for (const [name, days, min] of [['easy   2x5 ', [0, 3], 5], ['usual  3x15', [0, 2, 4], 15], ['keen   4x15', [0, 1, 3, 5], 15], ['fierce 6x25', [0, 1, 2, 3, 4, 5], 25]]) {
  const s = mk(), won = []; let hit = 0, first = '';
  for (let d = 0; d < 56; d++) { const now = d * 24 * H + 18 * H; if (d % 7 === 6) { G.walkEnd(s, 15, d, now); continue; } if (!days.includes(d % 7)) continue; const p = G.plan(s, min, d, r), pats = []; let boss = G.bossOpen(s), foe = boss ? G.bossOf(s) : G.foeAt(s), hp = foe.hp - (boss ? s.wound : 0);
    p.sets.forEach((id, i) => { const m = MOVES[id], n = G.target(s, id) * (m.side ? 2 : 1); let ups = 0; for (let k = 0; k < n; k++) ups += G.gain(s, G.repGain(s, id, k, n, { now, min, done: i, twist: {}, tired: G.setsToday(s, d) >= 26 })).ups.length; if (d === 0 && i === 0) first = `first set levels: ${ups}`; pats.push(G.logSet(s, id, d, now)); if (i === 2 && r() < .3) G.rate(s, id, 1); hp -= 3.3; if (boss) s.wound += 3.3; if (hp <= 0) { G.slay(s, foe, boss); if (boss) won.push(d + 1); boss = G.bossOpen(s); foe = boss ? G.bossOf(s) : G.foeAt(s); hp = foe.hp; } });
    G.markTrained(s, pats, now); const c = G.chest(s, {}, r).find(c => c.item); if (c) { G.take(s, c); const it = G.ITEMS[c.item], w = s.worn[it.slot]; if (!w || G.ITEMS[w].r < it.r) s.worn[it.slot] = c.item; }
    if (d < 7 && d === days[0]) console.log(name, 'day 1: level', G.level(s), 'power', G.power(s), first, 'arms', G.size(s.mus.arms).toFixed(2), 'legs', G.size(s.mus.legs).toFixed(2)); if (d === 13 || (d > 13 && !s._t)) { s._t = 1; console.log(name, '2 wks: level', G.level(s), 'power', G.power(s), 'size', G.size(s.mus.back).toFixed(2), 'items', s.items.length); } }
  const wk = G.weekSets(s, 55); console.log(name, 'bosses on days', won.join(' '), '| 8 wks: level', G.level(s), 'size', G.size(s.mus.back).toFixed(2), 'coins', s.coins, JSON.stringify(wk));
}
assert.deepEqual(G.clean(JSON.parse(JSON.stringify(mk())), 1).weights, mk().weights);
const bad = G.clean({ v: 3, xp: '<b>', items: ['constructor', 'gold'], worn: { helm: 'club', weapon: '__proto__' }, days: [{ d: 'x' }, null], name: { a: 1 }, perks: ['toString'], camp: { fire: 99 }, quests: { day: 1, ids: ['nope'] } }, 1); assert.equal(bad.xp, 0); assert.ok(bad.items.includes('gold')); assert.equal(bad.worn.helm, undefined); assert.equal(bad.name, ''); assert.equal(bad.camp.fire, 2); assert.equal(bad.days.length, 0);
const old = G.clean({ v: 1, gear: ['dumbbell'], weights: { lb: { dumbbell: [15] } }, pow: { might: 20, legs: 10, grit: 5 }, total: 6, notes: 'hi' }, 1); assert.equal(old.weights.lb.dumbbell[0], 15); assert.ok(G.level(old) > 1); assert.equal(old.notes, 'hi'); assert.equal(old.made, false);
assert.equal(G.clean('x', 1), null); console.log('all good,', Object.keys(MOVES).length, 'exercises,', Object.keys(G.ITEMS).length, 'items');
