// The camera's glass: everything is drawn to a wide-range picture first, then focus, glow, sunbeams and colour are added on top.
import * as T from './vendor/three.module.min.js';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', pass = (fs, un) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false });
const DOWN = 'uniform sampler2D m;uniform vec2 p;uniform float first;void main(){vec3 c=texture2D(m,u).rgb*4.;c+=texture2D(m,u+p*vec2(1.,1.)).rgb+texture2D(m,u+p*vec2(-1.,1.)).rgb+texture2D(m,u+p*vec2(1.,-1.)).rgb+texture2D(m,u-p).rgb;c/=8.;if(first>.5){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.72,1.5,l);}gl_FragColor=vec4(c,1.);}';
const UP = 'uniform sampler2D m;uniform vec2 p;void main(){vec3 c=vec3(0.);c+=texture2D(m,u+vec2(-2.,0.)*p).rgb+texture2D(m,u+vec2(2.,0.)*p).rgb+texture2D(m,u+vec2(0.,2.)*p).rgb+texture2D(m,u+vec2(0.,-2.)*p).rgb;c+=2.*(texture2D(m,u+vec2(-1.,1.)*p).rgb+texture2D(m,u+p).rgb+texture2D(m,u+vec2(1.,-1.)*p).rgb+texture2D(m,u-p).rgb);gl_FragColor=vec4(c/12.,1.);}';
const RAYS = 'uniform sampler2D m,d;uniform vec2 sun;void main(){vec2 s=(sun-u)/22.,q=u;vec3 c=vec3(0.);float a=1.;for(int i=0;i<22;i++){q+=s*.9;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;c+=min(texture2D(m,q).rgb,vec3(2.5))*step(.9985,texture2D(d,q).r)*a;a*=.93;}gl_FragColor=vec4(c/14.,1.);}';
const FINAL = `uniform sampler2D m,g,r,d;uniform vec2 px;uniform float t,ex,blur,focus,rays,bloom,sat,con,vig,grain,fade;uniform vec3 lo,hi;
float z(vec2 q){float k=texture2D(d,q).r;return .1*220./(220.-k*219.9);}
float coc(float k){return clamp((abs(k-focus)/k-.09)*1.15*blur,0.,1.)*step(.001,blur);}
vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*fit(A*(c*ex/.6)),0.,1.);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 c=texture2D(m,u).rgb;if(blur>.001){float me=z(u),R=coc(me);vec3 s=min(c,vec3(6.));float w=1.,j=h(gl_FragCoord.xy)*6.28;for(int i=0;i<26;i++){float k=float(i)+.5,a=k*2.39996+j,q=sqrt(k/26.);vec2 o=vec2(cos(a),sin(a))*q*px*17.;float zz=z(u+o),C=coc(zz);float ok=zz<me?smoothstep(q-.12,q+.05,C):smoothstep(q-.12,q+.05,min(R,C));vec3 v=min(texture2D(m,u+o).rgb,vec3(6.));float W=ok*(1.+dot(v,vec3(.12)));s+=v*W;w+=W;}c=s/w;}
c+=texture2D(g,u).rgb*bloom;if(rays>0.)c+=texture2D(r,u).rgb*rays;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c*=mix(lo,hi,smoothstep(0.,.75,l));c=mix(c,c*c*(3.-2.*c),con);
vec2 e=(u-.5)*vec2(1.05,.95);c*=1.-vig*smoothstep(.12,.62,dot(e,e)*1.7);c*=1.-fade;c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*grain;gl_FragColor=vec4(c,1.);}`;
export const LOOK = { blur: 0, focus: 5, rays: .5, bloom: .55, sat: 1.06, con: .22, vig: .3, grain: .018, lo: [1, 1, 1], hi: [1, 1, 1], fade: 0 };

export class Lens {
  constructor(r) {
    this.r = r; const x = r.getContext(); this.ok = !!(x.getExtension('EXT_color_buffer_float') || x.getExtension('EXT_color_buffer_half_float')); if (!this.ok) return;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.quad); this.mips = [];
    this.down = pass(DOWN, { m: null, p: new T.Vector2(), first: 0 }); this.up = pass(UP, { m: null, p: new T.Vector2() }); this.up.blending = T.AdditiveBlending; this.up.transparent = true; this.beam = pass(RAYS, { m: null, d: null, sun: new T.Vector2() });
    this.end = pass(FINAL, { m: null, g: null, r: null, d: null, px: new T.Vector2(), t: 0, ex: 1, ...LOOK, lo: new T.Vector3(1, 1, 1), hi: new T.Vector3(1, 1, 1) });
  }
  resize(w, h) {
    if (!this.ok || w === this.w && h === this.h) return; this.w = w; this.h = h; this.main?.dispose(); this.main?.depthTexture.dispose(); this.ray?.dispose(); this.mips.forEach(m => m.dispose()); const o = { type: T.HalfFloatType, depthBuffer: false };
    this.main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(w, h) }); this.mips = [2, 4, 8, 16, 32].map(k => new T.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), o)); this.ray = new T.WebGLRenderTarget(Math.max(2, w / 4 | 0), Math.max(2, h / 4 | 0), o);
  }
  run(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, cam, o, t, sun) {   // sun: which way the light in the sky is
    const r = this.r; if (!this.ok) { r.render(scene, cam); return; } const auto = r.autoClear; r.setRenderTarget(this.main); r.render(scene, cam); r.shadowMap.autoUpdate = false; const D = this.down.uniforms, U = this.up.uniforms, E = this.end.uniforms; let src = this.main;
    this.mips.forEach((m, i) => { D.m.value = src.texture; D.p.value.set(1 / src.width, 1 / src.height); D.first.value = i ? 0 : 1; this.run(this.down, m); src = m; });
    r.autoClear = false; for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; U.m.value = m.texture; U.p.value.set(1 / m.width, 1 / m.height); this.run(this.up, this.mips[i - 1]); } r.autoClear = auto;
    let k = 0; if (sun && o.rays) { const v = sun.clone().multiplyScalar(100).add(cam.position), f = sun.dot(cam.getWorldDirection(new T.Vector3())); v.project(cam); if (f > .1) { const off = Math.max(Math.abs(v.x), Math.abs(v.y)); k = o.rays * Math.max(0, 1 - Math.max(0, off - .7) / 1.3); if (k > .01) { const B = this.beam.uniforms; B.m.value = this.main.texture; B.d.value = this.main.depthTexture; B.sun.value.set(v.x * .5 + .5, v.y * .5 + .5); this.run(this.beam, this.ray); } } }
    for (const q of ['blur', 'focus', 'bloom', 'sat', 'con', 'vig', 'grain', 'fade']) E[q].value = o[q]; E.lo.value.fromArray(o.lo); E.hi.value.fromArray(o.hi); E.rays.value = k; E.m.value = this.main.texture; E.d.value = this.main.depthTexture; E.g.value = this.mips[0].texture; E.r.value = this.ray.texture; E.px.value.set(1 / this.w, 1 / this.h).multiplyScalar(this.h / 900); E.t.value = t; E.ex.value = r.toneMappingExposure; this.run(this.end, null); r.shadowMap.autoUpdate = true;
  }
}
