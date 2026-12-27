// The mountains of Banff, from real elevation data. tools/bake-peaks.mjs paints each one from the place you'd stand to see it: Vermilion Lakes for Rundle, the rockpile for the Ten Peaks. Here they get their light, weather and air. The same skylines are inked onto the map.
import * as T from './vendor/three.module.min.js';
import { SKYC, N2, END } from './scenery.js';
import { LINES, FALLS } from './peaks-lines.js';

// pts: the real skyline, from -1 to 1 across and 0 to 1 up. snow: how far down the snow comes. wood: how high the trees climb. tilt: which way the layers lean. All only for the map.
export const PEAKS = {
  tunnel: { pts: LINES.tunnel, sy: 1.12, w: 27, h: 6.2, steps: 0, tilt: .5, snow: 9, wood: .52, rock: '#a79c88', rock2: '#d3c8b2' },
  sulphur: { pts: LINES.sulphur, w: 34, h: 9.2, steps: 0, tilt: .2, snow: 9, wood: .94, rock: '#9b9079', rock2: '#c5b896' },
  norquay: { pts: LINES.norquay, w: 32, h: 10.5, steps: 0, tilt: .3, snow: .66, wood: .44, rock: '#8d96a0', rock2: '#c4cbd2' },
  cascade: { pts: LINES.cascade, w: 36, h: 12, steps: .25, tilt: -.55, snow: .97, wood: .38, rock: '#7f8890', rock2: '#b6bcc0' },
  rundle: { pts: LINES.rundle, w: 46, h: 13, sy: 1.02, sx: .96, steps: .1, tilt: -1.15, snow: .86, wood: .34, rock: '#8a939c', rock2: '#c9ced1' },
  victoria: { pts: LINES.victoria, w: 30, h: 11.5, steps: .3, tilt: .08, snow: .16, wood: 0, rock: '#7c8794', rock2: '#b9c4ce' },
  babel: { pts: LINES.babel, w: 30, h: 12, steps: .4, tilt: .1, snow: 9, wood: .1, rock: '#94866f', rock2: '#cdbd9f' },
  castle: { pts: LINES.castle, w: 38, h: 11.5, steps: .72, tilt: 0, snow: 1.05, wood: .3, rock: '#93836c', rock2: '#cfbd9b' },
  temple: { pts: LINES.temple, w: 34, h: 13, steps: .62, tilt: 0, snow: .62, wood: .24, rock: '#777f86', rock2: '#b3a894' },
  assiniboine: { pts: LINES.assiniboine, sy: 1.05, w: 32, h: 15, steps: .34, tilt: 0, snow: .3, wood: .06, rock: '#6f7a87', rock2: '#a9b4bf' },
};
export const skyline = (k, x) => { const p = PEAKS[k].pts; if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const t = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; } return p.at(-1)[1]; };

// ---------- Behind the scene ----------
const C = c => new T.Color(c), WIDE = 48 * Math.PI / 180, TALL = .32, FAR = 66, BASE = -.86, load = new T.TextureLoader(), kept = new Map();
// Four pictures each: colour, sky or not, which way the rock faces with its morning shadow, then evening shadow with distance and height. The last few mountains stay ready.
export function paint(kind) {
  let k = kept.get(kind); if (k) { kept.delete(kind); kept.set(kind, k); return k; }
  k = { on: 0 }; k.all = Promise.all(['a', 'm', 'b', 'c'].map(async f => { const t = k[f] = await load.loadAsync(`peaks/${kind}-${f}.jpg`); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.userData.keep = 1; return t; })).then(() => { k.on = 1; }, () => { kept.delete(kind); });
  kept.set(kind, k); while (kept.size > 4) { const [id, o] = kept.entries().next().value; kept.delete(id); o.all.then(() => { for (const f of ['a', 'm', 'b', 'c']) o[f]?.dispose(); }); } return k;
}
const VS = 'varying vec2 u;varying float an;attribute float turn;void main(){u=uv;an=turn;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = `varying vec2 u;varying float an;uniform sampler2D ta,tm,tb,tc;uniform vec3 L;uniform float t,on,night,haze,frost,low,warm;${SKYC}${N2}
void main(){if(on<.01)discard;float m=smoothstep(.25,.75,texture2D(tm,u).r)*smoothstep(1.,.86,abs(u.x*2.-1.))*on;if(m<.02)discard;vec3 al=texture2D(ta,u).rgb;al=al*al*(.72+.28*al);vec3 B=texture2D(tb,u).rgb,D=texture2D(tc,u).rgb;vec2 q=B.rg*2.-1.;vec3 N=normalize(vec3(q,sqrt(max(.02,1.-dot(q,q)))));
float km=D.g*16.,fr=frost*smoothstep(.46,.80,N.y+(n2(u*vec2(900.,300.))-.5)*.3)*smoothstep(-.1,.25,D.b+frost*.2);al=mix(al,vec3(.86,.91,.97),fr);
float sh=mix(D.r,B.b,smoothstep(-.35,.35,L.x)),li=max(0.,dot(N,L)),cl=fbm(vec2(an*5.+t*.012,km*.45-t*.004)),dim=mix(.42,1.,smoothstep(.40,.56,cl));
vec3 amb=skyc(vec3(0.,.55,0.))*(.30+.26*N.y)+skyc(vec3(0.,.03,0.))*.12;vec3 c=al*(amb*1.25+sc*li*(.12+.88*sh)*dim*2.05*night*warm);
vec3 air=mix(skyc(vec3(0.,.16,0.)),skyc(vec3(0.,.02,0.)),.45);float z=1.-exp(-km*(.018+haze*.16));z=max(z,low*exp(-D.b*13.)*smoothstep(.6,4.,km));c=mix(c,air,clamp(z,0.,.93));gl_FragColor=vec4(c,m);${END}}`;
// E: the scene. az: which way it stands from the middle of the scene. Returns the group, with ticks for whatever moves on it.
export function mount(E, kind, p, U, key, o = {}) {
  const g = new T.Group(), az = o.az ?? -.36, tick = [], NX = 160, pos = [], uv = [], turn = [], idx = [], size = o.size || 1, pic = paint(kind); g.rotation.y = -az; g.position.y = o.y || 0; E.add(g);
  for (let i = 0; i <= NX; i++) { const x = i / NX * 2 - 1, a = WIDE * (.45 * x + .55 * x ** 3); for (const v of [0, 1]) { pos.push(Math.sin(a) * FAR, BASE + v * TALL * FAR * size, -Math.cos(a) * FAR); uv.push(i / NX, v); turn.push(a); } if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setAttribute('turn', new T.Float32BufferAttribute(turn, 1)); q.setIndex(idx);
  const s = Math.sin(az), c = Math.cos(az), l = new T.Vector3(key.x * c + key.z * s, key.y, -key.x * s + key.z * c).normalize(), un = { ...U, ta: { value: null }, tm: { value: null }, tb: { value: null }, tc: { value: null }, L: { value: l }, on: { value: 0 }, night: { value: p.stars ? .5 : 1 }, haze: { value: o.haze ?? p.haze ?? .1 }, frost: { value: p.frost ? .55 + p.frost * .4 : 0 }, low: { value: p.low ?? .45 }, warm: { value: p.warm || 1 } };
  const m = new T.Mesh(q, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, uniforms: un, vertexShader: VS, fragmentShader: FS })); m.frustumCulled = false; m.renderOrder = -1; g.add(m);
  tick.push((t, dt) => { if (!pic.on) return; if (!un.ta.value) { un.ta.value = pic.a; un.tm.value = pic.m; un.tb.value = pic.b; un.tc.value = pic.c; un.on.value = dt ? .02 : 1; } un.on.value = Math.min(1, un.on.value + dt * 2.5); });
  if (kind === 'cascade' && !p.frost) falls(g, U, FALLS); g.userData.tick = tick; g.userData.ready = pic.all; return g;
}
function falls(g, U, P, haze) { const n = P.length - 1, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, [an, v] = P[i], w = (.06 + .13 * t) / FAR, y = v * FAR + BASE; for (const q of [-w, w]) pos.push(Math.sin(an + q) * (FAR - .5), y, -Math.cos(an + q) * (FAR - .5)); uv.push(0, t, 1, t); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(idx); const m = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float t;${SKYC}${N2}void main(){float a=n2(vec2(v.x*7.,v.y*16.-t*3.2))*.6+n2(vec2(v.x*14.,v.y*34.-t*6.))*.4,e=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x);gl_FragColor=vec4((vec3(.86,.94,1.)+a*.25)*(skyc(vec3(0.,.5,0.))*.5+sc*.4+.1),e*(.5+.5*a));${END}}` })); m.renderOrder = 1; g.add(m); }
