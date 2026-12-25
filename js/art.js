// Drawing kit and the players. Everything is drawn on canvas, so it stays sharp at any size.
// A player stands with its feet at 0,0 and is about 75 units tall.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const pick = a => a[Math.floor(Math.random() * a.length)], rand = (a, b) => a + Math.random() * (b - a);
let _paths = new Map(); // shapes are reused; the store is emptied now and then because wobbling shapes keep adding new ones
const P = s => { let p = _paths.get(s); if (!p) { if (_paths.size > 3000) _paths.clear(); _paths.set(s, p = new Path2D(s)); } return p; };
const oval = (x, y, rx, ry = rx, r = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.abs(rx), Math.abs(ry), r, 0, TAU); return p; };
const box = (x, y, w, h, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const _rgb = {}, rgb = c => _rgb[c] ??= (c.length === 4 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const _mix = {}, mix = (a, b, k) => _mix[a + b + k] ??= '#' + rgb(a).map((v, i) => Math.round(lerp(v, rgb(b)[i], k)).toString(16).padStart(2, '0')).join('');
const alpha = (c, a) => `rgba(${rgb(c).join()},${a})`;

// The current world sets the drawing style: ink outlines and hard cel shading, or soft moulded light.
let ST = { ink: '#2b0d24', line: 3.2, cel: true, dark: '#5a1038', light: '#ffffff' };
const setStyle = s => { ST = s; };

// One lit, optionally outlined solid. b = its bounding box, used to place the light.
function solid(g, path, col, b, o = {}) {
  const lw = o.line ?? ST.line;
  g.lineJoin = g.lineCap = 'round';
  if (lw) { g.strokeStyle = o.ink || ST.ink; g.lineWidth = lw * 2; g.stroke(path); }
  g.fillStyle = col; g.fill(path);
  if (!b || o.flat) return;
  const [x, y, w, h] = b, m = Math.max(w, h);
  g.save(); g.clip(path);
  if (ST.cel) {
    g.fillStyle = alpha(mix(col, ST.dark, .55), .75); g.fillRect(x - 9, y - 9, w + 18, h + 18);
    g.translate(-w * .09, -h * .06); g.fillStyle = col; g.fill(path); g.translate(w * .09, h * .06);
    g.fillStyle = alpha('#ffffff', .5); g.beginPath(); g.ellipse(x + w * .27, y + h * .2, w * .1, h * .055, -.7, 0, TAU); g.fill();
  } else {
    let q = g.createRadialGradient(x + w * .32, y + h * .2, m * .04, x + w * .42, y + h * .38, m * .82);
    q.addColorStop(0, alpha(mix(col, ST.light, .75), .95)); q.addColorStop(.38, alpha(col, 0)); q.addColorStop(.72, alpha(mix(col, ST.dark, .5), .55)); q.addColorStop(1, alpha(mix(col, ST.dark, .8), .95));
    g.fillStyle = q; g.fillRect(x - 9, y - 9, w + 18, h + 18);
    if (ST.rim) { g.strokeStyle = alpha(ST.rim, .75); g.lineWidth = 4.5; g.translate(-1.5, 1); g.stroke(path); g.translate(1.5, -1); g.globalCompositeOperation = 'source-atop'; }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x + w * .27, y + h * .17, w * .09, h * .045, -.6, 0, TAU); g.fill();
  }
  g.restore();
}
const flat = (g, path, col) => { g.fillStyle = col; g.fill(path); };
const wire = (g, path, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(path); };
// A noodle limb: outline, colour, then a thin highlight.
function limb(g, path, col, w) { if (ST.line) wire(g, path, ST.ink, w + ST.line * 2); wire(g, path, mix(col, ST.dark, ST.cel ? .12 : .22), w); if (!ST.cel) { g.save(); g.translate(-w * .16, -w * .16); wire(g, path, alpha(mix(col, ST.light, .5), .6), w * .3); g.restore(); } }

const COLORS = ['#ffcf33', '#ff6b6b', '#5cc8ff', '#7ed957', '#ff9fd0', '#b28dff', '#ff9a3d', '#fff1dc', '#2fc6b0', '#c98a5b'];
const stub = '#fff8ec';

// eye = where the face goes, top = where a hat sits, hip = leg spread, arm = shoulder [x, y]
const KINDS = [
  { name: 'Bean', eye: [2, -50], top: [2, -71], hat: 1, hip: 9, arm: [21, -34], b: [-24, -72, 48, 67], d: 'M-22-30C-25-62-14-72 2-72C20-72 25-54 22-34C20-14 16-5 0-5S-20-12-22-30Z' },
  { name: 'Toast', eye: [0, -40], top: [0, -67], hat: 1.1, hip: 12, arm: [26, -28], b: [-34, -68, 68, 63], d: 'M-26-9V-41C-38-47-34-68-16-68H16C34-68 38-47 26-41V-9Q26-5 22-5H-22Q-26-5-26-9Z',
    skin: (g, c) => { flat(g, P('M-20-11V-44C-31-49-28-62-15-62H15C28-62 31-49 20-44V-11Z'), mix(c, '#fff6df', .62)); for (const [x, y] of [[-13, -20], [9, -16], [15, -56], [-17, -55], [2, -13]]) flat(g, oval(x, y, 1.6, 1.2), alpha(mix(c, '#7a3b12', .5), .45)); } },
  { name: 'Potato', eye: [0, -44], top: [-1, -66], hat: 1, hip: 9, arm: [25, -30], b: [-29, -69, 58, 65], d: 'M-20-12C-33-24-28-42-22-54C-14-70 8-73 18-60C28-48 32-30 24-14C16-2-10-2-20-12Z',
    skin: (g, c) => { for (const [x, y, r] of [[-17, -24, 2.4], [16, -52, 1.8], [12, -14, 2.6], [-8, -62, 1.6], [21, -30, 1.7]]) flat(g, oval(x, y, r * 1.4, r, .5), alpha(mix(c, ST.dark, .6), .5)); } },
  { name: 'Pickle', eye: [1, -56], top: [1, -80], hat: .85, hip: 7, arm: [16, -36], b: [-19, -82, 38, 78], d: 'M-15-9C-20-30-20-60-12-73C-6-84 8-84 14-72C21-56 20-28 15-9Q0 0-15-9Z',
    skin: (g, c) => { for (const [x, y] of [[-9, -22], [6, -16], [10, -34], [-11, -38], [-2, -28], [9, -70], [-7, -71]]) { flat(g, oval(x + 1, y + 1, 2.7), alpha(mix(c, ST.dark, .6), .4)); flat(g, oval(x, y, 2.3), mix(c, '#ffffff', .3)); } } },
  { name: 'Egg', eye: [0, -42], top: [0, -70], hat: .95, hip: 10, arm: [26, -28], b: [-27, -72, 54, 67], d: 'M0-72C18-72 27-46 27-30C27-14 16-5 0-5S-27-14-27-30C-27-46-18-72 0-72Z',
    skin: (g, c) => { solid(g, P('M-27-28L-19-21-12-28-5-20 3-28 10-20 18-28 27-22C26-12 15-5 0-5S-26-12-27-28Z'), stub, [-27, -28, 54, 24], { line: ST.line * .5 }); } },
  { name: 'Lost sock', eye: [-3, -44], top: [-3, -70], hat: .95, hip: 10, arm: [16, -30], b: [-20, -72, 57, 68], d: 'M-20-68Q-20-72-16-72H10Q14-72 14-68V-34C16-26 35-27 37-15C37-6 31-5 24-5H-8C-20-5-20-16-20-26Z',
    skin: (g, c) => { const w = mix(c, '#ffffff', .75); flat(g, P('M-20-72H14V-61H-20Z'), w); flat(g, P('M24-26C34-25 37-20 37-14C37-6 31-5 24-5C18-10 18-20 24-26Z'), w); for (let i = 0; i < 6; i++) wire(g, P(`M${-16 + i * 6}-70V-64`), alpha(c, .7), 1.6); flat(g, P('M-20-24H15V-20H-20Z'), alpha(w, .8)); } },
  { name: 'Cactus', eye: [0, -50], top: [0, -72], hat: .85, hip: 7, arm: [15, -26], b: [-16, -74, 32, 70], d: 'M-15-6V-58C-15-79 15-79 15-58V-6Q0-2-15-6Z', back: (g, c) => { limb(g, P('M-12-28H-25Q-29-28-29-34V-42'), c, 11); limb(g, P('M12-34H24Q28-34 28-40V-52'), c, 11); },
    skin: (g, c) => { for (const x of [-8, 8]) wire(g, P(`M${x}-68V-8`), alpha(mix(c, ST.dark, .5), .35), 1.6); for (const [x, y] of [[-11, -64], [11, -20], [-10, -18], [0, -14], [12, -62], [-3, -25], [4, -70]]) wire(g, P(`M${x - 2} ${y - 2}l4 4m0-4l-4 4`), stub, 1.3); } },
  { name: 'Cone', eye: [0, -36], top: [0, -73], hat: .7, hip: 14, arm: [17, -28], b: [-30, -74, 60, 69], d: 'M-5-71Q-4-74 0-74T5-71L22-15H28Q31-15 31-11V-8Q31-5 28-5H-28Q-31-5-31-8V-11Q-31-15-28-15H-22Z',
    skin: g => { flat(g, P('M-10.500-54H10.500L13-46H-13Z'), stub); flat(g, P('M-20-22H20L22-15H-22Z'), stub); } },
  { name: 'Ghost', eye: [0, -48], top: [0, -70], hat: 1, hip: 0, arm: [24, -32], b: [-25, -72, 50, 68], d: 'M-25-10V-46C-25-81 25-81 25-46V-10Q21-2 16.500-9T8-9T0-9T-8-9T-16.500-9T-25-10Z', float: true },
  { name: 'Definitely ice cream', eye: [0, -26], top: [1, -75], hat: .6, hip: 12, arm: [28, -18], b: [-31, -78, 62, 73], d: 'M0-78C12-74 10-66 5-62C19-62 21-50 14-46C28-44 29-31 20-27C35-24 35-5 21-5H-21C-35-5-35-24-20-27C-29-31-26-44-14-46C-21-51-17-61-7-62C2-64 4-71 0-78Z',
    skin: (g, c) => { const s = alpha(mix(c, ST.dark, .6), .45); wire(g, P('M-19-27Q0-19 20-28M-13-46Q2-39 14-47'), s, 2.4); const k = ['#ff5a7a', '#5cc8ff', '#ffffff', '#7ed957']; [[-18, -12], [18, -36], [-12, -38], [4, -66], [22, -14], [-6, -54]].forEach(([x, y], i) => wire(g, P(`M${x} ${y}l${i % 2 ? 3 : 4} ${i % 2 ? 3 : -2}`), k[i % 4], 2.2)); } }
];

const EYES = ['Dots', 'Googly', 'Cyclops', 'Sleepy', 'Fancy'];
const EXTRAS = ['None', 'Moustache', 'Glasses', 'Unibrow', 'Clown nose', 'Buck teeth', 'Monocle'];
const HATS = ['None', 'Party hat', 'Nightcap', 'Propeller', 'Top hat', 'Duck', 'Plunger', 'Saucepan', 'Flower', 'Viking', 'Fish', 'Chef hat'];

function duckling(g, s = 1) { g.save(); g.scale(s, s); solid(g, P('M-15-3C-20-14-8-15 0-14C6-14 14-17 15-9C15-1 8 0 0 0S-14 0-15-3Z'), '#ffd93b', [-16, -16, 32, 16]); solid(g, oval(8, -20, 8.5), '#ffd93b', [0, -29, 17, 17]); solid(g, P('M15-21Q24-22 23-18Q18-15 15-17Z'), '#ff8a1f', null, { line: ST.line * .7 }); flat(g, oval(10, -22, 1.7), '#1d1024'); wire(g, P('M-7-8Q-1-4 4-9'), alpha('#c98a00', .7), 1.8); g.restore(); }

const HAT_ART = [
  () => {},
  (g, t) => { solid(g, P('M-14 3L0-32L14 3Q0 8-14 3Z'), '#ff5a8a', [-14, -32, 28, 38]); g.save(); g.clip(P('M-14 3L0-32L14 3Q0 8-14 3Z')); for (const y of [-4, -15, -26]) wire(g, P(`M-16 ${y + 5}L16 ${y - 4}`), '#ffe14d', 3.4); g.restore(); solid(g, oval(0, -33, 5), '#fff', [-5, -38, 10, 10]); },
  (g, t) => { const s = Math.sin(t * 2.2) * 3; solid(g, P(`M-18 3Q-16-20 4-22Q26-20 ${29 + s} 2Q${20 + s}-8 12-8Q17-4 18 3Z`), '#6d7fe0', [-18, -22, 46, 26]); solid(g, box(-20, -2, 40, 9, 4.5), '#fff', [-20, -2, 40, 9]); solid(g, oval(29 + s, 5, 5.5), '#fff', [23 + s, 0, 11, 11]); },
  (g, t) => { solid(g, P('M-17 3C-17-20 17-20 17 3Q0 7-17 3Z'), '#ff4f4f', [-17, -16, 34, 20]); flat(g, P('M-6-14Q-9-4-7 4H7Q9-4 6-14Q0-16-6-14Z'), '#4aa8ff'); solid(g, P('M14 1Q28 0 28 5Q20 8 12 5Z'), '#ffd93b', [12, 0, 16, 7]); wire(g, P('M0-14V-22'), ST.ink || '#333', 3); const k = Math.cos(t * 11) * 19; solid(g, oval(k / 2, -23, Math.abs(k / 2) + 1, 3.2), '#ffd93b', null, { line: ST.line * .7 }); solid(g, oval(-k / 2, -23, Math.abs(k / 2) + 1, 3.2), '#7ed957', null, { line: ST.line * .7 }); },
  g => { solid(g, P('M-13 0L-15-30Q0-35 15-30L13 0Z'), '#3b2a55', [-15, -34, 30, 34]); flat(g, P('M-13.300-3L-13.800-11H13.800L13.300-3Z'), '#ff5a7a'); solid(g, oval(0, 1, 24, 5), '#3b2a55', [-24, -4, 48, 10]); },
  (g, t) => { g.save(); g.translate(-2, 4 + Math.abs(Math.sin(t * 3)) * -2); g.rotate(Math.sin(t * 3) * .06); duckling(g); g.restore(); },
  (g, t) => { g.save(); g.rotate(Math.sin(t * 2.5) * .08 + .12); solid(g, box(-3, -42, 6, 32, 3), '#e2b06a', [-3, -42, 6, 32]); solid(g, P('M-15 4Q-15-13 0-14Q15-13 15 4Q0 9-15 4Z'), '#e8483f', [-15, -14, 30, 20]); g.restore(); },
  g => { solid(g, P('M17-9L42-15Q46-14 44-10L18-3Z'), '#4a4458', [17, -15, 28, 12]); solid(g, P('M-21-18H21V-1Q21 5 14 5H-14Q-21 5-21-1Z'), '#aab6c8', [-21, -18, 42, 23]); solid(g, box(-23, -21, 46, 5, 2.5), '#c9d3e0', null, { line: ST.line * .7 }); },
  (g, t) => { g.save(); g.rotate(Math.sin(t * 2) * .12); wire(g, P('M0 3Q2-8 0-18'), '#3f9a4a', 4); g.translate(0, -23); for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6 + t * .3); solid(g, oval(0, -9, 5.5, 7), '#ff8fc4', [-6, -16, 12, 14], { line: ST.line * .7 }); g.restore(); } solid(g, oval(0, 0, 5.5), '#ffd93b', [-6, -6, 12, 12], { line: ST.line * .5 }); g.restore(); },
  g => { for (const s of [-1, 1]) solid(g, P(`M${s * 13}-6Q${s * 30}-8 ${s * 27}-27Q${s * 38}-8 ${s * 14} 2Z`), stub, [s > 0 ? 12 : -34, -27, 22, 28]); solid(g, P('M-18 3C-18-22 18-22 18 3Q0 7-18 3Z'), '#97a4b8', [-18, -18, 36, 23]); solid(g, box(-20, -3, 40, 8, 3), '#d9a441', [-20, -3, 40, 8]); solid(g, box(-3.5, -18, 7, 17, 3), '#d9a441', null, { line: ST.line * .5 }); },
  (g, t) => { const f = Math.sin(t * 7) * 4; g.save(); g.translate(0, -5); solid(g, P(`M-16 0L-29 ${-9 + f}Q-26 0-29 ${9 + f}Z`), '#2fa9c9', null); solid(g, P('M-19 0Q-6-14 12-10Q24-6 26 0Q22 7 10 9Q-6 11-19 0Z'), '#4fcbe8', [-19, -12, 45, 22]); solid(g, oval(15, -4, 4.2), '#fff', null, { line: ST.line * .5 }); flat(g, oval(16, -4, 2), '#1d1024'); wire(g, P(`M22 3Q19 ${4 + Math.abs(f) * .5} 17 3`), '#17607a', 2); wire(g, P('M-4-4Q0 0-4 4M3-5Q7 0 3 5'), alpha('#17607a', .5), 1.8); g.restore(); },
  g => { solid(g, P('M-15 2V-12C-29-16-23-34-11-29C-8-40 9-40 12-30C25-34 28-16 15-12V2Z'), '#ffffff', [-26, -38, 52, 40]); solid(g, box(-16, -6, 32, 10, 3), '#fff4e4', [-16, -6, 32, 10], { line: ST.line * .7 }); wire(g, P('M-6-14V-22M6-14V-22'), alpha('#b9a7a0', .6), 2); }
];

// mood: ok happy scared flat sad smug silly
function drawFace(g, c, mood, look, t, y0) {
  const k = KINDS[c.kind], [x, y] = k.eye, ink = '#1d1024', type = EYES[c.eyes] || 'Dots', ex = EXTRAS[c.extra] || 'None', blink = mood !== 'scared' && (t * .31 + c.seed) % 1 < .035;
  g.save(); g.translate(x, y);
  if (mood !== 'flat') for (const s of [-1, 1]) flat(g, oval(s * 14.5, 8, 4.4, 3), 'rgba(255,60,100,.28)');
  const spots = type === 'Cyclops' ? [[0, 0, 11]] : type === 'Googly' ? [[-8, 0, 8.5], [9, -1, 7]] : [[-7.5, 0, 6], [7.5, 0, 6]];
  if (mood === 'flat') for (const [ex2, ey] of spots) wire(g, P(`M${ex2 - 5} ${ey - 5}l10 10m0-10l-10 10`), ink, 3.6);
  else if (mood === 'happy' || mood === 'silly' && type !== 'Googly') for (const [ex2, ey, r] of spots) wire(g, P(`M${ex2 - r * .8} ${ey + 2}q${r * .8}-${r * 1.3} ${r * 1.6} 0`), ink, 3.2);
  else for (const [ex2, ey, r0] of spots) {
    const big = mood === 'scared' ? 1.28 : 1, r = r0 * big, dots = type === 'Dots' && mood !== 'scared';
    if (blink) { wire(g, P(`M${ex2 - r * .7} ${ey}h${r * 1.4}`), ink, 2.8); continue; }
    const px = type === 'Googly' ? Math.cos(t * 3 + ex2 + c.seed * 9) * r * .42 : look * r * .4, py = type === 'Googly' ? Math.sin(t * 4.1 + ex2) * r * .42 : mood === 'sad' ? r * .3 : 0;
    if (dots) { flat(g, oval(ex2 + look * 1.5, ey, 3.9, 4.6), ink); flat(g, oval(ex2 + look * 1.5 - 1.2, ey - 1.8, 1.3), '#fff'); }
    else {
      flat(g, oval(ex2, ey, r + 1.6), ink); flat(g, oval(ex2, ey, r), '#fff'); const pr = mood === 'scared' ? r * .36 : r * .56;
      flat(g, oval(ex2 + px, ey + py, pr), ink); flat(g, oval(ex2 + px - pr * .3, ey + py - pr * .4, pr * .32), '#fff');
      if (type === 'Sleepy' && mood !== 'scared') { g.save(); g.clip(oval(ex2, ey, r + 1.6)); flat(g, box(ex2 - r - 2, ey - r - 3, r * 2 + 4, r + 2.4), mix(COLORS[c.color], ST.dark, .25)); wire(g, P(`M${ex2 - r - 2} ${ey - .6}h${r * 2 + 4}`), ink, 2); g.restore(); }
      if (type === 'Fancy') for (const a of [-.9, -.3, .3]) { const s = ex2 < 0 ? -1 : 1, q = -Math.PI / 2 + s * (a + .5); wire(g, P(`M${ex2 + Math.cos(q) * r} ${ey + Math.sin(q) * r}L${ex2 + Math.cos(q) * (r + 5)} ${ey + Math.sin(q) * (r + 5)}`), ink, 2); }
    }
  }
  const my = 11, st = ex === 'Moustache';
  if (c.beard > .02 && mood !== 'flat') { const L = Math.min(8 + c.beard * 46, 1 - y - my), w = 11 + c.beard * 7, s = Math.sin(t * 2.3 + c.seed * 9) * c.beard * 5, hair = mix('#9a6238', '#f4f0ea', clamp(c.beard * 1.3 - .35, 0, 1)); solid(g, P(`M${-w} ${my - 4}Q${-w * .5} ${my + 1} 0 ${my - 1}Q${w * .5} ${my + 1} ${w} ${my - 4}Q${w + 3} ${my + L * .5} ${s + w * .45} ${my + L * .8}L${s + 2} ${my + L * .72}L${s} ${my + L}L${s - 5} ${my + L * .74}L${s - w * .6} ${my + L * .82}Q${-w - 3} ${my + L * .45} ${-w} ${my - 4}Z`.replace(/(\d)-/g, '$1 -')), hair, [-w, my - 4, w * 2, L], { line: ST.line * .7 }); for (const q of [-.45, .1, .5]) wire(g, P(`M${(w * q).toFixed(1)} ${my + 7}Q${(w * q + 2).toFixed(1)} ${(my + L * .4).toFixed(1)} ${(w * q * .7 + s * .6).toFixed(1)} ${(my + L * .66).toFixed(1)}`), alpha(mix(hair, ST.dark, .5), .35), 1.6); }
  const open = (w, h) => { const m = P(`M${-w} ${my}H${w}Q${w - .5} ${my + h} 0 ${my + h}T${-w} ${my}Z`); flat(g, m, '#5a0f2c'); g.save(); g.clip(m); flat(g, oval(0, my + h, w * .7, h * .45), '#ff6b81'); g.restore(); wire(g, m, ink, 2.2); };
  if (mood === 'flat') { wire(g, P(`M-7 ${my + 2}q3.500-4 7 0t7 0`), ink, 2.8); solid(g, P(`M2 ${my + 1}Q9 ${my + 1} 9 ${my + 8}Q5.500 ${my + 12} 2 ${my + 8}Z`), '#ff7a92', null, { line: 1 }); }
  else if (mood === 'scared') { flat(g, oval(0, my + 5, 5.4, 6.8 + Math.sin(t * 30) * .8), ink); flat(g, oval(0, my + 8.5, 3.2, 2.8), '#ff6b81'); }
  else if (mood === 'happy' || mood === 'silly') open(9, 11);
  else if (mood === 'sad') wire(g, P(`M-6 ${my + 5}Q0 ${my - 2} 6 ${my + 5}`), ink, 2.8);
  else if (mood === 'smug') wire(g, P(`M-6 ${my + 2}Q2 ${my + 6} 8 ${my - 2}`), ink, 2.8);
  else wire(g, P(`M-6 ${my}Q0 ${my + 7} 6 ${my}`), ink, 2.8);
  if (ex === 'Buck teeth' && mood !== 'scared') { solid(g, box(-5, my + 2, 5, 7, 1.5), '#fff', null, { ink, line: 1 }); solid(g, box(0, my + 2, 5, 7, 1.5), '#fff', null, { ink, line: 1 }); }
  if (st) { const w = Math.sin(t * 9) * (mood === 'scared' ? 3 : .6); flat(g, P(`M0 7Q5 2 11 6Q16 9 20 ${4 + Math.round(w)}Q18 14 10 13Q4 13 0 10Q-4 13-10 13Q-18 14-20 ${4 + Math.round(w)}Q-16 9-11 6Q-5 2 0 7Z`.replace(/(\d)-/g, '$1 -')), '#4a2415'); }
  if (ex === 'Glasses') { for (const s of [-1, 1]) { flat(g, oval(s * 8.5, 0, 9), 'rgba(180,235,255,.28)'); wire(g, oval(s * 8.5, 0, 9), '#e23b5a', 3); } wire(g, P('M-1-2Q0-4 1-2'), '#e23b5a', 3); }
  if (ex === 'Unibrow') wire(g, P(mood === 'scared' ? 'M-15-10Q0-20 15-10' : mood === 'sad' ? 'M-15-9Q0-17 15-9' : 'M-15-12Q-6-15 0-10Q6-15 15-12'), '#3a1d12', 5.5);
  if (ex === 'Clown nose') solid(g, oval(0, 6, 5.6), '#ff3b3b', [-6, 0, 12, 12], { line: ST.line * .5 });
  if (ex === 'Monocle') { wire(g, oval(8, 0, 9), '#d9a441', 3); wire(g, P('M16 4Q20 16 16 26'), '#d9a441', 1.6); }
  g.restore();
}

// p: { mood, look (-1..1), walk (0..1 speed), t, up (arms up), flat (0..1) }
function drawPlayer(g, c, p) {
  const k = KINDS[c.kind], col = COLORS[c.color], t = p.t, mood = p.mood || 'ok', ph = t * 13 + c.seed * 6, w = p.walk || 0;
  const limbC = mix(col, ST.dark, .18), shoe = mix(col, '#2b1a3d', .72);
  if (!k.float) for (const s of [-1, 1]) { const a = Math.sin(ph + (s > 0 ? Math.PI : 0)) * w, fx = s * k.hip + a * 9, fy = -Math.max(0, Math.cos(ph + (s > 0 ? Math.PI : 0))) * 8 * w; limb(g, P(`M${s * k.hip * .8} -10L${fx.toFixed(1)} ${(fy - 3).toFixed(1)}`), limbC, 5.5); solid(g, P(`M${(fx - 5).toFixed(1)} ${(fy + 1).toFixed(1)}q-1-7 6-7q10 0 10 7z`), shoe, null, { line: ST.line * .8 }); }
  const [ax, ay] = k.arm, wig = Math.sin(t * 2 + c.seed * 9) * 2;
  const arm = s => { const up = p.up ? 1 : 0, q = p.up ? Math.sin(t * 16 + s) * 4 : wig, x = s * ax; limb(g, up ? P(`M${s * (ax - 5)} ${ay}Q${x + s * 13} ${ay - 4} ${(x + s * 10 + q).toFixed(1)} ${ay - 26}`) : P(`M${s * (ax - 5)} ${ay}Q${x + s * 11} ${ay + 5} ${(x + s * 7).toFixed(1)} ${(ay + 17 + q * .5).toFixed(1)}`), limbC, 5.5); };
  k.back?.(g, col); if (c.kind !== 6 || p.up) { arm(-1); arm(1); }
  const path = P(k.d); solid(g, path, col, k.b);
  if (k.skin) { g.save(); g.clip(path); k.skin(g, col); g.restore(); if (!ST.cel) { g.save(); g.clip(path); const [x, y, bw, h] = k.b, q = g.createLinearGradient(x, y, x + bw, y + h); q.addColorStop(.55, 'rgba(0,0,0,0)'); q.addColorStop(1, alpha(ST.dark, .38)); g.fillStyle = q; g.fillRect(x - 4, y - 4, bw + 8, h + 8); g.restore(); } }
  drawFace(g, c, mood, p.look || 0, t);
  const [hx, hy] = k.top; g.save(); g.translate(hx, hy); g.scale(k.hat, k.hat); (p.crown ? crown : HAT_ART[c.hat] || HAT_ART[0])(g, t + c.seed * 5); g.restore();
}
// A freshly squashed player: a puddle of themselves, still blinking.
function drawPancake(g, c, t, talk) {
  const col = COLORS[c.color], k = KINDS[c.kind], [ex, ey] = k.eye, b = [-46, -21, 92, 24];
  for (const s of [-1, 1]) solid(g, oval(s * 47, -5 - s, 9, 4.5, s * .3), mix(col, '#2b1a3d', .6), null, { line: ST.line * .8 });
  solid(g, P('M-46-8C-48-21-24-18-9-19C4-24 40-22 45-11C50 2 24 3 9 1C-8 6-44 4-46-8Z'), col, b);
  g.save(); g.translate(-ex - 4, -13 - ey * .46); g.scale(1, .46); drawFace(g, c, talk ? 'sad' : 'flat', -.6, t); g.restore();
  const h = c.hat; if (h) { g.save(); g.translate(35, -15); g.rotate(.55); g.scale(.72 * k.hat, .72 * k.hat); HAT_ART[h](g, 1); g.restore(); }
}
function crown(g, t) { solid(g, P('M-20 3L-24-22L-11-10L0-28L11-10L24-22L20 3Q0 8-20 3Z'), '#ffd22e', [-24, -28, 48, 34]); for (const [x, y, c] of [[-24, -23, '#ff5a7a'], [0, -29, '#5cc8ff'], [24, -23, '#7ed957']]) solid(g, oval(x, y, 4), c, null, { line: ST.line * .6 }); flat(g, oval(0, -4, 4, 5), '#ff5a7a'); }

const randomLook = () => ({ kind: Math.floor(Math.random() * KINDS.length), color: Math.floor(Math.random() * COLORS.length), hat: Math.random() < .2 ? 0 : 1 + Math.floor(Math.random() * (HATS.length - 1)), eyes: Math.floor(Math.random() * EYES.length), extra: Math.random() < .35 ? 0 : 1 + Math.floor(Math.random() * (EXTRAS.length - 1)), seed: Math.random() });
