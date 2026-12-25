// The things that chase you. Each is drawn facing right, feet at 0,0, front edge near x = 60.
// p: { t, ph (step phase), walk 0..1, mood: angry | happy | dizzy | sleepy, min (elapsed minutes), pie }
const feet = (p, gap, lift = 18, stride = 13) => [0, 1].map(i => { const a = p.ph + i * Math.PI; return [Math.cos(a) * stride * p.walk + (i ? gap : -gap), -Math.max(0, Math.sin(a)) * lift * p.walk]; });
const ink0 = '#1d1024';
function hands(g, r, min, ink, hot) { for (let i = 0; i < 12; i++) { const a = i * TAU / 12, q = i % 3 ? .9 : .82; wire(g, P(`M${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}L${(Math.sin(a) * r * q).toFixed(1)} ${(-Math.cos(a) * r * q).toFixed(1)}`), ink, i % 3 ? 2.4 : 4.4); } g.save(); g.rotate((300 + min / 2) * Math.PI / 180); wire(g, P(`M0 5V${-r * .42}`), ink, 6); g.restore(); g.save(); g.rotate(min * 6 * Math.PI / 180); wire(g, P(`M0 7V${-r * .74}`), hot, 4.4); g.restore(); flat(g, oval(0, 0, 5), hot); }
// A pair of eyes with brows. pts: [x, y, r] each
function glare(g, pts, p, brow = ink0, bw = 6) {
  for (const [i, [x, y, r]] of pts.entries()) {
    if (p.mood === 'dizzy') { flat(g, oval(x, y, r + 1.5), ink0); flat(g, oval(x, y, r), '#fff'); let d = `M${x} ${y}`; for (let a = 0; a < 13; a++) { const q = a * .85 + p.t * 9, z = r * .85 * a / 13; d += `L${(x + Math.cos(q) * z).toFixed(1)} ${(y + Math.sin(q) * z).toFixed(1)}`; } wire(g, new Path2D(d), ink0, 2); continue; }
    if (p.mood === 'sleepy') { wire(g, P(`M${x - r * .8} ${y}Q${x} ${y + r} ${x + r * .8} ${y}`), ink0, 3.4); continue; }
    const blink = (p.t * .27 + .4) % 1 < .03; flat(g, oval(x, y, r + 1.6, blink ? 2 : r + 1.6), ink0); if (blink) continue;
    flat(g, oval(x, y, r), '#fff'); const lx = Math.sin(p.t * .9) * r * .12 + r * .34; flat(g, oval(x + lx, y + r * .12, r * .5), ink0); flat(g, oval(x + lx - r * .16, y - r * .1, r * .17), '#fff');
    const s = i ? 1 : -1; if (p.mood === 'happy') wire(g, P(`M${x - r} ${y - r - 5}Q${x} ${y - r - 11} ${x + r} ${y - r - 5}`), brow, bw * .7); else wire(g, P(`M${x - r * 1.05} ${y - r * (s < 0 ? 1.25 : .55)}L${x + r * 1.05} ${y - r * (s < 0 ? .55 : 1.25)}`), brow, bw);
  }
}
// A pie to the face: the cream slides down slowly (q runs 0 to 1), and two eyes peep out.
const pie = (g, x, y, s, q = 0) => { const d = 'M-26-4C-34-22-14-34 0-27C14-36 34-20 26-4C36 12 20 26 8 22C6 36-4 34-6 22C-22 28-36 12-26-4Z'; g.save(); g.translate(x, y + q * 16 * s); g.scale(s * (1 - q * .12), s * (1 + q * .18)); solid(g, P(d), '#ffb3d1', [-32, -34, 64, 68], { ink: ST.ink || '#7a2750', line: Math.max(ST.line, 2.2) }); flat(g, P('M-20-10C-24-22-10-29 0-22C-8-22-15-18-20-10Z'), 'rgba(255,255,255,.75)'); const b = Math.sin(q * 60) > .8; for (const e of [-10, 11]) { flat(g, oval(e, -3, 7.5, b ? 1.8 : 7.5), ink0); if (!b) { flat(g, oval(e, -3, 5.8), '#fff'); flat(g, oval(e + 1.5, -2, 2.8), ink0); } } solid(g, oval(3, -25, 6.5), '#ff3355', [-4, -32, 13, 13], { line: ST.line * .6, ink: ST.ink || '#7a2750' }); g.restore(); };
const wear = (g, p, x, y, s, r = 0) => { if (!p.hat) return; g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); HAT_ART[p.hat](g, p.t); g.restore(); };

const DINO = ['...........GGGGGGGGG..', '.........DGGGGGGGGGGG.', '..........GGKWGGGGGGGG', '.........DGGKKGGGGGKGG', '..........GGGGGGGGGGGG', '.........DGGGGGRRRRRR.', '.........GGGGGGRWRWRW.', '........DGGGGGGRRRRR..', 'G........GGGGGGGGGGG..', 'G......DGGGGGGYYY.....', 'GG......GGGGGYYYYGGG..', 'GGG..D.GGGGGGYYYY..G..', 'GGGG..GGGGGGGYYYY.....', '.GGGGGGGGGGGGYYYY.....', '..GGGGGGGGGGGYYYY.....', '...GGGGGGGGGGYYY......', '....GGGGGGGGGGG.......', '.....GGGGGGGG.........'];
const DLEG = ['GGGG', 'GGGG', 'GGG.', 'GGGGG', 'WGWGW'];
function sprite(g, rows, x, y, u, pal) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { let n = 1; while (r[i + n] === r[i]) n++; g.fillStyle = pal[r[i]]; g.fillRect(x + i * u, y + j * u, n * u + 1, u + 1); i += n - 1; } }); }
const FUR = (() => { let d = ''; const n = 52; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), r = i % 2 ? 1 : .9, q = Math.cos(a), v = Math.sin(a); d += `${i ? 'L' : 'M'}${(Math.sign(q) * Math.abs(q) ** .6 * 64 * r).toFixed(1)} ${(-(v ** .62) * 150 * r - 8).toFixed(1)}`; } for (let i = 1; i < 14; i++) d += `L${(58 - i * 8.3).toFixed(1)} ${i % 2 ? -3 : -14}`; return d + 'Z'; })();

const CHASERS = [
  { id: 'clock', name: 'Angry Clock', noun: 'the clock', bio: 'Has never been on time in its life.', noise: 'ring', head: [6, -92],
    draw(g, p) {
      const bob = Math.abs(Math.sin(p.ph)) * 5 * p.walk, f = feet(p, 11);
      f.forEach(([x, y], i) => { const h = i ? 24 : -24; limb(g, P(`M${h} ${(-44 - bob).toFixed(1)}Q${(x + 9).toFixed(1)} ${(-26 + y / 2).toFixed(1)} ${x.toFixed(1)} ${(y - 9).toFixed(1)}`), '#4a2340', 8); g.save(); g.translate(x, y); solid(g, P('M-13-16H5Q22-14 22-3Q22 0 19 0H-13Z'), '#e8483f', [-13, -16, 35, 16]); flat(g, P('M-13-4H22V0H-13Z'), '#fff'); g.restore(); });
      g.save(); g.translate(0, -92 - bob); g.rotate(p.mood === 'happy' ? Math.sin(p.t * 40) * .05 : Math.sin(p.ph) * .07 * p.walk + .05 * p.walk);
      const wv = p.mood === 'happy' ? Math.sin(p.t * 14) * 10 : Math.sin(p.ph) * 9 * p.walk; limb(g, P(`M-54 10Q-76 18-70 ${(38 + wv).toFixed(1)}`), '#4a2340', 7); solid(g, oval(-70, 42 + wv, 8), '#fff', [-78, 34 + wv, 16, 16]);
      g.save(); g.translate(0, -60); g.rotate(p.mood === 'happy' ? Math.sin(p.t * 60) * .4 : 0); wire(g, P('M0 0V-26'), ST.ink || '#3a1c30', 8); solid(g, box(-12, -34, 24, 11, 5), '#c7ccda', [-12, -34, 24, 11]); g.restore();
      solid(g, P('M-58-48A28 28 0 0 1-15-80Z'), '#ffcf33', [-60, -84, 46, 36]); solid(g, P('M58-48A28 28 0 0 0 15-80Z'), '#ffcf33', [14, -84, 46, 36]);
      solid(g, oval(0, 0, 62), '#e8483f', [-62, -62, 124, 124]); flat(g, oval(0, 0, 51.5), alpha('#5a1030', .55)); flat(g, oval(1, 1.5, 49), '#fff8ea');
      const q = g.createRadialGradient(-14, -18, 4, 0, 0, 52); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.6, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(190,120,90,.38)'); flat(g, oval(1, 1.5, 49), q);
      hands(g, 45, p.min, ink0, '#e8483f'); glare(g, [[-9, -15, 11], [18, -15, 11]], p, ink0, 7);
      if (p.mood === 'happy') { const m = P('M-12 18H22Q20 38 5 38T-12 18Z'); flat(g, m, '#5a0f2c'); flat(g, P('M-10 18H20V23H-10Z'), '#fff'); } else if (p.mood === 'sleepy') flat(g, oval(6, 24, 6, 5 + Math.sin(p.t * 2) * 2), '#5a0f2c'); else { const m = P('M-12 20H22L20 34H-10Z'); flat(g, m, '#fff'); wire(g, m, ink0, 4); wire(g, P('M-3 20V33M5 20V34M13 20V33M-11 27H21'), ink0, 2.2); }
      wire(g, P('M-34-26Q-24-40-10-43'), 'rgba(255,255,255,.85)', 5); wear(g, p, 2, -84, 1.3); if (p.pie) pie(g, 6, 0, 1.15, p.pie); limb(g, P(`M50 16Q70 22 70 ${(40 - wv).toFixed(1)}`), '#4a2340', 7); solid(g, oval(70, 44 - wv, 8.5), '#fff', [62, 36 - wv, 17, 17]); g.restore();
    } },
  { id: 'snail', name: 'Gary the Snail', noun: 'Gary', bio: 'In no rush. Never has been. Will arrive.', noise: 'squelch', head: [46, -70],
    draw(g, p) {
      const s = Math.sin(p.ph) * p.walk, r = 52 + s * 7, body = '#ff9566'; flat(g, oval(-22, 0, 74, 4), 'rgba(180,255,210,.45)');
      solid(g, new Path2D(`M-76 0Q-74 -10 -52 -20L10 -26Q26 -32 25 -54Q27 -78 46 -78Q66 -76 64 -52Q64 -24 ${r + 8} -8Q${r + 4} 0 ${r - 6} 0Z`), body, [-76, -78, 142, 78]); for (let i = 0; i < 6; i++) wire(g, P(`M${-50 + i * 17}-3q4-5 8 0`), alpha('#c9502f', .5), 2.4);
      const sw = s * 3, hy = -112 + Math.abs(s) * 3; for (const [x, tx, q] of [[38, 33, 0], [54, 62, 1]]) { limb(g, new Path2D(`M${x} -70Q${x} ${hy + 20} ${tx + sw} ${hy + 6}`), body, 7.5); }
      g.save(); g.translate(-20 + s * 2, -72 - Math.abs(s) * 3); g.rotate(p.mood === 'happy' ? Math.sin(p.t * 16) * .1 : s * .07);
      solid(g, oval(0, 0, 58), '#9a6cf0', [-58, -58, 116, 116]); for (let i = 0; i < 9; i++) { g.save(); g.rotate(i * TAU / 9); flat(g, P('M-6-57Q0-50 6-57L4-46Q0-43-4-46Z'), alpha('#5b2fb0', .4)); g.restore(); }
      flat(g, oval(0, 0, 45), alpha('#3f1c80', .5)); flat(g, oval(1, 1.5, 42.5), '#fff6e6'); const q = g.createRadialGradient(-12, -14, 3, 0, 0, 44); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.6, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(170,110,150,.4)'); flat(g, oval(1, 1.5, 42.5), q); hands(g, 38, p.min, '#3f1c60', '#ff5a7a'); wire(g, P('M-32-24Q-22-37-8-39'), 'rgba(255,255,255,.8)', 4.500); g.restore();
      glare(g, [[33 + sw, hy, 12.5], [62 + sw, hy - 2, 11]], p, '#b8401f', 6.5);
      if (p.mood === 'happy') { flat(g, P('M36-54H62Q60-38 49-38T36-54Z'), '#5a0f2c'); flat(g, P('M42-44Q49-50 56-44Q52-38 48-38Z'), '#ff6b81'); } else if (p.mood === 'sleepy') wire(g, P('M44-46Q50-42 56-46'), ink0, 3.4); else wire(g, P('M40-43Q51-52 61-44'), ink0, 3.8);
      for (const x of [34, 63]) flat(g, oval(x, -53, 4.5, 3), 'rgba(255,40,80,.3)'); wear(g, p, 47 + sw, hy - 14, .95); if (p.pie) pie(g, 50, -58, .95, p.pie);
    } },
  { id: 'dino', name: 'Rex, 8 bits', noun: 'Rex', bio: 'Escaped from a very old computer.', noise: 'roar', head: [26, -112],
    draw(g, p) {
      const u = 6.2, sn = v => Math.round(v / u) * u, pal = { G: '#3ddc6b', D: '#1f9a4a', Y: '#d8f59a', W: '#fff', K: ink0, R: '#c21f3f' }, step = i => p.walk && Math.sin(p.ph + i * Math.PI) > .1 ? -2 * u : 0, b = (p.walk && Math.sin(p.ph * 2) > 0) || (p.mood === 'happy' && Math.sin(p.t * 14) > 0) ? -u : 0;
      if (ST.line) { g.save(); g.shadowColor = 'transparent'; const k = { G: ST.ink, D: ST.ink, Y: ST.ink, W: ST.ink, K: ST.ink, R: ST.ink }, o = ST.line; for (const [x, y] of [[-o, 0], [o, 0], [0, -o], [0, o]]) { sprite(g, DLEG, -52 + x, -5 * u + step(0) + y, u, k); sprite(g, DLEG, -18 + x, -5 * u + step(1) + y, u, k); sprite(g, DINO, -80 + x, -22 * u + b + y, u, k); } g.restore(); }
      sprite(g, DLEG, -52, -5 * u + step(0), u, { ...pal, G: '#2fc25b' }); sprite(g, DLEG, -18, -5 * u + step(1), u, pal); const rows = p.mood === 'sleepy' ? DINO.map((r, i) => i === 2 ? r.replace('KW', 'GG') : r) : p.mood === 'dizzy' ? DINO.map((r, i) => i === 2 ? r.replace('KW', 'WK') : i === 3 ? r.replace('KKG', 'KWG') : r) : DINO; sprite(g, rows, -80, -22 * u + b, u, pal);
      if (p.mood === 'happy') sprite(g, ['..R.R..', '.RRRRR.', '..RRR..', '...R...'], 20, -30 * u + sn(Math.sin(p.t * 5) * 8), u * .8, { R: '#ff5a8a' }); wear(g, p, 26, -22 * u + b + 3, 1.35); if (p.pie) pie(g, 34, -112, 1.05, p.pie);
    } },
  { id: 'monster', name: 'Mrs. Fuzzle', noun: 'Mrs. Fuzzle', bio: 'Lives under the bed. Pays rent.', noise: 'growl', head: [16, -104],
    draw(g, p) {
      const s = Math.sin(p.ph) * p.walk; feet(p, 24, 12, 9).forEach(([x, y]) => { solid(g, P(`M${(x - 17).toFixed(1)} ${y.toFixed(1)}q-2-17 16-17q20 0 20 17z`), '#7d4fe0', [x - 17, y - 17, 38, 17]); for (const k of [2, 10, 17]) solid(g, P(`M${(x + k - 3).toFixed(1)} ${y.toFixed(1)}l3-8 4 8z`), '#fff4d8', null, { line: ST.line * .5 }); });
      g.save(); g.rotate(s * .05); g.scale(1 + Math.abs(s) * .02, 1 - Math.abs(s) * .03);
      for (const d of ['M-28-142Q-52-158-44-190Q-26-184-8-156Z', 'M22-148Q30-182 52-188Q58-158 46-134Z']) solid(g, P(d), '#ffe9b8', [d[1] === '-' ? -50 : 20, -190, 42, 56]);
      const armL = p.mood === 'happy' ? -50 + Math.sin(p.t * 13) * 20 : s * 14; limb(g, P(`M-50-80Q-82 ${(-70 + armL * .4).toFixed(1)}-84 ${(-48 + armL).toFixed(1)}`.replace(/(\d)-/g, '$1 -')), '#7d4fe0', 18);
      const fur = P(FUR); solid(g, fur, '#8a5cf0', [-64, -158, 128, 158]); g.save(); g.clip(fur); for (const [x, y, r] of [[-38, -120, 10], [-46, -60, 13], [-30, -34, 7], [50, -36, 9], [-14, -146, 7]]) flat(g, oval(x, y, r, r * .85), alpha('#5a2fc0', .5)); flat(g, oval(20, -32, 33, 36), alpha('#d9c2ff', .75)); for (let i = 0; i < 12; i++) wire(g, P(`M${-52 + i * 9.5} ${-24 - i * 37 % 60}l-3 9`), alpha('#4a22a8', .4), 2.6); g.restore();
      glare(g, [[4, -114, 20], [42, -110, 15]], p, '#43209a', 9);
      const o = p.mood === 'sleepy' ? 6 : p.mood === 'happy' ? 26 : 19 + Math.sin(p.ph * 2) * 8 * p.walk, m = new Path2D(`M-14 -84Q22 -92 60 -82Q56 ${-80 + o * 1.7} 24 ${-78 + o * 1.8}Q-8 ${-80 + o * 1.7} -14 -84Z`); flat(g, m, '#3a0b3f'); g.save(); g.clip(m); flat(g, oval(26, -74 + o * 1.7, 24, 13), '#ff6b91'); for (const x of [-10, 6, 22, 38, 52]) flat(g, P(`M${x - 8}-94h15l-7 ${22 - Math.abs(x - 22) * .12}z`), '#fff'); g.restore(); wire(g, m, '#43209a', 3.4);
      wear(g, p, 4, -150, 1.5); if (p.pie) pie(g, 22, -104, 1.35, p.pie); g.restore();
      g.save(); g.translate(44, -46); g.scale(.85, .85); g.rotate(p.mood === 'happy' ? Math.sin(p.t * 13) * .3 - 1.1 : s * .3 - .1); limb(g, P('M0 0Q34-4 50 24'), '#8a5cf0', 19); for (const d of ['M42 32l-3 13', 'M51 34v14', 'M59 29l6 12']) limb(g, P(d), '#fff4d8', 4.500); g.restore();
    } },
  { id: 'foot', name: 'The Foot', noun: 'The Foot', bio: 'Nobody knows who it belongs to. Nobody has asked.', noise: 'thud', head: [34, -30], hop: true,
    draw(g, p) {
      const l = p.walk ? Math.max(0, Math.sin(p.ph)) : 0, wg = p.mood === 'happy' ? Math.sin(p.t * 15) : Math.sin(p.t * 3) * .3, c = '#ffb48f'; g.save(); g.translate(0, -l * 30); g.rotate(-l * .14);
      const leg = P('M-40-1100V-74C-42-52-58-40-58-19C-58-1-42 0-28 0H42C62 0 72-9 70-22C67-36 50-35 36-42C14-52 11-72 11-92V-1100Z'); for (const [i, x] of [[0, 34], [1, 44], [2, 53]]) solid(g, oval(x + 4, -35 + i * 4 + wg * (i % 2 ? 3 : -3), 11 - i, 10), mix(c, '#c0603f', .16), [x - 7, -45 + i * 4, 22, 20]);
      solid(g, leg, c, [-58, -170, 128, 170]); g.save(); g.clip(leg); for (const [x, y] of [[-26, -96], [-14, -112], [-32, -78], [-6, -92], [-18, -72], [0, -108], [-30, -112]]) wire(g, P(`M${x} ${y}q3 4 8 5`), '#7a4028', 1.9); flat(g, oval(-44, -14, 16, 11), alpha('#ff6d5a', .35)); wire(g, P('M-20-46q7 7 0 14'), alpha('#b8573a', .7), 2.6); g.restore();
      g.save(); g.translate(56, -15 + wg * 2.5); solid(g, oval(0, 0, 17, 15.5), c, [-17, -16, 34, 31]); flat(g, P('M5-10Q17-9 16 0Q10 4 3-1Z'), '#ffe9e0'); wire(g, P('M5-10Q17-9 16 0Q10 4 3-1Z'), alpha('#b8573a', .6), 1.5); g.restore();
      g.save(); g.translate(18, -29); g.rotate(.5); solid(g, box(-15, -5.5, 30, 11, 5), '#ffd9a0', [-15, -5, 30, 11], { line: ST.line * .5 }); flat(g, box(-5, -4, 10, 8, 2), '#f2b46d'); g.restore();
      const cuff = P('M-47-1100H18V-122Q18-114 10-114H-39Q-47-114-47-122Z'); solid(g, cuff, '#5cc8ff', [-47, -230, 65, 118]); g.save(); g.clip(cuff); for (let x = -40; x < 20; x += 15) flat(g, box(x, -1100, 6, 986), alpha('#fff', .85)); const q = g.createLinearGradient(-47, 0, 18, 0); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(.4, 'rgba(0,0,0,0)'); q.addColorStop(1, alpha(ST.dark, .5)); g.fillStyle = q; g.fillRect(-50, -1100, 72, 990); g.restore(); solid(g, box(-51, -128, 73, 17, 7), '#e9f8ff', [-51, -128, 73, 17]);
      wear(g, p, 55, -29 + wg * 2.5, .85, .15); if (p.pie) pie(g, 40, -34, .9, p.pie); g.restore();
    } },
  { id: 'goose', name: 'Unpaid Goose', noun: 'the goose', bio: 'Has your keys. Wants more.', noise: 'honk', head: [52, -136],
    draw(g, p) {
      const s = Math.sin(p.ph) * p.walk, b = Math.abs(s) * 5, W = '#fbfbff', O = '#ff962e'; feet(p, 12, 16, 15).forEach(([x, y], i) => { limb(g, P(`M${i ? 2 : -20}-34L${(x - 6).toFixed(1)} ${(y - 4).toFixed(1)}`), O, 6); solid(g, P(`M${(x - 14).toFixed(1)} ${y.toFixed(1)}Q${(x - 6).toFixed(1)} ${(y - 9).toFixed(1)} ${(x + 18).toFixed(1)} ${(y - 2).toFixed(1)}L${(x + 14).toFixed(1)} ${y.toFixed(1)}Z`), O, null); });
      g.save(); g.translate(0, -b); const h = [44 + s * 7 + (p.mood === 'happy' ? Math.sin(p.t * 12) * 6 : 0), -140 + Math.abs(s) * 6], neck = new Path2D(`M16 -58C46 -72 20 -112 ${h[0]} ${h[1]}`); if (ST.line) wire(g, neck, ST.ink, 25 + ST.line * 2);
      const body = P('M-72-78Q-60-74-46-80C-20-98 26-92 38-66C44-40 22-26-8-26C-40-26-58-44-72-78Z'); solid(g, body, W, [-72, -92, 114, 66]); wire(g, neck, mix(W, ST.dark, ST.cel ? .1 : .2), 25); g.save(); g.translate(-3.5, -1); wire(g, neck, W, 17); g.restore();
      const w = p.mood === 'happy' ? Math.sin(p.t * 22) * .8 - .5 : p.walk ? s * .16 : 0; g.save(); g.translate(4, -70); g.rotate(w); solid(g, P('M0 0C-20-16-52-6-66 8Q-52 8-50 14Q-38 12-36 20Q-10 26 2 12Z'), '#e6e9f7', [-66, -10, 68, 34]); wire(g, P('M-46 9Q-28 8-14 3M-34 15Q-20 14-8 9'), alpha('#8d93b8', .6), 2.3); g.restore();
      g.save(); g.translate(...h); const o = p.mood === 'sleepy' ? 0 : p.mood === 'happy' || Math.sin(p.t * 1.3) > .5 ? 11 : 4; solid(g, P(`M12 3L42 ${o + 4}Q36 ${o + 12} 10 12Z`), mix(O, '#c23a00', .3), null); flat(g, P(`M14 4L34 ${o + 3}L12 8Z`), '#a3183a'); solid(g, P('M11-11Q42-8 47 1Q44 5 11 6Z'), O, [10, -11, 37, 17]); wire(g, P('M22-5l5 1'), '#a34a00', 2.6); solid(g, oval(0, -2, 20, 17.5), W, [-20, -20, 40, 35]);
      glare(g, [[2, -6, 7.5], [14, -7, 6]], p, ink0, 5); wear(g, p, 0, -18, .85, -.1); g.restore(); if (p.pie) pie(g, h[0] + 8, h[1] - 2, .8, p.pie); g.restore();
    } }
];
