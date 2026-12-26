// Every sound is made here, live: war drums that follow your reps, hits, chimes and a voice that counts.
let ctx = null, out, music, noiseBuf; const on = { sound: true, music: true, voice: true, buzz: true };
export const audio = on;
export function wake() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const c = ctx.createDynamicsCompressor(); c.connect(ctx.destination); out = ctx.createGain(); out.gain.value = .8; out.connect(c); music = ctx.createGain(); music.gain.value = .5; music.connect(c); noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state !== 'running') ctx.resume();
}
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(f, d, v = .2, type = 'sine', to = f, when = 0, bus = out) { if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); env(g, t, .006, d, v); o.connect(g).connect(bus); o.start(t); o.stop(t + d + .1); }
function hiss(d, v, f, q = 1, when = 0, type = 'bandpass', bus = out) { if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + when, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, .004, d, v); s.connect(b).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + d + .1); }
const scale = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19, 20, 22, 24], note = i => 220 * 2 ** (scale[Math.min(scale.length - 1, i)] / 12);
export const sfx = new Proxy({
  tap: () => tone(520, .06, .08, 'triangle', 700),
  rep: i => { tone(note(i), .28, .2, 'triangle'); tone(note(i) * 2, .2, .06); },
  last: () => { [0, .07, .14].forEach((w, i) => tone(note(7 + i * 2), .4, .18, 'triangle', undefined, w)); },
  ready: () => tone(330, .13, .16, 'square', 330), go: () => tone(660, .35, .18, 'square', 660),
  swing: () => hiss(.22, .25, 900, .7), hit: () => { tone(150, .25, .6, 'sine', 42); hiss(.14, .4, 1800, .6); }, crit: () => { tone(190, .4, .8, 'sine', 36); hiss(.3, .5, 2600, .5); tone(1320, .5, .13, 'triangle', 880); },
  kill: () => { tone(110, .9, .6, 'sawtooth', 32); hiss(.7, .3, 500, .5); }, roar: () => { tone(95, .9, .35, 'sawtooth', 52); hiss(.8, .3, 380, .9); },
  howl: () => { for (const [f, w, v] of [[1, 0, .16], [1.006, .05, .1], [1.5, .9, .05]]) { tone(290 * f, .9, v, 'sine', 470 * f, w); tone(470 * f, 2.2, v, 'sine', 395 * f, w + .75); } },
  parry: () => { tone(1750, .3, .16, 'triangle', 1300); tone(2640, .22, .09, 'sine', 2200); hiss(.09, .35, 4200, .8); }, broke: () => { tone(160, .7, .7, 'sine', 40); hiss(.5, .5, 1500, .5); [0, .06, .12].forEach(w => tone(2100 - w * 4000, .25, .1, 'triangle', 900, w)); }, dodge: () => hiss(.2, .22, 1400, .5), heart: () => { tone(62, .16, .8, 'sine', 44); tone(56, .2, .6, 'sine', 38, .2); },
  level: () => [0, 3, 5, 7, 10].forEach((n, i) => { tone(note(n), .7, .16, 'triangle', undefined, i * .09); tone(note(n) / 2, .7, .1, 'sine', undefined, i * .09); }),
  chest: () => { hiss(.4, .16, 700, 2); [0, 4, 7, 9, 12].forEach((n, i) => tone(note(n), .9, .11, 'sine', undefined, .3 + i * .07)); }, coin: () => { tone(988, .1, .1, 'square'); tone(1319, .3, .1, 'square', undefined, .07); }, equip: () => { hiss(.1, .25, 3000, 2); tone(240, .15, .2, 'triangle', 180); }, step: () => hiss(.07, .1, 300, 1),
}, { get: (o, k) => (...a) => { if (on.sound) o[k]?.(...a); } });
const drum = (f, v, w = 0) => { tone(f, .34, v, 'sine', f * .42, w, music); hiss(.05, v * .3, 1100, 1, w, 'bandpass', music); };
// One bar of drums. heat 0..1 adds more hits as a set goes on.
export function beat(heat = 0, len = 2.4) { if (!on.music) return; const s = len / 8; drum(82, .55); drum(82, .35, s * 3); drum(110, .4, s * 4); if (heat > .25) { drum(140, .22, s * 6); drum(140, .18, s * 7); } if (heat > .6) { drum(170, .16, s * 2); drum(170, .16, s * 5); tone(55, len * .9, .1, 'sawtooth', 55, 0, music); } }
let voice; const pick = () => { const v = speechSynthesis.getVoices().filter(x => x.lang.startsWith('en')); voice = v.find(x => /Daniel|Arthur|Google UK English Male|Aaron/.test(x.name)) || v[0]; };
export function say(text, cut = true) { if (!on.voice || !('speechSynthesis' in window)) return; try { if (cut) speechSynthesis.cancel(); if (!voice) pick(); const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = 1.12; u.pitch = .85; speechSynthesis.speak(u); } catch { /* no voice on this device */ } }
export const hush = () => { try { speechSynthesis.cancel(); } catch { /* fine */ } };
export const buzz = p => { if (on.buzz) navigator.vibrate?.(p); };

// Slow chords under the story. n picks the chord, -1 fades everything out.
let held = []; const CH = [[0, 7, 14, 15], [3, 10, 15, 19], [8, 12, 15, 20], [-2, 5, 10, 13], [-4, 3, 8, 11], [0, 7, 12, 15], [-4, 3, 8, 15]];
export function pad(n) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; for (const g of held) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.0001, t, .6); } held = []; if (n < 0 || !on.music) return;
  CH[n % CH.length].forEach((k, i) => { const f = 110 * 2 ** (k / 12); for (const d of [-3, 4]) { const o = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d * (1 + i * .5); l.type = 'lowpass'; l.frequency.setValueAtTime(260, t); l.frequency.linearRampToValueAtTime(620, t + 6); g.gain.setValueAtTime(.0001, t); g.gain.setTargetAtTime(.055 / (1 + i * .3), t + .1, 1.1); o.connect(l).connect(g).connect(music); o.start(t); o.stop(t + 16); held.push(g); } });
}
// A short brass climb for the training montage and for getting back up.
function brass(f, d, w, v = .13) { if (!ctx || ctx.state !== 'running' || !on.music) return; const t = ctx.currentTime + w; for (const dt of [-5, 5]) { const o = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; l.type = 'lowpass'; l.frequency.setValueAtTime(300, t); l.frequency.exponentialRampToValueAtTime(2300, t + .07); l.frequency.exponentialRampToValueAtTime(850, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .035); g.gain.setTargetAtTime(.0001, t + d * .75, .07); o.connect(l).connect(g).connect(music); o.start(t); o.stop(t + d + .5); } }
export function anthem(beats = 5, step = .84) { const M = [[0, 7], [3, 10], [5, 12], [8, 15], [10, 17], [12, 19]]; for (let b = 0; b < beats; b++) { const w = b * step, c = M[Math.min(b, 5)]; drum(82, .7, w); drum(110, .4, w + step / 2); drum(140, .3, w + step * .75); brass(220 * 2 ** (c[0] / 12), step * .45, w); brass(220 * 2 ** (c[0] / 12), step * .2, w + step * .5, .09); brass(220 * 2 ** (c[1] / 12), step * .3, w + step * .7, .11); } const e = beats * step; for (const k of [0, 7, 12, 16]) brass(220 * 2 ** (k / 12), 1.5, e, .1); drum(70, .9, e); }
