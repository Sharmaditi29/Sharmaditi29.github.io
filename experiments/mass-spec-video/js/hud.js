// Game-style HUD: icon set, sound, full screen, first-person walking, compass, idle fade.
{
const {rig, camera, clamp, calm, V, HUE} = MS.kit, $ = id => document.getElementById(id);

// ---------- icons, 24 x 24 line drawings ----------
const P = {
  lab:'M9 3h6M10 3v6l-5 9.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9', story:'M4 5h16v14H4zM4 9h16M8 5v4M16 5v4M10.5 12v4l3.5-2z', experiments:'M5 4v7M5 15v5M12 4v3M12 11v9M19 4v9M19 17v3M3 13h4M10 9h4M17 15h4', facility:'M8 4H5v17h14V4h-3M8 3h8v4H8zM8.5 13l2.5 2.5 4.5-5',
  walk:'M13 4.5a1.5 1.5 0 1 0 .01 0M12.5 8.5l-3 6 3.5 2v5M9.5 14.5L6.5 21M12.5 8.5L8.5 10v3.5M12.5 8.5l2.5 3 3 .8', sound:'M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mute:'M4 9.5v5h3.5L12 18V6L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
  full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', small:'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', hide:'M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6zM4 20L20 4', eye:'M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 1 0 .01 0',
  back:'M10 5l-7 7 7 7M3 12h18', next:'M14 5l7 7-7 7M21 12H3', play:'M7 4.5v15l12-7.5z', pause:'M8 5v14M16 5v14', again:'M5 12a7 7 0 1 0 2.3-5.2M5 4v4h4', chart:'M4 20V4M4 20h16M8 16v-3M12 16V8M16 16v-5', solo:'M12 8a4 4 0 1 0 .01 0M12 2v3M12 19v3M2 12h3M19 12h3',
  ride:'M3 14c4 0 4-7 8-7s3 9 6 9M19 14.5a1.8 1.8 0 1 0 .01 0M3 18h5M3 9h3', beside:'M8 9.5a2.5 2.5 0 1 0 .01 0M13 12h8M17.5 8.5L21 12l-3.500 3.500', wide:'M3 7h18v10H3zM8 7v10M16 7v10', speed:'M4 17a8.500 8.500 0 1 1 16 0M12 15l4-5',  tour:'M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z', talk:'M4 5h16v11h-9l-4 4v-4H4zM8.5 10.5v.01M12 10.5v.01M15.5 10.5v.01', quiet:'M4 5h16v11h-9l-4 4v-4H4zM9.5 8.5l5 4M14.5 8.5l-5 4', skip:'M5 5l8 7-8 7zM13 5l6 7-6 7M20 5v14', seat:'M12 4a2.4 2.4 0 1 0 .01 0M8 20v-5.5a4 4 0 0 1 8 0V20M4 20h16', check:'M5 12.500l4.500 4.500L19 7.500', go:'M12 3l9 9-9 9-9-9z',
  orbitrap:'M3 12c4-5 14-5 18 0-4 5-14 5-18 0zM12 3c2.500 5 2.500 13 0 18-2.500-5-2.500-13 0-18z', qtof:'M4 20L8 5l4 11 4-11 4 15M4 4h16', tripleq:'M3 8h5v8H3zM9.500 8h5v8h-5zM16 8h5v8h-5zM8 12h1.500M14.500 12H16', iontrap:'M4 5c5 3 11 3 16 0M4 19c5-3 11-3 16 0M12 10a2 2 0 1 0 .01 0', astral:'M3 4h18M3 20h18M4 17l3-10 3 10 3-10 3 10 3-10',
  source:'M3 12h7l3-2v4l-3-2M16 8.500v.01M16 15.500v.01M18 12v.01M20 7v.01M20.500 17v.01M21 12v.01', tube:'M3 9h18M3 15h18M7 12h8M12.500 9.800L15 12l-2.500 2.200', funnel:'M4 4l5 6v4l-5 6M9 10h11M9 14h11', guide:'M3 7c7 0 7 8 18 8M3 11c6 0 7 8 18 8', quad:'M7.500 4.500a3 3 0 1 0 .01 0M16.500 4.500a3 3 0 1 0 .01 0M7.500 13.500a3 3 0 1 0 .01 0M16.500 13.500a3 3 0 1 0 .01 0',
  cell:'M12 3l1.800 5.500L19 5.500l-2.500 5L22 12l-5.500 1.500 2.500 5-5.200-3L12 21l-1.800-5.500-5.200 3 2.500-5L2 12l5.500-1.500-2.500-5 5.200 3z', trap:'M4 5c5 3 11 3 16 0M4 19c5-3 11-3 16 0M12 10a2 2 0 1 0 .01 0', ctrap:'M5 19C5 10 10 5 19 5M9 19c0-6 4-10 10-10', orbi:'M3 12c4-5 14-5 18 0-4 5-14 5-18 0zM12 3c2.500 5 2.500 13 0 18-2.500-5-2.500-13 0-18z',
  mirror:'M4 4h16M4 7.500h16M7 20l5-11 5 11', gun:'M4 20h16M8 20V9M12 20V4M16 20V9M9.500 6.500L12 4l2.500 2.500', liner:'M7 3v18M17 3v18M12 18V6M9.500 8.500L12 6l2.500 2.500', foil:'M3 9c4-4 6 4 9 0s5 4 9 0M3 16c4-4 6 4 9 0s5 4 9 0', detector:'M4 6h7M8 10h7M12 14h7M4 18h16M5 3l1 3', pump:'M12 4a8 8 0 1 0 .01 0M12 12L12 4M12 12l7 4M12 12l-7 4'
};
const PART = {capillary:'tube', q1:'quad', q3:'quad', qjet:'guide', irm:'cell', icd:'detector', processor:'cell', inject:'gun', pusher:'gun', mirror1:'mirror', mirror2:'mirror', mirrors:'astral', detectors:'detector'};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P[PART[n]] || P.go}"/></svg>`;
const H = MS.hud = {icon};
document.querySelectorAll('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', icon(e.dataset.i)));
H.set = (b, n, label) => { b.querySelector('svg').outerHTML = icon(n); if (label) { b.setAttribute('aria-label', label); b.title = label; const s = b.querySelector('span'); if (s) s.textContent = label; } };

// ---------- sound: slow ambient music in D, soft bells, and interface notes from the same scale ----------
const A = H.audio = {ac:null, on:false, notes:[]}, hz = n => 440 * 2 ** ((n - 69) / 12); // n is a MIDI note
const CHORDS = [[38, 57, 62, 66, 69, 76], [35, 54, 59, 62, 66, 73], [43, 55, 59, 62, 66, 69], [40, 55, 59, 64, 66, 71]], BELLS = [74, 76, 78, 81, 83, 86], BAR = 13; // Dadd9, Bm9, Gmaj9, Em9
const voice = (ac, to, f, at, rise, hold, fall, g, type = 'sine', det = 0) => { const o = ac.createOscillator(), k = ac.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; k.gain.setValueAtTime(0, at); k.gain.linearRampToValueAtTime(g, at + rise); k.gain.setValueAtTime(g, at + rise + hold); k.gain.exponentialRampToValueAtTime(.0001, at + rise + hold + fall); k.gain.linearRampToValueAtTime(0, at + rise + hold + fall + .05); o.connect(k).connect(to); o.start(at); o.stop(at + rise + hold + fall + .1); return o; };
A.build = (ac, out) => { // everything passes through a generated hall reverb
  const n = ac.sampleRate * 4.5 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let v = 0; for (let k = 0; k < n; k++) { v += (Math.random() * 2 - 1 - v) * .32; d[k] = v * (1 - k / n) ** 2.6 * Math.min(1, k / 900); } }
  const rev = ac.createConvolver(), wet = ac.createGain(), dry = ac.createGain(), bus = ac.createGain(), lp = ac.createBiquadFilter(); rev.buffer = ir; wet.gain.value = .75; dry.gain.value = .55; lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .2; bus.connect(dry).connect(out); bus.connect(rev).connect(wet).connect(out); lp.connect(bus); return {bus, pad:lp}; };
A.bar = (ac, n, i, at) => { CHORDS[i % CHORDS.length].forEach((m, k) => { const g = k ? .034 : .06; voice(ac, n.pad, hz(m), at + k * .35, 5, 4, 8, g, k ? 'triangle' : 'sine', -4); if (k) voice(ac, n.pad, hz(m), at + k * .35, 5.5, 4, 8, g * .8, 'sine', 5); });
  for (let k = 0; k < 3; k++) { const m = BELLS[Math.random() * BELLS.length | 0], t = at + 2 + k * 3.6 + Math.random() * 2; voice(ac, n.bus, hz(m), t, .02, 0, 3.4, .022); voice(ac, n.bus, hz(m + 12), t, .015, 0, 1.6, .005); } };
A.pump = () => { if (!A.on) return; const t = A.ac.currentTime; if (A.next < t) A.next = t + .1; while (A.next < t + 3) { A.bar(A.ac, A.net, A.count++, A.next); A.next += BAR; } };
A.start = () => { try { if (!A.ac) { const ac = A.ac = new (window.AudioContext || window.webkitAudioContext)(), o = A.out = ac.createGain(); o.gain.value = 0; o.connect(ac.destination); A.net = A.build(ac, o); A.next = 0; A.count = 0; A.orb = ac.createGain(); A.orb.gain.value = 0; A.orb.connect(A.net.pad); setInterval(A.pump, 1000); }
  A.ac.resume(); A.on = true; A.pump(); A.out.gain.cancelScheduledValues(A.ac.currentTime); A.out.gain.setTargetAtTime(.8, A.ac.currentTime, 1.2); } catch { A.on = false; } H.syncSound(); };
A.duck = on => { if (A.on && A.ac) A.out.gain.setTargetAtTime(on ? .38 : .8, A.ac.currentTime, .35); };
A.stop = () => { A.on = false; if (A.ac) { A.out.gain.cancelScheduledValues(A.ac.currentTime); A.out.gain.setTargetAtTime(0, A.ac.currentTime, .15); setTimeout(() => { if (!A.on) A.ac.suspend(); }, 1200); } H.syncSound(); };
document.addEventListener('visibilitychange', () => { if (A.ac && A.on) document.hidden ? A.ac.suspend() : A.ac.resume(); });
const inKey = f => { let m = Math.round(69 + 12 * Math.log2(f / 440)); while (![2, 4, 6, 9, 11].includes(m % 12)) m--; return m; }; // D major pentatonic
A.tick = (f = 587, t = .3, g = .02) => { if (A.on) voice(A.ac, A.net.bus, hz(inKey(f)), A.ac.currentTime + .005, .012, 0, Math.max(.35, t), Math.min(.03, g)); };
A.whoosh = () => { if (!A.on) return; const t = A.ac.currentTime; [62, 69, 74].forEach((m, k) => voice(A.ac, A.net.bus, hz(m), t + .02 + k * .11, .05, 0, 1.6, .016)); };
// Orbiting fragments: lighter is still higher, but each tone is moved to the nearest note of the music.
A.chord = list => { if (!A.on || !A.ac) return; const key = list && list.map(q => q[0] | 0).join(); if (key === A.key) return; A.key = key; const t = A.ac.currentTime; A.notes.forEach(n => n.stop(t + 3)); A.notes = []; A.orb.gain.cancelScheduledValues(t); A.orb.gain.setTargetAtTime(list ? .5 : 0, t, .9); if (list) A.notes = [...new Set(list.map(q => inKey(q[0] / 2000)))].slice(0, 5).map((m, k) => { const o = A.ac.createOscillator(), g = A.ac.createGain(), l = A.ac.createOscillator(), lg = A.ac.createGain(); o.frequency.value = hz(m); g.gain.value = .05; l.frequency.value = .11 + k * .037; lg.gain.value = .035; l.connect(lg).connect(g.gain); o.connect(g).connect(A.orb); o.start(); l.start(); return {stop:x => { o.stop(x); l.stop(x); }}; }); };
H.syncSound = () => { const b = $('h-snd'); H.set(b, A.on ? 'sound' : 'mute', A.on ? 'Sound on' : 'Sound off'); b.setAttribute('aria-pressed', A.on); };
$('h-snd').onclick = () => A.on ? A.stop() : A.start();
document.addEventListener('click', e => { if (e.target.closest('button,nav a')) A.tick(587, .5, .018); });

// ---------- messages ----------
let tt = 0; H.toast = s => { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200); };

// ---------- full screen and clean view ----------
const root = document.documentElement, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
H.full = async on => { try { if (on === isFull()) return true; if (on) await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, {navigationUI:'hide'}); else await (document.exitFullscreen || document.webkitExitFullscreen).call(document); return true; } catch { return false; } };
const fullClick = async () => { if (!await H.full(!isFull())) H.toast('This browser did not allow full screen here. Open the page in its own tab, or hide the controls with H.'); };
$('h-full').onclick = fullClick; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { H.set($('h-full'), isFull() ? 'small' : 'full', isFull() ? 'Leave full screen' : 'Full screen'); });
H.clean = on => { document.body.classList.toggle('clean', on); $('h-hide').setAttribute('aria-pressed', on); H.set($('h-hide'), on ? 'eye' : 'hide', on ? 'Show controls' : 'Hide controls'); MS.pad?.(); };
$('h-hide').onclick = () => H.clean(!document.body.classList.contains('clean'));

// ---------- fade when nothing is being touched ----------
let quiet = 0; const wake = () => { quiet = 0; document.body.classList.remove('idle'); }; for (const n of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin']) addEventListener(n, wake, {passive:true});
H.idle = dt => { quiet += dt; const b = document.body; if (quiet > 4.5 && !b.classList.contains('idle') && !b.classList.contains('titled') && !document.querySelector('header :focus-visible,#strip :focus-visible,#ride :focus-visible')) b.classList.add('idle'); };

// ---------- first person ----------
const W = H.walk = {on:false, v:V(), eye:V(), bob:0}, cv = $('gl'), coarse = matchMedia('(pointer:coarse)').matches;
W.start = eye => { rig.tw = null; W.eye.copy(eye || camera.position); W.v.set(0, 0, 0); W.on = true; rig.fp = W; rig.lock = false; document.body.classList.add('walking'); if (coarse) document.body.classList.add('touch'); };
W.stop = () => { if (!W.on) return; W.on = false; rig.fp = null; document.body.classList.remove('walking'); if (document.pointerLockElement) document.exitPointerLock(); const c = Math.cos(rig.pitch); rig.dist = clamp(rig.dist, 6, 90); rig.t.set(W.eye.x - Math.sin(rig.yaw) * c * rig.dist, W.eye.y - Math.sin(rig.pitch) * rig.dist, W.eye.z - Math.cos(rig.yaw) * c * rig.dist); rig.G.t.copy(rig.t); rig.G.yaw = rig.yaw; rig.G.pitch = rig.pitch; rig.G.dist = rig.dist; };
W.step = dt => { const k = rig.keys, g = rig.G, ar = W.arena, near = ar && !ar.ground ? ar.near || 20 : MS.lab.reach(W.eye), sp = (ar ? ar.speed : clamp(near * 1.15, 3.5, 170)) * (k.shift ? 2.4 : 1), c = Math.cos(rig.pitch), f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0), r = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), u = (k.e ? 1 : 0) - (k.q ? 1 : 0), sy = Math.sin(rig.yaw), cy = Math.cos(rig.yaw);
  const to = V(-sy * c * f + cy * r, -Math.sin(rig.pitch) * f + u, -cy * c * f - sy * r); if (ar?.ground) to.set(-sy * f + cy * r, 0, -cy * f - sy * r); if (W.auto) { if (f || r) W.auto = null; else { const p = W.auto.p, d = V(p.x - W.eye.x, 0, p.z - W.eye.z); if (d.length() > W.auto.d) to.copy(d.normalize()); else W.auto = null; } } if (to.lengthSq() > 1) to.normalize(); W.v.lerp(to.multiplyScalar(sp), 1 - Math.exp(-dt * 6)); W.eye.addScaledVector(W.v, dt); W.eye.clamp(ar?.lo || W.lo, ar?.hi || W.hi); if (ar?.ground) W.eye.y = ar.ground; if (ar?.turn) { g.yaw = clamp(g.yaw, -ar.turn, ar.turn); g.pitch = clamp(g.pitch, -ar.tilt, ar.tilt); }
  const q = 1 - Math.exp(-dt * 18); rig.yaw += (g.yaw - rig.yaw) * q; rig.pitch += (g.pitch - rig.pitch) * q; rig.dist = clamp(near, 2.5, 420); W.bob += dt * W.v.length() * .055; const b = calm ? 0 : Math.sin(W.bob) * Math.min(1.1, W.v.length() * .008) * (ar?.ground ? 1 : clamp(near / 120, 0, 1)), j = W.jolt || 0;
  camera.position.copy(W.eye); camera.position.y += b + (Math.random() - .5) * j; camera.position.x += (Math.random() - .5) * j; rig.t.set(W.eye.x - sy * c, W.eye.y + b - Math.sin(rig.pitch), W.eye.z - cy * c); };
W.lo = V(-520, 6, -150); W.hi = V(520, 380, 430);
const aimGo = () => { if (MS.lab.aimed) MS.lab.aimed.go(); };
cv.addEventListener('click', () => { if (!W.on || MS.tour?.on || rig.moved > 6) return; if (document.pointerLockElement === cv) return aimGo(); if (!coarse) try { const p = cv.requestPointerLock(); p?.catch?.(() => {}); } catch {} });
addEventListener('mousemove', e => { if (!W.on || document.pointerLockElement !== cv) return; rig.G.yaw -= clamp(e.movementX, -200, 200) * .0021; rig.G.pitch = clamp(rig.G.pitch + clamp(e.movementY, -200, 200) * .0019, -1.45, 1.45); });
document.querySelectorAll('#stick button').forEach(b => { const k = b.dataset.k, on = e => { e.preventDefault(); rig.keys[k] = 1; }, off = () => rig.keys[k] = 0; b.onpointerdown = on; b.onpointerup = b.onpointerleave = b.onpointercancel = off; b.oncontextmenu = e => e.preventDefault(); });
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('titled')) return; const k = e.key.toLowerCase(); if (k === 'shift') rig.keys.shift = 1; if (e.repeat) return; if (k === 'f') fullClick(); else if (k === 'h') $('h-hide').click(); else if (k === 'm') $('h-snd').click(); else if (k === 'v') $('h-walk').click(); else if (k === 'enter' && W.on && !MS.tour.on && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') aimGo(); else if (k === ' ' && !$('ride').hidden && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('r-play').click(); } });

// ---------- compass ----------
const N = $('compass'), marks = []; H.compass = () => { const L = MS.lab, show = L.root.visible && L.mode !== 'ride' && !L.noTags && innerWidth > 1080 && (W.on || !L.cur); N.hidden = !show; if (!show) return; if (!marks.length) for (const I of L.all) { const d = document.createElement('i'); d.innerHTML = icon(I.id); N.append(d); marks.push([d, L.world(I, I.center)]); }
  for (const [d, p] of marks) { let a = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - rig.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const x = -a / 1.25; d.style.opacity = Math.abs(x) > 1 ? 0 : 1 - Math.abs(x) ** 3; d.style.transform = `translateX(${x * 190}px)`; d.classList.toggle('mid', Math.abs(x) < .09); } };
}
