"""What comic collectors ask a tool for. Reads Reddit's public archive (Arctic Shift) for posts
asking for an app, tool, site or spreadsheet in collector places. Prints title, place, day,
comment count and the first words of the body; never the author. Send output to a scratchpad file.
Usage: python3 scratch/comics_wants.py [days=365]"""
import sys, json, time, urllib.request, urllib.parse, datetime
BASE = "https://arctic-shift.photon-reddit.com/api"
SUBS = ["comicbookcollecting", "comicbooks", "comicswap", "comicbookcollectors", "cgc"]
TERMS = ["is there an app", "is there a tool", "is there a website", "app to track", "spreadsheet",
         "best app", "catalog my collection", "inventory", "price guide", "track my collection",
         "pull list", "key issues app", "scan barcode", "sell my collection", "how much is my collection worth"]
FAILED = []
def get(**q):
    url = f"{BASE}/posts/search?{urllib.parse.urlencode(q)}"
    req = urllib.request.Request(url, headers={"User-Agent": "reading public posts, a few requests"})
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r: return json.load(r).get("data") or []
        except urllib.error.HTTPError as e:
            if e.code in (429, 422): time.sleep(5); continue
            FAILED.append(f"{q['subreddit']}/{q['query']} {e.code}"); return []
        except Exception as e:
            FAILED.append(f"{q['subreddit']}/{q['query']} {type(e).__name__}"); return []
    FAILED.append(f"{q['subreddit']}/{q['query']} gave up"); return []
days = int(sys.argv[1]) if len(sys.argv) > 1 else 365
since = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ")
seen, rows, byterm = set(), [], {}
for sub in SUBS:
    for t in TERMS:
        ps = get(subreddit=sub, query=t, after=since, limit=100, sort="desc",
                 fields="id,title,selftext,created_utc,subreddit,num_comments,score")
        time.sleep(0.7)
        byterm[(sub, t)] = len(ps)
        for p in ps:
            if p["id"] in seen: continue
            seen.add(p["id"]); p["_term"] = t; rows.append(p)
rows.sort(key=lambda p: -(p.get("num_comments") or 0))
for p in rows:
    d = datetime.datetime.fromtimestamp(p["created_utc"], datetime.timezone.utc).strftime("%d %b %Y")
    body = " ".join((p.get("selftext") or "").split())[:400]
    print(f"[{p['_term']}] r/{p['subreddit']} {d} comments={p.get('num_comments')} score={p.get('score')} id={p['id']}\n  {p['title'][:200]}\n  {body}\n")
print("COUNTS (place, term, posts; 100 is a cap):")
for (s, t), n in byterm.items():
    if n: print(f"  {s:22} {t:34} {n}")
print(f"{len(rows)} distinct posts in {days} days |", "FAILED: " + ", ".join(FAILED) if FAILED else "every request answered")
