"""Writes site/fresh.json twice a day, when the site is published: short AI news from the feeds below, and once a week the most liked new papers on Hugging Face.
Only the headline, a short line and the link are kept. If something can't be reached, the copy that is already online is used."""
import datetime, email.utils, html, json, re, sys, urllib.parse, urllib.request, zlib
import xml.etree.ElementTree as ET
LIVE, NOW = "https://kaunghtetcho-22.github.io/plan-2027/fresh.json", datetime.datetime.now(datetime.timezone.utc)
# name, feed, "all" if everything in it is about AI
FEEDS = [("OpenAI", "https://openai.com/news/rss.xml", 1), ("Google DeepMind", "https://deepmind.google/blog/rss.xml", 1), ("Google Research", "https://research.google/blog/rss/", 0), ("Google", "https://blog.google/technology/ai/rss/", 1),
  ("Hugging Face", "https://huggingface.co/blog/feed.xml", 1), ("NVIDIA", "https://blogs.nvidia.com/feed/", 0), ("NVIDIA Developer", "https://developer.nvidia.com/blog/feed", 0), ("Meta Engineering", "https://engineering.fb.com/feed/", 0),
  ("Microsoft Research", "https://www.microsoft.com/en-us/research/feed/", 0), ("MIT News", "https://news.mit.edu/rss/topic/artificial-intelligence2", 1), ("TechCrunch", "https://techcrunch.com/category/artificial-intelligence/feed/", 1),
  ("The Verge", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", 1), ("Simon Willison", "https://simonwillison.net/atom/entries/", 0), ("Kubernetes", "https://kubernetes.io/feed.xml", 1), ("Cloud Native Foundation", "https://www.cncf.io/feed/", 0)]
DAILY = {"TechCrunch", "The Verge"} # the labs post less often, so their posts stay for three weeks
AI = re.compile(r"\b(AI|A\.I\.|LLMs?|GPT|Claude|Gemini|Llama|Qwen|DeepSeek|Mistral|agents?|agentic|machine learning|deep learning|neural|transformers?|diffusion|language models?|foundation models?|world models?|inference|fine-tun\w+|reinforcement learning|robot\w*|computer vision|GPUs?|CUDA|embeddings?|RAG|MCP)\b", re.I)
TOPIC = [("Agents", r"\bagent|agentic|\bMCP\b|tool use|copilot|coding assistant|harness"), ("Robots and vision", r"robot|vision|image|video|world model|3D|autonomous|physical AI|diffusion"), ("Cloud and chips", r"kubernetes|\bGPU|CUDA|chip|data cent|inference|cluster|cloud|container|serving"), ("Language models", r"LLM|language model|GPT|Claude|Gemini|Llama|Qwen|DeepSeek|Mistral|reasoning|token|chatbot|ChatGPT")]
def raw(u):
    b = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (compatible; MeridianNews/1.0)", "Accept": "*/*"}), timeout=30).read(6_000_000)
    return zlib.decompress(b, 31) if b[:2] == b"\x1f\x8b" else b.lstrip()
def get(u): return json.loads(raw(u))
def clean(s, n=None):
    s = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", html.unescape(str(s or ""))))).strip(); return s[:n] if n else s
def short(s, n=150):
    s = clean(s); s = re.sub(r"\s*(The post .* appeared first on .*|\[…\]|\[\.\.\.\]|Continue reading.*|Read more.*)$", "", s)
    if len(s) <= n: return s
    one = re.match(r"(.{40,%d}?[.!?])\s" % n, s); return one[1] if one else s[:n].rsplit(" ", 1)[0].rstrip(",;:") + "…"
def when(s):
    for f in (lambda: email.utils.parsedate_to_datetime(s), lambda: datetime.datetime.fromisoformat(s.replace("Z", "+00:00"))):
        try: d = f(); return d if d.tzinfo else d.replace(tzinfo=datetime.timezone.utc)
        except Exception: pass
def papers():
    best = {}
    for i in range(8):
        try: rows = get(f"https://huggingface.co/api/daily_papers?date={NOW.date() - datetime.timedelta(i)}&limit=100")
        except Exception as e: print("skipped a day of papers:", e); continue
        for r in rows:
            p = r.get("paper") or {}; k = p.get("id", "")
            if not re.fullmatch(r"\d{4}\.\d{4,5}", k) or not p.get("summary"): continue
            a = [x.get("name", "") for x in p.get("authors") or [] if x.get("name")]; org = p.get("organization") or r.get("organization") or {}
            best[k] = {"id": k, "t": clean(r.get("title") or p.get("title"), 220), "au": ", ".join(a[:3]) + (" and others" if len(a) > 3 else ""), "lab": clean(org.get("fullname") or org.get("name"), 80),
                       "y": int("20" + k[:2]), "one": clean(p.get("ai_summary"), 420), "abs": clean(p["summary"], 2600), "up": int(p.get("upvotes") or 0), "git": p.get("githubRepo") or ""}
    return sorted(best.values(), key=lambda p: -p["up"])[:30]
def topic(t): return next((n for n, r in TOPIC if re.search(r, t, re.I)), "AI")
def news():
    out, N = [], lambda e: e.tag.rsplit("}", 1)[-1]
    for name, url, every in FEEDS:
        got = 0
        try:
            for e in ET.fromstring(raw(url)).iter():
                if N(e) not in ("item", "entry"): continue
                f = {}
                for c in e:
                    k = N(c)
                    if k == "link" and c.get("href"):
                        if c.get("rel", "alternate") == "alternate": f["link"] = c.get("href")
                    elif k not in f and c.text: f[k] = c.text
                t, d, u = clean(f.get("title"), 180), when((f.get("pubDate") or f.get("published") or f.get("updated") or f.get("date") or "").strip()), (f.get("link") or "").strip()
                if not t or not d or not u.startswith("https://") or not datetime.timedelta(0) <= NOW - d + datetime.timedelta(hours=2) <= datetime.timedelta(5 if name in DAILY else 21): continue
                s = f.get("description") or f.get("summary") or ""
                if not every and not AI.search(t): continue
                s = short(s); out.append({"t": t, "s": "" if s.lower().startswith(t.lower()[:40]) else s, "u": u, "by": name, "at": d.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "k": topic(t + " " + s)}); got += 1
        except Exception as e: print("  feed failed:", name, str(e)[:90]); continue
        print(f"  {name}: {got}")
    try:
        q = urllib.parse.urlencode({"tags": "story", "hitsPerPage": 200, "numericFilters": f"points>120,created_at_i>{int(NOW.timestamp()) - 5 * 86400}"}); got = 0
        for h in get("https://hn.algolia.com/api/v1/search?" + q)["hits"]:
            t, u = clean(h.get("title"), 180), h.get("url") or f"https://news.ycombinator.com/item?id={h['objectID']}"
            if AI.search(t) and u.startswith("https://"): out.append({"t": t, "s": f"{h['points']} points and {h.get('num_comments') or 0} comments on Hacker News.", "u": u, "by": "Hacker News", "at": h["created_at"][:16] + "Z", "k": topic(t)}); got += 1
        print("  Hacker News:", got)
    except Exception as e: print("  feed failed: Hacker News", str(e)[:90])
    # newest first, but no source may fill the page
    seen, per, keep = set(), {}, []
    for n in sorted(out, key=lambda n: n["at"], reverse=True):
        k = re.sub(r"\W+", "", n["t"].lower())[:60]
        if k in seen or n["u"] in seen or per.get(n["by"], 0) >= 5: continue
        seen |= {k, n["u"]}; per[n["by"]] = per.get(n["by"], 0) + 1; keep.append(n)
    return keep[:40]
CUPS = [("eng.1", "Premier League"), ("uefa.champions", "Champions League"), ("eng.fa", "FA Cup"), ("eng.league_cup", "League Cup")]
def liverpool():
    """Liverpool's next matches: [kick-off, other team, 1 at home, competition, 0 if the time may still change]"""
    l, good = {}, 0
    for k, cup in CUPS:
        try: ev = get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/{k}/teams/364/schedule?fixture=true").get("events") or []; good += 1
        except Exception as e: print("  fixtures failed:", cup, str(e)[:80]); continue
        for e in ev:
            c = (e.get("competitions") or [{}])[0]; t = {x.get("homeAway"): x.get("team") or {} for x in c.get("competitors") or []}; d = when(e.get("date") or "")
            if not d or len(t) != 2 or not NOW - datetime.timedelta(1) < d < NOW + datetime.timedelta(150) or "364" not in [str(x.get("id")) for x in t.values()]: continue
            home = str(t["home"].get("id")) == "364"; o = clean(t["away" if home else "home"].get("displayName"), 40); g = [d.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), o, int(home), cup]
            l[g[0]] = g + ([0] if e.get("timeValid") is False or c.get("timeValid") is False else [])
        print(f"  {cup}: {len(ev)} fixtures")
    return [l[k] for k in sorted(l)] if good >= 3 else []
def main(out):
    try: old = get(LIVE)
    except Exception: old = {}
    def best(f, k, least):
        try: l = f()
        except Exception as e: print(k, "failed:", e); l = []
        if len(l) >= least: return l
        print(k, "too few, keeping the online copy"); return old.get(k) or l
    # news is new every time; papers change once a week, on Monday in Bangkok
    here = (NOW + datetime.timedelta(hours=7)).date(); week = str(here - datetime.timedelta(here.weekday()))
    keep = old.get("week") == week and len(old.get("papers") or []) >= 5; print("papers:", "same as earlier this week" if keep else "new list for the week of " + week)
    d = {"at": NOW.strftime("%Y-%m-%dT%H:%MZ"), "week": week, "papers": old["papers"] if keep else best(papers, "papers", 5), "news": best(news, "news", 5), "lfc": best(liverpool, "lfc", 1)}
    json.dump(d, open(out, "w"), ensure_ascii=False, separators=(",", ":")); print(len(d["papers"]), "papers,", len(d["news"]), "news")
    for g in d["lfc"][:8]: print("   ", g)
    for n in d["news"][:5]: print("   ", n["at"][:10], n["k"], "|", n["by"], "|", n["t"][:80])
try: main(sys.argv[1])
except Exception as e: print("nothing new this time:", e)
