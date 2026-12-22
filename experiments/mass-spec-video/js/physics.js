// Physics core. No drawing here, SI units unless a name says otherwise.
var MS = globalThis.MS || (globalThis.MS = {});
{
const E = 1.602176634e-19, U = 1.66053907e-27, KB = 1.380649e-23, EPS0 = 8.8541878e-12;
const PROTON = 1.0072765, WATER = 18.0105647, CO = 27.9949146;

// Monoisotopic residue masses, Da
const RES = {G:57.02146,A:71.03711,S:87.03203,P:97.05276,V:99.06841,T:101.04768,C:103.00919,L:113.08406,I:113.08406,
  N:114.04293,D:115.02694,Q:128.05858,K:128.09496,E:129.04259,M:131.04049,H:137.05891,F:147.06841,R:156.10111,Y:163.06333,W:186.07931};
const NAMES = {G:'glycine',A:'alanine',S:'serine',P:'proline',V:'valine',T:'threonine',C:'cysteine',L:'leucine',I:'isoleucine',
  N:'asparagine',D:'aspartate',Q:'glutamine',K:'lysine',E:'glutamate',M:'methionine',H:'histidine',F:'phenylalanine',R:'arginine',Y:'tyrosine',W:'tryptophan'};

const clean = s => (s || '').toUpperCase().replace(/[^GASPVTCLINDQKEMHFRYW]/g, '');
const mass = s => [...s].reduce((m, c) => m + RES[c], WATER);
const mz = (s, z = 1) => (mass(s) + z * PROTON) / z;
const basic = s => 1 + [...s].filter(c => 'KRH'.includes(c)).length;       // N-terminus plus basic side chains

function fragments(s) {                                                    // singly charged b and y ions
  const out = []; let b = 0;
  for (let i = 1; i < s.length; i++) {
    b += RES[s[i - 1]];
    out.push({type:'b', n:i, bond:i, mz:b + PROTON});
    out.push({type:'y', n:s.length - i, bond:i, mz:mass(s) - b + PROTON});
  }
  return out;
}

// Teaching model of beam-type (HCD) fragmentation. m/z values are exact; intensities follow well-known trends only.
function msms(s, z, nce) {
  const L = s.length, alive = 1 / (1 + Math.exp((nce - 21) / 2.6)), out = [];
  const over = Math.max(0, nce - 30), P = [];
  for (const f of fragments(s)) {
    const left = s[f.bond - 1], right = s[f.bond];
    let w = 1;
    if (right === 'P') w *= 2.6;
    if (left === 'P') w *= .25;
    if ('DE'.includes(left)) w *= 1.35;
    w *= .55 + .9 * Math.sin(Math.PI * f.bond / L);
    if (f.type === 'b') { if (f.n === 1) w = 0; w *= .55 * Math.exp(-Math.max(0, nce - 27) / 11); if (f.n === 2) w *= 1.6; }
    w *= Math.exp(-over / 13 * f.n / L * 3);
    if (f.type === 'y' && f.n === 1) w *= .6 + over / 14;
    P.push({...f, w:w * (1 - alive)});
  }
  const top = Math.max(...P.map(p => p.w), 1e-9), scale = 1 - alive;
  for (const p of P) out.push({...p, i:p.w / top * scale});
  const b2 = out.find(p => p.type === 'b' && p.n === 2);
  if (b2) out.push({type:'a', n:2, bond:2, mz:b2.mz - CO, i:Math.min(1, b2.i * (.35 + over / 30))});
  out.push({type:'M', n:0, bond:0, mz:mz(s, z), i:alive});
  const seen = new Set(out.filter(p => p.i > .06 && (p.type === 'b' || p.type === 'y')).map(p => p.bond));
  return {peaks:out, alive, seen, coverage:seen.size / (L - 1)};
}

// ---------- Quadrupole: Mathieu equation ----------
const OMEGA = f => 2 * Math.PI * f;
const qOf = (mz, V, r0, f) => 4 * E * V / (mz * U * r0 * r0 * OMEGA(f) ** 2);
const aOf = (mz, Udc, r0, f) => 8 * E * Udc / (mz * U * r0 * r0 * OMEGA(f) ** 2);
const TIP = {q:.70600, a:.23699};
function trace(a, q) {                                                     // Floquet trace over one RF period
  const n = 60, h = Math.PI / n, acc = (x, t) => -(a - 2 * q * Math.cos(2 * t)) * x;
  const run = (x, v) => { for (let i = 0, t = 0; i < n; i++, t += h) {
    const k1 = v, l1 = acc(x, t), k2 = v + h/2*l1, l2 = acc(x + h/2*k1, t + h/2), k3 = v + h/2*l2, l3 = acc(x + h/2*k2, t + h/2), k4 = v + h*l3, l4 = acc(x + h*k3, t + h);
    x += h/6*(k1 + 2*k2 + 2*k3 + k4); v += h/6*(l1 + 2*l2 + 2*l3 + l4); } return [x, v]; };
  return run(1, 0)[0] + run(0, 1)[1];
}
const stable = (a, q) => Math.abs(trace(a, q)) < 2 && Math.abs(trace(-a, -q)) < 2;
function passband(Udc, V, r0, f, lo = 20, hi = 2010) {                      // edges of the transmitted m/z window
  const ok = m => stable(aOf(m, Udc, r0, f), qOf(m, V, r0, f));
  const edge = (bad, good) => { for (let i = 0; i < 22; i++) { const c = (bad + good) / 2; ok(c) ? good = c : bad = c; } return good; };
  const apex = 4 * E * V / (TIP.q * U * r0 * r0 * OMEGA(f) ** 2);
  let seed = null;
  for (const m of [apex, apex * .999, apex * 1.001, apex * 1.01, apex * .99, apex * 1.1, apex * 1.6]) if (m > lo && m < hi && ok(m)) { seed = m; break; }
  if (seed === null) return null;
  const down = ok(lo) ? lo : edge(lo, seed);
  return {lo:down, hi:ok(hi) ? hi : edge(hi, seed)};
}
const rfFor = (mz, r0, f, q = TIP.q) => q * mz * U * r0 * r0 * OMEGA(f) ** 2 / (4 * E);
const dcFor = (mz, r0, f, a = TIP.a) => a * mz * U * r0 * r0 * OMEGA(f) ** 2 / (8 * E);

// ---------- Orbitrap: quadro-logarithmic field ----------
// R1, R2 published for the high-field trap. Rm keeps the standard trap's Rm/R2 ratio (22/15).
const ORBI = {R1:.005, R2:.010, Rm:.010 * 22 / 15, U:4000};
const orbK = (g = ORBI) => 2 * g.U / (g.Rm ** 2 * Math.log(g.R2 / g.R1) - (g.R2 ** 2 - g.R1 ** 2) / 2);
const orbF = (mz, g = ORBI) => Math.sqrt(orbK(g) * E / (mz * U)) / (2 * Math.PI);        // axial frequency, Hz
const orbSpin = (r, g = ORBI) => Math.sqrt(((g.Rm / r) ** 2 - 1) / 2);                    // rotation / axial frequency
const orbZ = (r, R, Rm) => Math.sqrt(Math.max(0, (r * r - R * R) / 2 + Rm * Rm * Math.log(R / r)));  // electrode profile
const orbR = (mz, T, g = ORBI) => orbF(mz, g) * T / 2;                                    // resolving power, T in s
const line = x => { x *= 2; const d = 1 - x * x; return Math.abs(x) < 1e-6 ? 1 : Math.abs(d) < 1e-6 ? .5 : Math.sin(Math.PI * x) / (Math.PI * x) / d; };
function orbSpectrum(ions, T, lo, hi, n, g = ORBI) {                       // closed-form apodised absorption spectrum
  const fs = ions.map(i => [orbF(i.mz, g), i.i]), out = new Float32Array(n);
  for (let k = 0; k < n; k++) { const f = orbF(lo + (hi - lo) * k / (n - 1), g); let s = 0; for (const [fi, a] of fs) s += a * line((f - fi) * T); out[k] = s; }
  return out;
}

// ---------- Time of flight with a single-stage mirror ----------
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
const tofSpeed = (mz, volts) => Math.sqrt(2 * E * volts / (mz * U));
function tofTimes(mz, {volts, L, mirror, push}, n = 600, seed = 1) {        // mirror and push in V/m; mirror 0 = off
  const r = rnd(seed), m = mz * U, sv = .1 * Math.sqrt(KB * 300 / m), out = [];
  for (let i = 0; i < n; i++) {
    const K = E * (volts + gauss(r) * 3.5e-4 * push), v = Math.sqrt(2 * K / m);
    let t = L / v; if (mirror) t += 2 * m * v / (E * mirror);
    out.push(t + m * gauss(r) * sv / (E * push) + gauss(r) * .25e-9);
  }
  return out;
}
function tofR(times) {
  const s = [...times].sort((a, b) => a - b), n = s.length, q = p => s[Math.floor(p * (n - 1))];
  return q(.5) / (2 * (q(.88) - q(.12)));                                  // central 76 % of a gaussian spans one FWHM
}

// ---------- Ion trap ----------
const trapEject = (V, r0, f, q = .88) => 4 * E * V / (q * U * r0 * r0 * OMEGA(f) ** 2);
const lowMassCut = (mz, q) => mz * q / .908;
const wellDepth = (q, V) => q * V / 8;

// ---------- Electrospray ----------
const rayleigh = (R, gamma = .05) => 8 * Math.PI / E * Math.sqrt(EPS0 * gamma * R ** 3);  // charges a droplet can hold

const isotopes = (m, n = 5) => { const l = m * .000556; let p = Math.exp(-l), o = []; for (let k = 0; k < n; k++) { o.push(p); p *= l / (k + 1); } const t = Math.max(...o); return o.map(x => x / t); };

MS.ph = {E, U, KB, PROTON, WATER, CO, RES, NAMES, clean, mass, mz, basic, fragments, msms, qOf, aOf, TIP, trace, stable, passband, rfFor, dcFor,
  ORBI, orbK, orbF, orbSpin, orbZ, orbR, orbSpectrum, line, tofSpeed, tofTimes, tofR, trapEject, lowMassCut, wellDepth, rayleigh, isotopes, rnd, gauss};
}
