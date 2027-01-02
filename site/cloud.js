// Gives index.html its storage: the same small interface it used before (collection / doc / onSnapshot),
// backed by Supabase, with a copy on the device so writing keeps working offline.
(() => {
  const cfg = window.PLAN_CONFIG || {};
  if (!cfg.url || !cfg.key) return; // no backend yet: the page saves in this browser only
  const sb = supabase.createClient(cfg.url, cfg.key);
  const subs = [];
  let uid = null, rows = {}, out = {}, since = "", loaded = false, pushing = false, pulling = false, blocked = false;
  const KEY = "plan2027:";
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };

  // ---- small status line and sign-in screen
  document.head.insertAdjacentHTML("beforeend", `<style>
  #pill{position:fixed;z-index:8;right:12px;top:74px;background:#000;color:#fff;border:1px solid #fff;padding:6px 12px;font-size:14px;max-width:calc(100vw - 24px)}
  #gate{position:fixed;inset:0;z-index:20;overflow:auto;background:#fff;color:#000;display:grid;place-items:center;padding:calc(24px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px))}
  #gate form{width:min(400px,100%)}#gate label{display:block;margin-top:18px}#gate input{display:block;width:100%;height:48px;margin-top:6px;padding:0 12px;border:1px solid #000;background:#fff}
  #gate .btn{width:100%;margin-top:24px}#gate h1 .ob{display:block;width:min(70%,240px);margin:0 0 20px -2px}#gate p{margin-top:14px;color:var(--fog)}#gate #gE{color:var(--red)}#gate #gS{border:0;background:none;padding:0;text-decoration:underline;font-weight:500}#pill[hidden],#gate [hidden],#gate[hidden]{display:none}#acD p,#adD p{margin-top:10px}#adL>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center;border-top:1px solid #ddd;padding:12px 0}#adL code{display:block;font-size:14px;overflow-wrap:anywhere;user-select:all}#adL small{color:#555}#adL .off code{text-decoration:line-through;color:#777}#adL h3{margin-top:24px;margin-bottom:8px}#adL .btn{min-height:40px;padding:0 12px}#adS{color:var(--red)}#suE{margin-top:6px;color:#555;overflow-wrap:anywhere}#suL{margin-top:16px;border-radius:16px;background:#f4f4f4;overflow:hidden}#suL button{display:block;width:100%;min-height:54px;padding:0 16px;border:0;background:none;color:#000;text-align:left;font-size:15px;font-weight:500}#suL button+button{border-top:1px solid #e2e2e2}#suL button:active{background:#e6e6e6}#suL #acB{color:var(--red)}#suL button:focus-visible{outline:2px solid #000;outline-offset:-3px;border-radius:16px}</style>`);
  document.body.insertAdjacentHTML("beforeend", `<div id="pill" role="status" hidden></div>
  <div id="gate" hidden><form><h1>${window.Brand?.logo() || "Meridian"}</h1><p id="gI"></p>
  <label for="gM">Email<input id="gM" type="email" autocomplete="username" required></label>
  <label for="gP">Password<input id="gP" type="password" autocomplete="current-password" required></label>
  <label for="gC" id="gCl" hidden>Invite code<input id="gC" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
  <p id="gN" hidden>Other users can't see what you save. The person who runs this site looks after the database, so they could technically open it. Keep a password you'll remember: it can't be reset by email.</p>
  <button class="btn hot" id="gB"></button><p id="gE" role="alert"></p><button type="button" id="gS"></button></form></div>`);
  const $ = i => document.getElementById(i);
  const pill = t => { $("pill").hidden = !t; $("pill").textContent = t || ""; };

  let joining = false;
  const mode = v => { joining = v; $("gI").textContent = v ? "Create your own private plan, calendar and journal." : "Sign in to open your plan and journal."; $("gCl").hidden = $("gN").hidden = !v; $("gC").required = v;
    $("gP").autocomplete = v ? "new-password" : "current-password"; $("gP").minLength = v ? 8 : 0; $("gB").textContent = v ? "Create account" : "Sign in"; $("gS").textContent = v ? "I already have an account" : "Create an account with an invite code"; $("gE").textContent = ""; };
  const say = (e, v) => /fetch|network/i.test(e.message) ? "Can't connect. Check your internet and try again."
    : !v ? (/not confirmed/i.test(e.message) ? "Confirm your email first, using the link we sent you." : "That email and password don't match. Try again.")
    : /database error|unexpected/i.test(e.message) || e.code == "unexpected_failure" ? "That invite code didn't work. Check it, or ask for a new one."
    : /already/i.test(e.message) ? "That email already has an account. Sign in instead." : /signups? not allowed|disabled/i.test(e.message) ? "New accounts are closed at the moment."
    : /password/i.test(e.message) ? "Choose a stronger password, with at least 8 characters." : /rate|too many|not authorized/i.test(e.message) ? "Too many sign-ups right now. Try again in an hour." : "That didn't work. Check your details and try again.";
  function askSignIn() {
    // an invite link looks like .../plan-2027/#join-CODE
    const inv = /^#join-([\w-]{6,60})$/.exec(location.hash)?.[1]; mode(!!inv); if (inv) { $("gC").value = inv; history.replaceState(null, "", location.pathname + location.search); }
    $("gate").hidden = false; $("gS").onclick = () => mode(!joining);
    return new Promise(done => {
      $("gate").querySelector("form").onsubmit = async e => {
        e.preventDefault(); $("gE").textContent = ""; $("gB").disabled = true; const v = joining, email = $("gM").value.trim(), password = $("gP").value;
        const { data, error } = await (v ? sb.auth.signUp({ email, password, options: { data: { invite: $("gC").value.trim() } } }) : sb.auth.signInWithPassword({ email, password })).catch(error => ({ data: {}, error })); $("gB").disabled = false;
        if (error) { $("gE").textContent = say(error, v); return; }
        if (!data.session) { mode(false); $("gE").textContent = "Almost there. Check your email for a link to confirm, then sign in."; return; }
        $("gP").value = $("gC").value = ""; $("gate").hidden = true; done(data.user.id);
      };
    });
  }

  // ---- sync: unsent changes wait in `out` on the device until the server has them
  const persist = () => put("rows:" + uid, { rows, since });
  const status = () => { const n = Object.keys(out).length + ups.length; pill(n && (blocked || !navigator.onLine || (ups.length && !upBusy)) ? `${n} ${n == 1 ? "change" : "changes"} kept on this device, will sync` : ""); };
  const snap = c => ({ metadata: { fromCache: false }, docs: Object.keys(rows)
    .filter(p => p.startsWith(c + "/") && !p.slice(c.length + 1).includes("/"))
    .map(p => ({ id: p.slice(c.length + 1), data: () => rows[p] })) });
  const emit = p => { if (loaded) for (const s of subs) if (!p || p.startsWith(s.c + "/")) s.f(snap(s.c)); };

  async function push() {
    if (pushing || !uid) return; pushing = true;
    try {
      for (const p of Object.keys(out)) {
        const d = out[p];
        const { error, status: code } = await sb.from("docs").upsert({ user_id: uid, path: p, data: d }, { onConflict: "user_id,path" });
        if (error) { blocked = true; if (code == 401) await reauth(); break; }
        blocked = false;
        if (out[p] === d) delete out[p];
        put("out:" + uid, out);
      }
    } catch { blocked = true; }
    pushing = false; status();
    if (!blocked && Object.keys(out).length) push();
  }
  async function pull() {
    if (pulling || !uid) return false; pulling = true;
    let ok = false, changed = false;
    try {
      // look back a few seconds so a save that landed during the last read is not missed
      const from = since ? new Date(new Date(since) - 10000).toISOString() : "1970-01-01";
      for (let i = 0; ; i += 1000) {
        const { data, error, status: code } = await sb.from("docs").select("path,data,updated_at").gte("updated_at", from).order("updated_at").order("path").range(i, i + 999);
        if (error) { if (code == 401) await reauth(); throw error; }
        for (const r of data) {
          if (r.updated_at > since) since = r.updated_at;
          if (!(r.path in out) && JSON.stringify(rows[r.path]) != JSON.stringify(r.data)) { rows[r.path] = r.data; changed = true; }
        }
        if (data.length < 1000) break;
      }
      ok = true; persist();
    } catch {}
    pulling = false;
    if (changed) emit();
    return ok;
  }
  let asking = null;
  const reauth = () => asking ||= askSignIn().then(id => { asking = null; if (id != uid) location.reload(); });

  const start = (async () => {
    const { data } = await sb.auth.getSession().catch(() => ({ data: {} }));
    uid = data?.session?.user?.id || (!navigator.onLine && get("uid", null)) || await askSignIn();
    put("uid", uid);
    const c = get("rows:" + uid, null); if (c) { rows = c.rows; since = c.since; }
    out = get("out:" + uid, {}); Object.assign(rows, out); ups = get("ups:" + uid, []);
    // with a copy on the device, give the server a short head start and then open from the copy
    const first = () => c ? Promise.race([pull(), new Promise(r => setTimeout(() => r(false), navigator.onLine ? 1200 : 0))]) : pull();
    while (!(await first())) {
      if (c) break; // nothing new reachable, but this device has a copy
      pill("Can't reach your saved plan. Trying again…"); await new Promise(r => setTimeout(r, 4000));
    }
    loaded = true; pill(""); emit(); push(); sendUps();
    const tick = async () => { if (document.hidden) return; await push(); sendUps(); pull(); };
    setInterval(tick, 45000);
    addEventListener("online", tick); addEventListener("offline", status);
    document.addEventListener("visibilitychange", tick);
    $("menu").insertAdjacentHTML("beforeend", '<a href="#account" id="suM">Account</a>');
    document.body.insertAdjacentHTML("beforeend", `<dialog id="suD" aria-labelledby="suT"><h2 id="suT">Account</h2><p id="suE"></p><div id="suL"><button id="suN" aria-pressed="true"></button><button id="suP"></button><button id="suQ" hidden>Use Meridian’s own music</button><input id="suI" type="file" accept="audio/*,video/mp4,.mp3,.m4a,.wav" hidden aria-label="Choose a song"><button id="suF" aria-pressed="true"></button><button id="suG" aria-pressed="true"></button><button id="signOut">Sign out</button><button id="acB">Delete account</button></div><div class="acts"><button class="btn" id="suX">Close</button></div></dialog>`);
    sb.auth.getSession().then(({ data }) => { $("suE").textContent = data?.session?.user?.email ? "Signed in as " + data.session.user.email : ""; }, () => {});
    $("suM").onclick = e => { e.preventDefault(); if ($("mB").getAttribute("aria-expanded") == "true") $("mB").click(); $("suD").showModal(); }; $("suX").onclick = () => $("suD").close();
    $("suL").addEventListener("click", e => { const b = e.target.closest("button"); if (b && b.id != "suN" && b.id != "suF" && b.id != "suP" && b.id != "suQ" && b.id != "suG") $("suD").close(); }, true);
    { const M = window.Music, say = t => { $("suP").textContent = t || (M.song ? "My music: " + M.song + (M.synced ? "" : " (this device only)") : "Choose my own music"); $("suQ").hidden = !M.song; };
      $("suP").onclick = () => { $("suI").value = ""; $("suI").click(); }; $("suI").onchange = async () => { const f = $("suI").files[0]; if (!f) return; say("Adding the song…"); try { await M.choose(f); say(); } catch (e) { say(e.message); setTimeout(say, 5000); } };
      $("suQ").onclick = async () => { await M.forget(); say(); $("suP").focus(); }; addEventListener("meridian-song", () => say()); say(); setTimeout(say, 1500); }
    { const F = window.LFC, say = () => { $("suF").setAttribute("aria-pressed", F.on()); $("suF").textContent = "Liverpool match days: " + (F.on() ? "on" : "off"); }; say(); $("suF").onclick = () => { F.set(!F.on()); say(); }; }
    { const G = window.Deco, say = () => { $("suG").setAttribute("aria-pressed", G.on()); $("suG").textContent = "Home decorations: " + (G.on() ? "on" : "off"); }; say(); $("suG").onclick = () => { G.set(!G.on()); say(); }; }
    { let play = null; const B = window.Brand, show = () => { const on = B.soundOn(); $("suN").setAttribute("aria-pressed", on); $("suN").textContent = "Opening sound: " + (on ? "on" : "off"); }; show(); $("suN").onclick = () => { play?.hush?.(); play = null; B.setSound(!B.soundOn()); if (B.soundOn()) play = B.hear(); show(); }; }
    document.body.insertAdjacentHTML("beforeend", `<dialog id="acD" aria-labelledby="acT"><form><h2 id="acT">Delete your account?</h2><p>This permanently deletes your login and everything you saved: journal, plans, money, moments, people, resolutions, papers and images. It can't be undone.</p><label for="acI">Type DELETE to confirm<input id="acI" autocomplete="off" autocapitalize="characters"></label><p id="acE" role="alert" style="color:var(--red)"></p><div class="acts"><button class="btn hot">Delete everything</button><button class="btn" type="button" id="acX">Cancel</button></div></form></dialog>`);
    admin();
    $("acB").onclick = () => { $("acI").value = ""; $("acE").textContent = ""; $("acD").showModal(); }; $("acX").onclick = () => $("acD").close();
    $("acD").querySelector("form").onsubmit = async e => { e.preventDefault(); if ($("acI").value.trim() != "DELETE") { $("acE").textContent = "Type DELETE in capital letters first."; return; }
      try { for (const k of ["papers", "music"]) for (;;) { const { data, error } = await sb.storage.from(k).list(uid, { limit: 100 }); if (error) throw error; if (!data.length) break; const r = await sb.storage.from(k).remove(data.map(f => uid + "/" + f.name)); if (r.error) throw r.error; }
        const { error } = await sb.rpc("delete_me"); if (error) throw error; } catch { $("acE").textContent = "That didn't work. Check your internet and try again."; return; }
      await sb.auth.signOut({ scope: "local" }).catch(() => {}); for (const k of ["uid", "rows:" + uid, "out:" + uid, "ups:" + uid]) localStorage.removeItem(KEY + k); await caches.delete(IMG).catch(() => {}); await window.Music?.wipe(); location.reload(); };
    $("signOut").onclick = async () => {
      await push(); await sendUps();
      if (Object.keys(out).length || ups.length) return pill("Go online first, so your unsent changes aren't lost.");
      await sb.auth.signOut({ scope: "local" });
      for (const k of ["uid", "rows:" + uid, "out:" + uid, "ups:" + uid]) localStorage.removeItem(KEY + k);
      await caches.delete(IMG).catch(() => {}); if (window.Music?.synced) await window.Music.wipe();
      location.reload();
    };
  })();

  // ---- invite codes: only for people in private.admins; the database checks this on every call
  async function admin() {
    const { data: yes } = await sb.rpc("is_admin").then(r => r, () => ({})); if (yes !== true) return;
    $("signOut").insertAdjacentHTML("beforebegin", '<button id="adB">Invite people</button>');
    document.body.insertAdjacentHTML("beforeend", `<dialog id="adD" aria-labelledby="adT"><form><h2 id="adT">Invite people</h2><p>Make a code and send the link. Each person gets their own empty, private plan.</p><p id="adS" hidden>New accounts are switched off in Supabase, so codes won't work yet. <a href="https://supabase.com/dashboard/project/${new URL(cfg.url).hostname.split(".")[0]}/auth/providers" target="_blank" rel="noopener" style="color:inherit">Open the setting</a> and turn on "Allow new users to sign up".</p>
      <div class="two"><label for="adN">Who is it for?<input id="adN" maxlength="60" placeholder="Optional" autocomplete="off"></label><label for="adU">How many people?<input id="adU" type="number" inputmode="numeric" min="1" max="100" value="1" required></label></div>
      <p id="adE" role="status"></p><div class="acts"><button class="btn hot" id="adG">Create code</button><button class="btn" type="button" id="adX">Close</button></div></form><div id="adL"></div></dialog>`);
    const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"), note = t => { $("adE").textContent = t; };
    const fail = () => note("That didn't work. Check your internet and try again."), link = c => location.origin + location.pathname + "#join-" + c;
    const draw = async () => {
      const { data, error } = await sb.rpc("invite_list"); if (error) return fail();
      $("adL").innerHTML = "<h3>Your codes</h3>" + (data.length ? data.map(i => { const full = i.uses >= i.max_uses, c = esc(i.code);
        return `<div class="${i.active && !full ? "" : "off"}"><span><code>${c}</code><small>${i.note ? esc(i.note) + ". " : ""}${i.uses} of ${i.max_uses} used${i.active ? "" : ", switched off"}</small></span><span style="display:flex;gap:8px">${i.active && !full ? `<button class="btn hot" data-send="${c}">Send</button>` : ""}${full ? "" : `<button class="btn" data-set="${c}" data-on="${i.active ? "" : 1}">${i.active ? "Turn off" : "Turn on"}</button>`}</span></div>`; }).join("") : "<p>No codes yet.</p>");
    };
    const open = e => { e.preventDefault(); if ($("mB").getAttribute("aria-expanded") == "true") $("mB").click(); note(""); $("adD").showModal(); draw();
      fetch(cfg.url + "/auth/v1/settings", { headers: { apikey: cfg.key } }).then(r => r.json()).then(s => { $("adS").hidden = !s.disable_signup; }).catch(() => {}); };
    $("adB").onclick = open; $("adX").onclick = () => $("adD").close();
    $("adD").querySelector("form").onsubmit = async e => { e.preventDefault(); $("adG").disabled = true;
      const { data, error } = await sb.rpc("invite_make", { p_note: $("adN").value, p_uses: +$("adU").value }); $("adG").disabled = false; if (error) return fail();
      $("adN").value = ""; $("adU").value = 1; note("Code created: " + data); draw(); };
    $("adL").onclick = async e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if (d.send) { const url = link(d.send);
        if (navigator.share) { try { await navigator.share({ title: "Meridian", text: "Join me on Meridian", url }); } catch {} return; }
        try { await navigator.clipboard.writeText(url); note("Invite link copied."); } catch { note(url); } return; }
      b.disabled = true; const { error } = await sb.rpc("invite_set", { p_code: d.set, p_active: !!d.on }); if (error) { b.disabled = false; return fail(); } draw(); };
  }

  const db = {
    collection: c => ({ onSnapshot: f => { subs.push({ c, f }); if (loaded) f(snap(c)); } }),
    doc: p => ({ set: async d => {
      rows[p] = d; out[p] = d;
      const kept = put("out:" + uid, out); persist();
      await push(); status();
      if (blocked && !kept) throw new Error("not saved");
    } })
  };
  // Images for paper boards. Kept on the device first, so they show at once and can upload later.
  const IMG = "plan-2027-img", at = p => location.origin + "/__img/" + p, urls = {}; let ups = [], upBusy = false;
  const okPath = p => typeof p == "string" && p.startsWith(uid + "/") && !p.includes("..");
  async function sendUps() {
    if (upBusy || !ups.length) return; upBusy = true;
    try { const c = await caches.open(IMG);
      while (ups.length) { const p = ups[0], r = await c.match(at(p)); if (r) { const { error } = await sb.storage.from("papers").upload(p, await r.blob(), { contentType: "image/jpeg" }); if (error && !/exists|duplicate/i.test(error.message)) break; } ups = ups.filter(x => x != p); put("ups:" + uid, ups); }
    } catch {} upBusy = false; status();
  }
  const files = {
    song: sb.storage.from("music"), uid: () => uid,
    async save(blob) { const p = uid + "/" + crypto.randomUUID() + ".jpg"; await (await caches.open(IMG)).put(at(p), new Response(blob, { headers: { "Content-Type": "image/jpeg" } })); urls[p] = URL.createObjectURL(blob); ups.push(p); put("ups:" + uid, ups); sendUps(); return p; },
    async url(p) { if (urls[p]) return urls[p]; if (!okPath(p)) throw new Error("bad path"); const c = await caches.open(IMG); let b = await (await c.match(at(p)))?.blob();
      if (!b) { const { data, error } = await sb.storage.from("papers").download(p); if (error) throw error; b = data; c.put(at(p), new Response(b, { headers: { "Content-Type": "image/jpeg" } })).catch(() => {}); } return urls[p] = URL.createObjectURL(b); },
    async remove(l) { l = l.filter(okPath); if (!l.length) return; ups = ups.filter(p => !l.includes(p)); put("ups:" + uid, ups); const c = await caches.open(IMG); for (const p of l) c.delete(at(p)); await sb.storage.from("papers").remove(l).catch(() => {}); }
  };
  window.claude = { use: async n => { await start; return n == "db" ? db : n == "user" ? { id: async () => uid } : n == "files" ? files : null; } };
})();
