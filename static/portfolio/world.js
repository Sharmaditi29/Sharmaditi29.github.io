// One set of beads, rearranged by scrolling: gene, peptide, spectrum, network, path, projects, greeting.
// Each "stage" writes a target position, radius and colour for every bead; the beads ease towards it.

const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Chemistry ---------- */

// letter: [name, codon, residue monoisotopic mass, class]
const AMINO = {
  A:['alanine','GCT',71.03711,'oily'], R:['arginine','CGT',156.10111,'basic'], N:['asparagine','AAC',114.04293,'polar'],
  D:['aspartic acid','GAT',115.02694,'acidic'], C:['cysteine','TGC',103.00919,'polar'], E:['glutamic acid','GAA',129.04259,'acidic'],
  Q:['glutamine','CAG',128.05858,'polar'], G:['glycine','GGT',57.02146,'oily'], H:['histidine','CAC',137.05891,'basic'],
  I:['isoleucine','ATT',113.08406,'oily'], L:['leucine','CTG',113.08406,'oily'], K:['lysine','AAA',128.09496,'basic'],
  M:['methionine','ATG',131.04049,'oily'], F:['phenylalanine','TTC',147.06841,'oily'], P:['proline','CCG',97.05276,'oily'],
  S:['serine','TCT',87.03203,'polar'], T:['threonine','ACC',101.04768,'polar'], W:['tryptophan','TGG',186.07931,'oily'],
  Y:['tyrosine','TAC',163.06333,'polar'], V:['valine','GTT',99.06841,'oily']
};
const KIND = {oily:'water-avoiding', polar:'polar', acidic:'acidic', basic:'basic'};
const PAIR = {A:'T', T:'A', G:'C', C:'G'};
const PROTON = 1.007276, WATER = 18.010565;
const MINE = 'ADITISHARMA', MAX = 14;

let seq = MINE, ions = [], cut = 4, broken = false;

function computeIons() {
  const m = [...seq].map(c => AMINO[c][2]), n = m.length;
  ions = [];
  for (let i = 1; i < n; i++) {
    const b = m.slice(0, i).reduce((a, x) => a + x, 0), y = m.slice(i).reduce((a, x) => a + x, 0);
    // Heights are only for show: y ions run stronger, and the middle of the chain breaks more easily.
    const mid = Math.sin(Math.PI * i / n), jitter = k => .65 + .7 * Math.abs(Math.sin(k * 12.9898 + m[i] * .37));
    ions.push({type:'b', n:i, at:i, mz:b + PROTON, h:(.18 + .42 * mid) * jitter(i)});
    ions.push({type:'y', n:n - i, at:i, mz:y + WATER + PROTON, h:(.35 + .65 * mid) * jitter(i + 40)});
  }
}
computeIons();

/* ---------- Beads ---------- */

const PER = 10, BP = 57, N = BP * PER, RES = PER * 3;
const hash = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const NAMES = ['leaf', 'copper', 'blue', 'ochre', 'bone', 'ink'];
const C = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const PALETTES = {
  paper:{leaf:'#2b8a72', copper:'#d2602f', blue:'#2f6fb5', ochre:'#e8ab2e', bone:'#e3ddca', ink:'#24584c'},
  sage: {leaf:'#1f7d63', copper:'#cf5a2c', blue:'#2c68ab', ochre:'#eab033', bone:'#f2f1e2', ink:'#1f5144'},
  ink:  {leaf:'#23909a', copper:'#e06a3c', blue:'#2a5fc0', ochre:'#f0b437', bone:'#dbe4f0', ink:'#27477d'},
  night:{leaf:'#3fb893', copper:'#ee7b48', blue:'#5b9be6', ochre:'#f4bf4c', bone:'#7f958c', ink:'#cfe6d8'}
};
const DARK = ['helix', 'spectrum', 'orbitrap', 'greet'];
const VIVID = {leaf:'#3fd0a2', copper:'#ff7a45', blue:'#5aa2ff', ochre:'#ffcb4d', bone:'#8fa79f', ink:'#e9f5ea'};
const SCENE = {path:{leaf:'#1d8268', copper:'#d9481f', blue:'#2660b0', ochre:'#fff6dd', bone:'#fff0c9', ink:'#24584c'}, network:{...PALETTES.paper, bone:'#ffffff'}, peptide:{...PALETTES.paper, bone:'#fff3e6'}, orbitrap:{...VIVID, bone:'#e8dfc8'}};
const BASE = {A:C.leaf, T:C.copper, G:C.blue, C:C.ochre};
const CLASS = {oily:C.leaf, polar:C.ochre, acidic:C.copper, basic:C.blue};

// Coding beads (which carry the name) sit in the middle of the helix; the rest flank it.
const layout = {start:0, coding:0};
function measure() { layout.coding = seq.length * RES; layout.start = Math.floor((BP - seq.length * 3) / 2) * PER; }
measure();
const residueOf = i => { const k = i - layout.start; return k >= 0 && k < layout.coding ? Math.floor(k / RES) : -1; };
const flankOf = i => i < layout.start ? i : i - layout.coding;

class Buffers { constructor() { this.p = new Float32Array(N * 3); this.r = new Float32Array(N); this.c = new Uint8Array(N); } }
function put(o, i, x, y, z, r, c) { o.p[i * 3] = x; o.p[i * 3 + 1] = y; o.p[i * 3 + 2] = z; o.r[i] = r; o.c[i] = c; }

// Even points on a sphere
const BERRY = Array.from({length:RES}, (_, i) => { const y = 1 - 2 * (i + .5) / RES, s = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * s, y, Math.sin(a) * s]; });

/* ---------- Stages ---------- */

let time = 0, hovered = -1;
const stages = {};

{ // Gene
  const RISE = .4, R = 1.5;
  let open = 0, target = 0;
  const base = k => {
    const s = layout.start / PER, i = k - s, n = seq.length * 3;
    if (i >= 0 && i < n) return AMINO[seq[Math.floor(i / 3)]][1][i % 3];
    if (i >= -3 && i < 0) return 'ATG'[i + 3];           // start codon
    if (i >= n && i < n + 3) return 'TAA'[i - n];        // stop codon
    return 'ACGT'[Math.floor(hash(k, 3) * 4)];
  };
  stages.helix = {
    w:6.4, h:13, spin:.16, tilt:-.3,
    toggle() { target = 1 - target; return target; },
    fill(o, dt) {
      open = calm ? target : mix(open, target, 1 - Math.exp(-dt * 3));
      const s = layout.start / PER, n = seq.length * 3;
      for (let k = 0; k < BP; k++) {
        const y = (BP / 2 - k - .5) * RISE, a = k * TAU / 10.5, part = open * (1 + .5 * Math.sin(k * .3 + time * .8));
        const ax = Math.cos(a) * R, az = Math.sin(a) * R, bx = Math.cos(a + 2.4) * R, bz = Math.sin(a + 2.4) * R;
        const a2 = a + Math.PI / 10.5, mx = Math.cos(a2) * R, mz = Math.sin(a2) * R, nx = Math.cos(a2 + 2.4) * R, nz = Math.sin(a2 + 2.4) * R;
        let dx = ax - bx, dz = az - bz; const l = Math.hypot(dx, dz); dx *= part / l; dz *= part / l;
        const named = k >= s && k < s + n, lit = named && hovered === Math.floor((k - s) / 3), q = base(k), big = lit ? 1.35 : 1;
        const rail = named ? C.ink : C.bone, j = k * PER;
        put(o, j, ax + dx, y, az + dz, .235 * big, rail);
        put(o, j + 1, mx + dx, y - RISE / 2, mz + dz, .2 * big, rail);
        put(o, j + 2, bx - dx, y, bz - dz, .235 * big, rail);
        put(o, j + 3, nx - dx, y - RISE / 2, nz - dz, .2 * big, rail);
        for (let e = 0; e < 3; e++) {
          const t = .13 + e * .135;
          put(o, j + 4 + e, mix(ax, bx, t) + dx, y, mix(az, bz, t) + dz, .165 * big, named ? BASE[q] : C.bone);
          put(o, j + 7 + e, mix(bx, ax, t) - dx, y, mix(bz, az, t) - dz, .165 * big, named ? BASE[PAIR[q]] : C.bone);
        }
      }
    },
    item:residueOf,
    tip(i) { const a = AMINO[seq[i]]; return `${a[1]} codes for ${seq[i]}, ${a[0]}`; }
  };
}

const chain = {p:[], v:[], rest:[], held:-1, to:null};
{ // Peptide against RNA
  let floor = -4, link = [0, .5];
  // Serpentine backbone: straight rows joined by half circles
  const ROW = 4.4, TURN = 1.3, STEP = 1.8, LEN = ROW + Math.PI * TURN;
  // RNA runs underneath, bases pointing up at the peptide
  const rna = (t, side) => [mix(-5.6, 5.6, t), floor + (t - .5) * 1.4 + Math.sin(t * 8) * .3 + side * .6, Math.cos(t * 8) * .5];
  const curve = s => {
    const k = Math.floor(s / LEN), d = s - k * LEN, dir = k % 2 ? -1 : 1, y = -k * 2 * TURN;
    if (d <= ROW) return [dir * (d - ROW / 2), y];
    const a = (d - ROW) / TURN;
    return [dir * (ROW / 2 + Math.sin(a) * TURN), y - TURN + Math.cos(a) * TURN];
  };
  chain.reset = snap => {
    const pts = [...seq].map((_, i) => curve(i * STEP));
    const cy = (Math.min(...pts.map(p => p[1])) + Math.max(...pts.map(p => p[1]))) / 2;
    chain.rest = pts.map((p, i) => [p[0], p[1] - cy + 1, Math.sin(i * 1.9) * .35]);
    floor = Math.min(...chain.rest.map(p => p[1])) - 2;
    let near = Infinity;
    chain.rest.forEach((r, i) => { for (let t = .1; t < .9; t += .02) { const a = rna(t, 1), d = Math.hypot(a[0] - r[0], a[1] - r[1]); if (d < near) { near = d; link = [i, t]; } } });
    if (snap || chain.p.length !== seq.length) { chain.p = chain.rest.map(p => [...p]); chain.v = chain.rest.map(() => [0, 0, 0]); }
  };
  chain.reset(true);
  chain.goal = i => {
    const r = chain.rest[i];
    if (!broken) return r;
    const a = chain.rest[cut - 1], b = chain.rest[cut], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = (i < cut ? -.75 : .75) / l;
    return [r[0] + (b[0] - a[0]) * s, r[1] + (b[1] - a[1]) * s, r[2]];
  };
  chain.step = dt => {
    const sub = 3, h = dt / sub;
    for (let q = 0; q < sub; q++) {
      const goals = chain.p.map((_, i) => chain.goal(i));
      const off = chain.p.map((p, i) => p.map((x, k) => x - goals[i][k]));
      chain.p.forEach((p, i) => {
        if (i === chain.held && chain.to) { for (let k = 0; k < 3; k++) { p[k] = mix(p[k], chain.to[k], .35); chain.v[i][k] = 0; } return; }
        for (let k = 0; k < 3; k++) {
          let f = -26 * off[i][k];
          for (const j of [i - 1, i + 1]) if (off[j] && !(broken && Math.min(i, j) === cut - 1)) f += 95 * (off[j][k] - off[i][k]);
          chain.v[i][k] = (chain.v[i][k] + f * h) * Math.exp(-3.2 * h);
          p[k] += chain.v[i][k] * h;
        }
      });
    }
  };
  chain.size = i => .3 + .5 * Math.cbrt(AMINO[seq[i]][2] / 186);
  chain.link = () => link[0];
  chain.anchor = () => rna(link[1], 1);
  stages.peptide = {
    w:10.6, h:10.4, spin:0, tilt:0,
    fill(o, dt) {
      chain.step(Math.min(dt, 1 / 30));
      const F = N - layout.coding;
      for (let i = 0; i < N; i++) {
        const r = residueOf(i);
        if (r >= 0) {
          const b = BERRY[(i - layout.start) % RES], s = chain.size(r) * (hovered === r ? 1.12 : 1), a = time * .4 + r, ca = Math.cos(a), sa = Math.sin(a), p = chain.p[r];
          put(o, i, p[0] + (b[0] * ca + b[2] * sa) * s, p[1] + b[1] * s, p[2] + (b[2] * ca - b[0] * sa) * s, s * .37, CLASS[AMINO[seq[r]][3]]);
        } else {
          const f = flankOf(i), nt = Math.floor(f / 10), e = f % 10, count = F / 10;
          if (e < 6) { const p = rna((nt + e / 6) / count, 0); put(o, i, p[0], p[1], p[2], .2, C.bone); }
          else { const p = rna((nt + .4) / count, (e - 5) / 4); put(o, i, p[0], p[1], p[2], .15, C.ink); }
        }
      }
    },
    item:i => { const r = residueOf(i); return r >= 0 ? r : 99; },
    tip(i) { if (i === 99) return 'RNA strand'; const a = AMINO[seq[i]]; return `${a[0]}, ${a[2].toFixed(3)} Da, ${KIND[a[3]]}`; },
    click(i) { if (i === 99) return; const at = clamp(i + 1, 1, seq.length - 1); if (broken && cut === at) broken = false; else { broken = true; cut = at; } showCut(); },
    labels:() => chain.p.map((p, i) => ({p, text:seq[i], cls:'residue'}))
  };
}

{ // Spectrum
  let slots = [], step = .17, max = 1000;
  const W = 10.5, H = 5.6;
  const X = mz => (mz / max - .5) * W;
  stages.spectrum = {
    w:11.5, h:8.2, spin:0, tilt:0, yaw:-.3, pitch:.2,
    rebuild() {
      max = Math.ceil((Math.max(...ions.map(i => i.mz)) + 20) / 100) * 100;
      const total = ions.reduce((a, i) => a + i.h, 0), n = layout.coding, counts = ions.map(i => Math.max(2, Math.floor(i.h / total * n)));
      let left = n - counts.reduce((a, b) => a + b, 0);
      for (let k = 0; left !== 0; k = (k + 1) % counts.length) { if (left > 0) { counts[k]++; left--; } else if (counts[k] > 2) { counts[k]--; left++; } }
      step = Math.min(.3, H / Math.max(...counts));
      slots = []; ions.forEach((ion, k) => { ion.top = counts[k] * step - H / 2; for (let j = 0; j < counts[k]; j++) slots.push([k, j]); });
    },
    fill(o) {
      const r = clamp(step * .66, .1, .17);
      for (let i = 0; i < N; i++) {
        if (residueOf(i) >= 0) {
          const [k, j] = slots[i - layout.start], ion = ions[k], note = song.now === k, on = ion.at === cut || hovered === k || note;
          put(o, i, X(ion.mz), j * step * (note ? 1.12 : 1) - H / 2 + r, ion.type === 'b' ? -.7 : .7, r * (on ? 1.4 : 1), note ? C.ochre : ion.at === cut ? C.copper : ion.type === 'b' ? C.blue : C.leaf);
        } else {
          const f = flankOf(i), t = f / (N - layout.coding), z = f % 2 ? .7 : -.7;
          put(o, i, (t - .5) * W * 1.04, -H / 2 - .04 + hash(f) ** 6 * .5, z, .055, C.bone);
        }
      }
    },
    item:i => residueOf(i) >= 0 ? slots[i - layout.start][0] : -1,
    tip(k) { const i = ions[k]; return `${i.type}${i.n}, m/z ${i.mz.toFixed(3)}, ${i.type === 'b' ? seq.slice(0, i.at) : seq.slice(i.at)}`; },
    click(k) { cut = ions[k].at; showCut(); },
    labels() {
      const out = [...ions].sort((a, b) => (b.at === cut) - (a.at === cut) || b.top - a.top).slice(0, 9)
        .map(i => ({p:[X(i.mz), i.top + .45, i.type === 'b' ? -.7 : .7], text:i.type + i.n, cls:'ion', shy:i.at !== cut}));
      const tick = max > 900 ? 400 : max > 400 ? 200 : 100;
      for (let m = 0; m <= max; m += tick) out.push({p:[X(m), -H / 2 - .55, .7], text:m ? String(m) : 'm/z', cls:''});
      return out;
    }
  };
}

const net = {nodes:[], edges:[], act:[]};
{ // Neural network
  const LAYERS = [11, 14, 18, 14, 6];
  LAYERS.forEach((n, l) => {
    for (let i = 0; i < n; i++) {
      const inner = n > 12 && i < 5, m = inner ? 5 : n > 12 ? n - 5 : n, a = (inner ? i : n > 12 ? i - 5 : i) / m * TAU + l * .4, r = inner ? 1 : 1.1 + n * .085;
      net.nodes.push({l, p:[(l - 2) * 2, Math.cos(a) * r, Math.sin(a) * r], out:[]});
    }
  });
  net.nodes.forEach((a, i) => {
    const next = net.nodes.map((b, j) => j).filter(j => net.nodes[j].l === a.l + 1).sort((x, y) => hash(i, x) - hash(i, y)).slice(0, 4);
    next.forEach(j => { a.out.push(j); net.edges.push([i, j]); });
  });
  // Every node after the first layer needs something feeding it
  net.nodes.forEach((b, j) => { if (b.l && !net.edges.some(e => e[1] === j)) { const i = net.nodes.findIndex(a => a.l === b.l - 1); net.nodes[i].out.push(j); net.edges.push([i, j]); } });
  let wave = 99, reach = new Set();
  net.fire = from => {
    const starts = from === undefined ? net.nodes.map((_, i) => i).filter(i => net.nodes[i].l === 0) : [from];
    reach = new Set(starts); wave = net.nodes[starts[0]].l - .3;
    for (const i of reach) net.nodes[i].out.forEach(j => reach.add(j));
  };
  const M = net.nodes.length;
  stages.network = {
    w:9.6, h:7.4, spin:0, tilt:0, yaw:.55, pitch:.18, enter:() => net.fire(),
    fill(o, dt) {
      wave = Math.min(99, wave + dt * 1.7);
      net.act = net.nodes.map((n, i) => reach.has(i) ? Math.exp(-((wave - n.l) ** 2) * 5) : 0);
      net.nodes.forEach((n, i) => {
        const a = Math.max(net.act[i], hovered === i ? .7 : 0);
        put(o, i, ...n.p, .25 * (1 + a * .7), a > .3 ? C.copper : [C.leaf, C.blue, C.ink, C.blue, C.ochre][n.l]);
      });
      for (let i = M; i < N; i++) {
        const [a, b] = net.edges[(i - M) % net.edges.length], A = net.nodes[a], B = net.nodes[b];
        const t = calm ? hash(i) : (hash(i) + time * .11) % 1, hot = reach.has(a) && Math.abs(wave - A.l - t) < .28;
        put(o, i, mix(A.p[0], B.p[0], t), mix(A.p[1], B.p[1], t), mix(A.p[2], B.p[2], t), hot ? .13 : .055, hot ? C.copper : C.bone);
      }
    },
    item:i => i < M ? i : -1,
    tip:i => ['Input', 'Hidden layer', 'Hidden layer', 'Hidden layer', 'Output'][net.nodes[i].l] + ', click to fire',
    click:i => net.fire(i)
  };
}

{ // Path
  const CITY = ['Solan', 'New Delhi', 'New Delhi', 'Munich', 'Bremen'], K = 5, EACH = 60;
  const at = t => { const a = t * 5.2 - .6; return [Math.sin(a) * 2.5, (t - .5) * 7.4, Math.cos(a) * 1.7]; };
  const spot = k => at(.06 + k * .22);
  const items = [...document.querySelectorAll('#stations details')];
  const chosen = () => items.findIndex(d => d.open);
  const grow = Array(K).fill(0);
  stages.path = {
    w:9.4, h:9.6, spin:0, tilt:0, yaw:.2,
    fill(o, dt) {
      const pick = chosen();
      for (let k = 0; k < K; k++) grow[k] = mix(grow[k], k === pick ? 1 : hovered === k ? .4 : 0, 1 - Math.exp(-dt * 6));
      for (let i = 0; i < N; i++) {
        // spread the coding beads over stations first so colours stay lively
        const j = (i + N - layout.start) % N;
        if (j < K * EACH) {
          const k = Math.floor(j / EACH), e = j % EACH, y = 1 - 2 * (e + .5) / EACH, s = Math.sqrt(1 - y * y), a = e * 2.39996 + time * .3, r = .5 + .42 * grow[k], c = spot(k);
          put(o, i, c[0] + Math.cos(a) * s * r, c[1] + y * r, c[2] + Math.sin(a) * s * r, r * .27, grow[k] > .5 ? C.copper : [C.ochre, C.leaf, C.leaf, C.blue, C.blue][k]);
        } else { const p = at((j - K * EACH) / (N - K * EACH) * 1.12 - .06); put(o, i, ...p, .1, C.bone); }
      }
    },
    item:i => { const j = (i + N - layout.start) % N; return j < K * EACH ? Math.floor(j / EACH) : -1; },
    tip:k => items[k].querySelector('span').textContent,
    click(k) { const open = !items[k].open; items.forEach((d, i) => { d.open = i === k && open; }); },
    labels:() => CITY.map((text, k) => { const p = spot(k); return {p, dx:.72 + grow[k] * .5, text, cls:'city'}; })
  };
}

{ // Orbitrap: spindle electrode with three ion packets
  const S = 300; let energy = 1;
  const profile = u => .3 + .75 * Math.exp(-u * u * 1.4);
  stages.orbitrap = {
    w:9.4, h:6.4, spin:0, tilt:-.12, yaw:.5, pitch:.25, push:1,
    kick() { energy = 2.1; },
    enter() { energy = 1.6; },
    fill(o, dt) {
      energy = mix(energy, 1, 1 - Math.exp(-dt * .7));
      for (let i = 0; i < N; i++) {
        if (i < S) {
          const ring = Math.floor(i / 12), u = (ring / 24 - .5) * 6.4, a = (i % 12) / 12 * TAU + ring * TAU / 24, r = profile(u);
          put(o, i, u, Math.cos(a) * r, Math.sin(a) * r, .1 + r * .19, ring % 24 === 0 ? C.ink : C.bone);
        } else {
          const j = i - S, k = j % 3, m = [1, 1.35, 1.7][k], f = 1 / m, spread = hash(j, 1), t = calm ? 1 : time;
          const a = t * 1.5 * f + spread * TAU, u = Math.cos(t * 2.1 * f + spread * .5) * 1.5 * energy + (hash(j, 2) - .5) * .35, r = 1.75 + k * .28 + (hash(j, 4) - .5) * .16;
          put(o, i, u, Math.cos(a) * r, Math.sin(a) * r, .075 + k * .028, [C.copper, C.ochre, C.blue][k]);
        }
      }
    },
    item:i => i < S ? 9 : (i - S) % 3,
    tip:k => k === 9 ? 'Central electrode' : ['Light ions, fastest swing', 'Medium ions', 'Heavy ions, slowest swing'][k],
    click() { this.kick(); }
  };
}

// Text drawn in beads
function sampleText(text, width, height) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently:true}), font = s => `600 ${s}px "Source Sans", system-ui, sans-serif`;
  g.font = font(200);
  const m = g.measureText(text), tw = m.width, ends = [...text].map((_, i) => 20 + g.measureText(text.slice(0, i + 1)).width), asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
  cv.width = Math.ceil(tw) + 40; cv.height = Math.ceil(asc + desc) + 40;
  g.font = font(200); g.fillText(text, 20, 20 + asc);
  const d = g.getImageData(0, 0, cv.width, cv.height).data, on = (x, y) => d[(Math.floor(y) * cv.width + Math.floor(x)) * 4 + 3] > 110;
  const grid = s => { const out = []; for (let y = s / 2, r = 0; y < cv.height; y += s * .866, r++) for (let x = (r % 2 ? s : s / 2); x < cv.width; x += s) if (on(x, y)) out.push([x, y]); return out; };
  let lo = 2, hi = 60;
  for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; grid(mid).length > N ? lo = mid : hi = mid; }
  const pts = grid(hi).sort((a, b) => a[0] - b[0]), scale = Math.min(width / tw, height / (asc + desc));
  return Array.from({length:N}, (_, i) => { const q = pts[Math.floor(i * pts.length / N)]; return [(q[0] - cv.width / 2) * scale, (cv.height / 2 - q[1]) * scale, (hash(i, 6) - .5) * .12, hi * scale * .56, ends.findIndex(e => q[0] < e + 1), q[1] / cv.height]; });
}
function textStage(words, width, height, color, extra) {
  let k = 0, pts = [];
  return {
    w:width * 1.12, h:height * 1.25, spin:0, tilt:0, push:1,
    rebuild() { pts = sampleText(words[k], width, height); },
    next() { k = (k + 1) % words.length; this.rebuild(); return k; },
    fill(o) { for (let i = 0; i < N; i++) { const p = pts[i]; put(o, i, p[0], p[1], p[2] + Math.sin(time * 1.3 + p[0] * .9) * .12, p[3], color(p[4], p[5])); } },
    item:() => 0, ...extra
  };
}
stages.five = textStage(['5', '6', '7', '8', '9', '1', '2', '3', '4'], 5, 6.4, (_, y) => y < .36 ? C.ink : y < .64 ? C.copper : C.ochre, {yaw:-.35, pitch:.08, click:() => count()});
stages.greet = textStage(['Hello', 'Moin', 'Namastey'], 13, 4.6, k => [C.leaf, C.copper, C.blue, C.ochre][Math.max(0, k) % 4], {click:() => stages.greet.next()});

/* ---------- Page controls ---------- */

const GERMAN = ['fünf', 'sechs', 'sieben', 'acht', 'neun', 'eins', 'zwei', 'drei', 'vier'];
function count() {
  const k = stages.five.next(), b = document.createElement('b');
  b.lang = 'de'; b.textContent = GERMAN[k];
  $('numeral').replaceChildren(`${(k + 4) % 9 + 1} is `, b, '.');
}
function showCut() {
  const slider = $('cut'), out = $('cut-out');
  slider.max = seq.length - 1; slider.value = cut;
  slider.setAttribute('aria-valuetext', `after ${seq.slice(0, cut)}`);
  out.replaceChildren(...ions.filter(i => i.at === cut).flatMap(i => {
    const cells = [document.createElement('span'), document.createElement('b'), document.createElement('span')];
    cells[0].textContent = `${i.type}${i.n}`; cells[1].textContent = i.type === 'b' ? seq.slice(0, cut) : seq.slice(cut); cells[2].textContent = `m/z ${i.mz.toFixed(3)}`;
    return cells;
  }));
}
function setSequence(next) {
  seq = next; cut = clamp(Math.round(seq.length * .37), 1, seq.length - 1); broken = false; hovered = -1;
  measure(); computeIons(); chain.held = -1; chain.reset(false); stages.spectrum.rebuild(); showCut(); stopSong();
  document.querySelectorAll('[data-seq]').forEach(e => { e.textContent = seq; });
}
$('cut').addEventListener('input', e => { cut = +e.target.value; broken = true; showCut(); });
const nameBoxes = [...document.querySelectorAll('.name')], notes = [...document.querySelectorAll('.name-note')], quiet = notes[0].textContent;
const say = text => notes.forEach(n => { n.textContent = text; });
nameBoxes.forEach(box => box.addEventListener('input', () => {
  nameBoxes.forEach(b => { if (b !== box) b.value = box.value; });
  const letters = box.value.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, ''), kept = [...letters].filter(c => AMINO[c]), lost = [...new Set([...letters].filter(c => !AMINO[c]))];
  const usable = kept.slice(0, MAX).join('');
  if (!letters) { setSequence(MINE); say(quiet); return; }
  if (usable.length < 2) { say('A peptide needs at least two amino acids. Keep typing.'); return; }
  setSequence(usable);
  const parts = [`Nice to meet you. You are ${usable.length} amino acids long.`];
  if (lost.length) parts.push(`${lost.join(', ')} ${lost.length > 1 ? 'are' : 'is'} not among the 20 standard ones, so I left ${lost.length > 1 ? 'them' : 'it'} out.`);
  if (kept.length > MAX) parts.push(`I stopped at ${MAX}.`);
  say(parts.join(' '));
}));

// The spectrum as a melody: light fragments are low notes, heavy ones high
const song = {ctx:null, timers:[], now:-1};
function stopSong() { song.timers.forEach(clearTimeout); song.timers = []; song.now = -1; $('play').textContent = 'Hear it as music'; }
$('play').addEventListener('click', () => {
  if (song.timers.length) { stopSong(); song.ctx.suspend(); return; }
  song.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  const ctx = song.ctx, order = ions.map((_, k) => k).sort((a, b) => ions[a].mz - ions[b].mz), SCALE = [0, 2, 4, 7, 9];
  ctx.resume(); $('play').textContent = 'Stop';
  order.forEach((k, i) => song.timers.push(setTimeout(() => {
    song.now = k;
    const step = Math.round(i / order.length * 14), f = 220 * 2 ** ((SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12), t = ctx.currentTime;
    [[1, .16], [2, .05], [3, .02]].forEach(([m, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * (.4 + ions[k].h), t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1 / m);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.2);
    });
  }, i * 190)));
  song.timers.push(setTimeout(stopSong, order.length * 190 + 700));
});
$('unzip').addEventListener('click', e => { e.target.textContent = stages.helix.toggle() ? 'Zip it back up' : 'Unzip the helix'; });
$('fire').addEventListener('click', () => net.fire());
$('kick').addEventListener('click', () => stages.orbitrap.kick());
$('count').addEventListener('click', count);
$('hello').addEventListener('click', () => stages.greet.next());
stages.spectrum.rebuild();
showCut();

/* ---------- Renderer ---------- */

async function start() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
  try { await document.fonts.load('600 40px "Source Sans"', 'Hello'); } catch {}
  stages.five.rebuild(); stages.greet.rebuild();

  const canvas = $('world'), renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 1, 200), root = new THREE.Group();
  scene.add(root);

  // Soft studio light, generated here so no image has to load
  {
    const room = new THREE.Scene(), panel = (c, s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({color:new THREE.Color(c[0], c[1], c[2])})); m.position.set(...p); room.add(m); };
    room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({color:new THREE.Color(.55, .56, .55), side:THREE.BackSide})));
    panel([7, 6.7, 6.2], [9, .2, 6], [-3, 11, 5]); panel([2.4, 2.7, 3], [.2, 8, 6], [12, 2, 3]); panel([.2, .22, .2], [24, .2, 24], [0, -10, 0]);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .04).texture; pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff4e2', 2.1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, {left:-9, right:9, top:9, bottom:-9, near:1, far:50});
  sun.position.set(-9, 15, 14);
  scene.add(sun);

  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({roughness:.38}), N);
  beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  beads.setColorAt(0, new THREE.Color()); beads.instanceColor.setUsage(THREE.DynamicDrawUsage);
  beads.castShadow = beads.receiveShadow = true; beads.frustumCulled = false;
  root.add(beads);

  // Bonds between amino acids, plus the crosslink
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 14), new THREE.MeshStandardMaterial({roughness:.45}), MAX);
  sticks.setColorAt(0, new THREE.Color()); sticks.castShadow = true; sticks.frustumCulled = false; root.add(sticks);

  const wireGeo = new THREE.BufferGeometry().setFromPoints(net.edges.flatMap(([a, b]) => [new THREE.Vector3(...net.nodes[a].p), new THREE.Vector3(...net.nodes[b].p)]));
  const wires = new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({transparent:true, opacity:0, depthWrite:false}));
  root.add(wires);

  // Floating specks near and far, for depth
  const dust = [[170, .14, .8], [26, .8, .13]].map(([n, size, opacity], layer) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), soft = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, '#fff'); soft.addColorStop(layer ? .15 : .4, '#fff'); soft.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = soft; g.fillRect(0, 0, 64, 64);
    const at = new Float32Array(n * 3); for (let i = 0; i < n; i++) at.set([(hash(i, 20 + layer) - .5) * 26, (hash(i, 30 + layer) - .5) * 20, -8 - hash(i, 40 + layer) * (layer ? 5 : 16)], i * 3);
    const points = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)), new THREE.PointsMaterial({size, map:new THREE.CanvasTexture(cv), transparent:true, opacity, depthWrite:false}));
    points.frustumCulled = false; points.userData.home = at.slice(); camera.add(points); return points;
  });
  scene.add(camera);
  const rim = new THREE.DirectionalLight('#8fc4ff', 0); rim.position.set(8, 3, -10); scene.add(rim);

  let palette;
  function theme() {
    const {theme:name, scene:place} = document.body.dataset, full = name === 'scene', dark = name === 'night' || full && DARK.includes(place);
    const p = full ? SCENE[place] || (dark ? VIVID : PALETTES.paper) : PALETTES[name] || PALETTES.paper;
    palette = NAMES.map(n => new THREE.Color(p[n]));
    wires.material.color.copy(palette[C.ink]);
    scene.environmentIntensity = dark ? .75 : 1.05;
    rim.intensity = dark ? 5 : 0;
    dust.forEach(d => { d.material.color.set(dark ? '#ffe9b8' : '#ffffff'); });
  }
  theme(); addEventListener('themechange', theme);

  /* Page position to stage */
  const sections = [...document.querySelectorAll('[data-stage]')].map(el => ({el, stage:stages[el.dataset.stage], side:el.dataset.side}));
  let W = 1, H = 1, tops = [], narrow = false, sharp = Math.min(devicePixelRatio, 2), slow = 0;
  function resize() {
    W = innerWidth; H = innerHeight; narrow = W <= 760;
    renderer.setPixelRatio(sharp); renderer.setSize(W, H, false);
    camera.aspect = W / H;
    tops = sections.map(s => s.el.getBoundingClientRect().top + scrollY);
  }
  resize(); addEventListener('resize', resize); new ResizeObserver(resize).observe($('main'));

  // Where the object sits on screen (as a share of the window) and how far back the camera stands
  function frame(s) {
    const g = s.stage, center = s.side === 'center';
    const box = narrow ? {x:.5, y:.31, w:.9, h:.42} : center ? {x:.5, y:.38, w:.8, h:.5} : {x:s.side === 'right' ? .71 : .29, y:.52, w:.54, h:.86};
    const t = 2 * Math.tan(camera.fov * Math.PI / 360);
    let h = g.h; if (g === stages.helix) h = narrow ? 9 : 12;
    return {x:box.x, y:box.y, d:Math.max(h / (t * box.h), g.w / (t * camera.aspect * box.w))};
  }

  /* Pointer */
  const ptr = {x:0, y:0, in:false, down:false, moved:0, sx:0, sy:0, item:-1};
  const turn = {yaw:0, pitch:0, vy:0, auto:0};
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), O = new THREE.Vector3(), D = new THREE.Vector3(), tmp = new THREE.Vector3();
  let current = sections[0], settled = true;
  const pos = new Float32Array(N * 3), rad = new Float32Array(N), col = new Float32Array(N * 3), A = new Buffers(), B = new Buffers();
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = (hash(i, k) - .5) * 26;

  function aim() {
    ndc.set(ptr.x / W * 2 - 1, 1 - ptr.y / H * 2); ray.setFromCamera(ndc, camera);
    inv.copy(root.matrixWorld).invert(); O.copy(ray.ray.origin).applyMatrix4(inv); D.copy(ray.ray.direction).transformDirection(inv);
  }
  function pick() {
    aim();
    let best = -1, near = Infinity;
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3] - O.x, y = pos[i * 3 + 1] - O.y, z = pos[i * 3 + 2] - O.z, t = x * D.x + y * D.y + z * D.z;
      const r = rad[i] * 1.25 + .05;
      if (t < near && x * x + y * y + z * z - t * t < r * r && current.stage.item(i) >= 0) { near = t; best = i; }
    }
    return best < 0 ? -1 : current.stage.item(best);
  }
  function release() { ptr.down = false; chain.held = -1; chain.to = null; canvas.classList.remove('dragging'); }
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    Object.assign(ptr, {x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, in:true, down:true, moved:0});
    ptr.item = settled ? pick() : -1;
    if (current.stage === stages.peptide && ptr.item >= 0 && ptr.item < 99) chain.held = ptr.item;
    canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', e => {
    const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.in = true;
    if (!ptr.down) return;
    ptr.moved = Math.max(ptr.moved, Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy));
    if (chain.held < 0) { turn.yaw += dx * .008; turn.vy = dx * .008 * 60; turn.pitch = clamp(turn.pitch + dy * .005, -.9, .9); }
  });
  canvas.addEventListener('pointerup', e => {
    if (ptr.down && ptr.moved < 6 && ptr.item >= 0) current.stage.click?.(ptr.item);
    release(); if (e.pointerType !== 'mouse') { ptr.touchUntil = performance.now() + 2200; }
  });
  canvas.addEventListener('pointercancel', () => { release(); ptr.in = false; });
  canvas.addEventListener('pointerleave', () => { if (!ptr.down) ptr.in = false; });

  /* Labels */
  const layer = $('labels'), pool = [], tip = $('tip');
  function drawLabels(list) {
    const seen = [];
    list.forEach((l, i) => {
      const el = pool[i] || (pool[i] = layer.appendChild(document.createElement('span')));
      tmp.set(...l.p).applyMatrix4(root.matrixWorld); tmp.x += l.dx || 0; tmp.project(camera);
      const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H;
      const hide = l.shy && seen.some(s => Math.abs(s[0] - x) < 30 && Math.abs(s[1] - y) < 20);
      el.hidden = hide; if (hide) return;
      if (l.cls === 'ion') seen.push([x, y]);
      if (el.textContent !== l.text) el.textContent = l.text;
      if (el.className !== l.cls) el.className = l.cls;
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${l.dx ? 0 : -50}%,-50%)`;
    });
    for (let i = list.length; i < pool.length; i++) pool[i].hidden = true;
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3(), sc = new THREE.Vector3(), tint = new THREE.Color();
  function stick(i, a, b, r, c) {
    va.set(...a); vb.set(...b); const l = va.distanceTo(vb);
    q.setFromUnitVectors(up, tmp.copy(vb).sub(va).normalize());
    m4.compose(va.add(vb).multiplyScalar(.5), q, sc.set(r, l, r)); sticks.setMatrixAt(i, m4); sticks.setColorAt(i, palette[c]);
  }

  function announce() {
    document.body.dataset.scene = current.el.dataset.stage; theme();
    dispatchEvent(new CustomEvent('scenechange', {detail:current.el.id}));
    setTimeout(() => { document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor; }, 750);
  }
  announce();

  // A picture to keep: the peptide, its letters, its weight
  $('save').addEventListener('click', () => {
    const S = 1080, cv = document.createElement('canvas'), g = cv.getContext('2d'), css = getComputedStyle(document.body);
    cv.width = S; cv.height = 1350;
    g.fillStyle = css.getPropertyValue('--paper'); g.fillRect(0, 0, S, 1350);
    const seen = dust.map(d => d.visible); dust.forEach(d => { d.visible = false; });
    renderer.setPixelRatio(1); renderer.setSize(S, S, false);
    camera.aspect = 1; camera.clearViewOffset(); camera.position.z = 11.4 / (2 * Math.tan(camera.fov * Math.PI / 360)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    root.rotation.set(0, 0, 0); root.updateMatrixWorld();
    renderer.render(scene, camera); g.drawImage(canvas, 0, 40);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    chain.p.forEach((p, i) => {
      tmp.set(...p).project(camera); const x = (tmp.x + 1) / 2 * S, y = (1 - tmp.y) / 2 * S + 40;
      g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x, y, 25, 0, TAU); g.fill();
      g.fillStyle = '#14302a'; g.font = '600 32px "Source Sans", sans-serif'; g.fillText(seq[i], x, y + 2);
    });
    g.fillStyle = css.getPropertyValue('--ink'); let size = 130;
    do { size -= 4; g.font = `600 ${size}px "Source Sans", sans-serif`; } while (g.measureText(seq).width > S - 140);
    g.fillText(seq, S / 2, 1150);
    const mass = [...seq].reduce((a, c) => a + AMINO[c][2], WATER);
    g.font = '400 36px "Source Sans", sans-serif'; g.fillText(`${seq.length} amino acids, ${mass.toFixed(2)} Da`, S / 2, 1235);
    g.fillText('sharmaditi29.github.io', S / 2, 1290);
    dust.forEach((d, i) => { d.visible = seen[i]; });
    resize();
    cv.toBlob(blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${seq}-peptide.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
  });

  const look = {x:0, y:0};
  let last = performance.now(), entered = null;
  function tick(now) {
    requestAnimationFrame(tick);
    const gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
    // Slow device: draw fewer pixels, then smaller shadows, until it keeps up
    if (gap < 200) slow = Math.max(0, slow + (gap > 22 ? 1 : -1));
    if (slow > 45) {
      slow = 0;
      if (sharp > 1) { sharp = Math.max(1, sharp - .35); resize(); }
      else if (sun.shadow.mapSize.x > 512) { sun.shadow.mapSize.setScalar(sun.shadow.mapSize.x / 2); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    }
    if (!calm) time += dt;

    // Which two stages are we between?
    const y = scrollY + H / 2, half = H * (narrow ? .28 : .42);
    let k = 0; while (k < tops.length - 1 && y > tops[k + 1] - half) k++;
    const next = k, prev = Math.max(0, k - 1), f = k === 0 ? 1 : smooth((y - (tops[k] - half)) / (half * 2));
    const from = sections[prev], to = sections[next];
    const lead = f > .5 ? to : from;
    if (lead !== current || !document.body.dataset.scene) { current = lead; hovered = -1; release(); turn.vy = 0; if (song.timers.length) stopSong(); announce(); }
    settled = f > .85 || f < .15;
    if (settled && entered !== current) { entered = current; current.stage.enter?.(); }

    // Camera and orientation
    const a = frame(from), b = frame(to), g = from.stage, h = to.stage;
    camera.position.set(0, 0, mix(a.d, b.d, f) * (calm ? 1 : 1 - .42 * Math.sin(Math.PI * f)));   // fly through the beads between scenes
    camera.setViewOffset(W, H, (.5 - mix(a.x, b.x, f)) * W, (.5 - mix(a.y, b.y, f)) * H, W, H);
    camera.updateMatrixWorld();
    if (!ptr.down) {
      turn.yaw += turn.vy * dt; turn.vy *= Math.exp(-dt * 2.5);
      if (!current.stage.spin) turn.yaw -= Math.sin(turn.yaw) * (1 - Math.exp(-dt * .9));
      turn.pitch *= Math.exp(-dt * .9);
    }
    if (!calm) turn.auto = current.stage.spin && !ptr.down && hovered < 0 ? turn.auto + dt * current.stage.spin : turn.auto;
    const spinShare = mix(g.spin ? 1 : 0, h.spin ? 1 : 0, f), sway = calm ? 0 : Math.sin(time * .35) * .1;
    root.rotation.set(mix(g.pitch || 0, h.pitch || 0, f) + turn.pitch, 0, mix(g.tilt || 0, h.tilt || 0, f), 'XYZ');
    root.rotateY(mix(g.yaw || 0, h.yaw || 0, f) + turn.yaw + (turn.auto % TAU) * spinShare + sway * (1 - spinShare));
    // Lean towards the pointer
    const k2 = 1 - Math.exp(-dt * 3), lean = ptr.in && !ptr.down && !calm;
    look.x = mix(look.x, lean ? ptr.x / W - .5 : 0, k2); look.y = mix(look.y, lean ? ptr.y / H - .5 : 0, k2);
    root.rotation.x += look.y * .22; root.rotateY(look.x * .3);
    dust.forEach((d, l) => {
      const at = d.geometry.attributes.position, home = d.userData.home, rise = calm ? 0 : time * .12 + scrollY * (l ? .006 : .0025);
      for (let i = 0; i < at.count; i++) { at.array[i * 3] = home[i * 3] - look.x * (l ? 2.4 : 1) + Math.sin(time * .2 + i) * .25; at.array[i * 3 + 1] = ((home[i * 3 + 1] + rise * (1 + hash(i, 50) * .6) + 10) % 20 + 20) % 20 - 10; }
      at.needsUpdate = true;
    });
    root.updateMatrixWorld();

    // Hover
    const active = ptr.in && settled && (!ptr.down || chain.held >= 0);
    if (!ptr.down) hovered = active ? pick() : -1; else aim();
    if (ptr.touchUntil && now > ptr.touchUntil) { ptr.in = false; ptr.touchUntil = 0; }
    canvas.classList.toggle('over', hovered >= 0 && !!current.stage.click);
    if (chain.held >= 0) {
      const p = chain.p[chain.held], t = (p[0] - O.x) * D.x + (p[1] - O.y) * D.y + (p[2] - O.z) * D.z;
      chain.to = [O.x + D.x * t, O.y + D.y * t, O.z + D.z * t];
    }

    // Beads
    if (f < 1) g.fill(A, dt);
    if (f > 0 && !(f < 1 && g === h)) h.fill(B, dt);
    const push = active && current.stage.push;
    for (let i = 0; i < N; i++) {
      const j = i * 3, s = smooth(f * 1.5 - hash(i, 9) * .5), arc = Math.sin(Math.PI * s) * 2.8, ease = calm ? 1 : 1 - Math.exp(-dt * (6 + hash(i, 5) * 7));
      const src = f < 1 ? A : B, dst = f > 0 ? B : A;
      let x = mix(src.p[j], dst.p[j], s) + (hash(i, 1) - .5) * arc * 2, yy = mix(src.p[j + 1], dst.p[j + 1], s) + (hash(i, 2) - .5) * arc * 2, z = mix(src.p[j + 2], dst.p[j + 2], s) + (hash(i, 3) - .5) * arc * 2;
      if (push) {
        const px = x - O.x, py = yy - O.y, pz = z - O.z, t = px * D.x + py * D.y + pz * D.z, ex = px - D.x * t, ey = py - D.y * t, ez = pz - D.z * t, d = Math.hypot(ex, ey, ez) || 1e-3;
        if (d < 1.1) { const w = (1.1 - d) * .9 / d; x += ex * w; yy += ey * w; z += ez * w + (1.1 - d) * .7; }
      }
      pos[j] += (x - pos[j]) * ease; pos[j + 1] += (yy - pos[j + 1]) * ease; pos[j + 2] += (z - pos[j + 2]) * ease;
      rad[i] += (mix(src.r[i], dst.r[i], s) - rad[i]) * ease;
      const c = palette[s > .5 ? dst.c[i] : src.c[i]];
      col[j] += (c.r - col[j]) * ease; col[j + 1] += (c.g - col[j + 1]) * ease; col[j + 2] += (c.b - col[j + 2]) * ease;
      const e = beads.instanceMatrix.array, m = i * 16;
      e[m] = e[m + 5] = e[m + 10] = rad[i]; e[m + 15] = 1; e[m + 12] = pos[j]; e[m + 13] = pos[j + 1]; e[m + 14] = pos[j + 2];
      beads.instanceColor.setXYZ(i, col[j], col[j + 1], col[j + 2]);
    }
    beads.instanceMatrix.needsUpdate = beads.instanceColor.needsUpdate = true;

    // Extras belonging to a single stage
    const share = s => clamp(((g === s ? 1 - f : 0) + (h === s ? f : 0)) * 3 - 2);
    const pep = share(stages.peptide), web = share(stages.network);
    sticks.visible = pep > 0;
    if (pep > 0) {
      for (let i = 0; i < seq.length - 1; i++) stick(i, chain.p[i], chain.p[i + 1], broken && i === cut - 1 ? .0001 : .13 * pep, C.bone);
      stick(seq.length - 1, chain.p[chain.link()], chain.anchor(), .09 * pep, C.copper);
      sticks.count = seq.length; sticks.instanceMatrix.needsUpdate = sticks.instanceColor.needsUpdate = true;
    }
    wires.visible = web > 0; wires.material.opacity = web * .3;

    drawLabels(share(current.stage) > .6 && current.stage.labels ? current.stage.labels() : []);
    const text = hovered >= 0 && chain.held < 0 && current.stage.tip ? current.stage.tip(hovered) : '';
    tip.hidden = !text;
    if (text) {
      if (tip.textContent !== text) tip.textContent = text;
      const w = tip.offsetWidth, ty = ptr.y > 90 ? ptr.y - tip.offsetHeight - 16 : ptr.y + 24;
      tip.style.transform = `translate(${clamp(ptr.x - w / 2, 8, W - w - 8)}px,${ty}px)`;
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
  document.body.classList.add('has-world');
}

start().catch(error => { console.warn('3D view unavailable', error); document.body.classList.add('no-world'); if (document.body.dataset.theme === 'scene') document.body.dataset.theme = 'paper'; });
