// Building your base: choosing a piece, sliding it into place, moving it, taking it down, or raising a whole house from a plan.
import { PIECES, GROUPS, PLANS, CELL, COLS, ROWS, STOREY, AT, at, check, free, remove, refund, comfort, planLeft, place } from './build.js';
import * as G from './game.js';
const SOUND = { stonewall: 'stone', stonefloor: 'stone', slate: 'stone', hearth: 'stone', beacon: 'stone', garden: 'stone', rug: 'soft', bed: 'soft', banner: 'soft', roof: 'soft', loom: 'soft' }, kindOf = p => PIECES[p].kind, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const START = { az: .22, el: .72, dist: 20, x: -1, z: -8.6 };
export class Builder {
  constructor(game) { this.g = game; this.on = false; this.open = false; this.tab = 'frame'; this.pics = {}; this.cam = { ...START }; this.r = 0; this.y = 0; this.tool = ''; this.p = ''; this.queue = []; this.wait = 0; this.touch = new Map(); this.listen(); }
  name(p) { return PIECES[p].name; }
  comfort() { return comfort(this.g.s.base); }
  planCost(id) { return refund(planLeft(this.g.s.base, id)); }
  start(tab) { this.on = true; this.tab = tab || (this.g.s.base.length ? this.tab : 'plans'); this.p = ''; this.tool = ''; this.held = null; this.y = 0; this.cam = { ...START }; this.g.world.grid(true); this.paint(); }
  stop() { if (!this.on) return; this.putBack(); while (this.queue.length) this.raiseOne(true); this.on = false; this.open = false; this.p = ''; this.tool = ''; const W = this.g.world; W.grid(false); W.ghost(null); }
  putBack() { if (this.held) { const b = this.held.was, s = this.g.s; if (free(s.base, b) && !check(s.base, b)) s.base.push(b); else G.stash(s, refund([b])); this.held = null; this.g.save(); this.g.camp(true); } }
  aim() { this.g.world.goalShift = .22; this.g.world.shot({ y: this.y * STOREY + .4, ...this.cam }); }
  // ---------- The screen ----------
  ui() {
    const s = this.g.s, price = c => `<span class="price">${Object.entries(c).map(([k, n]) => `<i class="${s.bag[k] < n ? 'short' : ''}">${this.g.sup[k]}${n}</i>`).join('')}</span>`, tabs = [['plans', 'Plans'], ...Object.entries(GROUPS)];
    const tray = this.tab === 'plans' ? Object.entries(PLANS).map(([k, [n, t, list, after]]) => { const left = planLeft(s.base, k), c = refund(left), shut = G.beatenCount(s) < after; return `<div class="plan ${shut ? 'shut' : ''}"><b>${n}</b><small>${shut ? `Take ${after} ${after === 1 ? 'mountain' : 'mountains'} first` : t}</small>${shut ? '' : !left.length ? '<em>Built</em>' : `${price(c)}<button class="buy" data-a="b" data-v="plan:${k}">${G.canPay(s, c) ? 'Build it' : 'Build what I can'}</button>`}</div>`; }).join('')
      : Object.keys(PIECES).filter(k => PIECES[k].tab === this.tab).map(k => { const P = PIECES[k], ok = G.pieceOpen(s, k); return `<button class="piece ${this.p === k && !this.held ? 'on' : ''} ${ok ? '' : 'shut'}" data-a="b" data-v="p:${k}" aria-pressed="${this.p === k}">${this.pics[k] ? `<img src="${this.pics[k]}" alt="">` : '<u></u>'}<b>${P.name}</b>${ok ? price(P.cost) : `<small>${P.after} ${P.after === 1 ? 'mountain' : 'mountains'}</small>`}</button>`; }).join('');
    const hint = this.queue.length ? 'Raising it…' : this.held ? `Slide the ${PIECES[this.held.b.p].name.toLowerCase()} to its new spot` : this.p ? `Touch the ground and slide. Let go to build.` : this.tool === 'take' ? 'Tap anything to take it down. You get everything back.' : this.tool === 'move' ? 'Tap something to pick it up' : 'Drag to look around. Pinch to zoom.';
    return `<div class="buildtop">${this.g.bagBar()}<button class="lite done" data-a="b" data-v="done">Done</button></div><p class="hint">${hint}</p><section class="buildtools"><button data-a="b" data-v="look" aria-pressed="${!this.p && !this.tool}">Look</button><button data-a="b" data-v="move" aria-pressed="${this.tool === 'move'}">Move</button><button data-a="b" data-v="take" aria-pressed="${this.tool === 'take'}">Take down</button><button data-a="b" data-v="turn" ${this.p && kindOf(this.p) === 'thing' ? '' : 'disabled'}>Turn</button><button data-a="b" data-v="floor" aria-pressed="${!!this.y}">${this.y ? 'Upstairs' : 'Ground'}</button><button data-a="b" data-v="open" aria-pressed="${this.open}">${this.open ? 'Roof off' : 'Roof on'}</button></section>
      <section class="sheet builder"><div class="seg tabs">${tabs.map(([v, t]) => `<button data-a="b" data-v="tab:${v}" aria-pressed="${v === this.tab}">${t}</button>`).join('')}</div><div class="tray">${tray}</div></section>`;
  }
  draw() { const x = document.querySelector('.tray')?.scrollLeft; this.g.render(); const t = document.querySelector('.tray'); if (t && x && this.kept === this.tab) t.scrollLeft = x; this.kept = this.tab; }
  // Small pictures of each piece, made one at a time so nothing stutters
  async paint() { const me = this.job = (this.job || 0) + 1; for (const k of Object.keys(PIECES).filter(k => PIECES[k].tab === this.tab && !this.pics[k])) { await new Promise(r => setTimeout(r, 25)); if (!this.on || me !== this.job) return; this.pics[k] = this.g.world.thumb(k); const u = document.querySelector(`.piece[data-v="p:${k}"] u`); if (u) u.outerHTML = `<img src="${this.pics[k]}" alt="">`; } }
  act(v) {
    const { sfx } = this.g, s = this.g.s, [a, k] = v.split(':'), W = this.g.world; if (this.queue.length && a !== 'done') return;
    if (a === 'done') { this.stop(); sfx.shut(); this.g.camp(true); this.g.render(); this.g.world.goalShift = .27; W.shot({ az: .16, dist: 20, y: 1.5, x: -1, z: -6.6, el: .18 }); return; }
    if (a === 'tab') { this.tab = k; this.paint(); sfx.tap(); }
    if (a === 'p') { if (!G.pieceOpen(s, k)) { sfx.no(); this.g.toast(`Take ${PIECES[k].after} ${PIECES[k].after === 1 ? 'mountain' : 'mountains'} to learn this.`); return; } this.putBack(); this.p = this.p === k ? '' : k; this.tool = ''; if (['roof'].includes(kindOf(k)) && this.open) { this.open = false; this.g.camp(true); } sfx.pick(); }
    if (a === 'look' || a === 'move' || a === 'take') { this.putBack(); this.p = ''; this.tool = a === 'look' ? '' : a; sfx.tap(); }
    if (a === 'turn') { this.r = (this.r + 1) % 4; sfx.slide(); if (this.last) this.show(this.last); }
    if (a === 'floor') { this.y = this.y ? 0 : 1; sfx.tap(); this.aim(); } if (a === 'open') { this.open = !this.open; sfx.lift(); this.g.camp(true); }
    if (a === 'plan') { const [, , , after] = PLANS[k]; if (G.beatenCount(s) < after) return sfx.no(); this.putBack(); this.p = ''; const bag = { ...s.bag }, go = []; for (const b of planLeft(s.base, k)) { const c = PIECES[b.p].cost; if (Object.entries(c).some(([m, n]) => bag[m] < n)) continue; for (const [m, n] of Object.entries(c)) bag[m] -= n; go.push({ ...b }); } if (!go.length) { sfx.no(); this.g.toast('<b>Not enough yet</b>Send your Viking out for supplies.'); return; } this.queue = go; this.wait = .3; this.tool = ''; if (this.open) { this.open = false; } sfx.hammer(); }
    if (!this.p) W.ghost(null); this.draw();
  }
  // ---------- Putting things down ----------
  spot(x, y) {   // the slot under a finger, for the piece in hand
    const p = this.held ? this.held.b.p : this.p, k = kindOf(p), o = this.g.world.pick(x, y, this.y * STOREY + (k === 'roof' ? STOREY : 0)); if (!o) return null; const fx = (o.x - AT[0]) / CELL, fz = (o.z - AT[1]) / CELL, b = { p, x: Math.floor(fx), z: Math.floor(fz) }; if (this.y) b.y = 1;
    if (k === 'wall') { const u = fx - b.x, v = fz - b.z, m = Math.min(u, 1 - u, v, 1 - v); if (m === v) b.e = 0; else if (m === 1 - v) { b.e = 0; b.z++; } else if (m === u) b.e = 1; else { b.e = 1; b.x++; } } else b.r = this.held ? this.held.r ?? this.r : this.r; if (b.x < -1 || b.z < -1 || b.x > COLS + 1 || b.z > ROWS + 1) return null; return b;
  }
  why(b) { const s = this.g.s; if (!free(s.base, b)) return 'Something’s already there.'; const no = check(s.base, b); if (no) return no; if (!this.held && !G.canPay(s, PIECES[b.p].cost)) { const [k, n] = Object.entries(PIECES[b.p].cost).find(([m, c]) => s.bag[m] < c); return `You need ${n - s.bag[k]} more ${this.g.GOOD[k].toLowerCase()}.`; } return ''; }
  show(b) { this.last = b; if (kindOf(b.p) !== 'wall') b.r = this.r; this.g.world.ghost(b, !this.why(b)); }
  drop(b) {
    const s = this.g.s, { sfx } = this.g, no = this.why(b); this.g.world.ghost(null); if (no) { sfx.no(); this.g.toast(no, 1800); return; } if (this.held) this.held = null; else { G.pay(s, PIECES[b.p].cost); G.quest(s, 'build', 1, G.dayOf(this.g.now())); G.claim(s, G.dayOf(this.g.now())); } this.put(b); this.g.save(); this.g.camp(true); this.draw(); this.g.steps(500);
  }
  put(b) { const s = this.g.s, W = this.g.world, [x, z] = place(b); s.base.push(b); this.g.sfx.place(SOUND[b.p] || 'wood'); this.g.buzz(18); W.shake = .16; W.burst(x, (b.y || 0) * STOREY + (kindOf(b.p) === 'roof' ? STOREY + .4 : .3), z, '#d8c09a', 14, 1.6); }
  raiseOne(quiet) { const b = this.queue.shift(), s = this.g.s; if (!b || !free(s.base, b) || check(s.base, b) || !G.pay(s, PIECES[b.p].cost)) return; if (quiet) s.base.push(b); else this.put(b); }
  tick(dt) {
    if (!this.queue.length) return; this.wait -= dt; if (this.wait > 0) return; this.wait = .085; this.raiseOne(); this.g.camp(true); if (this.queue.length) return;
    G.quest(this.g.s, 'build', 2, G.dayOf(this.g.now())); G.claim(this.g.s, G.dayOf(this.g.now())); this.g.save(); this.g.sfx.level(); this.g.world.burst(-1, 3, -7, '#ffc145', 90, 4); this.g.buzz([40, 40, 90]); this.draw(); this.g.steps(1100);
  }
  // Which thing was tapped: a roof if roofs are showing, then furniture, then the closest wall, then the floor
  find(x, y) {
    const B = this.g.s.base, W = this.g.world, Y = this.y, is = (k, a, b, e) => B.findIndex(o => kindOf(o.p) === k && o.x === a && o.z === b && (o.y || 0) === Y && (e == null || o.e === e)), cell = h => { const o = W.pick(x, y, h); return o ? [(o.x - AT[0]) / CELL, (o.z - AT[1]) / CELL] : [-9, -9]; };
    if (!this.open) { const [a, b] = cell((Y + 1) * STOREY + .4), i = is('roof', Math.floor(a), Math.floor(b)); if (i >= 0) return i; } const [a, b] = cell(Y * STOREY + .4), cx = Math.floor(a), cz = Math.floor(b), t = is('thing', cx, cz), u = a - cx, v = b - cz, w = [[v, cx, cz, 0], [1 - v, cx, cz + 1, 0], [u, cx, cz, 1], [1 - u, cx + 1, cz, 1]].sort((p, q) => p[0] - q[0]).map(q => [q[0], is('wall', q[1], q[2], q[3])]).find(q => q[1] >= 0);
    if (w && w[0] < .22) return w[1]; if (t >= 0) return t; if (w && w[0] < .5) return w[1]; return is('floor', cx, cz);
  }
  tap(x, y) {
    if (!this.tool) return; const s = this.g.s, { sfx } = this.g, i = this.find(x, y); if (i < 0) return sfx.no(); const gone = remove(s.base, i), [b, ...fell] = gone;
    if (this.tool === 'move') { this.held = { b: { ...b }, was: b, r: b.r }; this.r = b.r || 0; this.p = b.p; this.tool = ''; if (fell.length) G.stash(s, refund(fell)); sfx.lift(); this.show({ ...b }); } else { G.stash(s, refund(gone)); sfx.tumble(); }
    if (fell.length) this.g.toast(`<b>${fell.length} more came down</b>You got it all back`, 2200); this.g.save(); this.g.camp(true); this.draw();
  }
  // ---------- Fingers ----------
  listen() {
    const T = this.touch, two = () => { const [a, b] = [...T.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }, live = () => this.on && this.g.view() === 'base', C = this.cam;
    addEventListener('pointerdown', e => { if (!live() || e.target.id !== 'world' || this.queue.length) return; T.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.moved = T.size > 1 ? 99 : 0; if (T.size === 2) { this.pinch = two(); this.g.world.ghost(null); this.sliding = false; return; } this.sliding = !!this.p; if (this.p) { const b = this.spot(e.clientX, e.clientY); this.cell = ''; if (b) this.slide(b); } });
    addEventListener('pointermove', e => {
      const t = T.get(e.pointerId); if (!live() || !t) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY; this.moved += Math.abs(dx) + Math.abs(dy);
      if (T.size === 2) { const n = two(), o = this.pinch; this.cam.dist = clamp(this.cam.dist * o.d / Math.max(20, n.d), 7, 34); this.pan(n.x - o.x, n.y - o.y); this.pinch = n; return this.aim(); }
      if (this.sliding) { const b = this.spot(t.x, t.y); if (b) this.slide(b); return; } this.cam.az -= dx * .008; this.cam.el = clamp(this.cam.el + dy * .006, .12, 1.35); this.aim();
    });
    const up = (e, off) => { const t = T.get(e.pointerId); if (!t) return; T.delete(e.pointerId); if (!live()) return; if (this.sliding && !off) { this.sliding = false; if (this.last && this.spot(t.x, t.y)) this.drop(this.last); else this.g.world.ghost(null); return; } this.sliding = false; if (!off && this.moved < 8) this.tap(t.x, t.y); };
    addEventListener('pointerup', e => up(e)); addEventListener('pointercancel', e => up(e, true)); addEventListener('wheel', e => { if (live() && e.target.id === 'world') { this.cam.dist = clamp(this.cam.dist * (1 + e.deltaY * .001), 7, 34); this.aim(); } }, { passive: true });
  }
  pan(dx, dy) { const k = this.cam.dist * .0011, c = Math.cos(this.cam.az), n = Math.sin(this.cam.az); this.cam.x = clamp(this.cam.x - (dx * c + dy * n) * k, AT[0], AT[0] + COLS * CELL); this.cam.z = clamp(this.cam.z - (dy * c - dx * n) * k, AT[1], AT[1] + ROWS * CELL); }
  slide(b) { const k = [b.x, b.z, b.e, b.p].join(); if (k === this.cell) return; if (this.cell) this.g.sfx.tick(); this.cell = k; this.show(b); }
}
