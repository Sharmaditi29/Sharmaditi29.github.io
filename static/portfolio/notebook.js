// A field notebook: an ink drawing of a cell that turns coloured and alive under a hand lens.
(() => {
  const W = 1440, H = 900, TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const plate = document.getElementById('plate'), sheet = document.getElementById('sheet'), glass = document.getElementById('lens'), hero = plate.closest('.hero'), panel = document.getElementById('panel'), inside = document.getElementById('inside'), caption = document.getElementById('caption');
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, between = (a, b) => a + rnd() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;

  // The drawing is a list of marks. 'both' appears in the ink drawing and under the lens, 'lens' only under the lens.
  const marks = [];
  function line(points, width = 1.3, more = {}) {
    // A pen line: gently unsteady, with ends that lift off the paper
    const p = rnd() * 9, q = rnd() * 9, shake = more.shake ?? .7, out = []; let run = 0;
    points.forEach(([x, y], i) => { if (i) run += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]); out.push([x + Math.sin(run * .045 + p) * shake + Math.sin(run * .13 + q) * shake * .4, y + Math.cos(run * .05 + q) * shake, .78 + .22 * Math.sin(run * .031 + p)]); });
    marks.push({kind: 'line', points: out, width, taper: more.taper ?? true, tone: more.tone || 'ink', only: more.only, fade: more.fade ?? 1});
  }
  const dot = (x, y, r, tone = 'ink', only, fade = 1) => marks.push({kind: 'dot', x, y, r, tone, only, fade});
  const wash = (points, tone, fade) => marks.push({kind: 'wash', points, tone, fade, only: 'lens'});
  const blob = (cx, cy, rx, ry, rough, n = 120, k = rnd() * 9) => [...Array(n + 1)].map((_, i) => { const t = i / n * TAU, m = 1 + rough * (Math.sin(t * 2 + k) * .5 + Math.sin(t * 3 + k * 2) * .35 + Math.sin(t * 5 + k * 3) * .2); return [cx + rx * m * Math.cos(t), cy + ry * m * Math.sin(t)]; });
  const curve = (a, b, bend, n = 24) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return [...Array(n + 1)].map((_, i) => { const t = i / n, s = Math.sin(t * Math.PI) * bend; return [a[0] + dx * t - dy * s, a[1] + dy * t + dx * s]; }); };
  const within = (x, y, shape) => { let hit = false; for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) { const [a, b] = shape[i], [c, d] = shape[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit; } return hit; };
  const place = (cx, cy, turn, points) => points.map(([x, y]) => [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)]);

  const cell = blob(860, 470, 515, 352, .055, 260, 2.1), solid = [], CORE = [890, 400];
  wash(cell, 'pink', .13);
  // Nucleus
  const NR = [152, 140], envelope = blob(...CORE, ...NR, .02, 180, 1.2), heart = blob(930, 432, 40, 36, .06, 60);
  const golgiAt = [588, 664], organs = [];
  function mitochondrion(cx, cy, long, wide, turn, folds) {
    const outer = [], n = 90; for (let i = 0; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); outer.push([Math.sign(c) * Math.pow(Math.abs(c), .72) * long, Math.sign(s) * Math.pow(Math.abs(s), .8) * wide + Math.pow(c, 2) * wide * .12]); }
    const shape = place(cx, cy, turn, outer); solid.push(shape); wash(shape, 'pink', .5); line(shape, 2.1, {taper: false, shake: .15}); line(place(cx, cy, turn, outer.map(([x, y]) => [x * .93, y * .84])), 1);
    for (let i = 0; i < folds; i++) { const x = mix(-long * .78, long * .78, (i + .5) / folds), up = i % 2 ? 1 : -1, reach = wide * .8 * Math.sqrt(1 - Math.pow(x / long, 2)), w = long / folds * .5, base = up * reach * 1.02, tip = -up * reach * between(.3, .55), loop = [[x - w * 1.25, base], [x - w * .8, base - up * w * .6]]; for (let j = 0; j <= 10; j++) { const u = j / 10 * Math.PI; loop.push([x - w * .72 * Math.cos(u), tip + up * w * .72 * (1 - Math.sin(u))]); } loop.push([x + w * .8, base - up * w * .6], [x + w * 1.25, base]); const p = place(cx, cy, turn, loop); wash(p, 'violet', .35); line(p, 1.1, {shake: .4}); }
    for (let i = 0; i < 26; i++) { const p = place(cx, cy, turn, [[between(-long * .8, long * .8), between(-wide * .6, wide * .6)]])[0]; dot(...p, between(.5, 1.1)); }
    const low = place(cx, cy, turn, outer.map(([x, y]) => [x + 5, y + 8])); for (let i = 4; i < 44; i++) { const a = shape[i], b = low[i]; if (rnd() < .85) line([a, b], .8, {shake: .2, fade: .7}); }
  }
  // Rough ER: folded sheets around the nucleus, drawn like the contour lines of a hill
  const wave = (t, k) => 9 * Math.sin(t * 5 + k * .35) + 6 * Math.sin(t * 9 + 1 + k * .2);
  const terrace = [];
  for (let k = 0; k < 6; k++) {
    const from = 1.72 + k * .15 + between(-.08, .08), to = 4.35 - k * .09 + between(-.1, .1), r = 178 + k * 25, side = d => [...Array(61)].map((_, i) => { const t = mix(from, to, i / 60), s = r + wave(t, k) * (.35 + k * .16) + d; return [CORE[0] + s * 1.06 * Math.cos(t), CORE[1] + s * .98 * Math.sin(t)]; });
    const inner = side(-4.5), outer = side(4.5), sac = [...inner, ...outer.slice().reverse(), inner[0]]; terrace.push(sac); wash(sac, 'violet', .42); line(sac, 1.15, {taper: false, shake: .3});
    outer.forEach((p, i) => { if (i % 2 === k % 2 && i < 60) { const q = outer[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; dot(p[0] + (q[1] - p[1]) / l * -3.4, p[1] + (q[0] - p[0]) / l * 3.4, 1.9); } });
  }
  const hill = []; for (let i = 0; i <= 40; i++) { const t = mix(1.68, 4.4, i / 40); hill.push([CORE[0] + 168 * 1.06 * Math.cos(t), CORE[1] + 168 * Math.sin(t)]); } for (let i = 40; i >= 0; i--) { const t = mix(1.68, 4.4, i / 40); hill.push([CORE[0] + 332 * 1.06 * Math.cos(t), CORE[1] + 325 * .98 * Math.sin(t)]); } solid.push(hill);
  wash(envelope, 'violet', .5); solid.push(blob(...CORE, 165, 153, .02, 60, 1.2));
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * TAU + .03, b = (i + 1) / 30 * TAU - .03, at = (t, d) => [CORE[0] + (NR[0] + d) * Math.cos(t), CORE[1] + (NR[1] + d) * Math.sin(t)], arc = (d, p, q) => [...Array(7)].map((_, j) => at(mix(p, q, j / 6), d));
    line([...arc(5, a, b), at(b + .012, 0), ...arc(-5, b, a), at(a - .012, 0), at(a, 5)], 1.5, {taper: false, shake: .25});
  }
  for (let i = 0; i < 2700; i++) { const t = rnd() * TAU, d = Math.sqrt(rnd()), x = CORE[0] + 138 * d * Math.cos(t), y = CORE[1] + 126 * d * Math.sin(t), thick = Math.sin(x * .045) + Math.sin(y * .052 + 1) + Math.sin((x + y) * .03) + (d > .88 ? 1.6 : 0) + (x - CORE[0] + y - CORE[1]) * .004; if (thick > between(-.6, 1.8) && !within(x, y, heart)) dot(x, y, between(.55, 1.5)); }
  for (let i = 0; i < 34; i++) { const t = rnd() * TAU, d = between(.25, .9), x = CORE[0] + 128 * d * Math.cos(t), y = CORE[1] + 116 * d * Math.sin(t), g = rnd() * TAU; if (!within(x, y, heart)) line([...Array(12)].map((_, j) => [x + Math.cos(g) * j * 2.2 + Math.sin(j * 1.1) * 3.4, y + Math.sin(g) * j * 2.2 + Math.cos(j * 1.1) * 3.4]), 1.2, {tone: 'violet', shake: .2}); }
  wash(heart, 'violet', .8); line(heart, 1.5); for (let i = -9; i < 10; i++) { const p = []; for (let j = -40; j <= 40; j += 4) { const x = 930 + j + i * 4.4, y = 432 - j + i * 4.4; if (within(x, y, heart)) p.push([x, y]); } if (p.length > 2) line(p, .9, {shake: .3}); }
  // Mitochondria and Golgi
  mitochondrion(1170, 610, 122, 54, -.42, 11); mitochondrion(1172, 262, 66, 30, .72, 7); mitochondrion(845, 742, 68, 29, .12, 7); mitochondrion(470, 420, 58, 27, -1.15, 6);
  const stack = [];
  for (let k = 0; k < 6; k++) { const half = 84 - Math.abs(k - 2.4) * 11, y0 = -44 + k * 15, top = [], low = []; for (let i = 0; i <= 50; i++) { const u = i / 50 * 2 - 1, bend = 34 * (1 - u * u), fat = (3 + 5.5 * Math.pow(Math.abs(u), 6)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 22))); top.push([u * half, y0 + bend - fat]); low.push([u * half, y0 + bend + fat]); } const sac = place(...golgiAt, -.32, [...top, ...low.reverse(), top[0]]); stack.push(sac); wash(sac, 'green', .5); line(sac, 1.35, {taper: false, shake: .3}); }
  solid.push(place(...golgiAt, -.32, [[-96, -56], [96, -56], [92, 66], [-92, 66]]));
  for (const [x, y, r] of [[-124, 2, 9], [-116, 34, 6], [121, -6, 8], [118, 28, 10], [-20, 92, 10], [22, 104, 7], [58, 88, 8], [-62, 82, 7], [-96, 66, 9], [0, 126, 6], [92, 72, 6]]) { const c = place(...golgiAt, -.32, [[x, y]])[0], ringed = blob(...c, r, r, .03, 24); if (!within(c[0] - 16, c[1] + 16, cell) || solid.slice(0, -1).some(z => within(...c, z))) continue; wash(ringed, 'green', .55); line(ringed, 1.2, {taper: false, shake: .1}); }
  // Centriole, tracks and small vesicles
  const hub = [1022, 636], tracks = [];
  for (const t of [-.15, .35, .8, 1.25, 1.75, 2.25, 2.62, 2.95, 5.4, 5.75]) {
    let far = 40; while (within(hub[0] + Math.cos(t) * (far + 26), hub[1] + Math.sin(t) * (far + 26), cell)) far += 10;
    const way = curve([hub[0] + Math.cos(t) * 26, hub[1] + Math.sin(t) * 26], [hub[0] + Math.cos(t) * far, hub[1] + Math.sin(t) * far], between(-.08, .08), 46); tracks.push(way);
    let part = []; for (const p of [...way, null]) { if (p && !solid.some(s => within(...p, s))) part.push(p); else { if (part.length > 3) line(part, .75, {fade: .75, shake: .3}); part = []; } }
  }
  for (const [x, y, t] of [[0, 0, .5], [20, -14, 2.05]]) { const w = place(hub[0] + x, hub[1] + y, t, [[-15, -7], [15, -7], [15, 7], [-15, 7], [-15, -7]]); wash(w, 'violet', .6); line(w, 1.4, {taper: false, shake: .1}); for (let i = -4; i <= 4; i += 4) line(place(hub[0] + x, hub[1] + y, t, [[-14, i], [14, i]]), .8, {shake: .1}); }
  const free = (x, y, pad) => within(x, y, cell) && [0, 1, 2, 3, 4, 5].every(i => { const p = [x + pad * Math.cos(i * TAU / 6), y + pad * Math.sin(i * TAU / 6)]; return within(...p, cell) && !solid.some(s => within(...p, s)); });
  // Five travel sketches that only the lens can show
  const FINDS = [
    {at: [498, 306], say: 'Deodar, the cedar of the Himachal hills, where I studied in Solan.', draw(x, y) { line([[x, y + 32], [x, y - 32]], 1.6, {only: 'lens'}); for (let i = 0; i < 8; i++) { const w = 5 + i * 3.1, h = y - 26 + i * 7; line([[x - w, h + 5], [x - w * .4, h + 1], [x, h - 1], [x + w * .4, h + 1], [x + w, h + 5]], 1.5, {only: 'lens', tone: 'green'}); for (let j = -3; j <= 3; j++) if (Math.abs(j) > 0) line([[x + j * w / 3.4, h + 2], [x + j * w / 3.4 + j * .8, h + 7]], .9, {only: 'lens', tone: 'green'}); } }},
    {at: [418, 530], say: 'A neem leaf, from the trees that shade New Delhi’s streets.', draw(x, y) { const stem = curve([x - 30, y + 20], [x + 30, y - 18], .12, 16); line(stem, 1.4, {only: 'lens'}); for (let i = 1; i < 16; i += 2) for (const s of [-1, 1]) { const [a, b] = stem[i], t = -.56 + s * 1.05, l = 17 - Math.abs(i - 7) * .8, tip = [a + Math.cos(t) * l, b + Math.sin(t) * l], leaf = [...curve([a, b], tip, .22, 8), ...curve(tip, [a, b], .22, 8)]; wash(leaf, 'green', .6); line(leaf, 1, {only: 'lens', shake: .1}); } }},
    {at: [1262, 420], say: 'The Alps, on the horizon south of Munich.', draw(x, y) { line([[x - 46, y + 20], [x - 26, y - 6], [x - 18, y + 1], [x, y - 26], [x + 12, y - 8], [x + 20, y - 14], [x + 46, y + 20]], 1.8, {only: 'lens', shake: .4}); for (const [a, b, l] of [[0, -26, 34], [2, -17, 26], [5, -10, 20], [-26, -6, 18], [20, -14, 24], [23, -8, 17]]) line([[x + a, y + b], [x + a + l * .28, y + b + l * .5], [x + a + l * .2, y + b + l]], .9, {only: 'lens', tone: 'violet'}); line([[x - 50, y + 26], [x + 50, y + 25]], 1, {only: 'lens', tone: 'green'}); }},
    {at: [985, 762], say: 'A Stocherkahn, the long wooden boat of the river Neckar in Tübingen.', draw(x, y) { const hull = [[x - 38, y - 2], [x - 28, y + 9], [x + 26, y + 9], [x + 40, y - 4], [x - 38, y - 2]]; wash(hull, 'pink', .7); line(hull, 1.6, {only: 'lens', taper: false}); line([[x + 26, y - 38], [x + 14, y + 22]], 1.3, {only: 'lens'}); line([[x + 20, y - 2], [x + 20, y - 17]], 3, {only: 'lens'}); dot(x + 20, y - 21, 3.4, 'ink', 'lens'); for (const [a, b] of [[-44, 16], [-16, 20], [16, 24]]) line([[x + a, y + b], [x + a + 9, y + b - 2], [x + a + 18, y + b], [x + a + 27, y + b - 2]], 1, {only: 'lens', tone: 'violet'}); }},
    {at: [735, 182], say: 'A gull. Bremen is about an hour from the North Sea, and the gulls know it.', draw(x, y) { line([[x - 40, y - 6], [x - 24, y - 17], [x - 9, y - 9], [x, y + 1], [x + 9, y - 10], [x + 25, y - 19], [x + 42, y - 9]], 2, {only: 'lens'}); const b = blob(x + 1, y + 5, 13, 5, .05, 24); wash(b, 'violet', .3); line(b, 1.2, {only: 'lens'}); line([[x - 24, y - 17], [x - 14, y - 4], [x - 4, y + 2]], .9, {only: 'lens'}); line([[x + 25, y - 19], [x + 15, y - 5], [x + 6, y + 2]], .9, {only: 'lens'}); line([[x + 14, y + 4], [x + 20, y + 6]], 1.8, {only: 'lens', tone: 'pink'}); }}
  ];
  FINDS.forEach(f => f.draw(...f.at));
  for (let i = 0; i < 80; i++) { const x = between(350, 1370), y = between(120, 820), r = between(3, 8); if (free(x, y, r + 7) && FINDS.every(f => Math.hypot(f.at[0] - x, f.at[1] - y) > 62)) { const v = blob(x, y, r, r, .05, 20); wash(v, rnd() < .5 ? 'green' : 'violet', .4); line(v, 1, {shake: .1, taper: false}); if (r > 5.5) dot(x - r * .3, y - r * .3, .9); } }
  for (let i = 0; i < 5200; i++) { const x = between(340, 1380), y = between(110, 830); if (free(x, y, 5) && rnd() < .55 + (x + y - 1330) * .0009) dot(x, y, between(.45, 1.05), 'ink', undefined, .8); }
  for (const way of [[[548, 168], [640, 262]], [[985, 104], [935, 268]], [[1296, 178], [1262, 262]], [[1262, 782], [1192, 662]], [[492, 776], [556, 706]]]) { line(way, 1, {shake: .15, taper: false, only: 'lead'}); dot(...way[1], 3.2, 'ink', 'lead'); }
  // Membrane: two lines with a fine comb between them, shaded where the light falls away
  const second = blob(860, 470, 504, 341, .055, 260, 2.1); line(cell, 2.2, {taper: false}); line(second, 1.4, {taper: false});
  cell.forEach((p, i) => { if (i < 260) for (const u of [0, .5]) { const n = cell[i + 1], s = second[i], v = second[i + 1]; line([[mix(p[0], n[0], u), mix(p[1], n[1], u)], [mix(s[0], v[0], u), mix(s[1], v[1], u)]], .75, {shake: 0, fade: .8}); } });
  for (let i = 0; i < 100; i++) { const p = second[i], l = (10 + 22 * Math.sin(i / 100 * Math.PI)) * between(.7, 1.1), d = Math.hypot(p[0] - 860, p[1] - 470); line([p, [p[0] - (p[0] - 860) / d * l, p[1] - (p[1] - 470) / d * l]], .8, {shake: .2, fade: .65}); }

  const PLACES = {
    nucleus: {at: CORE, hit: [165, 152], r: 150}, ribosome: {at: [662, 408], hit: [95, 170], r: 128}, mitochondrion: {at: [1170, 610], hit: [130, 90], r: 130}, golgi: {at: golgiAt, hit: [130, 95], r: 130}, membrane: {at: [1318, 330], hit: [60, 80], r: 120}
  };

  // Turning marks into pictures
  let paint, s = 1, ox = 0, oy = 0, w = 0, h = 0, dpr = 1, stained, zoom = 1, played = 0, from = 0, drawing = 0;
  const pen = sheet.getContext('2d'), look = glass.getContext('2d');
  function readColours() { const c = getComputedStyle(document.body), g = n => c.getPropertyValue(n).trim(); paint = {ink: g('--ink'), violet: g('--violet'), pink: g('--pink'), green: g('--green'), paper: g('--paper'), grid: g('--grid'), night: document.body.dataset.theme === 'night'}; }
  function mark(ctx, m, colour) {
    if (m.kind === 'wash') {
      if (!colour) return; ctx.globalCompositeOperation = paint.night ? 'screen' : 'multiply'; ctx.fillStyle = ctx.strokeStyle = paint[m.tone]; const p = new Path2D(); m.points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath();
      ctx.globalAlpha = m.fade * .8; ctx.fill(p); ctx.save(); ctx.clip(p); ctx.globalAlpha = m.fade * .35; ctx.lineWidth = 7; ctx.stroke(p); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; return;
    }
    if ((m.only === 'lens' && !colour) || (m.only === 'lead' && phone())) return;
    ctx.globalAlpha = m.fade * (colour ? 1 : .86); ctx.fillStyle = ctx.strokeStyle = colour ? paint[m.tone] : paint.ink;
    if (m.kind === 'dot') { ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.fill(); }
    else { const p = m.points, n = p.length; for (let i = 1; i < n; i++) { const end = m.taper ? Math.min(1, .45 + Math.min(i, n - i) / Math.min(8, n / 2) * .55) : 1; ctx.lineWidth = m.width * p[i][2] * end; ctx.beginPath(); ctx.moveTo(p[i - 1][0], p[i - 1][1]); ctx.lineTo(p[i][0], p[i][1]); ctx.stroke(); } }
    ctx.globalAlpha = 1;
  }
  const phone = () => innerWidth < 1100, MAG = 1.75;
  function layout() {
    w = plate.clientWidth; if (!w) return; dpr = Math.min(devicePixelRatio || 1, 2);
    if (phone()) { s = w / 1070; ox = -325 * s; oy = -96 * s; plate.style.height = `${Math.round(760 * s)}px`; } else { plate.style.height = ''; s = Math.min(w / 1330, plate.clientHeight / 860); ox = Math.max(w - 1400 * s, (w - 1720 * s) / 2) ; oy = plate.clientHeight - 868 * s; }
    h = plate.clientHeight; sheet.width = w * dpr; sheet.height = h * dpr;
    zoom = Math.min(s * MAG * dpr * (phone() ? 1.5 : 1), 4000 / W); stained = document.createElement('canvas'); stained.width = W * zoom; stained.height = H * zoom;
    const c = stained.getContext('2d'); c.scale(zoom, zoom); c.fillStyle = paint.paper; c.fillRect(0, 0, W, H); c.lineCap = 'round'; marks.forEach(m => m.kind === 'wash' && mark(c, m, true)); marks.forEach(m => m.kind !== 'wash' && mark(c, m, true));
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, sheet.width, sheet.height); pen.setTransform(dpr * s, 0, 0, dpr * s, ox * dpr, oy * dpr); pen.lineCap = 'round';
    if (drawing === 2 || calm.matches) { marks.forEach(m => mark(pen, m)); drawing = 2; } else { played = 0; drawing = 1; from = performance.now(); }
    document.querySelectorAll('[data-place].tag').forEach(tag => { const [x, y] = tag.dataset.at.split(' ').map(Number); tag.style.left = `${ox + x * s}px`; tag.style.top = `${oy + y * s}px`; });
    size(); show();
  }

  // The lens
  const spot = {x: 690, y: 430, r: 0}, goal = {x: 690, y: 430}; let radius = 0, open = null, touched = false, seen = true, ticking = 0, last = 0, clock = 0, shift = 0;
  const cargo = tracks.flatMap((_, i) => [0, 1].map(j => ({way: i, at: rnd(), pace: between(.025, .055) * (j ? 1 : -1), tone: ['pink', 'green', 'violet'][(i + j) % 3], r: between(4, 7)})));
  const rest = () => phone() ? clamp(w * .19, 62, 140) : clamp(h * .175, 96, 150);
  function size() { radius = spot.r || rest(); const d = Math.ceil(radius * 2 + 16); if (glass.width !== Math.round(d * dpr)) { glass.width = glass.height = Math.round(d * dpr); glass.style.width = glass.style.height = `${d}px`; } }
  function show() {
    if (!stained) return; const d = glass.width / dpr, c = d / 2, k = s * MAG * (phone() ? 1.5 : 1);
    glass.style.transform = `translate(${(ox + spot.x * s - c).toFixed(1)}px,${(oy + spot.y * s - c).toFixed(1)}px)`;
    look.setTransform(dpr, 0, 0, dpr, 0, 0); look.clearRect(0, 0, d, d); look.save(); look.beginPath(); look.arc(c, c, radius, 0, TAU); look.clip(); look.fillStyle = paint.paper; look.fillRect(0, 0, d, d);
    look.translate(c - spot.x * k, c - spot.y * k); look.scale(k, k); look.drawImage(stained, 0, 0, W, H);
    // Only here does anything move
    for (const v of cargo) { const way = tracks[v.way], t = (((v.at + clock * v.pace) % 1) + 1) % 1 * (way.length - 1), i = Math.floor(t), p = way[i], q = way[Math.min(i + 1, way.length - 1)], x = mix(p[0], q[0], t - i), y = mix(p[1], q[1], t - i); if (Math.hypot(x - spot.x, y - spot.y) > radius / k + 12 || solid.some(z => within(x, y, z))) continue; const a = Math.atan2(q[1] - p[1], q[0] - p[0]), side = v.pace > 0 ? 1 : -1, step = Math.sin(clock * 9 + v.at * 30) * 3, nx = Math.sin(a) * side, ny = -Math.cos(a) * side; look.strokeStyle = paint.ink; look.lineWidth = 1; look.beginPath(); look.moveTo(x + Math.cos(a) * step, y + Math.sin(a) * step); look.lineTo(x + nx * 6, y + ny * 6); look.lineTo(x - Math.cos(a) * step, y - Math.sin(a) * step); look.stroke(); look.fillStyle = paint[v.tone]; look.beginPath(); look.arc(x + nx * (6 + v.r), y + ny * (6 + v.r), v.r, 0, TAU); look.fill(); look.stroke(); }
    look.restore();
    const shade = look.createRadialGradient(c, c, radius * .72, c, c, radius); shade.addColorStop(0, 'rgba(20,24,60,0)'); shade.addColorStop(1, `rgba(20,24,60,${paint.night ? .5 : .16})`); look.fillStyle = shade; look.beginPath(); look.arc(c, c, radius, 0, TAU); look.fill();
    look.strokeStyle = paint.ink; look.lineWidth = 5; look.beginPath(); look.arc(c, c, radius + 2.5, 0, TAU); look.stroke(); look.strokeStyle = paint.paper; look.globalAlpha = .55; look.lineWidth = 1; look.beginPath(); look.arc(c, c, radius + 2.5, 3.5, 5.2); look.stroke(); look.globalAlpha = 1;
  }
  const tour = ['ribosome', 'nucleus', 'mitochondrion', 'golgi'];
  function frame(now) {
    ticking = 0; const dt = clamp((now - last) / 1000, 0, .25); last = now; clock += dt;
    if (drawing === 1) { const until = Math.floor(marks.length * clamp((now - from) / 2600, 0, 1)); while (played < until) mark(pen, marks[played++]); if (played >= marks.length) drawing = 2; }
    if (!touched && !open) { const t = clock / 7, i = Math.floor(t) % 4, a = PLACES[tour[i]].at, b = PLACES[tour[(i + 1) % 4]].at, u = clamp((t % 1) * 2.4 - 1.4, 0, 1), e = u * u * (3 - 2 * u); goal.x = mix(a[0], b[0], e) + Math.sin(clock * .8) * 12; goal.y = mix(a[1], b[1], e) + Math.cos(clock * .7) * 9; }
    const ease = 1 - Math.exp(-dt * (touched && !open ? 16 : 5)); spot.x += (goal.x - spot.x) * ease; spot.y += (goal.y - spot.y) * ease;
    const want = open && !phone() ? Math.min(h * .33, 250) : rest(); spot.r = Math.abs((spot.r || want) - want) < .5 ? want : mix(spot.r || want, want, ease); size(); notice(); show();
    if (seen) ticking = requestAnimationFrame(frame);
  }
  function wake() { if (calm.matches) { spot.x = goal.x; spot.y = goal.y; spot.r = open && !phone() ? Math.min(h * .33, 250) : rest(); size(); notice(); show(); } else if (!ticking && seen) { last = performance.now(); ticking = requestAnimationFrame(frame); } }
  const found = new Set(); let near = null;
  function notice() { const f = FINDS.find(f => Math.hypot(f.at[0] - spot.x, f.at[1] - spot.y) < 42) || null; if (f === near) return; near = f; if (!f || !touched) return; found.add(f); caption.innerHTML = `<b>${found.size} of 5 sketches found.</b> ${f.say}${found.size === 5 ? ' That’s all of them.' : ''}`; }

  // Pointing, dragging and opening the notes
  const at = e => { const b = plate.getBoundingClientRect(); return [(e.clientX - b.left - ox) / s, (e.clientY - b.top - oy) / s]; };
  const aim = (x, y) => { touched = true; goal.x = clamp(x, 330, 1395); goal.y = clamp(y, 100, 840); wake(); };
  const under = (x, y) => Object.keys(PLACES).find(id => { const p = PLACES[id]; return Math.hypot((x - p.at[0]) / p.hit[0], (y - p.at[1]) / p.hit[1]) < 1; });
  let down = null;
  plate.addEventListener('pointermove', e => { if (open) return; const [x, y] = at(e); if (e.pointerType === 'mouse' || down) aim(x, y); plate.style.cursor = under(x, y) ? 'pointer' : ''; });
  glass.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; try { glass.setPointerCapture(e.pointerId); } catch {} });
  for (const type of ['pointerup', 'pointercancel']) glass.addEventListener(type, () => setTimeout(() => { down = null; }));
  plate.addEventListener('click', e => { if (e.target.closest('.tag')) return; if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const p = at(e), id = under(...p); if (open) return leave(); aim(...p); if (id) go(id); });
  document.addEventListener('click', e => { const b = e.target.closest('button[data-place]'); if (b) go(b.dataset.place); });
  const order = ['membrane', 'nucleus', 'ribosome', 'mitochondrion', 'golgi'], names = {membrane: 'membrane', nucleus: 'nucleus', ribosome: 'ribosomes', mitochondrion: 'mitochondria', golgi: 'Golgi'}; let back = null;
  function go(id) {
    if (!open) back = document.activeElement; open = id; const text = document.querySelector(`[data-room="${id}"]`).cloneNode(true), list = text.querySelector('ol');
    if (list) document.querySelectorAll(`.work > li[data-place="${id}"]`).forEach(li => { const copy = li.cloneNode(true); copy.hidden = false; list.append(copy); });
    inside.replaceChildren(...text.childNodes); panel.hidden = false; panel.scrollTop = 0; hero.classList.add('open'); const next = order[(order.indexOf(id) + 1) % 5], more = document.getElementById('next'); more.dataset.place = next; more.textContent = `Next: the ${names[next]}`;
    document.querySelectorAll('.tag, .key button').forEach(t => t.classList.toggle('here', t.dataset.place === id));
    touched = true; [goal.x, goal.y] = PLACES[id].at; if (id === 'ribosome') goal.x = 672;
    if (!phone()) { shift = (w - panel.offsetWidth) / 2 - (ox + goal.x * s); plate.style.transform = `translate(${Math.round(shift)}px,${Math.round(h / 2 - oy - goal.y * s)}px)`; }
    else scrollTo({top: plate.getBoundingClientRect().top + scrollY - 60, behavior: calm.matches ? 'auto' : 'smooth'});
    wake(); inside.querySelector('h2').focus({preventScroll: true});
  }
  function leave() { if (!open) return; open = null; panel.hidden = true; hero.classList.remove('open'); plate.style.transform = ''; document.querySelectorAll('.here').forEach(t => t.classList.remove('here')); back?.focus?.({preventScroll: true}); wake(); }
  document.getElementById('leave').addEventListener('click', leave); addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });
  panel.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) leave(); });

  readColours(); document.documentElement.classList.add('drawn'); layout(); wake();
  new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; wake(); }).observe(plate);
  let wide = plate.clientWidth, high = innerHeight; addEventListener('resize', () => { if (plate.clientWidth === wide && (phone() || innerHeight === high)) return; wide = plate.clientWidth; high = innerHeight; const was = open; leave(); drawing = 2; layout(); wake(); if (was) go(was); });
  addEventListener('themechange', () => { readColours(); drawing = 2; layout(); wake(); });
})();

// The route: places I studied and worked, by height above the sea
(() => {
  const svg = document.getElementById('route'), items = [...document.querySelectorAll('.work > li')], picks = [...document.querySelectorAll('[data-pick]')], count = document.getElementById('count');
  const STOPS = [['solan', 'Solan', 1550, '2012–2016'], ['noida', 'Noida', 200, '2016–2017'], ['delhi', 'New Delhi', 215, '2017–2021'], ['munich', 'Munich', 520, '2021–2023'], ['tuebingen', 'Tübingen', 340, '2022'], ['bremen', 'Bremen', 12, '2021–2024']];
  let pick = 'all', width = 0; const f = n => n.toFixed(1);
  function draw() {
    const w = width = svg.clientWidth, small = w < 700, h = svg.clientHeight, base = h - (small ? 74 : 62), top = small ? 74 : 60; if (!w) return;
    const x = i => small ? 26 + (w - 52) * i / 5 : 70 + (w - 150) * i / 5, y = m => base - (base - top) * Math.sqrt(m / 1700), at = u => { const p = STOPS.map((s, i) => [x(i), y(s[2])]); if (u <= p[0][0]) return p[0][1] + (p[0][0] - u) * .35; if (u >= p[5][0]) return p[5][1]; const i = p.findIndex((q, j) => u >= q[0] && u <= p[j + 1]?.[0]), t = (u - p[i][0]) / (p[i + 1][0] - p[i][0]), e = t * t * (3 - 2 * t), k = Math.sin(t * Math.PI), tall = [16, 5, 34, 24, 13][i] * (small ? .55 : 1); return p[i][1] + (p[i + 1][1] - p[i][1]) * e - k * tall * (.6 + .5 * Math.sin(t * 17 + i * 2) + .3 * Math.sin(t * 41 + i)); };
    let ridge = '', shade = ''; for (let u = 0; u <= w; u += 3) ridge += `${u ? 'L' : 'M'}${u} ${f(at(u) + Math.sin(u * .4) * .5)}`;
    for (let u = 24; u < w; u += small ? 5 : 6) { const a = at(u), fall = at(u + 3) - at(u - 3), l = 8 + (base - a) * .34 + Math.max(0, fall) * 7 + 5 * Math.sin(u * 1.7); if (l > 3) shade += `M${u} ${f(a + 4)}l${f(-l * .22)} ${f(Math.min(l, base - a + 8))}`; }
    const tree = (u, t, c) => { const g = at(u); let p = `M${u} ${f(g)}V${f(g - t)}`; for (let i = 1; i < 6; i++) { const r = t * .055 * i + 1; p += `M${f(u - r)} ${f(g - t + i * t * .16 + 2)}L${u} ${f(g - t + i * t * .16 - 2)}L${f(u + r)} ${f(g - t + i * t * .16 + 2)}`; } return `<path class="${c}" d="${p}"/>`; };
    const k = small ? .6 : 1; let extra = ''; for (const [d, t] of [[-48, 26], [-34, 34], [-20, 22], [26, 30], [40, 20], [56, 25]]) extra += tree(x(0) + d * k, t * k, 'leaf'); for (const [d, t] of [[-70, 20], [-58, 26], [-44, 18], [30, 22], [44, 28], [60, 17]]) extra += tree(x(3) + d * k, t * k, 'leaf');
    const bx = x(5); extra += `<path class="sea" d="M${f(bx + 14)} ${base + 4}q6 -4 12 0t12 0t12 0t12 0M${f(bx + 4)} ${base + 12}q6 -4 12 0t12 0t12 0t12 0t12 0"/><path class="bird" d="M${f(bx - 44)} ${base - (small ? 118 : 92)}q7 -7 12 0q6 -7 13 -1M${f(bx + 2)} ${base - (small ? 132 : 108)}q5 -5 9 0q4 -5 9 -1"/>`;
    const stops = STOPS.map(([id, name, m, years], i) => { const cx = x(i), cy = at(cx), up = small && i % 2 ? 24 : 0, chosen = pick === id; return `<g class="stop${chosen ? ' on' : ''}" data-pick="${id}" role="button" tabindex="0" aria-pressed="${chosen}" aria-label="${name}, about ${m} metres, ${years}"><rect x="${f(cx - (small ? w / 12 : 70))}" y="${f(cy - 50)}" width="${small ? f(w / 6) : 140}" height="${f(h - cy + 50)}" fill="transparent"/><path class="drop" d="M${f(cx)} ${f(cy)}V${base + 14 + up}"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${small ? 6 : 8}"/><text x="${f(small && i ? cx + 12 : cx)}" y="${f(cy - (small ? 16 : 20) - (i === 0 || i === 3 ? 22 * k : 0))}" class="high">${m.toLocaleString('en')} m</text><text x="${f(clamped(cx, w, small ? 28 : 40))}" y="${base + 30 + up}" class="name">${name}</text>${small ? '' : `<text x="${f(cx)}" y="${base + 51}" class="years">${years}</text>`}</g>`; }).join('');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.innerHTML = `<path class="hatch" d="${shade}"/><path class="ridge" d="${ridge}"/>${extra}${stops}`;
  }
  const clamped = (v, w, m) => Math.max(m, Math.min(w - m, v));
  function choose(next) {
    pick = next === pick ? 'all' : next; let n = 0;
    items.forEach(li => { li.hidden = !(pick === 'all' || pick === li.dataset.stop || (pick === 'papers' ? li.dataset.kind === 'paper' : li.dataset.topics.split(' ').includes(pick))); n += !li.hidden; });
    picks.forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === pick)); const stop = STOPS.find(s => s[0] === pick); count.textContent = pick === 'all' ? `All ${items.length} entries, newest first` : `${n} of ${items.length} entries${stop ? `: ${stop[1]}, ${stop[3]}` : ''}`; draw();
  }
  picks.forEach(b => b.addEventListener('click', () => choose(b.dataset.pick)));
  svg.addEventListener('click', e => { const g = e.target.closest('.stop'); if (g) choose(g.dataset.pick); });
  svg.addEventListener('keydown', e => { const g = e.target.closest('.stop'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = g.dataset.pick; choose(id); svg.querySelector(`[data-pick="${id}"]`).focus(); } });
  new ResizeObserver(() => { if (svg.clientWidth !== width) draw(); }).observe(svg); choose('all'); pick = 'all';
})();

// A typed name as an idealised mass spectrum
(() => {
  const MASS = {G:57.02, A:71.04, S:87.03, P:97.05, V:99.07, T:101.05, C:103.01, L:113.08, I:113.08, N:114.04, D:115.03, Q:128.06, K:128.09, E:129.04, M:131.04, H:137.06, F:147.07, R:156.10, Y:163.06, W:186.08}, KIND = {D: 'minus', E: 'minus', H: 'plus', K: 'plus', R: 'plus', S: 'polar', T: 'polar', N: 'polar', Q: 'polar', Y: 'polar'};
  const plot = document.getElementById('spectrum'), input = document.getElementById('peptide'), note = document.getElementById('peptide-note'), resting = note.textContent, f = n => n.toFixed(1); let shown = '';
  function draw(word) {
    const width = plot.clientWidth, height = plot.clientHeight, floor = height - 58, total = [...word].reduce((s, l) => s + MASS[l], 0), x = m => 8 + (width - 16) * m / total, n = word.length; if (!width) return; let mass = 0, out = `<path class="axis" d="M0 ${floor}H${width}"/>`;
    for (let i = 0; i <= n; i++) {
      const high = (floor - 12) * (.24 + .72 * Math.pow(Math.sin(Math.PI * (i + .6) / (n + 1.2)), 1.3) * (.62 + .38 * Math.abs(Math.sin(i * 2.4 + 1)))); out += `<path class="peak" d="M${f(x(mass))} ${floor}V${f(floor - high)}"/>`; if (i === n) break;
      const l = word[i], mid = x(mass + MASS[l] / 2), r = Math.max(8, Math.min(20, (x(mass + MASS[l]) - x(mass)) / 2 - 2)); out += `<g class="${KIND[l] || 'oily'}${shown[i] === l ? '' : ' new'}"><circle cx="${f(mid)}" cy="${floor + 32}" r="${f(r)}"/><text x="${f(mid)}" y="${f(floor + 32 + r * .36)}" font-size="${f(r * 1.05)}">${l}</text></g>`; mass += MASS[l];
    }
    plot.setAttribute('viewBox', `0 0 ${width} ${height}`); plot.innerHTML = out; shown = word;
  }
  input.addEventListener('input', () => { const letters = [...input.value.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '')], kept = letters.filter(l => MASS[l]).slice(0, 16), lost = [...new Set(letters.filter(l => !MASS[l]))]; note.textContent = lost.length ? `${lost.join(', ')} left out: no standard amino acid uses ${lost.length > 1 ? 'those letters' : 'that letter'}.` : resting; draw(kept.length ? kept.join('') : 'ADITISHARMA'); });
  new ResizeObserver(() => draw(shown || 'ADITISHARMA')).observe(plot);
})();
