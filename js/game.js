'use strict';
// 敲开它：青瓷小兽。流程 knock → sweep → gold → wake → end
const T = THREE, V3 = T.Vector3, $ = id => document.getElementById(id);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

/* ───────── 调手感看这里 ───────── */
const TUNE = {
  cells: 54,            // 泥壳碎块数
  hp: [1, 3],           // 每块厚度
  tapDamage: 1,         // 轻点伤害
  heavyDamage: 3.6,     // 蓄满伤害
  splash: .5,           // 对邻块的溅射
  chargeMs: 750,        // 蓄满时长
  overkill: 1.6,       // 多出这么多力就会伤到瓷
  tapStress: .26,        // 轻点裸露瓷面累积的损伤，满 1 开裂
  collapseAt: .46,       // 敲掉多少比例后整体垮塌
  sweepDone: .74,       // 扫净多少算完成
  floorY: -.9
};

const G = { stage: 'boot', cracks: 0, taps: 0, heavies: 0, t: 0, scale: 1, freeze: 0, shake: 0, yaw: 0, yawTo: 0, spin: 0, zoom: 1, zoomTo: 1, glow: 0, glowTo: 0, stress: 0, eye: 0, blink: 0 };

/* ───────── 场景 ───────── */
const canvas = $('c');
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { // 降低要求再试一次，仍不行就告诉玩家
  try { renderer = new T.WebGLRenderer({ canvas }); }
  catch (e) { $('hint').textContent = '这个浏览器显示不了 3D 画面，请换一个浏览器打开'; $('snd').hidden = true; throw e; }
}
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
let dpr = Math.min(devicePixelRatio || 1, 2);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60);
const pivot = new T.Group(); scene.add(pivot);

// 环境反射：一扇大柔光窗、一条顶灯、红漆地面的回光
{
  const s = new T.Scene(), box = (c, i, p, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: 0x2a1a16, side: T.BackSide })));
  box('#fff1dc', 9, [-7, 5, 5], 5, 7); box('#fff8ee', 5, [1, 9, 1], 8, 2.4); box('#9fd6cf', 2.2, [8, 2, -4], 3, 8); box('#6b2219', 1.2, [0, -8, 0], 16, 16);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .02).texture; scene.environmentIntensity = .62;
}
const key = new T.DirectionalLight('#ffe9cd', 3.3); key.position.set(-3.6, 5.2, 4.2); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 14 }); key.shadow.bias = -.0008; key.shadow.normalBias = .04; key.shadow.radius = 4;
scene.add(key, new T.HemisphereLight('#ffe7d0', '#4a1510', .5));
const rim = new T.DirectionalLight('#a9e2da', 1.3); rim.position.set(4, 2.5, -4); scene.add(rim);

// 漆面桌与背景：一整块弯折的红漆底
{
  const g = new T.PlaneGeometry(60, 60, 1, 1), m = new T.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uG: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy/30.,1.,1.);}',
    fragmentShader: `varying vec2 u;uniform float uG;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      void main(){float d=length((u-vec2(.42,.62))*vec2(1.,1.25));vec3 c=mix(vec3(.43,.125,.085),vec3(.135,.036,.03),smoothstep(0.,.72,d));
      c+=vec3(.25,.135,.07)*uG*smoothstep(.55,0.,d);c+=(h(u*913.)-.5)*.012;gl_FragColor=vec4(c,1.);}` });
  const bg = new T.Mesh(g, m); bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg); G.bg = m;
  const f = new T.Mesh(new T.CircleGeometry(9, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 p;void main(){float d=length(p*vec2(1.,1.15));float a=.62*smoothstep(1.75,.35,d);gl_FragColor=vec4(.05,.012,.01,a);}' }));
  f.rotation.x = -Math.PI / 2; f.position.y = TUNE.floorY + .002; scene.add(f);
  const sh = new T.Mesh(new T.CircleGeometry(4.2, 64), new T.MeshPhysicalMaterial({ color: '#4d130e', roughness: .34, clearcoat: .7, clearcoatRoughness: .22, transparent: true, depthWrite: false }));
  sh.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <opaque_fragment>', 'diffuseColor.a=smoothstep(4.1,2.0,length(vP));\n#include <opaque_fragment>'); };
  sh.rotation.x = -Math.PI / 2; sh.position.y = TUNE.floorY; sh.receiveShadow = true; sh.renderOrder = -5; f.renderOrder = -4; scene.add(sh);
}

const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*9.1)*.08;}
vec3 bump(vec3 n,vec3 vp,float h,float k){vec3 a=dFdx(vp),b=dFdy(vp);vec3 r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-k*g);}`;
let pid = 0;
const patch = (m, vHead, vBody, fHead, parts, uniforms) => {
  const key = 'knock' + pid++; m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vHead).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vBody);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + fHead);
    for (const k in parts) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, `#include <${k}>\n` + parts[k]);
  };
};

/* ───────── 小兽 ───────── */
const U = { uGlow: { value: 0 } };
const data = Beast.mesh(.0235), NV = data.cav.length, dirt = new Float32Array(NV).fill(1);
const bGeo = new T.BufferGeometry();
bGeo.setAttribute('position', new T.BufferAttribute(data.pos, 3)); bGeo.setAttribute('normal', new T.BufferAttribute(data.nor, 3));
bGeo.setAttribute('aCav', new T.BufferAttribute(data.cav, 1));
const dirtAttr = new T.BufferAttribute(dirt, 1).setUsage(T.DynamicDrawUsage); bGeo.setAttribute('aDirt', dirtAttr); bGeo.setIndex(data.idx);
const glazeMat = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .3, clearcoat: 1, clearcoatRoughness: .06 });
patch(glazeMat, 'attribute float aCav;attribute float aDirt;varying float vCav;varying float vDirt;varying vec3 vR;', 'vCav=aCav;vDirt=aDirt;vR=position;',
  'varying float vCav;varying float vDirt;varying vec3 vR;uniform float uGlow;float gM;float gN;', {
    color_fragment: `gN=fb(vR*7.);float nn=fb(vR*22.);
      float cv=vCav+(fb(vR*3.)-.5)*.35;
      vec3 gz=mix(vec3(.33,.56,.445),vec3(.17,.41,.325),smoothstep(-.1,.75,cv));gz=mix(gz,vec3(.05,.21,.17),smoothstep(.6,1.7,cv));gz=mix(gz,vec3(.60,.74,.60),smoothstep(-.12,-.8,cv));
      gz=mix(gz,vec3(.42,.17,.08),smoothstep(-.835,-.875,vR.y));
      gM=smoothstep(.0,.16,vDirt*1.16-.16+(nn-.5)*.55*step(.001,vDirt)*(1.-vDirt*.6));gM*=step(.004,vDirt);
      vec3 md=mix(vec3(.30,.185,.11),vec3(.52,.36,.23),gN*1.2)*(.75+.5*nn);
      diffuseColor.rgb=mix(gz,md,gM);`,
    roughnessmap_fragment: 'roughnessFactor=mix(roughnessFactor,.97,gM);',
    normal_fragment_maps: 'normal=bump(normal,-vViewPosition,(vn(vR*13.)*.6+vn(vR*27.)*.4)*.05*gM,1.);',
    clearcoat_normal_fragment_maps: '',
    lights_physical_fragment: 'material.clearcoat*=1.-gM;material.specularColor*=1.-.8*gM;',
    emissivemap_fragment: 'float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);totalEmissiveRadiance+=vec3(.20,.42,.34)*(1.-gM)*(fr*.35+uGlow*(.10+fr*.5));'
  }, U);
const beast = new T.Mesh(bGeo, glazeMat); beast.castShadow = beast.receiveShadow = true; pivot.add(beast);

// 眼睛：睡着是一道缝，醒来是两颗黑釉
const eyes = [-1, 1].map(s => {
  const p = Beast.march(s * .225, .335, 3, 0, 0, -1), n = Beast.grad(p[0], p[1], p[2], .03), g = new T.Group();
  g.position.set(...p); g.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2]);
  const e = new T.Mesh(new T.SphereGeometry(1, 28, 20), new T.MeshPhysicalMaterial({ color: '#120b08', roughness: .12, clearcoat: 1, clearcoatRoughness: .03 }));
  e.scale.set(.082, .012, .03); g.add(e);
  const hi = new T.Mesh(new T.SphereGeometry(.02, 12, 8), new T.MeshBasicMaterial({ color: '#fffaf0' })); hi.position.set(-.025, .032, .031); g.add(hi);
  pivot.add(g); let near = 0, best = 9; for (let i = 0; i < NV; i++) { const d = (data.pos[i * 3] - p[0]) ** 2 + (data.pos[i * 3 + 1] - p[1]) ** 2 + (data.pos[i * 3 + 2] - p[2]) ** 2; if (d < best) { best = d; near = i; } }
  return { g, e, hi, near };
});

// 嘴：两道浅弯
const mouth = new T.Group(); {
  const m = new T.MeshStandardMaterial({ color: '#2a1a12', roughness: .4 }), g = new T.SphereGeometry(1, 10, 8);
  for (const s of [-1, 1]) for (let i = 0; i <= 22; i++) { const t = i / 22, h = Beast.march(s * t * .125, .118 - Math.sin(t * 3.1416) * .026, 3, 0, 0, -1); if (!h) continue; const o = new T.Mesh(g, m); o.position.set(...h); o.scale.setScalar(.0095 * (1 - t * .45)); mouth.add(o); }
  pivot.add(mouth);
}

/* ───────── 金缮裂纹 ───────── */
const goldMat = new T.MeshStandardMaterial({ color: '#fff', roughness: .26, metalness: 1, envMapIntensity: 1.9 });
patch(goldMat, 'attribute vec3 aOff;attribute float aGold;varying float vGo;uniform float uPulse;', 'vGo=aGold;transformed+=aOff*mix(.62+uPulse*.5,1.5,aGold);',
  'varying float vGo;uniform float uPulse;', {
    color_fragment: 'diffuseColor.rgb=mix(mix(vec3(.035,.02,.015),vec3(.42,.2,.05),uPulse*.5),vec3(1.,.66,.24),vGo);', metalnessmap_fragment: 'metalnessFactor=vGo;', roughnessmap_fragment: 'roughnessFactor=mix(.8,.26,vGo);',
    emissivemap_fragment: 'totalEmissiveRadiance+=vec3(.5,.24,.05)*(vGo*.16+uPulse*.12*(1.-vGo));'
  }, G.uPulse = { uPulse: { value: 0 } });
let cracks = [];
function onSurf(p) { for (let i = 0; i < 3; i++) { const d = Beast.sdf(p.x, p.y, p.z), g = Beast.grad(p.x, p.y, p.z); p.x -= g[0] * d * .8; p.y -= g[1] * d * .8; p.z -= g[2] * d * .8; } return new V3(...Beast.grad(p.x, p.y, p.z, .02)); }
function addCrack(at, power, keepEyes = true) {
  if (at.y < TUNE.floorY + .12) at.y = TUNE.floorY + .12;
  const lines = [], walk = (p, dir, len, w, depth) => {
    const pts = []; p = p.clone(); dir = dir.clone(); let turn = 0;
    for (let s = 0; s < len; s += .026) {
      const n = onSurf(p); if (p.y < TUNE.floorY + .05 || keepEyes && eyes.some(e => e.g.position.distanceTo(p) < .15)) break;
      pts.push({ p: p.clone(), n, w: w * (1 - .75 * s / len) + .0025 });
      if (Math.random() < .3) turn = rnd(-.75, .75); dir.applyAxisAngle(n, turn * .55); turn *= .5;
      dir.addScaledVector(n, -dir.dot(n)).normalize(); p.addScaledVector(dir, .026);
      if (depth < 2 && s > .1 && Math.random() < .085) walk(p, dir.clone().applyAxisAngle(n, rnd(.6, 1.1) * (Math.random() < .5 ? -1 : 1)), (len - s) * rnd(.35, .7), w * .72, depth + 1);
    }
    if (pts.length > 3) lines.push(pts);
  };
  const n = onSurf(at), t0 = new V3(n.y, n.z, n.x).cross(n).normalize(), k = 3, a0 = rnd(6.28);
  for (let i = 0; i < k; i++) walk(at, t0.clone().applyAxisAngle(n, a0 + i * 6.283 / k + rnd(-.4, .4)), rnd(.26, .5) + power * .28, .0125, 0);
  if (!lines.length) { if (keepEyes) addCrack(at, power, false); return; } // 正好敲在眼睛上
  const pos = [], off = [], nor = [], own = [], idx = [], pts = [], S = 6;
  for (const L of lines) L.forEach((q, i) => {
    const a = L[Math.max(0, i - 1)].p, b = L[Math.min(L.length - 1, i + 1)].p, side = b.clone().sub(a).cross(q.n).normalize(), base = pos.length / 3;
    for (let j = 0; j < S; j++) { const an = j / S * 6.2832, o = side.clone().multiplyScalar(Math.cos(an) * q.w).addScaledVector(q.n, Math.sin(an) * q.w * .6); pos.push(q.p.x + q.n.x * .002, q.p.y + q.n.y * .002, q.p.z + q.n.z * .002); off.push(o.x, o.y, o.z); o.normalize(); nor.push(o.x, o.y, o.z); own.push(pts.length); if (i) { const c = base + j, d = base + (j + 1) % S; idx.push(c - S, c, d - S, c, d, d - S); } }
    pts.push({ p: q.p, n: q.n, v: base, g: 0, to: 0 });
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aOff', new T.Float32BufferAttribute(off, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  const ga = new T.BufferAttribute(new Float32Array(pos.length / 3), 1); g.setAttribute('aGold', ga); g.setIndex(idx);
  const m = new T.Mesh(g, goldMat); m.frustumCulled = false; pivot.add(m);
  cracks.push({ m, ga, pts, S, done: false }); G.cracks++;
  Snd.crack(); buzz([20, 30, 40]); say(['哎呀，裂了', '又一道', '轻点儿', '它好像醒了一下', '手下留情'][Math.min(G.cracks - 1, 4)]);
  G.shake = Math.max(G.shake, .5);
}

/* ───────── 泥壳 ───────── */
let shell = null; // {cells, tex, ctx}
const mudU = { uCr: { value: null } };
const mudMat = new T.MeshStandardMaterial({ color: '#fff', roughness: .96 });
patch(mudMat, 'attribute vec3 aRest;attribute float aK;varying vec3 vR;varying float vK;', 'vR=aRest;vK=aK;', 'varying vec3 vR;varying float vK;uniform sampler2D uCr;vec4 gC;float gH;', {
  color_fragment: `float f1=fb(vR*3.2),f2=fb(vR*13.);vec3 d=normalize(vR);
    gC=texture2D(uCr,vec2(atan(d.z,d.x)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/3.14159265))*step(.5,vK);
    vec3 dry=mix(vec3(.33,.205,.125),vec3(.60,.43,.28),smoothstep(.25,.75,f1));dry*=.7+.6*f2;
    float peb=smoothstep(.70,.78,vn(vR*15.));dry=mix(dry,vec3(.55,.49,.42),peb*.6);
    vec3 raw=mix(vec3(.25,.125,.07),vec3(.40,.22,.125),f2);
    dry*=.74;diffuseColor.rgb=mix(raw,dry,smoothstep(.4,.6,vK));diffuseColor.rgb*=1.-.88*gC.r;gH=f1*.13+(vn(vR*8.)*.6+vn(vR*17.)*.4)*.085-gC.r*.03;`,
  normal_fragment_maps: 'normal=bump(normal,-vViewPosition,gH,1.);',
  emissivemap_fragment: 'totalEmissiveRadiance+=vec3(.22,.75,.58)*gC.g*gC.r*.9;'
}, mudU);
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.flipY = false; mudU.uCr.value = t; G.tex = t; G.cx = c.getContext('2d'); }

function vnoise(x, y, z) { const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k); let r = 0; for (let q = 0; q < 8; q++) r += h(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) * (q & 1 ? a : 1 - a) * (q >> 1 & 1 ? b : 1 - b) * (q >> 2 ? c : 1 - c); return r; }
// 沿方向从外向内找到离小兽 off 远的位置
function reach(d, off) { let r = 1.9; for (let i = 0; i < 40; i++) { const s = Beast.sdf(d.x * r, d.y * r, d.z * r) - off; if (s < .008) break; r -= s * .8; if (r < .2) break; } return r; }
let ico = null;
function icosphere() {
  if (ico) return ico;
  const g = new T.IcosahedronGeometry(1, 23), a = g.attributes.position.array, map = new Map(), dirs = [], tri = [];
  for (let i = 0; i < a.length; i += 3) { const k = Math.round(a[i] * 5e3) + ',' + Math.round(a[i + 1] * 5e3) + ',' + Math.round(a[i + 2] * 5e3); let v = map.get(k); if (v === undefined) { v = dirs.length; map.set(k, v); dirs.push(new V3(a[i], a[i + 1], a[i + 2])); } tri.push(v); }
  const ro = [], ri = [];
  for (const d of dirs) { const inn = reach(d, .05), o = lerp(reach(d, .27), 1.24, .35); let R = Math.max(o, inn + .13); ri.push(Math.max(inn, R - .24)); ro.push(R); }
  return ico = { dirs, tri, ro, ri };
}
function buildShell() {
  const { dirs, tri, ro, ri } = icosphere(), seed = rnd(100);
  const sites = []; let guard = 0;
  while (sites.length < TUNE.cells && guard++ < 9000) { const p = new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (p.length() > 1 || p.length() < .1) continue; p.normalize(); if (sites.every(s => s.distanceTo(p) > .36 - guard * 2e-5)) sites.push(p); }
  const near = d => { let a = 0, b = 0, da = 9, db = 9; const w = .10 * (vnoise(d.x * 6 + seed, d.y * 6, d.z * 6) - .5); sites.forEach((s, i) => { const q = s.distanceTo(d) + (i % 3 - 1) * w; if (q < da) { db = da; b = a; da = q; a = i; } else if (q < db) { db = q; b = i; } }); return [a, b, da, db]; };
  const cellOf = new Int16Array(tri.length / 3), D = dirs.map(d => d.clone()), touch = dirs.map(() => new Set()), c = new V3();
  for (let i = 0; i < tri.length; i += 3) { c.copy(dirs[tri[i]]).add(dirs[tri[i + 1]]).add(dirs[tri[i + 2]]).normalize(); const k = near(c)[0]; cellOf[i / 3] = k; for (let j = 0; j < 3; j++) touch[tri[i + j]].add(k); }
  // 把边界点挪到两块正中间，断口才不会呈锯齿
  D.forEach((d, i) => { if (touch[i].size !== 2) return; const [a, b] = [...touch[i]], g = sites[a].clone().sub(sites[b]); for (let q = 0; q < 2; q++) { const f = d.distanceTo(sites[a]) - d.distanceTo(sites[b]); d.addScaledVector(g, clamp(f, -.03, .03) * .5 / (g.length() || 1)).normalize(); } });
  const O = D.map((d, i) => d.clone().multiplyScalar(ro[i] + (vnoise(d.x * 3.1 + seed, d.y * 3.1, d.z * 3.1) - .5) * .11 + (vnoise(d.x * 9, d.y * 9 + seed, d.z * 9) - .5) * .035));
  const I = D.map((d, i) => d.clone().multiplyScalar(ri[i] + (vnoise(d.x * 12, d.y * 12, d.z * 12 + seed) - .5) * .03));
  O.forEach(p => { if (p.y < TUNE.floorY + .01) p.y = TUNE.floorY + .01; });
  const ON = O.map(() => new V3()), e1 = new V3(), e2 = new V3();
  for (let i = 0; i < tri.length; i += 3) { const [a, b, d] = [tri[i], tri[i + 1], tri[i + 2]]; e1.subVectors(O[b], O[a]); e2.subVectors(O[d], O[a]); e1.cross(e2); ON[a].add(e1); ON[b].add(e1); ON[d].add(e1); }
  ON.forEach(n => n.normalize());
  const cells = sites.map(s => ({ dir: s, P: [], N: [], K: [], c: new V3(), n: 0, tri: [] }));
  for (let i = 0; i < tri.length; i += 3) cells[cellOf[i / 3]].tri.push(tri[i], tri[i + 1], tri[i + 2]);
  const group = [];
  for (const q of cells) {
    if (!q.tri.length) continue;
    const seen = new Set(), edge = new Map(); for (const v of q.tri) if (!seen.has(v)) { seen.add(v); q.c.add(O[v]).add(I[v]); q.n += 2; } q.c.divideScalar(q.n);
    const push = (p, n, k) => { q.P.push(p.x, p.y, p.z); q.N.push(n.x, n.y, n.z); q.K.push(k); };
    for (let i = 0; i < q.tri.length; i += 3) {
      const t = [q.tri[i], q.tri[i + 1], q.tri[i + 2]]; t.forEach(v => push(O[v], ON[v], 1)); [t[0], t[2], t[1]].forEach(v => push(I[v], D[v].clone().negate(), 0));
      for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], k = b + '_' + a; if (edge.has(k)) edge.delete(k); else edge.set(a + '_' + b, [a, b]); }
    }
    for (const [a, b] of edge.values()) { const n = O[b].clone().sub(O[a]).cross(D[a]).normalize().negate(); const m = n.clone(); if (m.dot(O[a].clone().sub(q.c)) < 0) m.negate(); push(O[a], m, .5); push(I[a], m, 0); push(O[b], m, .5); push(O[b], m, .5); push(I[a], m, 0); push(I[b], m, 0); }
    const g = new T.BufferGeometry(), rest = new Float32Array(q.P), loc = rest.slice(); for (let i = 0; i < loc.length; i += 3) { loc[i] -= q.c.x; loc[i + 1] -= q.c.y; loc[i + 2] -= q.c.z; }
    g.setAttribute('position', new T.BufferAttribute(loc, 3)); g.setAttribute('aRest', new T.BufferAttribute(rest, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q.N, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(q.K, 1));
    const m = new T.Mesh(g, mudMat); m.castShadow = m.receiveShadow = true; m.position.copy(q.c); pivot.add(m);
    const hp = rnd(TUNE.hp[0], TUNE.hp[1]);
    group.push({ m, dir: q.c.clone().normalize(), home: q.c, hp, hp0: hp, alive: true, v: new V3(), w: new V3(), wob: new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), rest: 0, size: (g.computeBoundingSphere(), g.boundingSphere.radius) });
  }
  const near2 = p => { const d = p.clone().normalize(); let best = null, bd = 9; for (const c of group) { const q = c.dir.distanceTo(d); if (q < bd) { bd = q; best = c; } } return best; };
  // 快速查询外表面半径
  const N = 48, tab = new Float32Array(N * N * 2).fill(1.2); O.forEach(p => { const r = p.length(), u = Math.floor((Math.atan2(p.z, p.x) / 6.28319 + .5) * (N * 2 - .01)), v = Math.floor(Math.acos(p.y / r) / Math.PI * (N - .01)); tab[u + v * N * 2] = r; });
  const R = p => { const r = p.length() || 1; return tab[clamp(Math.floor((Math.atan2(p.z, p.x) / 6.28319 + .5) * (N * 2 - .01)), 0, N * 2 - 1) + N * 2 * Math.floor(Math.acos(clamp(p.y / r, -1, 1)) / Math.PI * (N - .01))]; };
  G.cx.fillStyle = '#000'; G.cx.fillRect(0, 0, 1024, 512); G.tex.needsUpdate = true;
  shell = { cells: group, at: near2, R, gone: 0, falling: null };
}
function drawCrack(dir, power, thin) {
  const x = G.cx; x.lineCap = 'round'; x.globalCompositeOperation = 'lighten';
  const go = (d, t, len, w, depth) => {
    d = d.clone(); t = t.clone(); let pu, pv;
    for (let s = 0; s <= len; s += .035) {
      const u = (Math.atan2(d.z, d.x) / 6.28319 + .5) * 1024, v = Math.acos(clamp(d.y, -1, 1)) / Math.PI * 512;
      if (pu !== undefined && Math.abs(u - pu) < 300) { x.lineWidth = Math.max(1, w * (1 - .7 * s / len)); x.strokeStyle = `rgb(255,${thin * 255 | 0},0)`; x.beginPath(); x.moveTo(pu, pv); x.lineTo(u, v); x.stroke(); }
      pu = u; pv = v; if (Math.random() < .4) t.applyAxisAngle(d, rnd(-.7, .7));
      t.addScaledVector(d, -t.dot(d)).normalize(); d.addScaledVector(t, .035).normalize();
      if (depth < 2 && Math.random() < .13) go(d, t.clone().applyAxisAngle(d, rnd(.5, 1.1) * (Math.random() < .5 ? 1 : -1)), (len - s) * .6, w * .7, depth + 1);
    }
  };
  const t = new V3(dir.y, dir.z, dir.x).cross(dir).normalize(), k = 4 + (power * 3 | 0), a0 = rnd(6.28);
  for (let i = 0; i < k; i++) go(dir, t.clone().applyAxisAngle(dir, a0 + i * 6.283 / k + rnd(-.3, .3)), rnd(.18, .34) + power * .35, 2 + power * 1.3, 0);
  x.globalCompositeOperation = 'source-over'; G.tex.needsUpdate = true;
}

/* ───────── 尘与渣 ───────── */
const ND = 260, dust = { i: 0, p: new Float32Array(ND * 3), a: new Float32Array(ND), s: new Float32Array(ND), c: new Float32Array(ND * 3), v: Array.from({ length: ND }, () => new V3()), l: new Float32Array(ND), L: new Float32Array(ND).fill(1), S: new Float32Array(ND) };
{ const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(dust.p, 3)); g.setAttribute('a', new T.BufferAttribute(dust.a, 1)); g.setAttribute('s', new T.BufferAttribute(dust.s, 1)); g.setAttribute('c', new T.BufferAttribute(dust.c, 3));
  dust.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'attribute float a,s;attribute vec3 c;varying float A;varying vec3 C;uniform float k;void main(){A=a;C=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*k/-m.z;}', fragmentShader: 'varying float A;varying vec3 C;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(C,A*smoothstep(1.,0.,d));}' })); dust.m.frustumCulled = false; dust.m.renderOrder = 5; scene.add(dust.m); }
function puff(p, n, sp, size, life, col = [.62, .46, .33], al = .4, up = .3) { for (let q = 0; q < n; q++) { const i = dust.i = (dust.i + 1) % ND; dust.p.set([p.x + rnd(-.05, .05), p.y + rnd(-.05, .05), p.z + rnd(-.05, .05)], i * 3); dust.v[i].set(rnd(-1, 1), rnd(-.6, 1) + up, rnd(-1, 1)).multiplyScalar(sp * rnd(.4, 1)); dust.l[i] = dust.L[i] = life * rnd(.6, 1.2); dust.S[i] = size * rnd(.6, 1.3); dust.c.set(col, i * 3); dust.a[i] = al; dust.v[i].al = al; } }
const NC = 130, crumbs = { i: 0, m: new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#8a6243', roughness: 1 }), NC), o: Array.from({ length: NC }, () => ({ p: new V3(0, -9, 0), v: new V3(), r: new V3(), s: 0, on: false })) };
crumbs.m.castShadow = true; crumbs.m.frustumCulled = false; scene.add(crumbs.m);
function spill(p, n, sp, dir) { for (let q = 0; q < n; q++) { const o = crumbs.o[crumbs.i = (crumbs.i + 1) % NC]; o.p.copy(p).add(new V3(rnd(-.08, .08), rnd(-.08, .08), rnd(-.08, .08))); o.v.set(rnd(-1, 1), rnd(0, 1.4), rnd(-1, 1)).multiplyScalar(sp); if (dir) o.v.addScaledVector(dir, sp * 1.2); o.r.set(rnd(6), rnd(6), rnd(6)); o.s = rnd(.012, .042); o.on = true; } }

/* ───────── 小木槌 ───────── */
const mallet = new T.Group(); {
  const w = new T.MeshPhysicalMaterial({ color: '#8c4a22', roughness: .45, clearcoat: .5 }), w2 = new T.MeshStandardMaterial({ color: '#c08a4e', roughness: .6 }), b = new T.MeshStandardMaterial({ color: '#d2a04a', metalness: 1, roughness: .3 });
  const head = new T.Mesh(new T.CylinderGeometry(.135, .135, .36, 28), w), r1 = new T.Mesh(new T.CylinderGeometry(.139, .139, .03, 28), b), r2 = r1.clone(), h = new T.Mesh(new T.CylinderGeometry(.032, .042, 1.5, 14), w2);
  head.position.y = .18; r1.position.y = .05; r2.position.y = .31; h.rotation.z = -Math.PI / 2; h.position.set(.78, .18, 0); mallet.add(head, r1, r2, h); mallet.traverse(o => { o.castShadow = !!o.isMesh; }); mallet.visible = false; scene.add(mallet);
}
const M = { p: new V3(), n: new V3(0, 0, 1), lift: 1, to: 1, show: 0 };
function poseMallet() {
  mallet.visible = M.show > .02; if (!mallet.visible) return;
  const n = M.n, right = new V3(1, -.75, .55).addScaledVector(n, -new V3(1, -.75, .55).dot(n)).normalize(), z = right.clone().cross(n).normalize();
  mallet.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, n, z));
  mallet.rotateZ(-M.lift * .55); mallet.position.copy(M.p).addScaledVector(n, .02 + M.lift * .5); mallet.scale.setScalar(Math.min(1, M.show * 1.4) * .82);
}

/* ───────── 界面 ───────── */
let hintNow = '';
function hint(t) { if (t === hintNow) return; hintNow = t; const e = $('hint'); e.style.opacity = 0; setTimeout(() => { e.textContent = hintNow; e.style.opacity = hintNow ? 1 : 0; }, 180); }
function say(t) { const e = $('say'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
$('snd').onclick = () => { const on = Snd.toggle(); $('snd').textContent = on ? '声音开' : '声音关'; $('snd').setAttribute('aria-pressed', on); };

/* ───────── 射线 ───────── */
const ray = new T.Raycaster(), inv = new T.Matrix4();
function localRay(x, y) { ray.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); pivot.updateMatrixWorld(); inv.copy(pivot.matrixWorld).invert(); const o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv); return { o, d }; }
function pick(x, y) {
  const { o, d } = localRay(x, y), b = Beast.march(o.x, o.y, o.z, d.x, d.y, d.z), bt = b ? o.distanceTo(new V3(...b)) : 1e9;
  if (G.stage === 'knock') { const p = new V3(); for (let t = o.length() - 1.8; t < Math.min(bt, o.length() + .4); t += .02) { p.copy(o).addScaledVector(d, t); if (p.length() < shell.R(p)) { const c = shell.at(p); if (c.alive) return { cell: c, p, n: p.clone().normalize() }; } } }
  return b ? { p: new V3(...b), n: new V3(...Beast.grad(...b, .02)) } : null;
}

/* ───────── 敲 ───────── */
function detach(c, power, from) {
  if (!c.alive) return; c.alive = false; shell.gone++;
  const wp = new V3(); c.m.getWorldPosition(wp); scene.attach(c.m);
  const out = c.dir.clone().transformDirection(pivot.matrixWorld);
  c.v.copy(out).multiplyScalar(.7 + power * 1.9).add(new V3(rnd(-.4, .4), .5 + power * 1.1, rnd(-.1, .5))); c.w.set(rnd(-5, 5), rnd(-4, 4), rnd(-5, 5)).multiplyScalar(.5 + power);
  puff(wp, 4, .5 + power * .5, .5, 1.0); spill(wp, 4, .8 + power, out);
}
function strike(hit, power) {
  power = clamp(power); const heavy = power > .12, dmg = heavy ? lerp(1.3, TUNE.heavyDamage, power) : TUNE.tapDamage;
  G.taps++; if (heavy) G.heavies++;
  const wp = hit.p.clone().applyMatrix4(pivot.matrixWorld), wn = hit.n.clone().transformDirection(pivot.matrixWorld);
  M.p.copy(wp); M.n.copy(wn); M.lift = 0; M.to = .8; M.show = 1.6;
  if (!hit.cell) { // 敲在瓷上
    if (heavy) { addCrack(hit.p, power); } else { Snd.ding(); G.stress += TUNE.tapStress; buzz(6); if (G.stress >= 1) { G.stress = 0; addCrack(hit.p, .2); } }
    G.freeze = .05; return;
  }
  const c = hit.cell, over = dmg - c.hp, thin = 1 - clamp((c.hp - .4) / 2.6);
  Snd.knock(thin, power); buzz(heavy ? 28 : 9);
  drawCrack(hit.p.clone().normalize(), power, clamp(1 - (c.hp - dmg) / 1.2, 0, 1) * .8);
  puff(wp, heavy ? 16 : 6, heavy ? 1 : .5, heavy ? .75 : .45, .9); spill(wp, heavy ? 12 : 5, heavy ? 1.7 : .9, wn);
  let broke = 0; const reachR = .62 + power * .42;
  for (const q of shell.cells) if (q.alive) { const dist = q === c ? 0 : q.dir.distanceTo(hit.p.clone().normalize()); if (q !== c && dist > reachR) continue; q.hp -= q === c ? dmg : dmg * TUNE.splash * (1 - dist / reachR) * 1.4; q.kick = 1; if (q.hp <= 0) { detach(q, .25 + power * .75); broke++; } }
  if (broke) Snd.crumble(3 + broke * 3);
  if (over > TUNE.overkill) { const o = hit.p.clone(), d = o.clone().normalize().negate(), b = Beast.march(o.x, o.y, o.z, d.x, d.y, d.z); if (b) setTimeout(() => addCrack(new V3(...b), power), 70); }
  G.shake = Math.max(G.shake, .12 + power * .75); G.freeze = heavy ? .075 : .02;
  if (G.taps === 1) hint('按住蓄力，敲得更重'); else if (G.taps === 7) hint('听声音：闷的厚，脆的薄'); else if (G.taps === 13) hint('');
  if (shell.gone >= shell.cells.length * TUNE.collapseAt) collapse(); else face();
}
// 正面敲空了就转向泥还多的一侧
function face() {
  const cnt = y => { let s = 0; for (const c of shell.cells) if (c.alive) { const z = -c.dir.x * Math.sin(y) + c.dir.z * Math.cos(y); if (z > .45) s++; } return s; };
  if (cnt(G.yawTo) > 4) return; let by = G.yawTo, b = cnt(by) + 1; for (let i = -5; i <= 6; i++) { const y = G.yawTo + i * .5236, s = cnt(y) - Math.abs(i) * .35; if (s > b) { b = s; by = y; } } G.yawTo = by;
}
function collapse() {
  G.stage = 'fall'; hint(''); G.fallT = 0; const left = shell.cells.filter(c => c.alive); left.forEach(c => { c.delay = .12 + (1 - (c.dir.y + 1) / 2) * .55 + rnd(.12); }); Snd.collapse(); G.shake = .9; buzz([30, 40, 60]);
}
function startSweep() { G.stage = 'sweep'; G.yawTo = Math.round(G.yaw / 6.28319) * 6.28319 - .7; hint('用手指扫掉浮土'); G.zoomTo = .84; G.spin = .35; M.show = 0; }
function brushAt(x, y, dt, v) {
  const h = pick(x, y); if (!h) return; const P = data.pos, r = .30, r2 = r * r; let took = 0;
  for (let i = 0; i < NV; i++) { if (dirt[i] <= 0) continue; const a = P[i * 3] - h.p.x, b = P[i * 3 + 1] - h.p.y, c = P[i * 3 + 2] - h.p.z, d = a * a + b * b + c * c; if (d < r2) { const k = (1 - d / r2) * dt; took += Math.min(dirt[i], k); dirt[i] = Math.max(0, dirt[i] - k); } }
  if (took > 2) { dirtAttr.needsUpdate = true; const w = h.p.clone().applyMatrix4(pivot.matrixWorld); if (Math.random() < .6) puff(w, 1, .5, .42, .8, [.6, .44, .31], .32, .5); if (Math.random() < .25) spill(w, 1, .7); }
}
function startGold() {
  G.spin = 0; if (!cracks.length) { say('一道裂都没有'); return wake(); }
  G.stage = 'gold'; hint('沿着裂缝描，把它补成金色'); G.notes = 0; G.idle = 0; G.yawTo = G.yaw; faceCrack();
}
function faceCrack() {
  let b = -1, by = G.yawTo; for (let i = 0; i < 24; i++) { const y = G.yaw + (i - 12) * .2618; let s = -Math.abs(i - 12) * .4; for (const c of cracks) if (!c.done) for (const q of c.pts) { const z = -q.n.x * Math.sin(y) + q.n.z * Math.cos(y); if (z > .35) s += z; } if (s > b) { b = s; by = y; } } G.yawTo = by;
}
function paint(x, y) {
  const h = pick(x, y); if (!h) return; let hit = 0;
  for (const c of cracks) { if (c.done) continue; let n = 0; for (const q of c.pts) { if (!q.to && q.p.distanceTo(h.p) < .17) { q.to = 1; hit++; } n += q.to; } if (n > c.pts.length * .62) { c.done = true; c.pts.forEach(q => q.to = 1); Snd.seal(); buzz(15); const w = c.pts[0].p.clone().applyMatrix4(pivot.matrixWorld); puff(w, 14, .8, .16, 1.1, [1, .74, .3], .9, .4); if (cracks.every(c => c.done)) { hint(''); G.stage = 'goldEnd'; G.wait = .9; } else setTimeout(faceCrack, 250); } }
  if (hit) { G.idle = 0; G.gAcc = (G.gAcc || 0) + hit; if (G.gAcc > 5) { G.gAcc = 0; Snd.gold(G.notes++); } puff(h.p.clone().applyMatrix4(pivot.matrixWorld), 2, .35, .1, .7, [1, .76, .34], .9, .4); }
}
function wake() { G.stage = 'wake'; hint(''); G.yawTo = Math.round(G.yaw / 6.28319) * 6.28319 - .28; G.wakeT = 0; G.glowTo = 1; G.zoomTo = .80; Snd.wake(); }

/* ───────── 结算卡 ───────── */
function verdict(n) { return n === 0 ? '完璧。你这手，适合修钟表' : n <= 3 ? '略有心事，但很贵气' : n <= 8 ? '金子比瓷多' : '考古队请你先出去'; }
async function finish() {
  G.stage = 'end'; const W = 900, H = 1200, k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d');
  crumbs.m.visible = false; dust.m.visible = false;
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); cam.aspect = W / H; cam.fov = 32; cam.position.set(0, .62, 6.1); cam.lookAt(0, -.27, 0); cam.updateProjectionMatrix(); dust.m.material.uniforms.k.value = 0;
  renderer.render(scene, cam); x.drawImage(canvas, 0, 0, W, H); crumbs.m.visible = dust.m.visible = true; resize(); place(); 
  try { await Promise.race([document.fonts.load('700 60px Knock', '敲'), new Promise(r => setTimeout(r, 800))]); } catch {}
  const F = 'Knock,"Songti SC","Noto Serif CJK SC",serif', g = x.createLinearGradient(0, 860, 0, H); g.addColorStop(0, 'rgba(26,7,5,0)'); g.addColorStop(1, 'rgba(26,7,5,.75)'); x.fillStyle = g; x.fillRect(0, 860, W, 340);
  const v = verdict(G.cracks); x.fillStyle = '#f3e9d8'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '700 34px ' + F; x.fillText('敲开它', 60, 92);
  let s = 66; do { x.font = `700 ${s}px ` + F; s -= 2; } while (x.measureText(v).width > W - 120); x.fillText(v, 60, 1066);
  x.font = '700 34px ' + F; x.fillStyle = '#e3b45a'; x.fillText(G.cracks ? `裂了 ${G.cracks} 道，全补成了金` : '一道裂都没有', 60, 1128);
  x.fillStyle = '#f3e9d8'; x.textAlign = 'right'; x.fillText(`共敲 ${G.taps} 下`, W - 60, 1128);
  $('card').src = k.toDataURL('image/jpeg', .9); $('card').alt = v; $('end').classList.add('on');
}
$('again').onclick = () => { Snd.blip(); start(); };

/* ───────── 手势 ───────── */
const ptr = { on: false };
canvas.addEventListener('pointerdown', e => {
  e.preventDefault(); Snd.init(); if (ptr.on) return; try { canvas.setPointerCapture(e.pointerId); } catch {}
  Object.assign(ptr, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: G.t, drag: false, hit: null, full: false });
  if (G.stage === 'knock') { ptr.hit = pick(ptr.x, ptr.y); if (ptr.hit) { M.p.copy(ptr.hit.p).applyMatrix4(pivot.matrixWorld); M.n.copy(ptr.hit.n).transformDirection(pivot.matrixWorld); M.lift = .5; M.to = .6; M.show = 1.6; } }
  if (G.stage === 'sweep') brushAt(ptr.x, ptr.y, .35, 1); if (G.stage === 'gold') paint(ptr.x, ptr.y);
});
canvas.addEventListener('pointermove', e => {
  if (!ptr.on || e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, L = Math.hypot(dx, dy);
  if (G.stage === 'knock') { if (!ptr.drag && Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) > 16) { ptr.drag = true; M.show = 0; } if (ptr.drag) { G.yawTo += dx * .009; } }
  else if (G.stage === 'wake') { G.yawTo += dx * .009; }
  else if (G.stage === 'sweep' || G.stage === 'gold') { const n = Math.min(6, Math.ceil(L / 14)); for (let i = 1; i <= n; i++) { const x = ptr.x + dx * i / n, y = ptr.y + dy * i / n; G.stage === 'sweep' ? brushAt(x, y, .34, 1) : G.stage === 'gold' && paint(x, y); } if (G.stage === 'sweep') Snd.brush(clamp(L / 22)); }
  ptr.x = e.clientX; ptr.y = e.clientY;
});
const up = e => {
  if (!ptr.on || e.pointerId !== ptr.id) return; ptr.on = false; $('ring').style.opacity = 0; Snd.brush(0);
  if (e.type === 'pointercancel') { M.show = 0; return; }
  if (G.stage === 'knock' && !ptr.drag) { const ms = (G.t - ptr.t) * 1000, h = pick(ptr.x, ptr.y); if (h) strike(h, ms < 230 ? 0 : clamp((ms - 230) / TUNE.chargeMs + .15)); }
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());

/* ───────── 每帧 ───────── */
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dust.m.material.uniforms.k.value = innerHeight * dpr * 1.7; }
addEventListener('resize', resize);
function place() {
  const need = 2.95, h = Math.tan(cam.fov * Math.PI / 360) * 2, D = Math.max(7.2, need / (h * cam.aspect)) * G.zoom, s = calm ? 0 : G.shake * .055;
  cam.position.set(rnd(-s, s), D * .11 + rnd(-s, s), D); cam.lookAt(rnd(-s, s), -.16, 0);
}
const q0 = new T.Object3D();
function step(real) {
  G.t += real; if (G.freeze > 0) { G.freeze -= real; G.scale = .04; } else G.scale = 1; const dt = real * G.scale;
  G.shake *= Math.exp(-real * 9); G.zoom = lerp(G.zoom, G.zoomTo, 1 - Math.exp(-real * 2.6)); G.glow = lerp(G.glow, G.glowTo, 1 - Math.exp(-real * 2)); U.uGlow.value = G.glow; G.bg.uniforms.uG.value = G.glow; key.intensity = 3.3 + G.glow * .7;
  if (G.spin) G.yawTo += G.spin * dt; G.yaw = lerp(G.yaw, G.yawTo, 1 - Math.exp(-real * 5)); pivot.rotation.y = G.yaw;
  // 蓄力
  let ch = 0; if (ptr.on && !ptr.drag && G.stage === 'knock' && ptr.hit) { const ms = (G.t - ptr.t) * 1000; ch = clamp((ms - 230) / TUNE.chargeMs); if (ms > 230) { const r = $('ring'); r.style.opacity = 1; r.style.left = ptr.x + 'px'; r.style.top = ptr.y + 'px'; $('arc').style.strokeDashoffset = 251.3 * (1 - ch); M.to = .6 + ch * .7; M.show = 1.6; if (ch >= 1 && !ptr.full) { ptr.full = true; Snd.blip(); buzz(12); } } }
  pivot.position.x = calm ? 0 : Math.sin(G.t * 71) * ch * .008;
  M.lift = lerp(M.lift, M.to, 1 - Math.exp(-real * 14)); if (!ptr.on || ptr.drag) M.show = Math.max(0, M.show - real * 3.4); poseMallet();
  // 泥块
  if (shell) for (const c of shell.cells) {
    if (c.alive) {
      c.kick = Math.max(0, (c.kick || 0) - real * 7); const loose = 1 - clamp(c.hp / c.hp0), o = loose * .045 + c.kick * .012; c.m.position.copy(c.home).addScaledVector(c.dir, o); c.m.rotation.set(c.wob.x * loose * .09, c.wob.y * loose * .09, c.wob.z * loose * .09);
      if (G.stage === 'fall' && (c.delay -= dt) <= 0) detach(c, .12);
    } else if (c.m.visible) {
      if (!c.rest) { c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
        // 别穿过小兽
        const hx = Math.hypot(c.m.position.x, c.m.position.z); if (hx < 1.02 && c.m.position.y < .6) { const k = (1.02 - hx) * 6 * dt / (hx || 1); c.v.x += c.m.position.x * k * 6; c.v.z += c.m.position.z * k * 6; }
        const fy = TUNE.floorY + c.size * .62; if (c.m.position.y < fy) { c.m.position.y = fy; if (c.v.y < -.9) puff(c.m.position, 2, .4, .4, .7, undefined, .28); c.v.y *= -.22; c.v.x *= .55; c.v.z *= .55; c.w.multiplyScalar(.4); if (Math.abs(c.v.y) < .35) c.rest = .001; } }
      else { c.rest += dt; if (c.rest > (G.stage === 'knock' ? 2.2 : .5)) { const s = c.m.scale.x - dt * 1.6; if (s <= .02) c.m.visible = false; else c.m.scale.setScalar(s); } }
    }
  }
  // 尘、渣
  for (let i = 0; i < ND; i++) if (dust.l[i] > 0) { dust.l[i] -= dt; const v = dust.v[i], k = clamp(dust.l[i] / dust.L[i]); v.multiplyScalar(Math.exp(-dt * 2.2)); dust.p[i * 3] += v.x * dt; dust.p[i * 3 + 1] += (v.y - .06) * dt; dust.p[i * 3 + 2] += v.z * dt; dust.a[i] = v.al * k * k; dust.s[i] = dust.S[i] * (1.7 - k * .8); } else dust.a[i] = 0;
  for (const k of ['position', 'a', 's', 'c']) dust.m.geometry.attributes[k].needsUpdate = true;
  crumbs.o.forEach((o, i) => { if (o.on) { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < TUNE.floorY + o.s * .5) { o.p.y = TUNE.floorY + o.s * .5; o.v.y *= -.3; o.v.x *= .6; o.v.z *= .6; } o.r.x += o.v.length() * dt * 3; if (G.stage === 'wake' || G.stage === 'gold') o.s *= Math.exp(-dt * 2); } q0.position.copy(o.p); q0.rotation.set(o.r.x, o.r.y, o.r.z); q0.scale.setScalar(Math.max(o.s, 1e-5)); q0.updateMatrix(); crumbs.m.setMatrixAt(i, q0.matrix); }); crumbs.m.instanceMatrix.needsUpdate = true;
  // 金
  let pul = 0; if (G.stage === 'gold') pul = .5 + .5 * Math.sin(G.t * 4.5); G.uPulse.uPulse.value = lerp(G.uPulse.uPulse.value, pul, .2);
  for (const c of cracks) { let ch2 = false; for (const q of c.pts) if (q.g < q.to) { q.g = Math.min(1, q.g + real * 3.2); for (let j = 0; j < c.S; j++) c.ga.array[q.v + j] = q.g; ch2 = true; } if (ch2) c.ga.needsUpdate = true; }
  // 流程
  if (G.stage === 'fall') { G.fallT += dt; if (G.fallT > 1.5) startSweep(); }
  if (G.stage === 'sweep') { let n = 0; for (let i = 0; i < NV; i++) if (dirt[i] < .3) n++; G.clean = n / NV; if (G.clean > TUNE.sweepDone) { G.stage = 'blow'; G.wait = .8; hint(''); Snd.brush(.8); setTimeout(() => Snd.brush(0), 400); puff(new V3(0, .2, .7), 24, 1.6, .8, 1.1, [.62, .47, .34], .3, .5); } }
  if (G.stage === 'blow') { for (let i = 0; i < NV; i++) if (dirt[i] > 0) dirt[i] = Math.max(0, dirt[i] - real * 1.7); dirtAttr.needsUpdate = true; if ((G.wait -= real) < 0) { startGold(); } }
  // 藏在缝隙里、描不到的裂纹：停 5 秒没进展就自动补上一道，保证不会卡关
  if (G.stage === 'gold' && (G.idle += real) > 5) {
    G.idle = 3.5; const c = cracks.find(c => !c.done); if (c) { c.done = true; c.pts.forEach(q => q.to = 1); Snd.seal(); }
    if (cracks.every(c => c.done)) { hint(''); G.stage = 'goldEnd'; G.wait = .9; } else faceCrack();
  }
  if (G.stage === 'goldEnd' && (G.wait -= real) < 0) wake();
  if (G.stage === 'wake') { G.wakeT += real; const t = G.wakeT; G.eye = t < 1.1 ? 0 : t < 1.35 ? (t - 1.1) * 2 : t < 1.5 ? .5 - (t - 1.35) * 3 : Math.min(1, (t - 1.5) * 5); if (t > 2.6 && t < 2.78) G.eye = Math.abs(t - 2.69) / .09; if (t > 1.7 && !G.said) { G.said = 1; say('它醒了'); puff(new V3(0, .5, .6), 26, 1.3, .13, 1.6, [1, .85, .55], .9, .5); } if (t > 4.3) finish(); }
  for (const e of eyes) { const show = dirt[e.near] < .35 && G.stage !== 'knock' && G.stage !== 'fall'; e.g.visible = show; e.e.scale.y = lerp(.012, .10, G.eye); e.hi.visible = G.eye > .55; mouth.visible = show; }
  place();
}
let last = 0, slow = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (G.stage === 'end') return; const dt = clamp(raw, .001, .05);
  step(dt); if (G.stage !== 'end') renderer.render(scene, cam);
  // 卡顿的手机自动降一档清晰度
  if (raw < .3 && ++frames > 40) { slow = raw > .027 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 0; resize(); } }
}
function start() {
  $('end').classList.remove('on'); if (shell) for (const c of shell.cells) { c.m.removeFromParent(); c.m.geometry.dispose(); }
  for (const c of cracks) { c.m.removeFromParent(); c.m.geometry.dispose(); } cracks = []; dirt.fill(1); dirtAttr.needsUpdate = true; crumbs.o.forEach(o => { o.on = false; o.s = 0; o.p.y = -9; });
  Object.assign(G, { cracks: 0, taps: 0, heavies: 0, stress: 0, yaw: -.3, yawTo: 0, spin: 0, zoom: .93, zoomTo: 1, glow: 0, glowTo: 0, eye: 0, said: 0, clean: 0, freeze: 0, shake: 0 });
  buildShell(); G.stage = 'knock'; hintNow = ''; hint('点一下泥壳'); last = performance.now();
}
resize(); start(); requestAnimationFrame(loop);
