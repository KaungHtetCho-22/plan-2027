// Meridian's Choice: a small weekly newspaper. Two papers a week from reads-data.js, which each person can swap.
// A swap is saved at lists/reads/<Monday>: {p: [item, item]}. fresh.json holds this week's papers from Hugging Face.
window.Reads = (() => {
  const $ = i => document.getElementById(i), R = window.READS, DAY = 864e5;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, at = k => new Date(k + "T12:00:00");
  const monday = (d = new Date()) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); m.setDate(m.getDate() - (m.getDay() + 6) % 7); return iso(m); };
  const add = (k, n) => { const d = at(k); d.setDate(d.getDate() + n * 7); return iso(d); }, no = k => Math.round((at(k) - at(R.start)) / DAY / 7);
  const day = (d, y) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(y ? { year: "numeric" } : {}) });
  let wk = monday() < R.start ? R.start : monday(), mine = {}, fresh = null, db = null, base = "", papers = null, toast = () => {}, pick = null, flt = "all", last = "";
  const OK = /^\d{4}\.\d{4,5}$/;

  // an item is a paper from our own pages, or one from Hugging Face with the authors' abstract
  const ours = id => R.papers[id] && { id, ...R.papers[id] };
  const theirs = f => f && OK.test(f.id) && { id: f.id, t: String(f.t || ""), h: String(f.t || ""), lab: String(f.lab || f.au || ""), au: String(f.au || ""), v: "New on Hugging Face", tag: "New", y: +f.y || 0, one: String(f.one || ""), abs: String(f.abs || ""), up: +f.up || 0, git: /^https:\/\/github\.com\//.test(f.git || "") ? f.git : "", ext: 1 };
  const item = x => typeof x == "string" ? ours(x) || theirs((fresh?.papers || []).find(f => f.id == x)) : ours(x?.id) || theirs(x);
  // after the written weeks run out: the most liked new paper, and the next of ours you haven't read
  const auto = n => { const ids = Object.keys(R.papers), seen = i => papers?.bySrc(i)?.st == "done", l = ids.slice(n % ids.length).concat(ids.slice(0, n % ids.length)), a = l.filter(i => !seen(i)), b = a.length > 1 ? a : l, f = n == no(monday()) && fresh?.papers?.[0]; return f ? [f.id, b[0], "One new, one to know"] : [b[0], b[1], "From the shelf"]; };
  const plan = k => R.weeks[no(k)] || auto(no(k));
  const two = k => { const p = plan(k), s = mine[k]?.p; return [0, 1].map(i => (Array.isArray(s) && s[i] && item(s[i])) || ours(p[i]) || item(p[i])).filter(Boolean); };

  // each subject has its own quiet colour, like the sections of a newspaper
  const TC = { Reasoning: 1, Agents: 1, "Fine-tuning": 1, Vision: 2, Generation: 2, "World models": 3, New: 3, Language: 4, Evaluation: 4, Theory: 4, Scaling: 1, Retrieval: 4 }, tc = p => "tc" + (TC[p.tag] || 1);
  const st = id => papers?.bySrc(id)?.st, stT = id => ({ now: "Reading", done: "Read", todo: "To read" })[st(id)] || "";
  const big = p => p.big ? `<div class="rbig${p.big[0].length > 5 ? " s" : ""}"><b>${esc(p.big[0])}</b><span>${esc(p.big[1])}</span></div>` : p.up ? `<div class="rbig"><b>${p.up}</b><span>people on Hugging Face liked this paper</span></div>` : "";
  const flow = p => `<figure class="rf"><figcaption>How it fits together</figcaption><ol>${p.flow.map(([a, b]) => `<li><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</li>`).join("")}</ol></figure>`;
  const bars = b => { const m = Math.max(...b[2].map(r => r[1])); return `<figure class="rb"><figcaption>${esc(b[0])}</figcaption>${b[2].map(([t, v, on]) => `<div class="${on ? "on" : ""}"><span>${esc(t)}</span><b>${v.toLocaleString("en-GB")}${esc(b[1])}</b><i><u style="width:${Math.max(1, v / m * 100)}%"></u></i></div>`).join("")}</figure>`; };

  function front() {
    const box = $("rd"); if (!box) return; const p = two(wk), n = no(wk), now = wk == (monday() < R.start ? R.start : monday()), a = at(wk), z = new Date(+a + 6 * DAY);
    const h = `<div class="rm"><div class="rt"><span>No. ${n + 1}</span><span>${day(a)} to ${day(z, 1)}</span></div><h3>Meridian’s Choice</h3><div class="rt"><button data-rw="-1" ${n < 1 ? "disabled" : ""} aria-label="Week before">‹</button><em>${esc(mine[wk]?.p ? "Your own selection" : plan(wk)[2])}</em><button data-rw="1" ${now ? "disabled" : ""} aria-label="Week after">›</button></div></div>
      <div class="r2">${p.map((q, i) => `<article class="ra ${tc(q)}"><p class="rk"><span>${esc(q.v)}</span>${stT(q.id) ? `<u class="${st(q.id)}">${stT(q.id)}</u>` : ""}</p><a class="rl" href="#read-${q.id}"><h4>${esc(q.h)}</h4>${big(q)}<p class="rd">${esc(q.d || q.one || q.abs.slice(0, 190) + "…")}</p></a><p class="ri">${esc(q.lab)}</p><div class="rc"><a class="btn hot" href="#read-${q.id}">Read the summary</a><button class="btn" data-rs="${i}" aria-expanded="${pick === i}">Swap</button></div></article>`).join("")}</div>${pick === null ? "" : shelf()}`;
    if (h == last) return; const f = document.activeElement?.dataset?.rc; last = h; box.innerHTML = h; if (f) box.querySelector(`[data-rc="${f}"]`)?.focus({ preventScroll: true });
  }
  function shelf() {
    const used = two(wk).map(p => p.id), F = (fresh?.papers || []).map(theirs).filter(Boolean), A = Object.keys(R.papers).map(ours), G = [["all", "All"], ["award", "Award winners"], ["know", "Must know"], ["new", "New this week"]];
    const l = (flt == "new" ? F : flt == "award" ? A.filter(p => /best|outstanding|honor/i.test(p.v)) : flt == "know" ? A.filter(p => /must know|CVPR 2016/.test(p.v)) : [...A.filter(p => p.y >= 2025), ...F.slice(0, 8), ...A.filter(p => p.y < 2025)]).filter(p => !used.includes(p.id));
    return `<div class="rp" id="rp"><div class="rph"><h4>Choose paper ${pick + 1}</h4><button data-rx="1" aria-label="Close">×</button></div><div class="pc" role="group" aria-label="Show">${G.map(([k, t]) => `<button data-rg="${k}" aria-pressed="${flt == k}">${t}</button>`).join("")}</div><ul>${l.map(p => `<li class="${tc(p)}"><button data-rc="${p.id}"><small>${esc(p.v)}${stT(p.id) ? ", " + stT(p.id).toLowerCase() : ""}</small><b>${esc(p.ext ? p.t : p.h)}</b><span>${esc(p.ext ? p.lab + (p.up ? `, ${p.up} likes` : "") : p.t)}</span></button><a href="#read-${p.id}" aria-label="Preview ${esc(p.h)}">Preview</a></li>`).join("") || `<li class="rn">${flt == "new" ? "This week’s new papers haven’t arrived yet. Try again later." : "Nothing here."}</li>`}</ul>${mine[wk]?.p ? '<button class="btn" data-rr="1">Back to Meridian’s choice</button>' : ""}</div>`;
  }

  // ---- the summary page, set like a newspaper: #read-<arXiv number>
  const href = id => "https://arxiv.org/abs/" + id;
  let from = 0;
  function page(id) {
    const v = $("rv"); if (!v) return; const p = id && (item(id) || Object.values(mine).flatMap(m => m?.p || []).map(item).find(q => q?.id == id));
    if (!p) { if (!v.hidden) { v.hidden = true; v.innerHTML = ""; document.body.style.overflow = ""; scrollTo({ top: from, behavior: "instant" }); } return; }
    if (v.hidden) from = scrollY; const s = st(id), par = t => `<p>${esc(t)}</p>`;
    const top = v.dataset.on == id ? v.scrollTop : 0; v.dataset.on = id;
    v.innerHTML = `<div class="rv0"><button data-rb="1">‹ News</button><span>Meridian’s Choice</span></div><article class="rvp ${tc(p)}"><header><p class="rvk"><b>${esc(p.v)}</b><span>${esc(p.tag)}</span>${p.min ? `<span>${p.min} min read</span>` : ""}</p><h2>${esc(p.h)}</h2>${p.d ? `<p class="rvd">${esc(p.d)}</p>` : ""}<p class="rvb">${p.ext ? "" : `<i>${esc(p.t)}</i>`}${esc(p.au)}. ${esc(p.lab)}${p.y ? ", " + p.y : ""}.</p></header>
      ${p.ext ? `<div class="rvc x">${p.one ? `<section class="r1"><h3>In one sentence</h3><p>${esc(p.one)}</p><small>Written by Hugging Face’s AI</small></section>` : ""}<section class="lead"><h3>The authors’ abstract</h3>${par(p.abs)}</section><section class="rq"><h3>Read it with these questions</h3><ol><li>What could people not do before this paper?</li><li>What is the one idea, in your own words?</li><li>Which result would change your mind if it were wrong?</li></ol></section></div>`
      : `<section class="r1"><h3>In one sentence</h3><p>${esc(p.one)}</p></section><div class="rvc"><section class="lead"><h3>The problem</h3>${par(p.prob)}</section><section><h3>The idea</h3>${par(p.idea)}</section></div>${flow(p)}<div class="rvc"><section><h3>How it works</h3><ol class="rw">${p.how.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}</li>`).join("")}</ol></section><aside>${big(p)}${p.bars ? bars(p.bars) : ""}</aside><section><h3>Why it matters</h3>${par(p.why)}</section><section class="rx"><h3>Be careful</h3>${par(p.care)}</section></div>
        <div class="rvc"><section class="rq"><h3>Read it with these questions</h3><ol>${p.ask.map(q => `<li>${esc(q)}</li>`).join("")}</ol></section><section class="rg"><h3>Words to know</h3><dl>${p.terms.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></section></div>`}
      <footer class="rvf"><button class="btn hot" data-rn="${id}">${s ? "Open my notes" : "Take notes"}</button><a class="btn" href="${href(id)}" target="_blank" rel="noopener">Read the paper</a>${p.git ? `<a class="btn" href="${esc(p.git)}" target="_blank" rel="noopener">Code</a>` : ""}${s ? `<button class="btn" data-rd="${id}" aria-pressed="${s == "done"}">${s == "done" ? "Read ✓" : "Mark as read"}</button>` : ""}<small>${p.ext ? "The abstract belongs to the authors." : "A short summary to help you start. The paper itself has the full story."}</small></footer></article>`;
    v.hidden = false; document.body.style.overflow = "hidden"; v.scrollTop = top; if (!top) v.querySelector("[data-rb]").focus({ preventScroll: true });
  }
  const want = () => /^#read-([\d.]+)$/.exec(location.hash)?.[1] || null;
  const save = (k, v) => { mine[k] = v; pick = null; front(); if (db) db.doc(base + "/lists/reads/" + k).set(v).catch(() => toast("That change didn't save. Check your connection.")); };
  document.addEventListener("click", e => {
    const b = e.target.closest("#rd button, #rv button"); if (!b) return; const d = b.dataset;
    if (d.rw) { wk = add(wk, +d.rw); pick = null; front(); }
    else if (d.rs) { pick = pick === +d.rs ? null : +d.rs; front(); if (pick !== null) $("rp")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    else if (d.rx) { pick = null; front(); } else if (d.rg) { flt = d.rg; front(); }
    else if (d.rc) { const q = two(wk).map(keep); q[pick] = keep(item(d.rc)); save(wk, { p: q, at: Date.now() }); }
    else if (d.rr) save(wk, { p: null, at: Date.now() });
    else if (d.rb) { if (history.state?.rd) history.back(); else location.hash = "papers"; }
    else if (d.rn) { const p = item(d.rn) || two(wk).find(q => q.id == d.rn); papers ? papers.notes(d.rn, p.t, href(d.rn)) : toast("Sign in to keep notes."); }
    else if (d.rd) { papers?.done(d.rd); page(d.rd); }
  });
  // new papers leave the feed after a week, so a chosen one is kept with its text
  const keep = p => p.ext ? { id: p.id, t: p.t, lab: p.lab, au: p.au, y: p.y, one: p.one, abs: p.abs, up: p.up, git: p.git } : { id: p.id };
  addEventListener("keydown", e => { if (e.key == "Escape" && !$("rv").hidden) location.hash = "papers"; });
  const route = () => page(want()); addEventListener("hashchange", route);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { const m = monday(); if (wk != m && no(m) == no(wk) + 1) wk = m; front(); } });
  fetch("fresh.json").then(r => r.ok ? r.json() : null).then(j => { if (Array.isArray(j?.papers)) { fresh = j; front(); route(); } window.News?.feed(j); }).catch(() => {});
  front(); route();
  return { changed: () => { front(); if (!$("rv").hidden) route(); }, link(o) { ({ db, base, papers, toast } = o); db.collection(base + "/lists/reads").onSnapshot(q => { const m = {}; q.docs.forEach(d => m[d.id] = d.data()); mine = m; front(); route(); }, () => {}); front(); route(); } };
})();
