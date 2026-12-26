// Screens, saving and the timer. Open the page with #sandbox for a separate test save with time travel.
{
  const G = Game, app = document.getElementById('app');
  const sandbox = location.hash === '#sandbox';
  const KEY = sandbox ? 'quarry-sandbox' : 'quarry-save';
  let shift = 0;                       // sandbox only: days skipped ahead
  const now = () => Date.now() + shift * 864e5;
  const today = () => G.dayOf(now());

  let s = null, view = 'home', last = null, undo = null, note = '', warmEnd = null, rated = '', tab = 'squat', struck = false, flash = '';

  // ---------- Saving: this browser first, then the person's private cloud copy when there is one ----------
  let cloud = null, writing = false, dirty = false, saved = 'device';
  const readLocal = () => { try { return G.clean(JSON.parse(localStorage.getItem(KEY)), now()); } catch { return null; } };
  function writeLocal() { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
  function save() {
    s.updated = Math.max(Date.now(), s.updated + 1);
    if (!writeLocal() && !cloud) saved = 'none';
    push();
  }
  async function push() {
    if (!cloud) return;
    dirty = true;
    if (writing) return;
    writing = true;
    while (dirty) {
      dirty = false;
      try { await cloud.set(JSON.parse(JSON.stringify(s))); saved = 'cloud'; }
      catch { saved = 'device'; break; }
    }
    writing = false;
  }
  async function connect() {
    if (sandbox || !self.claude?.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const ref = db.doc('data/users/' + id + '/save');
      const snap = await ref.get();
      if (snap.metadata?.fromCache) return;   // not a real answer, so never write over what may be there
      const theirs = snap.exists ? G.clean(snap.data(), now()) : null;
      if (snap.exists && !theirs) return;     // a save this version can't read: leave it alone
      cloud = ref; saved = 'cloud';
      const best = G.newer(s?.ready ? s : null, theirs);
      if (best && best !== s) { s = best; writeLocal(); view = s.play ? 'play' : s.ready ? 'home' : 'setup'; last = undo = null; if (booted) render(); }
      else if (s?.ready) push();
    } catch { /* stay on this device */ }
  }

  // ---------- Small pieces ----------
  const loads = n => n === 1 ? '1 load' : n + ' loads';
  const notches = (have, cost) => `<div class="notch" style="--n:${cost}" role="img" aria-label="${have} of ${cost} loads">${Array.from({ length: cost }, (_, i) => `<i${i < have ? ' class="on"' : ''}></i>`).join('')}</div>`;
  const clock = t => t >= 60 ? Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : String(t);
  const head = (t, back = 'home') => `<div class="top"><h1 tabindex="-1">${t}</h1><button class="link" data-a="${back}">Back</button></div>`;
  const dateOf = d => new Date(d * 864e5).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
  const didName = m => ({ own: 'Own workout', hunt: 'Hunt', boss: 'Boss fight' })[m] || G.MISSIONS[m].name;
  const kitOf = x => !x.loaded ? '' : x.weight ? x.weight.k : s.gear[0] || 'bag';
  const sizeText = w => `${w.two ? 'Two ' : ''}${w.w} ${s.unit} ${w.k}${w.two ? 's' : ''}`;
  const bar = (f, cls = '') => `<div class="track ${cls}"><i style="width:${Math.max(0, Math.min(1, f)) * 100}%"></i></div>`;
  const balance = () => {
    const w = G.week(s, today()), top = Math.max(4, ...Object.values(w));
    return `<div class="bal">${Object.entries(G.PATS).map(([k, n]) => `<span>${n}</span>${bar(w[k] / top)}<b>${w[k]}</b>`).join('')}</div>`;
  };
  const opt = (a, v, on, t) => `<button data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${t}</button>`;
  const cur = () => G.step(s, today());
  // Who the current session is fighting, if anyone.
  const enemy = () => {
    if (s.play.m === 'hunt') { const f = G.foe(s); return { ...f, left: f.hp - s.hunt }; }
    if (s.play.m === 'boss') { const b = G.boss(s); return { ...b, left: b.hp - s.wound }; }
    return null;
  };
  const bgOf = m => G.MISSIONS[m]?.bg || G.REALMS[G.realm(s)].bg;
  const hits = n => n === 1 ? '1 hit left' : n + ' hits left';

  // ---------- Screens ----------
  const screens = {
    setup: () => `<div class="${s.ready ? '' : 'work'}">${s.ready ? '' : Art.stage({ bg: 'quarry', act: 'leap', foe: 'varg', label: 'A hooded wanderer leaps at a giant wolf' })}</div><div class="pad">
        ${s.ready ? head('Your setup') : `<div><h1 tabindex="-1">Ridge Saga</h1><p>${G.REALMS[0].intro}</p></div><p class="soft">Every set you finish is a hit. Train to gain Power. Bosses only fall when you have enough.</p>`}
        <h2>What do you have?</h2><div class="opts">${['dumbbell', 'kettlebell'].map(k => {
          const on = s.gear.includes(k), mine = s.weights[s.unit][k], all = [...new Set([...G.SIZES[s.unit][k], ...mine])].sort((a, b) => a - b);
          return opt('gear', k, on, k === 'dumbbell' ? 'Dumbbells' : 'Kettlebells') + (on ? `<fieldset class="sizes"><legend>Which sizes? Tap every one you own (${s.unit}).</legend>
            <div class="chips">${all.map(w => `<button data-a="size" data-v="${k}:${w}" aria-pressed="${mine.includes(w)}" aria-label="${w} ${s.unit} ${k}">${w}</button>`).join('')}</div>
            <div class="add"><input id="add-${k}" type="number" inputmode="decimal" min="1" max="200" step="0.5" placeholder="Other size" aria-label="Other ${k} size in ${s.unit}"><button data-a="addsize" data-v="${k}">Add</button></div>
            ${k === 'dumbbell' ? opt('pair', '', s.pair, 'I have two of each') : opt('swings', '', s.swings, 'I already know how to do kettlebell swings')}</fieldset>` : '');
        }).join('')}</div>
        ${s.gear.length ? `<div class="row unit">${opt('unit', 'lb', s.unit === 'lb', 'Pounds')}${opt('unit', 'kg', s.unit === 'kg', 'Kilograms')}</div><p class="soft">Each exercise starts light and remembers what you choose.</p>` : '<p class="soft">Nothing? That works. You’ll get bodyweight and backpack versions.</p>'}
        <h2>Your Viking</h2><div class="looks"><svg viewBox="-40 -128 80 134" aria-hidden="true"><g data-demo="walk"></g></svg><div class="opts">
          <div class="chips tunics">${['Copper', 'Fjord blue', 'Heather', 'Gold'].map((n, i) => `<button data-a="tunic" data-v="${i}" aria-pressed="${s.look.color === i}" aria-label="${n} tunic" style="background:${Figure.TUNICS[i][0]}"></button>`).join('')}</div>${opt('beard', '', s.look.beard, 'Braided beard')}</div></div>
        <p class="soft">If you have an injury or a health condition, check with a professional before starting. Stop anything that hurts.</p>
        <button class="go" data-a="ready">${s.ready ? 'Save' : 'Step ashore'}</button></div>`,

    home() {
      const d = today(), c = G.craft(s.total), left = G.leftToday(s, d), p = G.power(s), b = G.boss(s), ready = p >= b.need, r = G.REALMS[G.realm(s)], away = s.last != null && d - s.last > 4;
      const due = G.runeDue(s), foe = G.foe(s), bless = G.blessing(s, d), picks = G.choices(s, d);
      const card = m => {
        const hunt = m === 'hunt', t = G.twist(s, m), x = G.MISSIONS[m];
        return `<div class="pick${hunt ? ' hunt' : ''}"><button class="main" data-a="play" data-v="${m}">${hunt ? Art.portrait(foe.id) : ''}<span><b>${hunt ? 'Hunt: ' + foe.name : x.name}</b>
          <span class="soft">${hunt ? (s.hunt ? 'Wounded. ' : '') + hits(foe.hp - s.hunt) : x.lift ? G.preview(s, m, d).join(', ') : 'Walk or easy jog'}</span>${t ? `<span class="twist">${t}</span>` : ''}</span></button><button class="mini" data-a="mini" data-v="${m}" aria-label="${hunt ? foe.name : x.name}, two-minute version">Just 2 min</button></div>`;
      };
      return `<div class="work">${Art.camp({ realm: G.realm(s), bg: r.bg, place: r.name, boss: b.id, bossName: b.name, clear: p / b.need, act: left > 0 ? 'hammer' : 'cheer', kills: Object.values(s.kills).reduce((x, y) => x + y, 0) })}
          <div class="tag">${r.name}</div></div>
        <div class="pad">${note ? `<p class="twist" role="status">${note}</p>` : ''}${away ? '<p>Good to see you. Everything is right where you left it.</p>' : ''}
        ${due ? `<section class="note"><h2>A rune is waiting</h2><p>Choose the one that suits how you live.</p><button class="go" data-a="runes">Choose your rune</button></section>` : ''}
        <section class="power"><div class="top"><h1 tabindex="-1">${p} Power</h1><span class="soft">${G.rank(p)}</span></div>
          ${bar(p / b.need, ready ? 'full' : '')}<p>${ready ? `<b>${b.name}</b> can be beaten now. ${s.wound ? 'It is still wounded: ' + hits(b.hp - s.wound) + '.' : b.line}` : `<b>${b.name}</b> falls at ${b.need}. ${b.need - p} to go.`}</p>
          ${ready && left > 0 ? `<button class="go" data-a="play" data-v="boss">Fight ${b.name.replace(/^The /, 'the ')}</button>` : ready ? '<p class="soft">Rest tonight. Fight tomorrow.</p>' : ''}</section>
        <section class="bench">${Art.item(c.id, c.have / c.cost)}<div class="meta"><h2>${c.name}</h2>${notches(c.have, c.cost)}<p>${c.cost - c.have === 1 ? 'One load left' : loads(c.cost - c.have) + ' left'}. <span class="gain">+${c.power} Power</span></p><p class="soft">${c.next}</p></div></section>
        ${s.gear.length && !G.sizes(s).length ? '<div class="note"><b>Which weights do you have?</b><p>Add your sizes and each move will suggest one.</p><button class="alt" data-a="setup">Add my weights</button></div>' : ''}
        ${left > 0 ? `<p>${G.isRested(s, d) ? '<span class="twist">You’re rested, so your first round pays extra.</span> ' : ''}Today’s blessing: <b>${G.PATS[bless]}</b> sets give double Power.</p>
          <div class="picks">${picks.map(card).join('')}</div>
          <div class="row three"><button class="alt" data-a="bored">I’m bored</button>${picks.includes('trail') ? '' : '<button class="alt" data-a="play" data-v="trail">Walk instead</button>'}<button class="alt" data-a="claim">Already did it</button></div>`
        : `<section class="note"><h2>The forge is hot</h2><p>That’s a full day. Your muscles grow while you rest, and so does the pile of loot. Come back next time.</p></section>`}
        <div class="row"><button class="link" data-a="saga">Saga</button><button class="link" data-a="hall">Exercises</button><button class="link" data-a="log">Camp log</button><button class="link" data-a="setup">Setup</button></div></div>`;
    },

    warm: () => `<div class="work">${Art.stage({ bg: bgOf(s.play.m), act: 'scout', label: 'Your character walks to the fight' })}</div><div class="pad fill"><div class="move"><h1 tabindex="-1">Warm up first</h1>
        <div class="count"><div class="big" id="count">${warmEnd ? clock(remain(warmEnd)) : '1:00'}</div></div>
        <p>March in place. Circle your arms. A few slow squats and hip hinges with no weight.</p><p class="soft">One minute now makes the first set feel much better.</p></div>
        <div class="picks">${warmEnd ? '<button class="go" data-a="warmdone">I’m warm</button>' : '<button class="go" data-a="warmgo">Start</button><button class="alt" data-a="warmdone">I’m already warm</button>'}<button class="link" data-a="stop">Not now</button></div></div>`,

    play() {
      const p = s.play, x = cur(), n = G.steps(p), tw = G.twist(s, p.m), w = x.weight, e = enemy(), running = p.end != null, sides = x.side ? ' each side' : '';
      const blessed = x.pat && x.pat === G.blessing(s, today());
      return `<div class="work">${Art.stage({ bg: bgOf(p.m), act: x.act, foe: e?.id, struck, heap: Math.min(4, 1 + p.banked), label: 'Your character: ' + x.story })}
          ${e ? `<div class="hp"><b>${e.name}</b><span>${hits(e.left)}</span>${bar(e.left / e.hp, 'blood')}</div>` : ''}${flash ? `<div class="flash" role="status">${flash}</div>` : ''}
          <div class="tag">${x.story}</div><div class="dots" role="img" aria-label="Move ${p.i + 1} of ${n}">${Array.from({ length: n }, (_, i) => `<i${i <= p.i ? ' class="on"' : ''}></i>`).join('')}</div></div>
        <div class="pad fill"><div class="move"><div class="movebar">${Art.demo({ id: x.id, label: x.name, kit: kitOf(x), pair: w?.two })}<div><h1 tabindex="-1">${x.name}</h1>
          <div class="count"><div class="big" id="count">${x.secs ? clock(running ? remain(p.end) : x.secs) : x.n}</div><p class="soft">${x.secs ? (x.secs >= 60 ? 'minutes' : 'seconds') + sides : 'reps' + sides + (x.twice ? ', twice' : '')}</p></div></div></div>
          ${w ? `<div class="stepper wt"><button data-a="wt" data-v="-1" aria-label="Lighter"${w.i ? '' : ' disabled'}>−</button><b aria-live="polite">${sizeText(w)}</b><button data-a="wt" data-v="1" aria-label="Heavier"${w.i < w.last ? '' : ' disabled'}>+</button></div>` : ''}
          <p>${x.how}</p>${blessed ? '<p class="twist">Blessed today: double Power.</p>' : ''}${tw ? `<p class="twist">${tw}</p>` : ''}
          <div class="row mid">${x.canEase ? `<button class="link" data-a="ease" data-v="${x.id}">${s.easy[x.id] ? 'Regular version' : 'Make it easier'}</button>` : ''}${x.options > 1 ? '<button class="link" data-a="swapmove">Swap this move</button>' : ''}</div></div>
        <div class="picks">${x.secs && !running ? `<button class="go" data-a="start">Start</button><button class="alt" data-a="done">Done without the timer</button>` : `<button class="go" data-a="done">Done</button>`}
          <div class="row"><button class="link" data-a="hurt">That hurt</button>${p.m === 'boss' ? '' : '<button class="link" data-a="swap">I’m bored</button>'}<button class="link" data-a="stop">Stop here</button></div></div></div>`;
    },

    hurt: () => `<div class="pad"><h1 tabindex="-1">Stop that move.</h1><p>Good call saying so. You won’t see that kind of move again today, and everything you’ve earned is safe.</p>
      <p class="soft">If the pain is sharp, or it sticks around, end here and get it checked.</p>
      <button class="go" data-a="end">End here, keep everything</button><button class="alt" data-a="gentle">Try something gentler</button></div>`,

    reward() {
      const r = last, c = r.made || G.craft(s.total), left = G.leftToday(s, today()), full = !!r.made, more = left > 0 && s.play;
      const loaded = s.gear.length && (r.ids || []).some(id => G.move(s, id).loaded), slain = (r.slain || []).map(id => G.FOES[id].name.replace('The ', ''));
      return `<div class="work short">${Art.stage({ bg: bgOf(r.m), act: 'cheer', heap: Math.min(4, r.count || r.gain), x: 120, label: 'Your character celebrates beside a loaded cart' })}</div>
        <div class="pad reward ${full ? '' : 'tight'}">${Art.item(c.id, full ? 1 : c.have / c.cost)}
        <h1 tabindex="-1">${full ? c.name + ', finished' : slain.length ? slain.join(' and ') + ' slain' : 'Round won'}</h1>
        <p class="gains"><b>+${loads(r.gain + r.bonus)}</b><b>+${(r.power || 0) + (full ? r.made.power : 0)} Power</b></p>
        ${full ? `<p>${c.done}</p>` : `${notches(c.have, c.cost)}<p>${c.name}: ${loads(c.cost - c.have)} to go</p>`}
        ${r.rank ? `<p class="twist">New rank: ${r.rank}</p>` : ''}${r.rested ? '<p class="twist">Rest paid off with extra loot.</p>' : ''}
        ${r.ready ? `<p class="twist">You are strong enough for ${G.boss(s).name} now.</p>` : ''}
        ${r.find ? `<div class="note"><b>From the saga</b><p>${r.find}</p></div>` : ''}
        ${loaded ? rated ? `<p class="twist" role="status">${rated}</p>` : `<div class="rate"><p>How were the weights?</p><div class="row">${[[-1, 'Too heavy'], [0, 'Right'], [1, 'Too light']].map(([v, l]) => `<button class="alt" data-a="rate" data-v="${v}">${l}</button>`).join('')}</div></div>` : ''}
        ${more ? `<p class="soft">Catch your breath first. A minute is good.</p><button class="go" data-a="again">One more round</button>` : left > 0 ? '' : '<p class="soft">That’s a full day. The forge is hot. Come back next time.</p>'}
        <button class="${more ? 'alt' : 'go'}" data-a="end">That’s it for today</button>
        ${undo ? '<button class="link" data-a="undo">Undo that</button>' : ''}</div>`;
    },

    victory() {
      const b = last.won, next = s.beat <= 2 ? G.REALMS[s.beat] : null;
      return `<div class="work">${Art.stage({ bg: G.REALMS[Math.min(2, s.beat - 1)].bg, act: 'cheer', x: 110, heap: 4, label: 'Your character celebrates' })}<div class="fallen">${Art.portrait(b.id)}</div></div>
        <div class="pad"><h1 tabindex="-1">${b.name} has fallen.</h1><p>${b.win}</p><p class="gains left"><b>+${loads(last.gain + last.bonus)}</b><b>+${last.power} Power</b></p>
        ${last.made ? `<p class="twist">And you finished the ${last.made.name}: +${last.made.power} Power.</p>` : ''}
        ${next ? `<section class="note"><h2>${next.name}</h2><p>${next.intro}</p><p class="twist">New monsters, new work, and new exercises.</p></section>` : s.beat === 3 ? '<section class="note"><h2>The Long Hunt</h2><p>The oath is kept, and the first saga is done. Word travels, though. Older, stronger things have heard your name.</p></section>' : ''}
        <button class="go" data-a="${G.runeDue(s) ? 'runes' : 'end'}">${G.runeDue(s) ? 'Choose your rune' : 'Back to camp'}</button></div>`;
    },

    runes() {
      const due = G.runeDue(s);
      return `<div class="pad"><h1 tabindex="-1">Choose one rune</h1><p class="soft">It lasts for the whole saga. Pick for your real life, not your best week.</p>
        ${(due || []).map(id => `<button class="rune" data-a="rune" data-v="${id}">${Art.item('rune', 1)}<span><b>${G.RUNES[id].name}</b>${G.RUNES[id].text}</span></button>`).join('')}</div>`;
    },

    feel: () => `<div class="pad"><h1 tabindex="-1">How did that feel?</h1><p class="soft">For the playtest. Honest is more useful than nice.</p>
      <div class="opts">${['Fun', 'Fine', 'A chore'].map(f => `<button data-a="feel" data-v="${f}">${f}</button>`).join('')}</div>
      <label for="quick">Anything bug you, or any ideas?</label><textarea id="quick" class="small" placeholder="Saved to your Camp log"></textarea>
      <button class="link" data-a="feel" data-v="">Skip</button><h2>Your last 7 days</h2>${balance()}<p class="soft">Sets per movement. Your next session starts with whatever is behind.</p></div>`,

    claim() {
      const left = G.leftToday(s, today());
      return `<div class="pad">${head('Nice. It counts.')}<p>Roughly how much did you do? About five minutes is one round.</p>
        <div class="opts">${Array.from({ length: left }, (_, i) => `<button data-a="own" data-v="${i + 1}">${i ? i + 1 + ' rounds' : '1 round'}${i + 1 === left && left === G.CAP ? ', a full session' : ''}</button>`).join('')}</div></div>`;
    },

    saga() {
      const made = G.owned(s), first = made.slice(0, G.GEAR.length);
      return `<div class="pad">${head('Your saga')}<p>${G.rank(G.power(s))}, with ${G.power(s)} Power.</p>
        <div class="stats">${Object.entries(G.ATTRS).map(([k, n]) => `<div><b>${s.pow[k]}</b><span>${n}</span></div>`).join('')}<div><b>${made.reduce((n, g) => n + g.power, 0)}</b><span>Gear</span></div></div>
        <p class="soft">Might grows from pushing, pulling, and arms. Legs from squats, hinges, and walks. Grit from carries and core. Fame from kills and rest.</p>
        <h2>Gear</h2><div class="grid">${G.GEAR.map((g, i) => `<div class="${i < first.length ? '' : 'dim'}">${Art.item(g.id, i < first.length ? 1 : 0)}<span>${i <= first.length ? g.name : 'Unknown'}</span></div>`).join('')}</div>
        ${s.runes.length ? `<h2>Runes</h2>${s.runes.map(r => `<p><b>${G.RUNES[r].name}.</b> ${G.RUNES[r].text}</p>`).join('')}` : ''}
        <h2>Monsters</h2><div class="grid">${Object.entries(G.FOES).map(([id, f]) => `<div class="${s.kills[id] ? '' : 'dim'}">${Art.portrait(id, s.kills[id] ? '' : 'shade')}<span>${s.kills[id] ? `${f.name} ×${s.kills[id]}` : 'Unknown'}</span></div>`).join('')}</div>
        <h2>Bosses</h2><div class="grid">${G.BOSSES.map((b, i) => `<div class="${i < s.beat ? '' : 'dim'}">${Art.portrait(b.id, i < s.beat ? '' : 'shade')}<span>${i <= s.beat ? b.name : 'Unknown'}</span></div>`).join('')}</div>
        ${s.finds ? `<h2>The story so far</h2><ol class="finds">${G.SAGA.slice(0, s.finds).map(f => `<li>${f}</li>`).join('')}</ol>` : ''}</div>`;
    },

    hall() {
      const ids = Object.keys(G.MOVES).filter(id => G.MOVES[id].pat === tab && (id !== 'swing' || s.gear.includes('kettlebell')));
      return `<div class="pad">${head('Exercises')}<div class="tabs" role="group" aria-label="Movement">${Object.entries(G.PATS).map(([k, n]) => `<button data-a="tab" data-v="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>
        ${ids.map(id => { const x = G.move(s, id), h = s.hist[id], open = G.isOpen(s, id), off = s.ban.includes(id); return `<section class="ex${off || !open ? ' off' : ''}">${Art.demo({ id, label: x.name, kit: kitOf(x), pair: x.weight?.two })}<div><h2>${x.name}</h2><p>${x.how}</p>
          <p class="soft">${h ? `${h.sets} ${h.sets === 1 ? 'set' : 'sets'} done${h.best ? `, heaviest ${h.best} ${h.unit}` : ''}` : open ? 'Not done yet' : 'Joins in a later realm'}</p>
          ${open ? `<button class="link" data-a="ban" data-v="${id}">${off ? 'Bring it back' : 'Leave this one out'}</button>` : `<button class="link" data-a="${id === 'swing' ? 'swings' : 'learn'}" data-v="${id}">${id === 'swing' ? 'I know how to do these' : 'Add it now'}</button>`}</div></section>`; }).join('')}</div>`;
    },

    log() {
      const days = [...s.log].reverse(), where = { cloud: 'Saved privately to your Claude account, so it follows you between devices.', device: 'Saved in this browser only.', none: 'This browser is blocking saves, so progress will be lost when you close the page.' }[saved];
      return `<div class="pad">${head('Camp log')}<h2>Your last 7 days</h2>${balance()}<p class="soft">Sets per movement.</p>
        <h2>Notes for the next version</h2><label for="notes" class="soft">Write anything here as you go. It’s included when you copy.</label><textarea id="notes" placeholder="What was fun? What dragged? What did you want to happen?"></textarea>
        <button class="go" data-a="copy">Copy notes and history</button><div id="copied" role="status"></div>
        <h2>Days</h2>${days.length ? `<ul class="log">${days.map(e => `<li><b>${dateOf(e.day)}</b><span>${e.loads ? (e.loads === 1 ? '1 round' : e.loads + ' rounds') : 'Visited'}</span><small>${[e.did.map(didName).join(', '), e.feel, e.rested && 'Rested', e.bored && `Bored ×${e.bored}`, e.hurt && `Hurt ×${e.hurt}`, `Opened ×${e.opens}`].filter(Boolean).join(' · ')}</small></li>`).join('')}</ul>` : '<p class="soft">Nothing yet.</p>'}
        <p class="soft">${sandbox ? 'Sandbox save, separate from your real game.' : where}</p><div class="row"><button class="link" data-a="reset">Start over</button><claude-share></claude-share></div></div>`;
    },

    reset: () => `<div class="pad"><h1 tabindex="-1">Start over?</h1><p>This erases your saga, your gear, and your notes. It can’t be undone.</p>
      <button class="go" data-a="log">Keep my saga</button><button class="alt" data-a="wipe">Erase everything</button></div>`,
  };

  let shown = '';
  function render() {
    const strip = sandbox ? '<div class="sand"><b>Sandbox</b><button data-a="nextday">Skip a day</button><button data-a="give">+4 loads</button><button data-a="strong">+20 Power</button></div>' : '';
    Object.assign(Figure.look, { color: s.look.color, beard: s.look.beard, cloak: G.has(s, 'cloak'), helm: G.has(s, 'helm'), weapon: G.has(s, 'hammer') ? 'warhammer' : G.has(s, 'axe') ? 'axe' : 'club' });
    app.innerHTML = strip + screens[view]();
    const box = document.getElementById('notes');
    if (box) box.value = s.notes;
    Figure.mount(app);
    if (view !== shown || view === 'play') { if (view !== shown) scrollTo(0, 0); if (shown) app.querySelector('h1')?.focus({ preventScroll: true }); }
    shown = view; struck = false; flash = '';
  }
  const go = v => { view = v; note = ''; render(); };

  // ---------- Timer: based on the end time, so it stays right if the phone sleeps or the page reloads ----------
  const remain = end => Math.max(0, Math.ceil((end - Date.now()) / 1000));
  let audio = null, wake = null;
  function arm() {
    try { audio ||= new (self.AudioContext || self.webkitAudioContext)(); audio.resume(); } catch { /* silent timer */ }
    navigator.wakeLock?.request('screen').then(w => { wake = w; }, () => {});
  }
  function ring() {
    navigator.vibrate?.([120, 80, 120]);
    wake?.release().catch(() => {}); wake = null;
    if (!audio) return;
    for (const [f, t] of [[523, 0], [784, .18]]) {
      const o = audio.createOscillator(), g = audio.createGain(), a = audio.currentTime + t;
      o.frequency.value = f; g.gain.setValueAtTime(.2, a); g.gain.exponentialRampToValueAtTime(.001, a + .35);
      o.connect(g).connect(audio.destination); o.start(a); o.stop(a + .36);
    }
  }
  let rung = null;
  setInterval(() => {
    const end = view === 'play' ? s?.play?.end : view === 'warm' ? warmEnd : null, el = document.getElementById('count');
    if (end == null || !el) return;
    const r = remain(end), t = clock(r);
    if (el.textContent !== t) el.textContent = t;
    if (r === 0 && rung !== end) { rung = end; ring(); }
  }, 250);

  // ---------- Actions ----------
  function begin(m, mini) {
    G.begin(s, m, mini, today()); save();
    const cold = !mini && m !== 'trail' && s.warmDay !== today();
    warmEnd = null; go(cold ? 'warm' : 'play');
  }
  function finish() {
    const did = G.entry(s, today()).loads > 0 || G.entry(s, today()).did.length;
    s.play = null; undo = null;
    if (did) { s.spin++; s.turn++; s.tw = 0; }
    save(); go(did ? 'feel' : 'home');
  }
  function addNote(text) {
    const t = text.trim();
    if (t) s.notes = (s.notes ? s.notes + '\n' : '') + dateOf(today()) + ': ' + t.slice(0, 1000);
  }

  const act = {
    home: () => go('home'), log: () => go('log'), setup: () => go('setup'), claim: () => go('claim'), reset: () => go('reset'), saga: () => go('saga'), hall: () => go('hall'), runes: () => go('runes'),
    gear(v) { s.gear = s.gear.includes(v) ? s.gear.filter(g => g !== v) : [...s.gear, v]; save(); render(); },
    size(v) { const [k, w] = v.split(':'), a = s.weights[s.unit][k], n = +w; s.weights[s.unit][k] = a.includes(n) ? a.filter(x => x !== n) : [...a, n].sort((x, y) => x - y); save(); render(); },
    addsize(k) { const n = Math.round(document.getElementById('add-' + k).value * 10) / 10, a = s.weights[s.unit][k]; if (G.okSize(n) && !a.includes(n) && a.length < 30) { a.push(n); a.sort((x, y) => x - y); save(); render(); } },
    unit(v) { s.unit = v; save(); render(); }, pair() { s.pair = !s.pair; save(); render(); }, swings() { s.swings = !s.swings; save(); render(); },
    tunic(v) { s.look.color = +v; save(); render(); }, beard() { s.look.beard = !s.look.beard; save(); render(); },
    ready() { if (!s.ready) { s.ready = true; G.entry(s, today()).opens++; } save(); go('home'); },
    tab(v) { tab = v; render(); },
    ban(v) { s.ban = s.ban.includes(v) ? s.ban.filter(x => x !== v) : [...s.ban, v]; save(); render(); },
    learn(v) { s.learn.push(v); save(); render(); },
    play: v => begin(v, false), mini: v => begin(v, true),
    bored() { G.bored(s, today()); save(); render(); },
    swap() {
      G.bored(s, today());
      const { mini, banked } = s.play, all = ['hunt', ...G.jobs(s), 'trail'].filter(m => m !== s.play.m);
      G.begin(s, all[s.spin % all.length], mini, today()); s.play.banked = banked; save(); go('play');
    },
    swapmove() { s.play.sw++; s.play.end = null; save(); render(); },
    wt(v) { G.nudge(s, cur().id, +v); save(); render(); },
    rate(v) { G.rate(s, last.ids, +v); rated = +v > 0 ? 'Next time goes up a notch.' : +v < 0 ? 'Next time eases off a notch.' : 'Good. Keeping those.'; undo = null; save(); render(); },
    warmgo() { arm(); warmEnd = Date.now() + 60000; render(); },
    warmdone() { s.warmDay = today(); warmEnd = null; save(); go('play'); },
    start() { arm(); s.play.end = Date.now() + cur().secs * 1000; save(); render(); },
    done() {
      const p = s.play, before = JSON.stringify(s), was = G.bossReady(s), set = G.doSet(s, today());
      p.end = null; struck = set.hit > 0;
      flash = set.slain ? `${set.slain.name} slain! +${set.gain} Power` : `+${set.gain} Power`;
      if (!set.won && p.i + 1 < G.steps(p)) { p.i++; save(); go('play'); return; }
      p.i = 0; p.banked++; p.r++;
      const kind = p.m, got = { ids: p.did, slain: p.slain, power: p.gain, m: p.m, count: p.banked, won: set.won };
      p.did = []; p.slain = []; p.gain = 0; undo = before; rated = '';
      last = Object.assign(G.bank(s, today(), 1, kind) || { gain: 0, bonus: 0 }, got);
      if (last.rested) last.power += 2;
      last.ready = !was && G.bossReady(s);
      if (set.won) { s.play = null; undo = null; }
      save(); go(set.won ? 'victory' : 'reward');
    },
    again() { undo = null; s.play.mini = false; s.play.i = 0; save(); go('play'); },
    ease(v) { s.easy[v] = !s.easy[v]; s.play.end = null; save(); render(); },
    hurt() {
      const id = cur().id, d = today();
      if (s.skip.day !== d) s.skip = { day: d, ids: [] };
      s.skip.ids.push(id); s.play.end = null; G.entry(s, d).hurt++; save(); go('hurt');
    },
    // If even the gentle swap hurt, don't offer it again.
    gentle() { s.skip.ids.includes('march') ? finish() : go('play'); },
    stop: finish, end: finish,
    undo() { s = JSON.parse(undo); undo = null; if (s.play) s.play.end = null; save(); go(s.play ? 'play' : 'home'); },
    rune(v) { if (G.runeDue(s)?.includes(v)) s.runes.push(v); save(); go('home'); note = G.RUNES[v].name + ' is yours.'; render(); },
    feel(v) { addNote(document.getElementById('quick').value); if (v) G.entry(s, today()).feel = v; save(); go('home'); },
    own(v) {
      undo = JSON.stringify(s); s.play = null; rated = '';
      const r = G.bank(s, today(), +v, 'own');
      last = r && { ...r, power: 4 * r.gain + (r.rested ? 2 : 0) }; save(); go(last ? 'reward' : 'home');
    },
    wipe() { s = G.fresh(Date.now(), s.resets + 1); last = undo = null; save(); go('setup'); },
    async copy() {
      const made = G.owned(s).map(g => g.name), text = ['Ridge Saga playtest', `Power ${G.power(s)} (${G.rank(G.power(s))}). Bosses beaten: ${s.beat}. Gear: ${made.join(', ') || 'none'}.`,
        `Left out: ${s.ban.map(id => G.MOVES[id].name).join(', ') || 'nothing'}. Made easier: ${Object.keys(s.easy).filter(id => s.easy[id]).map(id => G.MOVES[id].name).join(', ') || 'nothing'}.`, '', 'NOTES', s.notes || '(none)', '', 'DAYS',
        ...s.log.map(e => `${dateOf(e.day)}: ${e.loads} rounds; ${e.did.map(didName).join(', ') || 'no session'}; felt ${e.feel || 'not said'}; rested ${e.rested ? 'yes' : 'no'}; bored ${e.bored}; hurt ${e.hurt}; opened ${e.opens}`),
        '', 'EXERCISES', ...Object.entries(s.hist).map(([id, h]) => `${G.MOVES[id].name}: ${h.sets} sets${h.best ? `, heaviest ${h.best} ${h.unit}` : ''}`)].join('\n');
      const out = document.getElementById('copied');
      try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude.'; }
      catch { out.innerHTML = '<label for="all">Select and copy this:</label><textarea id="all" readonly></textarea>'; out.lastChild.value = text; out.lastChild.select(); }
    },
    nextday() { shift++; G.entry(s, today()).opens++; s.play = null; undo = null; save(); go('home'); },
    give() { s.total += 4; s.play = null; undo = null; save(); go('home'); },
    strong() { s.pow.fame += 20; s.play = null; undo = null; save(); go('home'); },
  };
  app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b.dataset.v); });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id?.startsWith('add-')) act.addsize(e.target.id.slice(4)); });
  let typing = 0;
  app.addEventListener('input', e => { if (e.target.id !== 'notes') return; s.notes = e.target.value.slice(0, 6000); writeLocal(); clearTimeout(typing); typing = setTimeout(save, 800); });

  // Coming back to a page left open counts as a visit, and refreshes what "today" means.
  let hidden = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hidden = Date.now(); return; }
    if (!s?.ready || Date.now() - hidden < 60000) return;
    G.entry(s, today()).opens++; save();
    if (view === 'home') render();
  });
  addEventListener('hashchange', () => location.reload());

  // ---------- Start ----------
  let booted = false;
  (async () => {
    s = readLocal();
    const link = connect();
    if (!s?.ready) await Promise.race([link, new Promise(r => setTimeout(r, 10000))]); // new device: look for an existing camp first
    s ||= G.fresh(Date.now());
    if (s.ready) { G.entry(s, today()).opens++; save(); }
    view = !s.ready ? 'setup' : s.play ? 'play' : 'home';
    booted = true;
    render();
  })();
}
