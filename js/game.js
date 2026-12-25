{
const $ = id => document.getElementById(id), KEY = 'any-minute-now-2', MAXP = 8, MAXM = 300;
const media = matchMedia('(prefers-reduced-motion: reduce)');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

// ---------- Saved state ----------
const old = load('any-minute-now')?.people || [], uid = () => Math.random().toString(36).slice(2, 9);
const first = [{ kind: 0, color: 0, hat: 0, eyes: 0, extra: 0 }, { kind: 1, color: 6, hat: 4, eyes: 1, extra: 1 }, { kind: 5, color: 2, hat: 5, eyes: 0, extra: 5 }, { kind: 9, color: 4, hat: 3, eyes: 1, extra: 0 }];
const G = Object.assign({
  world: 'tomato', chaser: 'auto', ev: 'food', what: '', dare: DARES[0], under: false, secret: false, chaos: 1, sound: true, music: false, awake: true, calm: false, round: null, last: null, history: [],
  players: first.map((l, i) => ({ id: uid(), name: old[i]?.name || ['Nugget', 'Mr. Pants', 'Kevin', 'Pudding'][i], wins: old[i]?.wins || 0, games: old[i]?.wins || 0, best: null, flat: 0, guess: [12, 31, 22, 27][i], seed: i * .23 + .1, ...l }))
}, load(KEY));
{ // Repair anything odd in saved data, so the game always opens
  const num = (v, a, b, d) => Number.isFinite(v) ? clamp(v, a, b) : d, idx = (v, l) => Math.floor(num(v, 0, l.length - 1, 0));
  G.players = (Array.isArray(G.players) ? G.players : []).filter(p => p && typeof p === 'object').slice(0, MAXP).map((p, i) => ({ ...p, id: /^\w{1,20}$/.test(p.id) ? p.id : uid(), name: String(p.name ?? NAMES[i]).slice(0, 16) || 'Nobody', guess: Math.round(num(p.guess, 1, MAXM, 20)), wins: num(p.wins, 0, 1e6, 0), games: num(p.games, 0, 1e6, 0), flat: num(p.flat, 0, 1e6, 0), best: num(p.best, 0, 1e5, null), seed: num(p.seed, 0, 1, Math.random()), kind: idx(p.kind, KINDS), color: idx(p.color, COLORS), hat: idx(p.hat, HATS), eyes: idx(p.eyes, EYES), extra: idx(p.extra, EXTRAS) }));
  if (!G.players.length) G.players = first.map((l, i) => ({ id: uid(), name: NAMES[i], wins: 0, games: 0, best: null, flat: 0, guess: [12, 31, 22, 27][i], seed: i * .23 + .1, ...l }));
  G.history = (Array.isArray(G.history) ? G.history : []).filter(h => h && Number.isFinite(h.min) && h.k); G.chaos = idx(G.chaos, [0, 1, 2]); G.dare = String(G.dare || DARES[0]); G.what = String(G.what || '');
  const r = G.round; if (r && !(Number.isFinite(r.start) && Number.isFinite(r.off) && Number.isFinite(r.speed) && r.shout && r.took && r.ask)) G.round = null;
  const l = G.last; if (l && !(Array.isArray(l.rank) && l.rank.length && Array.isArray(l.win) && Array.isArray(l.lose) && Number.isFinite(l.min))) G.last = null; if (!G.last) G.showing = false;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch {} };
const event = () => G.ev === 'own' ? { id: 'own', ask: G.what ? 'When: ' + G.what + '?' : 'When does it happen?', shout: "IT HAPPENED!", thing: G.what || 'It', took: G.what ? `“${G.what}” took` : 'It took', span: 40 } : EVENTS.find(e => e.id === G.ev) || EVENTS[0];
const world = () => WORLDS.find(w => w.id === G.world) || WORLDS[0];
const chaser = () => CHASERS.find(c => c.id === (G.chaser === 'auto' ? world().chaser : G.chaser)) || CHASERS[0];
const calm = () => G.calm || media.matches, mins = n => `${n} minute${n === 1 ? '' : 's'}`;
const names = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const play = (n, o) => Sound.play(n, o), voice = p => .75 + (p.seed * 7.3 % 1) * .8;
let mode = G.round ? 'wait' : G.showing ? 'done' : 'setup', switched = -1e4;
const tooSoon = () => performance.now() - switched < 600; // a double tap must not press the next screen's button too
let fontOK = '';

// ---------- Time ----------
const elapsed = () => { const r = G.round; return r ? Math.max(0, ((Date.now() - r.start) * r.speed + r.off) / 6e4) : G.last?.min || 0; };

// ---------- Scene ----------
const art = $('art'), ctx = art.getContext('2d'), low = document.createElement('canvas'), lowg = low.getContext('2d');
let W = 0, H = 0, Y = 0, S = 1, dpr = 1, vt = 0, hold = 0, shake = 0, cam = 0, lastM = 0, ppm = 8, span = 45, ax = 90, m0 = 0;
let parts = [], bubbles = [], visitors = [], toys = [], drag = null, bigText = '', walkPh = 0, crowd = false;
const A = {}; // what each player's body is doing right now
const act = p => A[p.id] ??= { x: -60, y: 0, vy: 0, flat: 0, v: 0, down: false, mood: '', till: 0 };
const C = { x: -40, off: 0, jump: 0, mood: 'angry', till: 0, pie: 0, rot: 0, squish: 0, sq: 0, victims: [], act: 'march', next: 6, sign: null, y: 0, over: 0, quiet: 0, landed: -9, hat: 0, pies: 0, kidded: false };
let litter = null, undo = null, allChips = false;
const roundSpan = () => (G.round || G.last)?.span || 40;
const leaders = m => { const f = G.under ? G.players.filter(p => p.guess > m) : G.players, lo = Math.min(...f.map(p => Math.abs(p.guess - m))); return f.filter(p => Math.abs(p.guess - m) - lo < 1e-6); };
const parade = () => mode === 'wait' && C.over > 4;
const dur = m => Math.round(m) ? mins(Math.round(m)) : 'less than a minute';

function size() {
  const r = $('scene').getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(maxDpr, devicePixelRatio || 1);
  art.width = Math.round(W * dpr); art.height = Math.round(H * dpr); Y = H - 42; frame(performance.now(), true);
}
const wantSpan = () => Math.max(12, Math.ceil(Math.max(...G.players.map(p => G.secret ? 0 : p.guess), event().span * .5) * 1.22));
const X = m => ax + (m - m0) * ppm;

function burst(type, x, y, n, o = {}) {
  if (calm()) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) { const a = o.a ?? rand(-Math.PI, 0), v = rand(.4, 1) * (o.v || 260) * S; parts.push({ type, x: x + rand(-1, 1) * (o.w || 8), y, vx: Math.cos(a + rand(-.3, .3)) * v, vy: Math.sin(a) * v, r: rand(0, 6), vr: rand(-9, 9), t: 0, life: rand(.6, 1.2) * (o.life || 1), c: Array.isArray(o.c) ? pick(o.c) : o.c || '#fff', s: rand(.6, 1.3) * (o.s || 6) * S, g: o.g ?? 900 }); }
  if (parts.length > 260) parts.splice(0, parts.length - 260);
}
function speak(who, text, secs = 2.6, force) { if (!force && (C.jump > 0 || vt < C.quiet)) return; bubbles = bubbles.filter(b => b.who !== who).slice(-1); bubbles.push({ who, text, t: 0, life: secs }); }
const mood = (p, m, s = 1.5) => { const a = act(p); a.mood = m; a.till = vt + s; };
const cMood = (m, s = 1.5) => { C.mood = m; C.till = vt + s; };
const cs = () => S * (H < 300 ? .88 : 1.08), words = p => ({ n: p?.name, c: chaser().noun, e: event().thing });

// A squash: the chaser hops, lands on everyone in its list, and the world stops for a beat.
function land() {
  const c = COLORS, vs = C.victims; C.victims = []; if (!vs.length) return;
  for (const p of vs) { const a = act(p); a.down = true; a.v = 7; a.flat = .8; burst('drop', a.x, Y - 14 * S, 18, { c: [c[p.color], mix(c[p.color], '#ffffff', .4)], v: 420, s: 7 }); play('splat', { pitch: voice(p) }); }
  play('stomp'); burst('dust', act(vs[0]).x, Y, 9, { c: '#ffffff', v: 230, s: 8, g: -40, life: .7 }); burst('star', act(vs[0]).x, Y - 40 * S, 5, { c: '#ffe14d', v: 330 });
  hold = .15; shake = 1; C.landed = vt; C.quiet = vt + .8; try { navigator.vibrate?.(60); } catch {}
  const up = G.players.filter(p => !act(p).down); headline(fill(!up.length ? say('all') : up.length === 1 && G.players.length > 2 ? say('last') : say(vs.length > 1 ? 'both' : 'splat'), words(!up.length ? null : up.length === 1 && G.players.length > 2 ? up[0] : { name: names(vs.map(p => p.name)) })));
  setTimeout(() => mode === 'wait' && speak(vs[0].id, say('sayFlat'), 2.6, true), 1100);
}

function brain(dt, m) { // the chaser's moods and the general nonsense while you wait
  if (vt > C.till && C.mood !== 'angry') { C.mood = 'angry'; }
  C.next -= dt; if (C.next > 0 || C.victims.length || mode !== 'wait') return;
  C.next = rand(5, 10) * [2.6, 1, .5][G.chaos]; const fast = G.round.speed > 1, r = Math.random(), live = G.players.filter(p => !act(p).down), n = pick(live.length ? live : G.players), late = parade(), c = chaser();
  if (!C.kidded && !fast && G.chaos && !C.sign && m > Math.max(3, roundSpan() * .3) && Math.random() < .03 * G.chaos) { C.kidded = true; C.sign = { t: 0, text: G.round.shout, kid: true }; bubbles = []; C.next = 7; play('whoosh'); return; }
  if (r < .3) { const p = pick(G.players); speak(p.id, act(p).down ? say(late ? 'sayParade' : 'sayFlat') : fill(say('sayP'), words(p))); play('squeak', { pitch: voice(p), vol: .4 }); }
  else if (r < .48) speak('c', Math.random() < .45 ? say('own' + c.id, OWN[c.id]) : say('sayC'));
  else if (r < .64) { const news = NEWS[G.round.k]; headline(fill(late && Math.random() < .7 ? say('over') : news && Math.random() < .4 ? say('news' + G.round.k, news) : say('idle'), words(n))); }
  else if (r < .84 && G.chaos && !visitors.length) visit();
  else if (!fast) { const w = pick(['sleepy', 'happy', 'sneeze', 'burp']); if (w === 'sleepy') { cMood('sleepy', 6); play('snore'); } else if (w === 'happy') { cMood('happy', 3.5); speak('c', say('joy')); } else { play(w); C.sq = 6; speak('c', w === 'sneeze' ? 'ACHOO!' : 'Pardon.'); if (w === 'sneeze') { shake = .7; burst('drop', C.x + 60 * S, Y - 90 * S, 12, { c: '#c9f2ff', a: -.2, v: 380, s: 4 }); live.forEach(p => { act(p).vy = -260 * S; mood(p, 'scared', 1); }); } } }
}
function visit() { const v = pick(VISITORS.filter(v => !v.rare || Math.random() < .3)), left = Math.random() < .5; visitors.push({ v, x: left ? -70 : W + 70, d: left ? 1 : -1, y: 0, vy: 0, t: rand(0, 9), hit: 0 }); play(v.sound, { vol: .6 }); }

function toss(kind) {
  if (mode !== 'wait' || toys.length > 5) return; const c = chaser(), k = cs();
  if (kind === 'fart') { play('fart'); burst('gas', C.x - 50 * k, Y - 34 * S, 16, { c: ['#b9e35a', '#d3f07c', '#8fc43a'], v: 130, s: 24, g: -50, life: 2.4, w: 26 }); headline(fill(say('fart'), words(pick(G.players)))); G.players.forEach(p => { if (!act(p).down) mood(p, 'sad', 2.4); }); C.sq = 5; return; }
  if (kind === 'horn') { play('airhorn'); shake = .8; G.players.forEach(p => { const a = act(p); if (a.down) a.v = -9; else { a.vy = -rand(420, 620) * S; mood(p, 'scared', 1.4); } }); if (C.jump <= 0) { C.jump = 0; C.y = -.01; C.vy = -460 * S; } visitors.forEach(v => { v.vy = -500 * S; }); headline(say('horn')); return; }
  toys.push({ kind, t: 0, x0: W * .96, y0: H * .55, r: rand(-9, 9) }); play('whoosh');
}
function toyHit(o) {
  const k = cs(); if (o.to) { const p = G.players.find(q => q.id === o.to); if (!p) return; const a = act(p); a.pie = vt + 6; a.v = 5; play('splat', { pitch: 1.4 }); burst('drop', a.x, Y - 45 * S, 14, { c: '#ffb3d1', v: 300 }); headline(fill(say('revenge'), words(p))); return; }
  if (o.kind === 'pie') { const live = G.players.filter(p => !act(p).down); if (++C.pies % 3 === 0 && live.length) { const p = pick(live); setTimeout(() => { if (mode === 'wait' && !act(p).down) { toys.push({ kind: 'pie', to: p.id, t: 0, x0: C.sx + 50 * k, y0: Y - 90 * k, r: 7 }); play('whoosh'); } }, 1500); } C.pie = vt + 7; C.sq = 8; cMood('dizzy', 1.6); play('splat', { pitch: 1.3 }); burst('drop', C.x + chaser().head[0] * k, Y + chaser().head[1] * k, 16, { c: '#ffb3d1', v: 330 }); headline(fill(say('pie'), words())); hold = .06; }
  else { if (!calm()) C.rot = .001; litter = { x: C.sx + 30 * k, t: 0 }; cMood('dizzy', 2.4); play('slip'); setTimeout(() => { shake = .8; play('thud'); }, 620); headline(fill(say('banana'), words())); }
}

let raf = 0, maxDpr = 3, prev = performance.now(), slow = 0;
function frame(now, still) {
  if (!still) raf = requestAnimationFrame(frame);
  if (!W || document.hidden) return;
  const raw = still ? 0 : Math.min(.05, (now - prev) / 1000); if (!still) { prev = now; slow = lerp(slow, Math.min(raw, .05), .03); if (slow > .026 && Math.min(maxDpr, devicePixelRatio) > 2 && vt > 1.5) { maxDpr = Math.max(2, Math.min(maxDpr, devicePixelRatio) * .75); slow = .016; size(); return; } }
  hold -= raw; const dt = hold > 0 ? 0 : raw; vt += dt; const m = elapsed(), w = world(), c = chaser(), n = G.players.length, ease = k => 1 - Math.exp(-dt * k);
  S = clamp(Math.min(W / 430, (H - 42) / 290), .62, 1.75) * (mode === 'setup' ? clamp(1.12 - n * .035, .8, 1) : 1); const k = cs(), sorted = [...G.players].sort((a, b) => a.guess - b.guess);

  // Where things belong on screen in each mode.
  let tAx, tPpm;
  if (mode === 'setup') { if (!drag) span = lerp(span, wantSpan(), still ? 1 : ease(7)); tAx = Math.max(92 * S, W * .16); tPpm = Math.max(1, (W - tAx - 42 * S) / span); m0 = 0; ax = tAx; ppm = tPpm; }
  else { tAx = W * (W < 600 ? .37 : .33); const up = sorted.filter(p => p.guess > m); if (parade()) tAx = W * .76; const room = W - tAx - 60 * S, all = up.at(-1)?.guess; const far = all && room / ((all - m) * 1.12) > 4.4 ? all : up[1]?.guess ?? up[0]?.guess ?? m + 6; tPpm = clamp((W - tAx - 60 * S) / Math.max(5, (far - m) * 1.12), 3, 26 * S); ax = lerp(ax, tAx, ease(4)); ppm = lerp(ppm, tPpm, ease(2.4)); m0 = m; }
  if (mode === 'wait') { cam += clamp((m - lastM) * ppm, 0, 400) + (G.round.speed === 1 && C.mood === 'angry' && !calm() ? dt * 5 : 0); } lastM = m;

  // Time passes; guesses run out.
  if (mode === 'wait' && !still) {
    if (!C.victims.length && C.jump <= 0) { const due = sorted.filter(p => !act(p).down && p.guess <= m); if (due.length) { C.victims = due.filter(p => p.guess === due[0].guess); C.jump = .001; C.mood = 'angry'; C.rot = 0; bubbles = []; play('boing', { pitch: .7, delay: .36 }); C.victims.forEach(p => { mood(p, 'scared', 1); play('scream', { pitch: voice(p) }); }); } }
    brain(dt, m); hud(m); if (G.round.fake && m >= G.round.fake) return finish();
  }
  if (C.jump > 0) { C.jump += dt / .78; if (C.jump >= 1) { C.jump = 0; C.off = 50 * k; C.sq = 9; land(); } } else C.off *= Math.exp(-dt * 2.2);
  C.over = mode === 'wait' && C.jump <= 0 && G.players.every(p => act(p).down) ? C.over + dt : 0;
  const beard = mode === 'setup' ? 0 : clamp((m / roundSpan() - .3) / .9, 0, 1);
  if (mode === 'wait' && !still) { const i = Math.floor(m / Math.max(1, roundSpan() / 7)), h = i ? 1 + (i * 5 + Math.floor(G.round.start / 1000)) % (HATS.length - 1) : 0; if (h !== C.hat) { const quiet = C.hat < 0; C.hat = h; if (h && !quiet) { play('pop'); burst('star', C.sx + c.head[0] * k, Y + (c.head[1] - 40) * k, 7, { c: '#ffe14d', v: 260 }); if (C.jump <= 0) headline(fill(say('hat'), words())); } } if (beard > .04 && !C.beard) { C.beard = true; if (!still && G.players.some(p => !act(p).down)) headline(say('beard')); } }
  if (C.vy !== undefined && C.y < 0) { C.vy += 1900 * S * dt; C.y += C.vy * dt; if (C.y >= 0) { C.y = 0; C.sq = 7; play('stomp', { vol: .6 }); } }
  if (C.rot > 0) { C.rot += dt / 2.2; if (C.rot >= 1) C.rot = 0; }
  C.squish += C.sq * dt; C.sq += (-C.squish * 420 - C.sq * 14) * dt; shake *= Math.exp(-dt * 7);
  const walking = mode === 'wait' && !C.rot && C.mood !== 'sleepy' ? 1 : 0; walkPh += dt * (G.round?.speed > 1 ? 9 : 5.2) * walking;
  const goal = mode === 'setup' ? X(0) - 58 * k : mode === 'wait' ? X(m) - 58 * k : Math.max(78 * k, W * .1); C.x = still && C.x < -30 ? goal : lerp(C.x, goal, still ? 0 : ease(mode === 'wait' ? 14 : 5));
  const tired = mode === 'wait' && m > sorted.at(-1).guess;

  // Players: spring towards their spot, squash, hop.
  const res = G.last, spot = {}; if (mode === 'done' && res) { const lo = Math.max(150 * k, W * .1 + 110 * k), hi = W - 34 * S, gap = Math.min(74 * S, (hi - lo) / Math.max(1, n - 1)), mid = clamp((lo + hi) / 2, lo + gap * Math.floor((n - 1) / 2), hi - gap * Math.ceil((n - 1) / 2)); res.rank.forEach((r, i) => { spot[r.id] = mid + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * gap; }); }
  const upNow = sorted.filter(p => !act(p).down), line = named => { const lanes = []; for (const p of sorted) { const a = act(p); if (a.down && mode === 'wait') { a.lane = 0; continue; } a.named = named && (mode !== 'wait' || W > 700 || p === upNow[0] || p === upNow[1] || p === upNow.at(-1)); const x = mode === 'setup' && G.secret ? 0 : X(p.guess), h = Math.max(a.named ? Math.min(11, p.name.length) * 4.3 + 5 : 12, named ? 27 * Math.max(S, .8) : 13); let q = lanes.findIndex(v => x - h > v); if (q < 0) q = lanes.length; lanes[q] = x + h; a.lane = q; } return lanes.length; };
  crowd = false; if (line(true) > 2 && mode === 'setup' && !G.secret && H < 330) { crowd = true; line(false); }
  G.players.forEach((p, i) => {
    const a = act(p), hidden = mode === 'setup' && G.secret, tx = hidden ? ax + (i + .5) * (W - ax - 10) / n : parade() ? C.x - 78 * k - i * Math.min(54 * S, (C.x - 78 * k - 30 * S) / Math.max(1, n - 1)) : mode === 'done' ? spot[p.id] ?? W / 2 : X(p.guess); a.move = Math.abs(tx - a.x); a.x = still && a.x < -50 ? tx : lerp(a.x, tx, still ? 0 : ease(drag?.p === p ? 30 : 9));
    if (a.y < 0 || a.vy) { a.vy += 1900 * S * dt; a.y += a.vy * dt; if (a.y >= 0) { a.y = 0; a.vy = 0; a.v = 4; } }
    const want = a.down && mode !== 'done' ? parade() ? .42 : 1 : 0; a.v += ((want - a.flat) * 260 - a.v * 15) * dt; a.flat = calm() ? want : clamp(a.flat + a.v * dt, -.4, 1.05);
    if (mode === 'done' && res?.win.includes(p.id) && !a.y && !calm()) { a.vy = -330 * S; a.y = -.01; }
  });
  bigText = mode === 'setup' ? '' : mode === 'done' && res?.fake ? mins(Math.round(res.min)).replace(/utes?/, '') : G.round?.speed > 1 || m >= 100 ? String(Math.floor(m)) : `${Math.floor(m)}:${String(Math.floor(m * 60 % 60)).padStart(2, '0')}`;

  if ($('clock').textContent !== bigText) $('clock').textContent = bigText;

  // ---- Paint ----
  const px = w.pixel ? Math.max(2, 2.4 * S) : 0, g = px ? lowg : ctx; setStyle(w.style);
  if (px) { const lw = Math.ceil(W / px), lh = Math.ceil(H / px); if (low.width !== lw || low.height !== lh) { low.width = lw; low.height = lh; } g.setTransform(1 / px, 0, 0, 1 / px, 0, 0); } else g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const T = calm() ? 0 : vt; g.save(); if (shake > .02 && !calm()) g.translate(Math.sin(vt * 71) * shake * 7 * S, Math.cos(vt * 93) * shake * 6 * S);
  w.back(g, W, H, Y, cam, T, m, S);
  w.ground(g, W, H, Y, cam, T, S);
  for (const v of visitors) { v.x += v.d * v.v.v * S * dt; v.t += dt; if (v.y < 0 || v.vy) { v.vy += 1500 * S * dt; v.y += v.vy * dt; if (v.y >= 0) v.y = v.vy = 0; } g.save(); g.translate(v.x, Y - 4 + v.v.y * S * Math.min(1, (Y - 60) / (250 * S)) + v.y); g.scale(v.d * S, S); if (v.y) g.rotate(v.t * 9); v.v.draw(g, v.t); g.restore(); } visitors = visitors.filter(v => v.x > -90 && v.x < W + 90);

  const shadow = (x, r, o) => flat(g, oval(x, Y + 1, r, 5 * S), alpha(w.style.ink || w.style.dark || '#000000', o));
  const chase = () => {
    const u0 = C.jump > 0 ? C.jump : 0, u = Math.max(0, (u0 - .45) / .55), cr = u0 && !u ? Math.sin(Math.min(1, u0 / .4) * Math.PI / 2) : 0, hop = Math.sin(Math.PI * u ** .8) * 66 * k, jx = u > 0 ? u * 50 * k : C.off; C.sx = C.x + jx + (cr && !calm() ? Math.sin(vt * 60) * 1.5 : 0); if (u0) for (const p of C.victims) shadow(act(p).x, 60 * k * u0, .3 * u0); shadow(C.sx, 62 * k * (1 - hop / 200), .24);
    g.save(); g.translate(C.sx, Y + 1 - hop + C.y); const q = clamp(C.squish, -.3, .3); let rot = 0; if (C.rot) { const z = C.rot; const e = z < .28 ? z / .28 : z < .8 ? 1 : (1 - z) / .2; if (c.hop) { rot = -.2 * e + Math.sin(vt * 24) * .07 * e; g.translate(e * 80 * k, 0); } else { rot = -1.45 * e; g.translate(e * Math.max(0, 172 * k - C.sx), (z < .28 ? -Math.sin(e * Math.PI) * 60 * k : 0) - e * 50 * k); } } g.rotate(rot); g.scale(k * (1 + q + cr * .14), k * (1 - q - cr * .2 + (u && u < .4 ? .1 : 0)));
    c.draw(g, { t: T || .5, ph: walkPh, walk: walking && !u0 && !C.y ? 1 : 0, hat: Math.max(0, C.hat), mood: C.rot ? 'dizzy' : mode === 'done' ? (C.sign?.hit && vt < C.sign.hit + 2.4 ? 'dizzy' : 'happy') : tired && C.mood === 'angry' ? 'happy' : C.mood, min: m, pie: vt < C.pie ? clamp(1 - (C.pie - vt) / 7, .01, 1) : 0 }); g.restore();
    if (C.mood === 'sleepy' && mode === 'wait' && Math.random() < dt * 1.6) parts.push({ type: 'z', x: C.sx + 40 * k, y: Y - 130 * k, vx: 14, vy: -34, r: 0, vr: 0, t: 0, life: 2, c: w.css.on, s: rand(13, 24) * S, g: 0 });
  };
  const body = p => {
    const a = act(p), hidden = mode === 'setup' && G.secret, f = a.flat, win = mode === 'done' && res?.win.includes(p.id), lose = mode === 'done' && res?.lose.includes(p.id), gap = p.guess - m, near = mode === 'wait' && !a.down && gap < Math.max(1, (G.round.speed > 1 ? 4 : 2)), held = drag?.p === p;
    const conga = parade(); const base = Y - (conga && !calm() ? Math.abs(Math.sin(vt * 6 - a.x * .03)) * 7 * S : 0) - (mode === 'done' ? 0 : (a.lane || 0) * 5 * S) - (win ? 34 * S : 0); if (win) { g.save(); g.translate(a.x, Y); g.scale(S, S); PROPS.podium(g, 76, 34); g.restore(); } else shadow(a.x, 26 * S * (1 + f * .5) * clamp(1 + a.y / 300, .4, 1), .22);
    g.save(); g.translate(a.x + (near && !calm() ? Math.sin(vt * 47) * 1.8 : 0), base + a.y - (held ? 12 * S : 0)); if (f > .6) { g.scale(S * (1.02 + (f - 1) * .9), S * (1.05 - (f - 1) * 2)); drawPancake(g, p, (T || .6) + p.seed * 3, bubbles.some(b => b.who === p.id)); g.restore(); return; } g.scale(S * (1 + f * .5), S * (1 - f * .84)); if (held && !calm()) g.rotate(Math.sin(vt * 14) * .1);
    drawPlayer(g, beard ? { ...p, beard } : p, { t: (T || .6) + p.seed * 3, look: a.x < C.sx ? 1 : -1, crown: win, up: held || near || win || a.y < -8, walk: conga ? .7 : a.move > 7 && !a.down && !held ? 1 : 0, mood: conga ? ['ok', 'sad', 'smug'][Math.floor(p.seed * 9) % 3] : f > .5 ? 'flat' : win ? 'happy' : lose ? 'sad' : vt < a.till && a.mood ? a.mood : near ? 'scared' : held ? 'scared' : mode === 'done' ? 'silly' : gap > 0 && mode === 'wait' && p === sorted.at(-1) ? 'smug' : 'ok' }); if (vt < a.pie && !a.down) pie(g, KINDS[p.kind].eye[0], KINDS[p.kind].eye[1] + 2, .62, clamp(1 - (a.pie - vt) / 6, .01, 1)); g.restore();
    if (lose && !calm()) { g.save(); g.translate(a.x, base - 118 * S); g.scale(S, S); PROPS.rain(g, vt); g.restore(); }
    if (hidden && !held) { g.save(); g.translate(a.x, base - 30 * S); g.scale(S, S); g.rotate(-.05); solid(g, box(-17, -14, 34, 28, 5), '#ffe9b8', [-17, -14, 34, 28]); g.font = '800 21px Figtree,sans-serif'; g.fillStyle = '#7a4a1a'; g.textAlign = 'center'; g.fillText('?', 0, 7); g.restore(); }
  };
  const order = [...G.players].sort((a, b) => (act(b).lane || 0) - (act(a).lane || 0)), front = C.jump <= 0 && !C.rot && vt > C.landed + .3, flats = () => { for (const p of order) if (act(p).flat > .5) body(p); }; if (!front) flats();
  if (C.jump > 0) { for (const p of order) if (act(p).flat <= .5) body(p); chase(); } else { chase(); if (front) flats(); for (const p of order) if (act(p).flat <= .5) body(p); }
  if (litter) { litter.t += dt; const q = Math.max(0, litter.t - 2.4); g.save(); g.translate(litter.x + q * q * 900 * S, Y); g.rotate(q * 14); g.scale(S * 1.2, S * 1.2); PROPS.banana(g); g.restore(); if (litter.x + q * q * 900 * S > W + 60 || mode !== 'wait') litter = null; }

  for (const o of toys) { o.t += dt / .5; const e = Math.min(1, o.t), h = o.kind === 'pie' ? c.head : [30, -2], v = o.to && A[o.to], x = lerp(o.x0, v ? v.x : C.sx + h[0] * k, e), y = lerp(o.y0, v ? Y - 45 * S : Y + h[1] * k, e) - Math.sin(e * Math.PI) * 90 * S; g.save(); g.translate(x, y); g.rotate(o.r * (1 - e) * .6); g.scale(S * 1.25, S * 1.25); PROPS[o.kind](g); g.restore(); if (o.t >= 1 && !o.done) { o.done = true; toyHit(o); } } toys = toys.filter(o => !o.done);
  if (C.sign) { const s = C.sign; s.t += dt; const top = Y - 150 * k, f = clamp(s.t / .34, 0, 1), y = f < 1 ? lerp(-60, top, f * f) : top - 34 * S * Math.exp(-(s.t - .34) * 5) * Math.abs(Math.sin((s.t - .34) * 11))- clamp((s.t - (s.kid ? 3.4 : 2)) * 2.4, 0, 1) ** 2 * (top + 110); if (s.kid && s.t > 1.7 && !s.flip) { s.flip = true; s.text = 'JUST KIDDING!'; play('giggle'); C.sq = 5; cMood('happy', 3); } g.save(); const font = `${w.css.weight} 25px ${w.css.font}`; g.font = font; const tw = g.measureText(s.text).width, z = Math.min(S * 1.1, (W - 20) / (tw + 44)), hw = Math.max(110, tw + 34) / 2 * z + 6; g.translate(Math.min(W - hw, Math.max(hw, C.sx + 20 * k)), y); g.scale(z, z); g.rotate(Math.sin(s.t * 3) * .03); PROPS.sign(g, s.text, font, tw); g.restore();
    if (f >= 1 && !s.hit) { s.hit = vt; play('bonk'); C.sq = 11; shake = 1; hold = .08; burst('star', C.sx + 20 * k, top + 40, 9, { c: '#ffe14d', v: 380 }); setTimeout(party, 420); } if (s.kid && s.t > 4) { C.sign = null; headline(say('oops')); } }
  document.body.classList.toggle('signed', !!C.sign && C.sign.t < (C.sign.kid ? 3.9 : 2.5));
  for (const q of parts) { q.t += dt; q.vy += q.g * S * dt; q.vx *= 1 - dt * 1.2; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; if (q.y > Y + 2 && q.g > 0) { q.y = Y + 2; q.vx *= .2; q.vy = 0; q.vr = 0; } const f = 1 - q.t / q.life; if (f <= 0) continue; g.globalAlpha = q.type === 'gas' || q.type === 'dust' ? f * .5 : Math.min(1, f * 2.5);
    if (q.type === 'star') { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(q.s / 6, q.s / 6); flat(g, P('M0-11L3-3 11-3 5 2 7 10 0 5-7 10-5 2-11-3-3-3Z'), q.c); g.restore(); } else if (q.type === 'confetti') { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(1, Math.cos(q.r * 1.7)); flat(g, box(-q.s * .6, -q.s * .4, q.s * 1.2, q.s * .8, 1.5), q.c); g.restore(); } else if (q.type === 'z') { g.font = `800 ${q.s}px Figtree,sans-serif`; g.fillStyle = q.c; g.fillText('Z', q.x + Math.sin(q.t * 3) * 8, q.y); } else flat(g, oval(q.x, q.y, q.s * (q.type === 'gas' || q.type === 'dust' ? .6 + q.t : 1)), q.c); }
  g.globalAlpha = 1; parts = parts.filter(q => q.t < q.life); w.front?.(g, W, H, Y, cam, T, S); g.restore();
  if (px) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(low, 0, 0, W / px, H / px, 0, 0, art.width, art.height); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = true; }
  overlay(ctx, w, k, m, sorted, dt);
}

const halo = (g, s, x, y, c, h, w = 4) => { g.lineJoin = 'round'; g.strokeStyle = h; g.lineWidth = w; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
function overlay(g, w, k, m, sorted, dt) { // crisp text: ticks, name tags, speech
  const { on, sky, muted, paper, font, weight } = w.css; g.textAlign = 'center';
  if (mode !== 'done') { const each = [1, 2, 5, 10, 20, 30, 60].find(e => e * ppm > 42) || 60, sub = each / 5; g.font = '700 14px Figtree,sans-serif';
    for (let i = Math.max(0, Math.ceil((m0 - ax / ppm) / sub)); X(i * sub) < W; i++) { const x = X(i * sub), big = i % 5 === 0; g.fillStyle = muted; g.fillRect(x - 1, Y + 5, 2, big ? 9 : 5); if (big && i) { const v = i * sub; g.fillText(v + (v === Math.max(1, Math.ceil((m0 - (ax - 20) / ppm) / each)) * each ? ' min' : ''), x, Y + 30); } } }
  if (mode === 'done' && C.sign && C.sign.t < 2.4) { return; }
  if (mode === 'wait') { const off = G.players.filter(p => !act(p).down && act(p).x > W + 14).length; if (off) { g.font = '800 15px Figtree,sans-serif'; g.textAlign = 'right'; halo(g, `+${off} ›`, W - 8, Y - 14, on, sky); g.textAlign = 'center'; }
    if (G.players.length > 1 && !(C.jump > 0)) for (const p of leaders(m)) { const a = act(p); if (a.x < 0 || a.x > W) continue; const y = a.down ? Y - (parade() ? 72 : 44) * S : Math.max(74, a.ty ?? 0) - (a.named ? 21 : 4); g.save(); g.translate(a.x, y + (calm() ? 0 : Math.sin(vt * 4) * 2)); g.scale(.52, .52); crown(g); g.restore(); } }
  const tags = [];
  for (const p of sorted) { const a = act(p), win = mode === 'done' && G.last?.win.includes(p.id); if (a.down && mode === 'wait' || mode === 'done' && G.players.length > 5 && !win) continue; const hidden = mode === 'setup' && G.secret, tall = (KINDS[p.kind].b[3] + 5 + (p.hat && !win ? 27 : win ? 25 : 0)) * S; const ln = hidden || mode === 'done' ? 0 : a.lane || 0;
    let ty = Y - tall - (crowd ? 8 : 25) - ln * S * 5 - (win ? 34 * S : 0); const low = ty;
    if (!hidden) { const hw = a.named ? Math.min(11, p.name.length) * 4.3 + 4 : 11, hh = a.named ? 34 : 17, bottom = crowd ? 0 : 17; for (let i = 0, hit; i < 12 && (hit = tags.find(q => Math.abs(q.x - a.x) < q.hw + hw && ty + bottom > q.top - 1 && ty + bottom - hh < q.bot + 1)); i++) ty = hit.top - 3 - bottom; tags.push({ x: a.x, hw, top: ty + bottom - hh, bot: ty + bottom }); } a.ty = a.ty === undefined ? ty : lerp(a.ty, ty, 1 - Math.exp(-dt * 12)); const y = Math.max(mode === 'setup' ? 62 : 74, a.ty) + (mode === 'done' ? a.y : 0); if (a.x < -20 || a.x > W + 20) continue; const lose = mode === 'done' && G.last?.lose.includes(p.id); if (lose) continue;
    if (low - y > 12 && !hidden) { g.strokeStyle = on; g.lineWidth = 2; g.globalAlpha = .55; g.beginPath(); g.moveTo(a.x, y + (crowd ? 4 : 21)); g.lineTo(a.x, Y - tall - ln * 5 * S); g.stroke(); g.globalAlpha = 1; }
    g.font = '800 15px Figtree,sans-serif'; const nm = p.name.length > 11 && mode !== 'done' ? p.name.slice(0, 10) + '…' : p.name; const half = g.measureText(nm).width / 2 + 5, x = clamp(a.x, half, W - half); if (a.named || drag?.p === p) halo(g, nm, x, crowd ? y - 17 : y, on, sky); if (!hidden && mode !== 'done') { g.font = `${weight} 16px ${font}`; halo(g, p.guess, a.x, crowd ? y : y + 17, on, sky); } }
  for (const b of bubbles) { b.t += dt; const p = G.players.find(q => q.id === b.who), a = p && act(p), x0 = b.who === 'c' ? C.sx + chaser().head[0] * k : b.who?.x ?? a?.x; if (x0 === undefined || x0 < 0 || x0 > W) continue; const tall = b.who === 'c' ? -chaser().head[1] * k + 42 * k : p ? parade() ? 64 * S : a.flat > .5 ? 30 * S : 92 * S + (a.lane || 0) * 5 : (54 - b.who.v.y * .9) * S;
    g.font = '800 16px Figtree,sans-serif'; const lines = wrap(g, b.text, Math.min(210, W * .55)), wd = Math.max(...lines.map(l => g.measureText(l).width)) + 24, h = lines.length * 19 + 15, x = clamp(x0, wd / 2 + 6, W - wd / 2 - 6), y = Math.max(h + 58, Y - tall - 14), e = Math.min(1, b.t / .16, (b.life - b.t) / .14); if (e <= 0) continue;
    g.save(); g.translate(x0, y + 10); g.scale(e, e); g.translate(-x0, -y - 10); const bp = new Path2D(); bp.roundRect(x - wd / 2, y - h, wd, h, 13); const tx = clamp(x0, x - wd / 2 + 16, x + wd / 2 - 16), tail = P(`M${Math.round(tx) - 8} ${Math.round(y) - 3}L${Math.round(clamp(x0, tx - 9, tx + 9))} ${Math.round(y) + 11}L${Math.round(tx) + 8} ${Math.round(y) - 3}Z`); if (w.style.line) { wire(g, bp, w.style.ink, 6); wire(g, tail, w.style.ink, 6); } else { g.fillStyle = 'rgba(30,10,50,.18)'; g.beginPath(); g.roundRect(x - wd / 2 + 2, y - h + 4, wd, h, 13); g.fill(); } flat(g, bp, '#fff'); flat(g, tail, '#fff'); g.fillStyle = '#24122e'; lines.forEach((l, i) => g.fillText(l, x, y - h + 23 + i * 19)); g.restore(); }
  bubbles = bubbles.filter(b => b.t < b.life);
}
const wrap = (g, s, max) => { const out = []; let l = ''; for (const w of s.split(' ')) { if (l && g.measureText(l + ' ' + w).width > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } return out.concat(l); };

// ---------- Touching the scene ----------
const at = e => { const r = art.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const nearest = (x, y) => G.players.map(p => [p, Math.hypot(act(p).x - x, (Y - 36 * S - y) * .7)]).filter(q => q[1] < 44 * S + 8).sort((a, b) => a[1] - b[1])[0]?.[0];
art.addEventListener('pointerdown', e => {
  Sound.unlock(); const [x, y] = at(e), p = nearest(x, y), k = cs(), onC = Math.abs(x - C.sx - 4) < 66 * k && y > Y - 175 * k;
  if (mode === 'setup' && p && !G.secret) { drag = { p, dx: act(p).x - x, id: e.pointerId }; art.setPointerCapture(e.pointerId); play('squeak', { pitch: voice(p) }); return; }
  const v = visitors.find(v => Math.abs(v.x - x) < 46 * S && Math.abs(Y + v.v.y * S - 30 * S - y) < 90 * S);
  if (v) { v.vy = -520 * S; v.y = -.01; play(v.v.sound); speak(v, pick(v.v.say), 1.8); burst('confetti', v.x, y, 8, { c: '#fff', v: 220, g: 300 }); }
  else if (p && !(onC && act(p).down)) { const a = act(p); if (a.down && mode === 'wait') { a.v = -8; speak(p.id, say('sayFlat'), 1.6); play('squelch', { pitch: voice(p) }); } else { a.vy = -380 * S; a.y = -.01; mood(p, 'happy', 1); speak(p.id, say('pokeP'), 1.4); play('squeak', { pitch: voice(p) }); } }
  else if (onC) { C.sq = 8; if (C.mood === 'sleepy') C.mood = 'angry'; speak('c', say('pokeC'), 1.8); play(chaser().noise); }
  else burst('star', x, y, 3, { c: world().css.accent, v: 160 });
});
art.addEventListener('pointermove', e => { const [x, y] = at(e); if (!drag) { if (e.pointerType === 'mouse') art.style.cursor = nearest(x, y) ? 'grab' : 'default'; return; } if (x > W - 26) span = Math.min(MAXM * 1.1, span * 1.03 + .3); setGuess(drag.p, Math.round((x + drag.dx - ax) / ((W - ax - 42 * S) / span))); });
for (const k of ['pointerup', 'pointercancel']) art.addEventListener(k, () => { if (drag) { act(drag.p).v = 6; play('pop'); drag = null; save(); } });
function setGuess(p, v) { v = clamp(v || 1, 1, MAXM); if (v !== p.guess) { p.guess = v; p.touched = true; play('tick', { vol: .5 }); } const o = $('g-' + p.id); if (o) o.firstChild.textContent = v; }

// ---------- Panel ----------
function theme() { const w = world(), r = document.documentElement.style, c = w.css; for (const [k, v] of Object.entries({ sky: c.sky, on: c.on, bg: c.bg, card: c.card, ink: c.ink, accent: c.accent, paper: c.paper, muted: c.muted, df: c.font, dw: c.weight })) r.setProperty('--' + k, v); r.setProperty('--fz', { tomato: .88, arcade: .82, breakfast: .8 }[w.id] || 1); document.querySelector('meta[name=theme-color]').content = c.sky; if (G.music) Sound.setMusic(true, G.world); }
function mini(cv, w, h, draw) { const d = Math.min(3, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d); setStyle(world().style); draw(g); }
const portrait = (cv, p, s = 52, o = {}) => mini(cv, s, s, g => { g.translate(s / 2, s * .94); const k = s / 112; g.scale(k, k); drawPlayer(g, p, { t: .7, mood: 'ok', look: .4, ...o }); });
const head = t => `<div class="top"><h2>${t}</h2><button data-close>Done</button></div>`;
const headline = s => { if (G.round) G.round.line = s; const b = $('hl'); if (b && b.textContent !== s) { b.textContent = s; $('live').textContent = s; } };

function render() {
  document.body.dataset.mode = mode; const e = event(); $('title').textContent = mode === 'done' && G.last ? G.last.ask : (G.round || {}).ask || e.ask; $('b-sound').classList.toggle('muted', !G.sound); $('b-sound').setAttribute('aria-label', G.sound ? 'Sound is on' : 'Sound is off');
  const body = $('body'), foot = $('foot'), keep = body.scrollTop, had = $('panel').contains(document.activeElement) || document.activeElement === document.body && render.lost ? document.activeElement : null; render.lost = false;
  const key = had?.id ? '#' + CSS.escape(had.id) : had && ['do', 'ev', 'edit', 'secret', 'toy'].filter(k => had.dataset[k]).map(k => `[data-${k}="${CSS.escape(had.dataset[k])}"]`)[0];
  if (mode === 'setup') {
    const fresh = !G.history.length;
    body.innerHTML = `${fresh && !G.secret ? '<div class="how"><p><b>Closest guess wins.</b> Too early? You get squashed, but you can still win.</p><div class="tools"><button data-do="fake">Watch a quick demo</button><button data-do="looks">Pick a world</button></div></div>' : ''}<h2>What are we waiting for?</h2><div class="chips${allChips ? ' all' : ''}" id="chips"><button data-ev="own" aria-pressed="${G.ev === 'own'}">Write your own</button>${EVENTS.map(x => `<button data-ev="${x.id}" aria-pressed="${x.id === G.ev}">${x.chip}</button>`).join('')}<button class="more" data-do="more">More</button></div>
      ${G.ev === 'own' ? `<p style="margin:10px 0 0"><input type="text" id="what" maxlength="44" placeholder="Grandpa finds his glasses" aria-label="What are you waiting for?" value="${esc(G.what)}"></p>` : ''}${hint()}
      <h2>Who’s guessing?</h2><div id="rows">${G.players.map(p => `<div class="row"><button class="face" data-edit="${p.id}" aria-label="Change ${esc(p.name)}’s character"><canvas></canvas></button><input type="text" id="n-${p.id}" data-name="${p.id}" maxlength="16" autocomplete="off" aria-label="Name" value="${esc(p.name)}">${G.secret ? `<button data-secret="${p.id}">${p.set ? 'Hidden ✓' : 'Guess'}</button>` : `<button class="step" data-step="-1" data-p="${p.id}" aria-label="${esc(p.name)}: one minute less">−</button><output class="num" id="g-${p.id}">${p.guess}<small>min</small></output><button class="step" data-step="1" data-p="${p.id}" aria-label="${esc(p.name)}: one minute more">+</button>`}</div>`).join('')}</div>
      <div class="tools">${G.players.length < MAXP ? '<button data-do="add">Add player</button>' : ''}<button data-do="shuffle">New costumes</button><button data-do="secret" aria-pressed="${G.secret}">${G.secret ? 'Show guesses' : 'Secret guesses'}</button></div>
      <p class="note">${G.secret ? 'Pass the phone around. Nobody sees the guesses until the clock starts.' : 'Drag the characters along the timeline, or tap a face to dress them up.'}</p>
      <h2>The loser has to…</h2><div class="dare"><input type="text" id="dare" maxlength="90" aria-label="What the loser has to do" value="${esc(G.dare)}"><button class="dice" data-do="dare" aria-label="Another dare"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="3"/></svg></button></div>
      <div class="tools" style="margin-top:14px"><button data-do="ask">Copy an invite for the group chat</button>${fresh || G.secret ? '' : '<button data-do="fake">Try a 40-second pretend round</button><button data-do="looks">Pick a world</button>'}</div>`;
    foot.innerHTML = '<button class="go" data-do="start">Start the clock</button>';
    G.players.forEach((p, i) => portrait(body.querySelectorAll('.row canvas')[i], p));
  } else if (mode === 'wait') {
    body.innerHTML = `<div class="say"><b id="hl">${esc(G.round.line)}</b><span id="sub"></span></div><div class="toys">${[['banana', 'Banana'], ['pie', 'Pie'], ['fart', 'Toot'], ['horn', 'Horn']].map(([k, n]) => `<button data-toy="${k}"><canvas></canvas>${n}</button>`).join('')}</div>`;
    foot.innerHTML = `<button class="step" data-do="menu" aria-label="Fix the time or stop" style="height:62px"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/></svg></button><button class="go" data-do="finish">${esc(cap(G.round.shout))}</button>`;
    body.querySelectorAll('.toys canvas').forEach((cv, i) => mini(cv, 52, 42, g => { g.translate(i === 3 ? 25 : 24, i === 1 ? 32 : i === 3 ? 25 : 27); PROPS[['banana', 'pie', 'fart', 'horn'][i]](g); })); hud(elapsed(), true);
  } else {
    const r = G.last, w = r.rank.filter(q => r.win.includes(q.id)), solo = r.rank.length === 1, l = r.rank.filter(q => r.lose.includes(q.id)), d = Math.round(r.rank[0].off);
    body.innerHTML = `<p class="big">${r.win.length ? esc(solo ? (!d ? 'Spot on!' : d < 6 ? `Only ${mins(d)} off!` : `${mins(d)} off. Bold guess.`) : w.length > 1 ? names(w.map(q => q.name)) + ' tie!' : w[0].name + (isYou(w[0].name) ? ' win!' : ' wins!')) : esc(fill('{c} wins!', { c: chaser().noun }))}</p><p style="margin:0">${esc(r.took)} ${dur(r.min)}.${r.win.length ? '' : ' Everyone was squashed first.'}${r.fake ? ' (Pretend round, so it doesn’t count.)' : ''}</p>
      ${l.length ? `<div class="fate"><p>${esc(names(l.map(q => q.name)))} ${l.length > 1 || isYou(l[0].name) ? 'have' : 'has'} to ${esc(r.dare)}!</p><button data-do="redare">Too cruel. Another one</button></div>` : ''}
      <ol class="rank">${r.rank.map(q => { const o = Math.round(q.guess - r.min), d = q.off, close = r.rank.some(z => z !== q && Math.abs(z.off - d) > 1e-4 && Math.round(z.off) === Math.round(d)), sec = Math.round(d * 60), gapText = close ? [Math.floor(sec / 60) && Math.floor(sec / 60) + ' min', sec % 60 && sec % 60 + ' s'].filter(Boolean).join(' ') : Math.abs(o), side = q.guess < r.min ? 'short' : 'long'; return `<li><span class="face"><canvas></canvas></span><div><b>${esc(q.name)}</b><span>${q.award}</span></div><em>${q.guess} min<small>${o === 0 && !(close && sec) ? 'spot on' : `${gapText} too ${side}`}</small></em></li>`; }).join('')}</ol>
      <div class="tools" style="margin-top:14px"><button data-do="copy">Copy the results</button></div>`;
    foot.innerHTML = `${undo ? '<button class="oops" data-do="oops">Oops,<br>not yet</button>' : ''}<button class="go" data-do="again">Go again</button>`; r.rank.forEach((q, i) => portrait(body.querySelectorAll('.rank canvas')[i], q, 52, { mood: i ? (r.lose.includes(q.id) ? 'sad' : 'ok') : 'happy' }));
  }
  const ch = $('chips'), on = ch?.querySelector('[aria-pressed=true]'); if (on) ch.scrollLeft = on.offsetLeft - 60;
  if (render.was === mode) body.scrollTop = keep; else body.scrollTop = 0; render.was = mode;
  if (had) { const el = key && document.querySelector('#panel ' + key) || body.querySelector('.big, #hl, h2'); if (el) { if (!el.matches('button, input')) el.tabIndex = -1; el.focus({ preventScroll: true }); } }
}
const isYou = s => /^(you|we|they)$/i.test(s);
const cap = s => s[0] + s.slice(1).toLowerCase().replace(/\bi\b/g, 'I').replace(/([!?] )(\w)/g, (_, a, b) => a + b.toUpperCase());
function hint() { const k = G.ev === 'own' ? 'own:' + G.what : G.ev, h = G.history.filter(x => x.k === k).slice(-8); if (h.length < 1) return ''; const a = Math.round(h.reduce((s, x) => s + x.min, 0) / h.length); return `<p class="note">Last ${h.length > 1 ? h.length + ' times' : 'time'}, it took ${h.length > 1 ? 'about ' : ''}${mins(a)}.</p>`; }
function hud(m, force) { const s = $('sub'); if (!s) return; const who = leaders(m), crew = who.length > 3 ? who.length + ' players' : names(who.map(p => p.name)), top = Math.max(...G.players.map(p => p.guess)), extra = m - top >= 1 ? `Overtime: ${mins(Math.floor(m - top))}. ` : '', flat = who.length && who.every(p => p.guess <= m); const t = extra + (!who.length ? 'Nobody can win now. Not even a little.' : G.players.length === 1 ? `You guessed ${mins(G.players[0].guess)}.` : flat ? `Flat, but still winning: ${crew}.` : `If it happened now, ${crew} would win.`); if (s.textContent !== t) s.textContent = t; const nx = G.players.filter(p => p.guess > m).sort((a, b) => a.guess - b.guess)[0]; if (nx && nx.guess - m < (G.round.speed > 1 ? 4 : 1.5) && hud.last !== nx.id + G.round.start) { hud.last = nx.id + G.round.start; headline(fill(say('near'), words(nx))); const other = G.players.filter(p => p !== nx && !act(p).down); let cry = say('sayScared'); if (!other.length && cry.includes('{n}')) cry = 'Take my hat instead!'; speak(nx.id, fill(cry, { n: other.length ? pick(other).name : '' })); } }

// ---------- Rounds ----------
function start(fake) {
  if (G.secret && !fake && G.players.some(p => !p.set)) { const p = G.players.find(p => !p.set); return secret(p, true); }
  Sound.unlock(); const e = event(), top = Math.max(...G.players.map(p => p.guess)); const speed = fake ? Math.max(60, top * 60 / 30) : 1;
  G.round = { start: Date.now(), off: 0, speed, fake: fake ? rand(.55, 1.12) * top : 0, ask: e.ask, shout: e.shout, took: e.took, thing: e.thing, k: G.ev === 'own' ? 'own:' + G.what : G.ev, chip: G.ev === 'own' ? G.what || 'Something' : e.chip, dare: G.dare, span: Math.max(e.span, top * .8), line: fill(say('start'), words()) };
  mode = 'wait'; switched = performance.now(); G.showing = false; undo = null; litter = null; lastM = 0; Object.assign(C, { over: 0, quiet: 0, landed: -9, hat: 0, pies: 0, kidded: false, beard: false, mood: 'angry', till: 0, pie: 0, rot: 0, next: 5, sign: null, victims: [], jump: 0, off: 0 }); hud.last = ''; for (const p of G.players) { const a = act(p); a.down = false; a.vy = -300 * S; a.y = -.01; } visitors = []; bubbles = []; play('drumroll', { vol: .5 }); play(chaser().noise, { delay: .5 }); awake(); save(); render(); $('live').textContent = G.round.line;
}
function finish() {
  const r = G.round; if (!r) return; if (dlg.open) dlg.close(); const m = r.fake ? Math.min(elapsed(), r.fake) : elapsed(), list = G.players.map(p => ({ id: p.id, name: p.name, guess: p.guess, kind: p.kind, color: p.color, hat: p.hat, eyes: p.eyes, extra: p.extra, seed: p.seed, off: Math.abs(p.guess - m), out: G.under && p.guess <= m }));
  list.sort((a, b) => a.out - b.out || a.off - b.off); const ok = list.filter(q => !q.out), win = ok.length ? ok.filter(q => Math.abs(q.off - ok[0].off) < 1e-6).map(q => q.id) : [], rest = list.filter(q => !win.includes(q.id)), worst = rest.length ? Math.max(...rest.map(q => q.off)) : 0, lose = win.length ? rest.filter(q => worst - q.off < 1e-6).map(q => q.id) : list.map(q => q.id);
  const early = [...list].sort((a, b) => a.guess - b.guess)[0]; list.forEach((q, i) => { q.award = win.includes(q.id) ? say('win', AWARDS.win) : i === 1 && list.length > 2 ? say('nearA', AWARDS.near) : q === early ? say('firstA', AWARDS.first) : lose.includes(q.id) && q.guess > m ? say('lateA', AWARDS.late) : say('midA', AWARDS.mid); });
  undo = r.fake ? null : JSON.stringify({ round: r, players: G.players, history: G.history });
  G.last = { span: r.span, min: m, rank: list, win, lose: list.length > 1 ? lose : [], ask: r.ask, took: r.took, dare: r.dare, fake: !!r.fake };
  if (!r.fake) { for (const p of G.players) { const q = list.find(x => x.id === p.id); p.games = (p.games || 0) + 1; if (p.guess <= m) p.flat = (p.flat || 0) + 1; if (win.includes(p.id)) { p.wins++; p.run = (p.run || 0) + 1; p.top = Math.max(p.top || 0, p.run); } else p.run = 0; if (p.best === null || p.best === undefined || q.off < p.best) p.best = q.off; } G.history.push({ k: r.k, chip: r.chip, min: Math.round(m), at: Date.now(), win: list.filter(q => win.includes(q.id)).map(q => q.name) }); G.history = G.history.slice(-150); }
  G.round = null; mode = 'done'; G.showing = true; switched = performance.now(); C.sign = { t: 0, text: r.shout }; C.victims = []; C.jump = 0; C.rot = 0; toys = []; visitors = []; bubbles = []; for (const p of G.players) { const a = act(p); a.down = false; p.set = false; } play('whoosh'); letSleep(); save(); render();
  $('live').textContent = $('body').querySelector('.big').textContent;
}
function party() { if (mode !== 'done') return; const r = G.last; play(r.win.length ? 'tada' : 'sadtrombone'); if (r.win.length) { const c = COLORS.slice(0, 7); for (const x of [.15, .5, .85]) burst('confetti', W * x, Y - 20, 30, { c, v: 760 * Math.min(1, H / 420), s: 9, life: 2.6, g: 620, w: 30 }); if (r.lose.length) play('sadtrombone', { delay: 1.7, vol: .5 }); } }
let lock = null, canLock = 'wakeLock' in navigator && document.featurePolicy?.allowsFeature?.('screen-wake-lock') !== false; const letSleep = () => { lock?.release?.().catch(() => {}); lock = null; };
const awake = async () => { if (!canLock || !G.awake || lock || mode !== 'wait') return; try { const l = await navigator.wakeLock.request('screen'); if (mode !== 'wait' || lock) return l.release(); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch (e) { if (e.name === 'NotAllowedError' && !document.hidden) canLock = false; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { prev = performance.now(); awake(); } });

async function copy(text, btn) { const was = btn.textContent; if (was === 'Copied!') return; let ok = false; try { if (navigator.share && matchMedia('(pointer:coarse)').matches && self === top) { await navigator.share({ text }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text); ok = true; } catch {} if (ok) { btn.textContent = 'Copied!'; play('coin'); setTimeout(() => { btn.textContent = was; }, 1500); } else open(`${head('Copy this')}<textarea readonly rows="8" style="width:100%;border:0;border-radius:14px;padding:12px;font:inherit;background:var(--card);color:var(--paper)">${esc(text)}</textarea>`, b => b.querySelector('textarea').select()); }

// ---------- Dialogs ----------
const dlg = $('dlg'), dbox = $('dbox'); let preview = 0;
function open(html, after) { cancelAnimationFrame(preview); dbox.innerHTML = html; if (!dlg.open) dlg.showModal(); dbox.scrollTop = 0; switched = performance.now(); const h = dbox.querySelector('h2'); if (h) { h.id = 'dh'; h.tabIndex = -1; dlg.setAttribute('aria-labelledby', 'dh'); h.focus({ preventScroll: true }); } after?.(dbox); }
const close = () => { cancelAnimationFrame(preview); if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { cancelAnimationFrame(preview); dbox.innerHTML = ''; render(); });
let downOn = null; dlg.addEventListener('pointerdown', e => { downOn = e.target; }); dlg.addEventListener('click', e => { if (e.target === dlg && downOn === dlg) close(); });

function looks() {
  open(`${head('Worlds')}<div class="cards">${WORLDS.map(w => `<button data-world="${w.id}" aria-pressed="${w.id === G.world}"><canvas></canvas><b>${w.name}</b></button>`).join('')}</div><h2 style="font-size:24px">Who’s chasing?</h2><div class="cards"><button data-chaser="auto" aria-pressed="${G.chaser === 'auto'}"><canvas></canvas><b>Match the world</b><span>Each world brings its own.</span></button>${CHASERS.map(c => `<button data-chaser="${c.id}" aria-pressed="${G.chaser === c.id}"><canvas></canvas><b>${c.name}</b><span>${c.bio}</span></button>`).join('')}</div>`, thumbs);
}
function thumbs() {
  const cw = 190, ch = 128, small = (cv, w, c, wide) => mini(cv, cw, ch, g => {
    setStyle(w.style); const paint = q => { const y = ch * 2 - 34; q.save(); q.scale(.5, .5); w.back(q, cw * 2, ch * 2, y, 60, 1, 22, .8); w.ground(q, cw * 2, ch * 2, y, 60, 1, .8); q.translate(wide ? 120 : cw, y); q.scale(1.05, 1.05); c.draw(q, { t: 1, ph: .8, walk: 1, mood: 'angry', min: 22 }); if (wide) [[0, 118], [2, 190]].forEach(([i, x]) => { q.save(); q.translate(x - 10, 0); q.scale(.95, .95); drawPlayer(q, first[i] && { ...first[i], seed: .3 }, { t: 1, mood: i ? 'ok' : 'scared', up: !i, look: -1 }); q.restore(); }); q.restore(); };
    if (w.pixel) { const o = document.createElement('canvas'); o.width = cw; o.height = ch; const q = o.getContext('2d'); paint(q); const o2 = document.createElement('canvas'); o2.width = cw / 1.3; o2.height = ch / 1.3; const q2 = o2.getContext('2d'); q2.scale(1 / 1.3, 1 / 1.3); paint(q2); g.imageSmoothingEnabled = false; g.drawImage(o2, 0, 0, cw, ch); } else paint(g); });
  const byId = id => CHASERS.find(c => c.id === id); dbox.querySelectorAll('[data-world] canvas').forEach((cv, i) => small(cv, WORLDS[i], byId(WORLDS[i].chaser), true)); dbox.querySelectorAll('[data-chaser] canvas').forEach((cv, i) => small(cv, world(), i ? CHASERS[i - 1] : byId(world().chaser))); setStyle(world().style);
}

const newName = () => { let n, i = 0; do n = say('names', NAMES); while (++i < 40 && G.players.some(p => p.name === n)); return n; };
function edit(p, tab = 'kind') {
  const tabs = { kind: ['Body', KINDS.map(k => k.name)], color: ['Color', COLORS], hat: ['Hat', HATS], eyes: ['Eyes', EYES], extra: ['Extras', EXTRAS] };
  open(`${head('Dressing room')}<div class="hero"><canvas id="hero"></canvas></div><div class="row" style="margin-top:12px"><input type="text" id="pn" maxlength="16" autocomplete="off" aria-label="Name" value="${esc(p.name)}"><button data-pe="name">Silly name</button></div><div class="seg" role="group" aria-label="What to change">${Object.entries(tabs).map(([k, v]) => `<button data-tab="${k}">${v[0]}</button>`).join('')}</div><div class="grid" id="opts"></div><div class="tools" style="margin-top:14px"><button data-pe="random">Surprise me</button>${G.players.length > 1 ? '<button data-pe="remove">Remove player</button>' : ''}</div>`, () => {
    let bounce = 0, cur = tab; const hero = $('hero'), d = Math.min(3, devicePixelRatio || 1); hero.width = 200 * d; hero.height = 190 * d; const hg = hero.getContext('2d'); let t0 = performance.now();
    const loop = now => { preview = requestAnimationFrame(loop); const t = (now - t0) / 1000; bounce *= .92; setStyle(world().style); hg.setTransform(d, 0, 0, d, 0, 0); hg.clearRect(0, 0, 200, 190); flat(hg, oval(100, 176, 46, 7), alpha(world().style.dark, .25)); hg.translate(100, 176); const q = calm() ? 0 : Math.sin(t * 22) * bounce; hg.scale(1.42 * (1 + q), 1.42 * (1 - q)); drawPlayer(hg, p, { t: calm() ? .7 : t + 1, look: calm() ? 0 : Math.sin(t), mood: bounce > .04 ? 'happy' : 'ok', up: bounce > .04 }); }; loop(t0);
    const opts = () => { dbox.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === cur)); $('opts').innerHTML = tabs[cur][1].map((n, i) => cur === 'color' ? `<button class="sw" id="o${i}" data-o="${i}" style="background-color:${n}" aria-label="Color ${i + 1}" aria-pressed="${p.color === i}"></button>` : `<button id="o${i}" data-o="${i}" aria-label="${n}" title="${n}" aria-pressed="${p[cur] === i}"><canvas></canvas></button>`).join(''); if (cur !== 'color') $('opts').querySelectorAll('canvas').forEach((cv, i) => portrait(cv, { ...p, [cur]: i, ...(cur === 'eyes' ? { extra: 0 } : {}) }, 64)); };
    const boop = () => { bounce = .16; play('squeak', { pitch: voice(p) }); save(); };
    dbox.onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset; if (s.tab) { cur = s.tab; play('tap'); opts(); } else if (s.o) { p[cur] = +s.o; boop(); opts(); $('o' + s.o).focus({ preventScroll: true }); } else if (s.pe === 'name') { p.name = $('pn').value = newName(); boop(); } else if (s.pe === 'random') { Object.assign(p, randomLook()); boop(); opts(); } else if (s.pe === 'remove') { G.players = G.players.filter(q => q !== p); delete A[p.id]; play('whoosh'); save(); close(); } };
    $('pn').oninput = e => { p.name = e.target.value.trim() || 'Nobody'; save(); }; opts();
  });
}
function secret(p, chain) { // one phone, passed around
  open(`<div class="top"><h2>Pass the phone to ${esc(p.name)}</h2></div><div class="hero"><canvas id="hero"></canvas></div><p class="note">Everyone else: look at the ceiling. It’s a lovely ceiling.</p><p class="big" style="text-align:center" id="sv"></p><input type="range" id="sr" min="1" max="${Math.max(60, event().span * 2)}" aria-label="Minutes"><div class="tools" style="justify-content:center"><button data-sm="-1">−1 min</button><button data-sm="1">+1 min</button></div><button class="go" data-sd style="width:100%;margin-top:16px">Lock it in</button>`, () => {
    portrait($('hero'), p, 190, { mood: 'silly' }); let v = Math.round(event().span / 2); const r = $('sr'), show = () => { r.value = v; $('sv').textContent = mins(v); }; show(); r.oninput = () => { v = +r.value; show(); };
    dbox.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sm) { v = clamp(v + +b.dataset.sm, 1, MAXM); if (v > r.max) r.max = v; show(); play('tick'); } else if ('sd' in b.dataset) { if (tooSoon()) return; p.guess = v; p.set = true; save(); play('pop'); const next = G.players.find(q => !q.set); if (next) secret(next, chain); else { close(); if (chain) setTimeout(() => start(), 60); } } };
  });
}
function cup() {
  const ps = [...G.players].sort((a, b) => b.wins - a.wins || (a.best ?? 99) - (b.best ?? 99)), by = {}; for (const h of G.history) (by[h.k] ??= { chip: h.chip, a: [] }).a.push(h.min);
  open(`${head('Trophy room')}${G.history.length || ps.some(p => p.wins) ? '' : '<p class="note">Very clean in here. Suspiciously clean. Finish a real round to fill it up.</p>'}<ol class="rank">${ps.map(p => `<li><span class="face"><canvas></canvas></span><div><b>${esc(p.name)}</b><span>${p.games ? [p.best != null && `best guess ${Math.round(p.best) ? mins(Math.round(p.best)) + ' off' : 'spot on'}`, p.top > 1 && `${p.top} wins in a row`, p.flat && `squashed ${p.flat} time${p.flat > 1 ? 's' : ''}`].filter(Boolean).join(', ') || 'No records yet' : 'Hasn’t played yet'}</span></div><em>${p.wins} win${p.wins === 1 ? '' : 's'}</em></li>`).join('')}</ol>${Object.keys(by).length ? `<h2>How long things really take</h2>${Object.values(by).map(b => `<div class="stat"><b>${esc(b.chip)}</b><em>${Math.round(b.a.reduce((x, y) => x + y, 0) / b.a.length)} min</em><span>${b.a.length > 1 ? `average of ${b.a.length}, from ${Math.min(...b.a)} to ${Math.max(...b.a)}` : 'timed once'}</span></div>`).join('')}<div class="tools" style="margin-top:14px"><button data-do="wipe">Clear all records</button></div>` : ''}`, () => ps.forEach((p, i) => portrait(dbox.querySelectorAll('.rank canvas')[i], p, 52, { crown: !i && p.wins > 0, mood: !i && p.wins ? 'happy' : 'ok' })));
}
function settings() {
  const sw = (k, t, d) => `<div class="opt"><p id="l-${k}">${t}${d ? `<span>${d}</span>` : ''}</p><button class="sw2" role="switch" id="s-${k}" data-sw="${k}" aria-checked="${!!G[k]}" aria-labelledby="l-${k}"></button></div>`;
  open(`${head('Settings')}<div class="opt" style="display:block"><p style="margin-bottom:8px">Silliness<span>How often strange things wander past.</span></p><div class="seg">${['A little', 'Silly', 'Too much'].map((n, i) => `<button id="ch${i}" data-chaos="${i}" aria-pressed="${G.chaos === i}">${n}</button>`).join('')}</div></div>${sw('under', 'Squashed players are out', 'Closest guess wins, but only if you’re still standing.')}${sw('sound', 'Sound effects')}${sw('music', 'Goofy tuba music')}${canLock ? sw('awake', 'Keep the screen on during a round') : ''}${sw('calm', 'Less movement', 'Turns off shaking, spinning and most confetti.')}`);
}
function menu() { open(`${head('Fix the clock')}<p>The clock says <b id="mt"></b>.</p><p class="note">Started waiting before you opened the game? Add the minutes here.</p><div class="tools"><button data-fix="-1">−1 min</button><button data-fix="1">+1 min</button><button data-fix="5">+5 min</button><button data-fix="15">+15 min</button></div><h2>Given up?</h2><div class="tools"><button data-do="stop">Stop this round</button></div>`, () => { $('mt').textContent = mins(Math.floor(elapsed())); }); }

// ---------- Buttons ----------
const DO = {
  add() { const l = randomLook(), used = G.players.map(p => p.color); const free = COLORS.map((_, i) => i).filter(i => !used.includes(i)); if (free.length) l.color = pick(free); const p = { id: uid(), name: newName(), wins: 0, games: 0, best: null, flat: 0, guess: Math.round(rand(.15, .95) * event().span), ...l }; G.players.push(p); act(p).x = W + 60; play('pop'); render(); $('n-' + p.id).scrollIntoView({ block: 'nearest' }); },
  shuffle() { G.players.forEach(p => { Object.assign(p, randomLook()); act(p).vy = -340 * S; act(p).y = -.01; }); play('tada', { vol: .5 }); render(); }, secret() { G.secret = !G.secret; G.players.forEach(p => { p.set = false; }); play('whoosh'); render(); }, dare() { G.dare = say('dares', DARES); $('dare').value = G.dare; play('spin', { vol: .6 }); },
  start: () => start(), fake: () => start(true), finish, looks: () => { dbox.onclick = null; looks(); }, more(b) { allChips = !allChips; $('chips').classList.toggle('all', allChips); b.textContent = allChips ? 'Fewer' : 'More'; },
  oops() { if (!undo) return; Object.assign(G, JSON.parse(undo)); undo = null; G.last = null; G.showing = false; mode = 'wait'; switched = performance.now(); Object.assign(C, { sign: null, over: 0, next: 4, victims: [], jump: 0 }); parts = []; const m = elapsed(); lastM = m; for (const p of G.players) act(p).down = p.guess <= m; G.round.line = say('oops'); play('boing'); awake(); save(); render(); },
  again() { undo = null; G.players.forEach(p => { p.touched = false; }); mode = 'setup'; G.showing = false; switched = performance.now(); C.sign = null; parts = []; play('pop'); render(); }, menu, redare() { G.last.dare = say('dares', DARES); play('spin'); render(); },
  stop() { if (!G.round) return close(); G.round = null; mode = 'setup'; switched = performance.now(); letSleep(); toys = []; for (const p of G.players) act(p).down = false; C.victims = []; C.jump = 0; play('sadtrombone', { vol: .6 }); close(); }, wipe() { const b = document.activeElement; if (b.dataset.sure) { if (performance.now() - b.dataset.sure < 450) return; G.history = []; G.players.forEach(p => Object.assign(p, { wins: 0, games: 0, best: null, flat: 0, top: 0, run: 0 })); cup(); } else { b.dataset.sure = performance.now(); b.textContent = 'Really? Tap again to clear'; } },
  ask(b) { const e = event(); copy(`Quick! ${e.ask}\nReply with a number of minutes. Closest guess wins.\nThe loser has to ${G.dare}.`, b); }, copy(b) { const r = G.last; copy(`${r.took} ${mins(Math.round(r.min))}.\n${r.rank.map((q, i) => `${i + 1}. ${q.name} guessed ${q.guess} (${q.award})`).join('\n')}${r.lose.length ? `\n${names(r.rank.filter(q => r.lose.includes(q.id)).map(q => q.name))}: time to ${r.dare}!` : ''}\nAny Minute Now`, b); }
};
document.addEventListener('pointerdown', () => Sound.unlock(), { capture: true }); document.addEventListener('keydown', () => Sound.unlock(), { capture: true });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const s = b.dataset;
  if ('close' in s) { play('pop'); return close(); }
  if (s.do) { if (['start', 'finish', 'again', 'oops', 'stop', 'fake'].includes(s.do) && tooSoon()) return; DO[s.do](b); save(); }
  else if (s.ev) { const k = event().span; G.ev = s.ev; const q = event().span / k; if (q !== 1 && !G.secret) G.players.forEach(p => { if (!p.touched) p.guess = clamp(Math.round(p.guess * q), 1, MAXM); }); G.players.forEach(p => { act(p).vy = -240 * S; act(p).y = -.01; }); play('tap'); save(); render(); if (s.ev === 'own') $('what').focus(); else document.querySelector(`[data-ev="${s.ev}"]`).focus({ preventScroll: true }); }
  else if (s.step) { if (!e.detail) { const p = G.players.find(q => q.id === s.p); setGuess(p, p.guess + +s.step); save(); } }
  else if (s.toy) toss(s.toy);
  else if (s.edit) { dbox.onclick = null; edit(G.players.find(p => p.id === s.edit)); play('boing'); }
  else if (s.secret) secret(G.players.find(p => p.id === s.secret));
  else if (s.world) { G.world = s.world; theme(); play('pop'); save(); dbox.querySelectorAll('[data-world]').forEach(x => x.setAttribute('aria-pressed', x === b)); thumbs(); }
  else if (s.chaser) { G.chaser = s.chaser; play(chaser().noise); save(); dbox.querySelectorAll('[data-chaser]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (s.sw) { G[s.sw] = !G[s.sw]; b.setAttribute('aria-checked', G[s.sw]); if (s.sw === 'sound') Sound.setOn(G.sound); if (s.sw === 'music') Sound.setMusic(G.music, G.world); if (s.sw === 'awake' && !G.awake) lock?.release?.(); else awake(); play('tap'); save(); }
  else if (s.chaos) { G.chaos = +s.chaos; dbox.querySelectorAll('[data-chaos]').forEach(x => x.setAttribute('aria-pressed', x === b)); play(['tap', 'boing', 'fart'][G.chaos]); save(); }
  else if (s.fix) { const r = G.round; if (r) { r.off = Math.max(-(Date.now() - r.start) * r.speed, r.off + s.fix * 6e4); const m = elapsed(); if (+s.fix < 0) { for (const p of G.players) if (p.guess > m) act(p).down = false; C.victims = C.victims.filter(p => p.guess <= m); if (!C.victims.length) C.jump = 0; } $('mt').textContent = mins(Math.floor(m)); play('tick'); save(); } }
});
const plain = f => () => { dbox.onclick = null; play('pop'); f(); };
$('b-look').onclick = plain(looks); $('b-cup').onclick = plain(cup); $('b-set').onclick = plain(settings); $('b-sound').onclick = () => { G.sound = !G.sound; Sound.setOn(G.sound); play('honk'); save(); $('b-sound').classList.toggle('muted', !G.sound); $('b-sound').setAttribute('aria-label', G.sound ? 'Sound is on' : 'Sound is off'); };
document.addEventListener('input', e => { const t = e.target; if (t.dataset?.name) { const p = G.players.find(q => q.id === t.dataset.name); p.name = t.value.trim() || 'Nobody'; } else if (t.id === 'what') { G.what = t.value.trim(); $('title').textContent = event().ask; } else if (t.id === 'dare') G.dare = t.value.trim() || 'do nothing, luckily'; else return; save(); });
document.addEventListener('focusin', e => { if (e.target.dataset?.name) e.target.select(); });
// + and − repeat while held, and speed up
let rep = 0; const stop = () => { clearTimeout(rep); if (stop.on) { stop.on = false; save(); } };
document.addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-step]'); if (!b || e.button) return; stop(); const p = G.players.find(q => q.id === b.dataset.p); let n = 0; stop.on = true; const go = () => { setGuess(p, p.guess + b.dataset.step * (n > 22 ? 5 : 1)); n++; rep = setTimeout(go, n === 1 ? 380 : Math.max(45, 130 - n * 5)); }; go(); });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, stop); addEventListener('blur', stop);
document.addEventListener('keydown', e => { const b = e.target.closest?.('[data-step]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const p = G.players.find(q => q.id === b.dataset.p); setGuess(p, p.guess + +b.dataset.step); save(); } });

// ---------- Go ----------
if (G.round) { G.round.line = fill(say('idle'), words(pick(G.players))); const m = elapsed(); for (const p of G.players) { const a = act(p); a.down = p.guess <= m; a.flat = a.down ? 1 : 0; } C.over = 9; C.hat = -1; C.beard = true; lastM = m; }
Sound.setOn(G.sound); theme(); render(); new ResizeObserver(size).observe($('scene')); raf = requestAnimationFrame(frame); awake();
if ('serviceWorker' in navigator && self === top && location.protocol === 'https:' && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
window.AMN = { G, C, act, visit, toss, get mode() { return mode; }, get m() { return elapsed(); } };
}
