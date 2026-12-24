// One Play button, one Settings button. Everything else happens in the scene.
{
const {rig, size, lower, draw, plot, HUE, calm} = MS.kit, L = MS.lab, T = MS.tour, S = MS.seat, HUD = MS.hud, A = HUD.audio, R = L.ride, ph = MS.ph, $ = id => document.getElementById(id), body = document.body, syn = globalThis.speechSynthesis;
MS.pep = {seq:'LVNELTEFAK', z:2}; L.setPeptide(MS.pep.seq, 2);

// ---------- the ride: one machine leads into the next, and the last one leads home ----------
let trip = 0; const wait = ms => new Promise(r => setTimeout(r, ms)), veil = on => $('t-fade').classList.toggle('on', on), next = id => S.order[S.order.indexOf(id) + 1];
MS.ride = async (id, went = 1) => { const me = ++trip; veil(true); T.stop(); await wait(went > 1 ? 550 : 80); if (me !== trip) return; R.stop(); L.show(true); const I = L.byId[id]; S.all = went === 5; R.view = 'seat'; R.speed = R.user = 1; $('t-plot').hidden = true;
  R.start(id); R.onSeg = s => { S.tell(I, s); A.tick(300, .5, .05); $('t-plot').hidden = s !== I.path[I.path.length - 1]; };
  R.onEnd = async () => { if (!await S.end(id) || me !== trip) return; next(id) ? MS.ride(next(id), went + 1) : studio(id); }; await wait(120); if (me === trip) veil(false); };
const studio = async from => { const me = ++trip; veil(true); await wait(550); if (me !== trip) return; T.stop(); R.stop(); R.onSeg = R.onEnd = null; L.cur = null; $('t-plot').hidden = true; T.begin(0, from); };
const spectrum = () => { const cv = $('t-plot'), s = R.seg; if (cv.hidden || !s) return; const u = (R.t - s.t0) / s.d, pk = ph.msms(MS.pep.seq, MS.pep.z, 28).peaks.filter(p => p.i > .03), hi = Math.max(...pk.map(p => p.mz)) + 60, race = s.race || s.part === 'detectors', col = {b:HUE.light, a:HUE.light, y:HUE.target, M:HUE.heavy}, name = p => p.type === 'M' ? 'intact' : p.type + p.n, seen = p => !race || u * 1.15 > Math.sqrt(p.mz / hi);
  plot(cv, {x:[80, hi], y:[0, 1.1], xl:'mass over charge (m/z)', nx:2, stems:pk.map(p => ({x:p.mz, y:p.i * (race ? Math.min(1, Math.max(0, (u * 1.15 - Math.sqrt(p.mz / hi)) * 12)) : Math.min(1, u * 1.6)), c:col[p.type], t:p.i > .15 && seen(p) ? name(p) : ''}))}); };

// ---------- settings: opening them pauses everything ----------
const menu = $('menu'), gear = $('set'), flip = (b, on) => b.setAttribute('aria-checked', on);
const sync = () => { flip($('m-voice'), T.voice && T.hasVoice()); $('m-voice').disabled = !T.hasVoice(); flip($('m-music'), A.on); flip($('m-full'), HUD.isFull()); $('m-home').hidden = body.classList.contains('titled'); };
const open = on => { menu.hidden = !on; gear.setAttribute('aria-expanded', on); MS.paused = on && !body.classList.contains('titled'); if (syn) MS.paused ? syn.pause() : syn.resume(); if (R.on && !R.done) R.play = !MS.paused; if (on) { sync(); $('m-voice').disabled ? $('m-music').focus({preventScroll:true}) : $('m-voice').focus({preventScroll:true}); } };
gear.onclick = () => open(menu.hidden); $('m-voice').onclick = () => { S.voice(!T.voice); sync(); }; let mute = false; $('m-music').onclick = () => { mute = A.on; A.on ? A.stop() : A.start(); sync(); }; $('m-full').onclick = async () => { if (!await HUD.full(!HUD.isFull())) HUD.toast('This browser did not allow full screen here.'); sync(); }; $('m-home').onclick = () => { open(false); studio('home'); };
if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('m-full').hidden = true; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, sync);
document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu,#set')) { open(false); e.stopPropagation(); } }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') { open(menu.hidden); gear.focus({preventScroll:true}); } else if (e.key === ' ' && S.on && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); open(menu.hidden); } });
document.addEventListener('visibilitychange', () => { if (S.on && syn) document.hidden ? syn.pause() : MS.paused || syn.resume(); });

// ---------- start ----------
$('play').onclick = () => { if (!mute) A.start(); body.classList.remove('titled'); if (!menu.hidden) open(false); HUD.full(true); $('gl').focus({preventScroll:true}); const id = location.hash.match(/^#seat-?(\w*)/); id ? MS.ride(L.byId[id[1]] ? id[1] : 'orbitrap') : T.begin(); };

// Sound of the Orbitrap: the swing rates of the current fragments, tuned to the music by hud.js.
let cl = null; const chord = () => cl ||= ph.msms(MS.pep.seq, MS.pep.z, 28).peaks.filter(p => p.i > .15).sort((a, b) => b.i - a.i).map(p => [ph.orbF(p.mz), p.i]);
let last = performance.now(), slow = 0, frames = 0, clock = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = MS.paused ? 0 : Math.min(.05, raw);
  if (body.classList.contains('titled') && !calm) { clock += dt; rig.G.yaw = .02 + Math.sin(clock * .11) * .16; }
  L.step(dt); T.step(dt); rig.step(dt); HUD.idle(dt); A.chord(T.on ? T.tones : R.on && R.play && R.seg?.orbit ? chord() : null); spectrum(); draw();
  if (document.visibilityState === 'visible' && raw < .5 && ++frames > 60) { slow = slow * .97 + (raw > .034 ? .03 : 0); if (slow > .75) { slow = 0; frames = 0; lower(); } }
}
addEventListener('resize', size); size();
const boot = () => { L.show(true); L.walk(new THREE.Vector3(0, 148, 300)); HUD.walk.stop(); rig.minD = 100; rig.maxD = 420; rig.put(new THREE.Vector3(8, 112, -10), .02, .09, innerWidth < 860 ? 300 : 330); rig.t.copy(rig.G.t); rig.yaw = .02; rig.pitch = .09; rig.dist = rig.G.dist; MS.kit.camera.fov = 52; $('boot').textContent = 'Best with sound'; $('play').disabled = false; L.step(0); rig.step(0); draw(); requestAnimationFrame(t => { last = t; frame(t); }); };
Promise.race([document.fonts?.ready || 0, wait(1500)]).then(boot);
}
