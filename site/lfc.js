// Match days: when Liverpool play, Meridian wears red. Fixtures come from fresh.json twice a day; the list here is the starting point.
// A football day runs from 6 in the morning to 6 the next morning, so a 3 am kick-off belongs to the evening before.
window.LFC = (() => {
  const KEY = "meridian:lfc", SAVED = "meridian:lfc-games", H = 36e5, root = document.documentElement;
  // [kick-off in UTC, other team, 1 at home, competition, 0 if the time may still change]
  let games = [["2027-01-02T15:00Z","Coventry City",1,"Premier League"],["2027-01-05T20:15Z","Sunderland",0,"Premier League"],["2027-01-09T17:15Z","Nottingham Forest",0,"FA Cup"],["2027-01-13T20:00Z","Crystal Palace",1,"League Cup"],["2027-01-16T15:00Z","Crystal Palace",1,"Premier League"],["2027-01-19T20:00Z","Inter Milan",0,"Champions League"],["2027-01-24T16:30Z","Manchester United",0,"Premier League"],["2027-01-30T12:30Z","Everton",1,"Premier League"],["2027-02-07T16:30Z","Arsenal",0,"Premier League"],["2027-02-10T19:30Z","Coventry City",0,"Premier League"],["2027-02-21T14:00Z","Hull City",1,"Premier League"],["2027-02-27T17:30Z","Tottenham Hotspur",0,"Premier League"],["2027-03-03T20:00Z","Aston Villa",1,"Premier League",0]];
  const ok = g => Array.isArray(g) && !isNaN(new Date(g[0])) && typeof g[1] == "string", on = () => { try { return localStorage.getItem(KEY) != "off"; } catch { return true; } };
  try { const s = JSON.parse(localStorage.getItem(SAVED)); if (Array.isArray(s) && s.some(ok)) games = s.filter(ok); } catch {}
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fday = d => new Date(+d - 6 * H).toDateString(), match = () => on() ? games.find(g => fday(new Date(g[0])) == fday(new Date())) : null;
  const left = ms => { const m = Math.ceil(ms / 6e4), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
  function show() {
    setTimeout(() => window.Deco?.draw());
    const g = match(), e = document.getElementById("lf"); root.classList.toggle("lfc", !!g);
    if (!e) return; e.hidden = !g; if (!g) { e.innerHTML = ""; return; }
    const k = new Date(g[0]), ms = k - Date.now(), t = k.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(":00", ""), late = k.getHours() < 6 ? " tonight" : "";
    const h = `<div class="lfs" aria-hidden="true"></div><p>${esc(g[3])}, ${g[2] ? "at home" : "away"}</p><b>${g[2] ? `Liverpool v ${esc(g[1])}` : `${esc(g[1])} v Liverpool`}</b><div><span>${g[4] === 0 ? "Time to be confirmed" : `Kick-off ${esc(t)}${late}`}</span><strong>${g[4] === 0 ? "Match day" : ms > 0 ? "In " + left(ms) : ms > -130 * 6e4 ? "Playing now" : "Full time"}</strong></div>`;
    if (e.innerHTML != h && e.dataset.h != h) { e.dataset.h = h; e.innerHTML = h; }
  }
  show(); addEventListener("DOMContentLoaded", show); setInterval(show, 30000); document.addEventListener("visibilitychange", () => { if (!document.hidden) show(); });
  return { on, show, get today() { return match(); }, set(v) { try { localStorage.setItem(KEY, v ? "on" : "off"); } catch {} show(); }, feed(j) { const l = Array.isArray(j?.lfc) ? j.lfc.filter(ok) : []; if (!l.length) return; const now = games.find(g => fday(new Date(g[0])) == fday(new Date()) && new Date(g[0]) < Date.now()); if (now && !l.some(g => g[0] == now[0])) l.unshift(now); games = l; try { localStorage.setItem(SAVED, JSON.stringify(l)); } catch {} show(); } };
})();
