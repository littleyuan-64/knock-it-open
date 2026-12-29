// 全部实时合成，不带音频文件
const Snd = (() => {
  let ac, out, wet, noise, brushG, brushF, on = true, mat = { p: 1, glass: 0, body: 1 };
  const R = (a, b) => a + Math.random() * (b - a);
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ac.createGain(); out.gain.value = on ? .9 : 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; out.connect(comp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, ac.sampleRate * 1.6, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 3.2); }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .22; wet.connect(cv).connect(out);
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; brushF = ac.createBiquadFilter(); brushF.type = 'bandpass'; brushF.frequency.value = 2600; brushF.Q.value = .7; brushG = ac.createGain(); brushG.gain.value = 0; s.connect(brushF).connect(brushG).connect(out); s.start();
  }
  function burst(type, f, q, g, dur, at = 0, rev = 0) {
    if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(b).connect(a).connect(out); if (rev) a.connect(wet); s.start(t, Math.random() * 1.5, dur + .02);
  }
  function tone(f0, f1, g, dur, at = 0, type = 'sine', rev = 1) {
    if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .6);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .003); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(a).connect(out); if (rev) a.connect(wet); o.start(t); o.stop(t + dur + .02);
  }
  const bell = (f, g, d, at = 0) => [[1, 1], [2.76, .5], [5.4, .25], [8.93, .12]].forEach(([m, k]) => f * m < 15000 && tone(f * m, f * m, g * k, d / Math.sqrt(m), at));
  return {
    init,
    material(m) { mat = m; }, // 每种外壳的音高、脆响、厚度
    toggle() { on = !on; init(); if (out) out.gain.value = on ? .9 : 0; return on; },
    // thin: 0 厚壳发闷, 1 薄壳发脆
    knock(thin, pw) {
      const p = R(.93, 1.07) * mat.p; if (mat.glass) { bell(1900 * p * (1 + thin * .5), mat.glass * (.5 + thin * .5), .35); burst('highpass', 5200, .7, mat.glass * 1.6, .06, .01, 1); }
      tone((130 + thin * 190) * p, (55 + thin * 90) * p, (.55 + pw * .3) * mat.body, .16 + pw * .1);
      burst('lowpass', 500 + thin * 2600, .8, .5 + pw * .35, .07 + pw * .06, 0, 1);
      burst('bandpass', (1100 + thin * 2300) * p, 2.5, .25 + thin * .35, .035);
      if (pw > .5) tone(70, 34, .7, .35);
    },
    crumble(n = 6) { for (let i = 0; i < n; i++) { if (mat.glass && i % 3 === 0) bell(R(1800, 4200), mat.glass * .5, .3, i * .03); burst('bandpass', R(500, 3200) * mat.p, R(1, 4), R(.08, .3), R(.03, .09), .02 + i * R(.015, .05), 1); } },
    ding() { bell(1350 * R(.97, 1.03), .16, 1.1); },
    crack() { burst('highpass', 3000, .7, .6, .05, 0, 1); burst('highpass', 4200, .7, .35, .04, .045, 1); bell(910, .2, .35); bell(977, .14, .3, .02); },
    collapse() { tone(80, 30, .8, .7); burst('lowpass', 420, .6, .7, .7, 0, 1); for (let i = 0; i < 26; i++) burst('bandpass', R(400, 2800), 2, R(.1, .32), R(.04, .12), R(0, .9), 1); },
    brush(v) { if (brushG) { brushG.gain.setTargetAtTime(Math.min(.22, v * .22), ac.currentTime, .03); brushF.frequency.setTargetAtTime(1900 + v * 2200, ac.currentTime, .05); } },
    gold(i) { const s = [0, 2, 4, 7, 9]; const f = 523 * Math.pow(2, (s[i % 5] + 12 * (Math.floor(i / 5) % 2)) / 12); tone(f, f, .07, .5); tone(f * 2, f * 2, .03, .35); },
    seal() { [0, 7, 12].forEach((s, i) => bell(784 * Math.pow(2, s / 12), .09, 1, i * .07)); },
    wake() { [0, 4, 7, 9, 12, 16].forEach((s, i) => bell(523 * Math.pow(2, s / 12), .12, 2.2, i * .11)); tone(130, 130, .16, 2.6); tone(196, 196, .1, 2.6); },
    stir() { burst('lowpass', 300, 1, .25, .12); burst('lowpass', 260, 1, .2, .12, .14); },
    hop() { tone(220, 330, .12, .12); burst('lowpass', 400, 1, .2, .08, .1); },
    blip() { tone(880, 1320, .08, .12); }
  };
})();
