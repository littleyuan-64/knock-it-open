'use strict';
// 敲开它。流程 knock → sweep → gold → wake → end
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
  floorY: -.9,          // 木座顶面
  tableY: -1.12         // 漆桌面
};
const floorAt = (x, z) => Math.hypot(x, z) < 1.42 ? TUNE.floorY : TUNE.tableY;

/* ───────── 四只小兽：加新的一只，改这里和 beast.js ───────── */
// glaze: 薄处 / 本色 / 积釉 / 露胎 / 窑变色；shell: 干面两色 / 断面两色 / 裂光
const KINDS = [
  { id: 'lion', name: '青瓷小兽', shellName: '泥壳', eye: [.225, .335, .082, .10], eyeC: '#120b08', mouth: [.125, .118, .026, 2, '#2a1a12'],
    glaze: [[.60, .74, .60], [.33, .56, .445], [.17, .41, .325], [.42, .17, .08], [.2, .5, .4]], flow: 0, star: 0, sub: [.20, .42, .34], mot: [-.56, -.14, .25],
    shell: [[.245, .15, .092], [.445, .32, .207], [.25, .125, .07], [.40, .22, .125], [.22, .75, .58]], rough: .96, dust: [.62, .46, .33], crumb: '#8a6243', snd: { p: 1, glass: 0, body: 1 },
    sky: ['#3a0f0c', '#7c2416', '#d9793f'], moon: ['#ffd9a0', .30], hills: ['#8f3420', '#6d2217', '#4a1510', '#330e0b'], table: '#4d130e', rim: '#a9e2da', air: [[1, .78, .4], -.05, .035], halo: .75 },
  { id: 'rabbit', name: '甜白玉兔', shellName: '冰壳', eye: [.205, .30, .072, .092], eyeC: '#5c0f1a', mouth: [.075, .095, .020, 2, '#7a3a3a'],
    glaze: [[.80, .76, .68], [.62, .625, .60], [.27, .40, .50], [.62, .42, .32], [.9, .8, .8]], flow: 0, star: 0, sub: [.40, .42, .46], mot: [-.55, -.06, .24],
    shell: [[.17, .37, .54], [.50, .70, .82], [.12, .32, .50], [.36, .60, .76], [.45, .95, 1.3]], rough: .24, dust: [.82, .90, .97], crumb: '#b9d8ea', snd: { p: 1.45, glass: .11, body: .55 },
    sky: ['#0c1a33', '#1d3a5f', '#6f9dbb'], moon: ['#fdf6df', .38], hills: ['#4d7896', '#335a7a', '#1f3f5e', '#132a45'], table: '#16304a', rim: '#bfe0ff', air: [[1, 1, 1], -.28, .05], halo: .4 },
  { id: 'toad', name: '窑变金蟾', shellName: '煤壳', eye: [.37, .345, .115, .12], eyeC: '#e8a52c', pupil: [.7, .32], mouth: [.50, -.055, .055, 1, '#2a0710'],
    glaze: [[.55, .33, .24], [.27, .018, .030], [.07, .006, .03], [.30, .13, .07], [.12, .24, .47]], flow: 1, star: 0, sub: [.30, .06, .12], mot: [-.60, -.18, .23],
    shell: [[.022, .021, .024], [.085, .08, .085], [.012, .011, .013], [.05, .045, .045], [2.6, .75, .12]], rough: .52, dust: [.20, .18, .18], crumb: '#2b2827', snd: { p: 1.22, glass: .035, body: .8 },
    sky: ['#120b12', '#3a1620', '#c4501f'], moon: ['#ff9a4a', .26], hills: ['#6b2420', '#451a1f', '#2a1219', '#180b11'], table: '#241014', rim: '#ff9e63', air: [[1, .5, .14], .32, .035], halo: .7 },
  { id: 'dragon', name: '曜变小龙', shellName: '夜岩', eye: [.225, .315, .088, .105], eyeC: '#ffc84a', pupil: [.30, .8], mouth: [.17, .035, .022, 1, '#e3b45a'],
    glaze: [[.16, .13, .16], [.018, .02, .045], [.004, .005, .014], [.20, .10, .06], [.05, .2, .6]], flow: 0, star: 1, sub: [.10, .22, .60], mot: [-.60, -.08, .22],
    shell: [[.07, .06, .115], [.20, .18, .29], [.05, .035, .09], [.15, .11, .24], [.5, .55, 2.0]], rough: .70, dust: [.42, .38, .58], crumb: '#4a4263', snd: { p: .82, glass: .06, body: 1.1 },
    sky: ['#070716', '#1c1a48', '#5a4c9c'], moon: ['#cfd4ff', .30], hills: ['#3f3a80', '#2b2862', '#1a1944', '#0f0e2b'], table: '#15122e', rim: '#8fa0ff', air: [[.75, .85, 1], .05, .04], halo: .5, secret: true }
];
let K = KINDS[0];

const G = { stage: 'boot', cracks: 0, taps: 0, heavies: 0, t: 0, scale: 1, freeze: 0, shake: 0, yaw: 0, yawTo: 0, spin: 0, zoom: 1, zoomTo: 1, glow: 0, glowTo: 0, stress: 0, eye: 0, squash: 0, quiet: 0 };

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

// 背景：山水画，每只小兽一幅
const bgC = document.createElement('canvas'); bgC.width = 1024; bgC.height = 1536; const bgT = new T.CanvasTexture(bgC); bgT.colorSpace = T.SRGBColorSpace; bgT.generateMipmaps = false; bgT.minFilter = T.LinearFilter; scene.background = bgT;
function fitBg(a) { const c = 1024 / 1536; if (a < c) { bgT.repeat.set(a / c, 1); bgT.offset.set((1 - a / c) / 2, 0); } else { bgT.repeat.set(1, c / a); bgT.offset.set(0, (1 - c / a) * .55); } bgT.updateMatrix(); }
function paintBg(k) {
  const x = bgC.getContext('2d'), W = 1024, H = 1536; x.globalAlpha = 1; x.setLineDash([]);
  let g = x.createLinearGradient(0, 0, 0, H * .62); g.addColorStop(0, k.sky[0]); g.addColorStop(.55, k.sky[1]); g.addColorStop(1, k.sky[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (k.id === 'dragon' || k.id === 'rabbit') for (let i = 0; i < 170; i++) { x.globalAlpha = rnd(.15, .9); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd(W), rnd(H * .42), rnd(.6, 2.3), 0, 7); x.fill(); } x.globalAlpha = 1;
  const mx = W * .5, my = H * .315, R = W * k.moon[1] * .72;
  g = x.createRadialGradient(mx, my, R * .8, mx, my, R * 2.5); g.addColorStop(0, k.moon[0] + '88'); g.addColorStop(1, k.moon[0] + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createLinearGradient(0, my - R, 0, my + R); g.addColorStop(0, k.moon[0]); g.addColorStop(1, k.moon[0] + '70'); x.fillStyle = g; x.beginPath(); x.arc(mx, my, R, 0, 7); x.fill();
  // 流云：几组平行弧线
  const cloud = (cx, cy, w, al) => { x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.globalAlpha = al * (1 - i * .16); x.strokeStyle = k.moon[0]; x.lineWidth = 13 - i * 2; const y = cy + i * 20, o = (i % 2 ? 46 : 0) + i * 14; x.beginPath(); x.moveTo(cx - w / 2 + o, y); x.lineTo(cx + w / 2 - o * .6, y); x.stroke(); } x.globalAlpha = 1; };
  cloud(300, 330, 330, .20); cloud(760, 560, 380, .22); cloud(700, 170, 260, .12); cloud(250, 700, 300, .16);
  // 山：石青石绿的渐层，加一道金线
  const seed = KINDS.indexOf(k) * 17 + 3;
  k.hills.forEach((c, i) => { const base = H * (.45 + i * .058), amp = 190 - i * 26, pts = []; for (let u = 0; u <= W; u += 6) { const q = u / W; let v = 0; for (let o = 0; o < 4; o++) v += Math.abs(Math.sin(q * (3.1 + i * .9) * (1.9 ** o) + seed * (o + 1.3) + i * 2.4)) * .5 ** o; const mid = 1 - .55 * Math.exp(-(((q - .5) / .17) ** 2)); pts.push([u, base - amp * (v / 1.9) * mid]); }
    const path = () => { x.beginPath(); pts.forEach((p, j) => j ? x.lineTo(...p) : x.moveTo(...p)); };
    path(); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); g = x.createLinearGradient(0, base - amp, 0, base + 130); g.addColorStop(0, c); g.addColorStop(1, k.sky[2] + (i < 3 ? 'aa' : '00')); x.fillStyle = i < 3 ? g : c; x.fill();
    path(); x.globalAlpha = .55 - i * .08; x.strokeStyle = '#f0c879'; x.lineWidth = 2.4; x.stroke(); x.globalAlpha = 1; });
  bgT.needsUpdate = true;
}
// 漆桌、木座
const tableMat = new T.MeshPhysicalMaterial({ color: '#4d130e', roughness: .30, clearcoat: .9, clearcoatRoughness: .16 }), goldTrim = new T.MeshStandardMaterial({ color: '#d9a04a', metalness: 1, roughness: .3 });
{
  const t = new T.Mesh(new T.CylinderGeometry(3.5, 3.4, .16, 96), tableMat); t.position.y = TUNE.tableY - .08; t.receiveShadow = true; scene.add(t);
  for (const [r, w] of [[3.36, .012], [3.22, .006], [1.86, .008]]) { const g = new T.Mesh(new T.TorusGeometry(r, w, 6, 128), goldTrim); g.rotation.x = Math.PI / 2; g.scale.z = .3; g.position.y = TUNE.tableY + .001; scene.add(g); }
  const prof = [[0, 0], [1.38, 0], [1.43, -.022], [1.43, -.05], [1.35, -.075], [1.30, -.11], [1.35, -.15], [1.47, -.175], [1.47, -.22], [0, -.22]].map(p => new T.Vector2(...p)).reverse();
  const st = new T.Mesh(new T.LatheGeometry(prof, 72), new T.MeshPhysicalMaterial({ color: '#5a2c17', roughness: .42, clearcoat: .6, clearcoatRoughness: .25, side: T.DoubleSide })); st.position.y = TUNE.floorY; st.castShadow = st.receiveShadow = true; scene.add(st);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, b = new T.Mesh(new T.SphereGeometry(.026, 10, 8), goldTrim); b.position.set(Math.cos(a) * 1.315, TUNE.floorY - .11, Math.sin(a) * 1.315); scene.add(b); }
  const ao = (r, y, al) => { const f = new T.Mesh(new T.CircleGeometry(r, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { R: { value: r }, A: { value: al } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float R,A;void main(){gl_FragColor=vec4(0.,0.,0.,A*smoothstep(1.,.45,length(p)/R));}' })); f.rotation.x = -Math.PI / 2; f.position.y = y; scene.add(f); };
  ao(1.36, TUNE.floorY + .003, .62); ao(2.5, TUNE.tableY + .004, .6);
}
// 苏醒时背后的金光
const halo = new T.Mesh(new T.PlaneGeometry(7, 7), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, t: { value: 0 }, c: { value: new T.Color('#ffc879') } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 u;uniform float a,t;uniform vec3 c;void main(){float r=length(u),g=atan(u.y,u.x);float w=.5+.5*sin(g*14.+t*.5);w*=.5+.5*sin(g*9.-t*.35);float v=smoothstep(1.,.12,r);gl_FragColor=vec4(c*(v*v*.5+v*w*.55)*a,1.);}' })); halo.position.set(0, .1, -1.7); scene.add(halo);
// 空气里的东西：金屑、雪、火星、星尘
const NA = 70, air = { p: new Float32Array(NA * 3), s: new Float32Array(NA), f: new Float32Array(NA) };
for (let i = 0; i < NA; i++) { air.p.set([rnd(-2.6, 2.6), rnd(-1, 2.8), rnd(-3, 2.4)], i * 3); air.f[i] = rnd(6.28); air.s[i] = rnd(.4, 1.3); }
{ const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(air.p, 3)); g.setAttribute('s', new T.BufferAttribute(air.s, 1)); g.setAttribute('f', new T.BufferAttribute(air.f, 1));
  air.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, z: { value: .04 }, t: { value: 0 }, c: { value: new V3(1, 1, 1) } }, vertexShader: 'attribute float s,f;uniform float k,z,t;varying float A;void main(){A=.45+.45*sin(t*1.7+f);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*z*k/-m.z;}', fragmentShader: 'uniform vec3 c;varying float A;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,A*smoothstep(1.,.1,d));}' })); air.m.frustumCulled = false; scene.add(air.m); }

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
const v3u = () => ({ value: new V3() });
const U = { uGlow: { value: 0 }, g0: v3u(), g1: v3u(), g2: v3u(), g3: v3u(), g4: v3u(), gS: v3u(), uFlow: { value: 0 }, uStar: { value: 0 }, uMot: v3u(), d0: v3u(), d1: v3u() };
let data, NV = 0, dirt, dirtAttr, eyes = [];
const glazeMat = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .3, clearcoat: 1, clearcoatRoughness: .06 });
patch(glazeMat, 'attribute float aCav;attribute float aDirt;varying float vCav;varying float vDirt;varying vec3 vR;varying vec3 vN0;', 'vCav=aCav;vDirt=aDirt;vR=position;vN0=normal;',
  `varying float vCav;varying float vDirt;varying vec3 vR;varying vec3 vN0;uniform float uGlow,uFlow,uStar;uniform vec3 g0,g1,g2,g3,g4,gS,uMot,d0,d1;float gM;float gN;float gCut;
   vec3 hv(vec3 p){return vec3(h3(p),h3(p+31.7),h3(p+57.3));}
   vec2 cell(vec3 x){vec3 b=floor(x),f=x-b;float d=9.,id=0.;for(int i=0;i<27;i++){vec3 o=vec3(float(i%3),float((i/3)%3),float(i/9))-1.;vec3 q=o+hv(b+o)*.8+.1-f;float e=dot(q,q);if(e<d){d=e;id=h3(b+o+9.);}}return vec2(sqrt(d),id);}`, {
    color_fragment: `gN=fb(vR*7.);float nn=fb(vR*22.);
      float cv=vCav+(fb(vR*3.)-.5)*.35;
      vec2 mq=vec2(vR.z-uMot.y,vR.y-uMot.x);float mr=length(mq),ma=atan(mq.y,mq.x*sign(uMot.z));
      float sp=sin(ma-mr*46.);gCut=smoothstep(.45,.95,sp)*smoothstep(uMot.z,uMot.z*.8,mr)*smoothstep(.45,.75,abs(vN0.x))*smoothstep(.012,.035,mr);
      cv+=gCut*.9;
      vec3 gz=mix(g1,mix(g1,g2,.62),smoothstep(-.1,.75,cv));gz=mix(gz,g2,smoothstep(.6,1.7,cv));gz=mix(gz,g0,smoothstep(-.12,-.8,cv));
      if(uFlow>.5){float w=fb(vec3(vR.x*4.5,vR.y*1.3+fb(vR*3.)*1.4,vR.z*4.5));gz=mix(gz,g4,smoothstep(.47,.66,w)*.85);gz=mix(gz,vec3(.50,.58,.68),smoothstep(.64,.76,w)*.55);}
      if(uStar>.5){vec2 c=cell(vR*6.5);float R=.20+.20*c.y;float ring=smoothstep(R+.16,R,c.x)*smoothstep(R*.35,R*.8,c.x);float vw=dot(normalize(vNormal),normalize(vViewPosition));vec3 ir=.5+.5*cos(6.283*(vec3(.62,.45,.18)+vw*.75+c.y*.35));gz=mix(gz,ir*vec3(.20,.42,.95),ring*.95);gz+=vec3(.05,.16,.42)*smoothstep(R*2.1,R,c.x)*.35;vec2 e=cell(vR*17.+4.);gz+=vec3(.35,.5,.8)*smoothstep(.17,.05,e.x)*step(.45,e.y)*.5;}
      gz=mix(gz,g3,smoothstep(-.835,-.875,vR.y));
      gM=smoothstep(.0,.16,vDirt*1.16-.16+(nn-.5)*.55*step(.001,vDirt)*(1.-vDirt*.6));gM*=step(.004,vDirt);
      vec3 md=mix(d0,d1,gN*1.2)*(.8+.5*nn);
      diffuseColor.rgb=mix(gz,md,gM);`,
    roughnessmap_fragment: 'roughnessFactor=mix(roughnessFactor,.92,gM);',
    normal_fragment_maps: 'normal=bump(normal,-vViewPosition,(vn(vR*13.)*.6+vn(vR*27.)*.4)*.05*gM-gCut*.006*(1.-gM),1.);',
    lights_physical_fragment: 'material.clearcoat*=1.-gM;material.specularColor*=1.-.8*gM;',
    emissivemap_fragment: 'float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);totalEmissiveRadiance+=gS*(1.-gM)*(fr*.35+uGlow*(.10+fr*.5));'
  }, U);
const beast = new T.Mesh(new T.BufferGeometry(), glazeMat); beast.castShadow = beast.receiveShadow = true; pivot.add(beast);
const face3 = new T.Group(); pivot.add(face3); // 眼、嘴、小配件
const store = {}; // 每只算一次，之后直接用

function gem(k) { // 随身的小物件
  const g = new T.Group(), gold = new T.MeshStandardMaterial({ color: '#f0b64c', metalness: 1, roughness: .22, envMapIntensity: 1.8 }), add = (geo, m, p) => { const o = new T.Mesh(geo, m); o.position.set(...p); o.castShadow = true; g.add(o); return o; };
  const touch = (x, y) => Beast.march(x, y, 3, 0, 0, -1);
  if (k.id === 'lion') { // 项圈铃铛
    const pts = []; for (let i = -8; i <= 8; i++) { const h = touch(i * .037, -.135 - Math.cos(i / 8 * 1.5) * .05); if (h) pts.push(new V3(h[0], h[1], h[2] + .008)); }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .021, 8), new T.MeshPhysicalMaterial({ color: '#a3241a', roughness: .4, clearcoat: .6 }), [0, 0, 0]);
    const p = touch(0, -.25); add(new T.SphereGeometry(.082, 24, 18), gold, [0, -.265, p[2] + .055]); const b = add(new T.TorusGeometry(.083, .009, 8, 32), gold, [0, -.265, p[2] + .055]); b.rotation.x = Math.PI / 2; add(new T.SphereGeometry(.016, 10, 8), new T.MeshBasicMaterial({ color: '#1a0c06' }), [0, -.31, p[2] + .122]);
  } else if (k.id === 'rabbit') { // 怀里的小月亮
    g.userData.moon = add(new T.SphereGeometry(.185, 36, 26), new T.MeshPhysicalMaterial({ color: '#ffe7a6', roughness: .3, clearcoat: 1, emissive: '#ffbe55', emissiveIntensity: .35 }), [0, -.33, .665]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const o = add(new T.SphereGeometry(.03, 12, 8), glazeMatLite(k), [s * (.125 + i * .012), -.35 - (i - 1) * .05, .795 - i * .008]); o.scale.set(1.5, .75, .8); }
  } else if (k.id === 'toad') { // 口衔铜钱
    const s = new T.Shape(Array.from({ length: 48 }, (_, i) => new T.Vector2(Math.cos(i / 48 * 6.28319) * .175, Math.sin(i / 48 * 6.28319) * .175))); const h = new T.Path(); h.moveTo(-.052, -.052); h.lineTo(-.052, .052); h.lineTo(.052, .052); h.lineTo(.052, -.052); h.closePath(); s.holes.push(h);
    const c = add(new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .010, bevelThickness: .008, bevelSegments: 2, curveSegments: 40 }), gold, [0, -.265, .80]); c.rotation.x = -.16; const rg = add(new T.TorusGeometry(.150, .009, 6, 48), gold, [0, -.259, .846]); rg.rotation.x = -.16;
  } else { // 龙须与额珠
    for (const s of [-1, 1]) for (const q of [[[.17, .10, .70], [.36, .02, .84], [.52, .10, .82], [.60, .24, .74]], [[.20, .02, .64], [.36, -.12, .74], [.48, -.12, .72]]]) add(new T.TubeGeometry(new T.CatmullRomCurve3(q.map(p => new V3(p[0] * s, p[1], p[2]))), 30, .0125, 7), gold, [0, 0, 0]);
    const p = touch(0, .49); g.userData.moon = add(new T.SphereGeometry(.058, 24, 18), new T.MeshPhysicalMaterial({ color: '#9fd0ff', roughness: .08, clearcoat: 1, emissive: '#4f8dff', emissiveIntensity: .8 }), p); const r = add(new T.TorusGeometry(.066, .011, 8, 32), gold, [p[0], p[1], p[2] + .005]); r.lookAt(0, 1.0, 3);
  }
  return g;
}
const glazeMatLite = k => new T.MeshPhysicalMaterial({ color: new T.Color(...k.glaze[1]), roughness: .3, clearcoat: 1 });
function setKind(i) {
  K = KINDS[i]; G.kind = i; Beast.use(i);
  const q = store[i] ||= (() => {
    const d = Beast.mesh(.022), g = new T.BufferGeometry(), dt = new T.BufferAttribute(new Float32Array(d.cav.length).fill(1), 1).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', new T.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(d.nor, 3)); g.setAttribute('aCav', new T.BufferAttribute(d.cav, 1)); g.setAttribute('aDirt', dt); g.setIndex(d.idx);
    const f = new T.Group(), ey = [-1, 1].map(s => {
      const p = Beast.march(s * K.eye[0], K.eye[1], 3, 0, 0, -1), n = Beast.grad(p[0], p[1], p[2], .03), g = new T.Group(); g.position.set(...p); g.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2] + .5);
      const e = new T.Mesh(new T.SphereGeometry(1, 28, 20), new T.MeshPhysicalMaterial({ color: K.eyeC, roughness: .12, clearcoat: 1, clearcoatRoughness: .03, emissive: K.pupil ? K.eyeC : '#000', emissiveIntensity: .25 })); e.scale.set(K.eye[2], .012, .035); g.add(e);
      const w = K.eye[2], hi = new T.Group(), dot = new T.Mesh(new T.SphereGeometry(w * .25, 12, 8), new T.MeshBasicMaterial({ color: '#fffaf0' })); dot.position.set(-w * .32, w * .42, .035); hi.add(dot);
      if (K.pupil) { const u = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshPhysicalMaterial({ color: '#0a0605', roughness: .1, clearcoat: 1 })); u.scale.set(w * K.pupil[0], w * K.pupil[1], .012); u.position.z = .029; hi.add(u); }
      g.add(hi); f.add(g); let near = 0, best = 9; for (let i = 0; i < d.cav.length; i++) { const r = (d.pos[i * 3] - p[0]) ** 2 + (d.pos[i * 3 + 1] - p[1]) ** 2 + (d.pos[i * 3 + 2] - p[2]) ** 2; if (r < best) { best = r; near = i; } } return { g, e, hi, near };
    });
    const mo = new T.Group(); if (K.mouth) { const [w, y, sag, bows, col] = K.mouth, m = new T.MeshStandardMaterial({ color: col, roughness: .4, metalness: K.id === 'dragon' ? .8 : 0 }), sg = new T.SphereGeometry(1, 10, 8); const cnt = Math.ceil(w * 380); for (let j = 0; j <= cnt; j++) { const t = j / cnt * 2 - 1, h = Beast.march(t * w, y - (bows === 2 ? Math.sin(Math.abs(t) * 3.1416) : Math.cos(t * 1.5708)) * sag, 3, 0, 0, -1); if (!h) continue; const o = new T.Mesh(sg, m); o.position.set(...h); o.scale.setScalar(.0095 * (1 - Math.abs(t) * .4)); mo.add(o); } }
    f.add(mo); const gm = gem(K); f.add(gm); return { d, g, dt, f, ey, mo, gm };
  })();
  data = q.d; NV = data.cav.length; dirtAttr = q.dt; dirt = dirtAttr.array; beast.geometry = q.g; eyes = q.ey; G.face = q; face3.clear(); face3.add(q.f);
  K.glaze.forEach((c, j) => U['g' + j].value.set(...c)); U.gS.value.set(...K.sub); U.uFlow.value = K.flow; U.uStar.value = K.star; U.uMot.value.set(...K.mot); U.d0.value.set(...K.shell[0]).multiplyScalar(1.15); U.d1.value.set(...K.shell[1]).multiplyScalar(1.1);
  K.shell.forEach((c, j) => mudU['s' + j].value.set(...c)); mudMat.roughness = K.rough; tableMat.color.set(K.table); rim.color.set(K.rim); crumbs.m.material.color.set(K.crumb); crumbs.m.material.roughness = K.rough;
  air.m.material.uniforms.c.value.set(...K.air[0]); air.m.material.uniforms.z.value = K.air[2]; Snd.material(K.snd); paintBg(K); $('name').textContent = K.shellName + '里有东西';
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
const mudU = { uCr: { value: null }, s0: v3u(), s1: v3u(), s2: v3u(), s3: v3u(), s4: v3u() };
const mudMat = new T.MeshStandardMaterial({ color: '#fff', roughness: .96 });
patch(mudMat, 'attribute vec3 aRest;attribute float aK;varying vec3 vR;varying float vK;', 'vR=aRest;vK=aK;', 'varying vec3 vR;varying float vK;uniform sampler2D uCr;uniform vec3 s0,s1,s2,s3,s4;vec4 gC;float gH;', {
  color_fragment: `float f1=fb(vR*3.2),f2=fb(vR*13.);vec3 d=normalize(vR);
    gC=texture2D(uCr,vec2(atan(d.z,d.x)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/3.14159265))*step(.5,vK);
    vec3 dry=mix(s0,s1,smoothstep(.25,.75,f1));dry*=.7+.6*f2;
    float peb=smoothstep(.70,.78,vn(vR*15.));dry=mix(dry,s1*1.25,peb*.5);
    vec3 raw=mix(s2,s3,f2);
    diffuseColor.rgb=mix(raw,dry,smoothstep(.4,.6,vK));diffuseColor.rgb*=1.-.88*gC.r;gH=f1*.13+(vn(vR*8.)*.6+vn(vR*17.)*.4)*.085-gC.r*.03;`,
  normal_fragment_maps: 'normal=bump(normal,-vViewPosition,gH,1.);',
  emissivemap_fragment: 'totalEmissiveRadiance+=s4*gC.g*gC.r*.9;'
}, mudU);
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.flipY = false; mudU.uCr.value = t; G.tex = t; G.cx = c.getContext('2d'); }

function vnoise(x, y, z) { const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k); let r = 0; for (let q = 0; q < 8; q++) r += h(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) * (q & 1 ? a : 1 - a) * (q >> 1 & 1 ? b : 1 - b) * (q >> 2 ? c : 1 - c); return r; }
// 沿方向从外向内找到离小兽 off 远的位置
function reach(d, off) { let r = 1.9; for (let i = 0; i < 40; i++) { const s = Beast.sdf(d.x * r, d.y * r, d.z * r) - off; if (s < .008) break; r -= s * .8; if (r < .2) break; } return r; }
const icos = {};
function icosphere() {
  if (icos[G.kind]) return icos[G.kind];
  const g = new T.IcosahedronGeometry(1, 23), a = g.attributes.position.array, map = new Map(), dirs = [], tri = [];
  for (let i = 0; i < a.length; i += 3) { const k = Math.round(a[i] * 5e3) + ',' + Math.round(a[i + 1] * 5e3) + ',' + Math.round(a[i + 2] * 5e3); let v = map.get(k); if (v === undefined) { v = dirs.length; map.set(k, v); dirs.push(new V3(a[i], a[i + 1], a[i + 2])); } tri.push(v); }
  const ro = [], ri = [];
  for (const d of dirs) { const inn = reach(d, .05), o = lerp(reach(d, .27), 1.24, .35); let R = Math.max(o, inn + .13); ri.push(Math.max(inn, R - .24)); ro.push(R); }
  return icos[G.kind] = { dirs, tri, ro, ri };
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
  const N = 48, tab = new Float32Array(N * N * 2).fill(1.1); O.forEach(p => { const r = p.length(), u = Math.floor((Math.atan2(p.z, p.x) / 6.28319 + .5) * (N * 2 - .01)), v = Math.floor(Math.acos(p.y / r) / Math.PI * (N - .01)); tab[u + v * N * 2] = r; });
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
function puff(p, n, sp, size, life, col = K.dust, al = .4, up = .3) { for (let q = 0; q < n; q++) { const i = dust.i = (dust.i + 1) % ND; dust.p.set([p.x + rnd(-.05, .05), p.y + rnd(-.05, .05), p.z + rnd(-.05, .05)], i * 3); dust.v[i].set(rnd(-1, 1), rnd(-.6, 1) + up, rnd(-1, 1)).multiplyScalar(sp * rnd(.4, 1)); dust.l[i] = dust.L[i] = life * rnd(.6, 1.2); dust.S[i] = size * rnd(.6, 1.3); dust.c.set(col, i * 3); dust.a[i] = al; dust.v[i].al = al; } }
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
  G.squash = .03 + power * .07; G.quiet = 0;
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
  if (took > 2) { dirtAttr.needsUpdate = true; const w = h.p.clone().applyMatrix4(pivot.matrixWorld); if (Math.random() < .6) puff(w, 1, .5, .42, .8, K.dust, .32, .5); if (Math.random() < .25) spill(w, 1, .7); }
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
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); cam.aspect = W / H; cam.fov = 32; cam.position.set(0, .85, 6.5); cam.lookAt(0, -.20, 0); cam.updateProjectionMatrix(); fitBg(W / H); dust.m.material.uniforms.k.value = 0;
  renderer.render(scene, cam); x.drawImage(canvas, 0, 0, W, H); crumbs.m.visible = dust.m.visible = true; resize(); place(); 
  try { await Promise.race([document.fonts.load('700 60px Knock', '敲'), new Promise(r => setTimeout(r, 800))]); } catch {}
  const F = 'Knock,"Songti SC","Noto Serif CJK SC",serif', g = x.createLinearGradient(0, 860, 0, H); g.addColorStop(0, 'rgba(12,5,6,0)'); g.addColorStop(1, 'rgba(12,5,6,.85)'); x.fillStyle = g; x.fillRect(0, 860, W, 340);
  const th = document.createElement('canvas'); th.width = th.height = 260; th.getContext('2d').drawImage(k, 60, 130, 780, 780, 0, 0, 260, 260); keep(th.toDataURL('image/jpeg', .8));
  const v = verdict(G.cracks); x.fillStyle = '#f3e9d8'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '700 34px ' + F; x.fillText(K.name, 60, 92); x.textAlign = 'right'; x.fillText('敲开它', W - 60, 92); x.textAlign = 'left';
  let s = 66; do { x.font = `700 ${s}px ` + F; s -= 2; } while (x.measureText(v).width > W - 120); x.fillText(v, 60, 1066);
  x.font = '700 34px ' + F; x.fillStyle = '#e3b45a'; x.fillText(G.cracks ? `裂了 ${G.cracks} 道，全补成了金` : '一道裂都没有', 60, 1128);
  x.fillStyle = '#f3e9d8'; x.textAlign = 'right'; x.fillText(`共敲 ${G.taps} 下`, W - 60, 1128);
  $('card').src = k.toDataURL('image/jpeg', .9); $('card').alt = v; $('end').classList.add('on');
}
$('again').onclick = () => { Snd.blip(); start(next()); };

/* ───────── 藏品架 ───────── */
let got = {}; try { got = JSON.parse(localStorage.getItem('knock-shelf') || '{}') || {}; } catch {}
const has = k => !!got[k.id], ready = k => !k.secret || has(k) || KINDS.every(o => o.secret || has(o));
function keep(pic) { const o = got[K.id], n = G.cracks; got[K.id] = o && o.n <= n ? { n: o.n, pic: o.pic } : { n, pic }; try { localStorage.setItem('knock-shelf', JSON.stringify(got)); } catch {} shelf(); }
function next() { const i = KINDS.findIndex(k => !has(k) && ready(k)); if (i >= 0) return i; let j; do j = Math.random() * KINDS.length | 0; while (j === G.kind); return j; }
function shelf() {
  $('shelfb').textContent = `藏品 ${KINDS.filter(has).length}/${KINDS.length}`;
  $('slots').replaceChildren(...KINDS.map((k, i) => { const b = document.createElement('button'), p = document.createElement('div'), t = document.createElement('b'), n = document.createElement('span'), o = got[k.id]; p.className = 'pic'; b.id = 'slot-' + k.id;
    if (o && /^data:image\/jpeg;base64,[\w+/=]+$/.test(o.pic)) p.style.backgroundImage = `url(${o.pic})`; else { p.textContent = '？'; p.style.background = k.table; }
    t.textContent = o ? k.name : k.shellName; n.textContent = o ? (+o.n ? `最少裂 ${+o.n} 道` : '完璧') : ready(k) ? '还没敲开' : '集齐前三只后出现'; b.disabled = !ready(k); b.append(p, t, n); b.onclick = () => { $('shelf').classList.remove('on'); Snd.init(); Snd.blip(); start(i); }; return b; }));
}
$('shelfb').onclick = () => { shelf(); $('shelf').classList.add('on'); }; $('close').onclick = () => $('shelf').classList.remove('on');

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
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dust.m.material.uniforms.k.value = air.m.material.uniforms.k.value = innerHeight * dpr * 1.7; fitBg(cam.aspect); }
addEventListener('resize', resize);
function place() {
  const need = 3.05, h = Math.tan(cam.fov * Math.PI / 360) * 2, D = Math.max(7.2, need / (h * cam.aspect)) * G.zoom, s = calm ? 0 : G.shake * .055;
  cam.position.set(rnd(-s, s), D * .135 + rnd(-s, s), D); cam.lookAt(rnd(-s, s), -.12, 0);
}
const q0 = new T.Object3D();
function step(real) {
  G.t += real; if (G.freeze > 0) { G.freeze -= real; G.scale = .04; } else G.scale = 1; const dt = real * G.scale;
  G.shake *= Math.exp(-real * 9); G.zoom = lerp(G.zoom, G.zoomTo, 1 - Math.exp(-real * 2.6)); G.glow = lerp(G.glow, G.glowTo, 1 - Math.exp(-real * 2)); U.uGlow.value = G.glow; halo.material.uniforms.a.value = G.glow * (K.halo || 1); halo.material.uniforms.t.value = G.t; air.m.material.uniforms.t.value = G.t; if (G.face && G.face.gm.userData.moon) G.face.gm.userData.moon.material.emissiveIntensity = .3 + G.glow * .9;
  for (let i = 0; i < NA; i++) { const y = i * 3 + 1; air.p[y] += K.air[1] * air.s[i] * real; air.p[i * 3] += Math.sin(G.t * .6 + air.f[i]) * .05 * real; if (air.p[y] < -1.1) air.p[y] = 2.8; else if (air.p[y] > 2.8) air.p[y] = -1.1; } air.m.geometry.attributes.position.needsUpdate = true;
  key.intensity = 3.3 + G.glow * .7;
  if (G.spin) G.yawTo += G.spin * dt; G.yaw = lerp(G.yaw, G.yawTo, 1 - Math.exp(-real * 5)); pivot.rotation.y = G.yaw;
  // 敲击回弹；没人理它时，壳里会自己动一下
  G.squash *= Math.exp(-real * 13); let sq = G.squash * Math.cos(G.t * 60), py = 0; pivot.rotation.z = 0;
  if (G.stage === 'knock' && !ptr.on) { G.quiet += real; if (G.quiet > 2.6) { const w = G.quiet - 2.6; if (!calm) pivot.rotation.z = Math.sin(w * 34) * .022 * Math.max(0, 1 - w * 1.7); if (!G.stirred) { G.stirred = 1; Snd.stir(); } if (w > 1) { G.quiet = 0; G.stirred = 0; } } }
  if (G.stage === 'wake' && G.wakeT > 1.7) { const t = G.wakeT - 1.7; if (K.id === 'dragon') { py = .22 * (1 - Math.exp(-t * 2.4)) + Math.sin(t * 2.6) * .025; } else { const w = t * (K.id === 'toad' ? 5 : 6.8), am = (K.id === 'lion' ? .12 : .24) * Math.exp(-t * 1.0), hop = Math.floor(w / Math.PI); py = Math.abs(Math.sin(w)) * am; sq += Math.pow(Math.abs(Math.cos(w)), 6) * am * .45; if (hop !== G.hops && hop < 4) { G.hops = hop; Snd.hop(); } } }
  pivot.position.y = py + (1 - sq - 1) * .9 * 1; pivot.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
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
        const fy = floorAt(c.m.position.x, c.m.position.z) + c.size * .62; if (c.m.position.y < fy) { c.m.position.y = fy; if (c.v.y < -.9) puff(c.m.position, 2, .4, .4, .7, undefined, .28); c.v.y *= -.22; c.v.x *= .55; c.v.z *= .55; c.w.multiplyScalar(.4); if (Math.abs(c.v.y) < .35) c.rest = .001; } }
      else { c.rest += dt; if (c.rest > (G.stage === 'knock' ? 2.2 : .5)) { const s = c.m.scale.x - dt * 1.6; if (s <= .02) c.m.visible = false; else c.m.scale.setScalar(s); } }
    }
  }
  // 尘、渣
  for (let i = 0; i < ND; i++) if (dust.l[i] > 0) { dust.l[i] -= dt; const v = dust.v[i], k = clamp(dust.l[i] / dust.L[i]); v.multiplyScalar(Math.exp(-dt * 2.2)); dust.p[i * 3] += v.x * dt; dust.p[i * 3 + 1] += (v.y - .06) * dt; dust.p[i * 3 + 2] += v.z * dt; dust.a[i] = v.al * k * k; dust.s[i] = dust.S[i] * (1.7 - k * .8); } else dust.a[i] = 0;
  for (const k of ['position', 'a', 's', 'c']) dust.m.geometry.attributes[k].needsUpdate = true;
  crumbs.o.forEach((o, i) => { if (o.on) { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const fy = floorAt(o.p.x, o.p.z) + o.s * .5; if (o.p.y < fy && o.p.y > fy - .16) { o.p.y = fy; o.v.y *= -.3; o.v.x *= .6; o.v.z *= .6; } o.r.x += o.v.length() * dt * 3; if (G.stage === 'wake' || G.stage === 'gold') o.s *= Math.exp(-dt * 2); } q0.position.copy(o.p); q0.rotation.set(o.r.x, o.r.y, o.r.z); q0.scale.setScalar(Math.max(o.s, 1e-5)); q0.updateMatrix(); crumbs.m.setMatrixAt(i, q0.matrix); }); crumbs.m.instanceMatrix.needsUpdate = true;
  // 金
  let pul = 0; if (G.stage === 'gold') pul = .5 + .5 * Math.sin(G.t * 4.5); G.uPulse.uPulse.value = lerp(G.uPulse.uPulse.value, pul, .2);
  for (const c of cracks) { let ch2 = false; for (const q of c.pts) if (q.g < q.to) { q.g = Math.min(1, q.g + real * 3.2); for (let j = 0; j < c.S; j++) c.ga.array[q.v + j] = q.g; ch2 = true; } if (ch2) c.ga.needsUpdate = true; }
  // 流程
  if (G.stage === 'fall') { G.fallT += dt; if (G.fallT > 1.5) startSweep(); }
  if (G.stage === 'sweep') { let n = 0; for (let i = 0; i < NV; i++) if (dirt[i] < .3) n++; G.clean = n / NV; if (G.clean > TUNE.sweepDone) { G.stage = 'blow'; G.wait = .8; hint(''); Snd.brush(.8); setTimeout(() => Snd.brush(0), 400); puff(new V3(0, .2, .7), 24, 1.6, .8, 1.1, K.dust, .3, .5); } }
  if (G.stage === 'blow') { for (let i = 0; i < NV; i++) if (dirt[i] > 0) dirt[i] = Math.max(0, dirt[i] - real * 1.7); dirtAttr.needsUpdate = true; if ((G.wait -= real) < 0) { startGold(); } }
  // 藏在缝隙里、描不到的裂纹：停 5 秒没进展就自动补上一道，保证不会卡关
  if (G.stage === 'gold' && (G.idle += real) > 5) {
    G.idle = 3.5; const c = cracks.find(c => !c.done); if (c) { c.done = true; c.pts.forEach(q => q.to = 1); Snd.seal(); }
    if (cracks.every(c => c.done)) { hint(''); G.stage = 'goldEnd'; G.wait = .9; } else faceCrack();
  }
  if (G.stage === 'goldEnd' && (G.wait -= real) < 0) wake();
  if (G.stage === 'wake') { G.wakeT += real; const t = G.wakeT; G.eye = t < 1.1 ? 0 : t < 1.35 ? (t - 1.1) * 2 : t < 1.5 ? .5 - (t - 1.35) * 3 : Math.min(1, (t - 1.5) * 5); if (t > 2.6 && t < 2.78) G.eye = Math.abs(t - 2.69) / .09; if (t > 1.7 && !G.said) { G.said = 1; say(K.name); $('name').textContent = K.name; puff(new V3(0, .5, .6), 26, 1.3, .13, 1.6, [1, .85, .55], .9, .5); } if (t > 4.3) finish(); }
  for (const e of eyes) { const show = dirt[e.near] < .35 && G.stage !== 'knock' && G.stage !== 'fall'; e.g.visible = show; e.e.scale.y = lerp(.012, K.eye[3], G.eye); e.hi.visible = G.eye > .55; G.face.mo.visible = G.face.gm.visible = show; }
  place();
}
let last = 0, slow = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (G.stage === 'end') return; const dt = clamp(raw, .001, .05);
  step(dt); if (G.stage !== 'end') renderer.render(scene, cam);
  // 卡顿的手机自动降一档清晰度
  if (raw < .3 && ++frames > 40) { slow = raw > .027 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 0; resize(); } }
}
function start(i = G.kind || 0) {
  setKind(i);
  $('end').classList.remove('on'); if (shell) for (const c of shell.cells) { c.m.removeFromParent(); c.m.geometry.dispose(); }
  for (const c of cracks) { c.m.removeFromParent(); c.m.geometry.dispose(); } cracks = []; dirt.fill(1); dirtAttr.needsUpdate = true; crumbs.o.forEach(o => { o.on = false; o.s = 0; o.p.y = -9; });
  Object.assign(G, { cracks: 0, taps: 0, heavies: 0, stress: 0, yaw: -.3, yawTo: 0, spin: 0, zoom: .93, zoomTo: 1, glow: 0, glowTo: 0, eye: 0, said: 0, clean: 0, hops: -1, squash: 0, quiet: 0, stirred: 0, freeze: 0, shake: 0 });
  buildShell(); G.stage = 'knock'; hintNow = ''; hint('点一下外壳'); last = performance.now();
}
shelf(); { const i = KINDS.findIndex(k => '#' + k.id === location.hash); start(i >= 0 ? i : next()); } resize(); requestAnimationFrame(loop);
