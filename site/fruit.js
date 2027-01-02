// The Fruit page: one pick a day, what is in season, and what you have eaten.
// Saved at lists/fruit/<date>: {f: [fruit ids]}. Drawings are our own, cut open so each one is easy to recognise.
window.Fruit = (() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const L = window.FRUITS, ID = Object.fromEntries(L.map(f => [f[0], f])), MON = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, at = s => { const [y, m, d] = s.split("-"); return new Date(y, m - 1, d); };
  let ate = {}, db = null, base = "", toast = () => {}, loaded = false, skip = 0, skipDay = "", show = "now", open = null;

  // ---- drawings
  const o = (x, y, r, f, ry) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry ?? r}" fill="${f}"/>`, p = (d, f) => `<path d="${d}" fill="${f}"/>`, ring = (n, f, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n + off} 32 32)">${f}</g>`).join("");
  const LEAF = p("M33 12C35 4 43 2 49 4C47 11 41 14 33 12Z", "#3f8a4c"), line = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const citrus = (a, b, c) => o(32, 32, 27, a) + o(32, 32, 23.5, b) + ring(9, p("M32 29.5L26 13.5Q32 9 38 13.5Z", c));
  const ball = (skin, flesh, seed) => o(32, 32, 25, skin) + o(32, 32, 20, flesh) + o(32, 33, 10, seed, 11) + o(28.5, 28.5, 2, "#ffffff66");
  const A = {
    tangerine: () => citrus("#f08a1d", "#ffe3b8", "#f7a03a"), pomelo: () => citrus("#a8c25a", "#fff6ee", "#f08a98"),
    strawberry: () => p("M32 60C18 52 8 36 11 24C14 14 26 14 32 19C38 14 50 14 53 24C56 36 46 52 32 60Z", "#dd2f3d") + [[21, 28], [32, 30], [43, 28], [26, 39], [38, 39], [32, 49]].map(([x, y]) => o(x, y, 1.3, "#ffd98a", 2)).join("") + p("M32 20L18 20L24 14L21 7L30 11L32 4L34 11L43 7L40 14L46 20Z", "#3f8a4c"),
    guava: () => LEAF + o(32, 36, 23, "#7fb24a", 24) + o(32, 36, 20, "#f4f6dd", 21) + o(32, 37, 11, "#e4ecbb", 12) + ring(8, o(32, 25.5, 1.3, "#b79a55", 2)).replace(/^/, '<g transform="translate(0 5)">') + "</g>",
    banana: () => p("M12 12C13 34 27 50 52 49C56 49 57 54 53 56C26 62 4 40 7 13C7.500 10 12 9 12 12Z", "#f5c531") + line("M11 20C14 38 28 52 50 52", "#d9a313", 1.8) + p("M6.500 15L7 8L12 7.500L12.500 14Z", "#6f5520") + o(54, 52.5, 2.4, "#6f5520", 3),
    papaya: () => p("M32 4C43 10 51 26 50 40C49 53 41 60 32 60C23 60 15 53 14 40C13 26 21 10 32 4Z", "#e9a13a") + p("M32 9C41 15 47 28 46 40C45 50 39 56 32 56C25 56 19 50 18 40C17 28 23 15 32 9Z", "#f47b3f") + p("M32 22C37 27 40 34 39 41C38 47 35 49 32 49C29 49 26 47 25 41C24 34 27 27 32 22Z", "#fbb27a") + [[32, 30], [29, 35], [35, 35], [31, 40], [36, 41], [28.5, 42], [33, 45]].map(([x, y]) => o(x, y, 2, "#2e2a2a")).join(""),
    pineapple: () => p("M32 22L18 16L25 15L16 6L27 10L32 1L37 10L48 6L39 15L46 16Z", "#3f8a4c") + o(32, 41, 17, "#eeb02c", 21) + line("M20 28L46 50M17 36L40 60M28 21L49 40M44 28L18 50M47 36L24 60M36 21L15 40", "#b97a12", 1.5),
    dragonfruit: () => p("M10 22L4 12L16 15ZM54 22L60 12L48 15ZM7 40L0 36L8 32ZM57 40L64 36L56 32ZM26 8L32 0L38 8ZM18 54L12 62L26 58ZM46 54L52 62L38 58Z", "#6dab55") + o(32, 33, 26, "#dd2f86") + o(32, 33, 21.5, "#fffafc") + [[24, 24], [33, 20], [41, 26], [20, 33], [29, 31], [37, 34], [45, 36], [25, 41], [34, 43], [41, 44], [31, 50], [30, 25]].map(([x, y]) => o(x, y, 1.3, "#26232a")).join(""),
    watermelon: () => p("M3 24H61A29 29 0 0 1 3 24Z", "#2f7d46") + p("M7 24H57A25 25 0 0 1 7 24Z", "#e5f2cf") + p("M10 24H54A22 22 0 0 1 10 24Z", "#ea4353") + [[20, 30], [29, 31], [38, 30], [46, 29], [25, 38], [34, 39]].map(([x, y]) => o(x, y, 1.5, "#2b2426", 2.3)).join(""),
    mango: () => LEAF + p("M30 12C48 10 58 24 55 39C52 53 38 60 25 57C11 54 6 42 11 31C15 21 21 13 30 12Z", "#f7b42c") + p("M30 12C48 10 58 24 55 39C54 44 51 49 47 52C52 34 46 18 30 12Z", "#ef8a34") + o(23, 30, 4, "#ffffff55", 7),
    durian: () => ring(18, p("M32 1L27 12H37Z", "#8a9440")) + o(32, 32, 23, "#98a24a") + o(32, 32, 19.5, "#f3eecb") + p("M30 15C17 15 15 28 17 35C22 37 28 33 30 28Z", "#f6cf55") + p("M34 15C47 15 49 28 47 35C42 37 36 33 34 28Z", "#f6cf55") + p("M20 39C27 36 37 36 44 39C41 49 23 49 20 39Z", "#f6cf55"),
    mangosteen: () => o(32, 36, 25, "#5d2145") + o(32, 36, 19, "#b0607a") + '<g transform="translate(0 4)">' + ring(6, o(32, 23.5, 6, "#fffaf6", 8)) + "</g>" + p("M32 15L20 13L27 9L25 3L32 7L39 3L37 9L44 13Z", "#5f9a53"),
    rambutan: () => ring(20, line("M32 9Q30 5 33 1", "#d9452f", 2.4)) + ball("#cf3427", "#fdf5ee", "#a97b4f"),
    longan: () => ball("#c79a5c", "#f6eddd", "#2f211a"), lychee: () => ring(24, o(32, 7.5, 2.6, "#c92f46")) + ball("#d93d54", "#fdf3f1", "#6d3422"),
    marianplum: () => LEAF + o(32, 36, 20, "#f2a01e", 24) + o(32, 36, 16.5, "#ffc65c", 20.5) + o(32, 37, 7, "#7c5a92", 12),
    longkong: () => o(32, 32, 26, "#dcc27c") + o(32, 32, 22, "#fbf6e6") + ring(5, p("M32 30L23 16Q32 9 41 16Z", "#eee6c8")) + o(32, 21, 2.4, "#8ba35a", 4),
    santol: () => LEAF + o(32, 36, 25, "#e0a13a", 23) + o(32, 36, 21, "#fbe6b6", 19) + o(32, 36, 13, "#fffaf0", 12) + [[32, 29], [26, 38], [38, 38]].map(([x, y]) => o(x, y, 3, "#a5744a", 4.2)).join(""),
    roseapple: () => LEAF + p("M32 11C39 11 40 19 46 29C53 41 54 56 32 57C10 56 11 41 18 29C24 19 25 11 32 11Z", "#d8485a") + p("M17 51C22 46 42 46 47 51C42 58 22 58 17 51Z", "#9c2b3d") + o(24, 32, 3, "#ffffff55", 8),
    custardapple: () => LEAF + o(32, 37, 24, "#7c9c50", 22) + [[32, 21], [22, 25], [42, 25], [15, 34], [27, 32], [38, 32], [49, 34], [20, 43], [32, 42], [44, 43], [26, 52], [38, 52]].map(([x, y]) => o(x, y, 5.4, "#a9c47c", 4.8)).join(""),
    jackfruit: () => o(32, 33, 21, "#8fa043", 28) + o(32, 33, 17.5, "#f7efcf", 24.5) + [[25, 19], [39, 19], [23, 33], [41, 33], [25, 47], [39, 47]].map(([x, y]) => o(x, y, 6.3, "#f6b51f", 6.8) + o(x, y + 1, 2.3, "#b98646", 3.3)).join(""),
    tamarind: () => `<g transform="rotate(-24 32 32)">${[9, 20, 32, 44, 55].map((x, i) => o(x, 32 + [5, 0, -2, 0, 5][i], 8.2, "#9a6236", 8.6)).join("")}${[9, 20, 32, 44, 55].map((x, i) => o(x - 1, 29 + [5, 0, -2, 0, 5][i], 3.6, "#b98252", 2.6)).join("")}</g>`,
    coconut: () => line("M38 16L46 1", "#d8485a", 3.4) + p("M8 26C8 48 18 60 32 60C46 60 56 48 56 26Z", "#8fbf73") + o(32, 26, 24, "#f3f7ea", 11) + o(32, 26, 16, "#d8e8ea", 7),
    passionfruit: () => o(32, 32, 26, "#6c3a69") + o(32, 32, 22, "#f6e6ee") + o(32, 32, 18, "#f2b233") + [[26, 24], [36, 23], [42, 31], [32, 32], [22, 33], [27, 41], [37, 41]].map(([x, y]) => o(x, y, 2, "#33261f", 2.9)).join("")
  };
  const art = id => `<svg viewBox="0 0 64 64" aria-hidden="true">${A[id]()}</svg>`;

  // ---- what is in season, and today's pick: a seasonal fruit one day, an all-year one the next
  const inNow = (f, m) => f[2].includes(m), on = (f, m) => !f[2].length || inNow(f, m);
  function pick(d) { const m = d.getMonth() + 1, n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 864e5), s = L.filter(f => inNow(f, m)), y = L.filter(f => !f[2].length), t = [y, s].filter(l => l.length), k = iso(d) == skipDay ? skip : 0, i = n + 3650 + k * (k ? 1 : 0), l = t[(n + 3650 + k) % t.length]; return l[Math.floor(i / t.length) % l.length]; }
  const span = f => { const m = f[2]; if (!m.length) return "All year"; if (m.length == 12) return "All year"; return m.length == 1 ? MON[m[0] - 1] : `${MON[m[0] - 1]} to ${MON[m.at(-1) - 1]}`; };
  const day = k => ate[k] || [], has = (id, k = iso(new Date())) => day(k).includes(id), tried = () => new Set(Object.values(ate).flat());
  function toggle(id) { if (!loaded) return toast("Your fruit is still loading."); const k = iso(new Date()), was = day(k), l = was.includes(id) ? was.filter(x => x != id) : [...was, id]; ate = { ...ate, [k]: l }; draw(); db.doc(`${base}/lists/fruit/${k}`).set({ f: l }).catch(() => { ate = { ...ate, [k]: was }; draw(); toast("That didn't save. Check your connection."); }); }

  const facts = f => `<dl><dt>Choose</dt><dd>${esc(f[6])}</dd><dt>Eat</dt><dd>${esc(f[7])}</dd><dt>Keep</dt><dd>${esc(f[8])}</dd></dl>${f[9] ? `<p class="fw"><b>Take care</b> ${esc(f[9])}</p>` : ""}`;
  const put = (e, h) => { if (e && e.dataset.h != h) { e.dataset.h = h; e.innerHTML = h; } };
  function draw() {
    const now = new Date(), m = now.getMonth() + 1, f = pick(now), e = has(f[0]), T = tried(); window.drawHome?.();
    put($("frT"), `<article class="fh" style="--a:${f[3]};--b:${f[4]}"><div class="fa">${art(f[0])}</div><p>${inNow(f, m) ? `In season in ${MON[m - 1]}` : "Good all year"}</p><h3>${esc(f[1])}</h3><span>${esc(f[5])}</span><div class="fb"><button class="btn hot" data-fe="${f[0]}" aria-pressed="${e}">${e ? "Eaten today ✓" : "I ate it"}</button><button class="btn" data-fs="1">Show another</button></div></article><div class="fi" style="--a:${f[3]};--b:${f[4]}">${facts(f)}</div>`);
    const mon = new Date(now); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7); let n = 0;
    const W = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(d.getDate() + i); const k = iso(d), l = day(k); if (l.length) n++; return `<li class="${k == iso(now) ? "td" : ""}" aria-label="${d.toLocaleDateString("en-GB", { weekday: "long" })}: ${l.length ? esc(l.map(x => ID[x]?.[1]).filter(Boolean).join(", ")) : "nothing yet"}"><i>${ID[l.at(-1)] ? art(l.at(-1)) : ""}${l.length > 1 ? `<u>${l.length}</u>` : ""}</i><small aria-hidden="true">${"MTWTFSS"[i]}</small></li>`; }).join("");
    put($("frW"), `<div class="fr1"><h3>This week</h3><span>${n} of 7 days</span></div><ol>${W}</ol>`);
    const S = show == "now" ? L.filter(x => on(x, m)).sort((a, b) => inNow(b, m) - inNow(a, m)) : L;
    put($("frL"), `<div class="fr1"><h3>${show == "now" ? "Good in " + MON[m - 1] : "All fruit"}</h3><span>${[...T].filter(x => ID[x]).length} of ${L.length} tried</span></div><div class="nc" role="group" aria-label="Show"><button data-fv="now" aria-pressed="${show == "now"}">This month</button><button data-fv="all" aria-pressed="${show == "all"}">All fruit</button></div>
      <ul>${S.map(x => `<li style="--a:${x[3]};--b:${x[4]}"><button data-fo="${x[0]}" aria-expanded="${open == x[0]}">${art(x[0])}<b>${esc(x[1])}<small>${esc(span(x))}</small></b>${T.has(x[0]) ? "<em>Tried</em>" : ""}<i aria-hidden="true">${open == x[0] ? "−" : "+"}</i></button>${open == x[0] ? `<div class="fi">${facts(x)}<button class="btn" data-fe="${x[0]}" aria-pressed="${has(x[0])}">${has(x[0]) ? "Eaten today ✓" : "I ate it today"}</button></div>` : ""}</li>`).join("")}</ul>`);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("#fruit button, [data-fgo]"); if (!b) return; const d = b.dataset;
    if ("fgo" in d) { window.Food?.go(d.fgo); location.hash = "fruit"; } else if (d.fe) { const w = b.closest("#frT") ? "#frT" : "#frL"; toggle(d.fe); document.querySelector(`${w} [data-fe="${d.fe}"]`)?.focus({ preventScroll: true }); }
    else if (d.fs) { const k = iso(new Date()); if (skipDay != k) skip = 0; skipDay = k; const was = pick(new Date()); do skip++; while (pick(new Date()) == was); draw(); document.querySelector("[data-fs]")?.focus({ preventScroll: true }); }
    else if (d.fv) { show = d.fv; open = null; draw(); document.querySelector(`[data-fv="${d.fv}"]`)?.focus({ preventScroll: true }); } else if (d.fo) { open = open == d.fo ? null : d.fo; draw(); document.querySelector(`[data-fo="${d.fo}"]`)?.focus({ preventScroll: true }); }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
  return { draw, art: i => A[i] ? art(i) : "", row() { const l = day(iso(new Date())).filter(x => ID[x]), f = l.length ? ID[l.at(-1)] : pick(new Date()); return { art: art(f[0]), text: l.length ? `${f[1]} eaten${l.length > 1 ? `, and ${l.length - 1} more` : ""}` : `Fruit today: ${f[1].toLowerCase()}` }; },
    link(x) { ({ db, base, toast } = x); db.collection(base + "/lists/fruit").onSnapshot(q => { loaded = true; const m = {}; q.docs.forEach(d => { const l = d.data().f; if (Array.isArray(l)) m[d.id] = l.filter(i => ID[i]); }); ate = m; draw(); }, () => { loaded = true; draw(); }); draw(); } };
})();
