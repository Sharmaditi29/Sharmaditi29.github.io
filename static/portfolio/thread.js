// One red thread, drawn as a single line of points that re-forms for each section of the page.
(() => {
  const canvas = document.getElementById('thread'), ctx = canvas.getContext('2d');
  const main = document.querySelector('main'), sections = [...document.querySelectorAll('[data-shape]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const N = 1300, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
  document.documentElement.classList.add('threaded');

  // A pen that records points: x, y, z, width, over-under, group
  function pen() {
    const pts = [], labels = [];
    const api = {pts, labels, w: 1, o: 0, g: -1,
      to(x, y, z = 0) { pts.push([x, y, z, api.w, api.o, api.g]); return api; },
      hop(x, y, z = 0) { const w = api.w, l = pts.at(-1); api.w = 0; if (l) api.to(l[0], l[1], l[2]); api.to(x, y, z); api.w = w; return api.to(x, y, z); },
      ring(x, y, r, from = 0) { for (let i = 0; i <= 31; i++) api.to(x + r * Math.cos(from + TAU * i / 28), y + r * Math.sin(from + TAU * i / 28)); return api; },
      label(text, x, y, more) { labels.push({text, x, y, z: 0, ...more}); return api; }};
    return api;
  }
  // Spread N points evenly along the drawn length; each hidden hop gets just enough points to stay hidden.
  function finish(p, extra = {}) {
    const src = p.pts, at = [0], hidden = i => !src[i - 1][3] && !src[i][3];
    const cost = src.map((b, i) => { if (!i) return 0; const a = src[i - 1]; return a[3] && b[3] ? Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * (Math.abs(b[0]) > 600 || Math.abs(a[0]) > 600 ? .15 : 1) : 0; });
    const hops = src.filter((_, i) => i && hidden(i)).length, each = 2.2 * cost.reduce((a, b) => a + b, 0) / (N - 1 - 2.2 * hops);
    for (let i = 1; i < src.length; i++) at.push(at[i - 1] + (hidden(i) ? each : cost[i]) + 1e-6);
    const out = [], total = at.at(-1); let k = 1;
    for (let i = 0; i < N; i++) {
      const d = total * i / (N - 1);
      while (k < at.length - 1 && at[k] < d) k++;
      const f = clamp((d - at[k - 1]) / (at[k] - at[k - 1])), a = src[k - 1], b = src[k];
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] && b[3] ? a[3] : 0, a[4], a[5]]);
    }
    return {pts: out, labels: p.labels, spin: 0, w: 420, h: 330, ...extra};
  }

  // Handwriting. Each letter joins the next at the baseline.
  const GLYPHS = {
    a: ['M0 0C25-4 38-70 62-92C74-102 92-100 98-86C84-104 62-102 46-88C26-70 18-44 24-22C30 2 56 6 74-14C90-32 98-62 98-86C96-60 92-40 96-18C100 4 118 4 134 0', 134],
    d: ['M0 0C25-4 38-70 62-92C74-102 92-100 98-86C84-104 62-102 46-88C26-70 18-44 24-22C30 2 56 6 74-14C92-34 100-90 102-196C100-120 94-50 97-18C101 4 118 4 134 0', 134],
    i: ['M0 0C20-6 34-60 40-98C36-60 32-38 36-16C41 4 58 4 74 0', 74, [42, -138]],
    t: ['M0 0C22-8 36-80 42-168L41-104L12-102L78-106L41-104C37-60 34-38 38-16C43 4 60 4 78 0', 78],
    s: ['M0 0C28-8 46-60 54-108C56-78 90-58 84-24C80 4 48 8 30-10C48 8 84 4 112 0', 112],
    h: ['M0 0C40-20 74-120 66-180C62-206 42-200 38-168C32-110 34-50 33 0C36-44 52-96 76-98C96-98 92-56 91-26C91 4 108 4 124 0', 124],
    r: ['M0 0C18-8 28-64 32-110C40-94 58-90 78-95C66-72 62-44 65-20C68 4 84 4 100 0', 100],
    m: ['M0 0C16-8 24-60 28-98C30-60 28-30 27 0C31-50 46-98 65-98C83-98 78-50 77 0C81-50 96-98 115-98C133-98 129-56 128-24C128 4 144 4 160 0', 160]
  };
  const svgPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  function write(p, word, x, y, s) {
    for (const letter of word) {
      const [d, advance, dot] = GLYPHS[letter], put = (gx, gy) => p.to(x + (gx - gy * .16) * s, y + gy * s);
      svgPath.setAttribute('d', d);
      const length = svgPath.getTotalLength();
      for (let q = 0; q <= length; q += 5) { const pt = svgPath.getPointAtLength(q); put(pt.x, pt.y); }
      if (dot) { const dx = x + (dot[0] - dot[1] * .16) * s, dy = y + dot[1] * s; p.hop(dx + 3, dy).ring(dx, dy, 3).hop(x + advance * s - 7, y).to(x + advance * s, y); }
      x += advance * s;
    }
    return x;
  }
  const span = (word, s) => [...word].reduce((sum, l) => sum + GLYPHS[l][1] * s, 0);

  const MASS = {G:57.02, A:71.04, S:87.03, P:97.05, V:99.07, T:101.05, C:103.01, L:113.08, I:113.08, N:114.04, D:115.03, Q:128.06, K:128.09, E:129.04, M:131.04, H:137.06, F:147.07, R:156.10, Y:163.06, W:186.08};
  const MINE = 'ADITISHARMA';
  let peptide = MINE;

  const make = {
    name(narrow) {
      const p = pen();
      if (narrow) {
        const s = .56, a = span('aditi', s), b = span('sharma', s);
        p.to(-900, -20).to(-a / 2 - 30, -20);
        let x = write(p, 'aditi', -a / 2, -20, s);
        p.to(x + 30, -20).to(900, -20).hop(-900, 110).to(-b / 2 - 30, 110); // off the right edge, back in from the left
        x = write(p, 'sharma', -b / 2, 110, s);
        p.to(x + 40, 110).to(900, 110);
        return finish(p, {w: 440, h: 270});
      }
      const s = .5, gap = 46, total = span('aditi', s) + gap + span('sharma', s);
      p.to(-1600, 40).to(-total / 2 - 30, 40);
      let x = write(p, 'aditi', -total / 2, 40, s);
      x = write(p, 'sharma', x + gap, 40, s);
      p.to(x + 30, 40).to(1600, 40);
      return finish(p, {w: total + 10, h: 170});
    },
    // Two strands with rungs: out along one, back along the other
    dna() {
      const p = pen(), L = 400, R = 62, turns = 2.4, steps = 240;
      const at = (t, side) => { const a = t * turns * TAU + side * Math.PI * .86; return [(t - .5) * L, R * Math.cos(a), R * Math.sin(a)]; };
      p.o = 1;
      for (let i = 0; i <= steps; i++) {
        p.to(...at(i / steps, 0));
        if (i % 10 === 5) { p.w = .5; p.o = 0; p.to(...at(i / steps, 0)).to(...at(i / steps, 1)).to(...at(i / steps, 0)); p.w = 1; p.o = 1; p.to(...at(i / steps, 0)); }
      }
      p.o = 1; p.hop(...at(1, 1));
      for (let i = steps; i >= 0; i--) p.to(...at(i / steps, 1));
      return finish(p, {turn: 1, tilt: -.42, h: 300});
    },
    // RNA above, a peptide below, one crosslink between them
    crosslink() {
      const p = pen(), wave = x => -78 + 13 * Math.sin(x / 34), step = 34, r = 17, drop = k => 62 + (k % 2 ? 7 : -7);
      for (let x = -190; x <= 190; x += 2) {
        p.to(x, wave(x));
        if (x && x % 20 === 0) { p.w = .55; p.to(x, wave(x)).to(x, wave(x) - 24).to(x, wave(x)); p.w = 1; p.to(x, wave(x)); }
        if (x === 0) p.to(0, drop(5) - r).to(0, wave(0));
      }
      p.hop(-5 * step - r, drop(0));
      [...MINE].forEach((letter, k) => { const x = (k - 5) * step; if (k) p.hop(x - r, drop(k)); p.ring(x, drop(k), r, Math.PI).label(letter, x, drop(k)); });
      p.label('RNA', 190, -44, {align: 'right', soft: 1}).label('protein', 190, 108, {align: 'right', soft: 1});
      return finish(p, {h: 260});
    },
    // A ladder of peaks: each gap is as wide as that amino acid is heavy
    spectrum() {
      const p = pen(), total = [...peptide].reduce((sum, l) => sum + MASS[l], 0), n = peptide.length;
      let mass = 0;
      p.to(-205, 90);
      for (let i = 0; i <= n; i++) {
        const x = -185 + 370 * mass / total, height = 45 + 150 * Math.pow(Math.sin(Math.PI * (i + .6) / (n + 1.2)), 1.3) * (.62 + .38 * Math.abs(Math.sin(i * 2.4 + 1)));
        p.to(x, 90).to(x, 90 - height).to(x, 90);
        if (i < n) { const m = MASS[peptide[i]]; p.label(peptide[i], x + 185 * m / total, 114); mass += m; }
      }
      p.to(205, 90);
      return finish(p, {h: 280});
    },
    // Saccharin
    molecule() {
      const p = pen(), c = -70, r = 78, v = k => [c + r * Math.cos(k * TAU / 6 - TAU / 12), r * Math.sin(k * TAU / 6 - TAU / 12)];
      const C = [72, -64], NH = [122, 6], S = [72, 72];
      const bond = (a, b, n = .16) => { const dx = b[0] - a[0], dy = b[1] - a[1]; p.hop(a[0] + dx * n, a[1] + dy * n).to(b[0] - dx * n, b[1] - dy * n); };
      const trim = (a, b, s, e) => { const l = Math.hypot(b[0]-a[0], b[1]-a[1]); return [[a[0] + (b[0]-a[0]) * s / l, a[1] + (b[1]-a[1]) * s / l], [b[0] - (b[0]-a[0]) * e / l, b[1] - (b[1]-a[1]) * e / l]]; };
      const line = (a, b, s = 0, e = 0) => { const [f, t] = trim(a, b, s, e); p.hop(...f).to(...t); };
      p.to(...v(0)); for (let k = 5; k >= 0; k--) p.to(...v(k));
      for (const k of [1, 3, 5]) { const a = v(k), b = v(k + 1), q = .8; bond([c + (a[0]-c)*q, a[1]*q], [c + (b[0]-c)*q, b[1]*q], .06); }
      line(v(0), C); line(C, NH, 0, 19); line(NH, S, 19, 15); line(S, v(1), 15, 0);
      const O1 = [98, -132], O2 = [44, 136], O3 = [126, 118];
      const double = (a, b, s) => { const l = Math.hypot(b[0]-a[0], b[1]-a[1]), nx = -(b[1]-a[1]) / l * 4.5, ny = (b[0]-a[0]) / l * 4.5; for (const m of [1, -1]) line([a[0]+nx*m, a[1]+ny*m], [b[0]+nx*m, b[1]+ny*m], s, 15); };
      double(C, O1, 0); double(S, O2, 15); double(S, O3, 15);
      p.label('O', ...O1, {big: 1}).label('O', ...O2, {big: 1}).label('O', ...O3, {big: 1}).label('S', ...S, {big: 1}).label('NH', ...NH, {big: 1});
      return finish(p, {sway: .5, w: 380, h: 320});
    },
    // Five publications on a shelf
    books() {
      const p = pen(), books = [[44, 176, '2023'], [58, 208, '2021'], [38, 160, '2020'], [50, 190, '2018'], [54, 172, '2017']];
      let x = -168; p.to(-205, 95).to(x, 95);
      books.forEach(([w, h, year], i) => {
        const lean = i === 4 ? .2 : 0, c = Math.cos(lean), s = Math.sin(lean), put = (a, b) => p.to(x + a * c + b * s, 95 + a * s * 0 - b * c + (w - a) * s * 0);
        p.g = i;
        if (lean) x += 8;
        put(0, 0); put(0, h); put(w, h); put(w, 0); put(0, 0); put(0, h * .16); put(w, h * .16); put(w, 0);
        p.label(year, x + w / 2 * c + h * .58 * s, 95 - h * .58 * c, {turned: -Math.PI / 2 + lean, group: i});
        x += w * c + 6; p.g = -1; p.to(x, 95);
      });
      p.to(205, 95);
      return finish(p, {h: 280});
    },
    // Four cities
    journey() {
      const p = pen(), stops = [[-172, 'Solan'], [-82, 'New Delhi'], [88, 'Munich'], [172, 'Bremen']], y = 70;
      stops.forEach(([x, city], i) => {
        p.ring(x, y, 8, -Math.PI / 2).label(city, x, y + 34);
        const next = stops[i + 1]; if (!next) return;
        const half = (next[0] - x) / 2, rise = [70, 100, 66][i];
        for (let k = 0; k <= 60; k += .25) {
          const a = Math.PI * k / 60, bx = x + half - half * Math.cos(a), by = y - 8 - rise * Math.sin(a);
          const loop = i === 1 ? TAU * ease(clamp((k / 60 - .37) / .26)) : 0;
          p.to(bx + 40 * Math.sin(loop), by - 30 * (1 - Math.cos(loop)));
        }
      });
      return finish(p, {h: 300});
    },
    // An ion circling and swinging along the spindle of an Orbitrap
    orbit() {
      const p = pen(), steps = 1100; p.o = 1;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, x = 165 * Math.sin(t * TAU * 1.25 - Math.PI / 2), r = 98 - 46 * (x / 165) ** 2, a = t * TAU * 13;
        p.to(x, r * Math.cos(a), r * Math.sin(a));
      }
      return finish(p, {turn: 1, tilt: -.12, yaw: .5, h: 280});
    },
    // A paper plane, still on its thread
    plane() {
      const p = pen(), nose = [178, -112], left = [-104, -34], notch = [8, 16], tail = [62, 104];
      const b = [[-900, 150], [-260, 210], [-150, 60], [-60, 80]], c = [[-60, 80], [30, 100], [-10, 150], [-60, 128]], d = [[-60, 128], [-110, 104], [-50, 50], notch];
      for (const q of [b, c, d]) for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; p.to(...[0, 1].map(k => u*u*u*q[0][k] + 3*u*u*t*q[1][k] + 3*u*t*t*q[2][k] + t*t*t*q[3][k])); }
      p.to(...left).to(...nose).to(...tail).to(...notch).to(...nose);
      return finish(p, {w: 400, h: 330});
    }
  };

  let W, H, dpr, narrow, shapes, thick;
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    narrow = innerWidth < 820;
    const box = main.getBoundingClientRect();
    shapes = sections.map(section => {
      const kind = section.dataset.shape, shape = make[kind](narrow), hero = kind === 'name';
      const room = narrow ? [W - 32, H - 24] : hero ? [box.width * .96, H * .4] : [box.width * .5, H * .68];
      shape.s = Math.min(room[0] / shape.w, room[1] / shape.h, hero ? 9 : 1.75);
      shape.x = narrow || hero ? W / 2 : box.left + box.width * (section.dataset.side === 'left' ? .26 : .74);
      shape.y = narrow ? H / 2 + (hero ? -10 * shape.s : 0) : hero ? H * .37 : H * .53;
      return shape;
    });
    thick = narrow ? 3.4 : clamp(W / 270, 3.8, 5.4);
    wake();
  }

  // Where the reader is: a whole number means one shape, fully formed
  const reading = () => { const H = innerHeight; return sections.slice(1).reduce((sum, s) => sum + clamp((H * (narrow ? .92 : .82) - s.getBoundingClientRect().top) / (H * (narrow ? .46 : .52))), 0); };

  const T = new Float32Array(N * 5), off = new Float32Array(N * 2), vel = new Float32Array(N * 2), grip = new Float32Array(N), lift = [0, 0, 0, 0, 0];
  narrow = innerWidth < 820;
  let scene = reading(), clock = 0, last = 0, reveal = scene > .2 || calm.matches ? 1 : 0, running = 0, stir = 0, held = null, raised = -1;
  const mouse = {x: 0, y: 0};

  function place(shape, x, y, z, g, out) {
    if (g >= 0) y -= lift[g] * 26;
    if (shape.turn) { const a = clock * .45, c = Math.cos(a), s = Math.sin(a); [y, z] = [y * c - z * s, y * s + z * c]; }
    const yaw = (shape.yaw || 0) + (shape.sway ? Math.sin(clock * .6) * shape.sway : 0);
    if (yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); [x, z] = [x * c + z * s, z * c - x * s]; }
    if (shape.tilt) { const c = Math.cos(shape.tilt), s = Math.sin(shape.tilt); [x, y] = [x * c - y * s, x * s + y * c]; }
    const f = shape.s * 900 / (900 - z);
    out[0] = shape.x + x * f; out[1] = shape.y + y * f; out[2] = z;
    return out;
  }

  const A = [0, 0, 0], B = [0, 0, 0];
  function aim() {
    const k = Math.min(Math.floor(scene), shapes.length - 1), part = scene - k, from = shapes[k], to = shapes[k + 1];
    for (let i = 0; i < N; i++) {
      const a = from.pts[i], j = i * 5; place(from, a[0], a[1], a[2], a[5], A);
      let x = A[0], y = A[1], z = A[2], w = a[3], o = a[4];
      if (part > .0005 && to) {
        const b = to.pts[i], t = ease(clamp(part * 1.6 - .6 * i / N)), loose = Math.sin(Math.PI * t) * (calm.matches ? 0 : 1); place(to, b[0], b[1], b[2], b[5], B);
        x += (B[0] - x) * t + loose * Math.sin(i * .021 + clock * .8) * 34; y += (B[1] - y) * t + loose * Math.cos(i * .017 + 1) * 34;
        z += (B[2] - z) * t; w += (b[3] - w) * t; o += (b[4] - o) * t;
      }
      T[j] = x; T[j + 1] = y; T[j + 2] = z; T[j + 3] = w; T[j + 4] = o;
    }
  }

  // The thread is springy: each point is tugged home and by its neighbours
  function swing() {
    stir = 0;
    for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) {
      const j = i * 2 + c, before = i ? off[j - 2] : off[j], after = i < N - 1 ? off[j + 2] : off[j];
      let pull = -.045 * off[j] + .42 * (before + after - 2 * off[j]);
      if (held) pull += grip[i] * .3 * ((c ? mouse.y - held.y : mouse.x - held.x) * grip[i] - off[j]);
      vel[j] = (vel[j] + pull) * .93;
    }
    for (let j = 0; j < N * 2; j++) { off[j] += vel[j]; stir = Math.max(stir, Math.abs(off[j]), Math.abs(vel[j]) * 4); }
  }

  let colors;
  const readColors = () => { const s = getComputedStyle(document.body); colors = {thread: s.getPropertyValue('--thread').trim(), ply: s.getPropertyValue('--ply').trim(), paper: s.getPropertyValue('--paper').trim(), ink: s.getPropertyValue('--ink').trim(), muted: s.getPropertyValue('--muted').trim()}; };

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round';
    const end = Math.floor(N * reveal), X = i => T[i * 5] + off[i * 2], Y = i => T[i * 5 + 1] + off[i * 2 + 1], runs = [];
    for (let i = 0; i < end - 1;) {
      const w = Math.min(T[i * 5 + 3], T[i * 5 + 8]), o = T[i * 5 + 4]; let j = i + 1;
      while (j < end - 1 && (o < .02 || j - i < 7) && Math.abs(Math.min(T[j * 5 + 3], T[j * 5 + 8]) - w) < .04 && Math.abs(T[j * 5 + 4] - o) < .3) j++;
      if (w > .03) runs.push({i, j, w, o, z: o > .02 ? (T[i * 5 + 2] + T[j * 5 + 2]) / 2 : T[i * 5 + 2] * .98});
      i = j;
    }
    if (runs.some(r => r.o > .02)) runs.sort((a, b) => a.z - b.z);
    for (const r of runs) {
      const line = new Path2D(); line.moveTo(X(r.i), Y(r.i)); for (let q = r.i + 1; q <= r.j; q++) line.lineTo(X(q), Y(q));
      const width = thick * r.w * (1 + r.z / 420);
      if (r.o > .02) { ctx.lineCap = 'butt'; ctx.strokeStyle = colors.paper; ctx.lineWidth = width + 7 * r.o; ctx.stroke(line); }
      ctx.lineCap = 'round'; ctx.strokeStyle = colors.thread; ctx.lineWidth = width; ctx.stroke(line);
      if (r.w > .8) { ctx.lineCap = 'butt'; ctx.strokeStyle = colors.ply; ctx.lineWidth = width * .3; ctx.setLineDash([width * .9, width * .7]); ctx.stroke(line); ctx.setLineDash([]); }
    }
    shapes.forEach((shape, k) => {
      const alpha = clamp(1 - Math.abs(scene - k) * 5) * (reveal === 1 ? 1 : 0); if (!alpha || !shape.labels.length) return;
      ctx.globalAlpha = alpha; ctx.textBaseline = 'middle';
      for (const l of shape.labels) {
        place(shape, l.x, l.y, 0, l.group ?? -1, A);
        ctx.font = `600 ${clamp((l.big ? 22 : 14.5) * shape.s, 12, l.big ? 36 : 21)}px "Source Sans",system-ui,sans-serif`;
        ctx.fillStyle = l.soft ? colors.muted : colors.ink; ctx.textAlign = l.align || 'center';
        ctx.save(); ctx.translate(A[0], A[1]); if (l.turned) ctx.rotate(l.turned); ctx.fillText(l.text, 0, 0); ctx.restore();
      }
      ctx.globalAlpha = 1;
    });
  }

  function frame(now) {
    const passed = Math.max(0, now - last) / 1000 || .016, dt = Math.min(.05, passed); last = now;
    const goal = reading(), still = calm.matches;
    scene = still ? Math.round(goal) : Math.abs(goal - scene) < .0008 ? goal : scene + (goal - scene) * (1 - Math.exp(-passed * 7));
    if (!still) clock += dt;
    if (reveal < 1) reveal = Math.min(1, reveal + passed / 2.6);
    let lifting = 0;
    lift.forEach((v, i) => { const d = (raised === i ? 1 : 0) - v; lift[i] = Math.abs(d) < .01 ? v + d : v + d * (still ? 1 : 1 - Math.exp(-passed * 12)); lifting += Math.abs(d); });
    aim();
    if (!still) for (let n = clamp(Math.round(passed * 60), 1, 150); n--;) swing();
    draw();
    const near = [Math.floor(scene), Math.ceil(scene)].map(k => shapes[k]), turning = !still && near.some(s => s && (s.turn || s.sway));
    running = turning || held || stir > .05 || reveal < 1 || lifting > .01 || scene !== (still ? Math.round(goal) : goal) ? requestAnimationFrame(frame) : 0;
  }
  function wake() { if (!running && shapes) { last = performance.now(); running = requestAnimationFrame(frame); } }

  function nearest(x, y) {
    let best = 1e9, at = 0;
    for (let i = 0; i < N; i += 2) if (T[i * 5 + 3] > .3) { const d = Math.hypot(T[i * 5] + off[i * 2] - x, T[i * 5 + 1] + off[i * 2 + 1] - y); if (d < best) { best = d; at = i; } }
    return [best, at];
  }
  const busy = target => target.closest?.('a,button,input,label,p,h2,h3,li,header');
  addEventListener('pointermove', event => {
    const top = canvas.getBoundingClientRect().top, x = event.clientX, y = event.clientY - top, dx = x - mouse.x, dy = y - mouse.y;
    mouse.x = x; mouse.y = y;
    if (calm.matches) return;
    if (held) return wake();
    if (event.pointerType !== 'mouse') return;
    const [distance] = nearest(x, y);
    document.body.classList.toggle('near', distance < 26 && !busy(event.target));
    if (distance < 40) {
      const px = clamp(dx, -30, 30), py = clamp(dy, -30, 30);
      for (let i = 0; i < N; i++) { const d = Math.hypot(T[i * 5] - x, T[i * 5 + 1] - y); if (d < 90) { const f = Math.exp(-d * d / 900) * .09; vel[i * 2] += px * f; vel[i * 2 + 1] += py * f; } }
      stir = 1; wake();
    }
  }, {passive: true});
  addEventListener('pointerdown', event => {
    if (calm.matches || busy(event.target)) return;
    const x = event.clientX, y = event.clientY - canvas.getBoundingClientRect().top, [distance] = nearest(x, y);
    if (distance > 44) return;
    mouse.x = x; mouse.y = y; held = {x, y};
    for (let i = 0; i < N; i++) grip[i] = Math.exp(-(Math.hypot(T[i * 5] - x, T[i * 5 + 1] - y) ** 2) / 9000);
    document.body.classList.add('pulling'); wake();
  });
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => { held = null; document.body.classList.remove('pulling'); });

  document.querySelectorAll('.pubs li').forEach((item, i) => {
    const up = () => { raised = i; wake(); }, down = () => { if (raised === i) raised = -1; wake(); };
    item.addEventListener('pointerenter', up); item.addEventListener('pointerleave', down);
    item.addEventListener('focusin', up); item.addEventListener('focusout', down);
  });

  const input = document.getElementById('peptide'), note = document.getElementById('peptide-note'), resting = note.textContent;
  input.addEventListener('input', () => {
    const letters = [...input.value.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '')], kept = letters.filter(l => MASS[l]).slice(0, 16), lost = [...new Set(letters.filter(l => !MASS[l]))];
    peptide = kept.length ? kept.join('') : MINE;
    note.textContent = lost.length ? `${lost.join(', ')} left out: no standard amino acid uses ${lost.length > 1 ? 'those letters' : 'that letter'}.` : resting;
    const k = sections.findIndex(s => s.dataset.shape === 'spectrum'), old = shapes[k], next = make.spectrum();
    for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) if (!calm.matches && Math.abs(scene - k) < .5) off[i * 2 + c] += (old.pts[i][c] - next.pts[i][c]) * old.s;
    shapes[k] = {...next, s: old.s, x: old.x, y: old.y}; stir = 1; wake();
  });

  addEventListener('scroll', wake, {passive: true});
  addEventListener('resize', layout);
  addEventListener('themechange', () => { readColors(); wake(); });
  calm.addEventListener('change', wake);
  readColors(); layout();
  document.fonts?.ready.then(wake);
})();
