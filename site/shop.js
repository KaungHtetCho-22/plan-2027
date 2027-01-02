// The shopping list: you add things, sorted by kind, with a small drawing each. Nothing is listed until you add it.
// Saved at lists/shop/mine: {l: [{i: id, t: name, q: amount, c: kind, d: 1 when in the basket}], h: [{t, c}] things bought before}
window.Shop = (() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // ---- drawings, all our own
  const o = (x, y, r, f, ry) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry ?? r}" fill="${f}"/>`, p = (d, f) => `<path d="${d}" fill="${f}"/>`, r = (x, y, w, h, f, c = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${c}" fill="${f}"/>`, l = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const D = {
    egg: o(32, 34, 19, "#f0c79a", 24) + o(26, 26, 5, "#ffffff66", 7),
    milk: p("M20 24L26 12H42L48 24V56H20Z", "#f4f7fb") + p("M20 24L26 12H42L48 24Z", "#5b8fd0") + r(20, 34, 28, 12, "#5b8fd0", 0) + r(27, 6, 14, 7, "#3f6fae", 2),
    bread: p("M8 26C8 16 18 13 32 13C46 13 56 16 56 26C56 31 53 33 52 34V52H12V34C11 33 8 31 8 26Z", "#c98742") + p("M13 26C13 20 21 18 32 18C43 18 51 20 51 26C51 29 48 31 47 32V47H17V32C16 31 13 29 13 26Z", "#f6ddb0"),
    rice: p("M18 20H46L52 54C52 58 12 58 12 54Z", "#f3ead6") + p("M20 10H44L46 20H18Z", "#c9a25f") + o(32, 38, 10, "#1b6a45") + o(28, 38, 2, "#fff", 4) + o(33, 36, 2, "#fff", 4) + o(37, 40, 2, "#fff", 4),
    meat: p("M10 34C8 20 22 10 36 12C52 14 58 26 54 38C50 50 36 54 24 52C16 51 11 44 10 34Z", "#c6434a") + p("M16 34C15 24 25 17 36 18C47 19 52 27 49 36C46 45 35 48 26 46C20 45 17 40 16 34Z", "#e8858a") + o(38, 29, 6, "#fff3ee") + o(38, 29, 3, "#e6cfc4"),
    chicken: p("M22 42C8 32 14 10 34 10C52 10 58 28 46 38C38 45 30 46 22 42Z", "#d98d45") + l("M24 41L14 51", "#f3ead9", 7) + o(11, 50, 4.5, "#f3ead9") + o(15, 55, 4.5, "#f3ead9") + o(36, 21, 9, "#ffffff3a", 5),
    fish: p("M6 32C16 16 34 14 46 30L58 20V46L46 35C34 50 16 48 6 32Z", "#6b9fc4") + o(18, 29, 2.6, "#1d2a36") + l("M27 24C30 29 30 36 27 41M35 26C37 30 37 35 35 38", "#4a7fa5", 2.4),
    veg: p("M32 60C30 50 28 44 20 38L26 34L31 42V32H35V42L42 34L46 38C38 44 35 50 36 60Z", "#8fbf62") + o(20, 27, 11, "#3f8a4c") + o(33, 18, 13, "#4c9c5a") + o(45, 27, 11, "#3f8a4c"),
    tomato: o(32, 37, 23, "#dd4536", 20) + o(23, 31, 5, "#ffffff40", 7) + p("M32 21L21 18L28 14L26 7L32 12L39 7L37 14L44 18Z", "#3f8a4c"),
    carrot: p("M44 20C50 26 24 54 10 58C12 44 38 14 44 20Z", "#ee8432") + l("M30 32L35 37M22 42L26 46", "#c9621b", 2.4) + p("M42 22C40 10 48 6 52 8C50 12 50 14 48 16C54 12 60 14 58 20C52 24 46 24 42 22Z", "#3f8a4c"),
    cheese: p("M6 36L44 14C54 16 58 24 58 32V36Z", "#f8d365") + p("M6 36H58V52H6Z", "#eebb3c") + o(20, 45, 4, "#d39f22") + o(40, 43, 5, "#d39f22") + o(42, 27, 4, "#e6b733", 3),
    noodle: p("M8 32H56C56 46 46 54 32 54C18 54 8 46 8 32Z", "#b9352a") + p("M14 32C14 20 22 22 24 27C26 18 36 18 38 27C42 20 50 22 50 32Z", "#f4d58c") + l("M36 24L54 6M42 26L60 12", "#8a5a34", 3),
    snack: p("M16 10H48L46 18L50 54H14L18 18Z", "#e2703a") + o(32, 36, 11, "#ffe3a8") + o(29, 33, 1.6, "#c98742") + o(35, 37, 1.6, "#c98742") + o(30, 40, 1.6, "#c98742") + l("M17 14H47", "#b9501f", 2),
    coffee: p("M12 24H46V42C46 50 40 54 29 54C18 54 12 50 12 42Z", "#f3efe8") + l("M46 29C57 28 57 43 45 42", "#f3efe8", 5) + o(29, 24, 17, "#7a4b2c", 4.5) + l("M22 15C20 11 25 10 23 6M33 15C31 11 36 10 34 6", "#b9b4ab", 2.4),
    water: r(26, 4, 12, 8, "#3f6fae", 2) + p("M26 12H38C38 18 46 20 46 28V54C46 58 43 60 40 60H24C21 60 18 58 18 54V28C18 20 26 18 26 12Z", "#bfe0f2") + r(18, 32, 28, 14, "#4f93c9", 0),
    soap: r(8, 28, 48, 26, "#79b9ad", 12) + r(16, 34, 32, 14, "#a7d6cd", 7) + o(20, 18, 7, "#cfe7f5") + o(35, 13, 5, "#cfe7f5") + o(46, 20, 4, "#cfe7f5"),
    bottle: r(24, 4, 10, 8, "#5f6b78", 2) + l("M34 7H44V11", "#5f6b78", 4) + r(26, 11, 6, 8, "#5f6b78", 0) + p("M18 26C18 20 24 18 29 18C34 18 42 20 42 26V54C42 58 40 60 36 60H24C20 60 18 58 18 54Z", "#9a7fc0") + r(22, 32, 16, 16, "#f4effa", 3),
    clean: p("M24 20H40L46 32V56C46 59 44 60 42 60H20C18 60 16 59 16 56V32Z", "#4f93c9") + p("M22 6H46L52 14H38V20H26V14H22Z", "#e0703f") + o(31, 43, 10, "#fff") + l("M31 37V49M25 43H37", "#4f93c9", 3),
    tissue: o(28, 24, 20, "#f4f1ec", 11) + p("M8 24V46C8 52 17 57 28 57C39 57 48 52 48 46V24Z", "#e6e1d8") + o(28, 24, 20, "#f7f5f1", 11) + o(28, 24, 7, "#b99a72", 4) + p("M48 28L58 32V56L48 50Z", "#f4f1ec"),
    brush: l("M12 54L44 18", "#4f93c9", 7) + p("M38 18L48 8L58 17L48 27Z", "#f4f7fb") + l("M44 13L52 21M49 10L55 15", "#79b9ad", 2.4),
    pill: `<g transform="rotate(-40 32 32)">${r(6, 21, 52, 22, "#f4f1ec", 11)}${p("M32 21H47A11 11 0 0 1 47 43H32Z", "#d2524c")}</g>` + o(23, 31, 5, "#ffffffaa", 2),
    shirt: p("M22 8C26 14 38 14 42 8L60 18L54 30L47 27V56H17V27L10 30L4 18Z", "#4f7fb8") + p("M22 8C26 14 38 14 42 8L46 10C42 19 22 19 18 10Z", "#34608f"),
    plug: r(12, 14, 26, 36, "#3d434b", 6) + p("M27 21L18 34H25L23 44L33 30H26Z", "#f5c531") + l("M38 32H46C52 32 52 40 52 46V56", "#8b929b", 4),
    pet: o(32, 42, 14, "#a8714a", 12) + o(14, 29, 6, "#a8714a", 8) + o(26, 17, 6, "#a8714a", 8) + o(39, 17, 6, "#a8714a", 8) + o(51, 29, 6, "#a8714a", 8),
    home: p("M6 32L32 10L58 32V35H52V56H12V35H6Z", "#d2694a") + p("M16 32L32 19L48 32V56H16Z", "#f8ead9") + r(27, 38, 10, 18, "#8a5a34", 2),
    bag: p("M12 22H52L56 58H8Z", "#d9a441") + l("M22 28V18C22 6 42 6 42 18V28", "#8a5f17", 3.4),
    basket: l("M18 28L28 10M46 28L36 10", "#8a5f17", 4) + r(4, 25, 56, 9, "#c98742", 4) + p("M9 34H55L50 56C50 58 48 59 46 59H18C16 59 14 58 14 56Z", "#e0a75e") + l("M23 40V52M32 40V52M41 40V52", "#a86d2c", 3)
  };
  const svg = k => `<svg viewBox="0 0 64 64" aria-hidden="true">${D[k]}</svg>`;
  // kinds: [id, name, drawing, tint]
  const KIND = [["food", "Food", "veg", "#e6f2e1"], ["drink", "Drinks", "water", "#e2f0f8"], ["house", "Household", "home", "#fbe8df"], ["care", "Personal care", "brush", "#eee7f6"], ["health", "Health", "pill", "#fde6e4"], ["wear", "Clothes", "shirt", "#e4ecf6"], ["tech", "Tech", "plug", "#eceef0"], ["pet", "Pets", "pet", "#f4e9df"], ["other", "Other", "bag", "#faf0d8"]], KI = Object.fromEntries(KIND.map(k => [k[0], k]));
  // words that give a thing its kind and drawing; the first match wins
  const WORD = [
    ["pet", "pet", "cat food|dog food|pet|cat litter|litter|kibble"], ["care", "bottle", "shampoo|conditioner|lotion|sunscreen|sunblock|body wash|moisturi[sz]er|perfume|deodorant|face wash|cleanser|hair gel"], ["care", "brush", "toothbrush|toothpaste|floss|mouthwash|razor|shaving"], ["care", "tissue", "cotton|pads?|wipes"],
    ["house", "clean", "detergent|bleach|cleaner|softener|fabric|dish ?soap|dishwashing|spray|laundry"], ["house", "tissue", "tissues?|toilet paper|toilet roll|paper towels?|napkins?|kitchen roll"], ["care", "soap", "soap|hand ?wash"], ["house", "home", "sponges?|trash bags?|garbage bags?|bin bags?|foil|broom|mop|light ?bulbs?|candles?|bucket|towels?|pillow|bedsheets?|pan|plates?|cups?"],
    ["health", "pill", "medicines?|vitamins?|paracetamol|ibuprofen|pills?|bandages?|plasters?|masks?|supplements?|protein powder|creatine"], ["tech", "plug", "batter(?:y|ies)|chargers?|cables?|adapter|mouse|keyboard|usb|ssd|headphones?|earphones?|power bank"], ["wear", "shirt", "shirts?|t-?shirts?|socks?|shoes?|trousers|pants|jeans|jacket|underwear|shorts|dress|hat|cap|belt"],
    ["drink", "coffee", "coffee|tea|latte|cocoa|matcha"], ["drink", "water", "water|juice|cola|coke|soda|beer|wine|sprite|drinks?|kombucha"], ["food", "milk", "(?:soy |oat |almond )?milk|yogh?urt|cream"], ["food", "egg", "eggs?"], ["food", "bread", "bread|toast|buns?|bagels?|tortillas?|rolls?"], ["food", "rice", "rice|oats?|flour|cereal|quinoa|lentils?|beans?|chickpeas?"], ["food", "noodle", "noodles?|pasta|spaghetti|ramen|mama"],
    ["food", "chicken", "chicken|turkey|duck"], ["food", "fish", "fish|salmon|tuna|shrimps?|prawns?|mackerel|squid|seafood"], ["food", "meat", "beef|pork|steak|meat|ham|bacon|sausages?|lamb"], ["food", "cheese", "cheese|butter|mozzarella|feta|parmesan|tofu"], ["food", "tomato", "tomato(?:es)?|ketchup"], ["food", "carrot", "carrots?"], ["food", "veg", "broccoli|vegetables?|veg|salad|lettuce|spinach|cabbage|kale|cucumbers?|onions?|garlic|ginger|potato(?:es)?|peppers?|mushrooms?|corn|peas|herbs|basil|chill?i(?:es)?|pumpkin"],
    ["food", "snack", "snacks?|chips|crisps|chocolate|cookies|biscuits?|candy|nuts|peanuts?|cashews?|almonds?|popcorn|ice ?cream|cake"], ["food", "bag", "oil|salt|sugar|sauce|honey|spices?|pepper|vinegar|jam|peanut butter"]
  ].map(([c, d, w]) => [c, d, new RegExp("\\b(?:" + w + ")\\b", "i")]);
  const FR = (window.FRUITS || []).map(f => [f[0], new RegExp("\\b" + f[1].replace(/y$/i, "(?:y|ies)").replace(/o$/i, "o(?:es|s)?") + "s?\\b", "i")]);
  const fruit = t => FR.find(f => f[1].test(t))?.[0], know = t => { if (/juice|soap|shampoo|milk|oil|jam|yogh?urt|cake|tea\b/i.test(t) || !fruit(t)) { const w = WORD.find(w => w[2].test(t)); return w ? { c: w[0], a: svg(w[1]) } : null; } return { c: "food", a: window.Fruit?.art?.(fruit(t)) || svg("veg") }; };
  const pic = x => { const k = know(x.t); return k ? k.a : svg(KI[x.c][2]); };

  let list = [], past = [], db = null, base = "", toast = () => {}, loaded = false, kind = "food", picked = false, open = null;
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), put = (e, h) => { if (e && e.dataset.h != h) { e.dataset.h = h; e.innerHTML = h; } };
  function shell() {
    const box = $("slP"); if (!box || $("slF")) return;
    box.innerHTML = `<div class="slw"><div class="slv"><div id="slT"></div><form id="slF" autocomplete="off"><div><input id="slI" aria-label="What do you need?" placeholder="What do you need?" maxlength="120" enterkeyhint="done" autocapitalize="sentences"><button class="slg" aria-label="Add to the list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div><div id="slC" role="group" aria-label="Kind"></div></form><div id="slA"></div></div><div id="slL"></div></div>`;
    $("slI").addEventListener("input", guess);
  }
  function guess() { if (picked && $("slI").value) return; picked = false; const k = know($("slI").value.split(/[,\n]/).pop()); if (k && k.c != kind) { kind = k.c; chips(true); } }
  function chips(show) { put($("slC"), KIND.map(k => `<button type="button" data-slk="${k[0]}" aria-pressed="${kind == k[0]}" style="--t:${k[3]}">${svg(k[2])}<span>${k[1]}</span></button>`).join("")); if (show) { const b = document.querySelector(`[data-slk="${kind}"]`), c = $("slC"); c?.scrollTo({ left: b.offsetLeft - 20, behavior: "smooth" }); } }
  const row = x => `<li style="--t:${KI[x.c][3]}" class="${x.d ? "slx" : ""}"><div class="slr"><button class="slb" role="checkbox" aria-checked="${!!x.d}" data-sld="${x.i}"><i aria-hidden="true"></i><em>${pic(x)}</em><b>${esc(x.t)}</b>${x.q ? `<span>${esc(x.q)}</span>` : ""}</button><button class="sle" data-sle="${x.i}" aria-expanded="${open == x.i}" aria-label="Change ${esc(x.t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="18" cy="12" r="1.700"/></svg></button></div>${open == x.i ? `<div class="slo"><div class="slq"><span>How many?</span><button data-slq="-1" aria-label="Fewer">−</button><output>${esc(x.q || "1")}</output><button data-slq="1" aria-label="More">+</button></div><label>Move to<select data-slv="1">${KIND.map(k => `<option value="${k[0]}"${k[0] == x.c ? " selected" : ""}>${k[1]}</option>`).join("")}</select></label><button class="btn" data-slz="1">Remove</button></div>` : ""}</li>`;
  function draw() {
    shell(); if (!$("slF")) return; chips();
    if (!loaded) return put($("slL"), '<p class="fn">Opening your list…</p>');
    const todo = list.filter(x => !x.d), got = list.filter(x => x.d);
    put($("slT"), list.length ? `<section class="slt"><div><b>${todo.length ? `${todo.length} to buy` : "All done"}</b><p>${got.length ? `${got.length} in the basket` : "Tap a thing when it’s in your basket"}</p></div><em>${svg("basket")}</em><i aria-hidden="true"><u style="width:${got.length / list.length * 100}%"></u></i></section>` : "");
    const on = new Set(list.map(x => x.t.toLowerCase())), again = past.filter(x => !on.has(x.t.toLowerCase())).slice(0, 12);
    put($("slA"), again.length ? `<h3>Buy again</h3><div>${again.map(x => `<button data-sla="${esc(x.t)}">${pic(x)}<span>${esc(x.t)}</span></button>`).join("")}</div>` : "");
    put($("slL"), list.length ? KIND.map(k => { const l = todo.filter(x => x.c == k[0]); return l.length ? `<div class="slh" style="--t:${k[3]}"><em>${svg(k[2])}</em><h3>${k[1]}</h3><span>${l.length}</span></div><ul class="sll">${l.map(row).join("")}</ul>` : ""; }).join("") + (got.length ? `<div class="slh"><em>${svg("basket")}</em><h3>In the basket</h3><button class="btn" data-slc="1">Clear</button></div><ul class="sll">${got.map(row).join("")}</ul>` : "") + (todo.length ? '<button class="btn sls" data-sls="1">Send this list</button>' : "")
      : `<div class="sly">${svg("basket")}<h3>Your list is empty</h3><p>Type what you need above. You can add a few at once, like “eggs 10, milk, soap”.</p></div>`);
  }
  function save(next, was = { list, past }) { list = next.list; past = next.past ?? past; draw(); db.doc(base + "/lists/shop/mine").set({ l: list, h: past }).catch(() => { ({ list, past } = was); draw(); toast("That didn't save. Check your connection."); }); }
  const UNIT = "(?:kg|g|mg|ml|l|litres?|liters?|packs?|bottles?|cans?|bags?|box(?:es)?|boxes|pcs|pieces?|rolls?|dozen)";
  function split(s) { s = s.trim().replace(/\s+/g, " ").slice(0, 60); let m = s.match(new RegExp(`^(.*\\S) x?(\\d+(?:\\.\\d+)?) ?(${UNIT})?$`, "i")); if (m) return [m[1], [m[2], m[3]].filter(Boolean).join(" ")]; m = s.match(new RegExp(`^(\\d+(?:\\.\\d+)?) ?x? (?:(${UNIT})(?: of)? )?(\\S.*)$`, "i")); return m ? [m[3], [m[1], m[2]].filter(Boolean).join(" ")] : [s, ""]; }
  function add(text) {
    const names = text.split(/[,\n]/).map(split).filter(x => x[0]); if (!names.length) return; if (!loaded) return toast("Your list is still loading.");
    const many = names.length > 1; let l = [...list];
    for (const [t, q] of names) { const same = l.findIndex(x => x.t.toLowerCase() == t.toLowerCase()), k = know(t); if (same >= 0) l[same] = { ...l[same], d: 0, q: q || l[same].q }; else l.push({ i: id(), t: t[0].toUpperCase() + t.slice(1), q, c: !picked && k ? k.c : many && !picked ? "food" : kind, d: 0 }); }
    save({ list: l.slice(-300) }); picked = false; $("slI").value = ""; $("slI").focus({ preventScroll: true });
  }
  const change = (i, f) => save({ list: list.map(x => x.i == i ? f(x) : x) });
  const text = () => ["Shopping list", ...KIND.flatMap(k => { const l = list.filter(x => !x.d && x.c == k[0]); return l.length ? ["", k[1], ...l.map(x => `- ${x.t}${x.q ? `: ${x.q}` : ""}`)] : []; })].join("\n");
  async function send() { const t = text(); if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name == "AbortError") return; } } try { await navigator.clipboard.writeText(t); toast("List copied. Paste it anywhere."); } catch { toast("Your browser didn't allow copying."); } }
  // picking a kind must not close the phone keyboard
  document.addEventListener("pointerdown", e => { if (e.target.closest("#slC button, .slg") && document.activeElement?.id == "slI" && e.pointerType == "mouse") e.preventDefault(); });
  document.addEventListener("click", e => {
    const b = e.target.closest("#slP button"); if (!b) return; const d = b.dataset, back = s => document.querySelector("#slP " + s)?.focus({ preventScroll: true });
    if (d.slk) { kind = d.slk; picked = true; chips(); $("slI").focus({ preventScroll: true }); }
    else if (d.sld) { open = null; change(d.sld, x => ({ ...x, d: x.d ? 0 : 1 })); back(`[data-sld="${d.sld}"]`); }
    else if (d.sle) { open = open == d.sle ? null : d.sle; draw(); back(`[data-sle="${d.sle}"]`); }
    else if (d.slq) { const n = +d.slq; change(open, x => { const m = (x.q || "1").match(/^([\d.]+)(.*)$/), v = m ? +m[1] : 1, s = /^ ?(g|ml)$/i.test(m?.[2] || "") ? 50 : 1, w = Math.max(s == 50 ? 50 : 1, +(v + n * s).toFixed(2)); return { ...x, q: w + (m?.[2] || "") }; }); back(`[data-slq="${d.slq}"]`); }
    else if (d.slz) { const i = open; open = null; save({ list: list.filter(x => x.i != i) }); $("slI").focus({ preventScroll: true }); $("slI").blur(); }
    else if (d.sla) { const x = past.find(y => y.t == d.sla); if (x && loaded) save({ list: [...list, { i: id(), t: x.t, q: "", c: x.c, d: 0 }] }); }
    else if (d.slc) { const g = list.filter(x => x.d), n = new Set(g.map(x => x.t.toLowerCase())); open = null; save({ list: list.filter(x => !x.d), past: [...g.map(x => ({ t: x.t, c: x.c })), ...past.filter(x => !n.has(x.t.toLowerCase()))].slice(0, 40) }); }
    else if (d.sls) send();
  });
  document.addEventListener("change", e => { if (e.target.dataset?.slv && open) { const c = e.target.value; open = [open, change(open, x => ({ ...x, c }))][0]; } });
  document.addEventListener("submit", e => { if (e.target.id == "slF") { e.preventDefault(); add($("slI").value); } });
  const clean = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x.t == "string" && x.t).map((x, n) => ({ i: x.i || "old" + n, t: x.t, q: typeof x.q == "string" ? x.q : "", c: KI[x.c] ? x.c : know(x.t)?.c || "other", d: x.d ? 1 : 0 }));
  return { draw, text, split, know, link(x) { ({ db, base, toast } = x); db.collection(base + "/lists/shop").onSnapshot(q => { const v = q.docs.find(d => d.id == "mine")?.data() || {}; list = clean(v.l); past = clean(v.h).map(x => ({ t: x.t, c: x.c })); loaded = true; draw(); }, () => { loaded = true; draw(); }); draw(); } };
})();
