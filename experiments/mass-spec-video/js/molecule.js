// Peptides built atom by atom from standard bond lengths, angles and torsions (heavy atoms only).
{
const D = Math.PI / 180, sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
function place(a, b, c, r, ang, dih) { // new atom at distance r from c, angle b-c-new, torsion a-b-c-new
  const bc = norm(sub(c, b)), n = norm(cross(sub(b, a), bc)), m = cross(n, bc), t = ang * D, p = dih * D, k = [-r * Math.cos(t), r * Math.sin(t) * Math.cos(p), r * Math.sin(t) * Math.sin(p)];
  return [0, 1, 2].map(i => c[i] + k[0] * bc[i] + k[1] * m[i] + k[2] * n[i]);
}
// side chains: name, element, three reference atoms, length, angle, torsion
const S = {G:[], A:[],
  S:['OG O N CA CB 1.42 110.8 -63'], C:['SG S N CA CB 1.81 113.8 -63'], T:['OG1 O N CA CB 1.43 109 62', 'CG2 C N CA CB 1.52 111 -60'],
  V:['CG1 C N CA CB 1.52 110.6 177', 'CG2 C N CA CB 1.52 110.6 -60'],
  L:['CG C N CA CB 1.53 116 -65', 'CD1 C CA CB CG 1.52 110.3 175', 'CD2 C CA CB CG 1.52 110.6 63'],
  I:['CG1 C N CA CB 1.53 110.7 -60', 'CG2 C N CA CB 1.52 110.4 177', 'CD1 C CA CB CG1 1.51 113.9 170'],
  P:['CG C N CA CB 1.50 104.2 30', 'CD C CA CB CG 1.50 105 -36'],
  M:['CG C N CA CB 1.52 113.7 -65', 'SD S CA CB CG 1.80 112.7 180', 'CE C CB CG SD 1.79 100.6 75'],
  F:['CG C N CA CB 1.50 113.8 -65', 'CD1 C CA CB CG 1.39 120 90', 'CD2 C CA CB CG 1.39 120 -90', 'CE1 C CB CG CD1 1.39 120 180', 'CE2 C CB CG CD2 1.39 120 180', 'CZ C CG CD1 CE1 1.39 120 0'],
  Y:['CG C N CA CB 1.51 113.8 -65', 'CD1 C CA CB CG 1.39 120 90', 'CD2 C CA CB CG 1.39 120 -90', 'CE1 C CB CG CD1 1.39 120 180', 'CE2 C CB CG CD2 1.39 120 180', 'CZ C CG CD1 CE1 1.39 120 0', 'OH O CD1 CE1 CZ 1.38 120 180'],
  W:['CG C N CA CB 1.50 114 -65', 'CD1 C CA CB CG 1.37 127 96', 'CD2 C CA CB CG 1.43 126.6 -82', 'NE1 N CB CG CD1 1.38 110 180', 'CE2 C CB CG CD2 1.40 107 180', 'CE3 C CB CG CD2 1.40 133.9 0', 'CZ2 C CG CD2 CE2 1.40 122 180', 'CZ3 C CG CD2 CE3 1.38 118.6 180', 'CH2 C CD2 CE2 CZ2 1.37 117.5 0'],
  H:['CG C N CA CB 1.50 113.8 -65', 'ND1 N CA CB CG 1.38 122.7 -75', 'CD2 C CA CB CG 1.35 131 105', 'CE1 C CB CG ND1 1.32 109 180', 'NE2 N CB CG CD2 1.37 107 180'],
  D:['CG C N CA CB 1.52 113 -65', 'OD1 O CA CB CG 1.25 119 -20', 'OD2 O CA CB CG 1.25 118 160'], N:['CG C N CA CB 1.52 113 -65', 'OD1 O CA CB CG 1.23 121 -20', 'ND2 N CA CB CG 1.33 116.5 160'],
  E:['CG C N CA CB 1.52 114 -65', 'CD C CA CB CG 1.52 113 178', 'OE1 O CB CG CD 1.25 119 -10', 'OE2 O CB CG CD 1.25 118 170'], Q:['CG C N CA CB 1.52 114 -65', 'CD C CA CB CG 1.52 113 178', 'OE1 O CB CG CD 1.23 121 -10', 'NE2 N CB CG CD 1.33 116.5 170'],
  K:['CG C N CA CB 1.52 114 -65', 'CD C CA CB CG 1.52 111.5 180', 'CE C CB CG CD 1.52 111.7 180', 'NZ N CG CD CE 1.49 111.9 180'],
  R:['CG C N CA CB 1.52 114 -65', 'CD C CA CB CG 1.52 111.5 180', 'NE N CB CG CD 1.46 112 180', 'CZ C CG CD NE 1.33 124.5 180', 'NH1 N CD NE CZ 1.33 120 0', 'NH2 N CD NE CZ 1.33 119.6 180']};
const RING = {F:[['CE2', 'CZ']], Y:[['CE2', 'CZ']], P:[['CD', 'N']], H:[['CE1', 'NE2']], W:[['NE1', 'CE2'], ['CZ3', 'CH2']]};

function build(seq) { // plain arrays: residues[{aa, atoms:{name:{e,p}}, bonds:[[a,b]]}]
  const out = [], phi = -120, psi = 128; let N = [0, 0, 0], CA = [1.458, 0, 0], C = place([0, 1, 0], N, CA, 1.525, 111, -60);
  [...seq].forEach((aa, i) => {
    if (i) { const q = out[i - 1].atoms, n = place(q.N.p, q.CA.p, q.C.p, 1.329, 116.6, psi); CA = place(q.CA.p, q.C.p, n, 1.458, 121.7, 180); C = place(q.C.p, n, CA, 1.525, 111, aa === 'P' ? -68 : phi); N = n; }
    const a = {N:{e:'N', p:N}, CA:{e:'C', p:CA}, C:{e:'C', p:C}, O:{e:'O', p:place(N, CA, C, 1.231, 120.4, psi + 180)}}, bonds = [['N', 'CA'], ['CA', 'C'], ['C', 'O']];
    if (aa !== 'G') { a.CB = {e:'C', p:place(N, C, CA, 1.53, 110.5, 122.6)}; bonds.push(['CA', 'CB']); }
    for (const l of S[aa]) { const [n, e, r1, r2, r3, b, g, t] = l.split(' '); a[n] = {e, p:place(a[r1].p, a[r2].p, a[r3].p, +b, +g, +t)}; bonds.push([r3, n]); }
    for (const b of RING[aa] || []) bonds.push(b);
    if (i === seq.length - 1) { a.OXT = {e:'O', p:place(N, CA, C, 1.25, 118, psi)}; bonds.push(['C', 'OXT']); }
    out.push({aa, atoms:a, bonds});
  });
  return out;
}
MS.chem = {build, place};

if (typeof THREE !== 'undefined' && MS.kit) {
  const {V, halo, text, HUE, std} = MS.kit, COL = {C:'#cfc9ba', N:'#5f8ff0', O:'#e2614b', S:'#e0b93f'}, R = {C:.42, N:.42, O:.4, S:.55};
  const ball = new THREE.SphereGeometry(1, 20, 14), stick = new THREE.CylinderGeometry(1, 1, 1, 10), mat = std('#ffffff', .05, .32), bmat = std('#a8b0a8', .1, .4), Y = V(0, 1, 0);
  // Group whose children can drift apart: residues[i] and links[i] (peptide bond between i and i+1)
  MS.peptide = (seq, {labels = false} = {}) => {
    const g = new THREE.Group(), data = build(seq), P = p => V(...p), all = []; for (const r of data) for (const k in r.atoms) all.push(P(r.atoms[k].p));
    const mid = all.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / all.length), rot = new THREE.Quaternion().setFromUnitVectors(P(data[data.length - 1].atoms.C.p).sub(P(data[0].atoms.N.p)).normalize(), V(1, 0, 0)), at = p => P(p).sub(mid).applyQuaternion(rot);
    const bond = (a, b, r) => { const m = new THREE.Matrix4(), d = b.clone().sub(a); return m.compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()), V(r, d.length(), r)); };
    g.residues = data.map((r, i) => { const h = new THREE.Group(), names = Object.keys(r.atoms), im = new THREE.InstancedMesh(ball, mat, names.length), bm = new THREE.InstancedMesh(stick, bmat, r.bonds.length), m = new THREE.Matrix4(); h.at = {}; const c = V();
      names.forEach((n, k) => { const a = r.atoms[n], p = at(a.p); h.at[n] = p; c.add(p); m.makeScale(R[a.e], R[a.e], R[a.e]).setPosition(p); im.setMatrixAt(k, m); im.setColorAt(k, new THREE.Color(COL[a.e])); });
      r.bonds.forEach(([a, b], k) => bm.setMatrixAt(k, bond(h.at[a], h.at[b], .16))); im.frustumCulled = bm.frustumCulled = false; h.add(im, bm); h.aa = r.aa; h.mid = c.multiplyScalar(1 / names.length);
      if (labels) { const t = text(r.aa, 1.9), o = names.length > 4 ? h.mid.clone().sub(h.at.CA) : V(0, 1, 0); o.x = 0; t.position.copy(h.at.CA).addScaledVector(o.lengthSq() < .01 ? V(0, 1, 0) : o.normalize(), names.length > 8 ? 8.6 : names.length > 6 ? 6.6 : 5.2); h.add(t); }
      g.add(h); return h; });
    g.links = data.slice(1).map((r, i) => { const m = new THREE.Mesh(stick, std('#e8b24a', .3, .35, {emissive:'#b8862a', emissiveIntensity:.6})); m.matrixAutoUpdate = false; m.matrix.copy(bond(g.residues[i].at.C, g.residues[i + 1].at.N, .27)); g.add(m); m.mid = g.residues[i].at.C.clone().lerp(g.residues[i + 1].at.N, .5); return m; });
    const sites = [[0, 'N']]; [...seq].forEach((c, i) => { const n = {R:'NH1', K:'NZ', H:'NE2'}[c]; if (n) sites.push([i, n]); }); sites.sort((a, b) => 'RKH'.indexOf(seq[b[0]]) - 'RKH'.indexOf(seq[a[0]])); g.sites = sites; g.protons = [];
    g.charge = z => { g.protons.forEach(p => p.parent.remove(p)); const order = [sites.find(s => s[1] !== 'N'), sites.find(s => s[1] === 'N'), ...sites.filter(s => s[1] !== 'N').slice(1)].filter(Boolean); g.protons = order.slice(0, z).map(([i, n]) => { const p = new THREE.Group(), b = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({color:'#fff4d8', toneMapped:false})); b.scale.setScalar(.34); p.add(b, halo('#ffdca0', 3.6, .9)); const c = g.residues[i].at[n]; p.position.copy(c).add(c.clone().sub(g.residues[i].at.CA).normalize().multiplyScalar(n === 'N' ? -1 : 1).setLength(1.05)); p.site = i; g.residues[i].add(p); return p; }); return g; };
    g.split = (bond, d) => { g.residues.forEach((r, i) => { r.position.x = i < bond ? -d : d; r.position.y = (i < bond ? 1 : -1) * d * .22; }); g.links[bond - 1] && (g.links[bond - 1].visible = d < .3); g.links.forEach((l, i) => { l.matrix.setPosition(l.mid.x + (i + 1 < bond ? -d : i + 1 > bond ? d : 0), l.mid.y + (i + 1 < bond ? 1 : i + 1 > bond ? -1 : 0) * d * .22, l.mid.z); l.matrixWorldNeedsUpdate = true; }); };
    g.whole = () => { g.residues.forEach(r => r.position.set(0, 0, 0)); g.links.forEach(l => { l.visible = true; l.matrix.setPosition(l.mid); l.matrixWorldNeedsUpdate = true; }); };
    g.span = g.residues[0].at.N.distanceTo(g.residues[seq.length - 1].at.C); return g;
  };
}
}
