// The passenger seat: you sit on one amino acid and are carried through a machine. Nothing to do but look and listen.
{
const {V, M, G, rig, halo, camera, clamp, mix, ease, calm, std, HUE} = MS.kit, ph = MS.ph, L = MS.lab, R = L.ride, H = MS.hud, T = MS.tour, $ = id => document.getElementById(id);
const S = MS.seat = {on:false, k:3, order:['orbitrap', 'qtof', 'tripleq', 'iontrap', 'astral'], fov:0, near:.006}, K = .0115;

// ---------- what the guide says, one entry per stretch of the path; {A} is the amino acid you sit on ----------
const FRONT = [
  'Next machine, same start. You leave the needle in a charged droplet, and it dries away around you.',
  'Down the hot metal tube, from the air of the room into the vacuum.',
  'The ion funnel gathers everyone into the centre while pumps take the air away.',
  'The path bends, and only charged molecules can follow it. Neutral ones fly straight on and are lost.'];
const SAY = {
orbitrap:[
  'Welcome aboard. You are sitting on {A}, one amino acid in a short chain called a peptide. Touch another one to change your seat. The water around you is a tiny charged droplet, just sprayed from a needle. It dries, it bursts, and your peptide is left bare, with an electric charge. Now it is an ion.',
  'Now a hot metal tube pulls you in. Behind you is the air of the room. Ahead is vacuum, which means almost no air, so nothing gets in your way. The small blue shapes are air molecules, and there are fewer of them every moment.',
  'This is the ion funnel. Look at the rings around you. Their voltages flip very fast and push charged molecules away from the walls. So everyone is gathered into the middle, while the air is pumped out.',
  'The tunnel bends here. You have a charge, so the electric field steers you round the corner. Molecules without a charge fly straight on and hit a wall.',
  'Four long rods surround you. This is the quadrupole, and it works as a filter. Its electric field pushes and pulls about a million times a second. Your weight fits, so you pass. Watch the others drift out and crash into the metal.',
  'A quick pass through the C-trap, a small waiting room for ions. You will be back here in a moment.',
  'Now the collision cell. It is filled with nitrogen gas, and you are moving fast. Each hit shakes the chain a little more. There, it breaks. The front of the chain floats away, and you stay safely on your own piece.',
  'Back in the C-trap, everything calms down. Thousands of pieces gather in a thin cloud around you, and wait.',
  'High voltage. Hold on.',
  'This is the Orbitrap. Below you is a golden spindle, and you are circling around it. At the same time you swing along it, from end to end and back. Light pieces swing faster, heavy pieces swing slower. The outer shell picks up a tiny current every time you pass. From that rhythm alone, a computer works out what your piece weighs.'],
qtof:[
  'This is the time-of-flight machine. It weighs molecules by racing them. Once again you leave the spray in a droplet, and it dries away around you.',
  'The gas is pumped away. The rods around you hold you on the centre line, while the last gas slows you to a gentle drift.',
  'Here is the quadrupole filter again. Four rods, and a field that lets only one weight through. Look at the others leaving the beam.',
  'The collision cell. Nitrogen strikes the chain, the energy builds up, and it breaks. You stay on your piece.',
  'You float slowly into the starting gate. This is the start line of a race.',
  'And the race is on. Every piece got the same push, so the light ones fly faster and the heavy ones fall behind. You fly up to an electric mirror, which turns you around. You come down, up once more, and reach the detector. The whole flight lasts about sixty millionths of a second. The time you needed tells your weight.'],
tripleq:[...FRONT.slice(0, 2).map((s, i) => i ? s : 'This is the triple quadrupole. It looks for a single known molecule, and counts it. You leave the needle in a droplet, and it dries away.'), FRONT[2], FRONT[3],
  'The first filter. It is set to exactly one weight, and that is yours. Everything else hits the rods.',
  'This cell curves, and it is filled with argon. The hits shake the chain until it breaks. You ride on with your own piece.',
  'A second filter. It lets just one kind of piece through, and yours is the one it wants. Two filters in a row mean that almost nothing gets here by mistake.',
  'The detector. Your piece hits metal and knocks out a few electrons. Those knock out more, and more, until there are about a million. The computer counts one.'],
iontrap:[
  'This is the ion trap. Here everything happens in one place. As always, you begin in a droplet that dries away around you.',
  'Hot gas hurries you through a narrow tube. Then a metal cone lets only the centre of the stream pass.',
  'Eight rods hand you on from one pumping stage to the next. The vacuum gets better all the way.',
  'The gate closes behind you. You are held here by electric fields alone. Helium gas takes away your speed and calms you down. Then every molecule with a different weight is thrown out.',
  'Now the trap plays one extra tone, matched to your own rhythm. You swing a little wider each time and hit the helium harder. The chain breaks, and you stay on your piece.',
  'The voltage rises. The light pieces lose their hold first, then the heavier ones. One after another, they shoot out through a narrow slot to the detector. The moment you leave tells your weight.'],
astral:['This is the Astral, the fastest reader of them all. You leave the needle in a droplet, and it dries away.', FRONT[1], FRONT[2], FRONT[3],
  'The filter opens for only a few thousandths of a second. Then it moves on to the next weight. It does this two hundred times a second.',
  'You wait here for a moment. Meanwhile, in the same machine, an Orbitrap is weighing everybody else.',
  'Two small rooms, one after the other. In the first, gas breaks the chain. In the second, the pieces calm down. The next group is already arriving behind you.',
  'A pulse sends you down into the long track.',
  'This is a race track thirty metres long, folded between two mirrors. Pieces bounce from one to the other about twenty-five times. We have slowed your seat down, so you see only the first few turns. With every pass, the light pieces pull further ahead. One mirror leans very slightly, and that turns everyone gently back towards the detector. In the real machine, all of this takes less than a thousandth of a second.']};
const C = 'Charge', F1 = 'Sort', B1 = 'Break', W1 = 'Weigh', STEP = {orbitrap:[C, '', '', '', F1, '', B1, '', '', W1], qtof:[C, '', F1, B1, '', W1], tripleq:[C, '', '', '', F1, B1, F1, 'Count'], iontrap:[C, '', '', F1, B1, W1], astral:[C, '', '', '', F1, '', B1, '', W1]}; // the same words as in the adventure
const END = {orbitrap:'Your peptide was weighed, and you only had to watch.', astral:'You have now travelled through all five machines. They all do the same three things. They give molecules a charge, they sort them, and they weigh them. Thank you for riding along.'};

// ---------- voice, with the words always on screen ----------
let turn = 0, shine = 0; S.talk = false;
const say = async words => { const me = ++turn; globalThis.speechSynthesis?.cancel(); S.talk = true; H.audio.duck?.(true); await new Promise(r => setTimeout(r, 60)); for (const s of words.match(/[^.!?]+[.!?]+/g) || [words]) { if (me !== turn) return false; T.cap(s.trim(), S.title); await T.speak(s.trim()); while (!R.play && !R.done && me === turn) await new Promise(r => setTimeout(r, 120)); } if (me !== turn) return false; S.talk = false; H.audio.duck?.(false); return true; }; S.title = '';
const hush = () => { turn++; S.talk = false; globalThis.speechSynthesis?.cancel(); H.audio.duck?.(false); };
const secs = w => (w.match(/[^.!?]+[.!?]+/g) || [w]).reduce((a, s) => a + .75 + s.trim().length * .064, 1.2);
S.end = id => say(END[id === 'astral' && !S.all ? '' : id] || 'And that is how this machine weighs a molecule.');

// ---------- the seat itself ----------
const world = new THREE.Group(); world.visible = false; L.root.add(world); let pep = null, saddle = null, key = '', hopT = 0; const hop = V();
const build = () => { const q = MS.pep.seq; if (key === q + S.k) return; if (!pep || !key.startsWith(q)) { if (pep) world.remove(pep); pep = MS.peptide(q, {labels:true}); pep.charge(2); pep.scale.setScalar(K); world.add(pep); } key = q + S.k; if (saddle) saddle.parent?.remove(saddle); saddle = new THREE.Mesh(new THREE.TorusGeometry(4.4, .16, 10, 64).rotateX(Math.PI / 2), M.gold); saddle.position.copy(pep.residues[S.k].at.CA); pep.residues[S.k].add(saddle); };
S.name = () => ph.NAMES[MS.pep.seq[S.k]]; S.pick = k => { if (k === S.k || sep) return; hop.copy(pep.position); S.k = clamp(k, 0, MS.pep.seq.length - 1); build(); hopT = 1; H.audio.tick(587 + k * 40, .8, .03); };

// water droplet and gas molecules, as many as the pressure around you suggests
const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({color:'#8fdde0', roughness:.03, metalness:0, transparent:true, opacity:.2, clearcoat:1, side:THREE.DoubleSide, depthWrite:false})); const dots = Array.from({length:34}, (_, i) => { const y = 1 - 2 * (i + .5) / 34, a = i * 2.4, r = Math.sqrt(1 - y * y), h = halo('#ffd9a0', .05, 1.1); h.u = V(r * Math.cos(a), y, r * Math.sin(a)); world.add(h); return h; }); world.add(drop);
const NG = 110, DENS = {source:110, tube:80, capillary:80, funnel:46, qjet:34, guide:14, icd:6, irm:52, cell:52, processor:52, ctrap:12, trap:26}, gas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), std('#86aef0', 0, .4, {emissive:'#3f69c8', emissiveIntensity:.45}), NG * 2), mol = Array.from({length:NG}, () => ({p:V(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1), v:V(Math.random() - .5, Math.random() - .5, Math.random() - .5), a:Math.random() * 6})), O = new THREE.Object3D(), ax = V(); gas.frustumCulled = false; world.add(gas);
const flash = halo('#ffb27a', .2, 0); world.add(flash); let glow = 0, nextHit = 0, dens = 0;

// ---------- where the seat points ----------
// The heading comes from the smooth centre line of the path, never from the fast wobble around it.
const still = {trap:1, irm:1, ctrap:1, detectors:1, pusher:1, detector:1}, LOOK = {source:[.15, .08], funnel:[0, .02], quad:[.08, .06], q1:[.08, .06], orbi:[.5, .42], liner:[.12, .02], mirrors:[.12, 0], trap:[.1, .02], detectors:[.1, 0], ctrap:[.2, .08], detector:[.1, 0]};
const rider = {sp:1, ph:.7, ph2:2.1, amp:.14, die:9, ride:true, v:1, k:1, fk:.5}, calmRider = {...rider, amp:0}, a = V(), b = V(), d = V(), pos = V(), F = V(1, 0, 0), U = V(0, 1, 0), Z = V(), mat = new THREE.Matrix4(), rotY = new THREE.Vector3(0, 1, 0); let el = 0, az = 0, lookY = 0, lookP = 0, cueY = 0, cueP = 0, free = 0, gy = 0, gp = 0, fresh = true, sep = 0, clock = 0, was = null, slide = 0; const off = V(), old = V(), q0 = new THREE.Quaternion();
const near = (x, y, r) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * r, TURN = .6; // the seat never turns faster than this, in radians a second
S.frame = (I, s, dt) => { // called by the ride once the time on the path is known
  if (!S.on) S.enter(); clock += dt; const u = clamp((R.t - s.t0) / s.d, 0, 1); rider.v = calmRider.v = s.part === 'mirrors' ? .16 : 1; // a slower seat on the mirror track, so the turns stay gentle
   s.pos(u, rider, a, I.clock); pos.copy(L.world(I, a)); if (fresh || was?.I !== I) slide = 0; else if (was.s !== s) { off.copy(old).sub(pos); slide = off.length() > .15 ? 1 : 0; } was = {I, s}; slide = Math.max(0, slide - dt / 2.6); world.position.copy(pos).addScaledVector(off, slide ? ease(slide) : 0); old.copy(world.position);
  const el0 = el, az0 = az, cap = fresh ? 9 : TURN * dt, r = fresh ? 1 : 1 - Math.exp(-dt * 2.4), rot = I.group.rotation.y;
  if (s.orbit) { const c = V(...s.end); U.copy(a).sub(c); U.x = 0; U.normalize(); F.set(.25, -U.z, U.y); F.normalize(); }
  else { if (!still[s.part]) { s.pos(Math.max(0, Math.min(.94, u) - .02), calmRider, a, I.clock); s.pos(Math.min(1, Math.min(.94, u) + .04), calmRider, b, I.clock); d.copy(b).sub(a); if (d.lengthSq() > 1e-7) { if (I.id === 'tripleq' && Math.hypot(d.x, d.z) > Math.abs(d.y)) az = near(az, Math.atan2(-d.z, d.x), r); el = mix(el, clamp(Math.atan2(d.y, Math.max(.0001, Math.hypot(d.x, d.z))), -1.45, 1.45) * (s.part !== 'mirrors' ? 1 : calm ? 0 : .3), s.part === 'mirrors' ? r * .7 : r); } } else el = mix(el, s.part === 'detectors' && u > .33 ? -1.15 : 0, r); if (I.id !== 'tripleq') az = 0; else az = az0 + clamp(az - az0, -cap, cap); el = el0 + clamp(el - el0, -cap, cap); F.set(Math.cos(el), Math.sin(el), 0).applyAxisAngle(rotY, az); U.set(-Math.sin(el), Math.cos(el), 0).applyAxisAngle(rotY, az); }
  F.applyAxisAngle(rotY, rot); U.applyAxisAngle(rotY, rot); Z.crossVectors(F, U);
  mat.makeBasis(F, U, Z); const want = O.quaternion.setFromRotationMatrix(mat); if (fresh) world.quaternion.copy(want); else { q0.copy(world.quaternion).slerp(want, 1 - Math.exp(-dt * (s.orbit ? 9 : 5))); world.quaternion.rotateTowards(q0, dt * (s.orbit ? 1.1 : .75)); }
  // the chain, and the break in the collision cell
  const n = pep.residues.length, cut = I.path.find(q => q.frag), since = R.t - cut.t0 - cut.d * cut.frag, bond = S.k + 2 < n ? S.k + 2 : S.k; if (since > 0) { if (!sep) { glow = 1.6; H.audio.tick(196, 1.2, .06, 90); } sep = Math.min(90, (since > cut.d ? 90 : sep) + dt * (R.play ? 7 : 0) + .01); pep.split(bond, sep); pep.residues.forEach((q, i) => q.visible = (i < bond) === (S.k < bond) || sep < 85); pep.links.forEach((q, i) => q.visible = i + 1 !== bond && ((i + 1 < bond) === (S.k < bond) || sep < 85)); } else if (sep || fresh) { sep = 0; pep.whole(); pep.residues.forEach(q => q.visible = true); }
  const seat = pep.residues[S.k], shake = calm ? 0 : glow * .004; pep.position.copy(seat.at.CA).add(seat.position).multiplyScalar(-K); if (hopT > 0) { hopT = Math.max(0, hopT - dt / 1.1); pep.position.lerp(hop, ease(hopT)); } pep.position.x += (Math.random() - .5) * shake; pep.position.y += (Math.random() - .5) * shake - .004 * Math.sin(clock * 1.3);
  // other ions shrink away before they can fly into your face
  { const h = I.flow.heads.instanceMatrix, m = h.array; s.pos(u, rider, a, I.clock); for (let i = 0; i < I.flow.n; i++) { const o = i * 16, q = Math.hypot(m[o + 12] - a.x, m[o + 13] - a.y, m[o + 14] - a.z), f = clamp((q - .13) / .3, 0, 1); if (f < 1) { m[o] *= f; m[o + 5] *= f; m[o + 10] *= f; } } h.needsUpdate = true; }
  // droplet
  const wet = s.part === 'source' && u < .78; drop.visible = wet; dots.forEach(h => h.visible = wet); if (wet) { const R0 = mix(.42, .17, ease(u / .78)), w = 1 + .05 * Math.sin(clock * 9) * u; drop.scale.set(R0 * w, R0 / w, R0); dots.forEach(h => h.position.copy(h.u).multiplyScalar(R0)); S.wet = true; } else if (S.wet) { S.wet = false; if (s.part === 'source') { glow = 1.2; H.audio.tick(740, .9, .04); } }
  // gas streams past; in the cell some of it strikes the chain
  dens = mix(dens, DENS[s.part] || 0, 1 - Math.exp(-dt * 1.4)); const heavy = I.id === 'tripleq' && s.part === 'cell' || s.part === 'trap', hits = cut === s && since < 0 || cut === s && u < cut.frag + .1, wind = {source:.12, tube:.9, capillary:.9, funnel:.35, cell:.8, irm:.8, processor:.8}[s.part] || .2; let c = 0; for (let i = 0; i < NG; i++) { const m = mol[i], on = i < dens, g = R.play ? dt : 0; m.p.x -= g * wind; m.p.addScaledVector(m.v, g * .25); m.a += g * 3; for (const k of ['x', 'y', 'z']) { if (m.p[k] < -1) m.p[k] += 2; if (m.p[k] > 1) m.p[k] -= 2; } const close = Math.hypot(m.p.y - .03, m.p.z) < .07 && Math.abs(m.p.x) < .2, q = on && !close ? heavy ? .013 : .0105 : 0; ax.set(Math.cos(m.a), Math.sin(m.a), Math.sin(m.a * .7)).normalize().multiplyScalar(heavy ? 0 : .0085); for (const e of [1, -1]) { O.position.copy(m.p).addScaledVector(ax, e); O.quaternion.identity(); O.scale.setScalar(e < 0 && heavy ? 0 : q); O.updateMatrix(); gas.setMatrixAt(c++, O.matrix); } } gas.instanceMatrix.needsUpdate = true;
  if (hits && R.play && (nextHit -= dt) < 0) { nextHit = .55; glow = Math.max(glow, .8); flash.position.set(.05 + Math.random() * .12, -.01, (Math.random() - .5) * .05); H.audio.tick(150 + Math.random() * 40, .2, .02, 110); } glow *= Math.exp(-dt * 3.2); flash.material.opacity = 1; flash.material.color.set('#ffb27a').multiplyScalar(glow); flash.scale.setScalar(.1 + glow * .16);
  // pace: each stretch lasts as long as its narration, and waits for the voice if that is slower
  const base = s.orbit ? .17 : s.d / (S.need || s.d); if (s.orbit && R.play && !S.talk && u > .3 && !R.done) R.t = R.to; const left = s.t0 + s.d - R.t; R.speed = (R.user || 1) * (S.talk && (R.user || 1) <= 1 ? Math.min(base, left / 1.6) : base); const [cy, cp] = I.id === 'tripleq' && s.part === 'cell' ? [-.2, .06] : LOOK[s.part] || [0, .05]; cueY = mix(cueY, cy, 1 - Math.exp(-dt * .9)); cueP = mix(cueP, cp, 1 - Math.exp(-dt * .9)); fresh = false;
};
const at = V(), gl = $('gl'); let mx = -99, my = -99, over = -1; // the residue under the pointer
const under = () => { if (sep) return -1; let best = -1, bd = 1e9; pep.residues.forEach((q, i) => { if (i === S.k) return; at.copy(q.mid); q.localToWorld(at); const dist = camera.position.distanceTo(at); at.project(camera); if (at.z > 1) return; const d = Math.hypot((at.x + 1) / 2 * innerWidth - mx, (1 - at.y) / 2 * innerHeight - my), r = clamp(.03 / dist * innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360), 22, 90); if (d < r && d < bd) { bd = d; best = i; } }); return best; };
gl.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }); gl.addEventListener('pointerup', e => { if (!S.on || rig.moved > 7) return; mx = e.clientX; my = e.clientY; const k = under(); if (k >= 0) S.pick(k); });
S.step = dt => { // camera
  over = under(); document.body.classList.toggle('hot', over >= 0);
  const g = rig.G, k = rig.keys, kx = (k.a || k.arrowleft ? 1 : 0) - (k.d || k.arrowright ? 1 : 0), ky = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0); g.yaw += kx * dt * 1.6; g.pitch = clamp(g.pitch + ky * dt * 1.2, -1.3, 1.3); if (Math.abs(g.yaw - gy) + Math.abs(g.pitch - gp) > .0005) free = 6; else if ((free -= dt) < 0) { const e = Math.exp(-dt * .8); g.yaw = Math.atan2(Math.sin(g.yaw), Math.cos(g.yaw)) * e; g.pitch *= e; } gy = g.yaw; gp = g.pitch;
  const q = 1 - Math.exp(-dt * 9); lookY += (g.yaw - lookY) * q; lookP += (g.pitch - lookP) * q; rig.dist = {liner:16, mirrors:46, detectors:9, detector:9}[R.seg?.part] || 6; S.fov = clamp(Math.atan(.6 / camera.aspect) * 360 / Math.PI - 64, 0, 30) + 6;
  const y = lookY + cueY * Math.max(0, 1 - Math.abs(lookY)), p = clamp(lookP + cueP + .24, -1.45, 1.45); F.set(1, 0, 0).applyQuaternion(world.quaternion); U.set(0, 1, 0).applyQuaternion(world.quaternion); Z.set(0, 0, 1).applyQuaternion(world.quaternion);
  camera.position.copy(world.position).addScaledVector(U, .078).addScaledVector(F, -.05); d.copy(F).multiplyScalar(Math.cos(y) * Math.cos(p)).addScaledVector(Z, -Math.sin(y) * Math.cos(p)).addScaledVector(U, -Math.sin(p)); camera.up.copy(U); rig.t.copy(camera.position).add(d);
  const l = MS.kit.lamps[0]; l.position.copy(camera.position).addScaledVector(U, .5).addScaledVector(F, -.4); l.intensity = R.seg?.race || R.seg?.part === 'detectors' ? .2 : .55; l.distance = 90; M.gold.emissive.set('#8a5a14'); shine = mix(shine, R.seg?.orbit ? .55 : 0, 1 - Math.exp(-dt * 2)); M.gold.emissiveIntensity = shine; };
S.enter = () => { if (S.on) return; S.k = clamp(S.k, 0, MS.pep.seq.length - 1); S.on = true; fresh = true; el = az = lookY = lookP = cueY = cueP = sep = glow = 0; build(); world.visible = true; rig.tw = null; rig.G.yaw = rig.G.pitch = gy = gp = 0; rig.fp = S; if (L.pep) L.pep.g.visible = false; };
S.leave = () => { if (!S.on) return; S.on = false; hush(); M.gold.emissiveIntensity = shine = 0; world.visible = false; rig.fp = null; camera.up.set(0, 1, 0); const r = L.cur ? L.cur.rot : 0; rig.t.copy(world.position); rig.G.t.copy(world.position); rig.dist = rig.G.dist = 5; rig.yaw = rig.G.yaw = r + .4; rig.pitch = rig.G.pitch = .3; if (L.pep) L.pep.g.visible = R.on; R.speed = R.user || 1; document.body.classList.remove('hot'); };
S.tell = (I, s) => { const st = STEP[I.id][I.path.indexOf(s)]; S.title = st ? `${st}: ${s.name}` : s.name; const w = (SAY[I.id][I.path.indexOf(s)] || s.text).replace('{A}', S.name()); S.need = Math.max(secs(w), s.part === 'mirrors' ? 46 : s.orbit ? 34 : 0); say(w); };
S.voice = on => { T.voice = on; try { localStorage.setItem('ride-voice', on ? 'on' : 'off'); } catch {} if (!on) globalThis.speechSynthesis?.cancel(); };
}
