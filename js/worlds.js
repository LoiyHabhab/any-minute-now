// The six worlds. Static scenery is painted once into cached strips (in scene units, ground at y = 0)
// and scrolled with parallax; only small things are animated per frame.
const WORLDS = (() => {
  const R = i => ((Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1 + 1) % 1;
  const cache = new Map();
  function sheet(g, key, x, y, w, h, s, paint) {
    const q = Math.max(.2, Math.round(s * 5) / 5), d = Math.min(3, Math.max(.25, Math.ceil(g.getTransform().a * 4 - .01) / 4)), k = Math.min(q * d, 4096 / w), id = `${key}|${k.toFixed(3)}|${document.fonts?.status}`;
    let c = cache.get(id);
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); c.k = k;
      const o = c.getContext('2d'); o.scale(k, k); o.translate(-x, -y); paint(o); cache.set(id, c); if (cache.size > 26) cache.delete(cache.keys().next().value);
    } else { cache.delete(id); cache.set(id, c); }
    return c;
  }
  // One cached picture drawn at px, py (screen) and scaled by s.
  function put(g, key, x, y, w, h, px, py, s, paint) { const c = sheet(g, key, x, y, w, h, s, paint); g.drawImage(c, px + x * s, py + y * s, c.width / c.k * s, c.height / c.k * s); }
  // An endless strip: w units wide, reaching `up` units above its base line.
  function strip(g, key, w, up, down, par, cam, W, Y, s, paint) {
    const c = sheet(g, key, 0, -up, w + 2, up + down, s, o => { for (const i of [-1, 0, 1]) { o.save(); o.translate(i * w, 0); paint(o); o.restore(); } });
    for (let x = -((cam * par) % (w * s)); x < W; x += w * s) g.drawImage(c, x, Y - up * s, c.width / c.k * s, c.height / c.k * s);
  }
  // Calls fn at every on-screen copy of a spot at `x` units in a w-wide strip.
  function every(g, w, x, par, cam, W, Y, s, pad, fn) { for (let px = x * s - ((cam * par) % (w * s)) - w * s; px < W + pad * s; px += w * s) if (px > -pad * s) { g.save(); g.translate(px, Y); g.scale(s, s); fn(g); g.restore(); } }
  const land = (w, f, base = 8) => { const p = new Path2D(); p.moveTo(-3, base); for (let x = -3; x <= w + 3; x += 6) p.lineTo(x, f(x)); p.lineTo(w + 3, base); p.closePath(); return p; };
  const waves = (w, h, ...a) => x => -h - a.reduce((v, [n, m, o]) => v + Math.sin(x / w * TAU * n + o) * m, 0);
  const vgrad = (g, y0, y1, ...st) => { const q = g.createLinearGradient(0, y0, 0, y1); st.forEach((c, i) => q.addColorStop(Array.isArray(c) ? c[0] : i / (st.length - 1), Array.isArray(c) ? c[1] : c)); return q; };
  const glow = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, alpha(c, a)); q.addColorStop(.4, alpha(c, a * .38)); q.addColorStop(1, alpha(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const text = (g, str, x, y, size, col, font, o = {}) => { g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.font = `${o.w || 400} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.line) { g.strokeStyle = o.line; g.lineWidth = size * .22; g.lineJoin = 'round'; g.strokeText(str, 0, 0); } g.fillStyle = col; g.fillText(str, 0, 0); g.restore(); };
  const at = (g, x, y, k, fn, r = 0) => { g.save(); g.translate(x, y); g.scale(k, Math.abs(k)); if (r) g.rotate(r); fn(g); g.restore(); };
  const F = { tomato: '"Bowlby One","Arial Black",sans-serif', clay: '"Baloo 2","Arial Rounded MT Bold","Arial Black",sans-serif', arcade: 'Silkscreen,ui-monospace,Menlo,monospace', night: 'Grandstander,"Arial Rounded MT Bold","Arial Black",sans-serif', breakfast: 'Chango,"Arial Black",sans-serif', bathroom: '"Lilita One","Arial Rounded MT Bold","Arial Black",sans-serif' };

  function cow(g, body = '#fffaf2', spot = '#5a3a4a') {
    for (const x of [-15, -8, 9, 16]) solid(g, box(x - 2.5, -13, 5, 13, 2), mix(body, spot, .18), null);
    const b = box(-22, -34, 44, 25, 11); solid(g, b, body, [-22, -34, 44, 25]); g.save(); g.clip(b); for (const [x, y, r] of [[-12, -30, 8], [8, -18, 7], [17, -33, 6]]) flat(g, oval(x, y, r * 1.2, r), spot); g.restore();
    wire(g, P('M-22-28Q-31-24-28-13'), mix(body, spot, .4), 2.4); solid(g, oval(5, -9, 5, 3.5), '#ff9fb5', null);
    solid(g, oval(20, -47, 5, 2.6, -.5), spot, null); solid(g, oval(38, -46, 5, 2.6, .5), spot, null); solid(g, box(20, -50, 18, 22, 8), body, [20, -50, 18, 22]); solid(g, box(18.5, -36, 21, 11, 5.5), '#ffb0c0', [18, -36, 21, 11]);
    for (const x of [25, 33]) { flat(g, oval(x, -42, 1.9), '#1d1024'); flat(g, oval(x + .5, -31, 1.3), '#c25a78'); }
  }
  const puff = (g, col, soft) => { const p = P('M-58 14C-76 14-76-10-57-11C-56-31-30-36-20-23C-10-46 26-42 29-19C46-28 64-12 56 2C62 10 54 14 48 14Z'); solid(g, p, col, [-74, -42, 136, 56], soft ? {} : { line: 2.6 }); };

  // ---------- 1. Tomato Town ----------
  function tomatoHouses(g, w, seed, base, col, dk, lit, gags) {
    let x = 0, i = 0; const list = [];
    while (x < w - 40) { let bw = 46 + R(seed + i) * 44; if (x + bw > w - 40) bw = w - x; list.push([x, bw, base + R(seed + i * 3 + 7) * base * .9, i]); x += bw; i++; }
    for (const [x, bw, h, i] of list) {
      const k = Math.floor(R(seed + i * 5) * 4), p = new Path2D(); p.moveTo(x, 8); p.lineTo(x, -h);
      if (k === 0) { p.lineTo(x - 5, -h); p.lineTo(x + bw / 2, -h - bw * .5); p.lineTo(x + bw + 5, -h); } else if (k === 1) { p.lineTo(x, -h - 10); for (let j = 0; j < 4; j++) { const q = bw / 4; p.lineTo(x + q * (j + .5), -h - 10); p.lineTo(x + q * (j + .5), -h); p.lineTo(x + q * (j + 1), -h); if (j < 3) p.lineTo(x + q * (j + 1), -h - 10); } } else if (k === 2) p.quadraticCurveTo(x + bw / 2, -h - bw * .7, x + bw, -h); else { p.lineTo(x + bw * .2, -h - 22); p.lineTo(x + bw * .8, -h - 22); }
      p.lineTo(x + bw, -h); p.lineTo(x + bw, 8); p.closePath(); flat(g, p, col); g.save(); g.clip(p); flat(g, box(x + bw * .74, -h - 60, bw, h + 80), alpha(dk, .5)); g.restore();
      if (gags) { wire(g, p, alpha(dk, .9), 2.4); if (k === 0) { g.save(); flat(g, box(x + bw * .68, -h - bw * .5, 9, bw * .4), col); wire(g, box(x + bw * .68, -h - bw * .5, 9, bw * .32), dk, 2.4); g.restore(); } }
      const n = Math.max(1, Math.floor(bw / 24)), m = Math.floor((h - 14) / 27); for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { if (R(seed + i * 31 + a * 7 + b * 13) < .3) continue; const wx = x + bw * (a + 1) / (n + 1) - 5, wy = -h + 9 + b * 27, on = R(seed + i * 17 + a * 5 + b) > .62; flat(g, box(wx, wy, 10, 14, k === 2 ? 5 : 1.5), on ? lit : alpha(dk, .75)); if (on) flat(g, box(wx + 4.2, wy, 1.6, 14), alpha(dk, .55)); }
    }
    return list;
  }
  const tomato = {
    id: 'tomato', name: 'Tomato Town', chaser: 'clock',
    style: { ink: '#2b0d24', line: 2.6, cel: true, dark: '#5a1038', light: '#ffffff' },
    css: { sky: '#ff6a45', on: '#2b0d24', bg: '#2b0d24', card: '#4a2140', ink: '#2b0d24', accent: '#ffd640', paper: '#fff6ea', muted: '#e0bfd0', big: '#ff8a62', font: F.tomato, weight: 400 },
    back(g, W, H, Y, cam, t, min, s) {
      g.fillStyle = vgrad(g, 0, Y, '#ff7d4d', '#ff6242', '#ff8a4e'); g.fillRect(0, 0, W, H);
      const sx = W * .8, sy = Y - 150 * s, L = Math.hypot(W, H) * 1.1; g.fillStyle = 'rgba(255,214,64,.17)'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + t * .035; g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L); g.lineTo(sx + Math.cos(a + .22) * L, sy + Math.sin(a + .22) * L); } g.fill();
      strip(g, 'to-dots', 480, 210, 0, .03, cam, W, Y, s, o => { o.fillStyle = 'rgba(214,40,52,.5)'; for (let j = 0; j < 17; j++) for (let i = 0; i < 40; i++) { const r = 5.4 * (1 - j / 17); o.beginPath(); o.arc(i * 12 + (j % 2) * 6, -4 - j * 12, r, 0, TAU); o.fill(); } });
      // The sun is, naturally, a tomato on holiday.
      put(g, 'to-sun', -80, -80, 160, 160, sx, sy + Math.sin(t * .6) * 3 * s, s, o => { solid(o, P('M0-50C32-66 66-44 64-6C62 40 30 62 0 60C-30 62-62 40-64-6C-66-44-32-66 0-50Z'), '#f0322f', [-64, -58, 128, 120]); solid(o, P('M0-50Q-10-66-30-62Q-22-52-26-40Q-12-48 0-38Q12-48 26-40Q22-52 30-62Q10-66 0-50Z'), '#4fae4a', [-30, -66, 60, 28]); wire(o, P('M0-52Q2-66 9-71'), '#2b0d24', 8); wire(o, P('M0-54Q2-66 8-70'), '#4fae4a', 3.4); flat(o, P('M-46-14H46L42-2Q38 14 22 14T4-2Q0-7-4-2Q-6 14-22 14T-42-2Z'), '#2b0d24'); wire(o, P('M-34-7l8 11M14-7l8 11'), 'rgba(255,255,255,.75)', 4); wire(o, P('M-15 29Q2 42 20 27'), '#2b0d24', 4.5); });
      for (const [x, y, k, v] of [[.12, .5, .6, 5], [.56, .36, .5, 3], [1.02, .3, .78, 4]]) { const w = W + 200 * s, px = (((x * w - cam * .04 + t * v) % w) + w) % w - 100 * s; put(g, 'to-cloud', -80, -48, 150, 70, px, Y * y, s * k, o => puff(o, '#fff3e2')); }
      strip(g, 'to-far', 940, 190, 6, .1, cam, W, Y, s, o => { tomatoHouses(o, 940, 3, 62, '#f04a38', '#cf2f33', '#ff8a4e'); });
      strip(g, 'to-near', 1220, 190, 6, .32, cam, W, Y, s, o => {
        const l = tomatoHouses(o, 1220, 41, 34, '#c92a38', '#8f1637', '#ffd640', true);
        wire(o, P('M226-70Q290-54 352-72'), '#5a1038', 2.4); for (const [x, c, i] of [[250, '#fff6ea', 0], [276, '#ffd640', 1], [304, '#8fe0ff', 2], [328, '#fff6ea', 3]]) at(o, x, -65, 1, q => solid(q, i % 2 ? P('M-5 0H5V12Q14 13 13 18Q12 22 2 21Q-5 21-5 14Z') : P('M-10 0H10L12 7L7 9V22H-7V9L-12 7Z'), c, [-10, 0, 22, 22], { line: 1.8 }));
        const roof = l.find(([x]) => x > 480) || l[0]; at(o, 640, -66, .62, q => { flat(q, box(-34, 0, 78, 80), '#c92a38'); cow(q); }); wire(o, P('M614-66H672'), '#8f1637', 4);
        at(o, 902, -40, 1, q => { for (const x of [-16, 0, 16]) wire(q, P(`M${x * 1.3} 44L${x}-46`), '#8f1637', 4); solid(q, box(-25, -84, 50, 42, 5), '#e8483f', [-25, -84, 50, 42]); solid(q, P('M-30-84L0-104L30-84Z'), '#ffd640', [-30, -104, 60, 20]); text(q, 'SOUP', 0, -62, 14, '#fff6ea', F.tomato); });
        at(o, 1090, 0, 1, q => { wire(q, P('M0 4V-52'), '#5a1038', 5); solid(q, box(-34, -78, 68, 30, 4), '#fff6ea', [-34, -78, 68, 30]); text(q, 'SOON', 0, -62, 17, '#c92a38', F.tomato); });
      });
      flat(g, box(0, Y - 7 * s, W, 9 * s), '#a81f3b');
    },
    ground(g, W, H, Y, cam, t, s) {
      g.fillStyle = this.css.bg; g.fillRect(0, Y, W, H - Y); g.fillStyle = '#3a1531'; const u = 46 * s; for (let x = -(cam % (u * 2)); x < W; x += u * 2) { g.beginPath(); g.moveTo(x, Y); g.lineTo(x + u, Y); g.lineTo(x + u * .72, Y + 34 * s); g.lineTo(x - u * .28, Y + 34 * s); g.fill(); }
      g.fillStyle = vgrad(g, Y, Y + 38 * s, alpha('#2b0d24', 0), '#2b0d24'); g.fillRect(0, Y, W, 40 * s);
      g.fillStyle = '#ffd640'; g.fillRect(0, Y - 1, W, 3.4 * s); g.fillStyle = '#2b0d24'; g.fillRect(0, Y - 2.4 * s, W, 2.4 * s); g.fillRect(0, Y + 3 * s, W, 2.4 * s);
    }
  };

  // ---------- 2. Clay Hills ----------
  const hill = (g, w, f, top, bot, lo) => { const p = land(w, f); flat(g, p, vgrad(g, -lo, 6, top, bot)); g.save(); g.clip(p); for (let i = 0; i < 2; i++) { g.save(); g.translate(0, 3 + i * 5); g.strokeStyle = alpha('#ffffff', i ? .1 : .3); g.lineWidth = i ? 9 : 5; g.stroke(p); g.restore(); } g.restore(); return p; };
  const lolly = (g, c, c2, k) => { solid(g, box(-3.5 * k, -40 * k, 7 * k, 46 * k, 3), '#fff3e4', [-3.5 * k, -40 * k, 7 * k, 46 * k]); solid(g, oval(0, -56 * k, 23 * k), c, [-23 * k, -79 * k, 46 * k, 46 * k]); let d = ''; for (let a = 0; a < 40; a++) { const r = (a / 40) * 18 * k, q = a * .36; d += `${a ? 'L' : 'M'}${(Math.cos(q) * r).toFixed(1)} ${(-56 * k + Math.sin(q) * r).toFixed(1)}`; } wire(g, new Path2D(d), alpha(c2, .75), 4 * k); };
  const cone = (g, c, k) => { solid(g, box(-3.5 * k, -14 * k, 7 * k, 20 * k, 3), '#a8604e', null); for (const [y, r] of [[-12, 19], [-30, 15], [-46, 11]]) { const p = P(`M${-r * k} ${y * k}Q${-r * .3 * k} ${(y - 8) * k} 0 ${(y - 27) * k}Q${r * .3 * k} ${(y - 8) * k} ${r * k} ${y * k}Q0 ${(y + 9) * k} ${-r * k} ${y * k}Z`); solid(g, p, c, [-r * k, (y - 27) * k, r * 2 * k, 33 * k]); } };
  const clay = {
    id: 'clay', name: 'Clay Hills', chaser: 'snail',
    style: { ink: '#3c1f57', line: 0, cel: false, dark: '#5a2a78', light: '#ffffff' },
    css: { sky: '#ffc2a6', on: '#3c1f57', bg: '#53318a', card: '#6c46a8', ink: '#3c1f57', accent: '#ffcf4a', paper: '#fff6ec', muted: '#dfcdfb', big: '#ffdcc6', font: F.clay, weight: 800 },
    back(g, W, H, Y, cam, t, min, s) {
      g.fillStyle = vgrad(g, 0, Y, '#ffa99a', '#ffc7a8', '#ffe6bf'); g.fillRect(0, 0, W, H);
      const sx = W * .8, sy = Math.max(Y * .42, Y - 235 * s); glow(g, sx, sy, 150 * s, '#fff3c4', .85); put(g, 'cl-sun', -40, -40, 80, 80, sx, sy, s, o => { solid(o, oval(0, 0, 34), '#ffd45a', [-34, -34, 68, 68]); for (const x of [-11, 11]) wire(o, P(`M${x - 5}-1q5 6 10 0`), '#b5603a', 3); wire(o, P('M-6 11Q0 16 6 11'), '#b5603a', 3); for (const x of [-19, 19]) flat(o, oval(x, 8, 5, 3.4), 'rgba(255,90,90,.35)'); });
      for (const [x, y, k, v] of [[.1, .42, .72, 3.2], [.5, .3, .5, 2], [.86, .55, .6, 2.6]]) { const w = W + 220 * s, px = (((x * w - cam * .05 + t * v) % w) + w) % w - 110 * s; put(g, 'cl-cloud', -82, -50, 154, 72, px, Y * y + Math.sin(t * .5 + x * 9) * 2, s * k, o => puff(o, '#fff7ee', true)); }
      const f1 = waves(1100, 92, [2, 26, 0], [5, 9, 1]), f2 = waves(1180, 60, [2, 22, 2.4], [3, 14, .6]), f3 = waves(1300, 26, [3, 12, 1], [5, 6, 4]);
      strip(g, 'cl-1', 1100, 200, 8, .09, cam, W, Y, s, o => { for (const [x, k] of [[180, .5], [215, .4], [650, .55], [930, .45]]) at(o, x, f1(x) + 3, 1, q => cone(q, '#f3a0a8', k)); hill(o, 1100, f1, '#ffb7a4', '#f79aa0', 130); });
      strip(g, 'cl-2', 1180, 200, 8, .22, cam, W, Y, s, o => {
        for (const [x, c, k] of [[70, '#8fd6b0', .8], [112, '#74c79b', .62], [560, '#8fd6b0', .72], [980, '#74c79b', .85]]) at(o, x, f2(x) + 4, 1, q => cone(q, c, k));
        at(o, 300, f2(300) + 4, 1, q => { solid(q, box(-24, -32, 48, 36, 7), '#fff3e4', [-24, -32, 48, 36]); solid(q, P('M-32-29Q-30-36 0-60Q30-36 32-29Q0-22-32-29Z'), '#f2617e', [-32, -60, 64, 36]); solid(q, box(12, -62, 9, 18, 3), '#c98a9a', [12, -62, 9, 18]); flat(q, box(-6, -20, 13, 24, 6), '#9a5fc0'); flat(q, box(-20, -22, 10, 10, 4), '#ffd45a'); flat(q, box(11, -22, 10, 10, 4), '#ffd45a'); });
        hill(o, 1180, f2, '#ff9d9a', '#e8779a', 95); at(o, 760, f2(760) + 6, .8, q => cow(q, '#fffaf2', '#8a5a9a'));
      });
      strip(g, 'cl-3', 1300, 170, 8, .45, cam, W, Y, s, o => {
        for (const [x, c, d, k] of [[90, '#ff6f91', '#ffffff', .95], [150, '#ffc145', '#ff8a4a', .7], [520, '#5cc8c0', '#ffffff', 1], [880, '#b48cf2', '#fff0c0', .85], [940, '#ff6f91', '#ffffff', .62], [1200, '#ffc145', '#ffffff', .9]]) at(o, x, f3(x) + 4, 1, q => lolly(q, c, d, k));
        const p = hill(o, 1300, f3, '#d8709f', '#a653a0', 48); o.save(); o.clip(p); for (let i = 0; i < 9; i++) for (let j = 1; j < 5; j++) wire(o, oval(60 + i * 146, 14, j * 9, j * 6), 'rgba(90,30,110,.1)', 2); o.restore();
        for (const [x, k] of [[330, 1], [372, .7], [700, .9], [1060, .8]]) at(o, x, f3(x) + 5, k, q => { solid(q, box(-4, -13, 8, 16, 3), '#fff3e4', null); solid(q, P('M-14-10Q-13-27 0-27T14-10Q0-5-14-10Z'), '#ff5f6f', [-14, -27, 28, 19]); for (const [a, b] of [[-6, -17], [3, -21], [7, -14]]) flat(q, oval(a, b, 2.4, 2), '#fff'); });
      });
      every(g, 1180, 760, .22, cam, W, Y, s, 60, o => { const n = Math.floor(t / 7) % 3; if (n === 0 && t % 7 < 2.4) { const a = Math.min(1, (t % 7) * 3); at(o, 72, f2(760) - 62, a, q => { solid(q, box(-21, -12, 42, 21, 9), '#fff', null); flat(q, P('M-14 6L-24 16L-4 8Z'), '#fff'); text(q, 'moo', 0, -1.500, 14, '#5a2a78', F.clay, { w: 800 }); }); } });
    },
    ground(g, W, H, Y, cam, t, s) {
      g.fillStyle = vgrad(g, Y, Y + 46 * s, '#6a3f9c', '#53318a'); g.fillRect(0, Y, W, H - Y); g.fillStyle = '#53318a'; g.fillRect(0, Y + 45 * s, W, H);
      const w = 60 * s; g.fillStyle = '#8c55b8'; g.beginPath(); g.moveTo(-w, Y - 3 * s); for (let x = -(cam % w) - w; x < W + w; x += w) { g.quadraticCurveTo(x + w * .25, Y - 5 * s, x + w * .5, Y - 1 * s); g.quadraticCurveTo(x + w * .75, Y + 3 * s, x + w, Y - 1 * s); } g.lineTo(W + w, Y + 5 * s); g.lineTo(-w, Y + 5 * s); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, Y + .5 * s, W, 1.6 * s);
    }
  };

  // ---------- 3. Arcade ----------
  const stepY = (w, h, ...a) => { const f = waves(w, h, ...a); return x => Math.round(f(x) / 9) * 9; };
  const steps = (w, f) => { const p = new Path2D(); p.moveTo(-9, 12); for (let x = -9; x <= w + 9; x += 9) { p.lineTo(x, f(x)); p.lineTo(x + 9, f(x)); } p.lineTo(w + 18, 12); p.closePath(); return p; };
  const bit = (g, rows, u, pal, x = 0, y = 0) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { g.fillStyle = pal[r[i]]; g.fillRect(x + i * u, y + j * u, u + 1, u + 1); } });
  const BCLOUD = ['.....WWWW.......', '...WWWWWWWW.WW..', '.WWWWWWWWWWWWWW.', 'WWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWW', '.BBBBBBBBBBBBBB.'];
  const BTREE = ['...KKKK...', '..KGGGGK..', '.KGLGGGGK.', 'KGLGGGGGGK', 'KGGGGGDGGK', 'KGGGGGGDDK', '.KGGGDDDK.', '..KKTTKK..', '...KTTK...', '...KTTK...'];
  const BCOW = ['.........K.K', 'KKKKKKKKKWWK', 'KWWKKWWWWWOW', 'KWWKKWWKWWPP', 'KWWWWWWKWK..', 'KWWWWWWWWK..', 'KWKPPKKWWK..', 'KWK...KWK...'];
  const arcade = {
    id: 'arcade', name: 'Arcade', chaser: 'dino', pixel: true,
    style: { ink: '#14143c', line: 2.6, cel: true, dark: '#23105a', light: '#ffffff' },
    css: { sky: '#3f5cf5', on: '#ffffff', bg: '#14143c', card: '#2d2d70', ink: '#14143c', accent: '#ffe14d', paper: '#ffffff', muted: '#bfc3f7', big: '#6f88ff', font: F.arcade, weight: 700 },
    back(g, W, H, Y, cam, t, min, s) {
      const b = ['#2f43d6', '#3650e6', '#3f5cf5', '#4a73ff', '#5a93ff', '#74b8ff']; b.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Y * i / 6, W, Y / 6 + 1); if (i) for (let x = 0; x < W; x += 12) g.fillRect(x, Math.round(Y * i / 6) - 5, 6, 6); });
      for (let i = 0; i < 26; i++) { if (Math.sin(t * 1.6 + i * 2.1) < -.2) continue; g.fillStyle = i % 5 ? '#b9c8ff' : '#ffe14d'; g.fillRect(Math.round(R(i) * W / 3) * 3, Math.round(R(i + 50) * Y * .5 / 3) * 3, 3, 3); }
      const cl = (x, y, k, v) => { const w = W + 220 * s, px = (((x * w - cam * .05 + t * v) % w) + w) % w - 130 * s; put(g, 'ar-cloud', -1, -1, 100, 40, px, Y * y, s * k, o => bit(o, BCLOUD, 6, { W: '#ffffff', B: '#a9c4ff' })); }; cl(.08, .44, .9, 4); cl(.6, .3, .7, 3); cl(.95, .5, .8, 5);
      const f1 = stepY(1080, 66, [2, 30, .5], [5, 14, 2]), f2 = stepY(1260, 26, [3, 15, 1], [4, 8, 3]);
      strip(g, 'ar-1', 1080, 190, 9, .12, cam, W, Y, s, o => {
        at(o, 420, f1(420) + 9, 1, q => { flat(q, P('M-36 20V-54H-27V-45H-18V-54H-9V-45H0V-81H9V-72H18V-81H27V-72H36V-81H45V20Z'), '#14143c'); flat(q, P('M-30 20V-39H3V-66H39V20Z'), '#5b3fd6'); flat(q, box(14, -54, 12, 15), '#ffe14d'); flat(q, box(-21, -27, 9, 12), '#ffe14d'); flat(q, box(-6, -9, 18, 30), '#14143c'); });
        const p = steps(1080, f1); o.save(); o.lineWidth = 6; o.strokeStyle = '#14143c'; o.stroke(p); o.restore(); flat(o, p, '#2a3bc4'); o.save(); o.clip(p); o.translate(0, 9); o.lineWidth = 9; o.strokeStyle = '#4c63ec'; o.stroke(p); o.restore(); for (let i = 0; i < 26; i++) flat(o, box(R(i) * 1070, -R(i + 9) * 60, 12, 6), '#1f2ea6');
      });
      strip(g, 'ar-2', 1260, 170, 9, .38, cam, W, Y, s, o => {
        for (const [x, k] of [[90, 7], [160, 5.5], [610, 7], [1010, 6.5], [1080, 5]]) at(o, x, f2(x) - 9.4 * k + 9, 1, q => bit(q, BTREE, k, { K: '#14143c', G: '#2fc25b', L: '#8df59a', D: '#1c8a48', T: '#a8622e' }));
        const p = steps(1260, f2); o.lineWidth = 6; o.strokeStyle = '#14143c'; o.stroke(p); flat(o, p, '#1fa06a'); o.save(); o.clip(p); o.translate(0, 9); o.lineWidth = 9; o.strokeStyle = '#4fe08a'; o.stroke(p); o.restore(); for (let i = 0; i < 24; i++) flat(o, box(R(i + 80) * 1250, -R(i + 99) * 14, 9, 6), '#177a55');
        at(o, 330, f2(330) - 38, 1, q => bit(q, BCOW, 5, { K: '#14143c', W: '#ffffff', P: '#ff8fb0', O: '#14143c' }));
        at(o, 820, f2(820) + 6, 1, q => { flat(q, box(-4, -46, 8, 50), '#14143c'); flat(q, box(-39, -78, 78, 36), '#14143c'); flat(q, box(-34, -73, 68, 26), '#ffe14d'); text(q, 'LVL 1', 0, -60, 17, '#14143c', F.arcade, { w: 700 }); });
      });
      for (const x of [470, 520, 570]) every(g, 1260, x, .38, cam, W, Y, s, 30, o => { const k = Math.abs(Math.cos(t * 3.2 + x)), y = f2(x) - 46; o.fillStyle = '#14143c'; o.fillRect(-10 * k - 3, y - 14, 20 * k + 6, 28); o.fillStyle = '#ffe14d'; o.fillRect(-10 * k, y - 11, 20 * k, 22); o.fillStyle = '#ff9f2e'; o.fillRect(-3 * k, y - 6, 6 * k, 12); });
      const ux = ((t * 26) % (W + 1400 * s)) - 100 * s; at(g, ux, Y * .36 + Math.round(Math.sin(t * 2) * 2) * 4, s, o => { o.fillStyle = '#14143c'; o.fillRect(-15, -21, 30, 15); o.fillRect(-33, -9, 66, 15); o.fillStyle = '#9ff3ff'; o.fillRect(-9, -15, 18, 9); o.fillStyle = '#ff5a7a'; o.fillRect(-27, -6, 54, 9); for (let i = 0; i < 4; i++) { o.fillStyle = (Math.floor(t * 5) + i) % 2 ? '#ffe14d' : '#fff'; o.fillRect(-21 + i * 12, -3, 6, 5); } });
    },
    ground(g, W, H, Y, cam, t, s) {
      g.fillStyle = '#14143c'; g.fillRect(0, Y, W, H - Y); const u = 36 * s, h = 15 * s; g.fillStyle = '#1e1e54'; for (let r = 0; r < 3; r++) for (let x = -((cam + (r % 2 ? u / 2 : 0)) % u) - u; x < W; x += u) g.fillRect(x + 2, Y + 11 * s + r * h, u - 4, h - 3.4);
      g.fillStyle = '#14143c'; g.fillRect(0, Y - 3, W, 12 * s); for (let x = -(cam % (u / 2)) - u; x < W; x += u / 2) { g.fillStyle = '#ff9f2e'; g.fillRect(x + 1.5, Y, u / 2 - 3, 6.5 * s); g.fillStyle = '#ffd08a'; g.fillRect(x + 1.5, Y, u / 2 - 3, 2.4 * s); }
    }
  };

  // ---------- 4. Sleepy Town ----------
  const NIGHTHOUSE = [[40, 96, 118, '#3b3f8f', '#5a4fb0'], [160, 82, 88, '#2f4c92', '#8a4f9a'], [262, 104, 140, '#443a86', '#35529c'], [452, 90, 102, '#33478f', '#7a4aa0'], [556, 76, 134, '#4a3f8c', '#2f5a9a'], [700, 112, 96, '#354a96', '#8f4f8f'], [830, 80, 122, '#3f3b88', '#4f62b8'], [1010, 100, 110, '#2f4a8c', '#75489c'], [1124, 74, 82, '#463c8c', '#3a5aa6']];
  const lampAt = [148, 420, 658, 960];
  const night = {
    id: 'night', name: 'Sleepy Town', chaser: 'monster',
    style: { ink: '#0a1030', line: 0, cel: false, dark: '#0d1140', light: '#ffe9b0', rim: '#ffd98a' },
    css: { sky: '#1b2a63', on: '#fff1cf', bg: '#0b1134', card: '#222e66', ink: '#0a1030', accent: '#ffc94d', paper: '#fff4da', muted: '#aeb8e6', big: '#2c4087', font: F.night, weight: 800 },
    back(g, W, H, Y, cam, t, min, s) {
      g.fillStyle = vgrad(g, 0, Y, '#101a4c', '#1d2b6b', '#3a3f92', '#7a5aa8'); g.fillRect(0, 0, W, H);
      const cw = Math.round(W / 80) * 80 + 80, ch = Math.round(Y / 60) * 60 + 60; put(g, `ni-stars${cw}x${ch}`, 0, 0, cw, ch, 0, 0, 1, o => { for (let i = 0; i < cw * ch / 2600; i++) flat(o, oval(R(i) * cw, R(i + 400) ** 1.3 * ch * .8, .5 + R(i + 90) * 1.1), alpha('#fff1cf', .25 + R(i + 7) * .6)); });
      for (let i = 0; i < 9; i++) { const a = Math.max(0, Math.sin(t * (.6 + R(i) * .8) + i * 2.4)) * .9, x = R(i + 21) * W, y = R(i + 33) * Y * .5, r = 4.5 * a * s; g.fillStyle = `rgba(255,241,207,${a})`; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
      const sh = t % 19; if (sh < .7) { const x = W * (.2 + sh * .6), y = Y * (.1 + sh * .22), q = g.createLinearGradient(x - 70 * s, y - 26 * s, x, y); q.addColorStop(0, 'rgba(255,241,207,0)'); q.addColorStop(1, 'rgba(255,241,207,.9)'); g.strokeStyle = q; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x - 70 * s, y - 26 * s); g.lineTo(x, y); g.stroke(); }
      // The moon tells the time: its minute hand is the round.
      const mk = Math.min(1.15, (Y / s) / 330, W / s / 330), mr = 52 * mk, mx = W - Math.max(W * .17, (mr + 14) * s), my = Math.max(Y * .33, (mr + 52) * s); glow(g, mx, my, 165 * mk * s, '#ffe9b0', .5);
      put(g, 'ni-moon', -56, -56, 112, 112, mx, my, s * mk, o => { solid(o, oval(0, 0, 52), '#ffe6a6', [-52, -52, 104, 104], { flat: true }); const q = o.createRadialGradient(-16, -18, 6, 0, 0, 54); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(.55, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(200,120,90,.5)'); flat(o, oval(0, 0, 52), q); for (const [x, y, r] of [[-26, 14, 7], [22, -24, 5.5], [14, 28, 8], [-18, -28, 4]]) { flat(o, oval(x, y, r), 'rgba(205,150,90,.24)'); flat(o, oval(x + 1, y + 1.2, r * .8), 'rgba(255,240,200,.5)'); } for (let i = 0; i < 12; i++) { const a = i * TAU / 12, b = i % 3 ? 42 : 39; wire(o, P(`M${(Math.sin(a) * 46).toFixed(1)} ${(-Math.cos(a) * 46).toFixed(1)}L${(Math.sin(a) * b).toFixed(1)} ${(-Math.cos(a) * b).toFixed(1)}`), '#a8743e', i % 3 ? 2.4 : 4); } });
      at(g, mx, my, s * mk, o => { for (const [a, l, w, c] of [[(300 + min / 2) * Math.PI / 180, 21, 5.5, '#5a3a4a'], [min * 6 * Math.PI / 180, 34, 4, '#c2506a']]) { o.save(); o.rotate(a); wire(o, P(`M0 5V${-l}`), c, w); o.restore(); } flat(o, oval(0, 0, 4.4), '#c2506a'); });
      for (const [x, y, k, v] of [[.2, .5, .9, 2.4], [.8, .42, .7, 1.7]]) { const w = W + 260 * s, px = (((x * w - cam * .04 + t * v) % w) + w) % w - 130 * s; put(g, 'ni-cloud', -95, -20, 190, 40, px, Y * y, s * k, o => { for (const [a, b, r, l] of [[0, 0, 90, 9], [-20, -8, 48, 8], [26, 8, 56, 7]]) flat(o, box(a - r, b - l / 2, r * 2, l, l / 2), 'rgba(150,140,215,.28)'); }); }
      const f = waves(1000, 70, [2, 22, 1], [3, 12, 3]); strip(g, 'ni-hill', 1000, 190, 8, .08, cam, W, Y, s, o => { for (let i = 0; i < 34; i++) { const x = R(i + 5) * 1000, k = .5 + R(i + 6) * .5; flat(o, P(`M${(x - 9 * k).toFixed(1)} ${(f(x) + 6).toFixed(1)}L${x.toFixed(1)} ${(f(x) - 34 * k).toFixed(1)}L${(x + 9 * k).toFixed(1)} ${(f(x) + 6).toFixed(1)}Z`), '#2f3580'); } flat(o, land(1000, f), vgrad(o, -110, 6, '#363b8b', '#4a4598')); for (let i = 0; i < 18; i++) { const x = 20 + R(i + 300) * 960, y = f(x) + 12 + R(i + 310) * 30; glow(o, x, y, 9, '#ffc94d', .5); flat(o, box(x - 1.6, y - 1.6, 3.2, 3.2, 1), '#ffd977'); } });
      strip(g, 'ni-town', 1220, 230, 8, .3, cam, W, Y, s, o => {
        flat(o, land(1220, () => -16), '#232c6c');
        NIGHTHOUSE.forEach(([x, w, h, c, roof], i) => {
          const b = box(x, -h, w, h + 8, 5); flat(o, b, vgrad(o, -h, 0, mix(c, '#8f7fe0', .14), mix(c, '#141a50', .45))); o.save(); o.clip(b); flat(o, box(x + w * .8, -h, w, h + 9), 'rgba(10,14,50,.28)'); flat(o, box(x, -h, 3, h), 'rgba(255,233,176,.3)'); o.restore();
          const rh = 34 + R(i + 60) * 22, p = i % 3 === 1 ? P(`M${x - 9}-${h - 3}Q${x + w * .1}-${h + rh} ${x + w / 2}-${h + rh}T${x + w + 9}-${h - 3}Z`) : P(`M${x - 9}-${h - 3}L${x + w * .5}-${h + rh}L${x + w + 9}-${h - 3}Z`); flat(o, box(x + w * .7, -h - rh, 12, rh, 2), mix(roof, '#0d1140', .4)); solid(o, p, roof, [x - 9, -h - rh, w + 18, rh], { flat: true }); o.save(); o.clip(p); flat(o, p, vgrad(o, -h - rh, -h, 'rgba(255,233,176,.25)', 'rgba(10,14,50,.35)')); for (let r = 1; r < 5; r++) wire(o, P(`M${x - 12}-${h + r * 11}H${x + w + 12}`), 'rgba(10,14,50,.2)', 2); o.restore();
          const n = w > 95 ? 3 : 2, m = Math.floor((h - 34) / 34) + 1; for (let a = 0; a < n; a++) for (let r = 0; r < m; r++) { const wx = x + w * (a + 1) / (n + 1) - 9, wy = -h + 13 + r * 34, big = i === 2 && a === 1 && r === 0; if (big || wy > -24) continue; const on = R(i * 7 + a * 3 + r * 11) > .42; if (on) glow(o, wx + 9, wy + 11, 26, '#ffc94d', .4); flat(o, box(wx - 2, wy - 2, 22, 26, 4), mix(c, '#0d1140', .5)); flat(o, box(wx, wy, 18, 22, 3), on ? vgrad(o, wy, wy + 22, '#ffe9a8', '#ffb84a') : '#1a2258'); wire(o, P(`M${(wx + 9).toFixed(1)} ${wy}v22M${wx.toFixed(1)} ${wy + 11}h18`), mix(c, '#0d1140', .5), 1.8); if (on && R(i * 5 + a + r) > .72) flat(o, P(`M${(wx + 3).toFixed(1)} ${wy + 22}v-6q0-3 3-3v-5l3 3h3l3-3v14z`), '#3a2a5c'); }
          flat(o, box(x + w * .5 - 8, -24, 17, 30, 7), mix(roof, '#0d1140', .5)); flat(o, oval(x + w * .5 + 4, -9, 1.5), '#ffd977');
        });
        // someone brushing their teeth
        const [bx, bw, bh] = [262, 104, 140]; glow(o, bx + bw / 2, -bh + 34, 44, '#ffc94d', .5); flat(o, box(bx + bw / 2 - 21, -bh + 11, 42, 46, 5), '#2a2a68'); flat(o, box(bx + bw / 2 - 18, -bh + 14, 36, 40, 3), vgrad(o, -bh, -bh + 54, '#fff0b8', '#ffc25a'));
        for (const x of lampAt) { wire(o, P(`M${x} 4V-74Q${x} -86 ${x + 12} -86`), '#141a4c', 5); flat(o, P(`M${x + 6} -78L${x + 9} -90H${x + 21}L${x + 24} -78Z`), '#141a4c'); }
        for (const [x, r] of [[20, 17], [430, 20], [652, 16], [940, 21], [985, 14], [1208, 18]]) flat(o, oval(x, -10, r * 1.3, r), '#1c2562');
      });
      every(g, 1220, 314, .3, cam, W, Y, s, 60, o => { const b = Math.sin(t * 13) * 2.4 * (Math.sin(t * .8) > -.4 ? 1 : 0); o.save(); o.clip(box(-18, -126, 36, 40, 3)); flat(o, oval(0, -84, 15, 13), '#7d6fe0'); flat(o, oval(0, -104, 10.500), '#ffb9a0'); flat(o, P('M-11-107Q-9-119 1-117Q12-117 11-106Q0-112-11-107Z'), '#4a2a5a'); for (const x of [-4, 4]) flat(o, oval(x, -105, 1.5), '#2a1a40'); flat(o, oval(0, -98.500, 4.500, 2.600), '#fff'); wire(o, P(`M${(1 + b).toFixed(1)}-98.500H${(15 + b).toFixed(1)}`), '#5cc8ff', 2.4); wire(o, P(`M${(14 + b).toFixed(1)}-98L16-86`), '#ffb9a0', 4.500); o.restore(); wire(o, P('M0-126V-119M-18-88H18'), '#2a2a68', 1.8); });
      every(g, 1220, 756, .3, cam, W, Y, s, 60, o => { const w = Math.sin(t * 2) * 7, k = (t * .21) % 1 < .05; o.translate(0, -132); flat(o, P('M-9 4Q-13-14 0-16Q13-14 9 4Z'), '#0d1238'); flat(o, oval(0, -21, 8.500, 7.500), '#0d1238'); flat(o, P('M-8-22L-7-33L-1-27ZM8-22L7-33L1-27Z'), '#0d1238'); wire(o, new Path2D(`M8 1Q22 2 ${20 + w * .4} ${-12 + w * .3}`), '#0d1238', 3.6); if (!k) for (const x of [-3.500, 3.500]) flat(o, oval(x, -21, 1.9, 2.3), '#ffe14d'); });
      for (const x of lampAt) every(g, 1220, x + 15, .3, cam, W, Y, s, 100, o => { const a = .9 + Math.sin(t * 9 + x) * .04; glow(o, 0, -76, 46, '#ffd977', .7 * a); const q = o.createLinearGradient(0, -76, 0, 0); q.addColorStop(0, `rgba(255,217,119,${.32 * a})`); q.addColorStop(1, 'rgba(255,217,119,0)'); flat(o, P('M-8-76H8L38 2H-38Z'), q); flat(o, oval(0, -76, 6, 3.500), '#fff4cf'); });
      const zz = t % 5; every(g, 1220, 870, .3, cam, W, Y, s, 60, o => { for (let i = 0; i < 3; i++) { const a = ((zz / 5 + i / 3) % 1); o.globalAlpha = Math.sin(a * Math.PI) * .8; text(o, 'z', 12 + a * 26 + Math.sin(a * 8) * 4, -172 - a * 46, 10 + a * 12, '#d9d2ff', F.night, { w: 800, rot: .2 }); } });
    },
    ground(g, W, H, Y, cam, t, s) {
      g.fillStyle = vgrad(g, Y, Y + 44 * s, '#1c2558', '#0b1134'); g.fillRect(0, Y, W, H - Y); g.fillStyle = '#0b1134'; g.fillRect(0, Y + 43 * s, W, H);
      g.fillStyle = '#4a4f9c'; g.fillRect(0, Y - 2 * s, W, 5 * s); g.fillStyle = 'rgba(255,217,119,.45)'; g.fillRect(0, Y - 2 * s, W, 1.5 * s); g.fillStyle = '#1c2558'; const u = 38 * s; for (let x = -(cam % u); x < W; x += u) g.fillRect(x, Y - 1 * s, 1.8 * s, 4 * s);
    },
    front(g, W, H, Y, cam, t, s) { for (let i = 0; i < 7; i++) { const x = (((R(i + 70) * (W + 60) - cam * .7 + Math.sin(t * .5 + i * 2) * 26 * s) % (W + 60)) + W + 60) % (W + 60) - 30, y = Y - (40 + R(i + 80) * 130 + Math.sin(t * .8 + i) * 12) * s, a = Math.max(0, Math.sin(t * 1.4 + i * 1.7)); glow(g, x, y, 9 * s, '#e9ff8a', .75 * a); } }
  };

  // ---------- 5. Breakfast Table ----------
  const BW = 1420;
  const breakfast = {
    id: 'breakfast', name: 'Breakfast Table', chaser: 'foot',
    style: { ink: '#5a1f2a', line: 0, cel: false, dark: '#7a2a4a', light: '#ffffff' },
    css: { sky: '#ffdf8f', on: '#5a1626', bg: '#6e1a2c', card: '#8f2f42', ink: '#5a1626', accent: '#ffd23f', paper: '#fff7e6', muted: '#f5c6bf', big: '#ffeebd', font: F.breakfast, weight: 400 },
    back(g, W, H, Y, cam, t, min, s) {
      g.fillStyle = vgrad(g, 0, Y, '#ffd06f', '#ffe39c', '#fff0c4'); g.fillRect(0, 0, W, H);
      strip(g, 'br-wall', 960, 520, 0, .05, cam, W, Y, s, o => { for (let i = 0; i < 24; i++) flat(o, box(i * 40, -520, 20, 520), 'rgba(255,255,255,.14)'); for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { const x = i * 80 + (j % 2) * 40 + 10, y = -40 - j * 64; at(o, x, y, .34, q => { flat(q, P('M0-30C18-30 27-12 27 2C27 18 15 27 0 27S-27 18-27 2C-27-12-18-30 0-30Z'), 'rgba(255,255,255,.35)'); flat(q, oval(0, 5, 10), 'rgba(255,170,60,.28)'); }); } });
      strip(g, 'br-win', 1000, 300, 4, .11, cam, W, Y, s, o => { // window, clock-like plate shelf
        at(o, 250, -96, 1, q => { solid(q, box(-88, -152, 176, 168, 10), '#ffffff', [-88, -152, 176, 168]); flat(q, box(-76, -140, 152, 144, 5), vgrad(q, -140, 4, '#8fdcf2', '#dff6ee')); q.save(); q.clip(box(-76, -140, 152, 144, 5)); flat(q, oval(-38, 14, 78, 40), '#9bd98a'); flat(q, oval(50, 20, 74, 48), '#7fcb7c'); at(q, 34, -26, .62, c => cow(c, '#fffaf2', '#6a4a3a')); at(q, -36, -108, .42, c => puff(c, '#ffffff', true)); q.restore(); flat(q, box(-4, -140, 8, 144), '#fff'); flat(q, box(-76, -72, 152, 7), '#fff'); solid(q, box(-98, 12, 196, 13, 5), '#fff6e4', [-98, 12, 196, 13]);
          for (const d of [-1, 1]) { const p = P(d < 0 ? 'M-100-158H-30Q-34-96-92-54Q-104-90-100-158Z' : 'M100-158H30Q34-96 92-54Q104-90 100-158Z'); flat(q, p, '#fff'); q.save(); q.clip(p); for (let i = -7; i < 8; i++) { flat(q, box(i * 16, -160, 8, 120), 'rgba(238,74,84,.5)'); flat(q, box(-110, -160 + (i + 7) * 14, 220, 7), 'rgba(238,74,84,.4)'); } q.restore(); } solid(q, box(-108, -166, 216, 11, 5.500), '#e0a05a', [-108, -166, 216, 11]); });
        at(o, 720, -150, 1, q => { solid(q, box(-110, 0, 220, 11, 4), '#d9935a', [-110, 0, 220, 11]); for (const x of [-84, 84]) flat(q, P(`M${x - 5} 11h10l-5 18z`), '#b8733f'); for (const [x, c, k] of [[-78, '#ee5a62', 1], [-42, '#5cbfc4', .8], [-8, '#ffffff', 1.05]]) at(q, x, 0, k, m => { solid(m, box(-14, -27, 28, 27, 7), c, [-14, -27, 28, 27]); wire(m, P('M14-21q11 1 10 9t-11 6'), c, 5); }); solid(q, P('M34 0L28-20H64L58 0Z'), '#d9704a', [28, -20, 36, 20]); for (const [a, b] of [[-.5, 24], [0, 34], [.5, 25], [-.95, 18], [.95, 17]]) { q.save(); q.translate(46, -18); q.rotate(a); solid(q, oval(0, -b * .6, 6, b * .55), '#62b86a', [-6, -b * 1.1, 12, b * 1.1]); q.restore(); } solid(q, oval(88, -19, 12, 19), '#fff6e4', [76, -38, 24, 38]); });
      });
      flat(g, box(0, Y - 26 * s, W, 30 * s), vgrad(g, Y - 26 * s, Y, '#f2a0a0', '#e77c86')); flat(g, box(0, Y - 26 * s, W, 2.4 * s), 'rgba(255,255,255,.65)');
      strip(g, 'br-props', BW, 330, 6, .34, cam, W, Y, s, o => {
        const sh = (x, w) => flat(o, oval(x + 8, -3, w, 7), 'rgba(110,26,44,.28)');
        sh(130, 82); at(o, 130, 0, 1, q => { flat(q, P('M62-196L82-186V-8L62 0Z'), '#2a63b8'); solid(q, box(-66, -198, 130, 198, 4), '#3f8ff0', [-66, -198, 130, 198]); flat(q, P('M-66-198H64L82-187H-46Z'), '#7fbcff'); q.save(); q.clip(box(-66, -198, 130, 198, 4)); for (let i = 0; i < 16; i++) { q.save(); q.translate(0, -78); q.rotate(i * TAU / 16); flat(q, P('M0 0L-18-190H18Z'), 'rgba(255,255,255,.1)'); q.restore(); } q.restore(); text(q, 'SOGGY', 0, -167, 26, '#ffd23f', F.breakfast, { line: '#c22f45', rot: -.05 }); text(q, "O's", 4, -140, 28, '#ffffff', F.breakfast, { line: '#c22f45', rot: -.05 });
          solid(q, P('M-48-52H48Q44-14 14-10H-14Q-44-14-48-52Z'), '#ffffff', [-48, -52, 96, 42]); solid(q, oval(0, -53, 48, 11), '#fff3dc', null); for (const [x, y] of [[-30, -55], [-12, -50], [8, -57], [26, -51], [-4, -60]]) { wire(q, oval(x, y, 6, 4), '#e0913c', 4); } solid(q, P('M-19-62Q-24-104 0-106Q24-104 19-62Q0-56-19-62Z'), '#ffb648', [-22, -106, 44, 46]); for (const x of [-8, 8]) { flat(q, oval(x, -88, 6.500), '#fff'); flat(q, oval(x + (x < 0 ? 2 : -2), -87, 3), '#3a1626'); } wire(q, P('M-7-75Q0-69 7-75'), '#3a1626', 2.8); flat(q, box(-58, -20, 44, 13, 3), '#ffd23f'); text(q, 'NOW WETTER', -36, -13, 5.600, '#6e1a2c', F.breakfast); });
        sh(290, 44); at(o, 290, 0, 1, q => { flat(q, P('M34-118L46-111V-6L34 0Z'), '#c7d9ea'); solid(q, box(-36, -118, 71, 118, 3), '#ffffff', [-36, -118, 71, 118]); flat(q, P('M-36-118L-22-146H22L35-118Z'), '#e6eef7'); flat(q, P('M35-118L22-146L30-141L46-111Z'), '#c7d9ea'); solid(q, box(-24, -160, 48, 16, 2), '#ee5a62', [-24, -160, 48, 16]); flat(q, P('M-36-46Q-18-60 0-46T35-46V0H-36Z'), '#5cc8ff'); text(q, 'MILK?', 0, -88, 18, '#3f6fd0', F.breakfast); text(q, 'PROBABLY', 0, -70, 7.500, '#ee5a62', F.breakfast); });
        sh(720, 60); at(o, 720, 0, 1, q => { solid(q, P('M-26-56Q-24-6 0-4Q24-6 26-56Z'), '#fff', [-26, -56, 52, 52]); solid(q, box(-19, -8, 38, 8, 4), '#fff', null); solid(q, P('M0-104C20-104 29-76 27-58C10-50-10-50-27-58C-29-76-20-104 0-104Z'), '#ffe2c4', [-28, -104, 56, 52]); flat(q, P('M-27-62Q0-50 27-62L26-55Q0-44-26-55Z'), '#e9d9ee'); for (const x of [-9, 9]) wire(q, P(`M${x - 5}-78q5 5 10 0`), '#6e1a2c', 2.8); });
        sh(850, 42); at(o, 850, 0, 1, q => { solid(q, box(-35, -76, 70, 76, 13), '#d6334f', [-35, -76, 70, 76]); flat(q, box(-28, -70, 9, 60, 4.500), 'rgba(255,255,255,.4)'); solid(q, box(-24, -51, 50, 33, 4), '#fff7e6', [-24, -51, 50, 33]); text(q, 'JAM', 1, -39, 15, '#c22f45', F.breakfast); text(q, 'not for hair', 1, -26, 6, '#6e1a2c', F.breakfast); const l = P('M-38-94H38V-74Q31-68 25-75Q19-68 12-75Q6-68 0-75Q-6-68-12-75Q-19-68-25-75Q-31-68-38-74Z'); flat(q, l, '#fff'); q.save(); q.clip(l); for (let i = -5; i < 6; i++) { flat(q, box(i * 12, -96, 6, 30), 'rgba(63,143,240,.45)'); } flat(q, box(-40, -88, 80, 5), 'rgba(63,143,240,.4)'); q.restore(); });
        sh(1010, 40); at(o, 1010, 0, 1, q => { const p = P('M-29-112H29L23 0H-23Z'); flat(q, p, 'rgba(255,255,255,.55)'); solid(q, P('M-27-92H27L22-4H-22Z'), '#ffa02e', [-27, -92, 54, 88]); solid(q, oval(0, -92, 27, 5), '#ffc56b', null); wire(q, P('M12-88L24-140L42-146'), '#fff', 7); wire(q, P('M12-88L24-140L42-146'), '#ee5a62', 3); flat(q, box(-20, -100, 6, 84, 3), 'rgba(255,255,255,.6)'); solid(q, oval(-28, -110, 18), '#ffb648', [-46, -128, 36, 36]); flat(q, oval(-28, -110, 13.500), '#ffe0a0'); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; wire(q, P(`M-28-110L${(-28 + Math.cos(a) * 12).toFixed(1)} ${(-110 + Math.sin(a) * 12).toFixed(1)}`), '#ffb648', 1.8); } });
        sh(1180, 80); at(o, 1180, 0, 1, q => { solid(q, P('M-84-10H84Q74 0 60 0H-60Q-74 0-84-10Z'), '#fff', [-84, -10, 168, 10]); for (let i = 0; i < 4; i++) solid(q, box(-62 + i * 2, -22 - i * 12, 124 - i * 5, 14, 7), i % 2 ? '#f2b566' : '#e8a04e', [-62, -22 - i * 12, 124, 14]); flat(q, P('M-54-62Q-50-70-20-70H28Q56-70 54-60Q56-34 46-34T38-54Q30-58 24-50Q20-22 12-24T6-52Q-10-60-22-52Q-28-40-34-42T-40-56Q-54-54-54-62Z'), 'rgba(176,84,20,.88)'); solid(q, box(-15, -84, 30, 17, 4), '#ffe884', [-15, -84, 30, 17]); });
        sh(1340, 38); at(o, 1340, 0, 1, q => { wire(q, P('M30-52q24 0 22-20t-24-15'), '#5cbfc4', 10); solid(q, box(-33, -78, 66, 78, 12), '#5cbfc4', [-33, -78, 66, 78]); flat(q, oval(0, -76, 29, 5.500), '#5a2e22'); text(q, 'NO', 0, -44, 22, '#fff7e6', F.breakfast); });
      });
      // The toaster pops when it feels like it.
      every(g, BW, 510, .34, cam, W, Y, s, 130, o => {
        const c = t % 6.5, up = c < .5 ? Math.sin(c / .5 * Math.PI * .5) * 1 : c < 1.6 ? 1 + Math.sin((c - .5) * 20) * .04 * (1.6 - c) : c < 2.2 ? 1 - (c - 1.6) / .6 : 0, j = c > 5.6 ? Math.sin(t * 60) * 1.5 : 0;
        const T = (x, d) => { o.save(); o.translate(x, -88 - up * 58 * d); o.rotate(up * .12 * (x < 0 ? -1 : 1)); put(o, 'br-toast', -30, -34, 60, 70, 0, 0, 1, q => { solid(q, P('M-24 30V-8C-33-14-28-30-14-30H14C28-30 33-14 24-8V30Z'), '#d98a3c', [-28, -30, 56, 60]); flat(q, P('M-19 28V-9C-26-15-22-25-12-25H12C22-25 26-15 19-9V28Z'), '#ffdf9c'); for (const x of [-7, 7]) flat(q, oval(x, -5, 2.6, 3.2), '#5a2a1a'); flat(q, oval(0, 5, 4, 5), '#5a2a1a'); }); o.restore(); }; T(-20, 1); T(24, .82);
        o.translate(j, 0); put(o, 'br-toaster', -100, -100, 200, 108, 0, 0, 1, q => { flat(q, oval(8, -3, 92, 7), 'rgba(110,26,44,.28)'); for (const x of [-56, 56]) flat(q, box(x - 10, -7, 20, 8, 3), '#5a2a3a'); solid(q, P('M-82-8V-54Q-80-88-46-90H46Q80-88 82-54V-8Q82-4 76-4H-76Q-82-4-82-8Z'), '#dfe6ef', [-82, -90, 164, 86]); flat(q, P('M-82-34H82V-22H-82Z'), 'rgba(238,74,84,.85)'); flat(q, P('M-60-80Q-20-84 34-81Q-6-74-58-66Z'), 'rgba(255,255,255,.75)'); for (const x of [-20, 24]) flat(q, box(x - 27, -91, 54, 6, 3), '#5a4a5c'); });
        flat(o, box(80, -62, 5, 40, 2.500), '#a8b2c2'); solid(o, box(74, -36 - up * 24, 20, 10, 5), '#ee5a62', null); if (up > .2 && c < 1.4) for (let i = 0; i < 3; i++) { o.globalAlpha = (1.4 - c) * .4; flat(o, oval(-30 + i * 32, -120 - c * 40 - i * 7, 10 + c * 9), '#fff'); }
      });
      every(g, BW, 1340, .34, cam, W, Y, s, 60, o => { for (let i = 0; i < 2; i++) wire(o, new Path2D(`M${-9 + i * 18} -90Q${-9 + i * 18 + Math.sin(t * 2 + i) * 9} -106 ${-9 + i * 18} -120T${-9 + i * 18} -146`), 'rgba(255,255,255,.6)', 5); });
      every(g, BW, 1180, .34, cam, W, Y, s, 140, o => { const a = t * 1.7, x = Math.sin(a) * 70, y = -112 + Math.sin(a * 2.3) * 16, d = Math.cos(a) > 0 ? 1 : -1; o.translate(x, y); o.scale(d, 1); flat(o, oval(-1, -7 + Math.sin(t * 60) * 1.5, 4, 6, -.4), 'rgba(255,255,255,.8)'); solid(o, oval(0, 0, 8, 5.500), '#ffc62e', [-8, -5, 16, 11]); wire(o, P('M-2-4.500V4.500M2-4.500V4.500'), '#3a1626', 2); flat(o, oval(5.500, -1, 1.2), '#3a1626'); });
    },
    ground(g, W, H, Y, cam, t, s) {
      g.fillStyle = '#7a2134'; g.fillRect(0, Y, W, H - Y); const u = 24 * s; g.fillStyle = 'rgba(255,214,200,.075)'; for (let x = -(cam % (u * 2)) - u * 2; x < W; x += u * 2) g.fillRect(x, Y, u, 3 * u); for (let j = 0; j < 2; j++) g.fillRect(0, Y + j * u * 2, W, u); g.fillStyle = vgrad(g, Y, Y + 50 * s, 'rgba(110,26,44,0)', '#6e1a2c'); g.fillRect(0, Y, W, 51 * s); g.fillStyle = '#6e1a2c'; g.fillRect(0, Y + 50 * s, W, H);
      g.fillStyle = '#fff3e0'; g.fillRect(0, Y - 2 * s, W, 4 * s); const v = 11 * s; g.beginPath(); for (let x = -(cam % v) - v; x < W + v; x += v) { g.moveTo(x + v, Y + 2 * s); g.arc(x + v / 2, Y + 2 * s, v / 2, 0, Math.PI); } g.fill();
    },
    front(g, W, H, Y, cam, t, s) { const a = .13 + Math.sin(t * .4) * .03, x = W * .1; for (const [o, w] of [[0, .16], [.24, .08], [.4, .2]]) { const q = g.createLinearGradient(x + o * W, 0, x + o * W + Y * .5, Y); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x + o * W, 0); g.lineTo(x + (o + w) * W, 0); g.lineTo(x + (o + w) * W + Y * .55, Y); g.lineTo(x + o * W + Y * .55, Y); g.fill(); } }
  };

  // ---------- 6. Bath Time ----------
  const bubble = (g, x, y, r) => { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1, r * .1); g.stroke(); g.strokeStyle = 'rgba(255,150,220,.55)'; g.beginPath(); g.arc(x, y, r * .82, .3, 1.5); g.stroke(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(x - r * .38, y - r * .42, r * .24, r * .14, -.7, 0, TAU); g.fill(); };
  const TW = 1360;
  const bathroom = {
    id: 'bathroom', name: 'Bath Time', chaser: 'goose',
    style: { ink: '#143a5a', line: 0, cel: false, dark: '#23408a', light: '#ffffff' },
    css: { sky: '#86d9e4', on: '#0f3556', bg: '#123a5c', card: '#24557e', ink: '#0f3556', accent: '#ffdc4a', paper: '#f4feff', muted: '#b7dcf0', big: '#a9e8ee', font: F.bathroom, weight: 400 },
    back(g, W, H, Y, cam, t, min, s) {
      g.fillStyle = vgrad(g, 0, Y, '#6fcbdc', '#8fdde6', '#b9eeec'); g.fillRect(0, 0, W, H);
      const tu = 58; strip(g, 'ba-tiles', tu * 16, tu * 12, 0, .1, cam, W, Y, s, o => { for (let j = 0; j < 12; j++) for (let i = 0; i < 16; i++) { const x = i * tu, y = -(j + 1) * tu, v = R(i * 13 + j * 7), p = box(x + 1.5, y + 1.5, tu - 3, tu - 3, 6); flat(o, p, j === 3 ? (i % 2 ? 'rgba(255,255,255,.4)' : 'rgba(47,150,190,.3)') : `rgba(255,255,255,${.1 + v * .1})`); o.save(); o.clip(p); flat(o, box(x, y, tu, 5), 'rgba(255,255,255,.3)'); flat(o, box(x, y + tu - 5, tu, 5), 'rgba(30,110,160,.13)'); if (v > .8) flat(o, P(`M${x + 10} ${y + 28}L${x + 28} ${y + 10}H${x + 38}L${x + 10} ${y + 38}Z`), 'rgba(255,255,255,.3)'); o.restore(); if (j === 3 && i % 4 === 1) at(o, x + tu / 2 - 1, y + tu / 2 + 12, 1.25, q => duckling(q)); } });
      strip(g, 'ba-wall', 1120, 380, 4, .16, cam, W, Y, s, o => {
        at(o, 190, -214, 1, q => { flat(q, oval(4, 8, 74), 'rgba(20,70,110,.18)'); solid(q, oval(0, 0, 72), '#ffffff', [-72, -72, 144, 144]); flat(q, oval(0, 0, 57), vgrad(q, -57, 57, '#2f7fd0', '#8fd0f5')); q.save(); q.clip(oval(0, 0, 57)); flat(q, oval(-18, 66, 60, 34), '#7fd08a'); at(q, 24, 20, .7, c => puff(c, '#fff', true)); at(q, -14, -14, .55, c => { solid(c, oval(0, 0, 26, 30), '#ffb48f', [-26, -30, 52, 60]); flat(c, P('M-26-6Q-24-34 0-34T26-6Q0-20-26-6Z'), '#7a4028'); for (const x of [-9, 9]) { flat(c, oval(x, 0, 8), '#fff'); flat(c, oval(x + 1, 2, 3.6), '#1d1024'); } flat(c, oval(0, 16, 5, 6), '#7a2038'); }); q.restore(); wire(q, oval(0, 0, 57), 'rgba(35,64,138,.25)', 3); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .4; flat(q, oval(Math.cos(a) * 64.500, Math.sin(a) * 64.500, 3), '#b9c9dc'); } });
        at(o, 560, -170, 1, q => { solid(q, box(-92, 0, 184, 10, 4), '#fff', [-92, 0, 184, 10]); solid(q, box(-80, -66, 36, 66, 9), '#ff8fc4', [-80, -66, 36, 66]); solid(q, box(-70, -80, 16, 16, 3), '#fff', null); flat(q, box(-76, -46, 28, 30, 3), '#fff'); text(q, 'NO', -62, -37, 9, '#c23a78', F.bathroom); text(q, 'TEARS', -62, -28, 8, '#c23a78', F.bathroom); text(q, '(some)', -62, -20, 6.500, '#c23a78', F.bathroom); solid(q, box(-34, -52, 32, 52, 8), '#7ed957', [-34, -52, 32, 52]); solid(q, P('M-26-52V-60H-10V-52ZM-18-60V-68H-32'), '#fff', null); flat(q, oval(-18, -24, 11), '#fff'); text(q, 'GOO', -18, -23.500, 9, '#2f8a3a', F.bathroom); solid(q, P('M14-34H50L46 0H18Z'), '#ffd23f', [14, -34, 36, 34]); for (const [x, c, r] of [[24, '#ee5a62', -.15], [38, '#5c8cff', .2]]) { q.save(); q.translate(x, -30); q.rotate(r); solid(q, box(-3, -40, 6, 42, 3), c, [-3, -40, 6, 42]); flat(q, box(2, -42, 8, 14, 2), '#fff'); q.restore(); } solid(q, box(60, -14, 28, 14, 6), '#b28dff', [60, -14, 28, 14]); });
        at(o, 880, -150, 1, q => { solid(q, box(-52, -52, 104, 8, 4), '#d6e2ee', [-52, -52, 104, 8]); solid(q, box(-42, -48, 62, 104, 4), '#ff8a8a', [-42, -48, 62, 104]); flat(q, box(-42, 26, 62, 9), '#fff'); flat(q, box(-42, 40, 62, 5), '#fff'); text(q, 'HIS?', -11, -10, 18, '#fff', F.bathroom); solid(q, box(26, -48, 24, 66, 4), '#ffe27a', [26, -48, 24, 66]); });
      });
      flat(g, box(0, Y - 20 * s, W, 22 * s), vgrad(g, Y - 20 * s, Y, '#e9fbff', '#9cc9dd')); flat(g, box(0, Y - 20 * s, W, 2 * s), '#fff');
      strip(g, 'ba-tub', TW, 400, 6, .33, cam, W, Y, s, o => {
        const sh = (x, w) => flat(o, oval(x + 6, -3, w, 7), 'rgba(18,58,92,.25)');
        // toilet, roll and plunger
        sh(700, 58); at(o, 700, 0, 1, q => { solid(q, box(-52, -132, 60, 62, 8), '#ffffff', [-52, -132, 60, 62]); solid(q, box(-57, -140, 70, 13, 5), '#ffffff', [-57, -140, 70, 13]); solid(q, box(-10, -124, 14, 6, 3), '#b9c9dc', null); solid(q, P('M-34-66H46Q50-34 22-24L26 0H-30L-26-26Q-36-40-34-66Z'), '#ffffff', [-36, -66, 86, 66]); solid(q, box(-40, -76, 94, 12, 6), '#ffb0c8', [-40, -76, 94, 12]); });
        sh(850, 26); at(o, 850, 0, 1, q => { solid(q, box(-4, -96, 8, 78, 4), '#e2b06a', [-4, -96, 8, 78]); solid(q, P('M-27-2Q-26-30 0-31Q26-30 27-2Q0 6-27-2Z'), '#e8483f', [-27, -31, 54, 34]); });
        sh(950, 34); at(o, 950, 0, 1, q => { for (const [x, y] of [[-20, 0], [20, 0], [0, -36]]) { solid(q, box(x - 19, y - 37, 38, 37, 6), '#ffffff', [x - 19, y - 37, 38, 37]); solid(q, oval(x, y - 37, 19, 6), '#f2f8ff', null); flat(q, oval(x, y - 37, 6, 2.2), '#b58a6a'); } flat(q, P('M20-32H39V8Q46 12 52 4V-2Q44 2 44-6V-32Z'), '#fff'); });
        // scales with opinions
        sh(1120, 56); at(o, 1120, 0, 1, q => { solid(q, P('M-50-4L-42-24H42L50-4Q50 0 44 0H-44Q-50 0-50-4Z'), '#b28dff', [-50, -24, 100, 24]); solid(q, box(-23, -20, 46, 13, 4), '#fff', null); text(q, 'RUDE', 0, -13, 11, '#4a2a90', F.bathroom); });
        // shower rail and curtain
        sh(1270, 60); solid(o, box(TW - 1500 + 1130, -372, 460, 7, 3), '#d6e2ee', null);
      });
      const TUB = 330; every(g, TW, TUB, .33, cam, W, Y, s, 300, o => {
        put(o, 'ba-curtain', -290, -400, 170, 404, 0, 0, 1, q => { const p = new Path2D('M-272 -366H-150Q-138 -180 -160 -10Q-172 2 -184 -8Q-196 2 -208 -8Q-222 2 -234 -8Q-248 2 -262 -8Q-280 -190 -272 -366Z'); solid(q, p, '#ff9fc0', [-280, -366, 140, 366]); q.save(); q.clip(p); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) at(q, -262 + i * 36 + (j % 2) * 16, -340 + j * 46, .5, z => { flat(z, P('M-15-3C-20-14-8-15 0-14C6-14 14-17 15-9C15-1 8 0 0 0S-14 0-15-3Z'), '#fff'); flat(z, oval(8, -20, 8.500), '#fff'); }); for (let i = 0; i < 5; i++) { const x = -258 + i * 26; flat(q, P(`M${x} -366Q${x - 4} -180 ${x + 3} 0H${x + 13}Q${x + 8} -180 ${x + 10} -366Z`), 'rgba(150,40,110,.18)'); } q.restore(); for (let i = 0; i < 5; i++) wire(q, oval(-264 + i * 27, -368, 5, 7), '#d6e2ee', 2.6); });
        put(o, 'ba-tap', 120, -300, 130, 304, 0, 0, 1, q => { wire(q, P('M214-60V-262Q214-284 190-284H168'), '#8fa6bf', 10); wire(q, P('M212-60V-262Q212-282 190-282.500H168'), '#e4eef7', 4); solid(q, P('M140-262Q142-286 166-286T192-262Z'), '#c9d8e6', [140, -286, 52, 24]); });
        const drip = (t * .55) % 1; flat(o, oval(166, -258 + drip * drip * 128, 2.8, 4.6), 'rgba(90,180,240,.85)');
        // bather: a very relaxed cucumber-eyed someone
        const bob = Math.sin(t * 1.3) * 3; at(o, -84, -112 + bob, 1, q => { solid(q, P('M-32 40V-14Q-32-44 0-44T32-14V40Z'), '#ffb48f', [-32, -44, 64, 84]); solid(q, P('M-36-20Q-40-58 2-60Q42-58 34-20Q0-36-36-20Z'), '#5cc8ff', [-38, -60, 76, 40]); solid(q, oval(4, -60, 9), '#5cc8ff', null); for (const x of [-12, 12]) { solid(q, oval(x, -8, 9), '#7ed957', null); flat(q, oval(x, -8, 6.500), '#c9f2a8'); for (const a of [0, 2.1, 4.2]) flat(q, oval(x + Math.cos(a) * 3, -8 + Math.sin(a) * 3, .9, 1.4), '#7ed957'); } wire(q, P('M-9 10Q0 17 9 10'), '#8a3a3a', 3); });
        at(o, 62, -110 + Math.sin(t * 1.7 + 1) * 4, 1.9, q => { q.rotate(Math.sin(t * 1.7) * .07); duckling(q); });
        put(o, 'ba-foam', -180, -150, 360, 70, 0, Math.sin(t * .9) * 1.500, 1, q => { for (let i = 0; i < 34; i++) { const x = -150 + R(i + 5) * 300, r = 10 + R(i + 44) * 13, y = -98 - R(i + 71) * 14 * (1 - Math.abs(x) / 190); solid(q, oval(x, y, r), '#f6feff', [x - r, y - r, r * 2, r * 2]); } });
        put(o, 'ba-bath', -200, -110, 400, 116, 0, 0, 1, q => { flat(q, oval(6, -3, 170, 8), 'rgba(18,58,92,.28)'); for (const d of [-1, 1]) solid(q, P(`M${d * 98}-22Q${d * 126}-20 ${d * 122}-4Q${d * 130} 1 ${d * 112} 0Q${d * 98}-4 ${d * 98}-22Z`), '#ffcf4a', [d > 0 ? 96 : -130, -22, 34, 22]); const b = P('M-172-94H172Q168-14 104-12H-104Q-168-14-172-94Z'); solid(q, b, '#ffffff', [-172, -94, 344, 82]); q.save(); q.clip(b); flat(q, P('M-190-50Q-120-34-60-50T60-50T190-50V0H-190Z'), 'rgba(120,200,235,.22)'); q.restore(); solid(q, box(-184, -104, 368, 17, 8.500), '#ffffff', [-184, -104, 368, 17]); flat(q, box(-170, -101, 210, 4, 2), '#fff'); for (const [x, y, r] of [[-120, -84, 13], [-104, -76, 10], [128, -82, 12], [112, -88, 9]]) solid(q, oval(x, y, r), '#f6feff', [x - r, y - r, r * 2, r * 2]); });
      });
      for (let i = 0; i < 12; i++) { const life = 9 + R(i) * 8, a = ((t + R(i + 9) * 40) / life) % 1, x = (((R(i + 3) * (W + 80) - cam * .2 + Math.sin(t * .7 + i) * 14 * s) % (W + 80)) + W + 80) % (W + 80) - 40, r = (4 + R(i + 12) * 11) * s; g.globalAlpha = Math.min(1, a * 8, (1 - a) * 5); bubble(g, x, Y - 70 * s - a * (Y - 60 * s), r); } g.globalAlpha = 1;
    },
    ground(g, W, H, Y, cam, t, s) {
      g.fillStyle = vgrad(g, Y, Y + 46 * s, '#1f5580', '#123a5c'); g.fillRect(0, Y, W, H - Y); g.fillStyle = '#123a5c'; g.fillRect(0, Y + 45 * s, W, H); g.strokeStyle = 'rgba(183,220,240,.1)'; g.lineWidth = 2 * s; const u = 54 * s; g.beginPath(); for (let x = -(cam % u) - u; x < W + u; x += u) { g.moveTo(x, Y); g.lineTo(x - 18 * s, Y + 40 * s); } g.stroke();
      g.fillStyle = '#e9fbff'; g.fillRect(0, Y - 2 * s, W, 4 * s); g.fillStyle = '#7fc3dd'; g.fillRect(0, Y + 2 * s, W, 2.4 * s);
    },
    front(g, W, H, Y, cam, t, s) { for (let i = 0; i < 3; i++) { const a = ((t + i * 6) / 17) % 1, x = (((R(i + 200) * W - cam * .9 + Math.sin(t * .6 + i * 3) * 24 * s) % (W + 120)) + W + 120) % (W + 120) - 60; g.globalAlpha = Math.min(.8, a * 6, (1 - a) * 5); bubble(g, x, Y * (.62 - a * .7), (14 + i * 5) * s); } g.globalAlpha = 1; }
  };

  // Scenery grows with a tall sky and shrinks under a short one; a thin veil of air keeps players in front.
  const air = { tomato: ['#ff7a4d', .1], clay: ['#ffc7a8', .12], arcade: ['#3f5cf5', .14], night: ['#1b2360', .16], breakfast: ['#ffe6a8', .3], bathroom: ['#7fd3e2', .34] };
  const all = [tomato, clay, arcade, night, breakfast, bathroom];
  for (const w of all) { const paint = w.back, [c, a] = air[w.id]; w.back = function (g, W, H, Y, cam, t, min, s) { paint.call(w, g, W, H, Y, cam, t, min, clamp(Y / 360, s * .74, s * 1.35)); g.fillStyle = vgrad(g, Y * .3, Y, alpha(c, 0), alpha(c, a), alpha(c, a)); g.fillRect(0, Y * .3, W, Y * .7); }; }
  return all;
})();
