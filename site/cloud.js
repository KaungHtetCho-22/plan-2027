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
  #pill{position:fixed;z-index:8;right:12px;top:74px;background:var(--lime);color:var(--night);border:1px solid var(--night);padding:6px 12px;font-size:14px;max-width:calc(100vw - 24px)}
  #gate{position:fixed;inset:0;z-index:20;overflow:auto;background:var(--night);color:#fff;display:grid;place-items:center;padding:24px 16px}
  #gate form{width:min(400px,100%)}#gate label{display:block;margin-top:18px}#gate input{display:block;width:100%;height:48px;margin-top:6px;padding:0 12px;border:1px solid var(--line);background:var(--deep)}
  #gate .btn{width:100%;margin-top:24px}#gate p{margin-top:14px;color:var(--fog)}#gate #gE{color:#ff9a92}#pill[hidden],#gate[hidden]{display:none}</style>`);
  document.body.insertAdjacentHTML("beforeend", `<div id="pill" role="status" hidden></div>
  <div id="gate" hidden><form><h1>Plan 2027</h1><p>Sign in to open your plan and journal.</p>
  <label for="gM">Email<input id="gM" type="email" autocomplete="username" required></label>
  <label for="gP">Password<input id="gP" type="password" autocomplete="current-password" required></label>
  <button class="btn hot">Sign in</button><p id="gE" role="alert"></p></form></div>`);
  const $ = i => document.getElementById(i);
  const pill = t => { $("pill").hidden = !t; $("pill").textContent = t || ""; };

  function askSignIn() {
    $("gate").hidden = false;
    return new Promise(done => {
      $("gate").querySelector("form").onsubmit = async e => {
        e.preventDefault(); $("gE").textContent = "";
        const { data, error } = await sb.auth.signInWithPassword({ email: $("gM").value.trim(), password: $("gP").value });
        if (error) { $("gE").textContent = /fetch|network/i.test(error.message) ? "Can't connect. Check your internet and try again." : "That email and password don't match. Try again."; return; }
        $("gP").value = ""; $("gate").hidden = true; done(data.user.id);
      };
    });
  }

  // ---- sync: unsent changes wait in `out` on the device until the server has them
  const persist = () => put("rows:" + uid, { rows, since });
  const status = () => { const n = Object.keys(out).length; pill(n && (blocked || !navigator.onLine) ? `${n} ${n == 1 ? "change" : "changes"} kept on this device, will sync` : ""); };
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
    out = get("out:" + uid, {}); Object.assign(rows, out);
    // with a copy on the device, give the server a short head start and then open from the copy
    const first = () => c ? Promise.race([pull(), new Promise(r => setTimeout(() => r(false), navigator.onLine ? 3000 : 0))]) : pull();
    while (!(await first())) {
      if (c) break; // nothing new reachable, but this device has a copy
      pill("Can't reach your saved plan. Trying again…"); await new Promise(r => setTimeout(r, 4000));
    }
    loaded = true; pill(""); emit(); push();
    const tick = async () => { if (document.hidden) return; await push(); pull(); };
    setInterval(tick, 45000);
    addEventListener("online", tick); addEventListener("offline", status);
    document.addEventListener("visibilitychange", tick);
    document.querySelector("footer").insertAdjacentHTML("beforeend", '<button class="btn" id="signOut">Sign out</button>');
    $("signOut").onclick = async () => {
      await push();
      if (Object.keys(out).length) return pill("Go online first, so your unsent changes aren't lost.");
      await sb.auth.signOut({ scope: "local" });
      for (const k of ["uid", "rows:" + uid, "out:" + uid]) localStorage.removeItem(KEY + k);
      location.reload();
    };
  })();

  const db = {
    collection: c => ({ onSnapshot: f => { subs.push({ c, f }); if (loaded) f(snap(c)); } }),
    doc: p => ({ set: async d => {
      rows[p] = d; out[p] = d;
      const kept = put("out:" + uid, out); persist();
      await push(); status();
      if (blocked && !kept) throw new Error("not saved");
    } })
  };
  // AI requests go through the server function, which holds the key
  const ai = { ask: async (kind, data) => {
    if (!navigator.onLine) throw new Error("offline");
    const { data: r, error } = await sb.functions.invoke("day-ai", { body: { kind, data } });
    if (error) { const b = await error.context?.json?.().catch(() => null); throw new Error(b?.code || "failed"); }
    return r.result;
  } };
  window.claude = { use: async n => { await start; return n == "db" ? db : n == "user" ? { id: async () => uid } : n == "ai" ? ai : null; } };
})();
