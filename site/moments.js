// Moments: a private album. One row per moment at <base>/lists/moments/<id>: {d, t, n, w, l, ph:[image paths], at}
window.Moments = ({ db, files, base, esc, toast, today, okDay, fmt, names, changed }) => {
  const $ = i => document.getElementById(i), col = base + "/lists/moments", MAX = 12;
  let M = {}, loaded = false, q = "", most = 20, id = null, draft = [], view = [], vi = 0, saving = false;
  const all = () => Object.entries(M).filter(([, m]) => m && !m.gone && okDay(m.d)).map(([id, m]) => ({ id, ...m, ph: Array.isArray(m.ph) ? m.ph : [] })).sort((a, b) => b.d.localeCompare(a.d) || String(b.at).localeCompare(String(a.at)));
  const save = (k, m) => { M[k] = m; draw(); changed(); db.doc(col + "/" + k).set(m).catch(() => toast("That change didn't save. Check your connection and try again.")); };

  // photos load only when they come near the screen
  const load = b => files.url(b.dataset.p).then(u => { const m = new Image(); m.alt = b.dataset.alt || "Photo"; m.src = u; b.querySelector("em")?.remove(); b.prepend(m); }).catch(() => { const e = b.querySelector("em"); if (e) e.textContent = "Go online to load this photo"; });
  const eye = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); load(e.target); } }), { rootMargin: "500px" });

  function draw() {
    const s = q.toLowerCase(), l = all().filter(m => !s || [m.t, m.n, m.w, m.l].join(" ").toLowerCase().includes(s)), show = l.slice(0, most), n = {}; let mon = "", h = "";
    for (const m of l) n[m.d.slice(0, 7)] = (n[m.d.slice(0, 7)] || 0) + 1;
    for (const m of show) {
      const k = m.d.slice(0, 7), g = m.ph.slice(0, 4), more = m.ph.length - 4; if (k != mon) { mon = k; h += `<h3>${fmt(m.d, { month: "long", year: "numeric" })} <span>${n[k]}</span></h3>`; }
      h += `<article class="mo" id="mo-${esc(m.id)}">${g.length ? `<div class="mg mg${g.length}">${g.map((p, i) => `<button data-v="${esc(m.id)}" data-i="${i}" data-p="${esc(p)}" data-alt="${esc(m.t || "Photo")}" aria-label="Open photo ${i + 1} of ${m.ph.length}"><em></em>${i == 3 && more > 0 ? `<b>+${more}</b>` : ""}</button>`).join("")}</div>` : ""}
        <div class="tx"><header><div><h4>${esc(m.t || "Moment")}</h4><small>${[fmt(m.d, { weekday: "short", day: "numeric", month: "short" }), m.l && esc(m.l), m.w && "with " + esc(m.w)].filter(Boolean).join(", ")}</small></div><button class="ed" data-med="${esc(m.id)}" aria-label="Edit ${esc(m.t || "moment")}">Edit</button></header>${m.n ? `<p>${esc(m.n)}</p>` : ""}</div></article>`;
    }
    if (l.length > most) h += '<button class="btn" data-msm="1">Show more</button>';
    // keep pictures that are already on the page, so nothing flickers
    const T = document.createElement("div"); T.innerHTML = h || `<p style="margin-top:20px;color:#555">${!loaded ? "Loading your moments…" : s ? "Nothing matches that search." : "Nothing here yet. Add the last good time you had: a dinner, a trip, a football match."}</p>`;
    const had = {}; $("mo-l").querySelectorAll("[data-p]").forEach(b => { const i = b.querySelector("img"); if (i) had[b.dataset.v + b.dataset.p] = i; });
    T.querySelectorAll("[data-p]").forEach(b => { const i = had[b.dataset.v + b.dataset.p]; if (i) { b.querySelector("em").remove(); b.prepend(i); } });
    $("mo-l").replaceChildren(...T.childNodes); $("mo-l").querySelectorAll("[data-p]").forEach(b => { if (!b.querySelector("img")) eye.observe(b); });
    $("mo-q").hidden = !s && all().length < 4;
  }

  // ---- add and edit. New photos stay in the form until Save, so Cancel leaves nothing behind
  async function shrink(f) {
    const u = URL.createObjectURL(f);
    try { const m = new Image(); m.src = u; await m.decode(); const k = Math.min(1, 1600 / Math.max(m.naturalWidth, m.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(m.naturalWidth * k); c.height = Math.round(m.naturalHeight * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, "image/jpeg", .82)); if (!b) throw 0; return b; }
    finally { URL.revokeObjectURL(u); }
  }
  const free = () => { draft.forEach(p => p.blob && URL.revokeObjectURL(p.url)); draft = []; };
  function thumbs() {
    $("moP").innerHTML = draft.map((p, i) => `<div>${p.url ? `<img src="${esc(p.url)}" alt="Photo ${i + 1}">` : ""}<button type="button" class="x" data-x="${i}" aria-label="Remove photo ${i + 1}"></button></div>`).join("") + (draft.length < MAX ? '<button type="button" class="add" id="moA">+ Photos</button>' : "");
  }
  function open(k, day) {
    if (!loaded) return toast("Your moments are still loading. Try again in a moment.");
    id = k || null; const m = id ? M[id] : {}; free(); draft = (m.ph || []).map(p => ({ p }));
    draft.forEach(d => files.url(d.p).then(u => { d.url = u; if ($("moD").open) thumbs(); }).catch(() => {}));
    $("moH").textContent = id ? "Edit moment" : "Add a moment"; $("moT").value = m.t || ""; $("moN").value = m.n || ""; $("moW").value = m.w || ""; $("moL").value = m.l || ""; $("moDa").value = m.d || day || today(); $("moE").textContent = ""; $("moX").hidden = !id;
    $("moWl").innerHTML = [...new Set([...names(), ...all().map(x => x.w).filter(Boolean)])].slice(0, 60).map(n => `<option value="${esc(n)}">`).join(""); thumbs(); $("moD").showModal(); $("moD").scrollTop = 0; $("moH").focus();
  }
  $("moF").onchange = async () => {
    const l = [...$("moF").files], room = MAX - draft.length, d = draft; $("moF").value = ""; let bad = 0; $("moE").textContent = l.length ? "Preparing photos…" : ""; $("moS").disabled = true;
    for (const f of l.slice(0, room)) { try { const blob = await shrink(f); if (d != draft) break; draft.push({ blob, url: URL.createObjectURL(blob) }); thumbs(); } catch { bad++; } }
    $("moS").disabled = false; if (d == draft) $("moE").textContent = bad ? `${bad} ${bad == 1 ? "file" : "files"} couldn't be opened as a photo.` : l.length > room ? `A moment holds up to ${MAX} photos.` : "";
  };
  $("moP").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.id == "moA") return $("moF").click(); const [p] = draft.splice(+b.dataset.x, 1); if (p.blob) URL.revokeObjectURL(p.url); thumbs(); };
  $("moG").onsubmit = async e => {
    e.preventDefault(); if (saving || $("moS").disabled) return; const t = $("moT").value.trim(), n = $("moN").value.trim(), d = $("moDa").value;
    if (!t && !n && !draft.length) { $("moE").textContent = "Add a photo, a title or a note first."; return $("moT").focus(); }
    if (!okDay(d)) { $("moE").textContent = "Pick a real day, up to the end of 2028."; return $("moDa").focus(); }
    saving = true; $("moS").disabled = true;
    try { const ph = []; for (const p of draft) { if (!p.p) p.p = await files.save(p.blob); ph.push(p.p); }
      const k = id || "o" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), old = M[k], gone = (old?.ph || []).filter(p => !ph.includes(p));
      save(k, { d, t, n, w: $("moW").value.trim(), l: $("moL").value.trim(), ph, at: old?.at || new Date().toISOString() }); if (gone.length) files.remove(gone); $("moD").close(); toast(id ? "Saved" : "Moment added");
    } catch { $("moE").textContent = "The photos couldn't be saved on this device. Free some space and try again."; } saving = false; $("moS").disabled = false;
  };
  $("moC").onclick = () => $("moD").close(); $("moD").addEventListener("close", free);
  $("moX").onclick = () => { const k = id, was = M[k]; let back = false; $("moD").close(); save(k, { gone: true }); toast("Moment deleted", () => { back = true; save(k, was); }); setTimeout(() => { if (!back && was.ph?.length) files.remove(was.ph); }, 9000); };

  // ---- full screen photos
  async function pic(i) { vi = (i + view.length) % view.length; const at = vi; $("moVc").textContent = view.length > 1 ? `${vi + 1} of ${view.length}` : ""; try { const u = await files.url(view[at]); if (at == vi) $("moVi").src = u; } catch { $("moVc").textContent = "Go online to load this photo"; } }
  $("mo-l").onclick = e => { const b = e.target.closest("button")?.dataset; if (!b) return; if (b.msm) { most += 20; return draw(); } if (b.med) return open(b.med); if (b.v) { const m = M[b.v]; view = m.ph; $("moVi").removeAttribute("src"); $("moVi").alt = m.t || "Photo"; $("moVp").hidden = $("moVn").hidden = view.length < 2; $("moV").showModal(); pic(+b.i); } };
  $("moVx").onclick = () => $("moV").close(); $("moVp").onclick = () => pic(vi - 1); $("moVn").onclick = () => pic(vi + 1);
  $("moV").addEventListener("keydown", e => { if (view.length > 1 && (e.key == "ArrowLeft" || e.key == "ArrowRight")) pic(vi + (e.key == "ArrowLeft" ? -1 : 1)); });
  let sx = null; $("moV").addEventListener("touchstart", e => { sx = e.touches.length == 1 && !(visualViewport?.scale > 1.05) ? e.touches[0].clientX : null; }, { passive: true }); $("moV").addEventListener("touchend", e => { if (sx === null || view.length < 2) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) pic(vi + (dx < 0 ? 1 : -1)); }, { passive: true });

  $("moB").onclick = () => open(); $("mo-q").oninput = () => { q = $("mo-q").value.trim(); most = 20; draw(); }; draw();
  db.collection(col).onSnapshot(s => { const m = {}; s.docs.forEach(d => m[d.id] = d.data()); M = m; loaded = true; draw(); changed(); }, () => {});
  return { open, on: d => all().filter(m => m.d == d) };
};
