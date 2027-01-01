// Papers: a list of papers, each with written notes and a free board (notes, text, drawing, arrows, images).
// Saved privately: lists/papers/<id> holds the details, lists/boards/<id> holds what is on the board.
window.Papers = ({ db, files, base, esc, toast }) => {
  const $ = i => document.getElementById(i), PP = base + "/lists/papers/", BB = base + "/lists/boards/";
  const COL = { k: "#000", r: "#e00000", g: "#008a35", w: "#fff" }, CN = { k: "Black", r: "Red", g: "Green", w: "White" };
  const ST = { todo: "To read", now: "Reading", done: "Read" }, MAX = 440000;
  let P = {}, B = {}, got = { p: 0, b: 0 }, flt = "all", id = null, tab = "board", nextTab = "board";
  const ready = () => got.p && got.b;

  // ---- saving: wait for a pause, then hand over to the site's own sync
  const pend = {}, tm = {};
  const send = p => { if (!(p in pend)) return; const d = pend[p]; clearTimeout(tm[p]); delete pend[p]; db.doc(p).set(d).catch(() => toast("That change didn't save. Check your connection.")); };
  const save = (p, d, ms = 700) => { pend[p] = d; clearTimeout(tm[p]); tm[p] = setTimeout(() => send(p), ms); };
  const sendAll = () => Object.keys(pend).forEach(send);
  addEventListener("pagehide", sendAll); document.addEventListener("visibilitychange", () => document.hidden && sendAll());
  const setP = (k, o) => { P[k] = { ...P[k], ...o, up: Date.now() }; save(PP + k, P[k]); };

  // ---- list
  const all = () => Object.entries(P).filter(([, p]) => p && !p.gone && p.title).sort((a, b) => (b[1].up || 0) - (a[1].up || 0));
  const N = v => Number.isFinite(+v) ? +v : 0;
  const box = i => i.k == "s" ? sbox(i) : i.k == "a" ? [Math.min(i.x, i.x2), Math.min(i.y, i.y2), Math.abs(i.x2 - i.x), Math.abs(i.y2 - i.y)] : [i.x, i.y, i.w || 200, i.h || 60];
  const sbox = s => { let x = 1e9, y = 1e9, X = -1e9, Y = -1e9; for (let j = 0; j < s.d.length; j += 2) { x = Math.min(x, s.d[j]); X = Math.max(X, s.d[j]); y = Math.min(y, s.d[j + 1]); Y = Math.max(Y, s.d[j + 1]); } return [x, y, X - x, Y - y]; };
  const bounds = a => { const b = a.map(box); if (!b.length) return null; const x = Math.min(...b.map(q => q[0])), y = Math.min(...b.map(q => q[1])); return [x, y, Math.max(...b.map(q => q[0] + q[2])) - x, Math.max(...b.map(q => q[1] + q[3])) - y]; };
  const curve = d => { if (d.length < 4) return `M${N(d[0])} ${N(d[1])}l.1 .1`; let s = `M${N(d[0])} ${N(d[1])}`; for (let j = 2; j < d.length - 2; j += 2) s += `Q${N(d[j])} ${N(d[j + 1])} ${(N(d[j]) + N(d[j + 2])) / 2} ${(N(d[j + 1]) + N(d[j + 3])) / 2}`; return s + `L${N(d.at(-2))} ${N(d.at(-1))}`; };
  const arrow = a => { const t = Math.atan2(a.y2 - a.y, a.x2 - a.x), h = q => `${N(a.x2 - 14 * Math.cos(t + q))} ${N(a.y2 - 14 * Math.sin(t + q))}`; return `M${N(a.x)} ${N(a.y)}L${N(a.x2)} ${N(a.y2)}M${h(.5)}L${N(a.x2)} ${N(a.y2)}L${h(-.5)}`; };
  function thumb(a) {
    const b = bounds(a); if (!b) return '<svg viewBox="0 0 10 5" aria-hidden="true"></svg>';
    const m = Math.max(b[2], b[3], 80) * .06;
    return `<svg viewBox="${b[0] - m} ${b[1] - m} ${b[2] + 2 * m} ${b[3] + 2 * m}" aria-hidden="true">` + a.slice(0, 250).map(i => i.k == "s" || i.k == "a" ? `<path d="${i.k == "s" ? curve(i.d) : arrow(i)}" fill="none" stroke="${COL[i.c] || "#000"}" stroke-width="${N(i.t) || 3}" stroke-opacity="${i.t > 10 ? .3 : 1}"/>`
      : `<rect x="${N(i.x)}" y="${N(i.y)}" width="${N(i.w) || 200}" height="${N(i.h) || 60}" fill="${i.k == "i" ? "#ccc" : i.k == "t" ? "#ddd" : COL[i.c] || "#fff"}" stroke="${i.k == "n" ? "#000" : "none"}" vector-effect="non-scaling-stroke"/>`).join("") + "</svg>";
  }
  const items0 = k => Array.isArray(B[k]?.items) ? B[k].items : [];
  function draw() {
    const q = $("pp-q").value.trim().toLowerCase(), f = document.activeElement?.id;
    $("pp-f").innerHTML = [["all", "All"], ...Object.entries(ST)].map(([k, t]) => `<button data-pf="${k}" id="pf-${k}" aria-pressed="${flt == k}">${t}</button>`).join("");
    const l = all().filter(([k, p]) => (flt == "all" || p.st == flt) && (!q || [p.title, p.sum, p.key, p.ask, ...items0(k).map(i => i.t)].join(" ").toLowerCase().includes(q)));
    $("pp-list").innerHTML = l.map(([k, p]) => { const a = items0(k), n = a.filter(i => i.k == "n" || i.k == "t").length, m = a.filter(i => i.k == "i").length;
      return `<div class="pcw"><button class="pcard" id="pc-${esc(k)}" data-pp="${esc(k)}">${thumb(a)}<div><b>${esc(p.title)}</b><small><span class="${p.st == "done" ? "read" : ""}">${ST[p.st] || ST.todo}</span>${n ? `, ${n} ${n == 1 ? "note" : "notes"}` : ""}${m ? `, ${m} ${m == 1 ? "image" : "images"}` : ""}</small></div></button><button class="bin" data-pd="${esc(k)}" aria-label="Delete paper: ${esc(p.title)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l.7 11h7.6l.7-11M8.5 8.5v5M11.5 8.5v5"/></svg></button></div>`; }).join("")
      || `<p style="color:#555">${!ready() ? "Loading your papers…" : q || flt != "all" ? "No papers match." : "No papers yet. Type a title above to start your first board."}</p>`;
    if (f && document.activeElement?.id != f && /^p[fc]-/.test(f)) $(f)?.focus({ preventScroll: true });
    window.Reads?.changed?.();
  }
  $("pp-form").onsubmit = e => { e.preventDefault(); const t = $("pp-t").value.trim(); if (!t) return $("pp-t").focus(); if (!ready()) return toast("Your papers are still loading. Try again in a moment.");
    const k = "p" + Date.now().toString(36), link = /^https?:\/\/\S+$/i.test(t); P[k] = {}; setP(k, { title: t.slice(0, 200), link: link ? t : "", st: "now", at: Date.now() }); $("pp-t").value = ""; location.hash = "paper-" + k; };
  $("pp-q").oninput = draw;
  $("papers").addEventListener("click", e => { const d = e.target.closest("button")?.dataset; if (!d) return; if (d.pf) { flt = d.pf; draw(); } else if (d.pd) del(d.pd); else if (d.pp) location.hash = "paper-" + d.pp; });
  // the pictures go for good only after the time for Undo has passed
  function del(k) { const was = P[k]; if (!was || was.gone) return; P[k] = { ...was, gone: true }; save(PP + k, P[k], 0); draw(); const im = [...new Set(items0(k).filter(i => i.k == "i").map(i => i.p))]; let back = false;
    toast("Deleted: " + was.title, () => { back = true; P[k] = was; save(PP + k, was, 0); draw(); }); setTimeout(() => { if (back) return; if (im.length) files.remove(im); B[k] = { items: [] }; save(BB + k, B[k], 0); }, 9000); }

  // ---- board state
  const cv = $("cv"), wd = $("wd"), sk = $("sk"), SVG = "http://www.w3.org/2000/svg";
  let items = [], undo = [], redo = [], sel = null, edit = null, tool = "move", pen = { c: "k", t: 3 }, V = { x: 0, y: 0, z: 1 }, g = null, pts = new Map(), penSeen = false, tap = null, dropped = [];
  const uid = () => Math.random().toString(36).slice(2, 9), R = Math.round, find = i => items.find(x => x.id == i);
  const world = (x, y) => { const b = cv.getBoundingClientRect(); return [(x - b.left - V.x) / V.z, (y - b.top - V.y) / V.z]; };
  function view() { wd.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.z})`; const s = 24 * V.z; cv.style.backgroundSize = `${s}px ${s}px`; cv.style.backgroundPosition = `${V.x}px ${V.y}px`; $("zv").textContent = R(V.z * 100) + "%"; }
  const zoomAt = (px, py, z) => { z = Math.min(4, Math.max(.15, z)); V = { x: px - (px - V.x) * z / V.z, y: py - (py - V.y) * z / V.z, z }; view(); };
  function fit() { const b = bounds(items), w = cv.clientWidth, h = cv.clientHeight; if (!b) V = { x: w / 2, y: h / 2.4, z: 1 }; else { const z = Math.min(1.2, Math.max(.15, Math.min((w - 40) / Math.max(b[2], 60), (h - 90) / Math.max(b[3], 60)))); V = { x: w / 2 - (b[0] + b[2] / 2) * z, y: h / 2 + 15 - (b[1] + b[3] / 2) * z, z }; } view(); }

  function commit(next, keep) {
    if (next.length > items.length && JSON.stringify(next).length > MAX) { toast("This board is full. Start a second one for the rest."); render(); return false; }
    if (!keep) { undo.push(items); if (undo.length > 80) undo.shift(); redo = []; }
    items = next; store(); render(); return true;
  }
  function store() { B[id] = { items }; save(BB + id, B[id]); P[id] = { ...P[id], up: Date.now() }; save(PP + id, P[id], 3000); }
  const patch = (i, o) => items.map(x => x.id == i ? { ...x, ...o } : x);
  function step(from, to) { if (!from.length) return; finishEdit(); to.push(items); items = from.pop(); if (!find(sel)) sel = null; store(); render(); }

  function render() {
    const seen = new Set();
    for (const it of items) {
      seen.add(it.id);
      if (it.k == "s" || it.k == "a") {
        let n = sk.querySelector(`[data-i="${it.id}"]`);
        if (!n) { n = document.createElementNS(SVG, "g"); n.dataset.i = it.id; n.append(document.createElementNS(SVG, "path"), document.createElementNS(SVG, "path")); n.firstChild.setAttribute("class", "hit"); sk.append(n); }
        const d = it.k == "s" ? curve(it.d) : arrow(it), t = it.t || 3; n.setAttribute("class", it.id == sel ? "sel" : "");
        n.firstChild.setAttribute("d", d); n.firstChild.setAttribute("stroke-width", Math.max(t + 8, 22 / V.z)); const l = n.lastChild; l.setAttribute("d", d); l.setAttribute("stroke", COL[it.c] || "#000"); l.setAttribute("stroke-width", t); l.setAttribute("stroke-opacity", t > 10 ? .3 : 1);
        continue;
      }
      let n = wd.querySelector(`.im[data-i="${it.id}"]`);
      if (!n) { n = document.createElement("div"); n.dataset.i = it.id; wd.insertBefore(n, sk);
        if (it.k == "i") { const s = document.createElement("span"); s.textContent = "Loading image…"; n.append(s); files.url(it.p).then(u => { const m = new Image(); m.alt = "Board image"; m.draggable = false; m.src = u; n.prepend(m); s.remove(); }).catch(() => { s.textContent = "This image isn't on this device yet. Go online to load it."; }); }
        else n.append(document.createElement("div")); }
      n.className = "im " + it.k + (it.id == sel ? " sel" : ""); n.dataset.c = it.c || "k";
      n.style.left = it.x + "px"; n.style.top = it.y + "px"; n.style.width = it.w + "px"; n.style.height = it.k == "i" ? it.h + "px" : ""; n.style.minHeight = it.k == "n" ? (it.m || 90) + "px" : "";
      if (it.k == "t") n.style.fontSize = (it.s || 17) + "px";
      if (it.k != "i" && edit != it.id) { const d = n.querySelector("div"); if (d && d.textContent != it.t) d.textContent = it.t; }
      const h = n.querySelector(".hd"), want = it.id == sel && edit != it.id; if (want && !h) { const b = document.createElement("i"); b.className = "hd"; n.append(b); } else if (!want && h) h.remove();
    }
    for (const n of [...wd.querySelectorAll(".im"), ...sk.children]) if (n.dataset.i && !seen.has(n.dataset.i)) n.remove();
    // keep stacking in step with the list, without touching a box that is being typed in
    const order = items.filter(i => i.k != "s" && i.k != "a").map(i => i.id); [...wd.querySelectorAll(".im")].forEach(n => n.style.zIndex = order.indexOf(n.dataset.i));
    sk.style.zIndex = order.length + 1; $("emp").hidden = !!items.length || !!edit;
    $("ub").disabled = !undo.length; $("rb").disabled = !redo.length; bars();
  }
  const ICON = { move: "M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3", note: "M4 4h16v11l-5 5H4zM15 20v-5h5", text: "M5 6V4h14v2M12 4v16M9 20h6", draw: "M4 20l1-5L16 4l4 4L9 19z", arrow: "M5 19L19 5M10 5h9v9", erase: "M8 20h12M5 15l9-10 6 5-9 10H8z", image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.1" };
  const NAME = { move: "Move", note: "Note", text: "Text", draw: "Draw", arrow: "Arrow", erase: "Erase", image: "Image" };
  function bars() {
    $("bt").innerHTML = Object.keys(NAME).map(k => `<button data-t="${k}" id="bt-${k}" aria-pressed="${tool == k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${NAME[k]}</button>`).join("");
    const it = find(sel), sw = (cur, l, a) => l.map(c => `<button class="sw" data-${a}="${c}" aria-pressed="${cur == c}" aria-label="${CN[c]}"><i style="background:${COL[c]}"></i></button>`).join(""); let h = "";
    if (it) h = (it.k == "i" ? "" : sw(it.c || "k", it.k == "n" ? ["w", "k", "r", "g"] : ["k", "r", "g"], "c")) + (it.k == "n" || it.k == "t" ? '<button data-a="edit">Edit</button>' : "") + '<button class="dl" data-a="del">Delete</button>' + (it.k == "t" ? '<button data-a="small">Smaller</button><button data-a="big">Bigger</button>' : "") + (it.k == "s" || it.k == "a" ? "" : '<button data-a="front">To front</button>') + '<button data-a="copy">Duplicate</button>';
    else if (tool == "draw") h = sw(pen.c, ["k", "r", "g"], "pc") + [[3, "Thin"], [7, "Thick"], [20, "Highlighter"]].map(([t, n]) => `<button data-pt="${t}" aria-pressed="${pen.t == t}">${n}</button>`).join("");
    else if (tool == "arrow") h = sw(pen.c, ["k", "r", "g"], "pc") + "<span>Drag from one thing to another</span>";
    else h = `<span>${{ move: "Drag to move around. Pinch to zoom.", note: "Tap where the note should go", text: "Tap where the text should go", erase: "Rub over drawings and arrows to remove them" }[tool] || ""}</span>`;
    if ($("bo").dataset.h != h) { $("bo").innerHTML = h; $("bo").dataset.h = h; }
    cv.className = tool;
  }

  // ---- typing on the board
  function startEdit(i) {
    if (edit == i) return; finishEdit(); const it = find(i), n = wd.querySelector(`.im[data-i="${i}"]`); if (!it || !n || it.k == "i") return;
    edit = i; sel = i; const d = n.querySelector("div"), a = document.createElement("textarea"); a.value = it.t; a.rows = 1; a.setAttribute("aria-label", it.k == "n" ? "Note" : "Text"); a.maxLength = 6000; d.replaceWith(a);
    const grow = () => { a.style.height = "0"; a.style.height = a.scrollHeight + "px"; }; a.oninput = grow; a.onblur = () => finishEdit(); a.onkeydown = e => { if (e.key == "Escape") { e.stopPropagation(); a.blur(); } };
    render(); grow(); a.focus({ preventScroll: true }); a.setSelectionRange(a.value.length, a.value.length);
    // keep the box above the phone keyboard
    const y = V.y + it.y * V.z, x = V.x + it.x * V.z, h = cv.clientHeight, w = cv.clientWidth; if (y > h * .38 || y < 50) V.y += h * .2 - y; if (x < 10 || x + it.w * V.z > w - 10) V.x += Math.max(16, (w - it.w * V.z) / 2) - x; view();
  }
  function finishEdit() {
    if (!edit) return; const i = edit, n = wd.querySelector(`.im[data-i="${i}"]`), a = n?.querySelector("textarea"), it = find(i); edit = null; if (!a || !it) return;
    const t = a.value.replace(/\s+$/, ""); a.onblur = null; const d = document.createElement("div"); d.textContent = t; a.replaceWith(d); const fresh = it.fresh;
    if (!t) { sel = null; if (fresh) { items = items.filter(x => x.id != i); undo.pop(); store(); render(); } else commit(items.filter(x => x.id != i)); return; }
    const h = R(n.offsetHeight), { fresh: _, ...rest } = it, next = items.map(x => x.id == i ? { ...rest, t, h } : x);
    if (t != it.t || fresh) commit(next, fresh); else render();
  }
  function place(k, x, y) { const it = { id: uid(), k, x: R(x), y: R(y), w: k == "n" ? 200 : 260, c: k == "n" ? "w" : "k", t: "", fresh: true, ...(k == "t" ? { s: 17 } : { m: 90 }) }; if (commit([...items, it])) { tool = "move"; startEdit(it.id); } }

  // ---- touch, pen and mouse
  const simple = d => { // drop points that add nothing to the line
    const e = .9 / V.z, keep = new Set([0, d.length / 2 - 1]), st = [[0, d.length / 2 - 1]];
    while (st.length) { const [a, b] = st.pop(); let m = 0, at = -1; const ax = d[2 * a], ay = d[2 * a + 1], bx = d[2 * b] - ax, by = d[2 * b + 1] - ay, L = Math.hypot(bx, by) || 1;
      for (let j = a + 1; j < b; j++) { const px = d[2 * j] - ax, py = d[2 * j + 1] - ay, q = L > 1 ? Math.abs(px * by - py * bx) / L : Math.hypot(px, py); if (q > m) { m = q; at = j; } } if (m > e) { keep.add(at); st.push([a, at], [at, b]); } }
    return [...keep].sort((a, b) => a - b).flatMap(j => [R(d[2 * j] * 10) / 10, R(d[2 * j + 1] * 10) / 10]); };
  const cancel = () => { if (!g) return; if (g.live) g.live.remove(); if (g.k == "drag" || g.k == "size") { items = g.was; render(); } if (g.k == "erase" && items != g.was) { undo.push(g.was); redo = []; store(); render(); } g = null; };
  const rub = (x, y) => { const n = document.elementFromPoint(x, y)?.closest?.("#sk [data-i]"); if (n) { items = items.filter(i => i.id != n.dataset.i); render(); } };
  cv.addEventListener("pointerdown", e => {
    if (e.target.closest(".zb") || e.target.tagName == "TEXTAREA") return; if (e.pointerType == "pen") penSeen = true;
    if (edit) { document.activeElement?.blur(); finishEdit(); } tap = null; try { cv.setPointerCapture(e.pointerId); } catch {}
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size == 2) { cancel(); const [a, b] = [...pts.values()], r = cv.getBoundingClientRect(); g = { k: "pinch", d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: V.z, m: [(a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top] }; return; }
    if (pts.size > 2) return;
    const [x, y] = world(e.clientX, e.clientY), o = { sx: e.clientX, sy: e.clientY, x, y, was: items, moved: false }, hit = e.target.closest("[data-i]")?.dataset.i;
    const pan = () => g = { ...o, k: "pan", vx: V.x, vy: V.y };
    if (e.button == 1 || (penSeen && e.pointerType == "touch" && (tool == "draw" || tool == "erase"))) return pan(); // with a pencil in use, a finger only moves the page
    if (tool == "draw") { const p = document.createElementNS(SVG, "path"); p.setAttribute("stroke", COL[pen.c]); p.setAttribute("stroke-width", pen.t); p.setAttribute("stroke-opacity", pen.t > 10 ? .3 : 1); sk.append(p); sel = null; g = { ...o, k: "draw", d: [x, y], live: p }; }
    else if (tool == "arrow") { const p = document.createElementNS(SVG, "path"); p.setAttribute("stroke", COL[pen.c]); p.setAttribute("stroke-width", 3); sk.append(p); sel = null; g = { ...o, k: "arrow", live: p }; }
    else if (tool == "erase") { g = { ...o, k: "erase" }; rub(e.clientX, e.clientY); }
    else if (tool == "note" || tool == "text") { pan(); g.put = tool == "note" ? "n" : "t"; }
    else if (e.target.classList.contains("hd")) g = { ...o, k: "size", i: hit, it: find(hit) };
    else if (hit) { g = { ...o, k: "drag", i: hit, it: find(hit), had: sel == hit }; }
    else pan();
  });
  cv.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (!g) return;
    if (g.k == "pinch") { if (pts.size < 2) return; const [a, b] = [...pts.values()], r = cv.getBoundingClientRect(), m = [(a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top]; V.x += m[0] - g.m[0]; V.y += m[1] - g.m[1]; g.m = m; zoomAt(m[0], m[1], g.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / g.d); return; }
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (!g.moved && Math.hypot(dx, dy) < (e.pointerType == "mouse" ? 3 : 7) && g.k != "draw") return; g.moved = true; const [x, y] = world(e.clientX, e.clientY);
    if (g.k == "pan") { V.x = g.vx + dx; V.y = g.vy + dy; view(); }
    else if (g.k == "draw") { for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [a, b] = world(c.clientX, c.clientY); if (Math.hypot(a - g.d.at(-2), b - g.d.at(-1)) > 1 / V.z) g.d.push(a, b); } g.live.setAttribute("d", curve(g.d)); }
    else if (g.k == "arrow") { g.x2 = x; g.y2 = y; g.live.setAttribute("d", arrow(g)); }
    else if (g.k == "erase") rub(e.clientX, e.clientY);
    else if (g.k == "drag") { const t = g.it, a = x - g.x, b = y - g.y; sel = g.i; items = patch(g.i, t.k == "s" ? { d: t.d.map((v, j) => R((v + (j % 2 ? b : a)) * 10) / 10) } : t.k == "a" ? { x: t.x + a, y: t.y + b, x2: t.x2 + a, y2: t.y2 + b } : { x: R(t.x + a), y: R(t.y + b) }); render(); }
    else if (g.k == "size") { const t = g.it, w = Math.max(60, R(t.w + x - g.x)); items = patch(g.i, t.k == "i" ? { w, h: R(w * t.h / t.w) } : t.k == "n" ? { w, m: Math.max(50, R((t.h || 90) + y - g.y)) } : { w }); render(); }
  });
  const up = e => {
    if (!pts.delete(e.pointerId) || !g) return; const q = g; if (q.k == "pinch") { if (!pts.size) g = null; return; } g = null; if (e.type == "pointercancel") { g = q; cancel(); return; }
    q.live?.remove();
    if (q.k == "draw") commit([...items, { id: uid(), k: "s", c: pen.c, t: pen.t, d: simple(q.d) }]);
    else if (q.k == "arrow") { if (q.moved) commit([...items, { id: uid(), k: "a", c: pen.c, t: 3, x: R(q.x), y: R(q.y), x2: R(q.x2), y2: R(q.y2) }]); }
    else if (q.k == "erase") { if (items != q.was) { undo.push(q.was); redo = []; store(); render(); } }
    else if ((q.k == "drag" || q.k == "size") && q.moved) { const n = wd.querySelector(`.im[data-i="${q.i}"]`), now = items; items = q.was; commit(now.map(x => x.id == q.i && n && x.k != "i" ? { ...x, h: R(n.offsetHeight) } : x)); }
    else if (!q.moved) tap = q; // finished in doTap below, where phones allow the keyboard to open
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  const doTap = () => { const q = tap; tap = null; if (!q) return; if (q.put) return place(q.put, q.x - (q.put == "n" ? 20 : 4), q.y - 12); if (q.k == "drag") { if (q.had && (q.it.k == "n" || q.it.k == "t")) return startEdit(q.i); sel = q.i; } else if (q.k == "pan") sel = null; render(); };
  cv.addEventListener("click", doTap);
  // touch: act here and stop the made-up mouse events that follow, which would take the keyboard away again
  cv.addEventListener("touchend", e => { if (e.target.closest(".zb") || e.target.tagName == "TEXTAREA") return; if (e.cancelable) e.preventDefault(); doTap(); }, { passive: false });
  cv.addEventListener("wheel", e => { e.preventDefault(); const r = cv.getBoundingClientRect(); if (e.ctrlKey || e.metaKey) zoomAt(e.clientX - r.left, e.clientY - r.top, V.z * Math.exp(-e.deltaY * .01)); else { V.x -= e.deltaX; V.y -= e.deltaY; view(); } }, { passive: false });

  // ---- images: shrunk on the device, then stored privately
  async function shrink(f) { const u = URL.createObjectURL(f); try { const m = new Image(); m.src = u; await m.decode(); const k = Math.min(1, 1800 / Math.max(m.naturalWidth, m.naturalHeight)), c = document.createElement("canvas"); c.width = R(m.naturalWidth * k); c.height = R(m.naturalHeight * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, "image/jpeg", .86)); if (!b) throw 0; return [b, c.width, c.height]; } finally { URL.revokeObjectURL(u); } }
  async function addImages(list, at) {
    const on = id, l = [...list].filter(f => f.type.startsWith("image/") || !f.type).slice(0, 10); if (!l.length) return; toast(l.length > 1 ? "Adding images…" : "Adding image…"); let bad = 0, n = 0;
    for (const f of l) { try { const [b, w, h] = await shrink(f), p = await files.save(b); if (id != on) return; const W = Math.min(340, w), H = R(W * h / w), [x, y] = at || world(cv.getBoundingClientRect().left + cv.clientWidth / 2, cv.getBoundingClientRect().top + cv.clientHeight / 2), it = { id: uid(), k: "i", p, x: R(x - W / 2 + n * 26), y: R(y - H / 2 + n * 26), w: W, h: H }; sel = it.id; if (!commit([...items, it])) { files.remove([p]); break; } n++; } catch { bad++; } }
    tool = "move"; render(); toast(bad ? "Some images couldn't be added. Try a photo or screenshot." : n == 1 ? "Image added" : n + " images added");
  }
  $("pic").onchange = e => { addImages(e.target.files); e.target.value = ""; };
  cv.addEventListener("dragover", e => e.preventDefault()); cv.addEventListener("drop", e => { e.preventDefault(); addImages(e.dataTransfer.files, world(e.clientX, e.clientY)); });
  addEventListener("paste", e => { if (!id || tab != "board" || edit) return; const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); return addImages(f); } const t = e.clipboardData?.getData("text/plain")?.trim(); if (t && e.target.tagName != "INPUT") { const [x, y] = world(cv.clientWidth / 2, cv.clientHeight / 2 + 52); commit([...items, { id: uid(), k: "n", x: R(x - 100), y: R(y - 60), w: 240, m: 90, c: "w", t: t.slice(0, 6000) }]); } });

  $("bt").addEventListener("click", e => { const t = e.target.closest("button")?.dataset.t; if (!t) return; finishEdit(); if (t == "image") return $("pic").click(); tool = t; sel = null; render(); $("bt-" + t).focus({ preventScroll: true }); });
  $("bo").addEventListener("click", e => { const d = e.target.closest("button")?.dataset; if (!d) return; const it = find(sel);
    if (d.pc) { pen.c = d.pc; return bars(); } if (d.pt) { pen.t = +d.pt; return bars(); } if (!it) return; if (d.c) return commit(patch(sel, { c: d.c }));
    if (d.a == "edit") startEdit(sel); else if (d.a == "small" || d.a == "big") commit(patch(sel, { s: Math.max(12, Math.min(72, (it.s || 17) + (d.a == "big" ? 5 : -5))) }));
    else if (d.a == "front") commit([...items.filter(x => x.id != sel), it]);
    else if (d.a == "copy") { const c = { ...it, id: uid() }; if (it.k == "s") c.d = it.d.map(v => v + 24); else { c.x += 24; c.y += 24; if (it.k == "a") { c.x2 += 24; c.y2 += 24; } } sel = c.id; commit([...items, c]); }
    else if (d.a == "del") { sel = null; commit(items.filter(x => x.id != it.id)); } });
  $("ub").onclick = () => step(undo, redo); $("rb").onclick = () => step(redo, undo); $("zv").onclick = fit;
  addEventListener("keydown", e => { if (!id || tab != "board" || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == "z") { e.preventDefault(); e.shiftKey ? step(redo, undo) : step(undo, redo); } else if ((e.key == "Backspace" || e.key == "Delete") && sel) { const s = sel; sel = null; commit(items.filter(x => x.id != s)); } else if (e.key == "Escape") { sel = null; tool = "move"; render(); } });

  // ---- written notes
  const FLD = [["title", "Title"], ["link", "Link"], ["sum", "In my own words, what is it about?"], ["key", "Key idea or result"], ["ask", "Questions, and what to try next"]];
  function pane() { const p = P[id] || {}; if (!$("np-title")) $("np").innerHTML = `<b>Status</b><div class="pc" id="np-st"></div>` + FLD.map(([k, t], i) => `<label for="np-${k}">${t}${i < 2 ? `<input id="np-${k}" data-k="${k}" ${k == "link" ? 'type="url" inputmode="url" placeholder="https://arxiv.org/abs/..."' : 'maxlength="200"'}>` : `<textarea id="np-${k}" data-k="${k}" maxlength="20000"></textarea>`}</label>${k == "link" ? '<a id="np-go" target="_blank" rel="noopener noreferrer">Open the paper</a>' : ""}`).join("") + '<div class="acts"><button class="btn" id="np-del">Delete paper</button></div>';
    $("np-st").innerHTML = Object.entries(ST).map(([k, t]) => `<button data-st="${k}" aria-pressed="${(p.st || "todo") == k}">${t}</button>`).join("");
    for (const [k] of FLD) { const e = $("np-" + k); if (document.activeElement != e && e.value != (p[k] || "")) e.value = p[k] || ""; } const ok = /^https?:\/\/\S+$/i.test(p.link || ""); $("np-go").hidden = !ok; if (ok) $("np-go").href = p.link; else $("np-go").removeAttribute("href"); $("bn").textContent = p.title || "Untitled"; }
  $("np").addEventListener("input", e => { const k = e.target.dataset.k; if (!k) return; if (k == "title" && !e.target.value.trim()) return; setP(id, { [k]: e.target.value }); pane(); });
  $("np").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.st) { setP(id, { st: b.dataset.st }); pane(); }
    else if (b.id == "np-del") { const k = id; location.hash = "papers"; del(k); } });
  $("bs").addEventListener("click", e => { const t = e.target.closest("button")?.dataset.v; if (t) { finishEdit(); tab = t; show(); } });
  function show() { $("bs").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v == tab)); const b = tab == "board"; for (const i of ["cv", "bo", "bt"]) $(i).hidden = !b; $("np").hidden = b; pane(); if (b) { render(); if (cv.dataset.on != id) { cv.dataset.on = id; fit(); } } }
  $("bb").onclick = () => { location.hash = "papers"; };

  // ---- opening and closing, driven by the address: #paper-<id>
  function route(k) {
    if (k == id && !$("bd").hidden) return;
    if (id) { finishEdit(); const left = new Set(items.filter(i => i.k == "i").map(i => i.p)), gone = undo.concat(redo).flat().filter(i => i.k == "i" && !left.has(i.p)).map(i => i.p); if (gone.length && !P[id]?.gone) files.remove([...new Set(gone)]); sendAll(); }
    id = null; $("bd").hidden = true; document.body.style.overflow = ""; if (!k) return draw();
    if (!ready()) return; if (!P[k] || P[k].gone) { location.hash = "papers"; return; }
    id = k; items = items0(k); undo = []; redo = []; sel = edit = g = null; pts.clear(); tool = "move"; tab = nextTab; nextTab = "board"; cv.dataset.on = ""; wd.querySelectorAll(".im").forEach(n => n.remove()); sk.replaceChildren(); $("np").innerHTML = ""; $("bd").hidden = false; document.body.style.overflow = "hidden"; show(); }
  const want = () => /^#paper-(.+)$/.exec(location.hash)?.[1] || null;
  const take = (key, pre) => q => { const m = {}; q.docs.forEach(d => m[d.id] = d.data()); for (const p in pend) if (p.startsWith(pre)) m[p.slice(pre.length)] = pend[p]; if (key == "p") P = m; else B = m; const first = !got[key]; got[key] = 1; if (!ready()) return; if (first) { draw(); return route(want()); }
    if (!id) return draw(); if (P[id]?.gone) return; if (key == "b" && !g && !edit && !((BB + id) in pend) && items0(id) != items) { items = items0(id); undo = []; redo = []; if (!find(sel)) sel = null; if (tab == "board") render(); } if (key == "p") pane(); };
  db.collection(PP.slice(0, -1)).onSnapshot(take("p", PP)); db.collection(BB.slice(0, -1)).onSnapshot(take("b", BB));
  addEventListener("hashchange", () => route(want())); draw();
  // used by Meridian's Choice: a paper from the weekly page keeps its arXiv number in src
  const bySrc = s => { const e = all().find(([, p]) => p.src == s); return e ? { k: e[0], st: e[1].st || "todo" } : null; };
  return { bySrc, ready, names: ST, notes(s, title, link) { if (!ready()) return toast("Your papers are still loading. Try again in a moment."); let k = bySrc(s)?.k; if (!k) { k = "p" + Date.now().toString(36); P[k] = {}; setP(k, { title: title.slice(0, 200), link, src: s, st: "now", at: Date.now() }); } nextTab = "notes"; location.hash = "paper-" + k; },
    done(s) { const e = bySrc(s); if (e) setP(e.k, { st: e.st == "done" ? "now" : "done" }); draw(); } };
};
