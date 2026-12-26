// Run with: node prototype/game.test.js
const assert = require('node:assert'), G = require('./game.js');
const mk = () => ({ ...G.fresh(0), ready: true });

// Plays whole rounds the way the page does.
function round(s, d, m) {
  if (!s.play || s.play.m !== m) G.begin(s, m, false, d);
  let won = null;
  for (let i = 0; i < G.steps(s.play); i++) { s.play.i = i; won = G.doSet(s, d).won; if (won) break; }
  s.play.i = 0; s.play.r++;
  G.bank(s, d, 1, m);
  if (won) s.play = null;
  return won;
}
function simulate(days, rounds, length) {
  const s = mk(), beaten = []; let d = 100;
  for (; d < 100 + length; d++) {
    if (!days.includes((d - 100) % 7)) continue;
    const m = G.bossReady(s) ? 'boss' : G.choices(s, d)[0];
    for (let k = 0; k < rounds; k++) { const w = round(s, d, G.bossReady(s) ? 'boss' : m === 'boss' ? 'hunt' : m); if (w) { beaten.push(`${w.id} day ${d - 99}`); const due = G.runeDue(s); if (due) s.runes.push(due[0]); } }
    s.play = null; s.turn++; s.spin++;
  }
  return { s, beaten };
}
for (const [name, days, rounds] of [['strong', [0, 1, 3, 5], 3], ['decent', [0, 2, 4], 3], ['rough', [0, 3], 2], ['max', [0, 1, 2, 3, 4, 5], 4]]) {
  const a = simulate(days, rounds, 14), b = simulate(days, rounds, 35);
  console.log(name.padEnd(7), 'after 14 days: power', G.power(a.s), 'gear', G.craft(a.s.total).i, '|', b.beaten.slice(0, 5).join(', '));
}

// Balance: two rounds of anything cover all seven patterns, arms twice
for (const m of [...Object.keys(G.MISSIONS).filter(m => G.MISSIONS[m].lift), 'hunt', 'boss']) {
  const s = mk(); round(s, 100, m); round(s, 100, m);
  assert.deepEqual(G.week(s, 100), { squat: 1, hinge: 1, push: 1, pull: 1, arms: 2, carry: 1, core: 1 }, m);
}
// One round a day still balances out
let s = mk(); for (let d = 100; d < 106; d++) { round(s, d, 'hunt'); s.play = null; s.turn++; }
assert.deepEqual(G.week(s, 105), { squat: 3, hinge: 3, push: 3, pull: 3, arms: 6, carry: 3, core: 3 });

// Every slot's moves exist and share a pattern; every move has a picture-worthy definition
for (const [k, l] of Object.entries(G.SLOTS)) for (const [, id] of l) { assert(G.MOVES[id], id); assert.equal(G.MOVES[id].pat, G.MOVES[l[0][1]].pat); assert(G.MOVES[id].n || G.MOVES[id].secs); if (G.MOVES[id].bell && id !== 'swing') assert(G.MOVES[id].bare, id); }

// Daily cap, rest bonus, and choices are always two different things
s = mk(); G.bank(s, 100, 3, 'hunt'); assert.equal(G.bank(s, 100, 3, 'hunt').gain, 1); assert.equal(G.bank(s, 100, 1, 'hunt'), null);
assert.equal(G.bank(s, 101, 1, 'trail').rested, false); assert.equal(G.bank(s, 103, 1, 'trail').rested, true);
for (let beat = 0; beat < 5; beat++) for (let spin = 0; spin < 12; spin++) for (const lastLift of [null, 9]) { const c = G.choices({ ...mk(), beat, spin, lastLift }, 10); assert.notEqual(c[0], c[1]); }

// Bosses are locked until there is enough Power, and wounds are kept between days
s = mk(); assert.equal(G.bossReady(s), false); s.pow.might = 45; assert.equal(G.bossReady(s), true);
round(s, 100, 'boss'); s.play = null; assert.equal(s.wound, 4); assert.equal(round(s, 104, 'boss').id, 'keeper'); assert.equal(s.beat, 1); assert.equal(s.wound, 0); assert.deepEqual(G.runeDue(s), ['rest', 'hunter']);

// Swap, ban and learn
s = mk(); s.gear = ['dumbbell']; G.begin(s, 'hunt', false, 100); const a = G.step(s, 100).id; s.play.sw = 1; assert.notEqual(G.step(s, 100).id, a);
s.ban = ['squat', 'airsquat']; assert.deepEqual(G.pool(s, 'squat'), ['split']); s.learn = ['lunge']; assert.deepEqual(G.pool(s, 'squat'), ['split', 'lunge']);
s.ban = ['curl', 'hammercurl']; assert.equal(G.pool(s, 'bi').length, 2);
// After pain, that pattern becomes marching for the day
s.skip = { day: 100, ids: ['split'] }; s.play.sw = 0; assert.equal(G.step(s, 100).id, 'march'); assert.notEqual(G.step(s, 101).id, 'march');

// Weights
s = mk(); s.gear = ['dumbbell', 'kettlebell']; s.weights.lb = { dumbbell: [10, 20, 30], kettlebell: [26] }; s.pair = true; s.pick.carry = 'dumbbell:20:lb';
assert.equal(G.weight(s, 'ohp').w, 10); G.rate(s, ['carry'], 1); assert.equal(G.weight(s, 'carry').w, 30); G.rate(s, ['carry'], 0); assert.equal(G.weight(s, 'carry').w, 30);
s.pick.curl = 'dumbbell:30:lb'; G.rate(s, ['curl'], 1); assert.equal(G.move(s, 'curl').n, 12); G.rate(s, ['curl'], -1); assert.equal(G.move(s, 'curl').n, 10);

// Saves: round trip, older saves, and junk
G.begin(s, 'hunt', false, 100); G.doSet(s, 100); s.notes = 'hi <b>'; s.reps = { curl: 1 };
assert.deepEqual(G.clean(JSON.parse(JSON.stringify(s)), 0), s);
const old = G.clean({ v: 1, ready: true, gear: ['dumbbell'], total: 5, finds: 2, log: [{ day: 5, loads: 2, did: ['copper'], pats: { hinge: 2, push: 1 } }], play: { m: 'copper', i: 2, banked: 0 } }, 0);
assert.equal(old.total, 5); assert.equal(old.pow.legs, 2); assert.equal(old.pow.might, 1); assert.equal(old.play, null); assert.equal(G.craft(old.total).id, 'shield');
const bad = G.clean({ v: 1, era: 2, total: '<b>', runes: ['constructor'], kills: { varg: '<i>' }, log: [{ feel: '<img>', did: ['toString'] }], play: { m: '__proto__' } }, 0);
assert.equal(bad.total, 0); assert.deepEqual(bad.runes, []); assert.equal(bad.kills.varg, 0); assert.equal(bad.play, null); assert.deepEqual(bad.log[0].did, []);
console.log('ok', Object.keys(G.MOVES).length - 2, 'exercises');
