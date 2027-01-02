// The meal planner. Works out daily needs, then picks a week of meals that fits them. Everything is calculated on the phone.
// Saved at lists/meals/me: {sex, age, cm, kg, act, goal, no: [...]} and lists/meals/<Monday>: {k, d: [[[meal, staple size, protein size], ...] x 7]}
window.Meals = (() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const FD = window.FOODS, ML = window.MEALS, ID = Object.fromEntries(ML.map(m => [m[0], m])), DAY = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  const ACT = [["1.2", "Mostly sitting"], ["1.375", "Light exercise, 1 to 3 days a week"], ["1.55", "Exercise 3 to 5 days a week"], ["1.725", "Hard exercise most days"]], GOAL = [["keep", "Stay at my weight"], ["gain", "Build muscle"], ["lose", "Lose a little, slowly"]];
  const NO = { meat: "Meat and fish", pork: "Pork", beef: "Beef", poultry: "Chicken", fish: "Fish", shellfish: "Shellfish", egg: "Eggs", milk: "Milk", soy: "Soy", wheat: "Wheat", nuts: "Peanuts and nuts", sesame: "Sesame" };
  // 0 kcal, 1 protein, 2 fat, 3 carbs, 4 fibre, 5 vit A, 6 vit C, 7 folate, 8 B12, 9 calcium, 10 iron, 11 sodium
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, mon = (n = new Date()) => { const d = new Date(n.getFullYear(), n.getMonth(), n.getDate()); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }, dow = () => (new Date().getDay() + 6) % 7;
  let me = null, weeks = {}, db = null, base = "", toast = () => {}, loaded = false, sel = dow(), selOn = iso(new Date()), open = null, edit = false, draft = {}, err = "";

  // ---- what one person needs in a day
  function needs(p) {
    const bmi = p.kg / (p.cm / 100) ** 2, rest = 10 * p.kg + 6.25 * p.cm - 5 * p.age + (p.sex == "m" ? 5 : -161), use = rest * p.act;
    let goal = p.goal, note = "";
    if (goal == "lose" && bmi < 21) { goal = "keep"; note = "Your weight is already in or near the healthy range for your height, so this plan keeps it steady instead of cutting food."; }
    if (bmi < 18.5) { goal = "gain"; note = "Your weight is low for your height, so this plan gives you a little extra. It is worth talking to a doctor about it too."; }
    const k = goal == "gain" ? use + 250 : goal == "lose" ? Math.max(use * .88, use - 350, rest * 1.1, p.sex == "m" ? 1600 : 1400) : Math.max(use, p.sex == "m" ? 1600 : 1400), kg = Math.min(p.kg, 27 * (p.cm / 100) ** 2), man = p.sex == "m", old = p.age > 50;
    return { kcal: Math.round(k / 10) * 10, goal, note, n: [k, kg * (goal == "gain" ? 1.6 : goal == "lose" ? 1.4 : 1.2), 0, 0, man ? (old ? 30 : 38) : old ? 21 : 25, man ? 900 : 700, man ? 90 : 75, 400, 2.4, (man ? p.age > 70 : old) ? 1200 : 1000, man || old ? 8 : 18, 2000] };
  }

  // ---- adding up
  const grams = (m, s, p) => Object.entries(m[3]).map(([k, g]) => [k, FD[k][1] == "s" ? g * s : FD[k][1] == "p" ? g * p : g]);
  const sum = l => { const t = Array(12).fill(0); for (const v of l) for (let i = 0; i < 12; i++) t[i] += v[i]; return t; };
  const cache = {}, value = (id, s, p) => cache[id + s + "_" + p] ||= sum(grams(ID[id], s, p).map(([k, g]) => FD[k].slice(3).map(x => x * g / 100)));
  const has = m => new Set(Object.keys(m[3]).flatMap(k => FD[k][2].split(" ")).filter(Boolean));
  const fine = (m, no, month) => { const h = has(m); return (!m[5] || m[5].includes(month)) && !no.some(x => x == "meat" ? ["pork", "beef", "poultry", "fish", "shellfish"].some(y => h.has(y)) : h.has(x)); };
  const SLOT = [["b", "Breakfast"], ["l", "Lunch"], ["s", "Snack"], ["d", "Dinner"], ["s", "Evening snack"]], slots = N => N.kcal >= 2300 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3];

  // how far a day is from what it should be: lower is better
  function miss(t, N) {
    const n = N.n, off = Math.abs(t[0] - n[0]) / n[0], low = (i, w) => w * Math.max(0, 1 - t[i] / n[i]), fat = t[2] * 9 / t[0];
    return off * 14 + (off > .05 ? (off - .05) * 50 : 0) + low(1, 9) + Math.max(0, t[1] / n[1] - 1.6) * 3 + low(4, 2.5) + low(5, 2.5) + low(6, 2) + low(7, 2) + low(8, 2) + low(9, 2.5) + low(10, 2) + Math.max(0, t[11] / 2000 - 1) * 4 + Math.max(0, fat - .35) * 10 + Math.max(0, .18 - fat) * 6;
  }
  const rng = s => { let a = 7; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const SZ = [.5, .75, 1, 1.25, 1.5, 1.75, 2], PZ = [.75, 1, 1.25, 1.5, 1.75];
  // fits the sizes of the day's staples and protein to the target, one small step at a time
  function fit(ids, N, fixed = -1) {
    let d = ids.map(x => Array.isArray(x) ? [...x] : [x, 1, 1]), best = miss(sum(d.map(x => value(...x))), N);
    for (let go = true, n = 0; go && n < 24; n++) { go = false; let b = null; d.forEach((x, i) => { for (const [j, L] of [[1, SZ], [2, PZ]]) for (const q of [-1, 1]) { const v = L[L.indexOf(x[j]) + q]; if (!v || SLOT[i][0] == "s" && (v > 1.25 || v < .75)) continue; const y = d.map((z, k) => k == i ? z.map((w, c) => c == j ? v : w) : z), m = miss(sum(y.map(z => value(...z))), N); if (m < best - .001) { best = m; b = y; } } }); if (b) { d = b; go = true; } }
    return [best, d];
  }
  const pool = (p, month) => Object.fromEntries("blsd".split("").map(c => [c, ML.filter(m => m[2].includes(c) && fine(m, p.no, month)).map(m => m[0])]));
  const main = id => Object.keys(ID[id][3]).find(k => FD[k][1] == "p");
  function make(p, start, salt = "") {
    const N = needs(p), r = rng(iso(start) + JSON.stringify(p) + salt), S = slots(N), out = [], used = {};
    for (let i = 0; i < 7; i++) {
      const at = new Date(start); at.setDate(at.getDate() + i); const P = pool(p, at.getMonth() + 1), T = [];
      if (S.some(s => !P[SLOT[s][0]].length)) return null;
      for (let n = 0; n < 500; n++) { const d = S.map(s => { const l = P[SLOT[s][0]]; return l[Math.floor(r() * l.length)]; }); let rep = 0; d.forEach((x, a) => { if (d.indexOf(x) != a) rep += 6; if (used[x] != null) rep += i - used[x] < 2 ? 3.5 : i - used[x] < 4 ? 2 : 1.1; }); if (d[1] && d[3] && main(d[1]) == main(d[3])) rep += .8; T.push([miss(sum(d.map(x => value(x, 1, 1))), N) * .35 + rep, d, rep]); }
      T.sort((a, b) => a[0] - b[0]); let best = null;
      for (const [, d, rep] of T.slice(0, 40)) { const [m, y] = fit(d, N); if (!best || m + rep < best[0]) best = [m + rep, y]; }
      best[1].forEach(x => used[x[0]] = i); out.push(best[1]);
    }
    return out;
  }
  const key = p => JSON.stringify([p.sex, p.age, p.cm, p.kg, p.act, p.goal, [...p.no].sort(), 2]);
  const good = w => Array.isArray(w?.d) && w.d.length == 7 && w.d.every(d => Array.isArray(d) && d.every(x => ID[x?.[0]] && x[1] > 0 && x[2] > 0));
  function week(off = 0) { const at = mon(); at.setDate(at.getDate() + off * 7); const k = iso(at); if (!me) return null; const w = weeks[k]; if (good(w) && w.k == key(me)) return w.d; const d = make(me, at); if (!d) return null; weeks[k] = { k: key(me), d: d }; store(k); return d; }
  // the database can't hold lists inside lists, so a day is saved as text
  function store(k) { const w = weeks[k]; db?.doc(`${base}/lists/meals/${k}`).set({ k: w.k, d: w.d.map(x => JSON.stringify(x)) }).catch(() => toast("The plan didn't save. Check your connection.")); }
  function swap(i, j) {
    const d = weeks[iso(mon())].d, N = needs(me), at = mon(); at.setDate(at.getDate() + i); const c = SLOT[slots(N)[j]][0], now = d[i][j][0], seen = (swap.seen[i + "-" + j] ||= new Set([now]));
    let l = pool(me, at.getMonth() + 1)[c].filter(x => !d[i].some(y => y[0] == x) && !seen.has(x)); if (!l.length) { seen.clear(); seen.add(now); l = pool(me, at.getMonth() + 1)[c].filter(x => !d[i].some(y => y[0] == x)); }
    if (!l.length) return toast("There is no other meal that fits what you avoid.");
    let b = null; for (const x of l) { const rep = d.flat().filter(y => y[0] == x).length * .8, [m, y] = fit(d[i].map((z, k) => k == j ? x : z), N); if (!b || m + rep < b[0]) b = [m + rep, y, x]; }
    seen.add(b[2]); d[i] = b[1]; open = null; store(iso(mon())); draw(); toast(`Changed to ${ID[b[2]][1].toLowerCase()}. The rest of the day was adjusted.`);
  }
  swap.seen = {};

  // ---- the page
  const num = x => Math.round(x).toLocaleString("en-US"), put = (e, h) => { if (e && e.dataset.h != h) { e.dataset.h = h; e.innerHTML = h; } };
  const opt = (l, v) => l.map(([a, b]) => `<option value="${a}"${a == v ? " selected" : ""}>${esc(b)}</option>`).join("");
  function form() {
    const p = draft; return `<form id="mf" novalidate><h3>${me ? "Your details" : "Plan my meals"}</h3><p>${me ? "Change anything and the week is planned again." : "Tell me a little about you. Then a full week is planned for you, with calories, protein and vitamins added up."}</p>
      <fieldset><legend>Sex, because the calculation differs</legend><div class="pc">${[["m", "Male"], ["f", "Female"]].map(([a, b]) => `<button type="button" data-mlx="${a}" aria-pressed="${p.sex == a}">${b}</button>`).join("")}</div></fieldset>
      <div class="mp3">${[["age", "Age", ""], ["cm", "Height", "cm"], ["kg", "Weight", "kg"]].map(([k, l, u]) => `<label>${l}${u ? ` <small>${u}</small>` : ""}<input id="mf-${k}" data-mli="${k}" inputmode="decimal" autocomplete="off" maxlength="5" value="${esc(p[k] ?? "")}"></label>`).join("")}</div>
      <label>How active are you?<select id="mf-act" data-mli="act">${opt(ACT, p.act)}</select></label><label>What do you want?<select id="mf-goal" data-mli="goal">${opt(GOAL, p.goal)}</select></label>
      <fieldset><legend>Leave out</legend><div class="mpo">${Object.entries(NO).map(([k, l]) => `<button type="button" data-mln="${k}" aria-pressed="${p.no.includes(k)}">${l}</button>`).join("")}</div></fieldset>
      <p class="fw"><b>Not for everyone</b> Talk to a doctor or dietitian instead if you are pregnant or breastfeeding, have diabetes or kidney disease, or have had an eating disorder. With a food allergy, always check labels and ask the seller.</p>
      ${err ? `<p class="mpe" role="alert">${esc(err)}</p>` : ""}<div class="fb"><button class="btn hot" type="submit">${me ? "Plan my week again" : "Plan my week"}</button>${me ? '<button class="btn" type="button" data-mlc="1">Cancel</button>' : ""}</div></form>`;
  }
  const BAR = [[4, "Fibre", "g"], [5, "Vitamin A", "mcg"], [6, "Vitamin C", "mg"], [7, "Folate", "mcg"], [8, "Vitamin B12", "mcg"], [9, "Calcium", "mg"], [10, "Iron", "mg"]];
  function draw() {
    setTimeout(() => window.Shop?.draw()); window.drawHome?.(); const box = $("mp"); if (!box) return;
    if (!loaded) return put(box, '<p class="fn">Opening your meal plan…</p>');
    if (!me || edit) { if (!draft.no) draft = me ? { ...me, no: [...me.no] } : { sex: "", age: "", cm: "", kg: "", act: "1.375", goal: "keep", no: [] }; return put(box, form()); }
    if (selOn != iso(new Date())) { selOn = iso(new Date()); sel = dow(); open = null; }
    const w = week(); if (!w) return put(box, '<div class="mpz"><h3>Nothing fits yet</h3><p>Too many foods are left out to make a full day. Allow one more and try again.</p><button class="btn" data-mle="1">Change my details</button></div>');
    const N = needs(me), n = N.n, d = w[sel], t = sum(d.map(x => value(...x))), S = slots(N), date = mon(); date.setDate(date.getDate() + sel);
    const low = BAR.filter(([i]) => t[i] / n[i] < .7).map(b => b[1].replace(/^(Fibre|Folate|Calcium|Iron)$/, x => x.toLowerCase()).replace("Vitamin", "vitamin")), part = [t[1] * 4, t[3] * 4, t[2] * 9], all = part[0] + part[1] + part[2];
    put(box, `<ol class="mpd" role="group" aria-label="Day">${DAY.map((x, i) => `<li><button data-mls="${i}" aria-pressed="${i == sel}" aria-label="${x}${i == dow() ? ", today" : ""}"><small>${x[0]}</small>${new Date(+mon().setDate(mon().getDate() + i)).getDate()}</button></li>`).join("")}</ol>
      <section class="mpt"><p>${sel == dow() ? "Today" : esc(date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }))}</p><div class="mpk"><b>${num(t[0])}</b><span>calories<br>your day needs about ${num(N.kcal)}</span></div>
        <div class="mpm" aria-hidden="true">${part.map((x, i) => `<i style="flex:${(x / all).toFixed(3)}" class="q${i}"></i>`).join("")}</div><dl>${[["Protein", 1, `need ${num(n[1])}`], ["Carbs", 3, ""], ["Fat", 2, ""]].map(([l, i, x], k) => `<div class="q${k}"><dt>${l}</dt><dd>${num(t[i])} g <small>${x}</small></dd></div>`).join("")}</dl></section>
      ${N.note ? `<p class="mpn">${esc(N.note)}</p>` : ""}
      <ul class="mpl">${d.map((x, j) => { const m = ID[x[0]], v = value(...x), o = open == j; return `<li><button class="mpr" data-mlo="${j}" aria-expanded="${o}"><small>${SLOT[S[j]][1]}</small><b>${esc(m[1])}</b><span>${num(v[0])} calories, ${num(v[1])} g protein</span><i aria-hidden="true">${o ? "−" : "+"}</i></button>${o ? `<div class="mpi"><table>${grams(m, x[1], x[2]).map(([k, g]) => `<tr><th scope="row">${esc(FD[k][0])}</th><td>${g < 2.5 ? "a pinch" : g < 20 ? Math.round(g) + " g" : Math.round(g / 5) * 5 + " g"}</td></tr>`).join("")}</table><p>${esc(m[4])}</p><button class="btn" data-mlw="${j}">Swap this meal</button></div>` : ""}</li>`; }).join("")}</ul>
      <div class="fr1"><h3>Vitamins and minerals</h3><span>of a day’s need</span></div><ul class="mpv">${BAR.map(([i, l, u]) => { const q = t[i] / n[i]; return `<li><span>${l}</span><i aria-hidden="true"><u class="${q < .7 ? "lo" : ""}" style="width:${Math.min(100, q * 100).toFixed(0)}%"></u></i><b>${Math.round(q * 100)}%</b><small>${t[i] < 10 ? t[i].toFixed(1) : num(t[i])} ${u}</small></li>`; }).join("")}</ul>
      <p class="mpn">${me.no.includes("meat") && t[8] / n[8] < .7 ? "Without meat and fish, vitamin B12 is hard to get from food alone. Ask a pharmacist about a supplement. " : ""}${low.length ? `A bit low today: ${esc(low.join(", "))}. One lighter day is fine. What counts is your usual week.` : "This day covers at least 70% of everything on the list."} Salt: about ${(t[11] * 2.54 / 1000).toFixed(1)} g, and the advice is to stay under 5 g. Restaurant food is usually saltier.</p>
      <div class="fb"><button class="btn" data-mlg="1">Plan a different week</button><button class="btn" data-mle="1">Change my details</button></div>
      <p class="fn">These are estimates, not medical advice. Ingredient values come from the US Department of Agriculture’s food database, with home-style portions. Real dishes vary, often by a few hundred calories a day. Vitamin D isn’t counted, because most of it comes from sunlight. Let hunger guide you too.</p>`);
  }
  let salt = 0;
  async function save() {
    const f = k => parseFloat(String(draft[k]).replace(",", ".")), p = { sex: draft.sex, age: Math.floor(f("age")), cm: f("cm"), kg: f("kg"), act: +draft.act, goal: draft.goal, no: draft.no }; err = "";
    if (!p.sex) err = "Choose male or female, because the calculation differs."; else if (!(p.age > 0 && p.age <= 100)) err = "Type your age in years."; else if (p.age < 18) err = "This planner is only for adults. Under 18, bodies are still growing and need different amounts."; else if (!(p.cm >= 130 && p.cm <= 220)) err = "Type your height in centimetres, for example 170."; else if (!(p.kg >= 35 && p.kg <= 250)) err = "Type your weight in kilograms, for example 65.";
    if (err) { draw(); return $("mf").querySelector(".mpe")?.scrollIntoView({ block: "center" }); }
    const was = me; try { await db.doc(base + "/lists/meals/me").set(p); } catch { return toast("Your details didn't save. Check your connection."); }
    me = p; edit = false; draft = {}; open = null; swap.seen = {}; if (!was || key(was) != key(p)) delete weeks[iso(mon())]; draw(); $("fruit").scrollIntoView(); scrollTo(0, 0);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("#mp button"); if (!b) return; const d = b.dataset, back = s => document.querySelector("#mp " + s)?.focus({ preventScroll: true });
    if (d.mls) { sel = +d.mls; open = null; draw(); back(`[data-mls="${d.mls}"]`); } else if (d.mlo) { open = open == d.mlo ? null : +d.mlo; draw(); back(`[data-mlo="${d.mlo}"]`); } else if (d.mlw) { const j = +d.mlw; swap(sel, j); back(`[data-mlo="${j}"]`); }
    else if (d.mlg) { const k = iso(mon()), x = make(me, mon(), String(Date.now()) + salt++); if (x) { weeks[k] = { k: key(me), d: x }; swap.seen = {}; open = null; store(k); draw(); scrollTo({ top: 0, behavior: "instant" }); toast("Here is a new week."); } }
    else if (d.mle) { edit = true; draft = {}; err = ""; draw(); scrollTo({ top: 0, behavior: "instant" }); } else if (d.mlc) { edit = false; draft = {}; err = ""; draw(); scrollTo({ top: 0, behavior: "instant" }); }
    else if (d.mlx) { draft.sex = d.mlx; draw(); back(`[data-mlx="${d.mlx}"]`); } else if (d.mln) { draft.no = draft.no.includes(d.mln) ? draft.no.filter(x => x != d.mln) : [...draft.no, d.mln]; draw(); back(`[data-mln="${d.mln}"]`); }
  });
  for (const ev of ["input", "change"]) document.addEventListener(ev, e => { const k = e.target.dataset?.mli; if (k && e.target.closest("#mf")) draft[k] = e.target.value; });
  document.addEventListener("submit", e => { if (e.target.id == "mf") { e.preventDefault(); save(); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
  const okMe = p => p && /^[mf]$/.test(p.sex) && p.age >= 18 && p.cm > 0 && p.kg > 0 && p.act > 0 && Array.isArray(p.no);
  return { draw, make, needs, value, sum, ID, slots, mon, week, grams, ready: () => loaded,
    row() { if (!loaded || !me) return null; const w = week(); if (!w) return null; const h = new Date().getHours(), d = w[dow()], j = h < 10 ? 0 : h < 15 ? 1 : 3; return `${SLOT[j][1]}: ${ID[d[j][0]][1]}`; },
    link(x) { ({ db, base, toast } = x); db.collection(base + "/lists/meals").onSnapshot(q => { const m = {}; let p = null; q.docs.forEach(d => { const v = d.data(); if (d.id == "me") p = okMe(v) ? v : null; else if (Array.isArray(v?.d)) { try { m[d.id] = { k: v.k, d: v.d.map(x => typeof x == "string" ? JSON.parse(x) : x) }; } catch {} } }); me = p; weeks = m; loaded = true; draw(); }, () => { loaded = true; draw(); }); draw(); } };
})();
// ---- the tabs of the Food page
window.Food = (() => {
  let tab = "meals"; try { tab = sessionStorage.getItem("meridian:food") || "meals"; } catch {}
  const draw = () => { document.querySelectorAll("#fdT button").forEach(b => b.setAttribute("aria-pressed", b.dataset.fd == tab)); document.querySelectorAll("[data-fp]").forEach(e => e.hidden = e.dataset.fp != tab); };
  const go = t => { tab = t; try { sessionStorage.setItem("meridian:food", t); } catch {} draw(); };
  document.addEventListener("click", e => { const b = e.target.closest("#fdT [data-fd]"); if (b) go(b.dataset.fd); }, true); draw();
  return { go };
})();
