// The hall, instrument placement, free exploration and the ion ride.
{
const {V, M, G, Bin, root, rig, text, halo, Swarm, HUE, clamp, mix, ease, calm, plot} = MS.kit, ph = MS.ph;
const lab = root('lab'), $ = id => document.getElementById(id);
const L = MS.lab = {root:lab, all:MS.makeInstruments(), cur:null, sel:null, clock:0, mode:'home'};

{ // hall
  const b = new Bin(); b.add(new THREE.CircleGeometry(1500, 72).rotateX(-Math.PI / 2), M.floor); b.bake(lab);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(980, 980, 560, 72, 1, true, 0, Math.PI * 2), M.wall.clone()); wall.material.side = THREE.BackSide; wall.position.set(0, 280, 300); lab.add(wall);
  const f = new Bin(); for (let k = -16; k <= 16; k++) { const a = k * .085; f.add(G.box(9, 420, 26), M.char, Math.sin(a) * 955, 210, 300 - Math.cos(a) * 955, 0, 0, 0); if (k % 4 === 0) f.add(G.box(3, 330, 2), M.glow, Math.sin(a + .042) * 950, 190, 300 - Math.cos(a + .042) * 950); }
  for (const z of [-150, 120]) for (const x of [-330, 0, 330]) { f.add(G.box(250, 5, 26), M.char, x, 402, z); f.add(G.box(240, 1.5, 18), M.glow, x, 398.5, z); } f.bake(lab);
}
const shade = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(0,8,10,.85)'); g.addColorStop(.55, 'rgba(0,8,10,.5)'); g.addColorStop(1, 'rgba(0,8,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false}); })();
{ // instruments on an arc, each with a liquid chromatograph feeding its needle
  const order = ['iontrap', 'tripleq', 'orbitrap', 'qtof', 'astral'], byId = Object.fromEntries(L.all.map(i => [i.id, i])); L.byId = byId;
  let x = 0; const at = {}; for (const id of order) { const b = byId[id].box, w = b.x1 - b.x0; x += 62; at[id] = x + w / 2; x += w + 26; } const mid = at.orbitrap, RAD = 640;
  for (const id of order) { const I = byId[id], a = (at[id] - mid) / RAD, g = I.group; g.rotation.y = -a; const c = V(Math.sin(a) * RAD, 0, RAD - Math.cos(a) * RAD - 60); I.rot = -a;
    g.position.copy(c); g.position.y = I.lift; g.position.add(V(-I.center.x, 0, 0).applyAxisAngle(V(0, 1, 0), -a)); lab.add(g);
    const fl = -I.lift + .4, s = new THREE.Mesh(new THREE.PlaneGeometry((I.box.x1 - I.box.x0) * 1.7, 110), shade); s.rotation.x = -Math.PI / 2; s.position.set(I.center.x, fl, I.center.z); g.add(s);
    const b = new Bin(), X = -48, y0 = -I.lift; b.add(G.slab(40, 6, 44, 2), M.white, X, y0 + 70, 0); for (const u of [-1, 1]) b.add(G.slab(3, 66, 38, 1), M.char, X + u * 16, y0 + 34, 0);
    for (let k = 0; k < 4; k++) { b.add(G.slab(34, 15, 38, 1.6), k % 2 ? M.char : M.white, X, y0 + 81 + k * 15.6, 0); const y = y0 + 81 + k * 15.6; b.add(G.box(9, .5, .4), k === 2 ? M.red : M.glow, X - 9, y + 4.4, 19.05); b.add(G.box(29, .25, .3), M.rubber, X, y - 3.2, 19.05); if (k === 1) { b.add(G.box(11, 6.4, .5), M.rubber, X + 8, y + 1.4, 19); for (let j = 0; j < 16; j++) { const h = .3 + 3.6 * Math.exp(-((j - 5) ** 2) / 2) + 2.2 * Math.exp(-((j - 11) ** 2) / 3); b.add(G.box(.42, h, .15), M.led, X + 3.4 + j * .6, y - 1 + h / 2, 19.35); } } else for (let j = 0; j < 7; j++) b.add(G.box(.5, 4.6, .3), M.rubber, X + 5 + j * 1.5, y + 1.6, 19.05); if (k === 3) for (const u of [-6, 0, 6]) { b.add(G.rod(1, 1.6).rotateY(Math.PI / 2), M.brushed, X + u - 4, y - 5.2, 19.4); } }
    for (let k = 0; k < 4; k++) { const bx = X - 12 + k * 8, by = y0 + 137; b.add(new THREE.CylinderGeometry(3.1, 3.1, 13, 24), M.glass, bx, by + 6.5, 4); b.add(new THREE.CylinderGeometry(2.8, 2.8, 8, 24), k % 2 ? M.ceramic : M.peek, bx, by + 4.5, 4); b.add(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 16), M.dark, bx, by + 14, 4); }
    b.add(G.tube([V(X + 17, y0 + 100, 10), V(X + 28, y0 + 96, 14), V(-12, 9, 6), V(-6.4, 5, 0)], .28, 40), M.peek); b.bake(g);
    I.flow = MS.flow(I); g.add(I.flow.group); I.clock = 40; }
}
{ // slow dust in the light, so the empty air has depth
  const n = 700, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - .5) * 1000; a[i * 3 + 1] = 15 + Math.random() * 330; a[i * 3 + 2] = -150 + Math.random() * 480; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32);
  L.dust = new THREE.Points(g, new THREE.PointsMaterial({size:1.5, map:new THREE.CanvasTexture(c), color:'#d9efe6', transparent:true, opacity:.34, depthWrite:false, blending:THREE.AdditiveBlending})); L.dust.frustumCulled = false; lab.add(L.dust);
}
lab.updateMatrixWorld(true);
const world = (I, v) => I.group.localToWorld(v.clone());
L.world = world;

const light = (k, I, power = 1) => { const l = MS.kit.lamps[k]; if (!I) { l.intensity = 0; return; } const b = I.box; l.position.copy(world(I, V((b.x0 + b.x1) / 2, b.y1 - 6, b.z1 + 8))); l.intensity = 1.05 * power; l.distance = 210; };
L.reach = e => { let best = 1e9; const q = V(); L.near = null; for (const I of L.all) { q.copy(e); I.group.worldToLocal(q); const b = I.box, d = Math.hypot(Math.max(b.x0 - q.x, 0, q.x - b.x1), Math.max(b.y0 - q.y, 0, q.y - b.y1), Math.max(-14 - q.z, 0, q.z - 14)), d2 = d > 0 ? d + 6 : Math.min(...I.parts.map(p => p.at.distanceTo(q))); if (d2 < best) { best = d2; L.near = d < 95 ? I : null; } }
  if (L.near && L.near !== L.lit) { L.lit = L.near; light(0, L.near); const b = L.near.box, c = world(L.near, V((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0)); MS.kit.aim(c.x, c.y, c.z, Math.max(b.x1 - b.x0, b.y1 - b.y0) * .9); } return best; };
L.walk = eye => { L.cur = null; L.sel = null; L.lit = null; L.mode = 'home'; solo(null); rig.bound = null; rig.floor = undefined; rig.drift = 0; for (const i of L.all) i.casing.visible = true; MS.kit.aim(0, 60, 0, 430); light(0, L.byId.orbitrap, 1.2); MS.hud.walk.start(eye); };
L.show = on => { lab.visible = on; rig.haze = on; if (!on) { MS.kit.lamps.forEach(l => l.intensity = 0); } else if (L.cur) light(0, L.cur); };
L.home = secs => { L.cur = null; L.sel = null; L.mode = 'home'; rig.lock = false; rig.minD = 40; rig.maxD = 900; rig.floor = 20; rig.bound = new THREE.Box3(V(-420, 20, -120), V(420, 240, 260)); rig.drift = 0; MS.kit.aim(0, 60, 0, 430); light(0, L.byId.orbitrap, 1.2); solo(null); L.all.forEach(i => { i.group.visible = true; i.casing.visible = true; });
  rig.go({t:V(6, 92, -48), yaw:.34, pitch:.075, dist:innerWidth < 860 ? 150 : 206}, secs); };
function solo(I, part) { for (const i of L.all) for (const p of i.parts) p.group.visible = !part || i !== I || p.id === part.id; }
L.solo = on => solo(L.cur, on ? L.sel : null);
L.open = (id, secs = 2.4) => { const I = L.byId[id]; L.cur = I; L.sel = null; L.mode = 'explore'; solo(null); rig.lock = false; rig.minD = 1.4; rig.maxD = 420; rig.floor = undefined; const b = I.box, c = world(I, V((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0)); I.casing.visible = true; light(0, I); MS.kit.aim(c.x, c.y, c.z, Math.max(b.x1 - b.x0, b.y1 - b.y0) * .8); const r = V(1, 1, 1).multiplyScalar(90); rig.bound = new THREE.Box3(c.clone().sub(r), c.clone().add(r));
  rig.go({t:c, yaw:I.rot + (id === 'tripleq' ? -.12 : .22), pitch:id === 'tripleq' ? .2 : .12, dist:(id === 'tripleq' ? 1.32 : 1) * Math.max((b.x1 - b.x0) * .92, (b.y1 - b.y0) * 1.42)}, secs); };
L.pick = (i, secs = 1.8) => { const I = L.cur, p = I.parts[i]; L.sel = p; L.mode = 'explore'; solo(null); rig.lock = false; const v = p.view, t = p.at.clone(); t.y -= Math.min(1.6, v.dist * .08); L.see(I, p); rig.go({t:world(I, t), yaw:I.rot + v.yaw, pitch:v.pitch, dist:v.dist}, secs); };

// ---------- ride ----------
const R = L.ride = {on:false, t:0, play:true, speed:1, view:'seat', user:1, seg:null, from:0, to:1e9, loop:false};
let pep = null, tail = null, bond = 4, prevPos = V(), head = V(1, 0, 0);
L.setPeptide = (seq, z) => { if (pep) lab.remove(pep.g); const g = MS.peptide(seq); g.charge(z); const s = .36 / Math.max(26, g.span); g.scale.setScalar(s); const w = new THREE.Group(); w.add(g); w.add(halo(HUE.target, .5, .26)); w.visible = false; lab.add(w); pep = {g:w, m:g, seq, z}; const f = ph.msms(seq, z, 28).peaks.filter(p => p.type === 'y').sort((a, b) => b.i - a.i)[0]; bond = f ? f.bond : 1; L.pep = pep; L.bond = bond; };
R.start = (id, from = 0, to = 1e9, o = {}) => { const I = L.byId[id]; if (L.cur !== I) L.open(id, 0); L.mode = 'ride'; Object.assign(R, {on:true, t:from, from, to:Math.min(to, I.T), play:true, seg:null, loop:false, done:false, view:R.view, ...o}); rig.lock = true; rig.bound = null; rig.minD = .5; rig.maxD = 60; rig.floor = undefined; solo(null); pep.g.visible = true; tail = null; prevPos.set(0, 0, 0); R.fresh = true; };
R.stop = () => { MS.seat?.leave(); R.on = false; rig.lock = false; if (pep) pep.g.visible = false; };
const me = {sp:1, ph:.7, ph2:2.1, amp:.45, die:9, ride:true, v:1, k:1, fk:.5};
R.step = dt => {
  const oy = rig.G.yaw, op = rig.G.pitch;
  const I = L.cur, F = I.flow; if (R.play) { R.t += dt * R.speed; if (R.t >= R.to) { if (R.loop) R.t = R.from; else { R.t = R.to - .001; R.play = false; if (!R.done) { R.done = true; R.onEnd?.(); } } } }
  const p = V(), r = F.at(R.t, me, p, I.clock), s = r.s; p.copy(world(I, p));
  if (s !== R.seg) { R.seg = s; s.bore ??= {funnel:2, guide:1, quad:1, q1:1, q3:1, qjet:1, irm:1, processor:1, icd:1, cell:1}[s.part] || (s.part === 'trap' ? 2 : 0); if (s.part === 'irm') s.bore = 2; const c = s.cam, big = R.view === 'wide' ? (s.race ? 2.4 : 2.6) : s.race ? (I.id === 'astral' ? 1.1 : 2.3) : .55; rig.G.dist = c.dist * big; if (!R.fresh) { rig.G.yaw = rig.yaw + ((I.rot + c.yaw - rig.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; } else rig.G.yaw = rig.yaw = I.rot + c.yaw; rig.G.pitch = c.pitch; if (R.fresh) { rig.dist = rig.G.dist * 3; rig.pitch = c.pitch; } R.onSeg?.(s); }
  if (R.view === 'seat') { prevPos.copy(p); R.fresh = false; if (MS.seat.on) { rig.G.yaw = oy; rig.G.pitch = op; } MS.seat.frame(I, s, dt); return; }
  const d = p.clone().sub(prevPos); if (!R.fresh && d.lengthSq() > 1e-9) head.lerp(d.normalize(), 1 - Math.exp(-dt * 5)); prevPos.copy(p);
  pep.g.position.copy(p); const m = pep.m; m.rotation.x += dt * .7; m.rotation.z = Math.sin(R.t * .6) * .5; m.rotation.y += dt * .35;
  const cut = I.path.find(q => q.frag), ct = cut.t0 + cut.d * cut.frag, since = R.t - ct; // break the backbone in the cell
  if (since > 0) { const e = Math.min(since * 5, 60); m.split(bond, e); m.residues.forEach((q, i) => q.visible = i >= bond || since < 2.2); m.links.forEach((q, i) => { if (i + 1 < bond) q.visible = since < 2.2; }); if (since > 2.2) { const c = V(); let n = 0; m.residues.forEach((q, i) => { if (i >= bond) { c.add(q.mid).add(q.position); n++; } }); m.position.copy(c.multiplyScalar(-m.scale.x / n)).applyEuler(m.rotation); } }
  else { m.whole(); m.residues.forEach(q => q.visible = true); m.position.set(0, 0, 0); const hit = clamp(1 + since / 1.2, 0, 1); if (s === cut || hit > .2) m.position.set((Math.random() - .5) * .03 * hit, (Math.random() - .5) * .03 * hit, 0); }
  const T = p.clone(); if (s.end && R.view !== 'eye') T.lerp(world(I, V(...s.end)), R.view === 'wide' ? 1 : innerWidth > 860 ? .75 : .45);
  if (R.view === 'eye') { m.visible = false; const h = head; rig.G.yaw = rig.yaw + ((Math.atan2(-h.x, -h.z) - rig.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; rig.G.pitch = -Math.asin(clamp(h.y, -.98, .98)) * .9 + .04; rig.G.dist = .5; rig.lastEye = 1; } else { m.visible = true; if (rig.lastEye) { rig.lastEye = 0; rig.G.dist = s.cam.dist * .55; rig.G.pitch = s.cam.pitch; } }
  if (R.view === 'chase' && s.bore) { const h = s.bore === 2 ? V(1, 0, 0).applyAxisAngle(V(0, 1, 0), I.rot) : head; const y = Math.atan2(-h.x, -h.z) + .13; rig.G.yaw = rig.yaw + ((y - rig.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; rig.G.pitch = -Math.asin(clamp(h.y, -.98, .98)) + .1; rig.G.dist = s.part === 'funnel' ? 2 : 1.55; if (s.part === 'funnel') { const a = V(); s.pos(clamp((R.t - s.t0) / s.d, 0, 1), {...me, amp:0}, a, I.clock); T.lerp(world(I, a), .8); } if (R.fresh) { rig.yaw = rig.G.yaw; } }
  rig.G.t.copy(T); if (R.fresh) { rig.t.copy(T); R.fresh = false; }
};
R.go = t => { R.t = clamp(t, R.from, R.to - .01); R.done = false; };

// ---------- per frame ----------
L.step = dt => {
  if (!lab.visible) return; const flowing = L.cur ? [L.cur] : ['orbitrap', 'qtof', 'astral', 'tripleq'].map(i => L.byId[i]);
  L.dust.position.y = Math.sin(performance.now() / 9000) * 6; L.dust.visible = !L.cur; if (rig.fp && L.near && !flowing.includes(L.near)) flowing.push(L.near); for (const I of L.all) { const on = flowing.includes(I); I.flow.group.visible = on; if (!on) continue; const k = L.mode === 'ride' ? (R.play ? R.speed : 0) : calm ? .25 : .8; I.clock += dt * k; const near = L.cur ? rig.dist : rig.dist * 1.1; I.flow.tick(I.clock, L.mode === 'ride' ? .5 : clamp(near / 26, .75, 9)); }
  if (R.on) R.step(dt);
};

// ---------- icon markers pinned to instruments and parts ----------
const tagBox = $('tags'), icon = MS.hud.icon; let tags = [], sig = ''; L.seen = new Set(); try { L.seen = new Set(JSON.parse(localStorage.getItem('ride-seen') || '[]')); } catch {}
L.see = (I, p) => { const k = I.id + '/' + p.id; if (L.seen.has(k)) return; L.seen.add(k); try { localStorage.setItem('ride-seen', JSON.stringify([...L.seen])); } catch {} sig = ''; };
L.found = I => I.parts.filter(p => L.seen.has(I.id + '/' + p.id)).length;
L.tags = () => {
  const fp = !!rig.fp, I = fp ? L.near : L.cur, want = L.mode === 'ride' || !lab.visible || L.noTags ? '' : (I ? I.id : 'home') + fp;
  if (want !== sig) { sig = want; tagBox.textContent = ''; const all = L.all.map(i => ({I:i, v:world(i, V(i.center.x, i.box.y1 + 7, 0)), n:i.name, s:i.tag, ic:i.id, big:1, go:() => location.hash = i.id}));
    tags = !want ? [] : (I ? [...I.parts.map(p => ({p, v:world(I, p.at), n:p.name, ic:p.id, old:L.seen.has(I.id + '/' + p.id), go:() => MS.goPart(I, I.parts.indexOf(p))})), ...(fp ? all.filter(t => t.I !== I) : [])] : all).map(t => { const b = document.createElement('button'); b.innerHTML = `<i>${icon(t.ic)}</i><span><b></b><small></small></span>`; b.querySelector('b').textContent = t.n; b.setAttribute('aria-label', t.n); b.className = (t.big ? 'big' : '') + (t.old ? ' old' : ''); b.onclick = t.go; b.tabIndex = -1; tagBox.append(b); return {...t, b, sm:b.querySelector('small')}; }); }
  const used = [], c = MS.kit.camera, q = V(), blocks = document.body.classList.contains('clean') ? [] : MS.blocks || [], W = innerWidth, H = innerHeight; let best = null, bd = 95;
  for (const t of tags) { q.copy(t.v).project(c); t.x = (q.x + 1) / 2 * W; t.y = (1 - q.y) / 2 * H; t.z = q.z; t.d = c.position.distanceTo(t.v); if (fp && q.z < 1) { const d = Math.hypot(t.x - W / 2, t.y - H / 2 - (t.big ? 60 : 0)); if (d < bd && t.d < 700) { bd = d; best = t; } } }
  L.aimed = best;
  for (const t of [...tags].sort((a, b) => (b.p === L.sel && !!L.sel) - (a.p === L.sel && !!L.sel) || (b === best) - (a === best) || a.d - b.d)) { const h = 46, w = t.big ? Math.max(46, W < 700 ? 46 : 190) : 46, X = t.x - 23; let ok = t.z < 1 && t.x > 14 && t.x < W - 14 && t.y > 30 && t.y < H - 10, top = t.y - h - (t.big ? 34 : 26), n = 0; if (top < 66 && t.y > 100) top = 66;
    while (ok && n < 6 && used.some(u => X < u[0] + u[2] + 5 && X + w + 5 > u[0] && top < u[1] + h + 5 && top + h + 5 > u[1])) { top -= 26; n++; } if (n === 6 || top < 62 || blocks.some(k => X < k.right && X + 46 > k.left && top < k.bottom && top + h > k.top)) ok = false;
    t.b.style.display = ok ? '' : 'none'; if (!ok) continue; used.push([X, top, w]); const s = t.big ? 1 : clamp(1.15 - t.d / 900, .8, 1); t.b.style.transform = `translate(${X.toFixed(1)}px,${top.toFixed(1)}px) scale(${s.toFixed(2)})`; t.b.style.setProperty('--stem', Math.max(4, t.y - top - h) + 'px'); t.b.classList.toggle('aim', t === best); t.b.classList.toggle('left', t.x > W - 250); if (t.p) t.b.setAttribute('aria-pressed', t.p === L.sel);
    if (t.big) { const m = fp ? `${Math.max(1, Math.round(t.d / 100))} m` : t.s; if (t.m !== m) t.sm.textContent = t.m = m; } }
};
}
