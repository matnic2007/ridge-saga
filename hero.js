// One character: body, face, hair, gear, and a skeleton that is posed by saying where hands and feet go.
import * as T from './vendor/three.module.min.js';
import { carve, noise } from './body.js';
import { BONES, GROUPS, HERO, TEX, shape, skin, fitted, clothe, headFrame, patch, scalp } from './people.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
export const SKINS = ['#f3c9a5', '#e0a77c', '#c98a5e', '#a5683f', '#7c4a2d', '#553020'];
export const HAIRS = ['#23170f', '#5a3319', '#9a4a1c', '#c9853a', '#e9c987', '#b9bec4', '#3f6d8c', '#7d2b3a'];
export const DYES = ['#8c3b2e', '#2f5673', '#3f5f43', '#c08a34', '#5a3f63', '#3a3f47', '#d8cfbd', '#6b4a2f'];
export const LOOKS = {
  hair: ['Shaved', 'Short', 'Swept', 'Mohawk', 'Long', 'Topknot', 'Braids', 'Ponytail'],
  beard: ['None', 'Short', 'Full', 'Long', 'Braided', 'Moustache'],
  face: ['Square', 'Lean', 'Round', 'Hawk'], paint: ['None', 'Eye band', 'Claw', 'Chin stripes', 'Half face'],
};

const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// ---------- Materials with a glow that lights up whichever muscles are working ----------
const GL = `attribute vec4 mg;attribute vec3 mh;attribute vec4 ex;attribute float hr;varying float vHr;uniform float uGlow[8];varying float vGl;varying vec4 vEx;`, GLV = `#include <begin_vertex>
vGl=clamp(mg.x*uGlow[0]+mg.y*uGlow[1]+mg.z*uGlow[2]+mg.w*uGlow[3]+mh.x*uGlow[4]+mh.y*uGlow[5]+mh.z*uGlow[6],0.,1.);vEx=ex;vHr=hr;`;
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bumpy(vec3 n,float h,float k){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*k;return normalize(abs(d)*n-g);}`;
function dressed(m, glow, k, key, frag, uni = {}, pars = '') {   // adds the muscle glow and a painted-on surface to a normal material
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni, { uGlow: glow }); s.vertexShader = GL + '\n' + s.vertexShader.replace('#include <begin_vertex>', GLV);
    s.fragmentShader = 'varying float vGl;varying vec4 vEx;\n' + pars + '\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n').replace('void main() {', NOISE + '\nvoid main() {').replace('#include <map_fragment>', frag.color || '#include <map_fragment>').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (frag.rough || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (frag.normal || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.36,.08)*vGl*' + k.toFixed(2) + ';' + (frag.glow || ''));
  }; m.customProgramCacheKey = () => key + k; return m;
}
const C = c => new T.Color(c), AVG = [C('#e5b292'), C('#d7af93')];
function skinMat(color, frame, glow, o, face) {
  return dressed(new T.MeshStandardMaterial({ color, map: TEX['skin' + frame], roughness: .58, ...o }), glow, .6, 'skin', { color: `
vec3 tx=texture2D(map,vMapUv).rgb/uAvg;float tl=dot(tx,vec3(.3,.5,.2));diffuseColor.rgb*=mix(vec3(tl),tx,uKeep);
diffuseColor.rgb*=1.-vEx.w*.9;vec3 q=vEx.xyz;float ax=abs(q.x),fr=smoothstep(.0,.05,q.z),gr=n3(q*420.)*.5+n3(q*90.)*.5;
float sc=smoothstep(.12,.95,vHr+(n3(vec3(q.x*260.,q.y*70.,q.z*110.))-.5)*.7*(1.-vHr));diffuseColor.rgb=mix(diffuseColor.rgb,uHair*(.3+.45*gr),sc*.75);
float jaw=smoothstep(.108-ax*.1,.085-ax*.1,q.y-max(0.,ax-.045)*1.2)*smoothstep(-.03,-.005,q.y)*smoothstep(-.012,.02,q.z)*(1.-smoothstep(.0,.012,.0165-length(vec2(ax*.6,q.y-.0665))));diffuseColor.rgb=mix(diffuseColor.rgb,uHair*(.35+.5*gr),jaw*uBeard*.8);
float pm=0.;if(uPaint==1)pm=smoothstep(.021,.016,abs(q.y-.134+ax*.06))*fr;else if(uPaint==2){for(int i=0;i<3;i++){float d=abs(q.x-.030-float(i)*.013-(q.y-.1)*.22);pm=max(pm,smoothstep(.0042,.0028,d));}pm*=smoothstep(.055,.066,q.y)*smoothstep(.168,.15,q.y)*fr;}else if(uPaint==3){float d=min(ax,abs(ax-.0125));pm=smoothstep(.0038,.0024,d)*smoothstep(.058,.052,q.y)*fr;}else if(uPaint==4)pm=smoothstep(-.001,.002,q.x+.002*sin(q.y*160.))*smoothstep(-.01,.03,q.z)*smoothstep(.02,.04,q.y)*smoothstep(.225,.19,q.y);
pm*=smoothstep(.22,.5,gr);diffuseColor.rgb=mix(diffuseColor.rgb,uPaintC,pm*.88);float ck=0.;if(uCrackOn>.5){vec3 w=q*7.+1.6*n3(q*11.);float a=abs(n3(w)-.5),b=abs(n3(w*2.1+9.)-.5);ck=max(smoothstep(.03,.0,a),smoothstep(.028,.0,b)*.7)*smoothstep(.42,.62,n3(q*3.+4.));diffuseColor.rgb*=1.-.6*smoothstep(.12,.0,min(a,b*1.4));}`, rough: 'roughnessFactor=mix(roughnessFactor,.95,pm);roughnessFactor-=.1*(1.-tl);', normal: 'normal=bumpy(normal,tl*.0011,1.);', glow: 'totalEmissiveRadiance+=uCrack*ck*2.6;' },
    { uAvg: { value: AVG[frame] }, uKeep: { value: face.keep }, uPaint: { value: face.paint }, uPaintC: { value: C(face.paintC) }, uHair: { value: C(face.hair) }, uBeard: { value: face.beard }, uCrack: { value: C(face.crack || '#000') }, uCrackOn: { value: face.crack ? 1 : 0 } }, 'varying float vHr;uniform vec3 uAvg,uPaintC,uHair,uCrack;uniform float uKeep,uBeard,uCrackOn;uniform int uPaint;');
}
// kind: 0 linen and wool, 1 leather, 2 ringmail, 3 plate
function clothMat(color, kind, glow, trim = '', o = {}) {
  const m = new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: [.95, .62, .5, .34][kind], metalness: [0, 0, .7, .85][kind], ...o }); m.defines = { ...m.defines, USE_UV: '' };
  return dressed(m, glow, .13, 'cloth' + kind, { color: `
vec3 r=vEx.yzw;float e=vEx.x,big=n3(r*9.),fine=n3(vec3(vUv*vec2(420.,900.),1.)),hh=0.;
${['float th=fine*.6+n3(vec3(vUv*vec2(1100.,260.),4.))*.4;diffuseColor.rgb*=.78+.24*big+.18*th;hh=th*.0011;', 'float cr=n3(vec3(vUv*90.,2.)),wr=n3(vec3(vUv*340.,7.));diffuseColor.rgb*=.62+.5*big*cr+.28*wr;hh=wr*.0009+cr*.0018;', 'vec2 g=vUv*vec2(120.,150.);float odd=mod(floor(g.y),2.);g.x+=odd*.5;vec2 c=fract(g)-.5;float ring=smoothstep(.2,.06,abs(length(c*vec2(1.,.8))-.34));diffuseColor.rgb*=.16+1.05*ring*(.7+.5*big);hh=ring*.0026;', 'float sc=n3(vec3(vUv*vec2(60.,700.),3.));diffuseColor.rgb*=.75+.25*sc+.15*big;hh=sc*.0003;'][kind]}
float band=0.;if(uTrimOn>0.5&&e>0.&&e<.034){float z=abs(fract(vUv.x*38.)-.5)*2.,y=e/.034;band=1.;float pat=step(abs(y-.5-(z-.5)*.55),.13)+step(.88,y)+step(y,.1);diffuseColor.rgb=mix(uTrim*.45,uTrim*1.15,clamp(pat,0.,1.))*(.7+.4*fine);hh+=pat*.0012;}
diffuseColor.rgb*=e<0.?.45:1.;diffuseColor.rgb*=smoothstep(-.004,.006,e)*.25+.75;`, normal: 'normal=bumpy(normal,hh,1.);', rough: kind === 2 ? 'roughnessFactor=mix(.9,.38,ring);' : '' }, { uTrim: { value: C(trim || '#000') }, uTrimOn: { value: trim ? 1 : 0 } }, 'uniform vec3 uTrim;uniform float uTrimOn;');
}
// Fur: the same shape drawn many times, each layer a little further out and a little emptier.
export function furMat(color, glow, freq = 210, o = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: 1, ...o }); return dressed(m, glow || { value: new Array(8).fill(0) }, .1, 'fur' + freq, { color: `
float ly=vEx.x;vec3 w=vEx.yzw*${freq.toFixed(1)};w+=1.4*(n3(w*.13)-.5);vec3 ci=floor(w);float best=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=ci+vec3(x,y,z);vec3 j=vec3(h3(c),h3(c+7.3),h3(c+3.1));float d=length(w-c-j);best=max(best,(.45+.55*h3(c+1.7))*(1.-d*.85));}
if(ly>0.02&&best<ly*.62+.12)discard;float cl=n3(vEx.yzw*22.);diffuseColor.rgb*=(.28+.95*ly)*(.65+.7*cl);` });
}
export function fur(g, len = .03, layers = 9, droop = .5) {
  const p = g.attributes.position, n = g.attributes.normal, c = p.count, out = new T.BufferGeometry(), names = ['skinIndex', 'skinWeight', 'mg', 'mh', 'color'].filter(k => g.attributes[k]), P = new Float32Array(c * 3 * layers), Q = new Float32Array(c * 3 * layers), E = new Float32Array(c * 4 * layers), idx = [];
  for (let l = 0; l < layers; l++) { const k = l / (layers - 1); for (let i = 0; i < c; i++) { const o = l * c + i, x = p.getX(i), y = p.getY(i), z = p.getZ(i), L = len * (.65 + .7 * noise(x * 24 + 9, y * 24 + 9, z * 24 + 9)) * k; P[o * 3] = x + n.getX(i) * L; P[o * 3 + 1] = y + n.getY(i) * L - droop * L * k; P[o * 3 + 2] = z + n.getZ(i) * L; Q[o * 3] = n.getX(i); Q[o * 3 + 1] = n.getY(i); Q[o * 3 + 2] = n.getZ(i); E.set([k, x, y, z], o * 4); } for (const i of g.index.array) idx.push(i + l * c); }
  out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(Q, 3)); out.setAttribute('ex', new T.BufferAttribute(E, 4)); for (const k of ['mg', 'mh']) if (!g.attributes[k]) out.setAttribute(k, new T.BufferAttribute(new Float32Array(c * layers * (k === 'mg' ? 4 : 3)), k === 'mg' ? 4 : 3));
  for (const k of names) { const a = g.attributes[k], A = new a.array.constructor(a.array.length * layers); for (let l = 0; l < layers; l++) A.set(a.array, l * a.array.length); out.setAttribute(k, new T.BufferAttribute(A, a.itemSize)); } out.setIndex(new T.BufferAttribute(Uint32Array.from(idx), 1)); return out;
}
// A small sheet of tapered hairs: red is brightness, green is how solid. Four clumps side by side.
TEX.strands = (() => { const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), rnd = seeded(77); x.fillStyle = '#600000'; x.fillRect(0, 0, W, H); for (let q = 0; q < 4; q++) for (let i = 0; i < 34; i++) { const x0 = q * 64 + 10 + rnd() * 44, len = H * (.55 + .43 * rnd()), drift = (q * 64 + 32 - x0) * (.25 + .5 * rnd()) + (rnd() - .5) * 10, w = 2.6 + rnd() * 2.4, l = Math.round(60 + 120 * rnd()); x.fillStyle = `rgb(${l},255,0)`; x.beginPath(); x.moveTo(x0 - w, 0); x.quadraticCurveTo(x0 - w * .8 + drift * .3, len * .6, x0 + drift, len); x.quadraticCurveTo(x0 + w * .8 + drift * .3, len * .6, x0 + w, 0); x.fill(); } const t = new T.CanvasTexture(c); t.anisotropy = 4; t.userData.keep = 1; return t; })();
const LUM = {}; const lum = n => LUM[n] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.drawImage(TEX[n].image, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let s = 0, k = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 128) { s += d[i]; k++; } return Math.max(.03, s / k / 255); })();
function hairMat(color, tex, soft = .42, o = {}) {
  const { sharp, dim, ...rest } = o, m = new T.MeshStandardMaterial({ color, map: TEX[tex], roughness: .6, side: T.DoubleSide, alphaToCoverage: true, ...rest }), u = { uLum: { value: lum(tex) * (dim ?? 1) }, uCut: { value: soft }, uSharp: { value: sharp ?? (tex === 'strands' ? 1 : 2.4) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = 'uniform float uLum,uCut,uSharp;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);float aw=max(fwidth(tx.g),.06);diffuseColor.a=clamp((tx.g-uCut)/aw+.5,0.,1.);if(diffuseColor.a<.02)discard;float bl=texture2D(map,vMapUv,3.5).r,l=clamp((bl+(tx.r-bl)*uSharp)/uLum,.05,2.);diffuseColor.rgb*=.22+.8*l;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);{vec3 vd=normalize(vViewPosition);normal=normalize(normal+vd*max(0.,.3-dot(normal,vd)));}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(.9-.14*l,.58,.95);').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular*=.22*min(l,1.5);reflectedLight.indirectSpecular*=.4;'); }; m.customProgramCacheKey = () => 'hair'; return m;
}
const SOLID = {}; const solid = (n, u, v) => { const d = SOLID[n] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(TEX[n].image, 0, 0, 128, 128); return x.getImageData(0, 0, 128, 128).data; })(), X = Math.min(127, Math.max(0, Math.floor(u * 128))), Y = Math.min(127, Math.max(0, Math.floor((1 - v) * 128))); return d[(Y * 128 + X) * 4 + 1] > 120; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const steel = (c = '#aebac4') => new T.MeshStandardMaterial({ color: c, roughness: .34, metalness: .85 });
const wood = (c = '#6b452a') => new T.MeshStandardMaterial({ color: c, roughness: .85 });

// ---------- Hair and beards: thin cards of strands planted on the skin ----------
const HAIR = [null, 'short02', 'short04', null, 'long01', 'short04', 'braid01', 'ponytail01'];
// plant(tris, n, card): card(point, normal, random) gives { dir, len, w, bend, keep }
function plant(tris, n, card, seed = 7) {
  const r = seeded(seed), area = [], P = [], Nr = [], UV = [], idx = []; let sum = 0; for (const [a, b, c] of tris) { sum += b.clone().sub(a).cross(c.clone().sub(a)).length(); area.push(sum); }
  for (let q = 0; q < n && tris.length; q++) {
    const t = r() * sum, [a, b, c] = tris[area.findIndex(v => v >= t)], nr = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const p = a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v), k = card(p, nr, r); if (!k) continue;
    const side = V().crossVectors(k.dir, nr).normalize(); if (side.lengthSq() < .5) side.set(1, 0, 0); side.applyAxisAngle(nr, (r() - .5) * .5); const S = k.s || 3, u0 = Math.floor(r() * 4) / 4, du = .25, o = P.length / 3, at = p.clone().addScaledVector(nr, .0005), d = nr.clone().multiplyScalar(k.lift ?? .6).add(k.dir).normalize();
    for (let s = 0; s <= S; s++) { const f = s / S, w = k.w * .5 * (s ? 1 : k.root ?? 1); P.push(at.x - side.x * w, at.y - side.y * w, at.z - side.z * w, at.x + side.x * w, at.y + side.y * w, at.z + side.z * w); const m = nr.clone().lerp(d, .2); Nr.push(m.x, m.y, m.z, m.x, m.y, m.z); const vv = 1 - f; UV.push(u0, vv, u0 + du, vv); at.addScaledVector(d, k.len / S); d.add(k.bend.clone().multiplyScalar(1 / S)).normalize(); if (s < S) { const i = o + s * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(idx); return g;
}
const jaw = c => { const a = Math.abs(c.x); return c.z > -.005 && c.y > -.012 && c.y < .098 + Math.max(0, a - .045) * 1.1 - Math.max(0, .03 - a) * .1 && Math.hypot(c.x * .62, c.y - .0665) > .0155 && !(c.y > .078 && a < .012 && c.z > .1) && !(c.y > .062 && a > .03 && a < .055 && c.y > .072); };
const lipTop = c => Math.abs(c.x) < .036 && c.y > .072 && c.y < .092 && c.z > .06, cheek = c => .098 + Math.max(0, Math.abs(c.x) - .045) * 1.1 - c.y;
function beard(B, id) {
  const len = [0, .014, .034, .075, .05, .03][id], out = [];
  if (id !== 5) out.push(plant(patch(B, jaw), [0, 4600, 3600, 3000, 3000][id], (p, n, r) => {
    const top = cheek(p), thin = Math.max(0, Math.min(1, top / .026)); if (r() > .25 + .9 * thin) return null;   // sparser and shorter up the cheek
    const mid = 1 - Math.min(1, Math.abs(p.x) / .06), low = Math.max(0, Math.min(1, (.075 - p.y) / .05)), L = (len * (.35 + .65 * low * (.45 + .55 * mid)) * (.7 + .6 * r()) + .005) * (.4 + .6 * thin);
    return { len: L, s: id === 1 ? 2 : 3, w: (.0045 + .005 * r()) * (id === 1 ? .8 : 1) * (.6 + .4 * thin), lift: .4 + .3 * r(), dir: V(p.x * -1.5 + (r() - .5) * .3, -1, .16).normalize(), bend: V(-p.x * (id > 2 ? 9 : 4), -.9, 0) };
  }, 11 + id));
  // moustache: fine hairs combed out and down from the middle
  out.push(plant(patch(B, lipTop), id === 5 ? 1900 : 1100, (p, n, r) => { const a = Math.abs(p.x), s = Math.sign(p.x || r() - .5), end = Math.max(0, 1 - a / .036), low = (p.y - .072) / .02; if (n.z < .35 || p.z < .078 - a * .4 || r() > .35 + 1.6 * end || r() > .25 + 1.3 * (1 - low)) return null;
    return { len: (id === 5 ? .017 + .016 * a / .036 : .012 + .007 * r()) * (.7 + .5 * r()), w: .0032 + .0026 * r(), lift: .3 + .15 * r(), dir: V(s * (.35 + 26 * a), -.8, .1).normalize(), bend: V(s * (id === 5 ? .45 : .1), id === 5 ? -.25 : -.6, -.02) }; }, 41 + id));
  return out;
}
// Loose strands over a hairstyle, and fine hairs where it meets the skin. Both break up the smooth shell underneath.
function wisps(B, g, name, hs, skinG) {
  const H = headFrame(B), a = g.attributes.position, uv = g.attributes.uv, ix = g.index, at = i => V(a.getX(i), a.getY(i), a.getZ(i)).sub(H.at).divideScalar(H.s), T3 = [], pts = [], mid = V(0, .15, 0);
  for (let t = 0; t < ix.count; t += 3) { const k = [0, 1, 2].map(e => ix.getX(t + e)); const u = (uv.getX(k[0]) + uv.getX(k[1]) + uv.getX(k[2])) / 3, w = (uv.getY(k[0]) + uv.getY(k[1]) + uv.getY(k[2])) / 3; for (const i of k) if (solid(name, uv.getX(i), uv.getY(i))) pts.push([a.getX(i), a.getY(i), a.getZ(i)]); if (!solid(name, u, w)) continue; const v = k.map(at), c = v[0].clone().add(v[1]).add(v[2]).divideScalar(3); pts.push([c.x * H.s + H.at.x, c.y * H.s + H.at.y, c.z * H.s + H.at.z]); const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])); if (n.dot(c.clone().sub(mid)) < 0) v.reverse(); if (c.y > (hs === 4 ? .06 : .085)) T3.push(v); }
  scalp(B, skinG, pts, .013 * H.s);
  const back = hs === 2 || hs === 5 || hs === 7, knot = hs === 7 ? V(0, .16, -.12) : V(0, .25, -.09), flow = p => back ? knot.clone().sub(p).normalize() : hs === 6 ? V(p.x < .035 ? -.8 : .5, -.6, p.x < .035 ? -.1 : -.3) : hs === 4 ? V(Math.sign(p.x || 1) * Math.max(0, p.y - .17) * 14, -.9, -.25) : V(p.x * 9, -.25 - Math.max(0, .24 - p.y) * 9, p.z * 5 + (hs === 1 ? .35 : -.1));
  const over = plant(T3, back ? 800 : hs === 1 ? 1000 : 700, (p, n, r) => { const d = flow(p); d.addScaledVector(n, -d.dot(n)); if (d.lengthSq() < 1e-4 || hs === 4 && Math.abs(p.x) < .012) return null; d.normalize(); if (back && p.distanceTo(knot) < .045) return null; const len = (back ? .034 : hs === 1 ? .036 : .05) * (.6 + .7 * r()); return { len, root: .25, w: .0045 + .005 * r(), lift: .02 + .09 * r() * r(), dir: d, bend: n.clone().multiplyScalar(-len / .1 * (.75 + .4 * r())).add(V((r() - .5) * .12, 0, (r() - .5) * .12)) }; }, 31 + hs);
  const edge = back ? plant(patch(B, c => { if (c.y < .1 || c.z < -.05) return false; const w = c.clone().multiplyScalar(H.s).add(H.at); let b = 1; for (const q of pts) b = Math.min(b, (q[0] - w.x) ** 2 + (q[1] - w.y) ** 2 + (q[2] - w.z) ** 2); return b < (.014 * H.s) ** 2; }), 900, (p, n, r) => ({ len: .018 + .02 * r(), s: 2, w: .0035 + .003 * r(), lift: .08, dir: flow(p), bend: n.clone().multiplyScalar(-.25) }), 71) : null;
  return [over, edge].filter(Boolean);
}
const braids = id => id === 4 ? [-.018, .018].flatMap(x => [0, 1, 2, 3, 4, 5].map(i => ({ e: [x * (1 - i * .04), -.018 - i * .021, .083 - i * .004 + .003 * (i % 2), .0125 - i * .0011, .0145, .0125 - i * .0011], k: .003 }))) : null;
function mohawk(B) { const f = patch(B, c => Math.abs(c.x) < .021 && c.y > .19 && !(c.z > .07 && c.y < .215) || Math.abs(c.x) < .018 && c.z < -.06 && c.y > .1); return plant(f, 700, (p, n, r) => { const h = Math.max(.25, Math.min(1, (p.y - .1) / .14)); return { len: (.045 + .055 * h) * (.8 + .35 * r()), w: .016, lift: 1, dir: V((r() - .5) * .25 - p.x * 3, .5, -.5).normalize(), bend: V(-p.x * 5, .1, -.9) }; }, 5); }
const strand = (x, y, z) => .0022 * Math.sin(x * 420 + Math.sin(y * 40) * 2) * (.6 + .4 * Math.sin(z * 90));
// Hair that would poke through a helmet is pressed flat under it
const tuck = (g, H) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) - H.at.y) / H.s, k = Math.max(0, Math.min(1, (y - .15) / .04)) * .16; p.setXYZ(i, p.getX(i) * (1 - k), p.getY(i) - Math.max(0, y - .2) * .25 * H.s, H.eye.z + (p.getZ(i) - H.eye.z) * (1 - k * .8) - k * .012); } };
// Just the top few centimetres of a boot, as fur
const cuff = (g, y) => { const p = g.attributes.position, idx = []; for (let t = 0; t < g.index.count; t += 3) { const v = [0, 1, 2].map(e => g.index.getX(t + e)); if (v.every(i => p.getY(i) > y - .11)) idx.push(...v); } g.setIndex(idx); const o = fur(g, .03, 8, .8); g.dispose(); return o; };
const cache = new Map(), keep = (k, f) => { if (!cache.has(k)) cache.set(k, f()); const g = cache.get(k); g.userData.keep = 1; return g; };
// Take something off the hero and give its memory back. Shared shapes stay.
const free = o => { o.removeFromParent(); o.traverse(c => { if (c.geometry && !c.geometry.userData.keep) c.geometry.dispose(); for (const m of [c.material].flat()) m?.dispose?.(); c.skeleton?.dispose(); }); };

// ---------- Things to wear and hold ----------
const lathe = (pts, n = 20) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
export const HELMS = {
  cap: c => { const g = new T.Group(); g.add(mesh(lathe([[.112, 0], [.112, .03], [.1, .08], [.06, .125], [0, .14]]), wood(c || '#5b3b26'))); g.add(mesh(new T.TorusGeometry(.11, .012, 6, 24).rotateX(Math.PI / 2), wood('#3a2718'))); return g; },
  nasal: c => { const g = new T.Group(), m = steel(c); g.add(mesh(lathe([[.114, 0], [.114, .03], [.104, .08], [.06, .14], [0, .175]]), m)); g.add(mesh(new T.TorusGeometry(.113, .011, 6, 24).rotateX(Math.PI / 2), steel('#8a6a3c'))); g.add(mesh(new T.BoxGeometry(.018, .085, .012), steel('#8a6a3c'), 0, -.03, .116)); return g; },
  horned: c => { const g = HELMS.nasal(c), m = new T.MeshStandardMaterial({ color: '#e6d9bd', roughness: .5 }); for (const s of [-1, 1]) { const curve = new T.CatmullRomCurve3([V(s * .1, .04, 0), V(s * .17, .05, .01), V(s * .205, .11, .02), V(s * .19, .185, .03)]); const t = new T.TubeGeometry(curve, 10, .022, 8), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 9) / 10, c0 = curve.getPoint(Math.min(1, k)), q = V().fromBufferAttribute(p, i).sub(c0).multiplyScalar(1 - k * .85).add(c0); p.setXYZ(i, q.x, q.y, q.z); } t.computeVertexNormals(); g.add(mesh(t, m)); } return g; },
  wolf: c => { const g = new T.Group(), hide = new T.MeshStandardMaterial({ color: '#2c3035', roughness: 1 }); g.add(mesh(keep('wolf', () => carve([{ e: [0, .05, -.03, .125, .11, .13] }, { r: [0, .09, .06, 0, .075, .17, .055, .03], k: .04 }, { e: [.075, .16, .01, .024, .05, .018], k: .02 }, { e: [-.075, .16, .01, .024, .05, .018], k: .02 }, { r: [0, -.02, -.1, 0, -.2, -.13, .11, .07], k: .05 }, { e: [0, -.06, .1, .1, .1, .1], cut: 1, k: .02 }], .011, (x, y, z) => .006 * noise(x * 60, y * 30, z * 60))), hide)); g.add(mesh(keep('wolffur', () => fur(cache.get('wolf'), .02, 7, .6)), furMat(c || '#59606a', null, 230))); for (const s of [-1, 1]) g.add(mesh(new T.SphereGeometry(.009, 8, 6), new T.MeshBasicMaterial({ color: '#ffc145' }), s * .036, .115, .115)); return g; },
  crown: c => { const g = new T.Group(), m = steel(c || '#e2ae3f'); g.add(mesh(new T.CylinderGeometry(.115, .11, .04, 24, 1, true), Object.assign(m, { side: T.DoubleSide }))); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.add(mesh(new T.ConeGeometry(.018, i ? .06 : .09, 4), m, Math.sin(a) * .113, i ? .045 : .06, Math.cos(a) * .113)); } g.add(mesh(new T.OctahedronGeometry(.016), new T.MeshStandardMaterial({ color: '#c0392b', roughness: .15, emissive: '#5a0d06' }), 0, .01, .118)); return g; },
};
const plate = (pts, depth) => { const s = new T.Shape(); pts.forEach((p, i) => i ? (p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p)) : s.moveTo(...p)); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1 }).translate(0, 0, -depth / 2); };
// Weapons point up the +y axis with the grip at 0.
export const WEAPONS = {
  club: c => { const g = new T.Group(); g.add(mesh(lathe([[0, -.12], [.018, -.12], [.02, .1], [.05, .38], [.052, .5], [.03, .56], [0, .57]], 9), wood(c || '#6b452a'))); for (let i = 0; i < 8; i++) { const a = i * 2.4, k = mesh(new T.ConeGeometry(.012, .04, 5), steel(), Math.sin(a) * .058, .36 + i * .02, Math.cos(a) * .058); k.rotation.set(Math.cos(a) * 1.57, 0, -Math.sin(a) * 1.57); g.add(k); } return g; },
  axe: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.016, .019, .78, 8), wood(), 0, .22)); g.add(mesh(plate([[-.03, .44], [.05, .45], [.16, .58, .2, .6], [.24, .44, .17, .3], [.07, .39, .05, .4], [-.03, .4]], .018), steel(c), 0, .02)); return g; },
  greataxe: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.018, .021, 1.05, 8), wood('#40291a'), 0, .28)); for (const s of [0, Math.PI]) { const b = mesh(plate([[0, .58], [.05, .58], [.17, .72, .22, .75], [.29, .55, .2, .36], [.07, .5, .05, .52], [0, .52]], .02), steel(c), 0, .02); b.rotation.y = s; g.add(b); } g.add(mesh(new T.ConeGeometry(.022, .12, 6), steel(c), 0, .85)); return g; },
  sword: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.016, .016, .15, 8), wood('#40291a'))); g.add(mesh(new T.SphereGeometry(.026, 10, 8), steel('#e2ae3f'), 0, -.09)); g.add(mesh(new T.BoxGeometry(.17, .026, .034), steel('#e2ae3f'), 0, .085)); g.add(mesh(plate([[-.03, .1], [.03, .1], [.024, .74], [0, .82], [-.024, .74]], .007), steel(c))); return g; },
  hammer: c => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.018, .022, .8, 8), wood('#40291a'), 0, .22)); g.add(mesh(new T.BoxGeometry(.27, .14, .14, 2, 1, 1), steel(c), 0, .58)); for (const s of [-1, 1]) g.add(mesh(new T.BoxGeometry(.03, .17, .17), steel('#e2ae3f'), s * .1, .58)); return g; },
  frost: c => { const g = new T.Group(), ice = new T.MeshStandardMaterial({ color: '#bfeeff', emissive: '#2fa6d8', emissiveIntensity: .7, roughness: .15 }); g.add(mesh(new T.CylinderGeometry(.018, .02, .95, 8), wood('#2b3440'), 0, .26)); g.add(mesh(plate([[0, .56], [.04, .56], [.14, .68, .2, .76], [.32, .54, .16, .3], [.06, .46, .04, .5], [0, .5]], .02), ice, 0, .02)); g.add(mesh(new T.ConeGeometry(.03, .2, 5).rotateZ(Math.PI / 2), ice, -.1, .55)); return g; },
  torch: () => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.017, .021, .62, 8), wood('#4a3222'), 0, .16)); g.add(mesh(new T.CylinderGeometry(.036, .024, .1, 9), wood('#1d1512'), 0, .48)); const f = [['#ff5a1e', .06, .27], ['#ff9a2e', .043, .2], ['#ffe08a', .026, .13]].map(([c, r, h]) => { const m = new T.Mesh(new T.ConeGeometry(r, h, 8).translate(0, h / 2, 0), new T.MeshBasicMaterial({ color: c })); m.position.y = .5; g.add(m); return m; }); f[0].onBeforeRender = () => { const t = performance.now() / 90; f.forEach((m, i) => { m.scale.set(1 + .16 * Math.sin(t + i), 1 + .28 * Math.sin(t * .8 + i * 2), 1); }); }; const l = new T.PointLight('#ff8a3c', 3.2, 5, 1.8); l.position.y = .65; g.add(l); return g; },
  none: () => new T.Group(),
};
export function weight(kind, big = 1, c = '#30363d') {   // origin at the grip
  const g = new T.Group(), iron = new T.MeshStandardMaterial({ color: c, roughness: .5, metalness: .55 }), r = .045 + .035 * big;
  g.userData.hang = kind !== 'dumbbell'; if (kind === 'kettlebell') { g.add(mesh(new T.TorusGeometry(.044, .012, 8, 20), iron, 0, -.03)); g.add(mesh(new T.SphereGeometry(.062 + .035 * big, 18, 14), iron, 0, -.115 - .03 * big)); return g; }
  if (kind === 'bag') { g.add(mesh(new T.TorusGeometry(.03, .008, 6, 14), wood('#40291a'), 0, 0)); g.add(mesh(keep('bag', () => carve([{ e: [0, -.18, 0, .14, .16, .09] }, { e: [0, -.2, .07, .09, .09, .05], k: .02 }], .014)), wood('#8a5a33'))); return g; }
  g.add(mesh(new T.CylinderGeometry(.014, .014, .15, 10).rotateX(Math.PI / 2), steel()));
  for (const s of [-1, 1]) { g.add(mesh(new T.CylinderGeometry(r, r, .05, 8).rotateX(Math.PI / 2), iron, 0, 0, s * .1)); g.add(mesh(new T.CylinderGeometry(r * .8, r * .8, .02, 8).rotateX(Math.PI / 2), iron, 0, 0, s * .135)); }
  return g;
}

// ---------- The character ----------
export const zero = () => Object.fromEntries(GROUPS.map(g => [g, 0]));
export class Hero {
  constructor(o = {}) {
    this.group = new T.Group(); this.glow = { value: new Array(8).fill(0) }; this.bones = BONES.map(() => new T.Bone()); this.bones.forEach(b => this.group.add(b));
    this.b = Object.fromEntries(BONES.map((n, i) => [n, this.bones[i]])); this.skins = []; this.worn = []; this.props = []; this.hands = [V(), V()]; this.time = 0; this.blinkAt = 1 + Math.random() * 3;
    this.build(o);
  }
  // o: dims, muscle, frame, look {skin, hair, hairColor, beard, face, paint, eye, brute, gaunt}, wear {top, topC, legs, legsC, boots, bracers, belt, helm, helmC, pads, cloak, cloakC, weapon, weaponC}, extra(hero)
  build(o) {
    this.o = o; const d = { ...HERO, ...o.dims }, m = { ...zero(), ...o.muscle }, f = o.frame ? 1 : 0, L = o.look || {}, W = o.wear || {}, under = !o.bare;
    const lk = W.legs || (under ? 'under' : ''), tk = W.top || (under ? 'under' : '');   // nobody is ever undressed: linens stay on under everything
    const B = this.B = shape(d, m, f, L), J = this.J = B.J; this.d = d;
    this.j = { hipY: J.pelvis.y, shX: J.shL.x, shUp: J.shL.y - J.pelvis.y, chestUp: J.chest.y - J.pelvis.y, upper: J.shL.distanceTo(J.elL), fore: J.elL.distanceTo(J.wrL), thigh: J.hipL.distanceTo(J.kneeL), shin: J.kneeL.distanceTo(J.ankleL), ankle: J.ankleL.y, foot: J.ankleL.distanceTo(J.toesL) }; this.j.reach = this.j.fore + .06 * (1 + (d.arm - 1) * .8);
    for (const s of this.skins) free(s); this.skins = []; for (const w of this.worn) free(w); this.worn = [];
    const at = n => J[{ arm: 'sh', fore: 'el', twist: 'mid', hand: 'wr', thigh: 'hip', shin: 'knee', foot: 'ankle' }[n.slice(0, -1)] + n.slice(-1)] || J[n], skel = new T.Skeleton(this.bones, BONES.map(n => new T.Matrix4().makeTranslation(...at(n).clone().negate().toArray())));
    const put = (g, material) => { const s = new T.SkinnedMesh(g, material); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; this.group.add(s); s.bind(skel, new T.Matrix4()); this.skins.push(s); return s; };
    const skinColor = L.skinHex || SKINS[L.skin ?? 1], hairColor = L.hairHex || HAIRS[L.hairColor ?? 1], c = clothe(B, { ...W, legs: lk, top: tk, wraps: !W.bracers && o.wraps !== 0 });
    this.skin = put(skin(B, c.cover), skinMat(skinColor, f, this.glow, { flatShading: !!o.flat, ...o.skinMat }, { keep: L.skinHex ? .35 : 1, paint: L.paint || 0, paintC: L.paintC || '#2f5673', hair: hairColor, beard: L.beard ? (L.beard === 5 ? .12 : .85) : 0, crack: L.crack }));
    const trim = under && W.top !== 'mail' && tk !== 'under' ? W.trim || (W.topC === '#c08a34' ? '#5a2a20' : '#c9a45a') : '', leather = W.bootsC || '#3c2a1d';
    if (c.legs) put(c.legs, clothMat(lk === 'under' ? '#b3a78e' : W.legsC || '#4a4038', 0, this.glow));
    if (c.top) { if (tk === 'fur') { put(c.top, clothMat(W.topC || '#5b4734', 1, this.glow)); put(fur(c.top, .034, 8), furMat(W.topC || '#5b4734', this.glow, 170)); } else put(c.top, clothMat(tk === 'under' ? '#d3c8ae' : W.topC || '#8c3b2e', tk === 'mail' ? 2 : 0, this.glow, trim)); }
    if (c.belt) { put(c.belt, clothMat(W.beltC || '#4a3222', 1, this.glow)); if (!o.bare) { const b = new T.Group(), gold = steel('#c79a4b'); b.add(mesh(new T.TorusGeometry(.022, .0048, 6, 4).rotateZ(Math.PI / 4), gold), mesh(new T.BoxGeometry(.006, .034, .006), gold)); const p = c.belt.attributes.position; let z = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .02) z = Math.max(z, p.getZ(i)); b.position.set(0, J.pelvis.y + .088, z + .003).sub(J.pelvis); this.b.pelvis.add(b); this.worn.push(b); } }
    if (c.boots) { put(c.boots, clothMat(leather, 1, this.glow)); if (W.boots === 'fur') { const top = clothe(B, { boots: 'fur', belt: 0 }).boots; put(cuff(top, J.pelvis.y * .36), furMat(W.bootsC || '#8a7a66', this.glow, 190)); } }
    if (c.bracers) put(c.bracers, clothMat(W.bracersC || '#5a3c28', W.bracers === 'steel' ? 3 : 1, this.glow, W.bracers === 'steel' ? '#c79a4b' : '')); if (c.wraps) put(c.wraps, clothMat('#d6cbb5', 0, this.glow));
    // head
    const H = headFrame(B), head = new T.Group(); head.position.copy(H.at).sub(J.head); head.scale.setScalar(H.s); this.b.head.add(head); this.worn.push(head); this.headG = head;
    const eye = put(fitted(B, 'eyes'), new T.MeshStandardMaterial(o.eyeHex ? { color: o.eyeHex, emissive: o.eyeHex, emissiveIntensity: 1.5 } : { map: TEX[(L.skin ?? 1) < 2 && !L.skinHex ? 'eye-blue' : 'eye-brown'], roughness: .12 })); eye.castShadow = false;
    if (!o.bald) { put(fitted(B, f ? 'browsF' : 'brows'), hairMat(hairColor, f ? 'browsF' : 'brows', .3, { roughness: .9 })).castShadow = false; this.lash = null; if (!o.eyeHex) { this.lash = put(fitted(B, 'lashes', { shut: 1 }), hairMat('#1c1410', 'lashes', .35)); this.lash.castShadow = false; } }
    const hid = W.helm && !['none', 'crown'].includes(W.helm), hs = L.hair ?? 1, card = g => { const q = mesh(g, hairMat(hairColor, 'strands', .5)); head.add(q); return q; };
    if (HAIR[hs] && !(hid && hs === 5)) { const g = fitted(B, HAIR[hs], { back: hs === 4 ? .05 : hs === 7 ? .02 : 0 }); put(g, hairMat(hairColor, HAIR[hs])); if (hid) tuck(g, H); else wisps(B, g, HAIR[hs], hs, this.skin.geometry).forEach(q => { const w = mesh(q, hairMat(hairColor, 'strands', .5, { sharp: .45, dim: hs === 4 ? .62 : .8 })); w.castShadow = w.receiveShadow = false; head.add(w); }); }
    if (hs === 3 && !hid) card(mohawk(B)); if (hs === 5 && !hid) head.add(mesh(keep('knot', () => carve([{ e: [0, .262, -.075, .03, .028, .03], k: .01 }, { r: [0, .255, -.055, 0, .235, -.02, .016, .012], k: .02 }], .006, strand)), new T.MeshStandardMaterial({ color: hairColor, roughness: .7 })));
    if (L.beard) { beard(B, L.beard).forEach(card); const br = braids(L.beard); if (br) { head.add(mesh(keep('braidb', () => carve(br, .005, strand)), new T.MeshStandardMaterial({ color: hairColor, roughness: .75 }))); for (const x of [-.0165, .0165]) head.add(mesh(new T.TorusGeometry(.0095, .003, 6, 12).rotateX(Math.PI / 2), steel('#d8a84a'), x, -.098, .07)); } }
    if (W.helm && HELMS[W.helm]) { const h = HELMS[W.helm](W.helmC); h.position.set(0, .172, -.012); h.scale.setScalar(1.02); head.add(h); }
    if (W.pads) for (const [s, k] of [[1, 'L'], [-1, 'R']]) { const g = new T.Group(), isFur = W.pads === 'fur', big = (1 + .3 * m.shoulders) * (1 + (d.sh - 1) * .8 + d.bulk * .25), base = keep('padshell', () => new T.SphereGeometry(.09, 20, 10, 0, 7, 0, 1.5)); if (isFur) { g.add(mesh(base, new T.MeshStandardMaterial({ color: '#3a2a1e', roughness: 1, side: T.DoubleSide }))); g.add(mesh(keep('padfur', () => fur(base, .045, 9, .7)), furMat(W.padsC || '#6f6457', null, 170))); } else { const pm = steel(W.padsC); pm.side = T.DoubleSide; g.add(mesh(base, pm)); for (const i of [0, 1]) g.add(mesh(new T.TorusGeometry(.09 - i * .035, .006, 6, 24).rotateX(Math.PI / 2), steel('#b98a3c'), 0, .008 + i * .062)); g.add(mesh(new T.SphereGeometry(.018, 10, 8), steel('#b98a3c'), 0, .088)); } g.scale.setScalar(big); g.position.set(s * .012, .012, 0); g.rotation.z = -s * .55; this.b['clav' + k].add(g); g.position.add(J['sh' + k]).sub(J['clav' + k]); this.worn.push(g); }
    // rest directions, so any pose can be worked out from this body's own proportions
    this.rest = {}; for (const k of ['L', 'R']) { const S = J['sh' + k], E = J['el' + k], Wr = J['wr' + k], ax = Wr.clone().sub(S).normalize(), pole = E.clone().sub(S); pole.addScaledVector(ax, -pole.dot(ax)).normalize(); const h = B.F.hand[k], hs = 1 + (d.arm - 1) * .8, j0 = V(...h.grip).multiplyScalar(.1), w0 = V(); { const F = B.F.base, v = B.wrist[k]; for (const i of v) w0.add(V(F[i * 3], F[i * 3 + 1], F[i * 3 + 2])); w0.multiplyScalar(1 / v.length / 30000); } this.rest[k] = { up: E.clone().sub(S), fore: Wr.clone().sub(E), pole: pole.negate(), thigh: J['knee' + k].clone().sub(J['hip' + k]), shin: J['ankle' + k].clone().sub(J['knee' + k]), grip: j0.sub(w0).multiplyScalar(hs), knuckle: V(...h.knuckle), palm: V(...h.palm), dir: V(...h.dir) }; }
    this.setWeapon(W.weapon, W.weaponC); this.setCloak(W.cloak, W.cloakC); o.extra?.(this);
  }
  setWeapon(id, c) { if (this.weapon) free(this.weapon); this.weapon = null; if (!id || id === 'none') return; const w = this.weapon = WEAPONS[id](c), r = this.rest.R; w.position.copy(r.grip); w.quaternion.setFromUnitVectors(Y, r.knuckle.clone().addScaledVector(r.dir, .3).normalize()); this.b.handR.add(w); }
  setCloak(on, c = '#8c3b2e') {
    if (this.cloak) { free(this.cloak); this.cloak = null; } if (!on) return;
    const g = new T.PlaneGeometry(1, 1, 8, 9), fur_ = on === 'fur'; this.cloak = mesh(g, new T.MeshStandardMaterial({ color: c, roughness: .95, side: T.DoubleSide })); this.cloak.frustumCulled = false; this.group.add(this.cloak);
    const ruff = mesh(keep('ruff', () => fur(carve(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 4.4 + Math.PI; return { e: [Math.sin(a) * .15, Math.abs(i - 4) * -.012 + .02, Math.cos(a) * .115 - .02, .046, .034, .046], k: .03 }; }), .012), .035, 8, .7)), furMat(fur_ ? '#e3dccd' : '#54483c', null, 180)); ruff.position.set(0, this.j.shUp - this.j.chestUp + .01, 0); this.b.chest.add(ruff); this.worn.push(ruff);
  }
  free() { free(this.group); }
  setProps(list) { for (const p of this.props) free(p.obj); this.props = list; for (const p of list) this.group.add(p.obj); }

  setBlink(k) { this.skin.morphTargetInfluences[4] = k; if (this.lash) this.lash.morphTargetInfluences[0] = k; }

  // ---------- Posing ----------
  pose(p, dt = 0) {
    const j = this.j, J = this.J, b = this.b, D = Math.PI / 180, ax = (v, a) => new T.Quaternion().setFromAxisAngle(v, a); this.time += dt;
    const k = this.d.leg, hip = V(p.hip[0], p.hip[1] * j.hipY / .93, p.hip[2] * k), off = (a, c) => J[a].clone().sub(J[c]);
    const R = ax(X, p.pitch * D).multiply(ax(Z, p.roll * D)), Rt = R.clone().multiply(ax(X, (p.bend || 0) * D)).multiply(ax(Y, p.twist * D)), Rp = ax(X, p.pitch * D * (p.lie ? 1 : .72)).multiply(ax(Z, p.roll * D));
    b.pelvis.position.copy(hip); b.pelvis.quaternion.copy(Rp);
    const breathe = Math.sin(this.time * (p.pant ? 4.4 : 1.7)) * (p.pant ? .008 : .004), tor = n => hip.clone().add(off(n, 'pelvis').applyQuaternion(Rt));
    b.spine.position.copy(hip).add(off('spine', 'pelvis').applyQuaternion(Rp)).lerp(tor('spine'), .5); b.spine.quaternion.copy(Rp).slerp(Rt, .5);
    b.chest.position.copy(tor('chest')); b.chest.quaternion.copy(Rt); b.chest.scale.set(1 + breathe, 1 + breathe * .4, 1 + breathe * 2);
    const look = p.lie ? 0 : -p.pitch * .72, Hq = Rt.clone().multiply(ax(Y, (p.turn || 0) * D - (p.lie ? 0 : p.twist * D * .7))).multiply(ax(X, (look + (p.nod || 0)) * D));
    b.neck.position.copy(tor('neck')); b.neck.quaternion.copy(Rt).slerp(Hq, .45); b.head.position.copy(b.neck.position).add(off('head', 'neck').applyQuaternion(b.neck.quaternion)); b.head.quaternion.copy(Hq);
    const frame = (dir, fr) => { const y = dir.clone().normalize(), z = fr.clone().addScaledVector(y, -fr.dot(y)).normalize(), x = V().crossVectors(y, z); return new T.Matrix4().makeBasis(x, y, z); };
    const limb = (n1, n2, S, E, l1, l2, pole, r1, r2, restFront, front) => {
      const d = E.clone().sub(S); let L = d.length(); const max = (l1 + l2) * .9995; if (L > max) { d.multiplyScalar(max / L); L = max; } L = Math.max(L, Math.abs(l1 - l2) + .02); d.normalize();
      const pp = pole.clone().addScaledVector(d, -pole.dot(d)); if (pp.lengthSq() < 1e-6) pp.set(d.y, -d.x, .01); pp.normalize();
      const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), a = Math.acos(T.MathUtils.clamp(c, -1, 1)), K = S.clone().addScaledVector(d, Math.cos(a) * l1).addScaledVector(pp, Math.sin(a) * l1), W = S.clone().addScaledVector(d, L), fr = pp.clone().multiplyScalar(front);
      const Q = (dir, r) => new T.Quaternion().setFromRotationMatrix(frame(dir, fr).multiply(frame(r, restFront).invert())), q1 = Q(K.clone().sub(S), r1), q2 = Q(W.clone().sub(K), r2);
      b[n1].position.copy(S); b[n1].quaternion.copy(q1); b[n2].position.copy(K); b[n2].quaternion.copy(q2); return { K, W, q2 };
    };
    if (this.time > this.blinkAt + .22) this.blinkAt = this.time + (Math.random() < .15 ? .12 : 1.8 + Math.random() * 3.6); const bt = (this.time - this.blinkAt) / .2; this.setBlink(bt > 0 && bt < 1 ? Math.min(1, Math.sin(bt * Math.PI) * 1.35) : 0);
    const mt = this.skin.morphTargetInfluences, inv = Rt.clone().invert();
    [[1, 'L', p.hl, p.fl, p.el, p.kl, p.fpl], [-1, 'R', p.hr, p.fr, p.er, p.kr, p.fpr]].forEach(([s, n, h, ft, ep, kp, fp], i) => {
      if (p.shoulder && n === 'R' && this.weapon) { h = p.shoulder; ep = [.4, -1, -.1]; }   // at ease, a weapon rests on the shoulder
      const r = this.rest[n], S = tor('sh' + n), sp = h[3], ar = j.reach / .32, E = sp === 'g' ? V(s * h[0], h[1], h[2]) : V(s * h[0], h[1], h[2]).multiplyScalar(ar); if (sp === 't') E.applyQuaternion(Rt); if (sp !== 'g') E.add(S);
      // the collarbone lifts and swings with the arm, so shoulders don't fold when reaching up
      const want = E.clone().sub(S).normalize().applyQuaternion(inv), up = T.MathUtils.smoothstep(want.y, -.35, 1), fwd = T.MathUtils.clamp(want.z, -.6, 1) * (1 - Math.abs(want.y) * .6), cq = Rt.clone().multiply(ax(Z, s * up * .5)).multiply(ax(Y, -s * fwd * .2)), cp = tor('clav' + n), S2 = cp.clone().add(off('sh' + n, 'clav' + n).applyQuaternion(cq)); b['clav' + n].position.copy(cp); b['clav' + n].quaternion.copy(cq); if (sp !== 'g') E.add(S2).sub(S);
      const pole = V(s * ep[0], ep[1], ep[2]).applyQuaternion(Rt); let a = limb('arm' + n, 'fore' + n, S2, E, j.upper, j.reach, pole, r.up, r.fore, r.pole, -1), dir = a.W.clone().sub(a.K).normalize(), flat = 0, hq;
      const prop = this.props.find(w => w.at === 'both' || w.at === n), wq = b['twist' + n], armed = n === 'R' && this.weapon;
      if (sp === 'g') {   // palm on the ground (or a stump)
        flat = 1; const push = dir.y < -.5, fd = push ? V(-s * .12, 0, 1) : V(dir.x, 0, dir.z); fd.normalize(); if (push) { a = limb('arm' + n, 'fore' + n, S2, V(E.x, E.y - .012, E.z - .06), j.upper, j.fore, pole, r.up, r.fore, r.pole, -1); dir = a.W.clone().sub(a.K).normalize(); }
        hq = new T.Quaternion().setFromRotationMatrix(frame(fd, V(0, -1, 0)).multiply(frame(r.dir, r.palm).invert()));
      } else {
        hq = a.q2.clone(); let H = null; if (prop) { const o = prop.obj; if (prop.at === 'both') H = V(p.gripUp ? 0 : 1, p.gripUp ? 1 : 0, 0); else { this.turnProp(prop, p); H = V(0, 0, 1).applyQuaternion(o.quaternion); } }
        const rest = armed && p.shoulder; if (rest) H = V(s * .5, .62, -.75).applyQuaternion(Rt); if (H) { H.addScaledVector(dir, -H.dot(dir)); if (H.length() > .25) { H.normalize(); const k0 = r.knuckle.clone().applyQuaternion(a.q2); k0.addScaledVector(dir, -k0.dot(dir)).normalize(); if (rest) { /* already points the right way */ } else if (prop.at !== 'both' && p.grip > .5 && Math.abs(H.x) > .5) { if (H.x * s * (p.sup ? 1 : -1) < 0) H.negate(); } else if (k0.dot(H) < 0) H.negate(); const an = Math.atan2(V().crossVectors(k0, H).dot(dir), k0.dot(H)); hq.premultiply(ax(dir, T.MathUtils.clamp(an, -2.4, 2.4))); } }
      }
      const wr = a.K.clone().addScaledVector(dir, j.fore); b['hand' + n].position.copy(wr); b['hand' + n].quaternion.copy(hq);
      // forearm skin takes up half of the wrist's turn
      { const rel = a.q2.clone().invert().multiply(hq), axis = r.fore.clone().normalize(), t = 2 * Math.atan2(V(rel.x, rel.y, rel.z).dot(axis), rel.w), half = Math.atan2(Math.sin(t), Math.cos(t)) * .5; wq.position.copy(a.K).add(off('mid' + n, 'el' + n).applyQuaternion(a.q2)); wq.quaternion.copy(a.q2).multiply(ax(axis, half)); }
      this.hands[i].copy(r.grip).applyQuaternion(hq).add(wr); const fist = flat ? 0 : prop || armed ? 1 : p.fist ?? .35; mt[i] += (fist - mt[i]) * (dt ? Math.min(1, dt * 14) : 1); mt[2 + i] = flat;
      const HP = hip.clone().add(off('hip' + n, 'pelvis').applyQuaternion(Rp)), fa = Math.max(0, fp) * D, an = V(s * ft[0], ft[1] + j.ankle, ft[2] * k); if (fp > 4) an.y = Math.max(an.y, .022 + (j.ankle - .022) * Math.cos(fa) + j.foot * Math.sin(fa) * .92);
      const l = limb('thigh' + n, 'shin' + n, HP, an, j.thigh, j.shin, V(s * kp[0], kp[1], kp[2]), r.thigh, r.shin, Z, 1), turn = ax(Y, s * (kp[2] > .2 ? Math.atan2(kp[0], kp[2]) : 0) * .8), fq = turn.clone().multiply(ax(X, fp * D));
      b['foot' + n].position.copy(l.W); b['foot' + n].quaternion.copy(fq); b['toes' + n].position.copy(l.W).add(off('toes' + n, 'ankle' + n).applyQuaternion(fq)); b['toes' + n].quaternion.copy(fq).multiply(ax(X, -Math.min(1.1, fa)));
    });
    // weights follow the hands
    for (const w of this.props) { const at = w.at === 'both' ? this.hands[0].clone().add(this.hands[1]).multiplyScalar(.5) : this.hands[w.at === 'L' ? 0 : 1]; w.obj.position.copy(at); this.turnProp(w, p); }
    if (this.cloak) this.drape(hip, Rt, p);
  }
  turnProp(w, p) { const o = w.obj, bell = o.userData.hang && w.at !== 'both'; o.rotation.set(0, ((p.grip || 0) + (bell ? 1 : 0)) * Math.PI / 2, 0); if (o.userData.hang) { if (w.at === 'both') o.rotation.x = -(p.arc || 0) * Math.PI / 2; } else if (p.gripUp) o.rotateX(p.gripUp * Math.PI / 2); }
  drape(hip, Rt, p) {
    const a = this.cloak.geometry.attributes.position, j = this.j, t = this.time, back = V(0, 0, -1).applyQuaternion(Rt); let i = 0; back.y = 0;
    for (let r = 0; r <= 9; r++) for (let c = 0; c <= 8; c++, i++) {
      const u = c / 8 - .5, v = r / 9, S = hip.clone().add(V(u * j.shX * 1.75, j.shUp + .035 - Math.abs(u) * .05, -.1 - (this.o.muscle?.back || 0) * .03 - .035 * Math.cos(u * 3) - (this.d.bulk || 0) * .1).applyQuaternion(Rt));
      S.addScaledVector(back, .05 + .16 * v + .035 * Math.sin(t * 2.2 + u * 5 + v * 4) * v + (p.wind || 0) * v * .35); S.x += u * .2 * v + .02 * Math.sin(t * 1.4 + v * 5) * v; S.y -= v * (j.hipY + j.shUp - .3) * (p.pitch > 40 ? .5 : 1); S.addScaledVector(back, .025 * Math.sin(u * 22) * v); if (S.y < .03) S.y = .03;
      a.setXYZ(i, S.x, S.y, S.z);
    }
    a.needsUpdate = true; this.cloak.geometry.computeVertexNormals();
  }
}
