// Every noise in the game, made from scratch with Web Audio. No sound files.
const Sound = (() => {
  const R = (a, b) => a + Math.random() * (b - a), one = a => a[Math.floor(Math.random() * a.length)];
  const noiseBufs = new WeakMap(), curves = {};
  const noiseBuf = c => { let b = noiseBufs.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseBufs.set(c, b); } return b; };
  const drive = k => curves[k] ??= Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * k) / Math.tanh(k));
  // pts: a number, or [[seconds, value], ...] glided through in order.
  const glide = (param, pts, t, mul = 1) => { if (!Array.isArray(pts)) return param.setValueAtTime(Math.max(.001, pts * mul), t); pts.forEach(([s, v], i) => param[i ? 'exponentialRampToValueAtTime' : 'setValueAtTime'](Math.max(.001, v * mul), t + s)); };
  function amp(k, t, d, g, a, shape) {
    const v = k.c.createGain(); v.gain.setValueAtTime(0, t);
    if (shape) shape.forEach(([s, x]) => v.gain.linearRampToValueAtTime(x * g, t + s)); else { v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(g * .001 + .00001, t + d); }
    v.gain.linearRampToValueAtTime(0, t + d + .01); v.connect(k.out); return v;
  }
  function chain(k, src, o, t, end) {
    let n = src;
    if (o.drive) { const w = k.c.createWaveShaper(); w.curve = drive(o.drive); n.connect(w); n = w; }
    for (const [type, freq, q, gain] of o.filters || []) { const b = k.c.createBiquadFilter(); b.type = type; glide(b.frequency, freq, t); b.Q.value = q ?? 1; if (gain) b.gain.value = gain; n.connect(b); n = b; }
    if (o.trem) { const [rate, depth, type] = o.trem, m = k.c.createGain(), l = k.c.createOscillator(), lg = k.c.createGain(); m.gain.value = 1 - depth / 2; l.type = type || 'sine'; glide(l.frequency, rate, t); lg.gain.value = depth / 2; l.connect(lg).connect(m.gain); l.start(t); l.stop(end); n.connect(m); n = m; }
    n.connect(o.to);
  }
  // A pitched voice. f = glide points in Hz; vib = [rate, cents].
  function tone(k, o) {
    const t = k.t + (o.t || 0), d = o.d, end = t + d + .03, s = k.c.createOscillator(); s.type = o.type || 'sine'; glide(s.frequency, o.f, t, k.p);
    if (o.vib) { const l = k.c.createOscillator(), g = k.c.createGain(); glide(l.frequency, o.vib[0], t); g.gain.value = o.vib[1]; l.connect(g).connect(s.detune); l.start(t); l.stop(end); }
    chain(k, s, { ...o, to: amp(k, t, d, o.g ?? .3, o.a ?? .005, o.env) }, t, end); s.start(t); s.stop(end);
  }
  function hiss(k, o) {
    const t = k.t + (o.t || 0), d = o.d, end = t + d + .03, s = k.c.createBufferSource(); s.buffer = noiseBuf(k.c); s.loop = true; s.playbackRate.value = o.rate || 1;
    chain(k, s, { ...o, to: amp(k, t, d, o.g ?? .3, o.a ?? .004, o.env) }, t, end); s.start(t, Math.random()); s.stop(end);
  }
  // Nasal comb-and-paper buzz.
  const kazoo = (k, t, f, d, g = .2) => tone(k, { t, d, type: 'sawtooth', f: Array.isArray(f) ? f : [[0, f * .94], [.05, f]], g, drive: 5, vib: [6.5, 28], filters: [['highpass', 380], ['peaking', 1250, 2.5, 11], ['peaking', 2900, 3, 8], ['lowpass', 5200]], env: [[.02, 1], [d * .8, .8], [d, 0]] });
  // A mouth: one buzz through two moving vowel bumps.
  function voice(k, t, d, f, v1, v2, g, x = {}) { for (const [v, q, m] of [[v1, 6, 1], [v2, 9, .55]]) tone(k, { t, d, type: 'sawtooth', f, g: g * m * 2.6, filters: [['bandpass', v, q]], env: [[.015, 1], [d * .75, .8], [d, 0]], ...x }); }
  // Lips flapping: a low pulse whose own speed wobbles, through a wet nasal tube.
  function raspberry(k, t, d, f, g, tube = 420, wet = .4) {
    tone(k, { t, d, type: 'sawtooth', f, g, drive: 7, vib: [R(9, 15), R(130, 260)], trem: [R(17, 31), .5, 'triangle'], filters: [['bandpass', tube, .9], ['lowpass', 1700]], env: [[.012, 1], [d * .55, .85], [d * .8, 1], [d, 0]] });
    tone(k, { t, d, type: 'square', f: f.map(([s, v]) => [s, v * 1.01]), g: g * .35, vib: [R(6, 10), 190], filters: [['bandpass', tube * 2.3, 2.5]], env: [[.02, 1], [d * .8, .8], [d, 0]] });
    if (wet) hiss(k, { t, d, g: g * wet, trem: [[[0, f[0][1]], [d, f.at(-1)[1]]], 1, 'square'], filters: [['bandpass', tube * 3, 1.2]], env: [[.02, .7], [d * .85, 1], [d, 0]] });
  }
  const bubble = (k, t, f, g = .2) => tone(k, { t, d: R(.04, .08), f: [[0, f], [.05, f * R(1.7, 2.6)]], g, a: .003 });
  const thump = (k, t, f = 130, g = .7, d = .22) => tone(k, { t, d, f: [[0, f], [d * .5, f * .32]], g, a: .002 });
  const ding = (k, t, f, d, g) => [[1, 1], [2.76, .5], [5.4, .25]].forEach(([m, v]) => tone(k, { t, d: d / Math.sqrt(m), f: f * m, g: g * v, a: .001 }));

  // Each returns its length in seconds.
  const FX = {
    pop: k => { tone(k, { d: .09, f: [[0, 320], [.06, 1150]], g: .5, a: .002 }); hiss(k, { d: .02, g: .2, filters: [['highpass', 2500]] }); return .1; },
    tap: k => { tone(k, { d: .06, type: 'triangle', f: [[0, 720], [.05, 420]], g: .42, a: .001 }); hiss(k, { d: .015, g: .18, filters: [['bandpass', 3000]] }); return .07; },
    tick: k => { tone(k, { d: .035, type: 'triangle', f: 1900, g: .32, a: .001 }); hiss(k, { d: .012, g: .28, filters: [['bandpass', 5200, 3]] }); tone(k, { d: .05, f: 760, g: .18, a: .001 }); return .06; },
    boing: k => { tone(k, { d: .8, type: 'triangle', f: [[0, 130], [.09, 330], [.8, 240]], g: .5, vib: [[[0, 26], [.8, 9]], 420], filters: [['peaking', 900, 3, 9], ['lowpass', 2600]] }); tone(k, { d: .5, type: 'square', f: [[0, 262], [.09, 660], [.5, 520]], g: .07, vib: [[[0, 26], [.5, 13]], 420] }); return .82; },
    squeak: k => { const d = R(.13, .19); tone(k, { d, type: 'triangle', f: [[0, 760], [d * .4, 1750], [d, 1050]], g: .42, vib: [34, 60] }); tone(k, { d, type: 'sawtooth', f: [[0, 760], [d * .4, 1750], [d, 1050]], g: .12, filters: [['bandpass', 2600, 2]] }); if (Math.random() < .55) tone(k, { t: d + .03, d: .1, type: 'triangle', f: [[0, 1000], [.09, 1500]], g: .3, vib: [34, 60] }); return .35; },
    giggle: k => { let t = 0; const n = one([4, 5, 6]); for (let i = 0; i < n; i++) { const f = 560 * (1 + .09 * Math.sin(i * 2.1)) * (1 - i * .035); hiss(k, { t, d: .04, g: .1, filters: [['bandpass', 2400, 2]] }); voice(k, t + .02, .085, [[0, f * 1.25], [.08, f * .85]], 900, 2500, .42); t += .125 + i * .006; } return t; },
    scream: k => { const d = R(.42, .6), f = [[0, 480], [.07, 1050], [d * .5, 1180], [d, 560]]; voice(k, 0, d, f, [[0, 700], [.1, 1250], [d, 800]], 2900, .55, { vib: [15, 85] }); tone(k, { d, type: 'triangle', f, g: .2, vib: [15, 85] }); return d; },
    // The star: smack, squelchy squeeze, a rude leak of air, then stray blobs landing.
    splat: k => {
      thump(k, 0, 210, .75, .16); hiss(k, { d: .05, g: .7, filters: [['lowpass', [[0, 6500], [.05, 900]]]] }); hiss(k, { t: .012, d: .24, g: 1, trem: [[[0, 65], [.24, 19]], .85, 'square'], filters: [['bandpass', [[0, 2900], [.07, 700], [.24, 1500]], 2.6]] });
      tone(k, { t: .02, d: .2, f: [[0, 900], [.08, 170], [.2, 520]], g: .42, vib: [40, 160] }); const n = one([3, 4, 5]); let t = .27;
      const leak = R(.2, .42), f0 = R(95, 150); raspberry(k, .2, leak, [[0, f0], [leak * .7, f0 * .7], [leak, f0 * 1.9]], .62, 520, .7);
      t = .24 + leak; for (let i = 0; i < n; i++) { bubble(k, t, R(260, 620), .34 / (1 + i * .3)); hiss(k, { t, d: .035, g: .24 / (1 + i * .3), filters: [['bandpass', R(1200, 2600), 3]] }); t += R(.05, .12); } if (Math.random() < .4) tone(k, { t: t + .05, d: .11, type: 'triangle', f: [[0, 1300], [.1, 900]], g: .22, vib: [30, 60] }); return t + .18;
    },
    stomp: k => { thump(k, 0, 120, .9, .28); hiss(k, { d: .1, g: .4, filters: [['lowpass', 700]] }); tone(k, { d: .09, type: 'triangle', f: [[0, 260], [.08, 120]], g: .3, a: .001 }); return .3; },
    thud: k => { thump(k, 0, 95, 1, .42); tone(k, { d: .16, type: 'triangle', f: [[0, 220], [.1, 80]], g: .4, a: .001 }); hiss(k, { d: .22, g: .5, filters: [['lowpass', [[0, 1300], [.2, 160]]]] }); return .44; },
    whoosh: k => { hiss(k, { d: .38, g: .75, filters: [['bandpass', [[0, 350], [.2, 2300], [.38, 600]], 1.4]], env: [[.18, 1], [.38, 0]] }); return .4; },
    slip: k => { tone(k, { d: .62, type: 'triangle', f: [[0, 1500], [.1, 1750], [.62, 260]], g: .42, vib: [7, 45], env: [[.03, 1], [.56, .9], [.62, 0]] }); hiss(k, { d: .5, g: .05, filters: [['bandpass', [[0, 1700], [.5, 400]], 4]] }); const s = k.t; k.t += .66; FX.thud(k); k.t = s; tone(k, { t: .7, d: .3, type: 'triangle', f: [[0, 200], [.05, 300], [.3, 250]], g: .16, vib: [19, 300] }); return 1.1; },
    slideup: k => { tone(k, { d: .5, type: 'triangle', f: [[0, 280], [.5, 1700]], g: .42, vib: [7, 40], env: [[.03, 1], [.44, .9], [.5, 0]] }); return .52; },
    fart: k => one([
      () => { const d = R(.5, .85), f = R(80, 115); raspberry(k, 0, d, [[0, f], [d * .5, f * .82], [d, f * .62]], .8, 380); return d; },
      () => { const d = R(.16, .24); raspberry(k, 0, d, [[0, 130], [d, 210]], .85, 560, .3); return d; },
      () => { const d = R(.9, 1.3); raspberry(k, 0, d, [[0, 150], [d * .4, 230], [d * .7, 170], [d, 480]], .62, 800, .3); return d; },
      () => { let t = 0; for (let i = 0; i < 5; i++) { const d = R(.05, .11) + (i === 4 ? .35 : 0); raspberry(k, t, d, [[0, 105 - i * 5], [d, i === 4 ? 60 : 95]], .8, 420, .5); t += d + R(.03, .07); } return t; },
      () => { const d = .75; raspberry(k, 0, d, [[0, 75], [d, 55]], .85, 300, 1.1); for (let i = 0; i < 6; i++) bubble(k, .15 + i * .1, R(160, 380), .22); return d + .05; }
    ])(),
    airhorn: k => { const h = (t, d) => { for (const [m, v] of [[1, 1], [1.007, .8], [1.26, .5], [2.01, .3]]) tone(k, { t, d, type: 'sawtooth', f: [[0, 405 * m], [.04, 466 * m], [d - .02, 455 * m]], g: .17 * v, drive: 4, filters: [['highpass', 350], ['peaking', 1700, 1.2, 8]], env: [[.012, 1], [d - .05, .95], [d, 0]] }); hiss(k, { t, d, g: .06, filters: [['highpass', 3000]], env: [[.01, 1], [d, 0]] }); }; h(0, .13); h(.18, .13); h(.36, .62); return 1; },
    honk: k => { const h = (t, d, f) => { tone(k, { t, d, type: 'sawtooth', f: [[0, f * .72], [.035, f], [d * .75, f * .94], [d, f * .66]], g: .52, drive: 6, vib: [27, 70], filters: [['bandpass', [[0, 700], [.04, 1150], [d, 750]], 1.6], ['peaking', 2300, 3, 9]], env: [[.012, 1], [d * .8, .85], [d, 0]] }); hiss(k, { t, d: d * .9, g: .09, filters: [['bandpass', 1500, 2]] }); }; h(0, .2, 370); if (Math.random() < .55) { h(.25, .3, 335); return .56; } return .22; },
    ring: k => { for (let i = 0; i < 17; i++) ding(k, i * .043, i % 2 ? 2150 : 1880, .13, .17); hiss(k, { d: .72, g: .06, trem: [23, 1, 'square'], filters: [['bandpass', 4200, 2]], env: [[.01, 1], [.68, .9], [.72, 0]] }); return .85; },
    squelch: k => { hiss(k, { d: .28, g: .85, trem: [[[0, 22], [.28, 60]], .8, 'square'], filters: [['bandpass', [[0, 420], [.14, 1700], [.28, 600]], 4]], env: [[.05, 1], [.2, .8], [.28, 0]] }); tone(k, { d: .22, f: [[0, 190], [.1, 480], [.22, 240]], g: .34, vib: [33, 200] }); bubble(k, .24, 420, .28); return .34; },
    roar: k => { const st = [[0, 300], [.07, 210], [.14, 340], [.21, 170], [.28, 240], [.35, 130], [.42, 180], [.49, 90], [.6, 62]]; st.forEach(([t, f], i) => { const d = (st[i + 1]?.[0] ?? .72) - t; tone(k, { t, d, type: 'square', f, g: .22, env: [[.002, 1], [d - .004, 1], [d, 0]] }); hiss(k, { t, d, rate: .14 + f / 1700, g: .26, filters: [['lowpass', 5000]], env: [[.002, 1], [d - .004, .9], [d, 0]] }); }); return .74; },
    growl: k => { const d = .95; tone(k, { d, type: 'sawtooth', f: [[0, 62], [.3, 92], [d, 48]], g: .75, drive: 6, trem: [26, .7], vib: [5, 90], filters: [['bandpass', [[0, 260], [.4, 620], [d, 240]], 1.3]], env: [[.12, 1], [.7, .9], [d, 0]] }); hiss(k, { d, g: .22, trem: [26, .9], filters: [['bandpass', 700, 1]], env: [[.15, 1], [d, 0]] }); return d; },
    sneeze: k => { voice(k, 0, .3, [[0, 300], [.3, 520]], 750, 1500, .32); voice(k, .36, .2, [[0, 380], [.2, 640]], 750, 1500, .3); hiss(k, { t: .66, d: .32, g: .9, filters: [['bandpass', [[0, 4200], [.3, 1300]], .9]], a: .008 }); voice(k, .68, .28, [[0, 760], [.28, 230]], [[0, 420], [.28, 330]], 1100, .6); return 1; },
    snore: k => { hiss(k, { d: .8, g: .75, trem: [27, .95, 'sawtooth'], filters: [['bandpass', [[0, 330], [.6, 620], [.8, 480]], 3]], env: [[.3, .7], [.65, 1], [.8, 0]] }); tone(k, { d: .8, type: 'sawtooth', f: [[0, 58], [.8, 74]], g: .3, filters: [['lowpass', 420]], env: [[.3, .7], [.7, 1], [.8, 0]] }); tone(k, { t: .98, d: .62, type: 'triangle', f: [[0, 1050], [.62, 620]], g: .13, vib: [6, 50], env: [[.15, 1], [.62, 0]] }); hiss(k, { t: .95, d: .6, g: .1, filters: [['bandpass', 1500, 1]], env: [[.15, 1], [.6, 0]] }); return 1.62; },
    burp: k => { const d = R(.45, .75); tone(k, { d, type: 'sawtooth', f: [[0, 92], [d * .3, 128], [d, 68]], g: .8, drive: 5, vib: [23, 260], trem: [34, .45], filters: [['bandpass', [[0, 340], [d * .35, 820], [d, 420]], 1.8], ['lowpass', 2400]], env: [[.02, 1], [d * .8, .9], [d, 0]] }); bubble(k, d - .03, 170, .25); return d + .06; },
    moo: k => { const d = 1.15; voice(k, 0, d, [[0, 128], [.25, 178], [.8, 168], [d, 112]], [[0, 260], [.3, 640], [d, 380]], [[0, 800], [.3, 1050], [d, 800]], .62, { env: [[.16, 1], [.85, .9], [d, 0]], vib: [5, 22] }); tone(k, { d, type: 'triangle', f: [[0, 128], [.25, 178], [.8, 168], [d, 112]], g: .24, env: [[.12, 1], [.85, .9], [d, 0]] }); return d; },
    cluck: k => { let t = 0; const c = (d, a, b) => { voice(k, t, d, [[0, a], [d * .4, b], [d, a * .8]], 1050, 2300, .6); hiss(k, { t, d: .02, g: .2, filters: [['bandpass', 2200, 2]] }); }; for (let i = 0; i < 3; i++) { c(.07, 420, 520); t += R(.11, .15); } c(.3, 460, 920); return t + .3; },
    quack: k => { let t = 0; const n = one([1, 2, 3]); for (let i = 0; i < n; i++) { const d = .17 - i * .015; tone(k, { t, d, type: 'sawtooth', f: [[0, 290], [.03, 330], [d, 225]], g: .62, drive: 4, filters: [['bandpass', [[0, 900], [.05, 1500], [d, 900]], 3.2]], env: [[.01, 1], [d * .7, .8], [d, 0]] }); t += d + .045; } return t; },
    ufo: k => { const d = 1.4; for (const [m, g] of [[1, .24], [1.5, .1]]) tone(k, { d, f: [[0, 480 * m], [d * .5, 760 * m], [d, 420 * m]], g, vib: [6.5, 330], env: [[.2, 1], [1.1, .9], [d, 0]] }); return d; },
    bonk: k => { for (const [f, g] of [[520, .5], [835, .28], [1390, .14]]) tone(k, { d: .17, f: [[0, f], [.15, f * .86]], g, a: .001 }); hiss(k, { d: .02, g: .4, filters: [['bandpass', 1800, 1]] }); thump(k, 0, 170, .4, .12); return .18; },
    tada: k => { for (const [t, d, f] of [[0, .11, 392], [.13, .11, 392], [.26, .11, 392], [.39, .24, 523], [.65, .17, 440], [.84, .75, 587]]) { kazoo(k, t, f, d, .24); kazoo(k, t + .012, f * (f === 587 ? 1.335 : 1.26), d, .11); } ding(k, .84, 1568, .9, .1); hiss(k, { t: .84, d: .8, g: .16, filters: [['highpass', 5500]] }); return 1.75; },
    sadtrombone: k => { [[0, .32, 311], [.36, .32, 294], [.72, .32, 277], [1.08, 1.05, 262]].forEach(([t, d, f], i) => tone(k, { t, d, type: 'sawtooth', f: i < 3 ? [[0, f * .97], [.05, f], [d, f * .97]] : [[0, f], [.4, f], [d, f * .78]], g: .5, vib: [i < 3 ? 5 : 6, i < 3 ? 18 : 75], filters: [['lowpass', [[0, 500], [d * .3, 1700], [d, 480]], 3], ['peaking', 700, 1.5, 5]], env: [[.04, 1], [d * .8, .85], [d, 0]] })); return 2.15; },
    crunch: k => { for (let i = 0; i < 9; i++) hiss(k, { t: i * .026 + R(0, .012), d: R(.02, .05), g: R(.4, .85), filters: [['bandpass', R(1200, 4200), 1.6]], a: .001 }); hiss(k, { d: .2, g: .2, filters: [['lowpass', 900]] }); return .3; },
    drumroll: k => { const n = 36; for (let i = 0; i < n; i++) { const g = .16 + .32 * i / n, t = i * .036; hiss(k, { t, d: .05, g, filters: [['bandpass', 2300, .7]], a: .001 }); tone(k, { t, d: .05, type: 'triangle', f: [[0, 230], [.04, 170]], g: g * .55, a: .001 }); } hiss(k, { t: 1.32, d: .7, g: .4, filters: [['highpass', 3800]] }); thump(k, 1.32, 110, .7, .25); return 2.05; },
    spin: k => { let t = 0; for (let i = 0; i < 15; i++) { tone(k, { t, d: .035, type: 'square', f: 640 + (i % 2) * 130, g: .13, a: .001 }); hiss(k, { t, d: .015, g: .25, filters: [['bandpass', 3400, 2]] }); t += .035 + i * i * .00065; } return t; },
    coin: k => { tone(k, { d: .08, type: 'square', f: 988, g: .17 }); tone(k, { t: .075, d: .42, type: 'square', f: 1319, g: .17 }); tone(k, { t: .075, d: .42, f: 2638, g: .1 }); return .5; }
  };

  // Evens out loudness, so a tap is heard and the air horn doesn't end friendships.
  const LEVEL = { tap: 3.2, tick: 3.4, squeak: 2.6, crunch: 2.6, spin: 3, pop: 2.2, coin: 1.9, quack: 2, squelch: 1.9, bonk: 2, splat: 1.7, stomp: 1.7, thud: 1.4, whoosh: 1.5, ring: 1.6, boing: 1.6, giggle: 1.3, snore: 1.2, airhorn: .65, slideup: .8, scream: .7, tada: .85, sadtrombone: .85, roar: .85, moo: .9 };
  for (const n in LEVEL) { const make = FX[n]; FX[n] = k => { const g = k.c.createGain(); g.gain.value = LEVEL[n]; g.connect(k.out); return make({ ...k, out: g }); }; }

  // ---------- Tuba band: 16 bars, chord root per bar and a silly tune ([beat, length, scale step]) ----------
  const CHORDS = [0, 0, 4, 4, 4, 4, 0, 0, 0, 0, 3, 3, 0, 4, 0, 0], SCALE = [0, 2, 4, 5, 7, 9, 11], BPM = 100, BEAT = 60 / BPM;
  const TUNE = [[0, .5, 4], [.5, .5, 2], [1, 1, 4], [2.5, .5, 7], [3, 1, 4], [4, .5, 4], [4.5, .5, 5], [5, .5, 4], [5.5, .5, 2], [6, 1.5, 0], [8, .5, 1], [8.5, .5, 1], [9, 1, 6], [10.5, .5, 4], [11, 1, 1], [12, .5, 3], [12.5, .5, 1], [13, .5, 3], [13.5, .5, 5], [14, 1.5, 4],
    [16.5, .5, 8], [17, .5, 8], [17.5, .5, 6], [18, 1, 8], [19.5, .5, 4], [20, .5, 5], [20.5, .5, 5], [21, .5, 3], [21.5, .5, 1], [22, .5, 6], [22.5, .5, 5], [23, .75, 4], [24, .5, 4], [24.5, .5, 2], [25, 1, 7], [26, .5, 2], [27, .5, 1], [28, 1, 0], [30, .3, 0], [30.5, .3, 0],
    [32, .5, 4], [32.5, .5, 2], [33, 1, 4], [34.5, .5, 7], [35, 1, 9], [36, .5, 8], [36.5, .5, 7], [37, .5, 5], [37.5, .5, 4], [38, 1.5, 2], [40, .5, 3], [40.5, .5, 5], [41, 1, 7], [42.5, .5, 5], [43, .5, 3], [43.5, .5, 2], [44, .5, 3], [44.5, .5, 4], [45, .5, 5], [45.5, .5, 6], [46, 1.5, 7],
    [48, .5, 9], [48.5, .5, 7], [49, .5, 4], [49.5, .5, 2], [50, 1, 4], [52, .5, 8], [52.5, .5, 6], [53, .5, 5], [53.5, .5, 1], [54, 1, 4], [56, .5, 4], [56.5, .5, 5], [57, .5, 6], [57.5, .5, 8], [58, 1.5, 7], [60, .3, 7], [60.5, .3, 4], [61, .3, 2], [62, .3, 0]];
  const BANDS = { tomato: [0, 'kazoo'], clay: [-2, 'whistle'], arcade: [2, 'chip'], night: [-4, 'box'], breakfast: [3, 'whistle'], bathroom: [-1, 'bubble'] };
  const hz = (key, step, oct) => 130.81 * 2 ** ((key + SCALE[((step % 7) + 7) % 7] + 12 * (Math.floor(step / 7) + oct)) / 12);
  function lead(k, kind, t, f, d) {
    d *= BEAT * .92;
    if (kind === 'kazoo') kazoo(k, t, f, d, .15);
    else if (kind === 'chip') tone(k, { t, d, type: 'square', f, g: .1, env: [[.004, 1], [d * .8, .6], [d, 0]] });
    else if (kind === 'box') ding(k, t, f * 2, Math.max(.5, d), .15);
    else if (kind === 'bubble') { tone(k, { t, d: Math.min(d, .3), f: [[0, f * .7], [.05, f * 2], [.3, f * 2]], g: .24 }); bubble(k, t, f * 1.5, .1); }
    else tone(k, { t, d, f: [[0, f * 1.88], [.05, f * 2]], g: .2, vib: [6, 30], env: [[.03, 1], [d * .8, .85], [d, 0]] });
  }
  // One beat of the band. b counts beats from the top of the loop.
  function beat(k, b, t, band) {
    const [key, kind] = band, bar = Math.floor(b / 4), q = b % 4, root = CHORDS[bar], chip = kind === 'chip';
    if (q % 2 === 0) { const f = hz(key, q ? (root === 4 ? 1 : root - 3) : root > 3 ? root - 7 : root, -1); tone(k, { t, d: .34, type: chip ? 'square' : 'sawtooth', f: [[0, f * .9], [.04, f], [.34, f * .97]], g: chip ? .16 : .42, filters: [['lowpass', [[0, 250], [.06, 900], [.34, 260]], 2]], env: [[.02, 1], [.22, .7], [.34, 0]] }); thump(k, t, 80, .12, .1); }
    else { for (const s of [0, 2, 4]) tone(k, { t, d: .13, type: 'triangle', f: hz(key, root + s - (root > 2 ? 7 : 0), 1), g: .07 }); hiss(k, { t, d: .05, g: .05, filters: [['highpass', 6000]] }); }
    if (bar === 15 && q === 3) (raspberry)(k, t, .16, [[0, 120], [.16, 180]], .16, 520, .3);
    for (const [s, d, step] of TUNE) if (s >= b && s < b + 1) lead(k, kind, t + (s - b) * BEAT * (s % 1 ? 1.12 : 1), hz(key, step, 1), d);
  }

  // ---------- Playing ----------
  let ctx = null, sfx, tunes, input, timer = 0, next = 0, count = 0, world = 'tomato', live = [], lastAt = {};
  // compressor, then a soft ceiling just under full scale so nothing can clip
  function master(c) { const comp = c.createDynamicsCompressor(), trim = c.createGain(), lim = c.createWaveShaper(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .16; trim.gain.value = .62; lim.curve = Float32Array.from({ length: 2049 }, (_, i) => .92 * Math.tanh((i / 1024 - 1) * 1.15)); comp.connect(trim).connect(lim).connect(c.destination); return comp; }
  const bus = (g = 1) => { const n = ctx.createGain(); n.gain.value = g; n.connect(input); return n; };
  const ready = () => ctx && ctx.state === 'running' && api.on && !document.hidden;
  const wake = () => { try { ctx?.resume?.()?.catch?.(() => {}); } catch {} };
  function pump() {
    if (!api.music || !api.on || !ctx) return stopBand();
    if (!ready()) { next = 0; return; }
    if (next < ctx.currentTime) next = ctx.currentTime + .08;
    while (next < ctx.currentTime + .35) { beat({ c: ctx, out: tunes, t: 0, p: 1 }, count % 64, next, BANDS[world] || BANDS.tomato); count++; next += BEAT; }
  }
  function startBand() { if (timer || !ctx || !api.on || !api.music) return; tunes = bus(.3); next = 0; count = 0; timer = setInterval(pump, 110); pump(); }
  function stopBand() { clearInterval(timer); timer = 0; if (tunes) { const n = tunes; tunes = null; try { n.gain.setTargetAtTime(0, ctx.currentTime, .03); } catch {} setTimeout(() => n.disconnect(), 200); } }

  const api = {
    on: true, music: false, names: Object.keys(FX),
    unlock() {
      try {
        if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} ctx = new C(); input = master(ctx); sfx = bus(); }
        if (ctx.state !== 'running') wake();
        startBand();
      } catch { ctx = null; }
    },
    play(name, { pitch = 1, vol = 1, delay = 0 } = {}) {
      if (!FX[name] || !ready()) return;
      try {
        const now = ctx.currentTime, t = now + .004 + delay; live = live.filter(e => e > now);
        if (live.length >= 12 || Math.abs(t - (lastAt[name] ?? -9)) < .028) return;
        lastAt[name] = t; const out = ctx.createGain(); out.gain.value = Math.min(1.5, vol) * R(.88, 1.06); out.connect(sfx);
        const d = FX[name]({ c: ctx, out, t, p: pitch * R(.94, 1.07) }); live.push(t + d); setTimeout(() => out.disconnect(), (delay + d + .5) * 1000);
      } catch {}
    },
    setOn(b) { api.on = !!b; if (b) { api.unlock(); } else api.hush(); },
    setMusic(b, id) { if (id && id !== world) { world = id; if (timer) stopBand(); } api.music = !!b; if (b) startBand(); else stopBand(); },
    // Silences everything at once. Music comes back at the next unlock() if it is still switched on.
    hush() { stopBand(); live = []; if (ctx) { sfx.disconnect(); sfx = bus(); } },
    // For tests: the raw makers, usable with an OfflineAudioContext.
    _: { FX, beat, BANDS, BEAT, master }
  };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) api.hush(); else { wake(); setTimeout(startBand, 150); } });
  return api;
})();
