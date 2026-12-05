"""Copies exactly the website's files into _deploy/ for `wrangler pages deploy`.
Used by the monthly GitHub Action and for manual deploys:

    python tools/build_deploy.py
    npx wrangler pages deploy _deploy --project-name botcost --branch main
"""
import os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_deploy")
FILES = [
    "index.html", "analyze.html", "pricing.html", "signup.html", "signup.js", "404.html",
    "site.css", "verify.html", "verify.js", "audit.html", "audit.js", "crawler-ranges.json",
    "robots.txt", "sitemap.xml", "_redirects", "blog/index.html", "blog/fake-ai-crawlers.html",
]

if os.path.exists(OUT):
    shutil.rmtree(OUT)
for f in FILES:
    src, dst = os.path.join(ROOT, f), os.path.join(OUT, f)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src, dst)          # fails loudly if a site file is missing
print(f"Copied {len(FILES)} files to {OUT}")
