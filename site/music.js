// Background music, made live in the browser with no audio file: slow electric piano, bass, a brushed beat and a melody that keeps changing.
// A person can also choose a song file of their own. It is kept in this browser (IndexedDB) and, when signed in, in that
// person's own private storage, so their other devices get it too. It is never part of the public page. Saved at lists/music/mine: {p: file, n: name}
// It starts after the first touch (browsers allow no sound before that), pauses when the app is hidden, and is switched from the menu.
window.Music = (() => {
  const KEY = "meridian:music", on = () => { try { return localStorage.getItem(KEY) != "off"; } catch { return true; } };
  const BEAT = 60 / 72, BAR = BEAT * 4, hz = m => 440 * 2 ** ((m - 69) / 12), R = (a, b) => a + Math.random() * (b - a), one = l => l[Math.floor(Math.random() * l.length)];
  // [bass, piano notes], one chord for each bar. D major, like the opening sound
  const D = [38, [54, 57, 61, 64]], B = [35, [57, 61, 62, 66]], G = [43, [54, 57, 59, 62]], A = [45, [55, 59, 62, 66]], E = [40, [55, 59, 62, 66]], F = [42, [57, 61, 64, 69]];
  const SONG = [D, D, B, B, G, G, A, A, D, D, B, B, G, G, A, A, E, E, F, F, G, G, A, A, D, D, B, B, G, A, D, D], TUNE = [74, 76, 78, 81, 83, 86], RH = [[0, 1.5, 2], [.5, 1, 2.5], [0, 1, 1.5, 3], [1, 1.5, 2.5, 3], [.5, 2], [0, .5, 1.5]];

  function band(ac, dest) {
    const sr = ac.sampleRate, out = ac.createGain(), warm = ac.createBiquadFilter(), lim = ac.createDynamicsCompressor(), room = ac.createConvolver(), wet = ac.createGain(), n = Math.floor(sr * 2.2), ir = ac.createBuffer(2, n, sr), hiss = ac.createBuffer(1, sr, sr), dust = ac.createBuffer(1, sr * 7, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += .3 * ((Math.random() * 2 - 1) - y); d[i] = y * (1 - i / n) ** 3; } }
    { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const c = dust.getChannelData(0); for (let k = 0; k < 90; k++) { const p = Math.floor(Math.random() * (c.length - 60)), v = Math.random() ** 3; for (let j = 0; j < 40; j++) c[p + j] += v * (Math.random() * 2 - 1) * Math.exp(-j / 7); } }
    room.buffer = ir; wet.gain.value = .5; out.gain.value = 1.5; warm.type = "lowpass"; warm.frequency.value = 2600; warm.Q.value = .4; lim.threshold.value = -14; lim.ratio.value = 4;
    out.connect(warm); warm.connect(lim); out.connect(room); room.connect(wet); wet.connect(warm); lim.connect(dest);
    const dg = ac.createGain(), dl = ac.createBufferSource(); dl.buffer = dust; dl.loop = true; dg.gain.value = .05; dl.connect(dg); dg.connect(lim); dl.start();
    const env = (g, t, v, a, l) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + l); };
    const tone = (type, f, t, v, a, l, pan = 0, cents = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; o.detune.value = cents; env(g, t, v, a, l); o.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); o.start(t); o.stop(t + l + .03); };
    const keys = (m, t, v, l) => { const f = hz(m); tone("sine", f, t, v, .012, l, -.25, -3); tone("sine", f, t, v * .8, .012, l, .25, 4); tone("sine", f * 2, t, v * .22, .006, l * .45); tone("triangle", f * 4, t, v * .05, .004, .22); };
    const brush = (t, v, f, l) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; q.type = "bandpass"; q.frequency.value = f; q.Q.value = .7; env(g, t, v, .006, l); s.connect(q); q.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + l + .03); };
    const kick = (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + .11); env(g, t, v, .005, .3); o.connect(g); g.connect(out); o.start(t); o.stop(t + .34); };
    let last = 2;
    return (bar, t) => { // writes one bar
      const k = bar % SONG.length, [b, ch] = SONG[k], held = k && SONG[k - 1] == SONG[k], beat = x => t + BEAT * (Math.floor(x) + (x % 1 ? x % 1 == .5 ? .58 : x % 1 : 0)) + R(0, .012), calm = bar < 4 || (bar % 32) >= 28;
      if (!held) ch.forEach((m, i) => keys(m, beat(0) + i * .022, R(.05, .06), BAR * 1.5)); else { ch.slice(1).forEach((m, i) => keys(m, beat(.5) + i * .016, R(.03, .038), BAR * .8)); if (Math.random() < .5) keys(ch[3], beat(3), .025, 1.6); }
      for (const [x, v, l] of held ? [[0, .12, 1.3], [2.5, .09, 1]] : [[0, .15, 2], [3.5, .07, .5]]) { tone("sine", hz(b), beat(x), v, .02, l * BEAT * 1.2); tone("triangle", hz(b + 12), beat(x), v * .28, .02, l * BEAT); }
      if (!calm) { kick(beat(0), .2); if (held) kick(beat(2.5), .13); else kick(beat(2), .15); brush(beat(1), .05, 1700, .16); brush(beat(3), .055, 1700, .18); for (let i = 0; i < 8; i++) brush(beat(i / 2), i % 2 ? .011 : .018, 6500, .05); }
      if (bar > 3 && Math.random() < (held ? .35 : .7)) for (const x of one(RH)) { last = Math.max(0, Math.min(TUNE.length - 1, last + one([-2, -1, -1, 0, 1, 1, 2]))); keys(TUNE[last], beat(x), R(.022, .032), 1.9); }
    };
  }

  // ---- your own song
  let song = null, el = null, sv = null, rest = 0;
  const box = (mode, f) => new Promise((ok, no) => { const q = indexedDB.open("meridian-music", 1); q.onupgradeneeded = () => q.result.createObjectStore("song"); q.onerror = () => no(q.error); q.onsuccess = () => { const d = q.result, t = d.transaction("song", mode), r = f(t.objectStore("song")); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; });
  function use(s) { if (el) { el.pause(); URL.revokeObjectURL(el.src); el.removeAttribute("src"); } song = s; if (!s) return; if (!el) { el = new Audio(); el.loop = true; el.preload = "auto"; el.setAttribute("playsinline", ""); } el.src = URL.createObjectURL(s.file); }
  const level = (v, s, d = 0) => { if (!sv) return; const t = ac.currentTime; sv.gain.cancelScheduledValues(0); sv.gain.setValueAtTime(sv.gain.value, t); sv.gain.setTargetAtTime(v, t + d, s / 3); };
  function playSong(wait) { clearTimeout(rest); clearInterval(timer); fade(0, .4); if (!sv) { sv = ac.createGain(); sv.gain.value = 0; ac.createMediaElementSource(el).connect(sv); sv.connect(ac.destination); } el.play().catch(() => {}); level(.55, 2.5, wait); }
  async function choose(file) {
    if (file.size > 80e6) throw Error("That file is too big. Choose one under 80 MB.");
    const u = URL.createObjectURL(file), a = new Audio(); const fits = await new Promise(ok => { const t = setTimeout(() => ok(false), 15000); a.onloadedmetadata = () => { clearTimeout(t); ok(a.duration > 1); }; a.onerror = () => { clearTimeout(t); ok(false); }; a.preload = "metadata"; a.src = u; a.load(); }); a.removeAttribute("src"); URL.revokeObjectURL(u);
    if (!fits) throw Error("This file can't be played here. Try an MP3 or M4A.");
    const s = { ext: (file.name.split(".").pop() || "").toLowerCase(), name: file.name.replace(/\.[^.]+$/, "").slice(0, 80), file: new Blob([await file.arrayBuffer()], { type: file.type || "audio/mpeg" }) };
    try { await box("readwrite", x => x.put(s, "mine")); } catch { throw Error("There isn't enough space on this device to keep the song."); } navigator.storage?.persist?.().catch(() => {});
    use(s); try { localStorage.setItem(KEY, "on"); } catch {} start(); show(); if (cloud) await up(); told(); return s.name;
  }
  // ---- the same song on every device of the same person
  let cloud = null, busy = false, failed = ""; const MAX = 20971520, told = () => dispatchEvent(new Event("meridian-song")), TYPE = { mp3: "audio/mpeg", m4a: "audio/mp4", mp4: "video/mp4", wav: "audio/wav", ogg: "audio/ogg", flac: "audio/flac", aac: "audio/aac" };
  async function wipe() { await box("readwrite", x => x.delete("mine")).catch(() => {}); level(0, .2); use(null); if (on() && ac) start(); told(); }
  async function up() {
    const s = song, { db, base, store, uid } = cloud; if (!s || s.p || s.file.size > MAX) return; busy = true;
    try {
      const { data } = await store.list(uid), old = (data || []).map(f => uid + "/" + f.name); if (old.length > 1) await store.remove(old.slice(1));
      const ext = s.ext in TYPE ? s.ext : "mp3", p = `${uid}/${Date.now()}.${ext}`, { error } = await store.upload(p, s.file, { contentType: TYPE[ext] }); if (error) throw error;
      s.p = p; s.u = uid; await box("readwrite", x => x.put(s, "mine")); await db.doc(base + "/lists/music/mine").set({ p, n: s.name }); if (old.length) await store.remove(old);
    } catch {} busy = false; told();
  }
  async function sync(v) {
    await ready; const { store, uid } = cloud; if (busy) return; if (song?.u && song.u != uid) await wipe();
    if (song && !song.p) return up(); // chosen here and not saved yet: this is the newest
    if (v?.p && v.p.startsWith(uid + "/")) { if (song?.p == v.p || failed == v.p) return; busy = true;
      try { const { data, error } = await store.download(v.p); if (error) throw error; const ext = v.p.split(".").pop(), s = { name: String(v.n || "My song"), file: new Blob([await data.arrayBuffer()], { type: TYPE[ext] || "audio/mpeg" }), ext, p: v.p, u: uid }; await box("readwrite", x => x.put(s, "mine")).catch(() => {}); use(s); if (ac && ac.state == "running" && on()) playSong(0); } catch { failed = v.p; } busy = false; told(); }
    else if (v && song) await wipe(); // removed on another device
  }
  async function forget() { await wipe(); if (!cloud) return; const { db, base, store, uid } = cloud; await db.doc(base + "/lists/music/mine").set({ p: "", n: "" }); const { data } = await store.list(uid).catch(() => ({})); if (data?.length) await store.remove(data.map(f => uid + "/" + f.name)).catch(() => {}); }
  let ready = Promise.resolve(); try { ready = box("readonly", x => x.get("mine")).then(s => { if (s?.file && !song) { use(s); if (ac && ac.state == "running" && on()) playSong(0); } }).catch(() => {}); } catch {}

  let ac = null, vol = null, write = null, bar = 0, next = 0, timer = 0;
  const pump = () => { if (!ac || ac.state != "running" || song) return; if (next < ac.currentTime) next = ac.currentTime + .1; while (next < ac.currentTime + 3) { write(bar++, next); next += BAR; } };
  const fade = (v, s, d = 0) => { const t = ac.currentTime + d; vol.gain.cancelScheduledValues(0); vol.gain.setValueAtTime(vol.gain.value, ac.currentTime); vol.gain.setTargetAtTime(v, t, s / 3); };
  function start() { // call this from a touch
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {} ac = new AC(); vol = ac.createGain(); vol.gain.value = 0; vol.connect(ac.destination); write = band(ac, vol); const wait = document.getElementById("intro") ? 3.2 : .1; const go = () => { if (song) return; if (ac.state == "running" && !next) { next = ac.currentTime + wait; fade(.9, 4, wait); pump(); } else pump(); }; ac.onstatechange = go; go(); if (song) playSong(wait); }
      else if (song) playSong(0); else { if (!next) next = ac.currentTime + .1; fade(.9, 1.2); }
      if (ac.state != "running") ac.resume().catch(() => {}); clearInterval(timer); if (!song) { timer = setInterval(pump, 700); pump(); }
    } catch {}
  }
  function stop() { if (!ac) return; fade(0, .5); level(0, .5); clearTimeout(rest); rest = setTimeout(() => { if (!on()) el?.pause(); }, 700); clearInterval(timer); const a = ac; setTimeout(() => { if (!on()) a.suspend().catch(() => {}); }, 700); }
  const btn = () => document.getElementById("muB"), show = () => { const b = btn(); if (b) { b.setAttribute("aria-pressed", on()); b.querySelector("span").textContent = on() ? "on" : "off"; } };
  const first = e => { if (!on() || e.target.closest?.("#muB")) return; if (!ac || ac.state != "running" || song && el.paused) start(); };
  for (const e of ["click", "touchend", "keydown"]) document.addEventListener(e, first, { capture: true, passive: true });
  document.addEventListener("click", e => { if (!e.target.closest("#muB")) return; try { localStorage.setItem(KEY, on() ? "off" : "on"); } catch {} on() ? start() : stop(); show(); });
  document.addEventListener("visibilitychange", () => { if (!ac) return; if (document.hidden) { clearInterval(timer); el?.pause(); ac.suspend().catch(() => {}); } else if (on()) { ac.resume().catch(() => {}); clearInterval(timer); if (song) el.play().catch(() => {}); else timer = setInterval(pump, 700); } });
  addEventListener("DOMContentLoaded", show); show();
  return { on, band, BAR, show, choose, forget, wipe, get synced() { return !!song?.p; }, link(x) { if (!x.store) return; cloud = x; x.db.collection(x.base + "/lists/music").onSnapshot(q => sync(q.docs.find(d => d.id == "mine")?.data())); }, get song() { return song?.name || ""; }, get playing() { return song ? !el.paused && ac?.state == "running" : ac?.state == "running"; }, get state() { return ac?.state || "none"; } };
})();
