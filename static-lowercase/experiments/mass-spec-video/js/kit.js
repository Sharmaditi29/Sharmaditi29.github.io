// Three.js helpers: renderer, materials, camera rig, ion swarms, small plots.
{
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HUE = {light:'#1fae9a', target:'#ea5535', heavy:'#b06be0', ink:'#fbf5e8', dim:'#c3ccb8', line:'#566b58', ground:'#1d2c23', gold:'#dcae55'};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

THREE.ColorManagement.legacyMode = false; // hex colours are sRGB
// ---------- renderer ----------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({canvas, antialias:false, powerPreference:'high-performance'});
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(); const DEEP = new THREE.Color('#15251e'), DAY = new THREE.Color('#e6ead2'); scene.background = DEEP.clone(); scene.fog = new THREE.Fog('#15251e', 400, 1500);
const camera = new THREE.PerspectiveCamera(42, 1, 1, 4000);
const root = name => { const g = new THREE.Group(); g.name = name; g.visible = false; scene.add(g); return g; };

{ // a softbox studio, only used for reflections
  const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)})); m.position.set(x, y, z); s.add(m); };
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({color:'#5d4a35', side:THREE.BackSide})); s.add(room);
  box(12, .1, 2, 0, 5.8, -3, '#fff6e6', 7); box(12, .1, 1.4, 0, 5.8, 3, '#fff6e6', 6); box(.1, 7, 3, -9.8, 1, 2, '#dcefd2', 3); box(.1, 7, 2, 9.8, 1, -4, '#ffd9bd', 3.4); box(8, 2, .1, 2, 1, 9.8, '#fff', 1.6); box(20, .1, 20, 0, -5.9, 0, '#4a3522', 1);
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, .03).texture; p.dispose();
}
const sun = new THREE.DirectionalLight('#fff1dc', 1.5); sun.position.set(120, 320, 260); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .25; scene.add(sun, sun.target);
const lamps = [0].map(() => { const l = new THREE.PointLight('#ffeacc', 0, 170, 1.4); scene.add(l); return l; });
const aim = (x, y, z, r, k = 1.5, side = false) => { sun.intensity = k; sun.target.position.set(x, y, z); side ? sun.position.set(x + r * 2, y + r * 1.75, z + r * .75) : sun.position.set(x + r * .5, y + r * 1.5, z + r * 1.15); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = r * .2; c.far = r * 5; c.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true; };
const hemi = new THREE.HemisphereLight('#f3f0dc', '#3a2c1e', .35); scene.add(hemi);

const std = (color, metalness, roughness, x = {}) => new THREE.MeshStandardMaterial({color, metalness, roughness, ...x});
const M = {
  steel:std('#c3c9c8', 1, .27), brushed:std('#9ba5a5', 1, .45), gold:std('#dda948', 1, .25), copper:std('#cb7d55', 1, .3),
  ceramic:std('#efe8d8', 0, .5), dark:std('#24393d', .35, .5), peek:std('#b5966a', 0, .6), white:std('#f1e9da', 0, .5), char:std('#54442f', 0, .55),
  rubber:std('#2b2620', 0, .8), sage:std('#7f9478', 0, .75), clay:std('#c07f5c', 0, .8), ochre:std('#cfa255', 0, .85), pine:std('#3f5f4b', 0, .8), linenDeep:std('#c9b797', 0, .95), linen2:std('#e8dcc4', 0, .95), linen:std('#f6efe0', 0, .95, {transparent:true, opacity:.72, side:THREE.DoubleSide, depthWrite:false}), plaster:std('#f3ead9', 0, .95), paper:std('#fff3da', 0, .9, {emissive:'#ffdf9f', emissiveIntensity:.55, side:THREE.DoubleSide}), soil:std('#4a3726', 0, 1), bark:std('#8a6d4c', 0, .95), stem:std('#7d9a5c', 0, .8), lawn:std('#93a873', 0, 1),
  glass:std('#c9efe9', .1, .08, {transparent:true, opacity:.13, depthWrite:false, side:THREE.DoubleSide}),
  gas:std('#e7a47f', 0, .4, {transparent:true, opacity:.1, depthWrite:false, side:THREE.DoubleSide}),
  shell:std('#8fb6b4', .4, .4, {transparent:true, opacity:.12, depthWrite:false, side:THREE.DoubleSide}),
  alu:std('#74817f', .85, .44), pcb:std('#0a4038', .1, .55), wire:std('#c4482c', 0, .5), led:new THREE.MeshBasicMaterial({color:'#6fe0c0'}),
  glow:new THREE.MeshBasicMaterial({color:new THREE.Color('#fff3dd').multiplyScalar(1.5)}), red:new THREE.MeshBasicMaterial({color:'#ea5535'}),
};

// Wood with grain drawn from the position inside each piece, so every board looks different. axis: along which way the grain runs.
const wood = (light, deep, axis, board = 0, rough = .55) => { const m = std('#ffffff', 0, rough, {envMapIntensity:.6}), a = new THREE.Color(light), b = new THREE.Color(deep); m.customProgramCacheKey = () => 'wood' + axis + board;
  m.onBeforeCompile = s => { s.uniforms.wA = {value:a}; s.uniforms.wB = {value:b}; s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position;');
    s.fragmentShader = 'varying vec3 vW;uniform vec3 wA;uniform vec3 wB;float wh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 w = vW.${axis}; float gap = 0., tone = 0.; ${board ? `float c = floor(w.x / ${board.toFixed(1)}), row = w.y / 190. + wh(vec3(c, 3., 1.)); tone = wh(vec3(c, floor(row), 7.)) - .5; w += tone * 90.; float e = abs(fract(vW.${axis}.x / ${board.toFixed(1)}) - .5), k = abs(fract(row) - .5); gap = smoothstep(.484, .497, e) + smoothstep(.4975, .4993, k);` : ''}
      float n = wn(vec3(w.x * .13, w.y * .012, w.z * .13)), g = .5 + .5 * sin((w.x + w.z * .6) * .55 + n * 11.), f = wn(vec3(w.x * 2.6, w.y * .06, w.z * 2.6)); diffuseColor.rgb = mix(wA, wB, clamp(g * .38 + f * .34 + tone * .5 + n * .12 - .08, 0., 1.)) * (1. - .5 * min(1., gap));`); }; return m; };
Object.assign(M, {oak:wood('#bf946a', '#80573a', 'xyz'), oakX:wood('#bf946a', '#80573a', 'yxz'), oakZ:wood('#bf946a', '#80573a', 'xzy'), beam:wood('#96704c', '#64452c', 'xzy'), planks:wood('#b98f68', '#83603f', 'xyz', 19, .42), deck:wood('#9c7f5c', '#6b5136', 'zxy', 15, .8)});

// ---------- geometry, all running along +x ----------
const flip = g => { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } const n = g.attributes.normal; for (let k = 0; k < n.array.length; k++) n.array[k] *= -1; return g; };
const toX = g => g.rotateZ(-Math.PI / 2);
const G = {
  box:(w, h, d) => new THREE.BoxGeometry(w, h, d),
  rod:(r, len, seg = 28) => toX(new THREE.CylinderGeometry(r, r, len, seg)),
  cone:(r0, r1, len, seg = 48) => toX(new THREE.CylinderGeometry(r1, r0, len, seg)),
  ring:(R, r, t, a0 = 0, a = Math.PI * 2) => { const s = 56, out = [new THREE.CylinderGeometry(R, R, t, s, 1, true, a0, a), flip(new THREE.CylinderGeometry(r, r, t, s, 1, true, a0, a))];
    for (const k of [1, -1]) { const c = new THREE.RingGeometry(r, R, s, 1, a0 - Math.PI / 2, a); c.rotateX(-k * Math.PI / 2); if (k < 0) c.rotateY(0); c.translate(0, k * t / 2, 0); out.push(k < 0 && a < 6.2 ? mirrorRing(r, R, s, a0, a, -t / 2) : a < 6.2 ? mirrorRing(r, R, s, a0, a, t / 2) : c); }
    return toX(merge(out)); },
  hyper:(r0, len) => { const s = new THREE.Shape(), T = 1.12, n = 22; for (let i = 0; i <= n; i++) { const t = -T + 2 * T * i / n; s[i ? 'lineTo' : 'moveTo'](r0 * Math.cosh(t), r0 * Math.sinh(t)); }
    s.lineTo(r0 * 2.35, r0 * Math.sinh(T)); s.quadraticCurveTo(r0 * 3.1, 0, r0 * 2.35, -r0 * Math.sinh(T)); const g = new THREE.ExtrudeGeometry(s, {depth:len, bevelEnabled:false, curveSegments:10}); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); g.rotateX(-Math.PI / 2); return g; },
  tube:(pts, r, seg = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 12, closed),
  lathe:(pts, a0 = 0, a = Math.PI * 2) => toX(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 72, a0, a)),
  ball:(r, s = 24) => new THREE.SphereGeometry(r, s, s * .7 | 0),
  slab:(w, h, d, r = 2, b = .6) => { const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    const g = new THREE.ExtrudeGeometry(s, {depth:d - 2 * b, bevelThickness:b, bevelSize:b, bevelSegments:3, curveSegments:6}); g.translate(0, 0, -d / 2 + b); return g; },
};
function mirrorRing(r, R, s, a0, a, y) { // flat arc matching CylinderGeometry's angle convention
  const p = [], n = [], ix = []; for (let i = 0; i <= s; i++) { const t = a0 + a * i / s; for (const q of [r, R]) { p.push(q * Math.sin(t), y, q * Math.cos(t)); n.push(0, Math.sign(y), 0); } }
  for (let i = 0; i < s; i++) { const k = i * 2; y > 0 ? ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) : ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}
function merge(list) {
  let n = 0; const flat = list.map(g => { const f = g.index ? g.toNonIndexed() : g; n += f.attributes.position.count; return f; });
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3); let o = 0;
  for (const g of flat) { p.set(g.attributes.position.array, o); q.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.computeBoundingSphere(); return g;
}
class Bin { // collects geometry, then bakes one mesh per material
  constructor() { this.m = new Map(); }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); if (rz) geo.rotateZ(rz); geo.translate(x, y, z); (this.m.get(mat) || this.m.set(mat, []).get(mat)).push(geo); return this; }
  quad(r0, len, x, mat = M.steel, y = 0, z = 0) { for (let k = 0; k < 4; k++) this.add(G.hyper(r0, len).rotateX(Math.PI / 4 + k * Math.PI / 2), mat, x, y, z); return this; }
  multi(n, rr, r, len, x, mat, y = 0, z = 0) { for (let k = 0; k < n; k++) { const a = (k + .5) / n * 2 * Math.PI; this.add(G.rod(r, len, 16), mat, x, y + rr * Math.cos(a), z + rr * Math.sin(a)); } return this; }
  bake(group = new THREE.Group()) { for (const [mat, l] of this.m) { const m = new THREE.Mesh(merge(l), mat); m.castShadow = !mat.transparent && !mat.isMeshBasicMaterial; m.receiveShadow = !mat.transparent; group.add(m); } return group; }
}

// ---------- sprites and text ----------
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
const halo = (color, size, k = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:dot, color:new THREE.Color(color).multiplyScalar(k), blending:THREE.AdditiveBlending, depthWrite:false, transparent:true})); s.scale.setScalar(size); return s; };
function text(str, size = 1, color = HUE.ink, weight = 600) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), f = `${weight} 64px Nunito, system-ui, sans-serif`; x.font = f; c.width = Math.ceil(x.measureText(str).width) + 16; c.height = 84; x.font = f; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(str, 8, 44);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const s = new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthTest:false, toneMapped:false})); s.scale.set(size * c.width / c.height, size, 1); s.renderOrder = 9; return s;
}

// ---------- ions with fading trails ----------
const ionMat = std('#ffffff', 0, .5, {envMapIntensity:.45}); ionMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .62;'); };
class Swarm {
  constructor(n, trail, size) {
    this.n = n; this.k = trail; this.size = size; this.group = new THREE.Group();
    this.heads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), ionMat, n); this.heads.frustumCulled = false;
    this.hist = new Float32Array(n * trail * 3); this.len = new Uint16Array(n); this.col = Array.from({length:n}, () => new THREE.Color(1, 1, 1)); this.on = new Uint8Array(n);
    for (let i = 0; i < n; i++) this.heads.setColorAt(i, this.col[i]);
    const g = new THREE.BufferGeometry(), v = n * (trail - 1) * 2; this.p = new Float32Array(v * 3); this.c = new Float32Array(v * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({vertexColors:true, blending:THREE.AdditiveBlending, transparent:true, depthWrite:false, toneMapped:false})); this.lines.frustumCulled = false;
    this.group.add(this.heads, this.lines); this.o = new THREE.Object3D();
  }
  color(i, c, k = 1) { this.col[i].set(c).multiplyScalar(k); this.heads.setColorAt(i, this.col[i]); this.heads.instanceColor.needsUpdate = true; }
  cut(i) { this.len[i] = 0; }
  set(i, p, show = true) {
    this.on[i] = show ? 1 : 0; if (!show) { this.len[i] = 0; return; }
    const k = this.k, b = i * k * 3, h = this.hist, l = Math.min(this.len[i], k - 1); h.copyWithin(b + 3, b, b + l * 3); h[b] = p.x; h[b + 1] = p.y; h[b + 2] = p.z; this.len[i] = l + 1;
  }
  flush(size = this.size) {
    let v = 0; const {p, c, hist:h, k} = this;
    for (let i = 0; i < this.n; i++) {
      const b = i * k * 3; this.o.position.set(h[b], h[b + 1], h[b + 2]); this.o.scale.setScalar(this.on[i] ? size : 0); this.o.updateMatrix(); this.heads.setMatrixAt(i, this.o.matrix);
      const C = this.col[i], n = this.on[i] ? this.len[i] : 0;
      for (let j = 0; j < n - 1; j++) { const f = 1 - j / k, e = 1 - (j + 1) / k; for (let q = 0; q < 3; q++) { p[v + q] = h[b + j * 3 + q]; p[v + 3 + q] = h[b + j * 3 + 3 + q]; const w = q === 0 ? C.r : q === 1 ? C.g : C.b; c[v + q] = w * f * f * 1.1; c[v + 3 + q] = w * e * e * 1.1; } v += 6; }
    }
    this.heads.instanceMatrix.needsUpdate = true; const g = this.lines.geometry; g.setDrawRange(0, v / 3); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }
}

// ---------- camera ----------
const rig = {
  t:V(0, 0, 0), yaw:.5, pitch:.3, dist:100, G:{t:V(0, 0, 0), yaw:.5, pitch:.3, dist:100}, tw:null, padL:0, padB:0, pl:0, pb:0, fp:null, keys:{}, minD:.3, maxD:900, drift:0, lock:false, bound:null, onUser:null,
  go(o, secs = 1.8) { MS.hud?.walk.stop(); const to = {t:(o.t || this.G.t).clone(), yaw:o.yaw ?? this.G.yaw, pitch:o.pitch ?? this.G.pitch, dist:(o.dist ?? this.G.dist) * (o.raw ? 1 : this.fit())};
    to.yaw = this.yaw + ((to.yaw - this.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const from = {t:this.t.clone(), yaw:this.yaw, pitch:this.pitch, dist:this.dist}; this.tw = {from, to, s:0, secs:calm ? .01 : secs}; if (!secs) this.step(9); },
  fit() { const w = innerWidth - this.padL, h = innerHeight - this.padB; return Math.max(1, 1.45 / Math.max(.3, w / h)) * Math.max(1, innerHeight / Math.max(200, h) * .8); },
  put(t, yaw, pitch, dist) { this.tw = null; this.G.t.copy(t); this.G.yaw = yaw; this.G.pitch = pitch; this.G.dist = dist; },
  touch() { if (this.tw) { Object.assign(this.G, {yaw:this.yaw, pitch:this.pitch, dist:this.dist}); this.G.t.copy(this.t); this.tw = null; } this.onUser?.(); },
  step(dt) {
    const g = this.G; this.pl += (this.padL - this.pl) * (1 - Math.exp(-dt * 5)); this.pb += (this.padB - this.pb) * (1 - Math.exp(-dt * 5)); { const f = this.fp ? 64 + (this.fp.fov || 0) : this.lock ? 52 : 42; camera.fov += (f - camera.fov) * (1 - Math.exp(-dt * 3)); }
    if (this.fp) this.fp.step(dt); else
    if (this.tw) { const w = this.tw; w.s = Math.min(1, w.s + dt / w.secs); const e = ease(w.s), a = w.from, b = w.to; g.t.lerpVectors(a.t, b.t, e); g.yaw = mix(a.yaw, b.yaw, e); g.pitch = mix(a.pitch, b.pitch, e); g.dist = Math.exp(mix(Math.log(a.dist), Math.log(b.dist), e)); this.t.copy(g.t); this.yaw = g.yaw; this.pitch = g.pitch; this.dist = g.dist; if (w.s >= 1) this.tw = null; }
    else {
      const k = this.keys, s = this.dist * dt * .9, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
      if (!this.lock) { const f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0), r = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), u = (k.e ? 1 : 0) - (k.q ? 1 : 0); if (f || r || u) { g.t.x += (fx * f - fz * r) * s; g.t.z += (fz * f + fx * r) * s; g.t.y += (u - f * Math.sin(this.pitch)) * s; } }
      if (this.bound) g.t.clamp(this.bound.min, this.bound.max);
      if (!calm) g.yaw += this.drift * dt;
      const q = 1 - Math.exp(-dt * 7); this.t.lerp(g.t, this.lock ? 1 - Math.exp(-dt * 14) : q); this.yaw = mix(this.yaw, g.yaw, q); this.pitch = mix(this.pitch, g.pitch, q); this.dist = Math.exp(mix(Math.log(this.dist), Math.log(g.dist), q));
    }
    { const b = this.stage === 'bench' && !this.haze, k = this.haze ? clamp((this.dist - 7) / 55, 0, 1) : 1, e = k * k; scene.fog.near = b ? this.dist * .85 : mix(this.dist * 1.12, 400, e); scene.fog.far = b ? this.dist * 3.2 : mix(this.dist * 1.12 + 5 + this.dist * 2.1, 1500, e); if (this.room !== this.roomed) { this.roomed = this.room; scene.background.copy(this.room ? DAY : DEEP); scene.fog.color.copy(scene.background); hemi.intensity = this.room ? .34 : .35; hemi.groundColor.set(this.room ? '#e3c9a2' : '#3a2c1e'); grade.airy.value = this.room ? 1 : 0; } if (this.room) { scene.fog.near = 420; scene.fog.far = 2300; } M.shell.opacity = .12 * clamp(this.dist / 45, .12, 1); }
    if (!this.fp) { const c = Math.cos(this.pitch); camera.position.set(this.t.x + Math.sin(this.yaw) * c * this.dist, this.t.y + Math.sin(this.pitch) * this.dist, this.t.z + Math.cos(this.yaw) * c * this.dist);
    if (this.floor !== undefined) camera.position.y = Math.max(this.floor, camera.position.y); }
    camera.lookAt(this.t); camera.near = this.fp?.near || clamp(this.dist * .015, .008, 4); camera.far = Math.max(60, this.dist * 12 + 2200);
    const W = innerWidth, H = innerHeight; camera.aspect = W / H; camera.setViewOffset(W, H, this.fp ? 0 : -this.pl / 2, this.fp ? 0 : this.pb / 2, W, H); camera.updateProjectionMatrix();
  }
};
{ // pointer, wheel, keys
  const pts = new Map(); let last = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); rig.moved = 0; });
  canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; rig.moved += Math.abs(dx) + Math.abs(dy); if (rig.moved < 4) return; rig.touch(); if (document.pointerLockElement || rig.grab) return; const g = rig.G;
    if (pts.size === 1 && e.buttons !== 2 && !e.shiftKey) { g.yaw -= dx * .006; g.pitch = clamp(g.pitch + dy * .005, -1.35, 1.5); }
    else { const s = rig.dist / innerHeight * .8 / Math.max(1, pts.size); if (!rig.lock) g.t.add(V(-dx * s * Math.cos(rig.yaw), dy * s, dx * s * Math.sin(rig.yaw))); }
    p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last) zoom(last / d); last = d; } });
  const up = e => { pts.delete(e.pointerId); last = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  const zoom = f => { const g = rig.G, d = g.dist * f; if (d < rig.minD && !rig.lock) g.t.add(camera.getWorldDirection(V()).multiplyScalar(rig.minD * .4)); g.dist = clamp(d, rig.minD, rig.maxD); };
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (rig.fp) return; rig.touch(); zoom(Math.exp(clamp(e.deltaY, -80, 80) * .0022)); }, {passive:false});
  const typing = e => /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName);
  addEventListener('keydown', e => { if (typing(e) || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(); if ('wasdqe'.includes(k) || k.startsWith('arrow')) { rig.touch(); rig.keys[k] = 1; if (k.startsWith('arrow')) e.preventDefault(); } });
  addEventListener('keyup', e => { rig.keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { rig.keys = {}; });
}

// ---------- post ----------
const grade = {tDiffuse:{value:null}, time:{value:0}, airy:{value:0}}; let composer = null, pass = null, bloomOn = true, ratio = Math.min(devicePixelRatio, 1.25);
function size() {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
  if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); composer = null; }
  if (THREE.EffectComposer && THREE.UnrealBloomPass) {
    const rt = new THREE.WebGLRenderTarget(innerWidth * ratio, innerHeight * ratio, {type:THREE.HalfFloatType, samples:4}); composer = new THREE.EffectComposer(renderer, rt);
    composer.addPass(new THREE.RenderPass(scene, camera)); if (bloomOn) composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .42, .55, .92));
    composer.addPass(pass = new THREE.ShaderPass({uniforms:grade, vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D tDiffuse;uniform float time,airy;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 x){x*=mix(.92,.47,airy);return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec3 c=texture2D(tDiffuse,u).rgb;c=aces(c);c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));vec2 d=u-.5;c*=1.-dot(d,d)*mix(.6,.3,airy);float l=dot(c,vec3(.3,.6,.1));c=mix(c*vec3(.98,1.,.99),c*mix(vec3(1.04,1.,.95),vec3(1.005,1.,.985),airy),smoothstep(.1,.8,l));c=mix(c,c*c*(3.-2.*c),mix(.22,.1,airy));c+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*mix(.028,.012,airy);gl_FragColor=vec4(c,1.);}`}));
  }
}
const lower = () => { if (ratio > 1) ratio = 1; else if (bloomOn) bloomOn = false; else ratio = Math.max(.6, ratio * .8); size(); };
const draw = () => { if (pass && !calm) pass.uniforms.time.value = performance.now() / 1000 % 60; paint(); }, paint = () => composer ? composer.render() : renderer.render(scene, camera);

// ---------- small plots on 2D canvas ----------
function plot(cv, o) { // o: x:[lo,hi], y:[lo,hi], xl, yl, ticks, lines:[{d:[[x,y]],c}], stems:[{x,y,c,t,k}], bands:[[a,b,c]], marks:[{x,t,c}], shape
  const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(devicePixelRatio, 2); if (!W || !H) return; if (cv.width !== (W * r | 0) || cv.height !== (H * r | 0)) { cv.width = W * r; cv.height = H * r; }
  const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); const L = o.yt ? 38 : 10, B = 34, T = o.top ?? 18, R = 10, X = x => L + (x - o.x[0]) / (o.x[1] - o.x[0]) * (W - L - R), Y = y => H - B - (y - o.y[0]) / (o.y[1] - o.y[0]) * (H - B - T);
  c.font = '600 13px Nunito, sans-serif'; c.textBaseline = 'alphabetic';
  for (const [a, b, col] of o.bands || []) { c.fillStyle = col; c.fillRect(X(a), T, Math.max(1.5, X(b) - X(a)), H - B - T); }
  c.strokeStyle = HUE.line; c.lineWidth = 1; c.beginPath(); c.moveTo(L, H - B + .5); c.lineTo(W - R, H - B + .5); c.stroke();
  c.fillStyle = HUE.dim; c.textAlign = 'center'; const nx = o.nx || 4; for (let i = 0; i <= nx; i++) { const x = mix(o.x[0], o.x[1], i / nx); c.textAlign = i === 0 ? 'left' : i === nx ? 'right' : 'center'; c.fillText(o.fx ? o.fx(x) : Math.round(x), clamp(X(x), 2, W - 2), H - B + 14); }
  c.textAlign = 'right'; for (const y of o.yt || []) { c.fillText(o.fy ? o.fy(y) : y, L - 6, Y(y) + 4); c.strokeStyle = 'rgba(159,184,182,.13)'; c.beginPath(); c.moveTo(L, Y(y)); c.lineTo(W - R, Y(y)); c.stroke(); }
  c.textAlign = 'center'; c.fillText(o.xl || '', (L + W - R) / 2, H - 4); if (o.yl) { c.textAlign = 'left'; c.fillText(o.yl, 2, 11); }
  c.save(); c.beginPath(); c.rect(L - 1, 0, W - L - R + 2, H - B + 1); c.clip();
  for (const s of o.fills || []) { c.fillStyle = s.c; c.beginPath(); s.d.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); c.closePath(); c.fill(); }
  for (const l of o.lines || []) { c.strokeStyle = l.c; c.lineWidth = l.w || 2; c.lineJoin = 'round'; if (l.dash) c.setLineDash(l.dash); c.beginPath(); l.d.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); c.stroke(); c.setLineDash([]); }
  for (const s of o.stems || []) { c.strokeStyle = s.c; c.lineWidth = s.w || 2; c.beginPath(); c.moveTo(X(s.x), Y(0)); c.lineTo(X(s.x), Y(s.y)); c.stroke(); }
  const used = []; c.fillStyle = HUE.ink; c.textAlign = 'center'; for (const s of [...(o.stems || [])].filter(s => s.t).sort((a, b) => b.y - a.y)) { const w = c.measureText(s.t).width / 2 + 3, x = clamp(X(s.x), L + w, W - R - w), y = Math.max(12, Y(s.y) - 5); if (used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 14)) continue; used.push([x, y, w]); c.fillText(s.t, x, y); }
  for (const d of o.dots || []) { c.fillStyle = d.c; c.beginPath(); c.arc(X(d.x), Y(d.y), 4.5, 0, 7); c.fill(); c.strokeStyle = HUE.ground; c.lineWidth = 2; c.stroke(); if (d.t) { c.fillStyle = HUE.ink; c.textAlign = 'left'; c.fillText(d.t, Math.min(X(d.x) + 8, W - R - c.measureText(d.t).width), Y(d.y) + 4); } }
  for (const m of o.marks || []) { c.strokeStyle = m.c; c.setLineDash([3, 3]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(m.x), T); c.lineTo(X(m.x), H - B); c.stroke(); c.setLineDash([]); if (m.t) { const w = c.measureText(m.t).width; c.fillStyle = HUE.ink; c.textAlign = 'left'; c.fillText(m.t, clamp(X(m.x) + 4, L, W - R - w), T + 10); } }
  c.restore(); cv._inv = px => o.x[0] + (px - L) / (W - L - R) * (o.x[1] - o.x[0]); cv._o = o;
}
MS.kit = {V, HUE, calm, clamp, mix, ease, renderer, scene, camera, root, sun, M, G, Bin, merge, halo, text, Swarm, rig, aim, lamps, size, lower, draw, plot, dot, std};
}
