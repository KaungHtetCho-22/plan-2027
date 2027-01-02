// The Focus page: a Pomodoro timer. Focus, short break, and a long break after every fourth session.
// The running timer lives on this device (localStorage meridian:timer) and goes by the clock, so closing the app doesn't stop it.
// Each finished session is saved at lists/timer/<end time>: {t: what, m: minutes}
window.Timer = (() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const PLAN = { a: [25, 5, 15], b: [50, 10, 20], c: [15, 3, 10] }, KEY = "meridian:timer", LEN = 2 * Math.PI * 130;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  // mode f focus, s short break, l long break; end: clock time it finishes; left: ms left when paused or not started; n: focus sessions since the last long break
  let T = { mode: "f", plan: "a", end: 0, left: null, n: 0, t: "" }, log = {}, db = null, base = "", toast = () => {}, plans = () => [], loaded = false, ac = null, lock = null, said = "";
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && PLAN[s.plan] && /^[fsl]$/.test(s.mode)) T = { ...T, ...s }; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch {} };
  const mins = (m = T.mode) => PLAN[T.plan]["fsl".indexOf(m)], full = () => mins() * 6e4, left = () => T.end ? Math.max(0, T.end - Date.now()) : T.left ?? full(), busy = () => !!T.end || T.left != null;
  const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  // three soft bells. The phone only allows sound after a tap, so Start opens it
  const wake = () => { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac ||= new AC(); if (ac.state != "running") ac.resume(); } catch {} };
  function bell() { if (!ac || ac.state != "running") return; try { const t = ac.currentTime + .05; (T.mode == "f" ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25]).forEach((f, i) => [[1, .2], [2.01, .07], [3.02, .03]].forEach(([k, v]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t + i * .42); g.gain.linearRampToValueAtTime(v, t + i * .42 + .012); g.gain.exponentialRampToValueAtTime(.0001, t + i * .42 + 2.6 / k); o.connect(g).connect(ac.destination); o.start(t + i * .42); o.stop(t + i * .42 + 2.8); })); } catch {} }
  // keeps the screen on while a session runs, where the phone allows it
  async function screen() { const on = !!T.end && !document.hidden; try { if (on && !lock) { lock = await navigator.wakeLock?.request("screen") ?? null; lock?.addEventListener("release", () => lock = null); } else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch { lock = null; } }

  function start() { wake(); const i = $("tkI"); if (i) T.t = i.value.trim().slice(0, 80); T.end = Date.now() + left(); T.left = null; said = ""; keep(); screen(); draw(); }
  function pause() { T.left = left(); T.end = 0; keep(); screen(); draw(); }
  function to(mode) { T.mode = mode; T.end = 0; T.left = null; keep(); screen(); draw(); }
  function finish() {
    const at = T.end, was = T.mode, late = Date.now() - at;
    if (was == "f") { const m = mins("f"), v = { t: T.t, m }; T.n++; log = { ...log, [at]: v }; if (db) db.doc(`${base}/lists/timer/${at}`).set(v).catch(() => toast("That session didn't save. Check your connection.")); T.mode = T.n % 4 == 0 ? "l" : "s"; said = late > 6e4 ? `Your session ended at ${new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.` : "Well done. Time for a break."; }
    else { if (was == "l") T.n = 0; T.mode = "f"; said = "Break over. Ready for the next one?"; }
    T.end = 0; T.left = null; keep(); screen(); if (late < 6e4) bell(); draw(); if (document.documentElement.dataset.p != "timer") toast(said);
  }
  function tick() {
    // another tab may have paused or finished this timer
    if (T.end && Date.now() >= T.end && db) { // wait until the session can be saved
      let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {} if (s && s.end != T.end) { T = { ...T, ...s }; return draw(); } finish(); return; }
    paint();
  }
  const put = (e, h) => { if (e && e.dataset.h != h) { e.dataset.h = h; e.innerHTML = h; } };
  function paint() {
    const ms = left(), c = clock(ms), p = document.documentElement.dataset.p, pill = $("tkB"); if ($("tkC") && $("tkC").textContent != c) $("tkC").textContent = c; $("tkR")?.setAttribute("stroke-dashoffset", (LEN * (1 - ms / full())).toFixed(1));
    if (pill) { pill.hidden = !busy() || p == "timer"; const h = `${c} ${T.end ? T.mode == "f" ? "focus" : "break" : "paused"}`; if (pill.textContent != h) pill.textContent = h; }
    if (p == "timer") document.title = (T.end ? c + " " : "") + "Focus | Meridian";
  }
  const day = k => Object.entries(log).filter(([e]) => iso(new Date(+e)) == k).sort((a, b) => a[0] - b[0]), tall = l => l.reduce((a, [, v]) => a + v.m, 0), dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
  function draw() {
    if (!$("tkB")) { document.body.insertAdjacentHTML("beforeend", '<button id="tkB" hidden aria-label="Open the focus timer"></button>'); $("tkB").onclick = () => location.hash = "timer"; }
    const box = $("tkP"); if (!box) return; const f = T.mode == "f", k = iso(new Date()), L = day(k), typing = document.activeElement?.id == "tkI" ? $("tkI").value : null;
    const done = T.n % 4 || (T.mode == "l" ? 4 : 0), sug = f && !T.end ? plans().filter(x => x != T.t).slice(0, 4) : [];
    const mon = new Date(); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7); const W = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(d.getDate() + i); return [iso(d), tall(day(iso(d))), d]; }), top = Math.max(60, ...W.map(w => w[1])), sum = W.reduce((a, w) => a + w[1], 0);
    put(box, `<div class="tkv"><section class="tkm ${f ? "" : "tkb"}"><p class="tkh">${f ? "Focus" : T.mode == "s" ? "Short break" : "Long break"}</p>
      <div class="tkr"><svg viewBox="0 0 280 280" aria-hidden="true"><circle cx="140" cy="140" r="130"/><circle id="tkR" cx="140" cy="140" r="130" stroke-dasharray="${LEN.toFixed(1)}" transform="rotate(-90 140 140)"/></svg><div><b id="tkC" role="timer">${clock(left())}</b><span class="tkd" role="img" aria-label="${done} of 4 sessions before a long break">${[0, 1, 2, 3].map(i => `<i class="${i < done ? "on" : ""}"></i>`).join("")}</span></div></div>
      <p class="tks" role="status">${esc(said || (f ? T.end ? T.t || "Stay with it." : busy() ? "Paused" : "" : T.end ? "Stand up, stretch, drink some water." : busy() ? "Paused" : ""))}</p>
      <div class="tka">${T.end ? '<button class="btn" data-tka="pause">Pause</button>' : `<button class="btn hot" data-tka="start">${busy() ? "Carry on" : f ? "Start" : "Start break"}</button>`}${busy() ? '<button class="btn" data-tka="reset">Stop</button>' : ""}${f ? "" : '<button class="btn" data-tka="skip">Skip break</button>'}</div></section></div><div class="tkz">
      ${f && !T.end ? `<label class="tkl" for="tkI">What will you work on?</label><input id="tkI" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="One thing" value="${esc(T.t)}">${sug.length ? `<div class="tku"><span>From today’s plan</span>${sug.map(x => `<button data-tkp="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}` : ""}
      ${busy() ? "" : `<div class="tkl" id="tkQ">Length</div><div class="nc" role="group" aria-labelledby="tkQ">${Object.entries(PLAN).map(([i, [a, b]]) => `<button data-tkn="${i}" aria-pressed="${T.plan == i}">${a} min, ${b} break</button>`).join("")}</div>`}
      <div class="fr1"><h3>Today</h3><span>${L.length ? `${L.length} ${L.length == 1 ? "session" : "sessions"}, ${dur(tall(L))}` : ""}</span></div>${L.length ? `<ul class="tkt">${[...L].reverse().map(([e, v]) => `<li><span>${new Date(+e).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span><b>${esc(v.t || "Focus")}</b><small>${v.m} min</small></li>`).join("")}</ul>` : `<p class="fn">${loaded ? "No sessions yet. One is a good start." : "Opening your sessions…"}</p>`}
      <div class="fr1"><h3>This week</h3><span>${sum ? dur(sum) : ""}</span></div><ol class="tkw">${W.map(([d, m, x]) => `<li class="${d == k ? "td" : ""}" aria-label="${x.toLocaleDateString("en-GB", { weekday: "long" })}: ${m ? dur(m) : "nothing"}"><i><u style="height:${m ? Math.max(6, m / top * 100) : 0}%"></u></i><small aria-hidden="true">${x.toLocaleDateString("en-GB", { weekday: "narrow" })}</small></li>`).join("")}</ol>
      <p class="fn">Keep Meridian open to hear the bell. iPhones don’t let web apps ring while the screen is locked, so the screen stays on during a session where your phone allows it. If you leave, the time still counts.</p></div>`);
    if (typing != null && $("tkI")) { $("tkI").value = typing; $("tkI").focus({ preventScroll: true }); } paint();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("#tkP button, [data-tkg]"); if (!b) return; const d = b.dataset, back = () => document.querySelector("#tkP .tka .btn")?.focus({ preventScroll: true });
    if (d.tkg) { location.hash = "timer"; return; }
    if (d.tka == "start") { start(); back(); } else if (d.tka == "pause") { pause(); back(); } else if (d.tka == "reset") { said = ""; to(T.mode); back(); } else if (d.tka == "skip") { if (T.mode == "l") T.n = 0; said = ""; to("f"); back(); }
    else if (d.tkp) { T.t = d.tkp; keep(); draw(); } else if (d.tkn) { T.plan = d.tkn; keep(); draw(); document.querySelector(`[data-tkn="${d.tkn}"]`)?.focus({ preventScroll: true }); }
  });
  document.addEventListener("change", e => { if (e.target.id == "tkI") { T.t = e.target.value.trim().slice(0, 80); keep(); } });
  document.addEventListener("keydown", e => { if (e.target.id == "tkI" && e.key == "Enter") { e.preventDefault(); e.target.blur(); } });
  document.addEventListener("visibilitychange", () => { screen(); if (!document.hidden) { tick(); draw(); } });
  addEventListener("storage", e => { if (e.key == KEY && e.newValue) try { T = { ...T, ...JSON.parse(e.newValue) }; draw(); } catch {} });
  addEventListener("hashchange", () => setTimeout(paint)); setInterval(tick, 250);
  draw();
  return { draw, link(x) { ({ db, base, toast, plans } = x); db.collection(base + "/lists/timer").onSnapshot(q => { const m = {}; q.docs.forEach(d => { const v = d.data(); if (/^\d{13}$/.test(d.id) && v.m > 0) m[d.id] = { t: String(v.t || ""), m: +v.m }; }); log = m; loaded = true; draw(); }, () => { loaded = true; draw(); }); screen(); draw(); } };
})();
