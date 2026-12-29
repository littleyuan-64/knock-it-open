// 小兽的形状：一组平滑融合的距离函数，再转成网格
const Beast = (() => {
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const ell = (x, y, z, cx, cy, cz, a, b, c) => {
    x -= cx; y -= cy; z -= cz;
    const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
    return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
  };
  const cap = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r0 + (r1 - r0) * t);
  };
  // 鬃毛：环绕后脑的一圈云头卷
  const curls = [];
  for (let i = 0; i < 6; i++) { const a = -.45 + i * .5; curls.push([.60 * Math.cos(a), .27 + .50 * Math.sin(a), -.10, .155]); }
  for (let i = 0; i < 4; i++) { const a = -.1 + i * .5; curls.push([.44 * Math.cos(a), .28 + .42 * Math.sin(a), -.34, .16]); }
  // 尾巴：背后向上的一卷
  const tail = [];
  for (let i = 0; i < 9; i++) { const t = i / 8, a = -1.9 + t * 5.2, r = .27 - .17 * t; tail.push([0, -.33 + r * Math.sin(a) + .06, -.78 + r * Math.cos(a) * .8 - .02, .135 - .035 * t]); }

  function lion(X, y, z) {
    const x = Math.abs(X);
    let d = ell(x, y, z, 0, -.42, -.10, .60, .52, .60);
    d = smin(d, ell(x, y, z, .43, -.62, -.12, .27, .29, .36), .12);       // 后腿
    d = smin(d, ell(x, y, z, .47, -.80, .20, .15, .10, .21), .06);
    let paw = cap(x, y, z, .25, -.38, .34, .26, -.76, .42, .15, .135);    // 前腿
    paw = smin(paw, ell(x, y, z, .26, -.80, .50, .17, .115, .20), .08);
    paw = -smin(-paw, cap(x, y, z, .21, -.74, .70, .22, -.86, .70, .02, .02), .03);
    paw = -smin(-paw, cap(x, y, z, .31, -.74, .69, .32, -.86, .69, .02, .02), .03);
    d = smin(d, paw, .07);
    let h = ell(x, y, z, 0, .28, .14, .60, .50, .50);                      // 头
    h = smin(h, ell(x, y, z, .27, .10, .40, .25, .20, .20), .14);         // 腮
    h = smin(h, ell(x, y, z, 0, .15, .60, .20, .125, .12), .09);          // 吻
    h = smin(h, ell(x, y, z, 0, .235, .70, .085, .052, .05), .03);        // 鼻
    h = smin(h, cap(x, y, z, .15, .485, .55, .33, .515, .44, .05, .06), .05); // 眉
    // 耳
    const ex = x - .44, ey = y - .74, c = Math.cos(.5), s = Math.sin(.5);
    const ux = ex * c - ey * s * -1 * -1, uy = ex * s + ey * c;
    let ear = ell(ux, uy, z, 0, 0, .06, .135, .22, .09);
    ear = -smin(-ear, ell(ux, uy, z, 0, -.01, .165, .075, .145, .07), .05);
    h = smin(h, ear, .07);
    h = smin(h, cap(x, y, z, 0, .72, .28, 0, .97, .19, .105, .05), .06);   // 独角
    d = smin(d, h, .06);
    for (const k of curls) {
      const q = Math.hypot(x - k[0], y - k[1], z - k[2]) - k[3];
      d = smin(d, q, .035);
    }
    let t = 9;
    for (const k of tail) t = smin(t, Math.hypot(x, y - k[1], z - k[2]) - k[3], .06);
    d = smin(d, t, .03);
    return Math.max(d, -.90 - y);
  }
  // 有朝向的椭球：绕 z 轴倾斜 t
  const tilt = (x, y, z, cx, cy, cz, t, a, b, c) => { const X = x - cx, Y = y - cy, C = Math.cos(t), S = Math.sin(t); return ell(X * C - Y * S, X * S + Y * C, z, 0, 0, cz, a, b, c); };
  const carve = (d, g, k) => -smin(-d, g, k);

  function rabbit(X, y, z) {
    const x = Math.abs(X);
    let d = ell(x, y, z, 0, -.42, -.10, .56, .53, .60);
    d = smin(d, ell(x, y, z, .40, -.58, -.04, .29, .33, .40), .07);
    d = smin(d, ell(x, y, z, .36, -.815, .32, .15, .095, .27), .06);
    d = carve(d, cap(x, y, z, .32, -.77, .60, .32, -.88, .57, .016, .016), .03); d = carve(d, cap(x, y, z, .41, -.77, .58, .41, -.88, .55, .016, .016), .03);
    d = smin(d, ell(x, y, z, 0, -.14, .28, .34, .20, .25), .10);              // 胸毛
    d = smin(d, cap(x, y, z, .33, -.26, .30, .15, -.40, .60, .125, .10), .05); // 抱月的前爪
    d = smin(d, Math.hypot(x, y + .58, z + .70) - .18, .04);
    let h = ell(x, y, z, 0, .25, .14, .50, .44, .45);
    h = smin(h, ell(x, y, z, .24, .10, .36, .23, .185, .19), .12);
    h = smin(h, ell(x, y, z, 0, .13, .54, .16, .11, .10), .07);
    h = smin(h, ell(x, y, z, 0, .195, .615, .052, .036, .035), .02);
    let e = tilt(x, y, z, .25, .83, .00, .20, .135, .40, .085);
    e = carve(e, tilt(x, y, z, .25, .82, .10, .20, .07, .30, .055), .05);
    h = smin(h, e, .06);
    return Math.max(smin(d, h, .05), -.90 - y);
  }

  const warts = [[.0, .30, -.18, .10], [.20, .22, -.30, .09], [.42, .10, -.32, .085], [.0, .16, -.50, .10], [.24, .02, -.58, .09], [.55, -.08, -.42, .075], [.0, -.10, -.72, .09], [.40, -.18, -.62, .075], [.62, -.28, -.02, .07]];
  function toad(X, y, z) {
    const x = Math.abs(X);
    let d = ell(x, y, z, 0, -.40, -.12, .74, .50, .66);
    d = smin(d, ell(x, y, z, 0, -.04, .20, .66, .40, .52), .18);
    d = smin(d, ell(x, y, z, 0, -.36, .42, .46, .30, .32), .10);              // 鼓鼓的喉
    d = smin(d, Math.hypot(x - .37, y - .33, z - .24) - .205, .06);
    d = smin(d, ell(x, y, z, .68, -.62, -.16, .25, .28, .42), .06);
    d = smin(d, ell(x, y, z, .74, -.83, .20, .15, .075, .24), .05);
    d = smin(d, cap(x, y, z, .48, -.45, .36, .54, -.76, .52, .13, .11), .06);
    for (let i = -1; i < 2; i++) d = smin(d, ell(x, y, z, .54 + i * .115, -.84, .64 - Math.abs(i) * .03, .055, .06, .11), .03);
    for (const w of warts) d = smin(d, Math.hypot(x - w[0], y - w[1], z - w[2]) - w[3], .05);
    d = smin(d, ell(x, y, z, .07, .17, .66, .035, .025, .03), .03);
    return Math.max(d, -.90 - y);
  }

  const dTail = [], spine = [];
  for (let i = 0; i <= 15; i++) { const t = i / 15, a = -1.75 + t * 3.0; dTail.push([Math.cos(a) * (.62 + .10 * Math.sin(t * 3.1)), -.76 + .03 * Math.sin(t * 9), Math.sin(a) * .70 - .04, .165 - .10 * t]); }
  for (let i = 0; i < 7; i++) { const a = 1.25 + i * .30; spine.push([.60 * Math.sin(a) * 1.05 - .20, Math.cos(a) * .72 - .02, .115 - .006 * i]); }
  function dragon(X, y, z) {
    const x = Math.abs(X);
    let d = ell(x, y, z, 0, -.44, -.08, .50, .50, .50);
    d = smin(d, ell(x, y, z, .38, -.63, -.06, .25, .28, .35), .08);
    d = smin(d, ell(x, y, z, .42, -.82, .24, .13, .085, .20), .05);
    let paw = cap(x, y, z, .23, -.38, .30, .25, -.76, .42, .13, .12); paw = smin(paw, ell(x, y, z, .25, -.82, .50, .145, .09, .18), .06);
    paw = carve(paw, cap(x, y, z, .21, -.76, .68, .21, -.88, .68, .018, .018), .03); paw = carve(paw, cap(x, y, z, .29, -.76, .68, .30, -.88, .68, .018, .018), .03);
    d = smin(d, paw, .06);
    let h = ell(x, y, z, 0, .27, .08, .50, .43, .45);
    h = smin(h, ell(x, y, z, .24, .10, .28, .22, .18, .22), .12);
    h = smin(h, ell(x, y, z, 0, .08, .52, .25, .155, .25), .10);
    h = smin(h, ell(x, y, z, .105, .185, .70, .07, .06, .065), .04);
    h = smin(h, cap(x, y, z, .11, .47, .46, .34, .54, .32, .045, .07), .05);
    h = smin(h, tilt(x, y, z, .53, .40, -.04, 1.05, .085, .19, .05), .05);
    let a = cap(x, y, z, .19, .60, .02, .31, .92, -.12, .072, .055); a = smin(a, cap(x, y, z, .31, .92, -.12, .27, 1.13, -.16, .055, .038), .03); a = smin(a, cap(x, y, z, .28, .84, -.08, .47, .97, -.02, .050, .035), .03);
    h = smin(h, a, .05);
    for (let i = 0; i < 4; i++) { const q = .1 + i * .52; h = smin(h, ell(x, y, z, .47 * Math.cos(q) + .04, .26 + .40 * Math.sin(q), -.26, .15, .13, .15), .03); }
    d = smin(d, h, .05);
    for (const k of spine) d = smin(d, ell(x, y, z, 0, k[1] - .14, -k[0], .05, k[2], k[2] * .95), .03);
    let t = 9; for (const k of dTail) t = smin(t, Math.hypot(X - k[0], y - k[1], z - k[2]) - k[3], .07);
    t = smin(t, ell(X, y, z, .22, -.76, .70, .17, .10, .10), .06);
    return Math.max(smin(d, t, .03), -.90 - y);
  }
  const kinds = [lion, rabbit, toad, dragon];
  let sdf = lion;
  function grad(x, y, z, e = .004) {
    const a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e);
    const l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l];
  }
  // naive surface nets，先用粗块跳过空区域
  function mesh(h) {
    const o = [-1.1, -.98, -1.25], n = [2.2 / h | 0, 2.32 / h | 0, 2.3 / h | 0], [nx, ny, nz] = n;
    const f = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 6;
    for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
      const c = sdf(o[0] + (I + B / 2) * h, o[1] + (J + B / 2) * h, o[2] + (K + B / 2) * h);
      if (Math.abs(c) > B * h * 1.5) { if (c < 0) for (let k = K; k < Math.min(K + B, nz); k++) for (let j = J; j < Math.min(J + B, ny); j++) for (let i = I; i < Math.min(I + B, nx); i++) f[id(i, j, k)] = -1; continue; }
      for (let k = K; k < Math.min(K + B, nz); k++) for (let j = J; j < Math.min(J + B, ny); j++) for (let i = I; i < Math.min(I + B, nx); i++) f[id(i, j, k)] = sdf(o[0] + i * h, o[1] + j * h, o[2] + k * h);
    }
    const vid = new Int32Array(f.length).fill(-1), P = [], T = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0, sx = 0, sy = 0, sz = 0, c = 0; const v = [];
      for (let q = 0; q < 8; q++) { v[q] = f[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; }
      if (m === 0 || m === 255) continue;
      for (let a = 0; a < 8; a++) for (let ax = 1; ax < 8; ax <<= 1) { const b = a | ax; if (b === a || (v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + (ax === 1 ? t : 0); sy += (a >> 1 & 1) + (ax === 2 ? t : 0); sz += (a >> 2) + (ax === 4 ? t : 0); c++; }
      vid[id(i, j, k)] = P.length / 3; P.push(o[0] + (i + sx / c) * h, o[1] + (j + sy / c) * h, o[2] + (k + sz / c) * h);
    }
    const quad = (a, b, c, d, flip) => flip ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d);
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = f[id(i, j, k)] < 0;
      if (s !== f[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s);
      if (s !== f[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s);
      if (s !== f[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s);
    }
    const N = new Float32Array(P.length), cav = new Float32Array(P.length / 3);
    for (let i = 0; i < cav.length; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], g = grad(x, y, z, .009);
      N.set(g, i * 3);
      // 釉薄处发白、积釉处发青
      const c = (.05 - sdf(x + g[0] * .05, y + g[1] * .05, z + g[2] * .05)) / .05 + (.14 - sdf(x + g[0] * .14, y + g[1] * .14, z + g[2] * .14)) / .14;
      const q = (.05 + sdf(x - g[0] * .05, y - g[1] * .05, z - g[2] * .05)) / .05;
      cav[i] = c * .75 - q * .8;
    }
    return { pos: new Float32Array(P), nor: N, cav, idx: T };
  }
  function march(ox, oy, oz, dx, dy, dz, far = 30) {
    let t = 0; 
    for (let i = 0; i < 110 && t < far; i++) { const d = sdf(ox + dx * t, oy + dy * t, oz + dz * t); if (d < .003) return [ox + dx * t, oy + dy * t, oz + dz * t]; t += d * .75; }
    return null;
  }
  return { sdf: (x, y, z) => sdf(x, y, z), use: i => { sdf = kinds[i]; }, grad, mesh, march };
})();
