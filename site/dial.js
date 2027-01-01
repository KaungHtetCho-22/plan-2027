// The year as a dial: 365 fine rays around a circle. A rated day opens into a coloured petal, longer for a better day.
// The day in focus spreads out like a lens, so a finger can find one day among 365. Plain canvas, no library.
window.Dial = ({ canvas, calm, on }) => {
  const g = canvas.getContext("2d"), TAU = Math.PI * 2, MON = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
  const LEN = { m1: .3, m2: .45, m3: .62, m4: .82, m5: 1, wr: .4, td: .24, pl: .1, fu: .1, no: .1 };
  const INK = { m1: ["#a30000", "#f02020"], m2: ["#e98585", "#f9b9b9"], m3: ["#8f8f8f", "#c2c2c2"], m4: ["#4fae74", "#8fd6a9"], m5: ["#006b2c", "#00a344"], wr: ["#000", "#333"], td: ["#000", "#000"], pl: ["#000", "#000"], fu: ["#d2d2d2", "#d2d2d2"], no: ["#a8a8a8", "#a8a8a8"] };
  let D = [], N = 0, W = 0, R = 0, r0 = 0, rm = 0, today = 0, f = 0, to = 0, seen = false, born = 0, raf = 0, last = 0, until = 0, wave = null, A = [], B = [], ink = {}, scrub = false;
  const now = () => performance.now(), still = () => calm.matches, mod = (x, n) => ((x % n) + n) % n, near = d => { d = mod(d, N); return d > N / 2 ? d - N : d; };

  function size() {
    const w = canvas.clientWidth; if (!w) return false; const k = Math.min(3, devicePixelRatio || 1); W = w; R = W / 2; r0 = R * .555; rm = R - 25;
    if (canvas.width != Math.round(W * k)) canvas.width = canvas.height = Math.round(W * k); g.setTransform(k, 0, 0, k, 0, 0); g.translate(R, R);
    for (const c in INK) { const q = g.createRadialGradient(0, 0, r0, 0, 0, rm); q.addColorStop(0, INK[c][0]); q.addColorStop(1, INK[c][1]); ink[c] = q; } return true;
  }
  const lens = d => 7.5 * Math.exp(-(d * d) / 11);
  function lay() { // angles: even spacing, except that the days around the focus get more room
    let sum = 0; const c = []; for (let i = 0; i < N; i++) { const w = 1 + lens(near(i - f)); B[i] = w; c[i] = sum + w / 2; sum += w; }
    const i0 = Math.floor(mod(f, N)), fr = mod(f, N) - i0, a = c[i0], b = i0 + 1 < N ? c[i0 + 1] : sum + c[0], at = a + (b - a) * fr;
    for (let i = 0; i < N; i++) { A[i] = (c[i] - at) / sum * TAU + mod(f, N) / N * TAU - TAU / 4; B[i] = B[i] / sum * TAU * r0; }
  }
  function draw(t) {
    lay(); g.clearRect(-R, -R, W, W); g.lineCap = "round"; let busy = false; const S = rm - r0;
    g.lineWidth = 2; g.strokeStyle = "#ebebeb"; g.beginPath(); g.arc(0, 0, r0 - 10, 0, TAU); g.stroke();
    const grow = still() ? 1 : Math.min(1, (t - born) / 1100), e = 1 - Math.pow(1 - grow, 3), a1 = today / N * TAU * e; if (grow < 1) busy = true;
    g.strokeStyle = "#000"; g.beginPath(); g.arc(0, 0, r0 - 10, -TAU / 4, -TAU / 4 + Math.max(.001, a1)); g.stroke();
    for (let i = 0; i < N; i++) {
      const d = D[i], q = still() ? 1 : Math.max(0, Math.min(1, (t - d.t0) / 900)); if (q < 1) busy = true;
      const spring = q <= 0 ? 0 : q >= 1 ? 1 : 1 - Math.pow(2, -8 * q) * Math.cos(q * 8.5); d.l = d.from + (LEN[d.c] - d.from) * spring; if (q <= 0 && d.from == 0) continue;
      const fd = Math.abs(near(i - f)), z = Math.exp(-(fd * fd) / 9), tick = LEN[d.c] <= .1; let l = d.l * S + (tick ? z * S * .1 + (d.first ? S * .12 : d.mon ? S * .06 : -S * .02) : 0);
      if (wave) { const x = (t - wave.t) / 1000 * 120 - Math.abs(near(i - wave.i)); l += Math.exp(-(x * x) / 90) * S * .16 * Math.max(0, 1 - (t - wave.t) / 1700); }
      if (i == today && !still() && t < until) l += Math.sin(t / 380) * 1.6;
      l = Math.max(0, Math.min(l, S + 3)); const w = tick && fd > 6 ? (d.first ? 1.4 : d.mon ? 1 : .7) : Math.max(1, Math.min(11, B[i] * (tick ? .5 : .74))), c = Math.cos(A[i]), s = Math.sin(A[i]), lo = r0 + w / 2, hi = Math.max(lo + .1, r0 + l - w / 2);
      g.strokeStyle = fd < .6 && (d.c == "fu" || d.c == "no") ? "#000" : tick && d.first ? "#555" : tick && d.mon && fd > 6 ? "#999" : ink[d.c]; g.lineWidth = w; g.beginPath(); g.moveTo(c * lo, s * lo); g.lineTo(c * hi, s * hi); g.stroke();
      if (d.c == "pl") { const r = r0 + l + 6; g.fillStyle = "#000"; g.beginPath(); g.arc(c * r, s * r, 2.2 + z, 0, TAU); g.fill(); }
    }
    g.font = "600 " + (W < 420 ? 10.5 : 12) + "px Inter, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const mf = D[mod(Math.round(f), N)].mo, r = R - 9;
    for (let m = 0; m < 12; m++) { const i = D.findIndex(d => d.mo == m) + 14, a = A[i], low = Math.sin(a) > .15; g.save(); g.rotate(a); g.translate(r, 0); g.rotate(low ? -TAU / 4 : TAU / 4); g.fillStyle = m == mf ? "#000" : "#8a8a8a"; g.globalAlpha = still() ? 1 : Math.max(0, Math.min(1, (t - born - m * 60) / 400)); g.fillText(MON[m], 0, 0); g.restore(); }
    // today: a red bead on the inner ring
    const ta = -TAU / 4 + a1, tx = Math.cos(ta) * (r0 - 10), ty = Math.sin(ta) * (r0 - 10); if (!still() && t < until) { const q = (t / 1700) % 1; g.fillStyle = `rgba(224,0,0,${.3 * (1 - q)})`; g.beginPath(); g.arc(tx, ty, 5 + q * 11, 0, TAU); g.fill(); }
    g.fillStyle = "#fff"; g.beginPath(); g.arc(tx, ty, 7, 0, TAU); g.fill(); g.fillStyle = "#e00000"; g.beginPath(); g.arc(tx, ty, 5, 0, TAU); g.fill(); return busy;
  }
  function tick(t) {
    raf = 0; if (!N || !W) return; const dt = Math.min(50, t - last) / 16.7; last = t; const d = near(to - f); f = still() || Math.abs(d) < .01 ? to : mod(f + d * (1 - Math.pow(scrub ? .55 : .88, dt)), N);
    if (wave && t - wave.t > 1700) wave = null; const busy = draw(t); if (seen && !document.hidden && !still() && (busy || wave || f != to || t < until)) raf = requestAnimationFrame(tick);
  }
  // it rests a few seconds after the last touch, so it doesn't use the battery
  const wake = (ms = 9000) => { until = Math.max(until, now() + ms); if (!raf && seen) { last = now(); raf = requestAnimationFrame(tick); } };
  const go = (i, tell = true) => { i = mod(Math.round(i), N); if (i != to) { to = i; canvas.setAttribute("aria-valuenow", i + 1); if (tell) on(i); } wake(); };

  const spot = p => { const b = canvas.getBoundingClientRect(), x = p.clientX - b.left - R, y = p.clientY - b.top - R; return { r: Math.hypot(x, y), a: mod(Math.atan2(y, x) + TAU / 4, TAU) }; };
  const follow = p => go(spot(p).a / TAU * N), tap = p => { const s = spot(p); if (s.r < r0 - 22 || s.r > R + 6) return; let hit = 0, best = 9; A.forEach((a, i) => { const d = Math.abs(mod(a + TAU / 4 - s.a + Math.PI, TAU) - Math.PI); if (d < best) { best = d; hit = i; } }); go(hit); };
  // touch: a hold, or a sideways start, takes the ring. A quick swipe up or down still scrolls the page
  let st = null; const end = () => { clearTimeout(st?.h); st = null; scrub = false; };
  canvas.addEventListener("touchstart", e => { end(); if (e.touches.length > 1 || spot(e.touches[0]).r < r0 - 22) return; const p = e.touches[0]; st = { x: p.clientX, y: p.clientY, h: setTimeout(() => { if (st) { scrub = true; follow(p); } }, 150) }; }, { passive: true });
  canvas.addEventListener("touchmove", e => { if (!st) return; const p = e.touches[0]; if (!scrub) { const dx = Math.abs(p.clientX - st.x), dy = Math.abs(p.clientY - st.y); if (Math.max(dx, dy) < 6) return; if (dx > dy) { clearTimeout(st.h); scrub = true; } else return end(); } if (e.cancelable) e.preventDefault(); follow(p); }, { passive: false });
  canvas.addEventListener("touchend", e => { if (!st) return; const was = scrub; end(); if (!was) tap(e.changedTouches[0]); if (e.cancelable) e.preventDefault(); }); canvas.addEventListener("touchcancel", end);
  let md = false; canvas.addEventListener("mousedown", e => { if (e.button || spot(e).r < r0 - 22) return; md = true; tap(e); }); addEventListener("mousemove", e => { if (md && e.buttons) { scrub = true; follow(e); } else md = false; }); addEventListener("mouseup", () => { md = scrub = false; });
  canvas.addEventListener("keydown", e => { const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7, PageDown: 30, PageUp: -30 }[e.key]; if (!by && e.key != "Home") return; e.preventDefault(); go(by ? to + by : today); });

  function bloom() { born = now(); f = mod(today - N * .45, N); D.forEach((d, i) => { d.from = 0; d.t0 = born + 80 + i * 2.6; }); wake(); }
  new IntersectionObserver(l => { const v = l.at(-1).isIntersecting; if (v && !seen) { seen = true; if (N && size()) { born ? wake() : bloom(); } } else seen = v; }, { threshold: .2 }).observe(canvas);
  new ResizeObserver(() => { if (size()) wake(300); }).observe(canvas); document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(3000); });
  return {
    set(list, t) { // [{c: kind, mo: month, first: first of the month}], t: index of today
      const n = now(), ch = []; if (list.length != N) { N = list.length; D = list.map(d => ({ ...d, from: 0, l: 0, t0: n })); today = to = f = t; canvas.setAttribute("aria-valuemax", N); canvas.setAttribute("aria-valuenow", t + 1); if (seen && size()) bloom(); return; }
      if (t != today) { if (to == today) to = t; today = t; } list.forEach((d, i) => { const o = D[i]; if (o.c != d.c) { o.from = o.l || 0; o.c = d.c; o.t0 = n; ch.push(i); } }); if (ch.length == 1 && /m\d|wr/.test(D[ch[0]].c)) wave = { i: ch[0], t: n }; wake();
    },
    go, step: d => go(to + d), today: () => go(today), enter() { born = 0; seen = false; to = today; }, get at() { return to; }
  };
};
