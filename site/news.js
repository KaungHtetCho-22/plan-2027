// The News page: three tabs, short AI headlines from fresh.json, and the daily flashcards.
// Cards are saved at lists/cards/deck: {c: {cardId: [box, next day, first day]}}. Each right answer moves a card to a longer wait.
window.News = (() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const C = window.CARDS, ID = Object.fromEntries(C.map(c => [c[0], c])), G = { cloud: ["Cloud and DevOps", 3], agent: ["AI agents", 1], llm: ["Language models", 4], dl: ["Deep learning", 2], data: ["Data and ML systems", 6], soft: ["Software", 5] }, WAIT = [0, 1, 3, 7, 16, 35, 90], NEW = 5;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, today = () => iso(new Date()), plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  let tab = "news", feed = [], at = "", topic = "All", more = false, deck = {}, db = null, base = "", toast = () => {}, back = false, again = [], extra = 0, extraDay = "", grp = "all", open = null, loaded = false;
  try { tab = sessionStorage.getItem("meridian:tab") || "news"; } catch {}

  // ---- tabs
  function go(t) { tab = t; try { sessionStorage.setItem("meridian:tab", t); } catch {} draw(); }
  function draw() { if (!$("nt")) return; $("nt").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.nt == tab)); document.querySelectorAll("[data-np]").forEach(e => e.hidden = e.dataset.np != tab); heads(); cards(); tease(); }
  const ago = s => { const h = (Date.now() - new Date(s)) / 36e5; return h < 1 ? "Just now" : h < 24 ? Math.floor(h) + (h < 2 ? " hour ago" : " hours ago") : h < 48 ? "Yesterday" : Math.floor(h / 24) + " days ago"; };
  const TC = { Agents: 1, "Robots and vision": 2, "Cloud and chips": 3, "Language models": 4, AI: 5 };

  // ---- short news
  function heads() {
    const box = $("nb"); if (!box) return; const T = ["All", ...Object.keys(TC).filter(k => k != "AI" && feed.some(n => n.k == k))], l = feed.filter(n => topic == "All" || n.k == topic), cut = more ? l : l.slice(0, 8);
    const h = `<div class="nh"><h3>AI in brief</h3>${at ? `<span>Updated ${esc(ago(at).toLowerCase())}</span>` : ""}</div>${feed.length ? `<div class="nc" role="group" aria-label="Topic">${T.map(k => `<button data-nk="${esc(k)}" aria-pressed="${topic == k}">${esc(k)}</button>`).join("")}</div><div class="nl">${cut.map(n => `<a class="tc${TC[n.k] || 5}" href="${esc(n.u)}" target="_blank" rel="noopener noreferrer"><small><b>${esc(n.by)}</b> ${esc(ago(n.at))}</small><strong>${esc(n.t)}</strong>${n.s ? `<span>${esc(n.s)}</span>` : ""}</a>`).join("")}</div>${l.length > cut.length ? `<button class="btn" data-nm="1">Show ${l.length - cut.length} more</button>` : ""}<p class="ns">Headlines come from each site and open there.</p>` : `<p class="ns">Today’s headlines haven’t arrived yet. Check your connection, or try again later.</p>`}`;
    if (box.dataset.h != h) { box.dataset.h = h; box.innerHTML = h; }
  }

  // ---- cards: first the ones due again, then up to five new ones
  const st = id => deck[id], dealt = () => C.filter(c => st(c[0])?.[2] == today()).length, quota = () => NEW + (extraDay == today() ? extra : 0);
  function pile() { const d = today(), due = C.filter(c => { const s = st(c[0]); return s && s[1] <= d && !again.includes(c[0]); }).sort((a, b) => st(a[0])[1].localeCompare(st(b[0])[1])).map(c => c[0]), fresh = C.filter(c => !st(c[0])).slice(0, Math.max(0, quota() - dealt())).map(c => c[0]); return [...due.slice(0, 15), ...fresh, ...again.filter(i => st(i)?.[1] <= d)]; }
  const known = () => C.filter(c => (st(c[0])?.[0] || 0) >= 3).length;
  const face = c => `<div class="cf"><p>${esc(G[c[1]][0])}</p><h4>${esc(c[2])}</h4><span>Say it in your own words, then tap</span></div>`, rear = c => `<div class="cb"><p>${esc(c[2])}</p><h5>${esc(c[3])}</h5><dl><dt>Think of it as</dt><dd>${esc(c[4])}</dd><dt>In practice</dt><dd>${esc(c[5])}</dd></dl></div>`;
  function cards() {
    const box = $("cd"); if (!box || tab != "cards") return; const p = pile(), c = ID[p[0]], seen = C.filter(x => st(x[0])).length;
    const top = !loaded && db ? `<p class="ns">Opening your cards…</p>` : c ? `<div class="cm"><span>${p.length} ${p.length == 1 ? "card" : "cards"} left today</span><span>${st(c[0]) ? "Seen before" : "New"}</span></div><button class="cc tc${G[c[1]][1]}${back ? " on" : ""}" data-cf="1">${back ? rear(c) : face(c)}</button><div class="ca">${back ? `<button class="btn" data-ca="0">Again</button><button class="btn hot" data-ca="1">I know it</button>` : `<button class="btn hot" data-cf="1">Show the answer</button>`}</div>`
      : `<div class="cz"><h4>${seen == C.length ? "Every card dealt" : "Done for today"}</h4><p>${seen == C.length ? "You’ve met all of them. They’ll keep coming back just before you forget." : "Five more tomorrow. The ones you missed will come back first."}</p>${seen < C.length ? '<button class="btn" data-cx="1">Five more now</button>' : ""}</div>`;
    const L = C.filter(x => grp == "all" || x[1] == grp);
    const h = `${top}<div class="cs"><div><b>${seen}</b><span>of ${C.length} seen</span></div><div><b>${known()}</b><span>known well</span></div></div>
      <h3 class="rh">All cards</h3><div class="nc" role="group" aria-label="Group"><button data-cg="all" aria-pressed="${grp == "all"}">All</button>${Object.entries(G).map(([k, g]) => `<button data-cg="${k}" aria-pressed="${grp == k}">${esc(g[0])}</button>`).join("")}</div>
      <ul class="cl">${L.map(x => `<li class="tc${G[x[1]][1]}"><button data-co="${x[0]}" aria-expanded="${open == x[0]}"><b>${esc(x[2])}</b><i aria-hidden="true">${open == x[0] ? "−" : "+"}</i></button>${open == x[0] ? `<div>${rear(x)}</div>` : ""}</li>`).join("")}</ul>`;
    if (box.dataset.h != h) { box.dataset.h = h; box.innerHTML = h; }
  }
  function tease() { const e = $("ct"); if (!e) return; const p = pile(), c = ID[p[0]]; const h = c ? `<button class="tc${G[c[1]][1]}" data-nt="cards"><small>Today’s cards, ${p.length} left</small><b>${esc(c[2])}</b><span>Could you explain it in one sentence?</span></button>` : `<button class="tc1" data-nt="cards"><small>Today’s cards</small><b>Done for today</b><span>Look through all ${C.length} cards</span></button>`; if (e.dataset.h != h) { e.dataset.h = h; e.innerHTML = h; } }
  function answer(ok) { const id = pile()[0]; if (!id) return; const s = st(id) || [0, today(), today()], b = ok ? Math.min(s[0] + 1, WAIT.length - 1) : 0; deck = { ...deck, [id]: [b, ok ? plus(WAIT[b]) : today(), s[2]] }; again = again.filter(i => i != id); if (!ok) again.push(id); back = false; draw(); if (db) db.doc(base + "/lists/cards/deck").set({ c: deck }).catch(() => toast("That card didn't save. Check your connection.")); $("cd").querySelector("[data-cf]")?.focus({ preventScroll: true }); }

  document.addEventListener("click", e => {
    const b = e.target.closest("#papers button"); if (!b) return; const d = b.dataset;
    if (d.nt) { go(d.nt); if (b.closest("#ct")) scrollTo({ top: 0, behavior: "instant" }); } else if (d.nk) { topic = d.nk; more = false; heads(); } else if (d.nm) { more = true; heads(); }
    else if (d.cf) { back = !back; cards(); $("cd").querySelector(back ? "[data-ca='1']" : "[data-cf]")?.focus({ preventScroll: true }); } else if (d.ca) answer(d.ca == "1"); else if (d.cx) { if (extraDay != today()) extra = 0; extraDay = today(); extra += NEW; draw(); }
    else if (d.cg) { grp = d.cg; open = null; cards(); } else if (d.co) { open = open == d.co ? null : d.co; cards(); document.querySelector(`[data-co="${d.co}"]`)?.focus({ preventScroll: true }); }
  });
  // leaving a board comes back to My papers; leaving a summary comes back to the front page
  const route = () => { if (/^#paper-/.test(location.hash)) go("mine"); else if (/^#read-/.test(location.hash)) go("news"); else draw(); };
  addEventListener("hashchange", route); document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
  const ok = n => n && typeof n.t == "string" && /^https:\/\//.test(n.u || "") && !isNaN(new Date(n.at));
  route();
  return { feed(j) { feed = (Array.isArray(j?.news) ? j.news : []).filter(ok); at = isNaN(new Date(j?.at)) ? "" : j.at; draw(); },
    link(o) { ({ db, base, toast } = o); db.collection(base + "/lists/cards").onSnapshot(q => { loaded = true; q.docs.forEach(d => { if (d.id == "deck") { const c = d.data().c; if (c && typeof c == "object") deck = c; } }); draw(); }, () => { loaded = true; draw(); }); draw(); } };
})();
