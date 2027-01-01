"""Writes site/fresh.json: the most liked new papers of the last seven days on Hugging Face. Runs when the site is published, and every morning.
If Hugging Face can't be reached, the copy that is already online is kept."""
import datetime, json, re, sys, urllib.request
LIVE = "https://kaunghtetcho-22.github.io/plan-2027/fresh.json"
def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "meridian-papers"}), timeout=30))
def clean(s, n): return re.sub(r"\s+", " ", str(s or "")).strip()[:n]
def main(out):
    today, best = datetime.datetime.now(datetime.timezone.utc).date(), {}
    for i in range(8):
        try: rows = get(f"https://huggingface.co/api/daily_papers?date={today - datetime.timedelta(i)}&limit=100")
        except Exception as e: print("skipped a day:", e); continue
        for r in rows:
            p = r.get("paper") or {}; k = p.get("id", "")
            if not re.fullmatch(r"\d{4}\.\d{4,5}", k) or not p.get("summary"): continue
            a = [x.get("name", "") for x in p.get("authors") or [] if x.get("name")]; org = p.get("organization") or r.get("organization") or {}
            best[k] = {"id": k, "t": clean(r.get("title") or p.get("title"), 220), "au": ", ".join(a[:3]) + (" and others" if len(a) > 3 else ""), "lab": clean(org.get("fullname") or org.get("name"), 80),
                       "y": int("20" + k[:2]), "one": clean(p.get("ai_summary"), 420), "abs": clean(p["summary"], 2600), "up": int(p.get("upvotes") or 0), "git": p.get("githubRepo") or ""}
    l = sorted(best.values(), key=lambda p: -p["up"])[:30]
    if len(l) < 5:
        print("too few papers, keeping the online copy"); d = get(LIVE)
    else: d = {"at": str(today), "papers": l}
    json.dump(d, open(out, "w"), ensure_ascii=False, separators=(",", ":")); print(len(d["papers"]), "papers:", [p["t"][:50] for p in d["papers"][:3]])
try: main(sys.argv[1])
except Exception as e: print("no fresh papers this time:", e)
