// The shopping list: adds up what the planned meals need, and turns cooked weights into what you buy.
// Saved at lists/shop/<Monday>: {b: {ingredient: grams bought}} and lists/shop/mine: {l: [{t, d}]} for things typed in by hand.
window.Shop = (() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const PART = ["Vegetables and fruit", "Meat, fish, eggs and tofu", "Milk, yogurt and cheese", "Rice, pasta, bread and beans", "Nuts and seeds", "Check your cupboard"];
  // ingredient: [name in the shop, part, grams to buy for each gram in the recipe, grams in one piece, one, many]. Without a piece it is shown in grams.
  const BUY = {
    spin: ["Spinach", 0, 1.25], cabb: ["Cabbage", 0, 1.1], broc: ["Broccoli", 0, 1.25], lbean: ["Green beans", 0, 1.1], pump: ["Pumpkin", 0, 1.3], mush: ["Oyster mushrooms", 0, 1.1], lett: ["Lettuce", 0, 1.2], peas: ["Green peas, frozen", 0, 1],
    carrot: ["Carrots", 0, 1.1, 75], tom: ["Tomatoes", 0, 1, 120], cuc: ["Cucumbers", 0, 1, 200], onion: ["Onions", 0, 1.1, 110], pepper: ["Sweet peppers", 0, 1.2, 160], avo: ["Avocados", 0, 1, 140], potato: ["Potatoes", 0, 1.1], swpot: ["Sweet potatoes", 0, 1.15], corn: ["Corn on the cob", 0, 1, 100],
    garlic: ["Garlic", 0, 1, 40, "head", "heads"], ginger: ["Ginger", 0, 1.2, 1e9, "small piece", ""], lemon: ["Lemons", 0, 1, 40], lime: ["Limes", 0, 1, 20],
    banana: ["Bananas", 0, 1, 105], apple: ["Apples", 0, 1, 160], orange: ["Oranges", 0, 1, 140], guava: ["Guavas", 0, 1, 180], mango: ["Mangoes", 0, 1, 200], papaya: ["Papaya", 0, 1.5], pine: ["Pineapple, cut", 0, 1], straw: ["Strawberries", 0, 1.05],
    chick: ["Chicken breast", 1, 1.35], pork: ["Lean pork", 1, 1.35], beef: ["Lean beef", 1, 1.35], tilapia: ["White fish fillets", 1, 1.25], mack: ["Mackerel fillets", 1, 1.25], salmon: ["Salmon fillets", 1, 1.25], shrimp: ["Shrimp, peeled", 1, 1.25], tuna: ["Tuna in water", 1, 1, 120, "can", "cans"], egg: ["Eggs", 1, 1, 50], tofu: ["Firm tofu", 1, 1], tempeh: ["Tempeh", 1, 1],
    milk: ["Milk", 2, 1, 0, "ml"], soymilk: ["Soy milk with added calcium", 2, 1, 0, "ml"], yog: ["Plain low-fat yogurt", 2, 1], greek: ["Plain Greek yogurt", 2, 1], cheese: ["Mozzarella", 2, 1], feta: ["Feta", 2, 1], parm: ["Parmesan", 2, 1],
    rice: ["Jasmine rice, dry", 3, .36], brown: ["Brown rice, dry", 3, .4], quinoa: ["Quinoa, dry", 3, .36], pasta: ["Wholewheat pasta, dry", 3, .45], egn: ["Egg noodles, dry", 3, .45], oats: ["Rolled oats", 3, 1], wbread: ["Wholewheat bread", 3, 1, 35, "slice", "slices"], tortilla: ["Wholewheat tortillas", 3, 1, 45], lentil: ["Lentils, dry", 3, .4], kidney: ["Kidney beans", 3, 1, 240, "can", "cans"], bbean: ["Black beans", 3, 1, 240, "can", "cans"], chickpea: ["Chickpeas", 3, 1, 240, "can", "cans"], soyb: ["Soybeans, frozen and shelled", 3, 1], cmilk: ["Coconut milk", 3, 1, 0, "ml"],
    peanut: ["Roasted peanuts", 4, 1], cashew: ["Roasted cashews", 4, 1], almond: ["Almonds", 4, 1], walnut: ["Walnuts", 4, 1], chia: ["Chia seeds", 4, 1], sesame: ["Sesame seeds", 4, 1],
    pbutter: ["Peanut butter", 5], oil: ["Cooking oil", 5], olive: ["Olive oil", 5], soy: ["Soy sauce", 5], salt: ["Salt", 5], honey: ["Honey", 5], curryp: ["Curry powder", 5]
  };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, dow = () => (new Date().getDay() + 6) % 7;
  let bought = {}, mine = [], db = null, base = "", toast = () => {}, loaded = false, next = dow() > 4;

  const weight = (g, u = "g") => { const s = g < 100 ? 10 : 50, n = Math.max(s, Math.ceil(g / s - .1) * s); return n < 1000 ? `${n} ${u}` : `${+(n / 1000).toFixed(2)} ${u == "ml" ? "litres" : "kg"}`; };
  function amount(k, g) { const [, part, f, one, a, b] = BUY[k]; if (part == 5) return ""; if (!one) return weight(g * f, a); if (one == 1e9) return "1 " + a; const n = Math.max(1, Math.ceil(g * f / one - .15)); return a ? `${n} ${n == 1 ? a : b}` : String(n); }
  const monday = () => { const d = Meals.mon(); if (next) d.setDate(d.getDate() + 7); return d; }, key = () => iso(monday());
  function need() { const w = Meals.week(next ? 1 : 0); if (!w) return null; const from = next ? 0 : dow(), t = {}; w.slice(from).flat().forEach(([id, s, p]) => Meals.grams(Meals.ID[id], s, p).forEach(([k, g]) => t[k] = (t[k] || 0) + g)); return { t, from, w }; }
  // bought stays ticked unless a swapped meal now needs clearly more
  const has = (k, g) => (bought[key()]?.[k] || 0) * 1.1 >= g;
  const put = (e, h) => { if (e && e.dataset.h != h) { e.dataset.h = h; e.innerHTML = h; } };
  const line = (attr, on, name, amt) => `<li><button role="checkbox" aria-checked="${on}" ${attr}><i aria-hidden="true"></i><b>${esc(name)}</b>${amt ? `<span>${esc(amt)}</span>` : ""}</button></li>`;
  function draw() {
    const box = $("slP"); if (!box) return; if (!loaded || !Meals.ready()) return put(box, '<p class="fn">Opening your list…</p>');
    const own = `<div class="fr1"><h3>My own things</h3></div><form id="slF"><input id="slI" aria-label="Add something to the list" placeholder="Add something" maxlength="60" autocomplete="off" enterkeyhint="done"><button class="btn">Add</button></form>${mine.length ? `<ul class="sll">${mine.map((x, i) => line(`data-slm="${i}"`, !!x.d, x.t)).join("")}</ul>${mine.some(x => x.d) ? '<button class="btn slc" data-slc="1">Clear ticked</button>' : ""}` : ""}`;
    const keep = $("slI")?.value || "", focus = document.activeElement?.id == "slI", n = need();
    if (!n) put(box, `<div class="mpz"><h3>Plan your meals first</h3><p>Your shopping list is made from your meal plan.</p><button class="btn hot" data-slg="1">Go to Meals</button></div>${own}`);
    else {
      const ks = Object.keys(n.t).filter(k => BUY[k]), real = ks.filter(k => BUY[k][1] != 5), got = real.filter(k => has(k, n.t[k])).length, a = monday(), z = Meals.mon(); a.setDate(a.getDate() + n.from); z.setDate(z.getDate() + (next ? 13 : 6)); const f = d => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      put(box, `<div class="nc" role="group" aria-label="Which days"><button data-sln="0" aria-pressed="${!next}">Rest of this week</button><button data-sln="1" aria-pressed="${next}">Next week</button></div>
        <section class="slt"><p>${iso(a) == iso(z) ? f(a) : `${f(a)} to ${f(z)}`}, for one person</p><b>${real.length - got ? `${real.length - got} to buy` : "All bought"}</b><i aria-hidden="true"><u style="width:${real.length ? got / real.length * 100 : 0}%"></u></i><button class="btn" data-sls="1">Send this list</button></section>
        ${PART.map((p, i) => { const l = ks.filter(k => BUY[k][1] == i).sort((x, y) => has(x, n.t[x]) - has(y, n.t[y]) || BUY[x][0].localeCompare(BUY[y][0])); return l.length ? `<div class="slh"><h3>${p}</h3></div>${i == 1 ? '<p class="mpn">Fresh fish, chicken and shrimp keep only a day or two in the fridge. Freeze what you’ll cook later.</p>' : ""}<ul class="sll">${l.map(k => line(`data-slk="${k}"`, has(k, n.t[k]), BUY[k][0], amount(k, n.t[k]))).join("")}</ul>` : ""; }).join("")}
        ${own}<details class="sld"><summary>Meals this covers</summary>${n.w.slice(n.from).map((d, i) => { const x = monday(); x.setDate(x.getDate() + n.from + i); return `<p><b>${x.toLocaleDateString("en-GB", { weekday: "long" })}</b> ${d.map(y => esc(Meals.ID[y[0]][1])).join(", ")}</p>`; }).join("")}</details>
        <p class="fn">Amounts are rounded up a little. Rice, pasta, lentils and meat are shown as dry or raw weights, which is how you buy them. If you swap a meal, the list changes too.</p>`);
    }
    if ($("slI") && keep) $("slI").value = keep; if (focus) $("slI")?.focus({ preventScroll: true });
  }
  const save = (id, v, back) => db.doc(`${base}/lists/shop/${id}`).set(v).catch(() => { back(); draw(); toast("That didn't save. Check your connection."); });
  const saveMine = l => { const was = mine; mine = l; draw(); save("mine", { l }, () => mine = was); };
  function text() { const n = need(), ks = Object.keys(n.t).filter(k => BUY[k] && !has(k, n.t[k])), out = ["Shopping list"]; PART.forEach((p, i) => { const l = ks.filter(k => BUY[k][1] == i).sort((x, y) => BUY[x][0].localeCompare(BUY[y][0])); if (l.length) out.push("", p, ...l.map(k => `- ${BUY[k][0]}${amount(k, n.t[k]) ? ": " + amount(k, n.t[k]) : ""}`)); }); const m = mine.filter(x => !x.d); if (m.length) out.push("", "My own things", ...m.map(x => "- " + x.t)); return out.join("\n"); }
  async function send() { const t = text(); if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name == "AbortError") return; } } try { await navigator.clipboard.writeText(t); toast("List copied. Paste it anywhere."); } catch { toast("Your browser didn't allow copying."); } }
  document.addEventListener("click", e => {
    const b = e.target.closest("#slP button"); if (!b) return; const d = b.dataset, back = s => document.querySelector("#slP " + s)?.focus({ preventScroll: true });
    if (d.slk) { if (!loaded) return; const k = key(), was = bought[k] || {}, g = need().t[d.slk], v = { ...was }; if (has(d.slk, g)) delete v[d.slk]; else v[d.slk] = Math.ceil(g); bought = { ...bought, [k]: v }; draw(); back(`[data-slk="${d.slk}"]`); save(k, { b: v }, () => bought = { ...bought, [k]: was }); }
    else if (d.slm) { saveMine(mine.map((x, i) => i == d.slm ? { t: x.t, d: x.d ? 0 : 1 } : x)); back(`[data-slm="${d.slm}"]`); } else if (d.slc) { saveMine(mine.filter(x => !x.d)); $("slI")?.focus({ preventScroll: true }); }
    else if (d.sln) { next = d.sln == "1"; draw(); back(`[data-sln="${d.sln}"]`); } else if (d.sls) send(); else if (d.slg) window.Food?.go("meals");
  });
  document.addEventListener("submit", e => { if (e.target.id != "slF") return; e.preventDefault(); const t = $("slI").value.trim(); if (!t || !loaded) return; $("slI").value = ""; saveMine([...mine, { t, d: 0 }].slice(-100)); $("slI")?.focus({ preventScroll: true }); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
  return { draw, text, BUY, amount, link(x) { ({ db, base, toast } = x); db.collection(base + "/lists/shop").onSnapshot(q => { const m = {}; let l = []; q.docs.forEach(d => { const v = d.data(); if (d.id == "mine") l = Array.isArray(v.l) ? v.l.filter(y => typeof y?.t == "string") : []; else if (v.b && typeof v.b == "object") m[d.id] = v.b; }); bought = m; mine = l; loaded = true; draw(); }, () => { loaded = true; draw(); }); draw(); } };
})();
