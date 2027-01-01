// The year as a small 3D city: one block a day, taller and greener on better days. Plain canvas, no library.
window.City = ({ canvas, calm, pick }) => {
  const g = canvas.getContext("2d"), TAU = Math.PI * 2, TILT = .92, SN = Math.sin(TILT), CS = Math.cos(TILT), HOME = -.3, GAP = 1.5, LAB = 1.9;
  const COL = { m1: [224, 0, 0], m2: [244, 150, 150], m3: [168, 168, 168], m4: [104, 196, 138], m5: [0, 138, 53], wr: [30, 30, 30], pl: [255, 255, 255], fu: [255, 255, 255], no: [214, 214, 214], td: [0, 0, 0] };
  const HT = { m1: .8, m2: 1.35, m3: 2, m4: 2.9, m5: 4, wr: 1.3, pl: .55, fu: .24, no: .16, td: .55 };
  let B = [], by = {}, cols = 3, W = 0, H = 0, yaw = HOME, vy = 0, seen = false, raf = 0, last = 0, until = 0, born = 0, wave = null, touched = -1e9, sel = "", drag = null, today = null, order = [], oy = null, labels = [], ex = [1, 1];
  const now = () => performance.now(), still = () => calm.matches;
  const P = (x, y, z, S) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [W / 2 + (x * c - y * s) * S, H * .54 + (x * s + y * c) * SN * S - z * CS * S]; };

  function size() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return; const k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    if (canvas.width != Math.round(W * k) || canvas.height != Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); } g.setTransform(k, 0, 0, k, 0, 0);
    const n = W > 520 ? 4 : 3; if (n != cols) { cols = n; place(); }
  }
  function place() {
    const rows = 12 / cols, w = cols * 7 + (cols - 1) * GAP, d = rows * (6 + LAB); ex = [w / 2, d / 2]; labels = [];
    for (let m = 0; m < 12; m++) labels.push([(m % cols) * (7 + GAP) - w / 2, Math.floor(m / cols) * (6 + LAB) - d / 2 + LAB - .45, m]);
    for (const b of B) { b.x = (b.mo % cols) * (7 + GAP) + b.dow - w / 2 + .5; b.y = Math.floor(b.mo / cols) * (6 + LAB) + LAB + b.row - d / 2 + .5; } oy = null;
  }
  const shade = (c, f) => `rgb(${c.map(v => Math.round(Math.max(0, Math.min(255, f > 1 ? v + (255 - v) * (f - 1) : v * f)))).join()})`;
  const poly = (pts, fill, line) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.stroke(); } };
  const lift = (b, t) => { if (!wave) return 0; const q = (t - wave.t) / 1000 - Math.hypot(b.x - wave.x, b.y - wave.y) * .045; return q > 0 && q < .9 ? Math.sin(q / .9 * Math.PI) * 1.1 * Math.max(0, 1 - Math.hypot(b.x - wave.x, b.y - wave.y) / 18) : 0; };

  function box(b, S, t) {
    const a = .43, h = b.h, z = lift(b, t) + (b.k == sel ? .35 : 0), c = COL[b.c], dark = c[0] + c[1] + c[2] < 120, k = [[-a, -a], [a, -a], [a, a], [-a, a]].map(([x, y]) => [b.x + x, b.y + y]);
    const up = k.map(([x, y]) => P(x, y, z + h, S)), lo = k.map(([x, y]) => P(x, y, z, S)), sn = Math.sin(yaw), cs = Math.cos(yaw);
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([nx, ny], i) => { if (nx * sn + ny * cs <= .001) return; const rx = nx * cs - ny * sn, f = dark ? 1.18 + rx * .1 : .7 + rx * .14, j = (i + 1) % 4; poly([up[i], up[j], lo[j], lo[i]], shade(c, f)); });
    poly(up, dark ? shade(c, 1.05) : shade(c, h > .6 && c[0] != 255 ? 1.1 : 1), b.c == "pl" || b.k == sel ? "#000" : null); b.top = up;
  }
  function gem(b, S, t) { // a spinning marker over today
    const r = .62, z = lift(b, t) + b.h + 1.5 + (still() ? 0 : Math.sin(t / 420) * .28), q = still() ? .4 : t / 700, p = [0, 1, 2, 3].map(i => [b.x + Math.cos(q + i * TAU / 4) * r, b.y + Math.sin(q + i * TAU / 4) * r]), T = P(b.x, b.y, z + .95, S), D = P(b.x, b.y, z - .95, S), M = p.map(([x, y]) => P(x, y, z, S));
    const tri = (a, b, c, f) => { if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) poly([a, b, c], shade([224, 0, 0], f)); };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, f = .72 + .5 * Math.abs(Math.sin(q + yaw + i * TAU / 4)); tri(M[j], M[i], D, f * .66); tri(M[i], M[j], T, f); }
  }
  function draw(t) {
    if (!W) return; g.clearRect(0, 0, W, H); g.lineWidth = 1.2; g.lineJoin = "round";
    const c = Math.cos(yaw), s = Math.sin(yaw), ax = Math.abs(c) * ex[0] + Math.abs(s) * ex[1], ay = Math.abs(s) * ex[0] + Math.abs(c) * ex[1], S = Math.min((W - 20) / (2 * ax), (H - 30) / (2 * ay * SN + 3.4));
    if (oy === null || Math.abs(oy - yaw) > .04) { order = [...B].sort((a, b) => (a.x * s + a.y * c) - (b.x * s + b.y * c)); oy = yaw; }
    for (const [x, y, m] of labels) { g.save(); const [px, py] = P(x, y, 0, S); g.transform(c * S / 10, s * SN * S / 10, -s * S / 10, c * SN * S / 10, px, py); g.font = "600 13px Inter, sans-serif"; g.fillStyle = today && m == today.mo ? "#000" : "#8a8a8a"; g.fillText("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[m], 1, 0); g.restore(); }
    let busy = false; for (const b of B) { const q = still() ? 1 : Math.max(0, Math.min(1, (t - b.t0) / 750)), e = q >= 1 ? 1 : 1 - Math.pow(2, -9 * q) * Math.cos(q * 9); b.h = b.from + (HT[b.c] - b.from) * (q <= 0 ? 0 : e); b.h = Math.max(.02, b.h); if (q < 1) busy = true; }
    const low = b => HT[b.c] < .3 && b.h < .34 && b.k != sel; for (const b of order) if (low(b)) box(b, S, t);
    for (const b of B) if (b.h > .4) { const L = b.h * .34, a = .43; poly([P(b.x - a, b.y + a, 0, S), P(b.x + a, b.y + a, 0, S), P(b.x + a, b.y - a, 0, S), P(b.x + a + L, b.y - a + L * .35, 0, S), P(b.x + a + L, b.y + a + L * .35, 0, S), P(b.x - a + L, b.y + a + L * .35, 0, S)], "rgba(0,0,0,.09)"); }
    for (const b of order) { if (!low(b)) box(b, S, t); if (b == today) gem(b, S, t); }
    return busy;
  }
  function tick(t) {
    raf = 0; const dt = Math.min(50, t - last) / 16.7; last = t;
    if (!drag && !still()) { yaw += vy * dt; vy *= Math.pow(.94, dt); if (Math.abs(vy) < .0008) { vy = 0; if (t - touched > 3000) { const q = ((HOME + Math.sin(t / 2600) * .13 - yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; yaw += q * .04 * dt; if (Math.abs(q) > .16) until = Math.max(until, t + 500); } } }
    if (wave && t - wave.t > 2600) wave = null; const busy = draw(t); if (seen && !document.hidden && canvas.offsetParent && !still() && (busy || drag || vy || wave || t < until)) raf = requestAnimationFrame(tick);
  }
  // after a while with no touch it rests, so it doesn't use the battery
  const wake = (ms = 14000) => { until = Math.max(until, now() + ms); if (!raf) { last = now(); raf = requestAnimationFrame(tick); } };

  canvas.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, far: false, t: now() }; vy = 0; wake(); });
  addEventListener("pointermove", e => { if (!drag) return; const d = e.clientX - drag.x, n = now(); if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y) > 8) drag.far = true; if (drag.far) { yaw -= d * .0085; vy = -d * .0085 / Math.max(1, (n - drag.t) / 16.7); } drag.x = e.clientX; drag.t = n; wake(); });
  addEventListener("pointercancel", () => { drag = null; touched = now(); });
  addEventListener("pointerup", e => { if (!drag) return; const d = drag; drag = null; touched = now(); if (now() - d.t > 90 || still()) vy = 0; vy = Math.max(-.12, Math.min(.12, vy)); wake(); if (d.far) return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let hit = null, best = 20;
    for (const b of order) { if (!b.top) continue; const T = b.top, cx = (T[0][0] + T[2][0]) / 2, cy = (T[0][1] + T[2][1]) / 2, q = Math.hypot(cx - x, cy - y); if (q < best) { best = q; hit = b; } }
    if (hit) { sel = hit.k; pick(hit.k); wake(); } });
  canvas.addEventListener("keydown", e => { if (e.key == "ArrowLeft" || e.key == "ArrowRight") { e.preventDefault(); if (still()) yaw += e.key == "ArrowLeft" ? .3 : -.3; else vy = e.key == "ArrowLeft" ? .05 : -.05; touched = now(); wake(); } });
  new IntersectionObserver(l => { const v = l.at(-1).isIntersecting; if (v && !seen) { seen = true; size(); if (!born) rise(); wake(); } else seen = v; }, { threshold: .15 }).observe(canvas);
  new ResizeObserver(() => { size(); wake(600); }).observe(canvas); document.addEventListener("visibilitychange", () => { if (!document.hidden && seen) wake(4000); });
  function rise() { born = now(); const o = today || B[0]; for (const b of B) { b.from = 0; b.t0 = born + 120 + Math.hypot(b.x - o.x, b.y - o.y) * 26; } }
  return {
    set(list) { // [{k, c, mo, dow, row, td}]
      const t = now(), fresh = !B.length || B.length != list.length || B[0].k != list[0].k; let ch = [];
      if (fresh) { B = list.map(b => ({ ...b, from: 0, t0: t, h: .02 })); by = Object.fromEntries(B.map(b => [b.k, b])); place(); if (seen) rise(); }
      else list.forEach((n, i) => { const b = B[i]; b.td = n.td; if (b.c != n.c) { b.from = b.h; b.c = n.c; b.t0 = t; ch.push(b); } });
      today = B.find(b => b.td) || null; if (ch.length == 1 && seen && /m\d|wr/.test(ch[0].c)) wave = { x: ch[0].x, y: ch[0].y, t }; if (seen) { size(); wake(); }
    },
    enter() { born = 0; seen = false; sel = ""; yaw = HOME; vy = 0; }, again() { size(); if (canvas.offsetParent) { seen = true; rise(); wake(); } }, select(k) { sel = k; wake(2000); }, get yaw() { return yaw; }
  };
};
