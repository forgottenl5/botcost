"""Downloads the IP ranges that AI and search companies publish for their crawlers
and writes crawler-ranges.json for the "Is this bot real?" checker.

Run from the repo root:  python tools/update_ranges.py
Standard library only. A source that fails is kept from the previous file (if any)
and reported, so one broken URL never wipes a list.
"""
import datetime as dt, ipaddress, json, os, sys, urllib.request

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "crawler-ranges.json")
G = "https://developers.google.com/static/search/apis/ipranges/"

# bot id -> (operator, [official range files])
SOURCES = {
    "gptbot":          ("OpenAI",      ["https://openai.com/gptbot.json"]),
    "oai-searchbot":   ("OpenAI",      ["https://openai.com/searchbot.json"]),
    "chatgpt-user":    ("OpenAI",      ["https://openai.com/chatgpt-user.json"]),
    "googlebot":       ("Google",      [G + "googlebot.json"]),
    "google-special":  ("Google",      [G + "special-crawlers.json"]),
    "google-fetchers": ("Google",      [G + "user-triggered-fetchers.json", G + "user-triggered-fetchers-google.json"]),
    "bingbot":         ("Microsoft",   ["https://www.bing.com/toolbox/bingbot.json"]),
    "perplexitybot":   ("Perplexity",  ["https://www.perplexity.ai/perplexitybot.json"]),
    "perplexity-user": ("Perplexity",  ["https://www.perplexity.ai/perplexity-user.json"]),
    "applebot":        ("Apple",       ["https://search.developer.apple.com/applebot.json"]),
    "duckduckbot":     ("DuckDuckGo",  ["https://duckduckgo.com/duckduckbot.json"]),
    "duckassistbot":   ("DuckDuckGo",  ["https://duckduckgo.com/duckassistbot.json"]),
    "ccbot":           ("Common Crawl", ["https://index.commoncrawl.org/ccbot.json"]),
    "claude":          ("Anthropic",   ["https://claude.com/crawling/bots.json"]),   # one list for ClaudeBot, Claude-User, Claude-SearchBot
}


def _collect(node, out):
    """Pick every IP network out of a JSON file, whatever its layout."""
    if isinstance(node, dict):
        for v in node.values():
            _collect(v, out)
    elif isinstance(node, list):
        for v in node:
            _collect(v, out)
    elif isinstance(node, str) and any(c in node for c in ".:") and len(node) < 50:
        try:
            out.append(str(ipaddress.ip_network(node.strip(), strict=False)))
        except ValueError:
            pass


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "BotCost range updater (+https://botcost.dev)"})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read().decode("utf-8"))
    out = []
    _collect(data.get("prefixes", data) if isinstance(data, dict) else data, out)
    if not out:
        raise ValueError("no IP prefixes found in file")
    return out


def main():
    old = {}
    if os.path.exists(OUT):
        old = json.load(open(OUT)).get("bots", {})
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    bots, failed = {}, []
    for bot, (owner, urls) in SOURCES.items():
        prefixes, ok_urls = [], []
        for u in urls:
            try:
                prefixes += fetch(u); ok_urls.append(u)
            except Exception as e:
                failed.append(f"{bot}: {u} ({e.__class__.__name__}: {str(e)[:80]})")
        if prefixes:
            bots[bot] = {"owner": owner, "sources": ok_urls, "fetched": now, "prefixes": sorted(set(prefixes))}
        elif bot in old:
            bots[bot] = old[bot]                      # keep last good copy
        print(f"{bot:16} {len(prefixes):5} prefixes" + ("" if prefixes else "  (FAILED, kept old copy)" if bot in old else "  (FAILED)"))
    json.dump({"updated": now, "bots": bots}, open(OUT, "w"), indent=1)
    print(f"\nWrote {OUT}")
    if failed:
        print("\nFailed sources:\n  " + "\n  ".join(failed))
    sys.exit(0 if bots else 1)


if __name__ == "__main__":
    main()
