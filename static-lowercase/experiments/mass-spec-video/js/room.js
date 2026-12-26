// The studio: a calm wooden room with plants, a garden outside and the five machines as part of the furniture.
{
const {V, M, G, Bin, std, clamp, mix, halo} = MS.kit, ph = MS.ph, PI = Math.PI;
const r = ph.rnd(41), rr = (a, b) => a + r() * (b - a), pick = l => l[r() * l.length | 0];
const sway = {value:0};

// ---------- leaves: shaped, creased and bent, drawn as instances ----------
const blade = (len, wid, bend, fold, shape, n = 8) => { const p = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, w = wid * shape(t), y = len * (t - bend * t * t * .35), z = len * bend * t * t; for (const k of [-1, 0, 1]) p.push(k * w, y, z + Math.abs(k) * w * fold); }
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const a = i * 3 + k; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const oval = t => Math.sin(PI * Math.min(1, t ** .8 * 1.02)) ** .75, fig = t => Math.sin(PI * t ** 1.35) ** .7 + .03, strap = t => (t < .75 ? .75 + .25 * Math.sin(t * 2.1) : (1 - t) / .25 * .98), thin = t => Math.sin(PI * t ** .7) ** .9, heart = t => t < .12 ? .62 + t * 3 : Math.max(0, 1 - ((t - .12) / .88) ** 1.7);
const swiss = () => { // a split monstera leaf
  const s = new THREE.Shape(), side = k => { const q = []; for (let i = 0; i < 6; i++) { const t = .06 + i * .15, w = .56 * Math.sin(PI * (t + .16) ** .85) + .04; q.push([k * w, t + .02], [k * (w * .98), t + .1], [k * w * .4, t + .1]); } return q; };
  s.moveTo(0, .08); for (const [x, y] of side(1)) s.lineTo(x, y); s.lineTo(.03, 1.04); for (const [x, y] of side(-1).reverse()) s.lineTo(x, y); s.lineTo(0, .08); const g = new THREE.ShapeGeometry(s), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, .34 * y * y + Math.abs(x) * .3); } g.computeVertexNormals(); g.deleteAttribute('uv'); return g; };
const bunch = () => { const l = []; for (let i = 0; i < 10; i++) l.push(blade(1, .33, .5, .3, oval, 4).rotateX(rr(-1.3, 1.3)).rotateY(rr(0, 6.28)).translate(rr(-.7, .7), rr(-.6, .6), rr(-.7, .7))); return MS.kit.merge(l); };
const SHAPE = {fig:blade(1, .34, .34, .35, fig), strap:blade(1, .055, .1, .5, strap), thin:blade(1, .07, .55, .4, thin, 5), heart:blade(1, .42, .5, .3, heart, 6), swiss:swiss(), olive:blade(1, .13, .2, .3, oval, 4), bunch:bunch(), grass:blade(1, .035, .5, .3, t => 1 - t, 4)};
const leafMat = std('#ffffff', 0, .62, {side:THREE.DoubleSide, envMapIntensity:.5}); leafMat.onBeforeCompile = s => { s.uniforms.sway = sway; s.vertexShader = 'uniform float sway;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.x += sin(sway + instanceMatrix[3].x * .05 + instanceMatrix[3].y * .03) * .035 * position.y;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.3, .3, .2);'); };
const bank = {}, O = new THREE.Object3D(); O.rotation.order = 'YXZ';
const small = matchMedia('(pointer:coarse)').matches; let nth = 0; // phones get a lighter garden
const leaf = (kind, p, yaw, pitch, roll, size, color, far) => { if (far && small) { if (nth++ % 2) return; size *= 1.3; } O.position.copy(p); O.rotation.set(pitch, yaw, roll); O.scale.setScalar(size); O.updateMatrix(); (bank[kind + (far ? '-' : '')] ||= []).push([O.matrix.clone(), color]); };
const GREEN = ['#3f7a45', '#4f8c4c', '#2f6a40', '#5f9a52', '#3a7350'], DEEP = ['#2c5f3c', '#356b41', '#27573a'], SOFT = ['#8faf7c', '#7ea374', '#9dba88'];

function wall(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }

MS.makeRoom = lab => {
  const room = new THREE.Group(); lab.add(room); const b = new Bin(), W = 560, Z0 = -235, Z1 = 520, H = 330, oak = M.oak, beam = M.beam, white = M.plaster;
  // ---------- shell ----------
  const floor = wall(W * 2, Z1 - Z0, M.planks); floor.rotation.x = -PI / 2; floor.position.set(0, 0, (Z0 + Z1) / 2); room.add(floor);
  const ceil = wall(W * 2, Z1 - Z0, white); ceil.rotation.x = PI / 2; ceil.position.set(0, H, (Z0 + Z1) / 2); room.add(ceil);
  const left = wall(Z1 - Z0, H, white); left.rotation.y = PI / 2; left.position.set(-W, H / 2, (Z0 + Z1) / 2); room.add(left);
  const back = wall(W * 2, H, white); back.rotation.y = PI; back.position.set(0, H / 2, Z1); room.add(back);
  for (let x = -480; x <= 480; x += 160) b.add(G.box(13, 17, Z1 - Z0), beam, x, H - 8, (Z0 + Z1) / 2);
  // garden windows: the whole long wall behind the machines, and the wall on the right
  const frame = (n, step, put) => { for (let k = 0; k <= n; k++) put(k * step, k % 2 ? 6 : 10); };
  frame(7, 160, (d, t) => b.add(G.box(t, H - 14, 13), oak, -W + d, H / 2 + 2, Z0)); for (const [y, h] of [[4, 9], [H - 20, 16], [236, 5]]) b.add(G.box(W * 2, h, 13), M.oakX, 0, y, Z0);
  frame(5, 151, (d, t) => b.add(G.box(13, H - 14, t), oak, W, H / 2 + 2, Z0 + d)); for (const [y, h] of [[4, 9], [H - 20, 16], [236, 5]]) b.add(G.box(13, h, Z1 - Z0), M.oakZ, W, y, (Z0 + Z1) / 2);
  b.add(G.box(W * 2, 3, 34), M.oakX, 0, 34, Z0 + 20); for (let x = -W + 40; x < W; x += 120) b.add(G.box(5, 33, 28), oak, x, 17, Z0 + 20); // window bench
  b.add(G.box(1.5, 10, Z1 - Z0), oak, -W + 1, 5, (Z0 + Z1) / 2); b.add(G.box(W * 2, 10, 1.5), oak, 0, 5, Z1 - 1);
  // slatted timber wall behind the sofa
  for (let k = 0; k < 58; k++) b.add(G.box(5, H - 20, 5), k % 3 ? oak : beam, -285 + k * 10, H / 2 - 5, Z1 - 5);
  // linen curtains
  const cloth = (x, z, w, turn) => { const g = new THREE.PlaneGeometry(w, H - 26, 48, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * 44) * 5); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.linen); m.position.set(x, H / 2 - 4, z); m.rotation.y = turn; room.add(m); };
  cloth(-W + 52, Z0 + 26, 88, 0); cloth(W - 52, Z0 + 26, 88, 0); cloth(W - 22, Z1 - 60, 96, PI / 2); cloth(W - 22, Z0 + 64, 70, PI / 2);

  // ---------- furniture ----------
  const legs = (x, z, w, d, h, t, m = oak) => { for (const u of [-1, 1]) for (const v of [-1, 1]) b.add(new THREE.CylinderGeometry(t, t * .62, h, 16), m, x + u * w, h / 2, z + v * d); };
  const book = (x, y, z, n, along) => { let q = 0; for (let k = 0; k < n; k++) { const t = rr(2.2, 5), h = rr(18, 27); b.add(G.box(along ? 16 : t, h, along ? t : 16), pick([M.linenDeep, M.clay, M.sage, M.white, M.ochre, M.pine]), x + (along ? 0 : q + t / 2), y + h / 2, z + (along ? q + t / 2 : 0)); q += t + .4; } return q; };
  const vase = (x, y, z, h, m, w = 1) => b.add(new THREE.LatheGeometry([[0, 0], [.26, 0], [.38, .25], [.4, .45], [.24, .76], [.15, .9], [.19, 1], [.15, 1], [.1, .9], [0, .85]].map(p => new THREE.Vector2(p[0] * h * w, p[1] * h)), 32), m, x, y, z);
  // open shelves on the left wall
  const sx = -W + 24; for (const z of [-60, 60, 180, 300]) b.add(G.box(34, 232, 4), oak, sx, 116, z); for (const y of [12, 66, 120, 174, 230]) b.add(G.box(34, 4, 364), M.oakZ, sx, y, 120);
  book(sx, 14, -48, 9, true); book(sx, 68, 78, 11, true); book(sx, 122, -44, 8, true); book(sx, 176, 200, 10, true); book(sx, 122, 226, 9, true); book(sx, 14, 206, 12, true); book(sx, 68, 236, 7, true);
  vase(sx, 14, 118, 36, M.clay); vase(sx, 68, -14, 30, M.white, 1.2); vase(sx, 122, 118, 26, M.sage, 1.3); vase(sx, 176, 20, 30, M.linenDeep); vase(sx, 176, -30, 22, M.clay, 1.3); b.add(G.ball(11), M.gold, sx, 187, 100); b.add(G.ring(12, 9, 3), oak, sx, 80, 160);
  // sofa, armchair, low table, floor lamp and rug
  const soft = (w, h, d, m, x, y, z, ry = 0) => b.add(G.slab(w, h, d, 7, 4), m, x, y, z, 0, ry);
  soft(214, 26, 86, M.linenDeep, -40, 28, 440); soft(214, 52, 24, M.linenDeep, -40, 58, 476); for (const u of [-1, 1]) soft(22, 44, 86, M.linenDeep, -40 + u * 108, 38, 440); for (const u of [-1, 1]) { soft(92, 15, 72, M.linen2, -40 + u * 47, 47, 432); } soft(42, 38, 13, M.sage, -112, 68, 452, .3); soft(40, 36, 13, M.ochre, 30, 68, 454, -.25); legs(-40, 440, 96, 34, 16, 3);
  const ax = 200, az = 380; soft(72, 18, 66, M.sage, ax, 36, az, -.7); b.add(G.slab(70, 58, 13, 7, 4), M.sage, ax + 21, 66, az + 25, -.12, -2.45 + PI); legs(ax, az, 24, 24, 28, 2.4);
  b.add(new THREE.CylinderGeometry(44, 42, 4.5, 56), M.oakX, -40, 36, 336); for (let k = 0; k < 3; k++) { const a = k * 2.09; b.add(new THREE.CylinderGeometry(3, 2, 34, 14), oak, -40 + Math.cos(a) * 26, 17, 336 + Math.sin(a) * 26); } b.add(G.box(26, 3, 19), M.pine, -54, 40, 330, 0, .3); b.add(G.box(22, 2.6, 16), M.clay, -53, 43, 330, 0, .1); vase(-22, 38.5, 346, 20, M.white, 1.2);
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#d8c7a6'; x.fillRect(0, 0, 512, 512); for (let k = 0; k < 9000; k++) { x.fillStyle = `rgba(${r() < .5 ? '120,95,65' : '255,250,238'},${r() * .16})`; x.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1.4); } x.strokeStyle = 'rgba(104,124,92,.75)'; x.lineWidth = 9; for (const q of [232, 210]) { x.beginPath(); x.arc(256, 256, q, 0, 7); x.stroke(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    for (const [R, X, Z] of [[190, -20, 372], [150, 62, 96]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.6, 80), [M.linen2, std('#ffffff', 0, .96, {map:t}), M.linen2]); m.position.set(X, .9, Z); m.receiveShadow = true; room.add(m); } }
  b.add(new THREE.CylinderGeometry(16, 17, 3, 40), M.beam, -190, 1.5, 452); b.add(new THREE.CylinderGeometry(1.3, 1.3, 156, 12), M.beam, -190, 80, 452); b.add(new THREE.CylinderGeometry(19, 28, 34, 44, 1, true), M.paper, -190, 168, 452);
  // the desk by the right-hand window
  const dx = 455, dz = 250; b.add(G.slab(78, 176, 5, 6, 1.4).rotateX(PI / 2), M.oakZ, dx, 74, dz); legs(dx, dz, 30, 76, 72, 3); b.add(G.box(24, 1.2, 34), M.brushed, dx + 4, 77.2, dz); b.add(G.box(1, 22, 34), M.dark, dx + 19, 88.5, dz, 0, 0, -.22); book(dx + 12, 76.6, dz + 48, 5, true); vase(dx + 18, 76.6, dz - 62, 26, M.clay, 1.2); b.add(new THREE.CylinderGeometry(4, 3.4, 9, 24), M.white, dx - 14, 81, dz - 32);
  b.add(new THREE.CylinderGeometry(8, 9, 2, 32), M.beam, dx + 22, 77.6, dz - 34); b.add(new THREE.CylinderGeometry(.8, .8, 36, 10), M.beam, dx + 22, 95, dz - 34); b.add(new THREE.CylinderGeometry(6, 13, 13, 36, 1, true), M.paper, dx + 20, 115, dz - 34);
  soft(50, 9, 50, M.ochre, dx - 72, 47, dz); b.add(G.slab(48, 36, 6, 7, 2.4), oak, dx - 96, 76, dz, 0, PI / 2, .12); legs(dx - 72, dz, 19, 19, 43, 2.2);
  // paper lanterns
  for (const [x, y, z, R] of [[-215, 262, 150, 34], [255, 270, 190, 28], [-40, 250, 340, 42]]) { b.add(G.ball(R, 36), M.paper, x, y, z); for (let k = -3; k <= 3; k++) { const h = k / 3.6 * R; b.add(new THREE.TorusGeometry(Math.sqrt(R * R - h * h) + .15, .22, 6, 48).rotateX(PI / 2), M.linenDeep, x, y + h, z); } b.add(new THREE.CylinderGeometry(.4, .4, H - y - R, 6), M.beam, x, (H + y + R) / 2, z); }
  // framed pictures: three quiet botanical prints
  for (let k = 0; k < 3; k++) { const c = document.createElement('canvas'); c.width = 300; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#f4ecdc'; x.fillRect(0, 0, 300, 400); x.fillStyle = ['#dcb98a', '#b9c6a2', '#d9a98a'][k]; x.beginPath(); x.arc([190, 120, 165][k], [140, 160, 120][k], 66, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = ['#3f6b4a', '#58724a', '#355c48'][k]; x.lineWidth = 4; x.beginPath(); x.moveTo(150, 370); x.quadraticCurveTo(130 + k * 14, 220, 152, 70); x.stroke(); for (let j = 0; j < 9; j++) for (const s of [-1, 1]) { const y = 330 - j * 29, L = 58 - j * 4; x.save(); x.translate(146 + k * 2, y); x.rotate(s * (.95 - j * .04)); x.beginPath(); x.ellipse(0, -L / 2, 11, L / 2, 0, 0, 7); x.fill(); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.PlaneGeometry(66, 88), std('#ffffff', 0, .9, {map:t})); m.position.set(330 + k * 86 - 6, 176, Z1 - 3.2); m.rotation.y = PI; room.add(m); b.add(G.box(72, 94, 3), oak, 330 + k * 86 - 6, 176, Z1 - 1.5); }

  // ---------- plants ----------
  const pot = (x, z, R, h, m, y = 0) => { b.add(new THREE.LatheGeometry([[0, 0], [.72, 0], [.92, .3], [1, .8], [1.02, 1], [.92, 1], [.9, .88], [0, .88]].map(p => new THREE.Vector2(p[0] * R, p[1] * h)), 40), m, x, y, z); b.add(new THREE.CylinderGeometry(R * .9, R * .9, .6, 32), M.soil, x, y + h * .87, z); return y + h * .88; };
  const PL = {
    fig(x, z, h, y0) { for (let s = 0; s < 3; s++) { const a = s * 2.1 + r(), top = V(x + Math.cos(a) * h * .16, y0 + h * rr(.82, 1), z + Math.sin(a) * h * .16), c = new THREE.QuadraticBezierCurve3(V(x + Math.cos(a) * 3, y0 - 2, z + Math.sin(a) * 3), V(x + Math.cos(a) * h * .04, y0 + h * .5, z + Math.sin(a) * h * .04), top); b.add(new THREE.TubeGeometry(c, 14, 1.5, 8), M.bark); for (let k = 0; k < 24; k++) { const t = .32 + k / 24 * .68; leaf('fig', c.getPoint(t), k * 2.4 + s, rr(.5, 1.25) * (1.15 - t * .7), 0, rr(26, 38) * (1.12 - t * .3), pick(GREEN)); } } },
    snake(x, z, h, y0) { for (let k = 0; k < 20; k++) { const a = r() * 6.28, q = rr(0, 7); leaf('strap', V(x + Math.cos(a) * q, y0 - 1, z + Math.sin(a) * q), PI / 2 - a, rr(.03, .2), 0, h * rr(.6, 1), pick(['#5d8b5c', '#74996a', '#4b7a55'])); } },
    monstera(x, z, h, y0) { for (let k = 0; k < 17; k++) { const a = k * 2.4, q = rr(.28, .62) * h, t = V(x + Math.cos(a) * q, y0 + h * rr(.42, 1) * (1.05 - q / h * .5), z + Math.sin(a) * q); b.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(x + Math.cos(a) * 3, y0 - 2, z + Math.sin(a) * 3), V(x + Math.cos(a) * q * .3, y0 + (t.y - y0) * .85, z + Math.sin(a) * q * .3), t), 12, .75, 6), M.stem); leaf('swiss', t, PI / 2 - a, rr(1.2, 1.8), rr(-.3, .3), h * rr(.3, .42), pick(DEEP)); } },
    palm(x, z, h, y0) { for (let k = 0; k < 15; k++) { const a = k * 2.4 + r(), q = h * rr(.3, .62), c = new THREE.QuadraticBezierCurve3(V(x + Math.cos(a) * 4, y0 - 2, z + Math.sin(a) * 4), V(x + Math.cos(a) * q * .3, y0 + h * rr(.8, 1.1), z + Math.sin(a) * q * .3), V(x + Math.cos(a) * q * 1.15, y0 + h * rr(.5, .9), z + Math.sin(a) * q * 1.15)); b.add(new THREE.TubeGeometry(c, 16, .7, 6), M.stem); for (let j = 0; j < 15; j++) { const t = .36 + j / 15 * .64, p = c.getPoint(t); for (const s of [-1, 1]) leaf('thin', p, PI / 2 - a + s * .95, 1.05, 0, h * .26 * (1.15 - t * .6), pick(['#6aa257', '#7bb062', '#5b954f'])); } } },
    trail(x, z, len, y0, away = 1) { for (let k = 0; k < 7; k++) { const a = rr(-1.2, 1.2), L = len * rr(.5, 1), c = new THREE.CatmullRomCurve3([V(x, y0, z), V(x + away * 14 * Math.cos(a), y0 + 5, z + 15 * Math.sin(a)), V(x + away * 20 * Math.cos(a), y0 - L * .4, z + 22 * Math.sin(a)), V(x + away * 19 * Math.cos(a), y0 - L, z + 25 * Math.sin(a) + rr(-4, 4))]); b.add(new THREE.TubeGeometry(c, 18, .4, 5), M.stem); for (let j = 1; j < 15; j++) leaf('heart', c.getPoint(j / 15), rr(0, 6.28), rr(1.4, 2.5), 0, rr(8, 12), pick(GREEN)); } }
  };
  PL.fig(-452, -150, 210, pot(-452, -150, 27, 44, M.white)); PL.palm(452, -140, 190, pot(452, -140, 28, 42, M.clay)); PL.monstera(-228, -150, 104, pot(-228, -150, 22, 38, M.sage)); PL.monstera(250, -168, 96, pot(250, -168, 21, 36, M.white)); PL.snake(-86, -160, 92, pot(-86, -160, 15, 30, M.clay)); PL.snake(94, -165, 84, pot(94, -165, 14, 28, M.sage));
  PL.palm(-470, 400, 170, pot(-470, 400, 26, 40, M.linenDeep)); PL.fig(300, 462, 185, pot(300, 462, 24, 40, M.sage)); PL.monstera(505, 70, 104, pot(505, 70, 22, 36, M.clay)); PL.snake(505, 395, 90, pot(505, 395, 16, 32, M.white));
  for (const [z, y, l] of [[60 - 24, 232, 92], [268, 232, 120], [150, 122, 40]]) PL.trail(sx + 4, z, l, pot(sx + 2, z, 12, 18, pick([M.white, M.clay, M.sage]), y)); PL.trail(dx + 20, dz + 66, 26, pot(dx + 20, dz + 70, 8, 13, M.sage, 76.6), -1);
  for (const x of [-330, -10, 170, 350]) { const y = pot(x, Z0 + 22, 9, 14, pick([M.white, M.clay, M.sage]), 36); for (let k = 0; k < 22; k++) leaf('olive', V(x, y, Z0 + 22), rr(0, 6.28), rr(.1, 1.1), 0, rr(12, 24), pick(k % 3 ? GREEN : SOFT)); }

  // ---------- garden ----------
  const g = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3000), M.lawn); g.rotation.x = -PI / 2; g.position.set(200, -7, -900); room.add(g);
  b.add(G.box(1500, 5, 130), M.deck, 60, -4, Z0 - 74); b.add(G.box(150, 5, 1000), M.deck, W + 84, -4, 180);
  const bush = (x, z, R, h, cols) => { const n = Math.min(90, 24 + R * h / 80 | 0); for (let k = 0; k < n; k++) { const a = r() * 6.28, e = Math.acos(rr(0, 1)), q = rr(.75, 1); leaf('bunch', V(x + Math.sin(e) * Math.cos(a) * R * q, Math.cos(e) * h * q, z + Math.sin(e) * Math.sin(a) * R * q), r() * 6, r() * 6, 0, rr(.13, .2) * Math.max(R, 40), pick(cols), true); } };
  const tree = (x, z, h, cols) => { b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x, -8, z), V(x + rr(-8, 8), h * .3, z), V(x + rr(-22, 22), h * .7, z + rr(-10, 10))]), 10, h * .022, 8), M.bark); for (let c = 0; c < 6; c++) { const a = c * 1.1 + r(), R = h * rr(.17, .25), p = V(x + Math.cos(a) * h * .2 * (c ? 1 : 0), h * rr(.6, .96), z + Math.sin(a) * h * .16); for (let k = 0; k < 46; k++) { const d = V(rr(-1, 1), rr(-.75, 1), rr(-1, 1)).normalize().multiplyScalar(R * rr(.6, 1)); leaf('bunch', d.add(p), r() * 6, r() * 6, 0, h * rr(.026, .042), pick(cols), true); } } };
  const T1 = ['#8aa968', '#9ab677', '#7b9b5e', '#a9bf88'], T2 = ['#5f8560', '#6e926a', '#557a59'], T3 = ['#b3bf86', '#c1c593', '#a3b67c'], T4 = ['#dcb0a6', '#e6c6ba', '#cfa198'];
  for (const [x, z, h, c] of [[-470, -520, 430, T2], [-250, -640, 520, T1], [-20, -720, 470, T3], [230, -600, 480, T2], [470, -560, 440, T1], [700, -400, 460, T1], [820, -120, 470, T2], [900, 190, 460, T1], [830, 460, 440, T3], [-120, -470, 250, T4], [360, -430, 230, T3]]) tree(x, z, h, c);
  for (let k = 0; k < 15; k++) bush(-560 + k * 84 + rr(-20, 20), -372 - rr(0, 60), rr(34, 58), rr(34, 72), pick([T1, T2, T2, T3])); for (let k = 0; k < 9; k++) bush(745 + rr(0, 50), -300 + k * 105, rr(36, 58), rr(36, 74), pick([T1, T2, T3])); for (let k = 0; k < 9; k++) bush(-600 + k * 150, -560 - rr(0, 90), rr(70, 100), rr(80, 130), pick([T1, T2]));
  for (let k = 0; k < 15; k++) bush(-1250 + k * 170 + rr(-40, 40), -1050 - rr(0, 160), rr(130, 180), rr(210, 330), pick([T1, T2, T2])); for (let k = 0; k < 7; k++) bush(1150 + rr(0, 90), -750 + k * 190, rr(120, 160), rr(200, 300), pick([T1, T2, T2]));
  for (let k = 0; k < 420; k++) { const s = r() < .7, x = s ? rr(-560, 640) : W + rr(160, 185), z = s ? Z0 - rr(142, 160) : rr(-300, 520); leaf('grass', V(x, -6, z), r() * 6, rr(.05, .5), 0, rr(20, 46), pick(T1), true); }
  { // the far distance, painted soft
    const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const x = c.getContext('2d'), s = x.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#a9cfe0'); s.addColorStop(.5, '#e2ecdf'); s.addColorStop(.72, '#f3ecd0'); x.fillStyle = s; x.fillRect(0, 0, 2048, 512); const puff = (X, Y, R, q, a) => { for (const o of [0, 2048, -2048]) { const e = x.createRadialGradient(X + o, Y, R * .2, X + o, Y, R); e.addColorStop(0, `rgba(${q},${a})`); e.addColorStop(1, `rgba(${q},0)`); x.fillStyle = e; x.fillRect(X + o - R, Y - R, R * 2, R * 2); } };
    for (let k = 0; k < 40; k++) puff(r() * 2048, rr(30, 190), rr(50, 130), '255,253,246', .26); [['196,212,172', 330, .5], ['158,190,130', 368, .6], ['120,160,98', 410, .75]].forEach(([q, y, a]) => { for (let k = 0; k < 130; k++) puff(r() * 2048, y + rr(-34, 34), rr(34, 82), q, a); }); x.fillStyle = '#86ab68'; x.fillRect(0, 440, 2048, 72);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.CylinderGeometry(1700, 1700, 1500, 64, 1, true), new THREE.MeshBasicMaterial({map:t, side:THREE.BackSide, fog:false})); m.position.set(0, 520, 0); room.add(m); }

  b.bake(room); room.children.forEach(m => { if (m.material === M.planks || m.material === M.plaster || m.material === M.paper || m.material === M.beam || m.material === M.deck) m.castShadow = false; });
  flush(room);
  room.userData.tick = t => sway.value = t; return room;
};
function flush(room) { for (const key in bank) { const far = key.endsWith('-'), l = bank[key], m = new THREE.InstancedMesh(SHAPE[key.replace('-', '')], leafMat, l.length), c = new THREE.Color(); l.forEach(([q, col], i) => { m.setMatrixAt(i, q); m.setColorAt(i, c.set(col).multiplyScalar(.82 + .36 * ((i * 7919) % 97) / 97)); }); m.castShadow = !far; m.receiveShadow = !far; m.frustumCulled = false; room.add(m); delete bank[key]; } }
MS.flora = {leaf, flush, rr, pick, wall, GREEN, SOFT, tick:t => sway.value = t};
}
